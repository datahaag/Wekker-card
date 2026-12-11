const CARD_VERSION = "2.1.1";

class WekkerCard extends HTMLElement {
  static getStubConfig() {
    return {};
  }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._tab = "clock";
    this.shadowRoot.addEventListener("click", (event) => this._handleClick(event));
    this.shadowRoot.addEventListener("change", (event) => this._handleChange(event));
    this.shadowRoot.addEventListener("input", (event) => this._handleInput(event));
  }

  connectedCallback() {
    if (!this._clockTimer) {
      this._clockTimer = window.setInterval(() => this._updateLocalClock(), 1000);
    }
    this._updateLocalClock();
  }

  disconnectedCallback() {
    if (this._clockTimer) {
      window.clearInterval(this._clockTimer);
      this._clockTimer = undefined;
    }
  }

  setConfig(config) {
    this._config = {
      name: "SONOS SMART ALARM",
      style: this.localName === "wekker-card-modern" ? "modern" : "retro",
      enabled_entity: "switch.wekker_card_enabled",
      status_entity: "sensor.wekker_card_status",
      snooze_until_entity: "sensor.wekker_card_snooze_until",
      speaker_select_entity: "select.wekker_card_speaker",
      weekday_time_entity: "time.wekker_card_weekday",
      weekend_time_entity: "time.wekker_card_weekend",
      media_uri_entity: "text.wekker_card_media_uri",
      media_type_entity: "select.wekker_card_media_type",
      favorite_select_entity: "select.wekker_card_favorite",
      start_volume_entity: "number.wekker_card_start_volume",
      normal_volume_entity: "number.wekker_card_normal_volume",
      ramp_minutes_entity: "number.wekker_card_ramp_minutes",
      snooze_minutes_entity: "number.wekker_card_snooze_minutes",
      light_enabled_entity: "switch.wekker_card_light_enabled",
      light_select_entity: "select.wekker_card_light",
      light_brightness_entity: "number.wekker_card_light_brightness",
      snooze_button: "button.wekker_card_snooze",
      stop_button: "button.wekker_card_stop",
      refresh_button: "button.wekker_card_refresh",
      ...config,
    };
    if (this._hass) this._render();
  }

  set hass(hass) {
    this._hass = hass;
    const focused = this.shadowRoot?.activeElement;
    if (this._tab === "settings" && focused && ["INPUT", "SELECT"].includes(focused.tagName)) return;
    this._render();
  }

  getCardSize() {
    if (this._config?.style === "modern") return 6;
    return this._tab === "settings" ? 10 : 7;
  }

  getGridOptions() {
    return { columns: 6, min_columns: 3 };
  }

  _state(entityId, fallback = "—") {
    return this._hass?.states?.[entityId]?.state ?? fallback;
  }

  _attribute(entityId, name, fallback = "") {
    return this._hass?.states?.[entityId]?.attributes?.[name] ?? fallback;
  }

  _updateLocalClock() {
    const now = new Date();
    const time = this.shadowRoot?.querySelector(".digital-time");
    const date = this.shadowRoot?.querySelector(".modern-date, .display-topline > span:first-child");
    if (time) {
      time.textContent = new Intl.DateTimeFormat("nl-NL", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false,
      }).format(now);
    }
    if (date) {
      date.textContent = new Intl.DateTimeFormat("nl-NL", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      }).format(now);
    }
    const nextAlarm = this.shadowRoot?.querySelector(".next-alarm > strong");
    if (nextAlarm && this._config) nextAlarm.textContent = this._nextAlarmLabel();
    const snooze = this.shadowRoot?.querySelector(".snooze-value");
    if (snooze && this._state(this._config?.status_entity, "idle") === "snoozed") {
      const rawDeadline = this._state(this._config?.snooze_until_entity, "");
      const deadline = new Date(rawDeadline).getTime();
      const remaining = Number.isFinite(deadline) ? Math.max(0, Math.ceil((deadline - now.getTime()) / 1000)) : 0;
      snooze.textContent = remaining > 0
        ? `${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2, "0")}`
        : "--:--";
    }
  }

  _selectedEntity(selectEntity, domains) {
    const value = this._state(selectEntity, "");
    const entity = value.split(" — ").at(-1);
    const allowed = Array.isArray(domains) ? domains : [domains];
    return allowed.some((domain) => entity.startsWith(`${domain}.`)) ? entity : "";
  }

  _nextAlarmLabel() {
    if (this._state(this._config.enabled_entity, "off") !== "on") return "Uitgeschakeld";
    const now = new Date();
    for (let offset = 0; offset < 8; offset += 1) {
      const date = new Date(now);
      date.setDate(now.getDate() + offset);
      const isWeekend = [0, 6].includes(date.getDay());
      const raw = this._state(isWeekend ? this._config.weekend_time_entity : this._config.weekday_time_entity, "00:00:00");
      const [hour, minute] = raw.split(":").map(Number);
      date.setHours(hour || 0, minute || 0, 0, 0);
      if (date > now) {
        const day = new Intl.DateTimeFormat("nl-NL", { weekday: "long" }).format(date);
        return `${day} ${String(hour || 0).padStart(2, "0")}:${String(minute || 0).padStart(2, "0")}`;
      }
    }
    return "—";
  }

  _escape(value) {
    return String(value ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  _statusLabel(status) {
    return ({ idle: "GEREED", ramping: "OPBOUW", ringing: "WEKKEN", snoozed: "SNOOZE" })[status] || String(status).toUpperCase();
  }

  _options(entityId) {
    const options = this._attribute(entityId, "options", []);
    return Array.isArray(options) ? options : [];
  }

  _select(entityId, label) {
    const current = this._state(entityId, "");
    const options = this._options(entityId);
    return `
      <label class="field field-wide">
        <span>${this._escape(label)}</span>
        <select data-entity="${this._escape(entityId)}" data-domain="select" data-service="select_option" data-field="option">
          ${options.map((option) => `<option value="${this._escape(option)}" ${option === current ? "selected" : ""}>${this._escape(option)}</option>`).join("")}
        </select>
      </label>`;
  }

  _time(entityId, label) {
    const value = this._state(entityId, "07:00:00").slice(0, 5);
    return `
      <label class="field">
        <span>${this._escape(label)}</span>
        <input type="time" value="${this._escape(value)}" data-entity="${this._escape(entityId)}" data-domain="time" data-service="set_value" data-field="time">
      </label>`;
  }

  _number(entityId, label, suffix) {
    const entity = this._hass?.states?.[entityId];
    const value = Number(entity?.state ?? 0);
    const min = Number(entity?.attributes?.min ?? 0);
    const max = Number(entity?.attributes?.max ?? 100);
    const step = Number(entity?.attributes?.step ?? 1);
    return `
      <label class="field field-wide range-field">
        <span>${this._escape(label)} <output>${this._escape(value)}${this._escape(suffix)}</output></span>
        <input type="range" min="${min}" max="${max}" step="${step}" value="${value}" data-entity="${this._escape(entityId)}" data-domain="number" data-service="set_value" data-field="value">
      </label>`;
  }

  _settings() {
    const c = this._config;
    const lightEnabled = this._state(c.light_enabled_entity, "off") === "on";
    const selectedLightEntity = this._selectedEntity(c.light_select_entity, ["light", "switch"]);
    const selectedIsSwitch = selectedLightEntity.startsWith("switch.");
    return `
      <section class="settings-panel">
        <div class="section-label">SONOS &amp; MUZIEK</div>
        <div class="form-grid">
          ${this._select(c.speaker_select_entity, "Sonos-speler")}
          ${this._select(c.favorite_select_entity, "Sonos-favoriet of radiostation")}
          <p class="field-hint">Deze lijst gebruikt rechtstreeks Mijn Sonos/Favorieten. Sla Radio 538, Qmusic, Sublime of andere bronnen eerst als favoriet op in de Sonos-app.</p>
          <button class="refresh-button" data-action="refresh-lists">VERVERS SPELERS, LAMPEN EN FAVORIETEN</button>
          <label class="field field-wide">
            <span>Eigen stream- of muziek-URI (optioneel)</span>
            <input type="text" value="${this._escape(this._state(c.media_uri_entity, ""))}" data-entity="${this._escape(c.media_uri_entity)}" data-domain="text" data-service="set_value" data-field="value">
          </label>
          ${this._select(c.media_type_entity, "Mediatype")}
        </div>

        <div class="section-label">WEKSCHEMA</div>
        <div class="form-grid two-columns">
          ${this._time(c.weekday_time_entity, "Maandag t/m vrijdag")}
          ${this._time(c.weekend_time_entity, "Zaterdag en zondag")}
        </div>

        <div class="section-label">VOLUME &amp; TIMING</div>
        <div class="form-grid">
          ${this._number(c.start_volume_entity, "Startvolume", "%")}
          ${this._number(c.normal_volume_entity, "Normaal wekvolume", "%")}
          ${this._number(c.ramp_minutes_entity, "Starttijd voor de wekker (rustig wakker worden)", " min")}
          ${this._number(c.snooze_minutes_entity, "Snoozeduur", " min")}
        </div>

        <div class="section-label">LICHTWEKKER</div>
        <div class="form-grid">
          <button class="settings-toggle ${lightEnabled ? "enabled" : ""}" data-action="toggle-light" aria-pressed="${lightEnabled}">
            <span class="power-lamp"></span>
            <span><small>LICHTWEKKER</small>${lightEnabled ? "AAN" : "UIT"}</span>
          </button>
          ${this._select(c.light_select_entity, "Lamp of schakelaar")}
          ${this._number(c.light_brightness_entity, "Doelhelderheid op wektijd", "%")}
          <p class="field-hint">${selectedIsSwitch
            ? "SCHAKELAAR geselecteerd: deze ondersteunt geen dimniveau en wordt alleen AAN/UIT gestuurd."
            : "LAMP geselecteerd: bij de normale wekcyclus start het licht op 0%; na snooze loopt het in 30 seconden vanaf 1% naar de ingestelde sterkte."}</p>
        </div>
      </section>`;
  }

  _clock() {
    const c = this._config;
    const enabled = this._state(c.enabled_entity, "off") === "on";
    const status = this._state(c.status_entity, "idle");
    const lightEnabled = this._state(c.light_enabled_entity, "off") === "on";
    const speakerEntity = this._selectedEntity(c.speaker_select_entity, "media_player");
    const lightEntity = this._selectedEntity(c.light_select_entity, ["light", "switch"]);
    const volumeLevel = this._attribute(speakerEntity, "volume_level", null);
    const brightness = this._attribute(lightEntity, "brightness", null);
    const volumeText = Number.isFinite(volumeLevel) ? Math.round(volumeLevel * 100) : "—";
    const lightText = lightEntity.startsWith("switch.")
      ? (this._state(lightEntity, "off") === "on" ? "AAN" : "UIT")
      : `${this._state(lightEntity, "off") === "on" && Number.isFinite(brightness) ? Math.round(brightness / 255 * 100) : 0}%`;
    const favoriteState = this._state(c.favorite_select_entity, "");
    const mediaUri = this._state(c.media_uri_entity, "Geen bron gekozen");
    const sourceName = favoriteState && favoriteState.endsWith(` — ${mediaUri}`)
      ? favoriteState.split(" — ")[0]
      : mediaUri;
    return `
      <section class="clock-panel">
        <div class="display-bezel">
          <div class="display-topline">
            <span>${new Intl.DateTimeFormat("nl-NL").format(new Date())}</span>
            <span class="alarm-indicator ${enabled ? "lit" : ""}">● ALARM</span>
          </div>
          <div class="digital-time">--:--:--</div>
          <div class="next-alarm"><span>VOLGENDE WEKKER</span><strong>${this._escape(this._nextAlarmLabel())}</strong></div>
          <div class="schedule-times">
            <span>MA–VR <strong>${this._escape(this._state(c.weekday_time_entity, "--:--").slice(0, 5))}</strong></span>
            <span>ZA–ZO <strong>${this._escape(this._state(c.weekend_time_entity, "--:--").slice(0, 5))}</strong></span>
          </div>
          <div class="source-line"><span>WEKBRON</span><strong>${this._escape(sourceName)}</strong></div>
        </div>

        <div class="meter-row">
          <div class="meter"><small>STATUS</small><strong>${this._escape(this._statusLabel(status))}</strong></div>
          <div class="meter"><small>VOLUME</small><strong>${this._escape(volumeText)}${volumeText === "—" ? "" : "%"}</strong></div>
          <div class="meter"><small>SNOOZE</small><strong class="snooze-value">--:--</strong></div>
          <div class="meter"><small>LICHT</small><strong>${lightEnabled ? this._escape(lightText) : "UIT"}</strong></div>
        </div>

        <div class="alarm-buttons">
          <button class="snooze" data-action="snooze"><span>SNOOZE</span><small>nog ${this._escape(this._state(c.snooze_minutes_entity, "9"))} minuten</small></button>
          <button class="stop" data-action="stop"><span>STOP</span><small>muziek + licht</small></button>
        </div>
      </section>`;
  }

  _timeInput(entityId, label) {
    const value = this._state(entityId, "07:00:00").slice(0, 5);
    return `
      <label class="modern-time-field">
        <span>${this._escape(label)}</span>
        <input type="time" value="${this._escape(value)}" data-entity="${this._escape(entityId)}" data-domain="time" data-service="set_value" data-field="time">
      </label>`;
  }

  _modern() {
    const c = this._config;
    const enabled = this._state(c.enabled_entity, "off") === "on";
    const status = this._state(c.status_entity, "idle");
    const speakerEntity = this._selectedEntity(c.speaker_select_entity, "media_player");
    const volumeLevel = this._attribute(speakerEntity, "volume_level", null);
    const volumeText = Number.isFinite(volumeLevel) ? `${Math.round(volumeLevel * 100)}%` : "—";
    const favoriteState = this._state(c.favorite_select_entity, "");
    const mediaUri = this._state(c.media_uri_entity, "Geen bron gekozen");
    const sourceName = favoriteState && favoriteState.endsWith(` — ${mediaUri}`)
      ? favoriteState.split(" — ")[0]
      : mediaUri;
    return `
      <section class="modern-panel">
        <div class="modern-clock">
          <div class="modern-topline">
            <span class="modern-date">${new Intl.DateTimeFormat("nl-NL").format(new Date())}</span>
            <span class="modern-alarm-dot ${enabled ? "on" : ""}"></span>
          </div>
          <div class="digital-time">--:--:--</div>
          <div class="next-alarm"><span>VOLGENDE WEKKER</span><strong>${this._escape(this._nextAlarmLabel())}</strong></div>
        </div>

        <div class="modern-times">
          ${this._timeInput(c.weekday_time_entity, "MA–VR")}
          ${this._timeInput(c.weekend_time_entity, "ZA–ZO")}
        </div>

        <div class="modern-meters">
          <div class="modern-meter"><small>STATUS</small><strong>${this._escape(this._statusLabel(status))}</strong></div>
          <div class="modern-meter"><small>VOLUME</small><strong>${this._escape(volumeText)}</strong></div>
          <div class="modern-meter"><small>SNOOZE</small><strong class="snooze-value">--:--</strong></div>
          <div class="modern-meter"><small>WEKBRON</small><strong class="modern-source">${this._escape(sourceName)}</strong></div>
        </div>

        <div class="modern-actions">
          <button class="modern-snooze" data-action="snooze"><span>SNOOZE</span><small>nog ${this._escape(this._state(c.snooze_minutes_entity, "9"))} min</small></button>
          <button class="modern-stop" data-action="stop"><span>STOP</span><small>muziek + licht</small></button>
        </div>
      </section>`;
  }

  _render() {
    if (!this._config || !this._hass) return;
    const enabled = this._state(this._config.enabled_entity, "off") === "on";
    const missing = [this._config.enabled_entity, this._config.status_entity].filter((entity) => !this._hass.states[entity]);
    if (this._config.style === "modern") {
      this.shadowRoot.innerHTML = `
        <style>${this._styles()}</style>
        <ha-card>
          <div class="modern-case">
            <header class="modern-header">
              <span class="modern-title">${this._escape(this._config.name)}</span>
              <button class="modern-toggle ${enabled ? "on" : ""}" data-action="toggle-alarm" aria-pressed="${enabled}" title="Wekker ${enabled ? "uitschakelen" : "inschakelen"}">
                <span class="modern-toggle-track"><span class="modern-toggle-thumb"></span></span>
                <span>${enabled ? "AAN" : "UIT"}</span>
              </button>
            </header>
            ${missing.length ? `<div class="warning">Ontbrekende entities: ${this._escape(missing.join(", "))}. Voeg Wekker-card eerst toe bij Instellingen → Apparaten & diensten.</div>` : ""}
            ${this._modern()}
            <footer class="modern-footer">GEBEURTENISGESTUURD • HOME ASSISTANT • SONOS</footer>
          </div>
        </ha-card>`;
      this._updateLocalClock();
      return;
    }
    this.shadowRoot.innerHTML = `
      <style>${this._styles()}</style>
      <ha-card>
        <div class="alarm-case">
          <i class="screw screw-left"></i><i class="screw screw-right"></i>
          <header>
            <button class="brand-toggle ${enabled ? "on" : "off"}" data-action="toggle-alarm" aria-pressed="${enabled}" title="Wekker ${enabled ? "uitschakelen" : "inschakelen"}">
              <span class="brand-dot"></span>
              <span class="brand-name">${this._escape(this._config.name)}</span>
              <span class="brand-state">${enabled ? "AAN" : "UIT"}</span>
              <small>v${CARD_VERSION}</small>
            </button>
          </header>
          ${missing.length ? `<div class="warning">Ontbrekende entities: ${this._escape(missing.join(", "))}. Voeg Wekker-card eerst toe bij Instellingen → Apparaten & diensten.</div>` : ""}
          <nav>
            <button class="${this._tab === "clock" ? "active" : ""}" data-tab="clock">WEKKER</button>
            <button class="${this._tab === "settings" ? "active" : ""}" data-tab="settings">INSTELLINGEN</button>
          </nav>
          ${this._tab === "clock" ? this._clock() : this._settings()}
          <footer>GEBEURTENISGESTUURD • HOME ASSISTANT • SONOS</footer>
        </div>
      </ha-card>`;
    this._updateLocalClock();
  }

  async _call(domain, service, entityId, data = {}) {
    if (!this._hass) return;
    await this._hass.callService(domain, service, data, { entity_id: entityId });
  }

  _handleClick(event) {
    const button = event.target.closest("button");
    if (!button) return;
    if (button.dataset.tab) {
      this._tab = button.dataset.tab;
      this._render();
      return;
    }
    const action = button.dataset.action;
    if (action === "toggle-alarm") this._call("switch", "toggle", this._config.enabled_entity);
    if (action === "toggle-light") this._call("switch", "toggle", this._config.light_enabled_entity);
    if (action === "snooze") this._call("button", "press", this._config.snooze_button);
    if (action === "stop") this._call("button", "press", this._config.stop_button);
    if (action === "refresh-lists") this._call("button", "press", this._config.refresh_button);
  }

  _handleChange(event) {
    const control = event.target.closest("[data-entity]");
    if (!control) return;
    const data = {};
    data[control.dataset.field] = control.dataset.domain === "number" ? Number(control.value) : control.value;
    if (control.dataset.entity === this._config.media_uri_entity) {
      this._call("text", "set_value", this._config.media_uri_entity, data);
      return;
    }
    this._call(control.dataset.domain, control.dataset.service, control.dataset.entity, data);
  }

  _handleInput(event) {
    const range = event.target.closest('input[type="range"]');
    if (!range) return;
    const output = range.closest("label")?.querySelector("output");
    if (output) {
      const oldText = output.textContent;
      const suffix = oldText.replace(/^[-\d.]+/, "");
      output.textContent = `${range.value}${suffix}`;
    }
  }

  _styles() {
    return `
      :host { display:block; --case:#37352f; --case-light:#555149; --cream:#d7cbb2; --red:#ff3b30; --display:#160b09; font-family:Arial,Helvetica,sans-serif; }
      ha-card { background:transparent; box-shadow:none; overflow:visible; }
      * { box-sizing:border-box; }
      button, input, select { font:inherit; }
      .alarm-case { position:relative; color:#1e1d19; padding:16px 18px 13px; border-radius:28px 28px 18px 18px; border:3px solid #292823; background:linear-gradient(145deg,#625e54 0%,var(--case) 35%,#2c2b27 100%); box-shadow:inset 2px 2px 1px #7b766b,inset -3px -3px 4px #171714,0 12px 24px rgba(0,0,0,.38); }
      .alarm-case::before,.alarm-case::after { content:""; position:absolute; bottom:-9px; width:42px; height:13px; border-radius:0 0 9px 9px; background:#24231f; z-index:-1; }
      .alarm-case::before { left:38px; transform:skew(-12deg); }.alarm-case::after { right:38px; transform:skew(12deg); }
      .screw { position:absolute; top:14px; width:10px; height:10px; border-radius:50%; background:radial-gradient(circle at 35% 30%,#aaa38f,#34332d 60%); box-shadow:0 1px 2px #111; }.screw::after { content:""; position:absolute; left:2px; right:2px; top:4px; border-top:1px solid #171714; }.screw-left{left:14px}.screw-right{right:14px}
      header { margin:0 20px 12px; text-align:center; }
      .brand-toggle { display:inline-grid; grid-template-columns:auto auto auto auto; align-items:center; justify-content:center; gap:8px; min-height:38px; padding:6px 12px; border:2px solid #1c1b18; border-radius:10px; color:var(--cream); background:linear-gradient(#5c584f,#34322d); box-shadow:inset 0 1px 0 #8a8478,0 4px 0 #171613,0 6px 9px #1119; font-weight:900; font-size:12px; letter-spacing:1.8px; text-shadow:0 1px #111; cursor:pointer; transition:filter .15s,transform .08s,box-shadow .08s; }
      .brand-toggle:hover,.brand-toggle:focus-visible { filter:brightness(1.14); outline:2px solid #c9bda455; outline-offset:2px; }
      .brand-toggle:active { transform:translateY(3px); box-shadow:inset 0 1px 3px #111,0 1px 0 #171613,0 2px 4px #111; }
      .brand-toggle small{font-size:7px;opacity:.48;margin-left:1px}.brand-name{white-space:nowrap}.brand-state{min-width:34px;padding:3px 5px;border:1px solid #171613;border-radius:5px;background:#25241f;color:#e88a80;font:900 8px ui-monospace,monospace;letter-spacing:1px;box-shadow:inset 0 1px 3px #111}.brand-toggle.on .brand-state{color:#80e77d}.brand-dot{display:inline-block;width:11px;height:11px;border-radius:50%;background:#c84132;box-shadow:0 0 8px #c84132,inset 0 1px #ff9b91}.brand-toggle.on .brand-dot{background:#58d455;box-shadow:0 0 10px #52e750,inset 0 1px #d7ffd5}
      nav { display:grid; grid-template-columns:1fr 1fr; gap:5px; padding:4px; margin-bottom:10px; border-radius:9px; background:#24231f; box-shadow:inset 0 2px 4px #111; } nav button { border:0; border-radius:6px; padding:8px 5px; background:transparent; color:#8e897d; font-size:11px; font-weight:900; letter-spacing:1.2px; cursor:pointer; } nav button.active { color:#292823; background:linear-gradient(#dfd4bd,#b8ad98); box-shadow:0 2px 4px #111; }
      .display-bezel { border:4px solid #201f1b; border-radius:13px; padding:11px 14px 12px; background:radial-gradient(ellipse at center,#351713 0%,var(--display) 70%); box-shadow:inset 0 0 13px #000,0 2px 1px #716c61; color:var(--red); }
      .display-topline { display:flex; justify-content:space-between; color:#93665d; font:700 10px/1.1 ui-monospace,monospace; letter-spacing:1.4px; }.alarm-indicator{color:#4e2722}.alarm-indicator.lit{color:#ff5549;text-shadow:0 0 7px #ff2e23}
      .digital-time { text-align:center; white-space:nowrap; font:800 clamp(40px,13vw,76px)/1.05 "Courier New",ui-monospace,monospace; letter-spacing:-4px; color:#ff4034; text-shadow:0 0 4px #ff2d22,0 0 13px rgba(255,42,28,.72); font-variant-numeric:tabular-nums; }
      .next-alarm { display:flex; justify-content:space-between; align-items:baseline; padding-top:7px; border-top:1px solid #5f2720; font:700 10px ui-monospace,monospace; letter-spacing:1px; color:#a56a61; }.next-alarm strong{font-size:14px;color:#ff766d;text-align:right}.schedule-times{display:flex;justify-content:flex-end;gap:14px;margin-top:6px;font:700 8px ui-monospace,monospace;letter-spacing:.7px;color:#75453e}.schedule-times strong{color:#cc7770;font-size:10px}.source-line{display:flex;justify-content:space-between;gap:10px;margin-top:6px;padding-top:5px;border-top:1px dotted #4b2723;font:700 8px ui-monospace,monospace;letter-spacing:.7px;color:#75453e}.source-line strong{max-width:70%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#bb706a;font-size:9px}
      .power-lamp{width:13px;height:13px;border-radius:50%;background:#5c1813;box-shadow:inset 0 1px 2px #111}
      .meter-row { display:grid; grid-template-columns:repeat(4,1fr); gap:7px; margin-top:9px; }.meter { min-width:0; padding:8px 5px; text-align:center; border:1px solid #1b1a17; border-radius:7px; color:#d4c9b2; background:#292824; box-shadow:inset 0 1px 3px #111; }.meter small{display:block;color:#827d72;font-size:8px;letter-spacing:1px}.meter strong{display:block;overflow:hidden;text-overflow:ellipsis;font:800 14px/1.5 ui-monospace,monospace;color:#e8dcc3}
      .alarm-buttons { display:grid; grid-template-columns:1.5fr 1fr; gap:10px; margin-top:9px; }.alarm-buttons button { min-height:72px; border:2px solid #1e1d1a; border-radius:10px; box-shadow:0 4px 0 #171613,0 6px 8px #111; cursor:pointer; font-weight:1000; letter-spacing:1.5px; }.alarm-buttons button:active{transform:translateY(3px);box-shadow:0 1px 0 #171613}.alarm-buttons span,.alarm-buttons small{display:block}.alarm-buttons span{font-size:19px}.alarm-buttons small{font-size:8px;opacity:.7;margin-top:4px}.snooze{color:#27251f;background:linear-gradient(#eadba3,#bca964)}.stop{color:#fff3ec;background:linear-gradient(#d14b3d,#8d2019)}
      .settings-panel { padding:11px; border-radius:12px; background:linear-gradient(#ded3bc,#bcb09a); box-shadow:inset 0 2px 4px #fff8,inset 0 -2px 4px #6c6457; }.section-label{margin:12px 0 7px;padding-bottom:4px;border-bottom:2px solid #827866;color:#4a463e;font-size:10px;font-weight:1000;letter-spacing:1.8px}.section-label:first-child{margin-top:1px}.form-grid{display:grid;grid-template-columns:1fr;gap:8px}.two-columns{grid-template-columns:repeat(2,minmax(0,1fr))}.field{display:flex;flex-direction:column;gap:4px;min-width:0}.field span{font-size:10px;font-weight:800;color:#4e493f}.field input,.field select{width:100%;min-width:0;border:1px solid #77705f;border-radius:6px;padding:9px;color:#26241f;background:#f1e8d4;box-shadow:inset 0 1px 3px #7775;outline:none}.field input:focus,.field select:focus{border-color:#a52c23;box-shadow:0 0 0 2px #b9332944}.range-field input{padding:0;accent-color:#b33127}.range-field span{display:flex;justify-content:space-between}.range-field output{font:900 12px ui-monospace,monospace;color:#9b281f}
      .settings-toggle{width:100%;display:grid;grid-template-columns:auto 1fr;align-items:center;gap:10px;padding:9px 11px;border:1px solid #77705f;border-radius:7px;background:#a99f8c;color:#37332c;text-align:left;cursor:pointer}.settings-toggle small{display:block;font-size:8px;letter-spacing:1px}.settings-toggle span:nth-child(2){font-weight:1000;letter-spacing:1px}.settings-toggle.enabled{background:#bed5ae}.settings-toggle.enabled .power-lamp{background:#58d455;box-shadow:0 0 8px #4fe34c}.field-hint{margin:0;color:#5f584c;font-size:10px;line-height:1.4}
      .refresh-button{width:100%;padding:9px;border:1px solid #675f50;border-radius:6px;background:#827866;color:#fff7e7;font-size:9px;font-weight:900;letter-spacing:.8px;cursor:pointer}
      .warning{margin:0 0 10px;padding:9px;border-radius:6px;background:#ffd9a8;color:#6b2e00;font-size:11px}.alarm-case footer{text-align:center;margin-top:13px;color:#8b867b;font-size:7px;letter-spacing:1.4px}
      @media (max-width:400px){.alarm-case{padding:14px 12px 12px}.digital-time{font-size:44px}.next-alarm{align-items:flex-start;flex-direction:column;gap:3px}.next-alarm strong{text-align:left}.schedule-times{justify-content:flex-start}.two-columns{grid-template-columns:1fr}.meter-row{grid-template-columns:repeat(2,1fr)}.meter strong{font-size:12px}}

      .modern-case { --accent:#f5b942; --accent-soft:rgba(245,185,66,.16); padding:18px 18px 14px; border-radius:22px; color:#eef0f4; background:linear-gradient(160deg,#1d2129 0%,#14171e 60%,#101318 100%); border:1px solid #2a2f3a; box-shadow:0 14px 30px rgba(0,0,0,.45),inset 0 1px 0 #ffffff14; font-family:"Segoe UI",system-ui,-apple-system,sans-serif; }
      .modern-header { display:flex; align-items:center; justify-content:space-between; margin-bottom:12px; }
      .modern-title { font-size:12px; font-weight:800; letter-spacing:2px; color:#9aa3b2; text-transform:uppercase; }
      .modern-toggle { display:flex; align-items:center; gap:8px; padding:5px 12px 5px 6px; border:1px solid #333a47; border-radius:999px; background:#1b1f27; color:#8b93a1; font-size:11px; font-weight:700; letter-spacing:1px; cursor:pointer; transition:all .2s; }
      .modern-toggle:hover { border-color:#465062; color:#c6cdd8; }
      .modern-toggle.on { background:var(--accent-soft); border-color:#f5b94266; color:var(--accent); }
      .modern-toggle-track { width:30px; height:17px; border-radius:999px; background:#333a47; position:relative; transition:background .2s; box-shadow:inset 0 1px 3px #0008; }
      .modern-toggle.on .modern-toggle-track { background:#f5b942; }
      .modern-toggle-thumb { position:absolute; top:2px; left:2px; width:13px; height:13px; border-radius:50%; background:#cfd4dc; transition:transform .2s,background .2s; }
      .modern-toggle.on .modern-toggle-thumb { transform:translateX(13px); background:#1d2129; }
      .modern-panel { border-radius:16px; padding:16px 16px 14px; background:#0d1015; border:1px solid #232a35; box-shadow:inset 0 2px 12px #000a; }
      .modern-clock { text-align:center; }
      .modern-topline { display:flex; justify-content:space-between; align-items:center; margin-bottom:4px; }
      .modern-date { font-size:12px; font-weight:600; letter-spacing:1.5px; color:#7d8794; text-transform:uppercase; }
      .modern-alarm-dot { width:9px; height:9px; border-radius:50%; background:#3a414d; transition:all .3s; }
      .modern-alarm-dot.on { background:#ff5f56; box-shadow:0 0 10px #ff5f56; }
      .modern-case .digital-time { font-family:"SF Mono","Cascadia Code",ui-monospace,Consolas,monospace; font-size:clamp(44px,11vw,64px); font-weight:700; letter-spacing:-2px; color:#f4f6f9; text-shadow:0 0 24px rgba(245,185,66,.18); }
      .modern-case .next-alarm { border-top:1px solid #232a35; color:#7d8794; font-family:inherit; letter-spacing:.5px; margin-top:8px; padding-top:10px; }
      .modern-case .next-alarm strong { color:var(--accent); font-size:15px; font-weight:700; }
      .modern-times { display:grid; grid-template-columns:1fr 1fr; gap:10px; margin-top:14px; }
      .modern-time-field { display:flex; flex-direction:column; gap:5px; }
      .modern-time-field span { font-size:10px; font-weight:700; letter-spacing:1.5px; color:#7d8794; }
      .modern-time-field input { width:100%; border:1px solid #2c3441; border-radius:10px; padding:9px 10px; background:#151a22; color:#eef0f4; font:600 15px ui-monospace,monospace; color-scheme:dark; outline:none; transition:border-color .15s; }
      .modern-time-field input:focus { border-color:var(--accent); }
      .modern-meters { display:grid; grid-template-columns:repeat(4,1fr); gap:8px; margin-top:14px; }
      .modern-meter { min-width:0; padding:9px 4px; text-align:center; border-radius:10px; background:#151a22; border:1px solid #232a35; }
      .modern-meter small { display:block; font-size:8px; font-weight:700; letter-spacing:1px; color:#5d6673; margin-bottom:4px; }
      .modern-meter strong { display:block; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; font-size:13px; font-weight:700; color:#dfe4ec; font-family:ui-monospace,monospace; }
      .modern-meter strong.snooze-value { color:var(--accent); }
      .modern-source { font-size:10px !important; color:#9aa3b2 !important; }
      .modern-actions { display:grid; grid-template-columns:1.5fr 1fr; gap:10px; margin-top:14px; }
      .modern-actions button { min-height:58px; border:0; border-radius:12px; cursor:pointer; font-weight:800; letter-spacing:1px; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:3px; transition:filter .15s,transform .08s; }
      .modern-actions button:active { transform:scale(.97); }
      .modern-actions button:hover { filter:brightness(1.12); }
      .modern-actions span { font-size:15px; }
      .modern-actions small { font-size:9px; opacity:.75; font-weight:600; }
      .modern-snooze { color:#241a05; background:linear-gradient(135deg,#ffd97a,#f0a92e); box-shadow:0 6px 16px rgba(240,169,46,.3); }
      .modern-stop { color:#fff; background:linear-gradient(135deg,#e5534b,#b02a24); box-shadow:0 6px 16px rgba(224,83,75,.3); }
      .modern-case .warning { margin:12px 0 0; }
      .modern-footer { text-align:center; margin-top:12px; font-size:8px; letter-spacing:1.5px; color:#4d5563; }
      @media (max-width:400px){.modern-meters{grid-template-columns:repeat(2,1fr)}.modern-times{grid-template-columns:1fr}}
    `;
  }
}

if (!customElements.get("wekker-card")) {
  customElements.define("wekker-card", WekkerCard);
}
class WekkerCardModern extends WekkerCard {}

if (!customElements.get("wekker-card-modern")) {
  customElements.define("wekker-card-modern", WekkerCardModern);
}

window.customCards = window.customCards || [];
for (const entry of [
  {
    type: "wekker-card",
    name: "Wekker-card (Sonos retro)",
    preview: true,
    description: "Gebeurtenisgestuurde Sonos-wekker in een retro wekkerbehuizing.",
    documentationURL: "https://developers.home-assistant.io/docs/frontend/custom-ui/custom-card/",
  },
  {
    type: "custom:wekker-card-modern",
    name: "Wekker-card (Sonos modern)",
    preview: true,
    description: "Dezelfde Sonos-wekker in een design; wektijden direct in de kaart aanpasbaar.",
    documentationURL: "https://developers.home-assistant.io/docs/frontend/custom-ui/custom-card/",
  },
]) {
  if (!window.customCards.some((card) => card.type === entry.type)) {
    window.customCards.push(entry);
  }
}

console.info(`%c WEKKER-CARD %c v${CARD_VERSION} `, "background:#37352f;color:#e8dcc3;font-weight:bold", "background:#b33127;color:white");
