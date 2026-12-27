/* Gym Tracker card. Served and registered by the gym_tracker integration. */
// Same cache-busting query as this file, so both are always the version on disk.
const MEDIA_QUERY = new URL(import.meta.url).search;
const { statsView, healthEntities, loadHealth, METRICS } = await import(`./stats.js${MEDIA_QUERY}`);
const { figure: drawFigure } = await import(`./figures.js${MEDIA_QUERY}`);
const { MEDIA_IDS } = await import(`./media/index.js${MEDIA_QUERY}`);

const GROUPS = {
  chest: { name: "Ngực", icon: "mdi:weight-lifter" },
  back: { name: "Lưng", icon: "mdi:rowing" },
  shoulders: { name: "Vai", icon: "mdi:human-handsup" },
  arms: { name: "Tay", icon: "mdi:arm-flex" },
  legs: { name: "Chân", icon: "mdi:run-fast" },
  core: { name: "Bụng", icon: "mdi:human" },
  cardio: { name: "Cardio", icon: "mdi:heart-pulse" },
};
/* Extra search words (Vietnamese and gym slang) so exercises can be found without knowing the English name. */
const ALIASES = {
  standing_cable_press: "day cap dung nam cap hai ben day ra truoc",
  cable_chest_press: "day cap ngoi nam cap hai ben",
  pec_deck: "ep nguc may keo hai tay don tu hai ben ve truoc nguc butterfly ban buom",
  chest_fly: "ep nguc dang tay",
  cable_crossover: "keo cap cheo ep nguc cap",
  machine_chest_press: "day nguc may",
  bench_press: "day nguc ghe phang",
  squat: "gánh đùi ngồi xổm",
  hack_squat: "hack squat dem truot nghieng may squat vai ganh ta may",
  smith_squat: "smith squat khung ray thang dung may ganh ta",
  front_squat: "squat truoc nguc",
  goblet_squat: "squat om ta don",
  dumbbell_sumo_squat: "sumo squat dumbbell sumo squat ta don duoi hang chan rong",
  jump_squat: "squat nhay bat nhay",
  dumbbell_thruster: "thruster squat day ta qua dau squat press",
  burpee: "burpee nhay ra nhay vo nhay len toan than",
  walking_lunge: "buoc chung chan lunge",
  plank: "plank cang tay giu bung core isometric",
  plank_pull_through: "plank pull through plank truon chuyen ta keo ta qua lai",
  deadlift: "keo tạ đất",
  dumbbell_row: "one arm row keo ta don mot tay ti ghe",
  bent_over_dumbbell_row: "bent over row keo ta don hai tay cui nguoi chong mong",
  lat_pulldown: "keo xo cap",
  seated_row: "keo cap ngoi",
  shoulder_press: "day vai",
  lateral_raise: "nang tay sang ngang",
  dumbbell_around_the_world: "vai vong cung xoay vai vong tron around the world",
  treadmill: "chay bo may",
};
const REPS = [8, 10, 12, 15, 20, 25];
const MINUTES = [10, 15, 20, 30, 45, 60];
/* Dedicated WebP icon + animated preview per exercise; custom exercises match by slugified name or fall back to figures.js. */
const slugKey = (name) => String(name || "").trim().toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
const mediaKey = (exercise) => {
  if (!exercise) return null;
  if (MEDIA_IDS.has(exercise.id)) return exercise.id;
  const byName = slugKey(exercise.name);
  return MEDIA_IDS.has(byName) ? byName : null;
};
const figure = (exercise) => {
  const key = mediaKey(exercise);
  if (key) return `<img class="ex-icon" src="/gym_tracker_static/media/icons/${key}.webp${MEDIA_QUERY}" alt="" loading="lazy" decoding="async">`;
  return drawFigure(exercise, false);
};
const demo = (exercise) => {
  const key = mediaKey(exercise);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (key) {
    const dir = reduced ? "icons" : "anim";
    return `<figure class="demo media" aria-label="Minh họa ${esc(exercise.name)}"><img class="ex-anim" src="/gym_tracker_static/media/${dir}/${key}.webp${MEDIA_QUERY}" alt="${esc(exercise.name)}" decoding="async"></figure>`;
  }
  return `<figure class="demo" aria-label="Minh họa ${esc(exercise.name)}">${drawFigure(exercise, !reduced)}</figure>`;
};

const esc = (v) =>
  String(v).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const num = (v) => Number(v).toLocaleString("vi-VN", { maximumFractionDigits: 2 });
const iso = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const dayLabel = (day) => {
  const date = new Date(`${day}T00:00:00`);
  const diff = Math.round((new Date(`${iso(new Date())}T00:00:00`) - date) / 864e5);
  if (diff === 0) return "Hôm nay";
  if (diff === 1) return "Hôm qua";
  return date.toLocaleDateString("vi-VN", { weekday: "short", day: "2-digit", month: "2-digit" });
};
const isCardio = (exercise) => exercise?.group === "cardio";
const describe = (s) => s.minutes !== undefined
  ? `${num(s.minutes)} phút${s.distance ? ` · ${num(s.distance)} km` : ""}`
  : `${num(s.weight)} kg`;
/* Headline number of a group of sets: longest time or heaviest weight. */
const best = (sets) => sets.some((s) => s.minutes !== undefined)
  ? `${num(sets.reduce((t, s) => t + s.minutes, 0))} phút`
  : `${num(Math.max(...sets.map((s) => s.weight)))} kg`;
/* Lower case without Vietnamese accents, so "chay bo" finds "Chạy bộ". */
const plain = (v) => v.toLocaleLowerCase("vi").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d");
const groupBy = (items, key) =>
  items.reduce((m, i) => (m.set(i[key], [...(m.get(i[key]) || []), i]), m), new Map());

const gauge = (frac) => {
  const N = 21, on = Math.round(Math.max(0, Math.min(1, frac)) * N);
  let lines = "";
  for (let i = 0; i < N; i++) {
    const t = ((150 + ((i + 0.5) / N) * 240) * Math.PI) / 180, c = Math.cos(t), si = Math.sin(t);
    lines += `<line x1="${(60 + 37 * c).toFixed(1)}" y1="${(56 + 37 * si).toFixed(1)}" x2="${(60 + 50 * c).toFixed(1)}" y2="${(56 + 50 * si).toFixed(1)}" class="${i < on ? "on" : ""}"/>`;
  }
  return `<svg viewBox="0 0 120 92">${lines}</svg>`;
};

class GymTrackerCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._ui = {
      tab: "log", group: "all", selected: null, weight: 0, reps: 12, minutes: 20, distance: 0,
      range: 30, day: "", searching: false, query: "", restStopped: localStorage.getItem("gym-tracker-rest") || "",
      adding: false, newName: "", newGroup: "chest", busy: false, error: "",
    };
    this.shadowRoot.innerHTML = `<style>${STYLE}</style><div class="app"></div>
      <dialog class="drawer" tabindex="-1"><div class="sheet"></div></dialog>`;
    this._app = this.shadowRoot.querySelector(".app");
    this._drawer = this.shadowRoot.querySelector("dialog");
    // Closed by Escape / the back gesture.
    this._drawer.addEventListener("close", () => {
      if (!this._drawer.open && (this._ui.selected || this._ui.day)) {
        this._ui.selected = null;
        this._ui.day = "";
        this._render();
      }
    });
    this.shadowRoot.addEventListener("click", (e) => this._click(e));
    this.shadowRoot.addEventListener("input", (e) => this._input(e));
  }

  static getStubConfig() {
    return {};
  }

  setConfig(config) {
    this._config = config || {};
    // `tab` pins the card to one page, so each can be its own dashboard view.
    if (this._config.tab) this._ui.tab = this._config.tab;
  }

  getCardSize() {
    return 12;
  }

  getGridOptions() {
    return { columns: "full" };
  }

  set hass(hass) {
    this._hass = hass;
    this._subscribe();
  }

  connectedCallback() {
    this._subscribe();
    this._timer = setInterval(() => this._tick(), 1000);
    this._render();
  }

  disconnectedCallback() {
    clearInterval(this._timer);
    this._unsub?.then((off) => off()).catch(() => {});
    this._unsub = null;
  }

  _subscribe() {
    if (this._unsub || !this._hass || !this.isConnected) return;
    this._unsub = this._hass.connection.subscribeMessage(
      (data) => {
        this._data = data;
        this._ui.error = "";
        if (this._ui.tab === "stats") this._loadHealth();
        this._render();
      },
      { type: "gym_tracker/subscribe" }
    );
    this._unsub.catch((err) => {
      this._unsub = null;
      this._ui.error = err.message || "Không kết nối được Gym Tracker";
      this._render();
    });
  }

  async _send(message) {
    this._ui.busy = true;
    this._ui.error = "";
    this._render();
    try {
      return await this._hass.callWS(message);
    } catch (err) {
      this._ui.error = err.message || "Không lưu được";
    } finally {
      this._ui.busy = false;
      this._render();
    }
  }

  /* ---------- data helpers ---------- */

  _exercise(id) {
    return this._data.exercises.find((e) => e.id === id);
  }

  _history(id) {
    return this._data.sets.filter((s) => s.exercise_id === id);
  }

  /* Sets of the most recent day before today. */
  _previous(sets) {
    const today = iso(new Date());
    const last = sets.reduce((d, s) => (s.date < today && s.date > d ? s.date : d), "");
    return { date: last, sets: sets.filter((s) => s.date === last) };
  }

  _select(id) {
    const exercise = this._exercise(id);
    const last = this._history(id).at(-1);
    Object.assign(this._ui, {
      selected: id,
      weight: last ? last.weight : exercise.start,
      reps: last?.reps || 12,
      minutes: last?.minutes ?? 20,
      distance: last?.distance ?? 0,
    });
  }

  /* ---------- events ---------- */

  async _click(event) {
    // A click on the dialog element itself is a click on the backdrop.
    const backdrop = event.target === this._drawer;
    const el = backdrop ? { dataset: { act: "close" } } : event.target.closest("[data-act]");
    if (!el || !this._data) return;
    const { act, value } = el.dataset;
    const ui = this._ui;
    const step = ui.selected ? this._exercise(ui.selected).step : 2.5;
    const clamp = (w) => Math.min(500, Math.max(0, Math.round(w * 100) / 100));

    if (act === "tab") ui.tab = value;
    else if (act === "range") ui.range = Number(value);
    else if (act === "day") ui.day = value;
    else if (act === "group") ui.group = value;
    else if (act === "search") {
      ui.searching = !ui.searching;
      ui.query = "";
    } else if (act === "stop-rest") {
      ui.restStopped = this._data.sets.at(-1)?.id || "";
      localStorage.setItem("gym-tracker-rest", ui.restStopped);
    }
    else if (act === "pick") this._select(value);
    else if (act === "close") {
      ui.selected = null;
      ui.day = "";
    }
    else if (act === "bump") ui.weight = clamp(ui.weight + Number(value) * step);
    else if (act === "weight") ui.weight = Number(value);
    else if (act === "reps") ui.reps = Number(value);
    else if (act === "min-bump") ui.minutes = Math.min(600, Math.max(1, ui.minutes + Number(value)));
    else if (act === "minutes") ui.minutes = Number(value);
    else if (act === "km-bump") ui.distance = Math.min(500, Math.max(0, Math.round((ui.distance + Number(value)) * 10) / 10));
    else if (act === "rep-bump") ui.reps = Math.min(200, Math.max(1, ui.reps + Number(value)));
    else if (act === "adding") ui.adding = !ui.adding;
    else if (act === "new-group") ui.newGroup = value;
    else if (act === "log") {
      if (ui.busy) return;
      const saved = await this._send({
        type: "gym_tracker/log_set",
        exercise_id: ui.selected,
        ...(isCardio(this._exercise(ui.selected))
          ? { minutes: ui.minutes, distance: ui.distance }
          : { weight: ui.weight, reps: ui.reps }),
      });
      if (saved) navigator.vibrate?.(40);
      return;
    } else if (act === "delete") {
      if (confirm("Xóa set này?")) await this._send({ type: "gym_tracker/delete_set", set_id: value });
      return;
    } else if (act === "hide") {
      const name = this._exercise(value).name;
      if (!confirm(`Ẩn bài "${name}" khỏi danh sách? Lịch sử vẫn được giữ.`)) return;
      ui.selected = null;
      await this._send({ type: "gym_tracker/hide_exercise", exercise_id: value });
      return;
    } else if (act === "save-exercise") {
      if (!ui.newName.trim()) return;
      const added = await this._send({
        type: "gym_tracker/add_exercise",
        name: ui.newName.trim(),
        group: ui.newGroup,
      });
      if (added) {
        Object.assign(ui, { adding: false, newName: "", group: added.group });
        // The subscription may not have delivered the new exercise yet.
        if (!this._exercise(added.id)) this._data.exercises.push(added);
        this._select(added.id);
      }
    }
    if (ui.tab === "stats") this._loadHealth();
    this._render();
    if (act === "search" && ui.searching) this.shadowRoot.querySelector("[data-field=query]")?.focus();
  }

  _input(event) {
    const { field } = event.target.dataset;
    if (field === "query") {
      this._ui.query = event.target.value;
      this._filter();
    } else if (field === "minutes" || field === "distance") {
      const value = parseFloat(event.target.value.replace(",", "."));
      if (value >= (field === "minutes" ? 1 : 0) && value <= 500) this._ui[field] = value;
    } else if (field === "weight") {
      const value = parseFloat(event.target.value.replace(",", "."));
      if (value >= 0 && value <= 500) this._ui.weight = value;
    } else if (field === "newName") {
      this._ui.newName = event.target.value;
    }
  }

  _filter() {
    const query = plain(this._ui.query.trim());
    let shown = 0;
    this.shadowRoot.querySelectorAll(".tile[data-name]").forEach((tile) => {
      tile.hidden = !tile.dataset.name.includes(query);
      if (!tile.hidden) shown += 1;
    });
    const none = this.shadowRoot.querySelector(".no-match");
    if (none) none.hidden = shown > 0;
  }

  /* Rest timer: time since the latest set, shown for up to 15 minutes. */
  _tick() {
    const last = this._data?.sets.at(-1);
    const secs = last ? Math.floor((Date.now() - new Date(last.ts)) / 1000) : -1;
    const off = secs < 0 || secs > 900 || last.id === this._ui.restStopped;
    this.shadowRoot.querySelectorAll(".rest").forEach((el) => {
      el.hidden = off;
      el.querySelector("b").textContent = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}`;
    });
  }

  /* Daily statistics are fetched when the tab needs them and kept for five minutes. */
  async _loadHealth() {
    const key = `${this._ui.range}`;
    if (this._healthLoading === key) return;
    if (this._healthKey === key && Date.now() - this._healthAt < 3e5) return;
    this._healthLoading = key;
    try {
      this._health = await loadHealth(this._hass, healthEntities(this._hass, this._config.health), this._ui.range);
      this._healthKey = key;
      this._healthAt = Date.now();
    } catch (err) {
      this._ui.error = err.message || "Không đọc được thống kê";
    }
    this._healthLoading = null;
    this._render();
  }

  /* ---------- rendering ---------- */

  _render() {
    if (!this.isConnected) return;
    const ui = this._ui;
    const body = this._data
      ? ui.tab === "log" ? this._logView() : this._statsView()
      : `<div class="empty">${ui.error ? "" : "Đang tải…"}</div>`;
    const error = ui.error ? `<div class="error">${esc(ui.error)}</div>` : "";
    const field = this.shadowRoot.activeElement?.dataset.field;
    this._app.innerHTML = `${this._data ? this._header() : ""}${error}${body}`;

    let content = "";
    if (this._data && ui.selected && this._exercise(ui.selected)) content = this._logger();
    else if (this._data && ui.day) content = this._dayPanel(ui.day);
    const sheet = this._drawer.firstElementChild;
    const scroll = sheet.scrollTop;
    sheet.innerHTML = content && error + content;
    if (content && !this._drawer.open) {
      this._drawer.showModal();
      sheet.scrollTop = 0;
      // Do not pop up the keyboard by focusing the first input.
      this._drawer.focus();
    } else if (!content && this._drawer.open) this._drawer.close();
    else sheet.scrollTop = scroll;

    this._filter();
    if (field) this.shadowRoot.querySelector(`[data-field="${field}"]`)?.focus();
    this._tick();
  }

  _statsView() {
    const ui = this._ui;
    const trained = new Set(this._data.sets.map((s) => s.date));
    return statsView({
      health: this._health,
      entities: healthEntities(this._hass, this._config.health),
      loading: Boolean(this._healthLoading),
      range: ui.range,
      sets: this._data.sets,
      goals: this._config.goals,
      trained,
    }) + this._historyView();
  }

  _dayPanel(day) {
    const sets = this._data.sets.filter((s) => s.date === day);
    const values = METRICS.filter((m) => this._health?.[m.key]?.has(day)).map(
      (m) => `<div><ha-icon icon="${m.icon}"></ha-icon><span>${m.name}</span><b>${num(Math.round(this._health[m.key].get(day) * 10) / 10)} ${m.unit}</b></div>`
    );
    return `<div class="panel">
      <div class="head">
        <div><h2>${dayLabel(day)}</h2><p>${sets.length ? `${new Set(sets.map((s) => s.exercise_id)).size} bài · ${sets.length} set` : "Không tập"}</p></div>
        <button class="icon" data-act="close" title="Đóng"><ha-icon icon="mdi:close"></ha-icon></button>
      </div>
      ${this._sessionRows(sets, true)}
      ${values.length ? `<div class="label">Sức khỏe trong ngày</div><div class="facts">${values.join("")}</div>` : ""}
    </div>`;
  }

  _header() {
    const sets = this._data.sets;
    const today = sets.filter((s) => s.date === iso(new Date()));
    const monday = new Date();
    monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
    const week = new Set(sets.filter((s) => s.date >= iso(monday)).map((s) => s.date));
    const badge = (icon, label, value) =>
      `<div class="pill"><ha-icon icon="${icon}"></ha-icon><div><span>${label}</span><b>${value}</b></div></div>`;
    return `<header>
      <div class="badges">
        ${badge("mdi:repeat", "Hôm nay", `${new Set(today.map((s) => s.exercise_id)).size} bài · ${today.length} set`)}
        ${today.some((s) => s.minutes) ? badge("mdi:heart-pulse", "Cardio", `${num(today.reduce((t, s) => t + (s.minutes || 0), 0))} phút`) : ""}
        ${badge("mdi:fire", "Tuần này", `${week.size} buổi`)}
        <button class="pill rest" data-act="stop-rest" title="Dừng đếm" hidden><ha-icon icon="mdi:timer-outline"></ha-icon><div><span>Đang nghỉ</span><b></b></div><ha-icon class="stop" icon="mdi:close"></ha-icon></button>
      </div>
      ${this._config.tab ? "" : `<nav>
        ${[["log", "mdi:pencil-plus-outline", "Nhập liệu"], ["stats", "mdi:chart-bar", "Thống kê"]]
          .map(([id, icon, name]) =>
            `<button data-act="tab" data-value="${id}" class="${this._ui.tab === id ? "on" : ""}">
              <ha-icon icon="${icon}"></ha-icon>${name}</button>`)
          .join("")}
      </nav>`}
    </header>`;
  }

  _logView() {
    const ui = this._ui;
    const visible = this._data.exercises.filter((e) => !e.hidden);
    const list = visible.filter((e) => ui.searching || ui.group === "all" || e.group === ui.group);
    const chips = [["all", { name: "Tất cả", icon: "mdi:view-grid", }], ...Object.entries(GROUPS)]
      .map(([id, g]) =>
        `<button class="chip ${ui.group === id ? "on" : ""}" data-act="group" data-value="${id}">
          <ha-icon icon="${g.icon}"></ha-icon>${g.name}</button>`)
      .join("");
    // Exercises trained most often come first (then most recent); never-used ones keep catalogue order.
    const usage = new Map();
    for (const s of this._data.sets) {
      const u = usage.get(s.exercise_id) || { days: new Set(), last: "" };
      u.days.add(s.date);
      if (s.date > u.last) u.last = s.date;
      usage.set(s.exercise_id, u);
    }
    const rank = (e) => usage.get(e.id)?.days.size || 0;
    const recent = (e) => usage.get(e.id)?.last || "";
    const tiles = [...list]
      .sort((a, b) => rank(b) - rank(a) || recent(b).localeCompare(recent(a)))
      .map((e) => {
        const g = GROUPS[e.group] || GROUPS.core;
        const history = this._history(e.id);
        const last = history.at(-1);
        const done = history.filter((s) => s.date === iso(new Date())).length;
        return `<button class="tile ${ui.selected === e.id ? "on" : ""}" data-name="${esc(plain(`${e.name} ${ALIASES[e.id] || ALIASES[mediaKey(e)] || ""}`))}" data-act="pick" data-value="${esc(e.id)}">
          <span class="badge">${figure(e)}</span>
          <span class="text"><span class="name">${esc(e.name)}</span>
          <span class="meta">${last ? `<b>${describe(last)}${last.reps ? ` × ${last.reps}` : ""}</b> · ${dayLabel(last.date)}` : "Chưa tập"}</span></span>
          ${done ? `<span class="done">${done}</span>` : ""}
        </button>`;
      })
      .join("");

    return `<main>
      <section class="picker">
        <div class="filters">
          <button class="chip search ${ui.searching ? "on" : ""}" data-act="search" title="Tìm bài tập" aria-label="Tìm bài tập">
            <ha-icon icon="${ui.searching ? "mdi:close" : "mdi:magnify"}"></ha-icon></button>
          ${ui.searching
            ? `<input class="query" type="search" data-field="query" placeholder="Tìm bài tập…" value="${esc(ui.query)}">`
            : `<div class="chips">${chips}</div>`}
        </div>
        <div class="empty no-match" hidden>Không có bài tập phù hợp.</div>
        <div class="tiles">${tiles}
          <button class="tile add" data-act="adding"><span class="badge"><ha-icon icon="mdi:plus"></ha-icon></span><span class="text"><span class="name">Thêm bài tập</span></span></button>
        </div>
        ${ui.adding ? this._addForm() : ""}
      </section>
    </main>`;
  }

  _addForm() {
    const ui = this._ui;
    return `<div class="panel form">
      <input data-field="newName" maxlength="60" placeholder="Tên bài tập, ví dụ: Hack Squat" value="${esc(ui.newName)}">
      <div class="chips">${Object.entries(GROUPS)
        .map(([id, g]) => `<button class="chip ${ui.newGroup === id ? "on" : ""}" data-act="new-group" data-value="${id}">${g.name}</button>`)
        .join("")}</div>
      <button class="primary" data-act="save-exercise">Thêm vào danh sách</button>
    </div>`;
  }

  _logger() {
    const ui = this._ui;
    const e = this._exercise(ui.selected);
    const g = GROUPS[e.group] || GROUPS.core;
    const history = this._history(e.id);
    const today = history.filter((s) => s.date === iso(new Date()));
    const previous = this._previous(history);
    const best = history.reduce((m, s) => Math.max(m, s.weight), 0);
    const base = previous.sets.length
      ? Math.max(...previous.sets.map((s) => s.weight))
      : history.at(-1)?.weight ?? e.start;
    const quick = [...new Set([base - e.step, base, base + e.step, base + 2 * e.step, base + 3 * e.step])]
      .filter((w) => w >= 0);
    const tops = [...groupBy(history, "date")]
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-12)
      .map(([date, sets]) => ({ date, top: Math.max(...sets.map((s) => s.weight)) }));
    const max = Math.max(...tops.map((t) => t.top), 1);

    if (isCardio(e)) return this._cardioLogger(e, history, today, previous);
    return `<div class="panel logger">
      <div class="head">
        <span class="badge large">${figure(e)}</span>
        <div><h2>${esc(e.name)}</h2><p>${g.name}</p></div>
        <button class="pill rest" data-act="stop-rest" title="Dừng đếm" hidden><ha-icon icon="mdi:timer-outline"></ha-icon><div><span>Đang nghỉ</span><b></b></div></button>
        <button class="icon" data-act="hide" data-value="${esc(e.id)}" title="Ẩn bài tập"><ha-icon icon="mdi:eye-off-outline"></ha-icon></button>
        <button class="icon" data-act="close" title="Đóng"><ha-icon icon="mdi:close"></ha-icon></button>
      </div>
      ${demo(e)}
      <div class="dial">
        <button data-act="bump" data-value="-1">−${num(e.step)}</button>
        <div class="gauge">${gauge(best ? ui.weight / Math.max(best, ui.weight) : 0)}
          <label><input data-field="weight" inputmode="decimal" value="${num(ui.weight)}"><span>kg</span></label>
          <small>${best ? `/ kỷ lục ${num(best)}` : ""}</small>
        </div>
        <button data-act="bump" data-value="1">+${num(e.step)}</button>
      </div>
      <div class="quick">${quick
        .map((w) => `<button class="${w === ui.weight ? "on" : ""}" data-act="weight" data-value="${w}">${num(w)}</button>`)
        .join("")}</div>
      <div class="label">Số reps</div>
      <div class="quick">
        <button data-act="rep-bump" data-value="-1">−</button>
        ${REPS.map((r) => `<button class="${r === ui.reps ? "on" : ""}" data-act="reps" data-value="${r}">${r}</button>`).join("")}
        <button data-act="rep-bump" data-value="1">+</button>
      </div>
      <button class="primary" data-act="log" ${ui.busy ? "disabled" : ""}>
        <ha-icon icon="mdi:check-bold"></ha-icon> Ghi set ${today.length + 1} · ${num(ui.weight)} kg × ${ui.reps}
      </button>
      ${today.length ? `<div class="label">Hôm nay</div>${this._setChips(today, true)}` : ""}
      ${previous.date ? `<div class="label">Lần trước · ${dayLabel(previous.date)}</div>${this._setChips(previous.sets)}` : ""}
      ${tops.length > 1 ? `<div class="label">Mức tạ cao nhất theo buổi</div>
        <div class="bars">${tops
          .map((t) => `<div class="${t.date === iso(new Date()) ? "now" : ""}"><em>${num(t.top)}</em><i style="height:${Math.max(4, (t.top / max) * 64)}px"></i><span>${t.date.slice(8)}/${t.date.slice(5, 7)}</span></div>`)
          .join("")}</div>` : ""}
    </div>`;
  }

  _cardioLogger(e, history, today, previous) {
    const ui = this._ui;
    const longest = history.reduce((m, s) => Math.max(m, s.minutes || 0), 0);
    const days = [...groupBy(history, "date")]
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-12)
      .map(([date, sets]) => ({ date, total: sets.reduce((t, s) => t + (s.minutes || 0), 0) }));
    const max = Math.max(...days.map((d) => d.total), 1);
    return `<div class="panel logger">
      <div class="head">
        <span class="badge large">${figure(e)}</span>
        <div><h2>${esc(e.name)}</h2><p>Cardio</p></div>
        <button class="icon" data-act="hide" data-value="${esc(e.id)}" title="Ẩn bài tập"><ha-icon icon="mdi:eye-off-outline"></ha-icon></button>
        <button class="icon" data-act="close" title="Đóng"><ha-icon icon="mdi:close"></ha-icon></button>
      </div>
      ${demo(e)}
      <div class="dial">
        <button data-act="min-bump" data-value="-1">−1</button>
        <div class="gauge">${gauge(ui.minutes / 60)}
          <label><input data-field="minutes" inputmode="decimal" value="${num(ui.minutes)}"><span>phút</span></label>
          <small>${longest ? `/ lâu nhất ${num(longest)}` : ""}</small>
        </div>
        <button data-act="min-bump" data-value="1">+1</button>
      </div>
      <div class="quick">${MINUTES
        .map((m) => `<button class="${m === ui.minutes ? "on" : ""}" data-act="minutes" data-value="${m}">${m}</button>`)
        .join("")}</div>
      <div class="label">Quãng đường (km) · không bắt buộc</div>
      <div class="quick distance">
        <button data-act="km-bump" data-value="-0.5">−0,5</button>
        <input data-field="distance" inputmode="decimal" value="${num(ui.distance)}">
        <button data-act="km-bump" data-value="0.5">+0,5</button>
      </div>
      <button class="primary" data-act="log" ${ui.busy ? "disabled" : ""}>
        <ha-icon icon="mdi:check-bold"></ha-icon> Ghi ${describe({ minutes: ui.minutes, distance: ui.distance })}
      </button>
      ${today.length ? `<div class="label">Hôm nay</div>${this._setChips(today, true)}` : ""}
      ${previous.date ? `<div class="label">Lần trước · ${dayLabel(previous.date)}</div>${this._setChips(previous.sets)}` : ""}
      ${days.length > 1 ? `<div class="label">Số phút theo buổi</div>
        <div class="bars">${days
          .map((d) => `<div class="${d.date === iso(new Date()) ? "now" : ""}"><em>${num(d.total)}</em><i style="height:${Math.max(4, (d.total / max) * 64)}px"></i><span>${d.date.slice(8)}/${d.date.slice(5, 7)}</span></div>`)
          .join("")}</div>` : ""}
    </div>`;
  }

  _setChips(sets, removable = false) {
    return `<div class="sets">${sets
      .map((s) => `<span>${s.minutes !== undefined ? describe(s) : `${num(s.weight)}<small>kg</small> × ${s.reps}`}${
        removable ? `<button data-act="delete" data-value="${s.id}" title="Xóa set">✕</button>` : ""
      }</span>`)
      .join("")}</div>`;
  }

  _sessionRows(sets, removable) {
    return [...groupBy(sets, "exercise_id")]
      .map(([id, items]) => {
        const e = this._exercise(id);
        const g = GROUPS[e?.group] || GROUPS.core;
        return `<div class="row">
          <span class="badge">${figure(e)}</span>
          <div><div class="title">${esc(e?.name || id)}<b>${best(items)}</b></div>
          ${this._setChips(items, removable)}</div>
        </div>`;
      })
      .join("");
  }

  _historyView() {
    const days = [...groupBy(this._data.sets, "date")].sort(([a], [b]) => b.localeCompare(a)).slice(0, 30);
    if (!days.length) return `<div class="panel empty">Chưa có buổi tập nào.</div>`;
    return `<h2 class="section">Lịch sử tập luyện</h2><div class="history">${days
      .map(([date, sets]) => {
        const exercises = [...groupBy(sets, "exercise_id").keys()].map((id) => this._exercise(id));
        return `<button class="panel session" data-act="day" data-value="${date}">
          <h3><ha-icon icon="mdi:calendar-check"></ha-icon> ${dayLabel(date)}
            <small>${exercises.length} bài · ${sets.length} set</small></h3>
          <span class="thumbs">${exercises.map((e) => `<span class="badge">${figure(e)}</span>`).join("")}</span>
        </button>`;
      })
      .join("")}</div>`;
  }
}

/* Follows the Graphite Pulse theme used by the main dashboard; falls back to core HA variables. */
const STYLE = `
:host { display:block; container-type:inline-size;
  --blue:var(--gp-blue, var(--primary-color)); --orange:var(--gp-orange, var(--accent-color));
  --soft:var(--gp-surface-2, rgba(127,127,127,.1)); --muted:var(--gp-muted, rgba(127,127,127,.2));
  --line:var(--gp-line, var(--divider-color)); --dim:var(--secondary-text-color); }
* { box-sizing:border-box; margin:0; padding:0; }
[hidden] { display:none !important; }
.app { max-width:1400px; margin:0 auto; padding:16px 8px 32px; display:flex; flex-direction:column; gap:16px;
  color:var(--primary-text-color); font-family:var(--font-family, var(--ha-font-family-body, inherit)); }
button, input { font:inherit; color:inherit; border:0; background:none; }
button { cursor:pointer; -webkit-tap-highlight-color:transparent; touch-action:manipulation; }
button:active { transform:scale(.97); }
button:focus-visible, input:focus-visible { outline:2px solid var(--blue); outline-offset:2px; }
ha-icon { --mdc-icon-size:20px; }

.pill, .chip, nav, .tile, .panel {
  background:var(--ha-card-background, var(--card-background-color));
  border:1px solid var(--ha-card-border-color, var(--divider-color));
  box-shadow:var(--ha-card-box-shadow, none);
  -webkit-backdrop-filter:var(--ha-card-backdrop-filter, none); backdrop-filter:var(--ha-card-backdrop-filter, none); }

header { display:flex; flex-direction:column; align-items:center; gap:12px; }
.badges { display:flex; flex-wrap:wrap; justify-content:center; gap:8px; }
.pill { display:flex; align-items:center; gap:8px; height:38px; padding:0 14px 0 10px; border-radius:999px; }
.pill ha-icon { color:var(--orange); --mdc-icon-size:18px; }
.pill span { display:block; font-size:10px; line-height:12px; color:var(--dim); }
.pill b { display:block; font-size:12.5px; line-height:15px; font-weight:500; font-variant-numeric:tabular-nums; }
nav { display:flex; gap:4px; border-radius:999px; padding:4px; }
nav button { border-radius:999px; padding:7px 20px; display:flex; gap:8px; align-items:center; font-size:13px; font-weight:500; color:var(--dim); }
nav button.on { background:var(--soft); color:var(--primary-text-color); }
nav button.on ha-icon { color:var(--blue); }

main { min-width:0; }
.picker { min-width:0; }
.chips { display:flex; gap:8px; overflow-x:auto; padding:2px 0 8px; scrollbar-width:none; }
.chip { flex:none; display:flex; align-items:center; gap:6px; height:34px; padding:0 14px; border-radius:999px; font-size:13px; font-weight:500; box-shadow:none; }
.chip ha-icon { color:var(--dim); --mdc-icon-size:16px; }
.chip.on { border-color:var(--blue); color:var(--blue); }
.chip.on ha-icon { color:var(--blue); }

.ranges { display:flex; flex-wrap:wrap; gap:8px; align-items:center; }
.legend { margin-left:auto; display:flex; align-items:center; gap:6px; font-size:12px; color:var(--dim); }
.legend i { width:10px; height:10px; border-radius:3px; background:var(--orange); }
.legend i.trained { background:var(--blue); }
.overview { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(360px,100%),1fr)); gap:14px; }
.chart { width:100%; height:96px; display:block; }
.chart .bar.orange, .chart .bar.blue { fill:var(--orange); } .chart .bar.blue { fill:var(--blue); }
.chart .faded { opacity:.45; }
.chart .deep { fill:var(--gp-violet, #7b6bf0); } .chart .rem { fill:var(--blue); } .chart .light { fill:var(--muted); }
.chart .line { fill:none; stroke-width:2; vector-effect:non-scaling-stroke; stroke-linejoin:round; }
.chart .line.orange { stroke:var(--orange); } .chart .line.blue { stroke:var(--blue); }
.chart .fill { fill:var(--orange); opacity:.18; }
.chart .dot { fill:none; stroke-width:5; stroke-linecap:round; vector-effect:non-scaling-stroke; }
.chart .dot.orange { stroke:var(--orange); } .chart .dot.blue { stroke:var(--blue); } .chart .dot.muted { stroke:var(--gp-text-3, #a1a1a8); }
.chart .goal { stroke:var(--dim); stroke-dasharray:4 4; vector-effect:non-scaling-stroke; }
.chart .usual { fill:var(--blue); opacity:.1; }
.chart .hit { fill:transparent; cursor:pointer; } .chart .hit:hover { fill:var(--soft); }
.keys { display:flex; gap:6px; align-items:center; font-size:11px; color:var(--dim); }
.keys i { width:9px; height:9px; border-radius:3px; margin-left:6px; }
.keys .deep { background:var(--gp-violet, #7b6bf0); } .keys .rem { background:var(--blue); } .keys .light { background:var(--muted); }
.water { display:flex; gap:16px; align-items:center; }
.water svg { width:96px; flex:none; }
.water circle { fill:none; stroke-width:10; } .water .track { stroke:var(--muted); } .water .done-ring { stroke:var(--blue); stroke-linecap:round; }
.water text { text-anchor:middle; font-size:16px; fill:var(--primary-text-color); }
.drops { flex:1; display:grid; grid-template-columns:repeat(7,1fr); gap:6px; }
.drops button { aspect-ratio:1; border-radius:50%; background:linear-gradient(to top, var(--blue) var(--p), var(--muted) var(--p)); }
.drops button.none { background:none; border:1px dashed var(--gp-outline, var(--divider-color)); }
.heat { max-width:420px; width:100%; margin:0 auto; display:grid; grid-template-rows:repeat(7,1fr); grid-auto-flow:column; grid-auto-columns:1fr; gap:4px; }
.heat button, .heat span { aspect-ratio:1; border-radius:4px; min-width:0; }
.heat button { background:var(--muted); }
.heat .l1 { background:color-mix(in srgb, var(--blue) 40%, transparent); }
.heat .l2 { background:color-mix(in srgb, var(--blue) 70%, transparent); }
.heat .l3 { background:var(--blue); }
.insight { display:flex; gap:12px; align-items:flex-start; padding:10px 0; border-top:1px solid var(--line); }
.insight ha-icon { flex:none; width:34px; height:34px; border-radius:12px; background:var(--muted); color:var(--dim); display:flex; align-items:center; justify-content:center; --mdc-icon-size:18px; }
.insight.good ha-icon { color:var(--gp-green, #1faf5e); } .insight.bad ha-icon { color:var(--orange); }
.insight b { display:block; font-weight:500; font-size:14px; }
.insight span { font-size:12.5px; color:var(--dim); line-height:1.45; }
.factors { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(220px,100%),1fr)); gap:16px; }
h4 { font-size:13.5px; font-weight:500; display:flex; gap:6px; align-items:center; margin-bottom:6px; }
h4 ha-icon { color:var(--blue); --mdc-icon-size:18px; }
.effect { display:grid; grid-template-columns:1fr auto; gap:0 8px; padding:6px 0; border-top:1px solid var(--line); font-size:12.5px; }
.effect b { font-weight:500; text-align:right; } .effect.good b { color:var(--gp-green, #1faf5e); } .effect.bad b { color:var(--orange); }
.effect small { grid-column:1 / -1; color:var(--dim); font-size:11px; }
.scatter { width:100%; display:block; border-left:1px solid var(--line); border-bottom:1px solid var(--line); }
.scatter circle { fill:var(--blue); opacity:.65; cursor:pointer; }
.axis { display:flex; justify-content:space-between; font-size:11px; color:var(--dim); }
.metrics { display:grid; grid-template-columns:minmax(0,1fr); grid-auto-rows:1fr; gap:14px; }
.metric { min-width:0; }
.metric > .chart { flex:1 0 96px; }
.metric > .water { flex:1; }
.metric > .label { margin-top:auto; }
/* The calendar and scatter plot take up the height their neighbour adds. */
.overview .heat { margin:auto; }
.overview .scatter { flex:1 0 auto; }
@container (min-width:660px) {
  .metrics { grid-template-columns:repeat(2,minmax(0,1fr)); }
  .metric:last-child:nth-child(odd) { grid-column:span 2; }
}
@container (min-width:1160px) {
  .metrics { grid-template-columns:repeat(4,minmax(0,1fr)); }
  .metric:last-child:nth-child(odd) { grid-column:auto; }
  .metric:last-child:nth-child(4n+1) { grid-column:span 4; }
  .metric:last-child:nth-child(4n+2) { grid-column:span 3; }
  .metric:last-child:nth-child(4n+3) { grid-column:span 2; }
}
.value { font-size:34px; line-height:1; font-variant-numeric:tabular-nums; }
.value span { font-size:14px; color:var(--dim); margin-left:6px; }
.spark { display:flex; align-items:stretch; gap:2px; height:72px; }
.spark button { flex:1; min-width:0; display:flex; align-items:flex-end; }
.spark i { width:100%; border-radius:3px; background:var(--orange); }
.spark .trained i { background:var(--blue); }
.spark .picked { background:var(--soft); border-radius:4px; }
table { width:100%; border-collapse:collapse; font-size:13px; font-variant-numeric:tabular-nums; }
th { font-weight:400; font-size:12px; color:var(--dim); text-align:right; padding:4px 0 8px 8px; }
td { text-align:right; padding:8px 0 8px 8px; border-top:1px solid var(--line); }
td:first-child { text-align:left; padding-left:0; }
td b { font-weight:500; }
td em { font-style:normal; color:var(--dim); font-size:11px; }
td.wait { color:var(--dim); font-size:12px; }
.section { padding:8px 4px 0; color:var(--dim); }
h3 .close { margin-left:auto; }
.filters { display:flex; gap:8px; align-items:flex-start; }
.filters .chips { flex:1; min-width:0; }
.chip.search { width:34px; padding:0; justify-content:center; }
.query { flex:1; min-width:0; height:34px; margin-bottom:8px; padding:0 14px; border-radius:999px; background:var(--soft); font-size:14px; }
.pill.rest .stop { color:var(--dim); --mdc-icon-size:14px; margin-left:2px; }
.tiles { display:grid; grid-template-columns:repeat(auto-fill,minmax(min(210px,100%),1fr)); gap:8px; margin-top:4px; }
.tile { position:relative; text-align:left; display:flex; align-items:center; gap:12px; min-height:68px; padding:12px 14px; border-radius:var(--border-radius, 18px); }
.tile.on { border-color:var(--blue); }
.figure { width:92%; height:92%; fill:none; stroke-linecap:round; stroke-linejoin:round; overflow:visible; }
.figure .b, .figure .f { stroke:var(--primary-text-color); stroke-width:3.4; }
.figure .f { opacity:.4; }
.figure .hd { fill:var(--primary-text-color); stroke:none; }
.figure .e { stroke:var(--blue); stroke-width:2.2; }
.figure .cab { stroke:var(--blue); stroke-width:1.2; opacity:.7; }
.figure .plate { fill:var(--blue); stroke:none; }
.demo { margin:0; line-height:0; display:grid; place-items:center; }
.demo .figure { width:min(100%,340px); height:auto; aspect-ratio:4/3; }
.demo .figure .b, .demo .figure .f { stroke-width:2.4; }
.demo .figure .e { stroke-width:1.6; }
.demo.media { background:#fff; border-radius:20px; padding:10px; border:1px solid rgba(15,23,42,.08); width:min(100%,300px); aspect-ratio:1/1; margin:0 auto; overflow:hidden; box-shadow:0 4px 18px rgba(0,0,0,.08); }
.ex-anim { width:100%; height:100%; object-fit:contain; display:block; }
.badge.large { width:76px; height:76px; border-radius:20px; }
.quick.distance input { flex:2; min-width:0; text-align:center; border-radius:999px; background:var(--soft); font-size:18px; }
.badge { flex:none; width:52px; height:52px; border-radius:14px; display:grid; place-items:center; background:var(--muted); color:var(--dim); overflow:hidden; }
.badge:has(.ex-icon) { background:#fff; padding:2px; border:1px solid rgba(15,23,42,.08); }
.ex-icon { width:100%; height:100%; object-fit:contain; display:block; }
.tile.on .badge, .logger .badge { color:var(--blue); }
.session { text-align:left; width:100%; }
.thumbs { display:flex; flex-wrap:wrap; gap:6px; }
.thumbs .badge { width:44px; height:44px; }
.text { display:flex; flex-direction:column; min-width:0; flex:1; }
.name { font-weight:500; font-size:14px; line-height:1.3; }
.meta { font-size:12.5px; color:var(--dim); }
.done { flex:none; min-width:22px; height:22px; border-radius:99px; background:var(--orange); color:#fff; font-size:11.5px; font-weight:600; display:grid; place-items:center; }
.tile.add { border-style:dashed; border-color:var(--gp-outline, var(--divider-color)); box-shadow:none; color:var(--dim); }

.panel { border-radius:var(--border-radius, 18px); padding:22px 24px; display:flex; flex-direction:column; gap:14px; }
.form { margin-top:10px; }
.form input { padding:12px 16px; border-radius:14px; background:var(--soft); width:100%; }
.head { display:flex; align-items:center; gap:12px; }
.head > div { flex:1; min-width:0; }
h2 { font-size:16.8px; font-weight:500; }
.head p { font-size:12.5px; color:var(--dim); }
.icon { width:34px; height:34px; border-radius:99px; color:var(--dim); }

.dial { display:grid; grid-template-columns:56px minmax(0,1fr) 56px; gap:8px; align-items:center; }
.dial > button { height:56px; border-radius:14px; font-size:15px; font-weight:500; background:var(--soft); }
.gauge { position:relative; width:100%; max-width:230px; margin:0 auto; }
.gauge svg { width:100%; display:block; }
.gauge line { stroke:var(--muted); stroke-width:6.5; stroke-linecap:round; }
.gauge line.on { stroke:var(--blue); }
.gauge label { position:absolute; inset:36% 18% auto; display:flex; flex-direction:column; align-items:center; line-height:1; }
.gauge input { width:100%; text-align:center; font-size:38px; letter-spacing:-.02em; font-variant-numeric:tabular-nums; }
.gauge span { font-size:12px; color:var(--dim); }
.gauge small { position:absolute; bottom:0; left:0; right:0; text-align:center; font-size:11px; color:var(--gp-text-3, var(--dim)); }

.quick { display:flex; gap:6px; }
.quick button { flex:1; min-width:0; height:36px; border-radius:999px; font-size:13px; background:var(--soft); font-variant-numeric:tabular-nums; }
.quick button.on { background:var(--blue); color:#fff; }
.label { font-size:12.5px; color:var(--dim); }
.primary { display:flex; justify-content:center; align-items:center; gap:8px; min-height:48px; border-radius:999px; background:var(--blue); color:#fff; font-weight:500; font-size:15px; }
.primary:disabled { opacity:.5; }
.sets { display:flex; flex-wrap:wrap; gap:6px; }
.sets span { display:inline-flex; align-items:center; gap:3px; height:28px; padding:0 12px; border-radius:999px; font-size:12.5px; background:var(--soft); font-variant-numeric:tabular-nums; }
.sets small { color:var(--dim); }
.sets button { margin-right:-8px; padding:4px 8px; color:var(--dim); font-size:11px; }
.bars { display:flex; align-items:flex-end; gap:5px; }
.bars div { flex:1; max-width:40px; display:flex; flex-direction:column; align-items:center; gap:4px; min-width:0; }
.bars i { width:100%; border-radius:4px; background:var(--orange); }
.bars .now i { background:var(--blue); }
.bars em { font-style:normal; font-size:10.5px; }
.bars span { font-size:9.5px; color:var(--dim); }
h3 { font-size:16.8px; font-weight:500; display:flex; align-items:center; gap:8px; flex-wrap:wrap; color:color-mix(in srgb, var(--primary-text-color) 65%, transparent); }
h3 small { margin-left:auto; font-weight:400; font-size:12.5px; color:var(--dim); }
.row { display:flex; gap:12px; align-items:flex-start; }
.row + .row { border-top:1px solid var(--line); padding-top:14px; }
.row > div { flex:1; min-width:0; display:flex; flex-direction:column; gap:8px; }
.title { display:flex; justify-content:space-between; gap:8px; font-weight:500; font-size:14px; }
.title b { font-weight:500; font-variant-numeric:tabular-nums; }
.drawer { position:fixed; inset:0 0 0 auto; margin:0; width:min(460px,100vw); max-width:100vw; height:100dvh; max-height:100dvh;
  border:0; padding:0; color:var(--primary-text-color); font-family:var(--font-family, var(--ha-font-family-body, inherit));
  background:var(--ha-dialog-surface-background, var(--card-background-color, #fff)); box-shadow:-12px 0 40px rgba(0,0,0,.25); overflow:hidden; outline:none;
  -webkit-backdrop-filter:var(--ha-dialog-surface-backdrop-filter, none); backdrop-filter:var(--ha-dialog-surface-backdrop-filter, none); }
.drawer[open] { animation:from-right .22s ease-out; }
.drawer::backdrop { background:var(--gp-scrim, rgba(0,0,0,.45)); -webkit-backdrop-filter:blur(2px); backdrop-filter:blur(2px); }
.sheet { height:100%; overflow-y:auto; overscroll-behavior:contain; padding-bottom:env(safe-area-inset-bottom); }
.sheet .panel { border:0; box-shadow:none; background:none; -webkit-backdrop-filter:none; backdrop-filter:none; padding-top:calc(18px + env(safe-area-inset-top)); }
.sheet .error { margin:12px; }
.head .pill.rest { height:34px; }
.facts div { display:flex; align-items:center; gap:10px; padding:9px 0; border-top:1px solid var(--line); font-size:13.5px; }
.facts ha-icon { color:var(--dim); --mdc-icon-size:18px; }
.facts span { flex:1; }
.facts b { font-weight:500; font-variant-numeric:tabular-nums; }
/* Phone: a sheet rising from the bottom. */
@media (max-width:700px) {
  .drawer { inset:auto 0 0 0; width:100vw; height:auto; max-height:92dvh; border-radius:26px 26px 0 0; }
  .drawer[open] { animation:from-bottom .22s ease-out; }
  .sheet { height:auto; max-height:92dvh; }
  .sheet .panel { padding-top:18px; }
}
@keyframes from-right { from { transform:translateX(100%); } }
@keyframes from-bottom { from { transform:translateY(100%); } }
.history { display:grid; grid-template-columns:repeat(auto-fill,minmax(min(340px,100%),1fr)); gap:14px; }
.empty { color:var(--dim); font-size:14px; text-align:center; padding:14px; }
.error { border:1px solid var(--error-color); color:var(--error-color); border-radius:16px; padding:12px 16px; font-size:14px; }

@container (max-width:520px) {
  .tiles { grid-template-columns:repeat(2,minmax(0,1fr)); }
  .tile { gap:10px; padding:10px; }
  .tile .badge { width:44px; height:44px; }
  .name { font-size:13px; }
  .meta { font-size:11.5px; }
  .done { position:absolute; top:-4px; right:-2px; }
  .panel { padding:18px 16px; }
}
`;

customElements.define("gym-tracker-card", GymTrackerCard);
window.customCards = window.customCards || [];
window.customCards.push({
  type: "gym-tracker-card",
  name: "Gym Tracker",
  description: "Ghi mức tạ và theo dõi buổi tập",
});
