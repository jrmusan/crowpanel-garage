const CARD_TAG = "garage-door-status-card";

class GarageDoorStatusCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._tick = null;
  }

  setConfig(config) {
    if (!config || !config.entity) {
      throw new Error("Please define entity (cover.* garage door)");
    }
    this._config = config;
  }

  set hass(hass) {
    this._hass = hass;
    if (!this._root) {
      this._render();
    }
    this._paint();
    if (!this._tick) {
      this._tick = window.setInterval(() => this._paint(), 200);
    }
  }

  connectedCallback() {
    if (this._hass && !this._tick) {
      this._tick = window.setInterval(() => this._paint(), 200);
    }
  }

  disconnectedCallback() {
    if (this._tick) {
      window.clearInterval(this._tick);
      this._tick = null;
    }
  }

  getCardSize() {
    return 3;
  }

  getGridOptions() {
    return { columns: 12, min_rows: 3, rows: 3 };
  }

  _st(entityId) {
    if (!entityId || !this._hass || !this._hass.states) return null;
    return this._hass.states[entityId] || null;
  }

  _position() {
    const cover = this._st(this._config.entity);
    if (!cover) return 0;
    const state = cover.state;
    const reported = Number(cover.attributes && cover.attributes.current_position);
    if (!Number.isFinite(reported)) {
      if (state === "open") return 100;
      return 0;
    }

    const updated = Date.parse(cover.last_updated);
    const elapsed = Number.isNaN(updated) ? 0 : Math.max(0, (Date.now() - updated) / 1000);
    const openDur = Number(this._st(this._config.opening_duration) && this._st(this._config.opening_duration).state) || 15;
    const closeDur = Number(this._st(this._config.closing_duration) && this._st(this._config.closing_duration).state) || 15;

    if (state === "opening") {
      return Math.min(100, reported + (elapsed / Math.max(openDur, 0.1)) * 100);
    }
    if (state === "closing") {
      return Math.max(0, reported - (elapsed / Math.max(closeDur, 0.1)) * 100);
    }
    return Math.max(0, Math.min(100, reported));
  }

  _label(state, pos) {
    const pct = Math.round(pos);
    if (state === "opening") return `Opening · ${pct}%`;
    if (state === "closing") return `Closing · ${pct}%`;
    if (pos <= 3) return "Closed";
    if (pos >= 97) return "Open";
    return `Partially open · ${pct}%`;
  }

  _call(service) {
    if (!this._hass || !this._config.entity) return;
    this._hass.callService("cover", service, { entity_id: this._config.entity });
  }

  _render() {
    this.shadowRoot.innerHTML = `
      <style>
        :host { display: block; }
        ha-card {
          overflow: hidden;
          background:
            radial-gradient(120% 80% at 50% -10%, rgba(255, 176, 64, 0.14), transparent 55%),
            linear-gradient(180deg, #1a140c 0%, #0b0907 100%);
          border: 1px solid rgba(255, 176, 64, 0.22);
          box-shadow:
            inset 0 1px 0 rgba(255, 220, 160, 0.08),
            0 10px 28px rgba(0, 0, 0, 0.35);
        }
        .wrap {
          display: grid;
          grid-template-columns: 92px 1fr;
          gap: 14px;
          align-items: center;
          padding: 12px 14px 12px;
        }
        .viz {
          width: 92px;
          height: 92px;
        }
        .meta { min-width: 0; }
        .name {
          letter-spacing: 0.18em;
          font-size: 11px;
          font-weight: 700;
          color: #c9a36a;
          text-transform: uppercase;
        }
        .status {
          margin-top: 2px;
          font-family: "SF Mono", "Menlo", "Consolas", "Courier New", monospace;
          font-size: clamp(18px, 3.6vw, 26px);
          font-weight: 700;
          line-height: 1.15;
          letter-spacing: 0.02em;
          color: #ffb040;
          text-shadow: 0 0 8px rgba(255, 176, 64, 0.45);
        }
        .closed .status {
          color: #7dffb2;
          text-shadow: 0 0 8px rgba(125, 255, 178, 0.35);
        }
        .moving .status {
          color: #7ec8ff;
          text-shadow: 0 0 8px rgba(126, 200, 255, 0.4);
        }
        .actions {
          display: flex;
          gap: 8px;
          margin-top: 10px;
        }
        button {
          appearance: none;
          border: 1px solid rgba(255, 176, 64, 0.28);
          background: rgba(255, 176, 64, 0.08);
          color: #ffd9a0;
          border-radius: 8px;
          padding: 6px 10px;
          font-size: 12px;
          font-weight: 700;
          letter-spacing: 0.06em;
          text-transform: uppercase;
          cursor: pointer;
        }
        button:hover { background: rgba(255, 176, 64, 0.16); }
        button:active { transform: translateY(1px); }
        .door-frame { fill: #3a2f22; stroke: #c9a36a; stroke-width: 2; }
        .bay { fill: #140d08; }
        .interior { fill: #2a1c10; }
        .slat { fill: #8a6a3a; stroke: #24180c; stroke-width: 0.8; }
        .handle { fill: #d8b06a; }
        .track { fill: none; stroke: #5c4a32; stroke-width: 2; }
      </style>
      <ha-card>
        <div class="wrap">
          <svg class="viz" viewBox="0 0 100 100" aria-hidden="true">
            <rect class="door-frame" x="8" y="8" width="84" height="84" rx="6"/>
            <rect class="bay" x="16" y="16" width="68" height="68" rx="2"/>
            <rect class="interior" x="18" y="18" width="64" height="64"/>
            <g class="door">
              <rect class="slat" x="18" y="18" width="64" height="12"/>
              <rect class="slat" x="18" y="31" width="64" height="12"/>
              <rect class="slat" x="18" y="44" width="64" height="12"/>
              <rect class="slat" x="18" y="57" width="64" height="12"/>
              <rect class="slat" x="18" y="70" width="64" height="12"/>
              <rect class="handle" x="46" y="72" width="8" height="6" rx="1"/>
            </g>
            <path class="track" d="M16 16 V84 M84 16 V84"/>
          </svg>
          <div class="meta">
            <div class="name">Garage door</div>
            <div class="status">Closed</div>
            <div class="actions">
              <button data-act="open_cover">Open</button>
              <button data-act="stop_cover">Stop</button>
              <button data-act="close_cover">Close</button>
            </div>
          </div>
        </div>
      </ha-card>
    `;
    this._root = this.shadowRoot;
    this._root.querySelectorAll("button[data-act]").forEach((btn) => {
      btn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        this._call(btn.getAttribute("data-act"));
      });
    });
    this._root.querySelector("ha-card").addEventListener("click", () => {
      const ev = new Event("hass-more-info", { bubbles: true, composed: true });
      ev.detail = { entityId: this._config.entity };
      this.dispatchEvent(ev);
    });
  }

  _paint() {
    if (!this._root || !this._hass) return;
    const cover = this._st(this._config.entity);
    const wrap = this._root.querySelector(".wrap");
    const name = this._root.querySelector(".name");
    const status = this._root.querySelector(".status");
    const door = this._root.querySelector(".door");
    const pos = this._position();
    const state = cover ? cover.state : "unavailable";

    name.textContent = this._config.name || (cover && cover.attributes && cover.attributes.friendly_name) || "Garage door";
    status.textContent = cover ? this._label(state, pos) : "Unavailable";

    wrap.classList.toggle("closed", pos <= 3 && state !== "opening" && state !== "closing");
    wrap.classList.toggle("moving", state === "opening" || state === "closing");

    const lift = (pos / 100) * 64;
    door.setAttribute("transform", `translate(0, ${-lift})`);
  }
}

if (!customElements.get(CARD_TAG)) {
  customElements.define(CARD_TAG, GarageDoorStatusCard);
}

window.customCards = window.customCards || [];
window.customCards.push({
  type: CARD_TAG,
  name: "Garage Door Status",
  description: "Shows closed, partially open, and open for Ratgdo garage doors",
});
