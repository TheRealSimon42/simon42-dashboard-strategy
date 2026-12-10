"""Test helper: a light group the way integrations expose it (Zigbee2MQTT via MQTT, ZHA, Hue, WLED).

Light group helpers list their members in the `entity_id` attribute. Integration groups use Home
Assistant's IntegrationSpecificGroup instead: members are referenced by unique ID and the entity
reports them as the `group_entities` state attribute (entity IDs), without an `entity_id`
attribute. The MQTT integration does exactly this for the `group` discovery option that
Zigbee2MQTT sends for its groups. This platform reproduces it with the same core helper, so no
MQTT broker is needed.
"""

from __future__ import annotations

from typing import Any

from homeassistant.components.light import ColorMode, LightEntity
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddEntitiesCallback
from homeassistant.helpers.group import IntegrationSpecificGroup
from homeassistant.helpers.typing import ConfigType, DiscoveryInfoType

MEMBERS = [
    ("E2E Zigbee Spot 1", "e2e_zigbee_spot_1"),
    ("E2E Zigbee Spot 2", "e2e_zigbee_spot_2"),
]
GROUP = ("E2E Zigbee Group", "e2e_zigbee_group")


async def async_setup_platform(
    hass: HomeAssistant,
    config: ConfigType,
    async_add_entities: AddEntitiesCallback,
    discovery_info: DiscoveryInfoType | None = None,
) -> None:
    """Add two member lights, then the integration group that references them by unique ID."""
    # Members first, like Zigbee2MQTT discovers devices before groups.
    async_add_entities([E2ELight(name, unique_id) for name, unique_id in MEMBERS])
    async_add_entities([E2ELight(*GROUP, member_unique_ids=[uid for _, uid in MEMBERS])])


class E2ELight(LightEntity):
    """On/off light that is always on; optionally an integration group."""

    _attr_should_poll = False
    _attr_color_mode = ColorMode.ONOFF
    _attr_supported_color_modes = {ColorMode.ONOFF}

    def __init__(self, name: str, unique_id: str, member_unique_ids: list[str] | None = None) -> None:
        """Create the light; with member_unique_ids it becomes an integration group."""
        self._attr_name = name
        self._attr_unique_id = unique_id
        self._attr_is_on = True
        if member_unique_ids:
            self.group = IntegrationSpecificGroup(self, member_unique_ids)

    async def async_turn_on(self, **kwargs: Any) -> None:
        """Turn the light on."""
        self._attr_is_on = True
        self.async_write_ha_state()

    async def async_turn_off(self, **kwargs: Any) -> None:
        """Turn the light off."""
        self._attr_is_on = False
        self.async_write_ha_state()
