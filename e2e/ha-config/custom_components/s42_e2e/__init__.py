"""Test helper: serve the built strategy under /hacsfiles like HACS does.

Plain Home Assistant has no /hacsfiles route. HACS registers a static path
for every installed frontend resource; this component does the same for the
mounted dist folder so the "HACS" install layout can be tested honestly.
It does nothing unless S42_E2E_HACSFILES_DIR is set (the "marketplace"
layout leaves it unset, exactly like an install without HACS).
"""

from __future__ import annotations

import os

from homeassistant.components.http import StaticPathConfig
from homeassistant.core import HomeAssistant
from homeassistant.helpers.typing import ConfigType

DOMAIN = "s42_e2e"
URL_PATH = "/hacsfiles/simon42-dashboard-strategy"


async def async_setup(hass: HomeAssistant, config: ConfigType) -> bool:
    source = os.environ.get("S42_E2E_HACSFILES_DIR")
    if source:
        await hass.http.async_register_static_paths(
            [StaticPathConfig(URL_PATH, source, False)]
        )
    return True
