// Minimal Home Assistant REST + WebSocket client used to onboard the throw-away instance.
import { randomBytes } from 'node:crypto';

export async function waitFor(description, probe, { timeoutMs = 180000, intervalMs = 1000 } = {}) {
  const deadline = Date.now() + timeoutMs;
  let lastError;
  while (Date.now() < deadline) {
    try {
      const value = await probe();
      if (value) return value;
    } catch (error) {
      lastError = error;
    }
    await new Promise((resolve) => setTimeout(resolve, intervalMs));
  }
  throw new Error(`Timed out waiting for ${description}${lastError ? `: ${lastError.message}` : ''}`);
}

async function postJson(url, body, token) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  // False positive: url always points at the test's own container on localhost
  const response = await fetch(url, { method: 'POST', headers, body: JSON.stringify(body) }); // nosemgrep
  if (!response.ok) throw new Error(`POST ${url} -> HTTP ${response.status}: ${await response.text()}`);
  return response.json();
}

export async function waitForOnboarding(origin) {
  return waitFor('Home Assistant to answer /api/onboarding', async () => {
    const response = await fetch(`${origin}/api/onboarding`);
    return response.ok ? response.json() : null;
  });
}

/** Creates the owner via the onboarding API and returns tokens. The password is random and never leaves this process. */
export async function onboard(origin) {
  const clientId = `${origin}/`;
  const password = randomBytes(24).toString('base64url');
  const user = await postJson(`${origin}/api/onboarding/users`, {
    client_id: clientId,
    name: 'E2E',
    username: 'e2e',
    password,
    language: 'en',
  });
  const tokenResponse = await fetch(`${origin}/auth/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'authorization_code', code: user.auth_code, client_id: clientId }),
  });
  if (!tokenResponse.ok) throw new Error(`/auth/token -> HTTP ${tokenResponse.status}`);
  const tokens = await tokenResponse.json();
  for (const step of ['core_config', 'analytics']) {
    await postJson(`${origin}/api/onboarding/${step}`, {}, tokens.access_token);
  }
  await postJson(
    `${origin}/api/onboarding/integration`,
    { client_id: clientId, redirect_uri: clientId },
    tokens.access_token
  );
  return { ...tokens, clientId };
}

/**
 * Creates a camera through the (config-flow only) "generic camera" integration and renames its entity to
 * camera.e2e_camera. The demo platform's camera has no unique_id, so it cannot be assigned to an area.
 */
export async function createGenericCamera(origin, accessToken, ws) {
  const flowUrl = `${origin}/api/config/config_entries/flow`;
  const started = await postJson(flowUrl, { handler: 'generic', show_advanced_options: false }, accessToken);
  // Home Assistant's own always-present PNG, fetched from inside the container.
  const step = await postJson(
    `${flowUrl}/${started.flow_id}`,
    {
      still_image_url: 'http://127.0.0.1:8123/static/icons/favicon-192x192.png',
      advanced: { framerate: 2, verify_ssl: true },
    },
    accessToken
  );
  const finished =
    step.type === 'form' && step.step_id === 'user_confirm'
      ? await postJson(`${flowUrl}/${step.flow_id}`, { confirmed_ok: true }, accessToken)
      : step;
  if (finished.type !== 'create_entry')
    throw new Error(`generic camera flow ended with ${JSON.stringify(finished).slice(0, 300)}`);
  const entry = await waitFor('generic camera entity', async () => {
    const registry = await ws.call('config/entity_registry/list');
    return registry.find((item) => item.platform === 'generic' && item.entity_id.startsWith('camera.'));
  });
  await ws.call('config/entity_registry/update', {
    entity_id: entry.entity_id,
    new_entity_id: 'camera.e2e_camera',
    name: 'E2E Camera',
  });
}

/** Small WebSocket command client (Node's global WebSocket). */
export class HaSocket {
  constructor(origin, accessToken) {
    this.url = `${origin.replace(/^http/, 'ws')}/api/websocket`;
    this.accessToken = accessToken;
    this.nextId = 1;
    this.pending = new Map();
  }

  async connect() {
    await new Promise((resolve, reject) => {
      const socket = new WebSocket(this.url);
      this.socket = socket;
      socket.addEventListener('error', () => reject(new Error(`WebSocket error on ${this.url}`)));
      socket.addEventListener('message', (event) => {
        const message = JSON.parse(String(event.data));
        if (message.type === 'auth_required') {
          socket.send(JSON.stringify({ type: 'auth', access_token: this.accessToken }));
        } else if (message.type === 'auth_ok') {
          resolve();
        } else if (message.type === 'auth_invalid') {
          reject(new Error('WebSocket authentication failed'));
        } else if (message.type === 'result' && this.pending.has(message.id)) {
          const { resolve: ok, reject: fail, type } = this.pending.get(message.id);
          this.pending.delete(message.id);
          if (message.success) ok(message.result);
          else fail(new Error(`${type}: ${message.error?.code} ${message.error?.message}`));
        }
      });
    });
  }

  call(type, payload = {}) {
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject, type });
      this.socket.send(JSON.stringify({ id, type, ...payload }));
    });
  }

  close() {
    this.socket?.close();
  }
}
