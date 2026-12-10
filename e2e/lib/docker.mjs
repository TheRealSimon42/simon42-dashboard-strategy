// Thin wrapper around the docker CLI. It only ever touches the one configured container.
import { spawnSync } from 'node:child_process';

function docker(args) {
  const result = spawnSync('docker', args, { encoding: 'utf8' });
  if (result.error) throw new Error(`docker is not available: ${result.error.message}`);
  return result;
}

export function assertDockerReady(image) {
  const info = docker(['info', '--format', '{{.ServerVersion}}']);
  if (info.status !== 0) throw new Error(`Docker daemon not reachable (start Colima/Docker Desktop):\n${info.stderr}`);
  const inspect = docker(['image', 'inspect', image, '--format', '{{.Id}}']);
  if (inspect.status !== 0) {
    throw new Error(`Image ${image} is not available locally. Run: docker pull ${image}`);
  }
}

export function removeContainer(name) {
  docker(['rm', '-f', '-v', name]);
}

export function startHomeAssistant(settings) {
  removeContainer(settings.container);
  const mounts = [
    ['configuration.yaml', `${settings.haConfigDir}/configuration.yaml`, '/config/configuration.yaml'],
    ['custom_components', `${settings.haConfigDir}/custom_components`, '/config/custom_components'],
  ];
  mounts.push(['dist', settings.distDir, '/s42/dist']);
  const env = ['TZ=Europe/Berlin'];
  const args = ['run', '-d', '--name', settings.container, '-p', `${settings.port}:8123`];
  if (settings.layout === 'hacs') {
    // Served by the s42_e2e helper component under /hacsfiles/simon42-dashboard-strategy.
    env.push('S42_E2E_HACSFILES_DIR=/s42/dist');
  } else {
    // www/ exists at startup (so HA serves /local), www/community does not: see installLikeMarketplace().
    args.push('--tmpfs', '/config/www');
  }
  for (const value of env) args.push('-e', value);
  for (const [, src, dst] of mounts) args.push('--mount', `type=bind,src=${src},dst=${dst},readonly`);
  args.push(settings.image);
  const run = docker(args);
  if (run.status !== 0) throw new Error(`docker run failed:\n${run.stderr}`);
}

/**
 * Puts the files where the HA Marketplace puts them: <config>/www/community/..., served as /local/community/...
 * Must run after the Marketplace integration is loaded. HA keeps serving the old /hacsfiles path if www/community
 * already exists at that moment, so only a first install shows whether the strategy works without it.
 */
export function installLikeMarketplace(settings) {
  const target = '/config/www/community';
  const command = `mkdir -p ${target} && cp -r /s42/dist ${target}/simon42-dashboard-strategy`;
  const result = docker(['exec', settings.container, 'sh', '-c', command]);
  if (result.status !== 0) throw new Error(`Copying dist/ into the container failed:\n${result.stderr}`);
}

export function containerLogs(name, tail = 60) {
  const logs = docker(['logs', '--tail', String(tail), name]);
  return `${logs.stdout}${logs.stderr}`;
}
