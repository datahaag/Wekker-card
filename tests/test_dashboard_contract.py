"""Static contracts for the combined integration and retro card."""
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
COMPONENT = ROOT / "custom_components" / "wekker_card"
ALARM = (COMPONENT / "alarm.py").read_text(encoding="utf-8")
INIT = (COMPONENT / "__init__.py").read_text(encoding="utf-8")
CARD = (COMPONENT / "frontend" / "wekker-card.js").read_text(encoding="utf-8")
CONST = (COMPONENT / "const.py").read_text(encoding="utf-8")
NUMBERS = (COMPONENT / "number.py").read_text(encoding="utf-8")

def test_one_hacs_integration() -> None:
    assert (COMPONENT / "manifest.json").is_file()
    assert (COMPONENT / "config_flow.py").is_file()
    assert "async_register_static_paths" in INIT
    assert "add_extra_js_url" in INIT
    assert "/wekker-card" in INIT

def test_event_driven_controller() -> None:
    assert "async_track_point_in_time" in ALARM
    assert "time_pattern" not in ALARM
    assert "async_track_time_interval" not in ALARM
    assert "async_schedule_next" in ALARM
    assert "async_snooze" in ALARM
    assert "async_start_snooze_ramp" in ALARM
    assert "SNOOZE_RAMP_SECONDS: Final = 30.0" in CONST
    assert "SNOOZE_RAMP_START_PERCENT: Final = 1.0" in CONST
    assert '"snooze_ramp": False' in CONST
    assert "async_stop" in ALARM
    assert '"media_pause", targets' in ALARM
    assert '"media_stop", targets' in ALARM
    assert 'state.attributes.get("group_members", [])' in ALARM
    assert "skip_through=stopped_target" in ALARM
    assert 'self.data["target"] = None' in ALARM
    assert 'self.data.get("target") == target' in ALARM
    assert "await self.async_ring(target)" in ALARM
    assert "if not self._target_is_current(target):" in ALARM
    stop_body = ALARM.split("async def async_stop", 1)[1].split("async def", 1)[0]
    assert "await self._stop_media()" in stop_body
    assert "await self._set_light(0)" in stop_body
    assert "calculated_step_interval(" in ALARM
    snooze_end_body = ALARM.split("def _schedule_snooze_end", 1)[1].split("async def async_start_snooze_ramp", 1)[0]
    assert "await self.async_start_snooze_ramp()" in snooze_end_body
    assert 'self.data["snooze_ramp"] = True' in ALARM
    assert "self._light_for_fraction(fraction)" in ALARM

def test_sonos_and_light_discovery() -> None:
    assert 'entry.platform == "sonos"' in ALARM
    assert 'state.attributes.get("items")' in ALARM
    assert '("light", "LAMP")' in ALARM
    assert '("switch", "SCHAKELAAR")' in ALARM
    assert "favorite_item_id" in ALARM

def test_card_uses_integration_entities() -> None:
    required = ["switch.wekker_card_enabled", "sensor.wekker_card_status", "sensor.wekker_card_snooze_until", "select.wekker_card_speaker", "select.wekker_card_favorite", "select.wekker_card_light", "button.wekker_card_snooze", "button.wekker_card_stop", "button.wekker_card_refresh"]
    for entity_id in required:
        assert entity_id in CARD
    assert 'customElements.define("wekker-card"' in CARD
    assert 'data-tab="clock"' in CARD and 'data-tab="settings"' in CARD
    assert 'class="brand-toggle ${enabled ? "on" : "off"}"' in CARD
    assert 'class="brand-state">${enabled ? "AAN" : "UIT"}' in CARD
    assert "box-shadow:inset 0 1px 0 #8a8478,0 4px 0 #171613" in CARD
    assert 'class="power-switch' not in CARD
    assert "muziek + licht" in CARD
    assert "step_interval" not in CARD
    assert "step_interval" not in CONST
    assert "step_interval" not in NUMBERS
    label = "Starttijd voor de wekker (rustig wakker worden)"
    assert label in CARD
    assert label in NUMBERS
    assert "Opbouwtijd" not in CARD
    assert "Opbouwtijd" not in NUMBERS

if __name__ == "__main__":
    tests = [value for name, value in globals().copy().items() if name.startswith("test_")]
    for test in tests:
        test()
        print(f"PASS: {test.__name__}")
    print(f"OK: {len(tests)} integration contract tests")
