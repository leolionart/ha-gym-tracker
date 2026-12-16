/* Gym Tracker card. Served and registered by the gym_tracker integration. */
// Same cache-busting query as this file, so both are always the version on disk.
const { statsView, healthEntities, loadHealth, METRICS } = await import(`./stats.js${new URL(import.meta.url).search}`);

const GROUPS = {
  chest: { name: "Ngực", icon: "mdi:weight-lifter" },
  back: { name: "Lưng", icon: "mdi:rowing" },
  shoulders: { name: "Vai", icon: "mdi:human-handsup" },
  arms: { name: "Tay", icon: "mdi:arm-flex" },
  legs: { name: "Chân", icon: "mdi:run-fast" },
  core: { name: "Bụng", icon: "mdi:human" },
  cardio: { name: "Cardio", icon: "mdi:heart-pulse" },
};
const REPS = [5, 6, 8, 10, 12, 15];
const MINUTES = [10, 15, 20, 30, 45, 60];
/* Original pose drawings, 48x48. `b` = body, `e` = equipment (accent colour), h = head. */
const POSES = {
  bench_press: { h: [9, 28], b: "M14 31H28L36 30L39 43M18 31L22 24L18 17", e: "M6 36H36M10 36V43M32 36V43", w: [[18, 13, 6]] },
  incline_db_press: { h: [9, 17], b: "M14 22L26 33L35 31L39 43M17 25L25 19L22 11", e: "M8 24L23 37H34M13 29V43M30 37V43M16 9H28M16 5V13M28 5V13" },
  chest_fly: { h: [24, 9], b: "M24 15V31L17 36V44M24 31L31 36V44M24 19L14 21L11 11M24 19L34 21L37 11", e: "M11 6V16M37 6V16M15 33H33" },
  cable_crossover: { h: [24, 9], b: "M24 15V29L18 44M24 29L30 44M24 18L15 22L21 31M24 18L33 22L27 31", e: "M4 4V44M44 4V44M4 5L21 31M44 5L27 31" },
  lat_pulldown: { h: [24, 17], b: "M24 23V33L16 36V45M24 33L32 36V45M24 24L15 19L12 9M24 24L33 19L36 9", e: "M24 1V8M7 11L12 8H36L41 11M18 37H30" },
  seated_row: { h: [12, 13], b: "M13 18L15 33L27 28L36 35M14 22L20 29L27 23", e: "M6 37H20M37 28L40 40M27 23H45M45 10V42" },
  barbell_row: { h: [37, 14], b: "M32 18L17 24L22 33L18 44M28 20V32", e: "M7 45H41", w: [[28, 35, 6]] },
  deadlift: { h: [33, 11], b: "M29 15L17 27L29 30L24 43M27 18L31 34", e: "M6 45H43", w: [[31, 38, 6]] },
  pull_up: { h: [24, 12], b: "M16 6L18 17L24 20L30 17L32 6M24 20V31L20 38L23 45M24 31L28 38L26 45", e: "M5 6H43" },
  shoulder_press: { h: [24, 15], b: "M24 21V33L17 37V45M24 33L31 37V45M24 24L15 23V12M24 24L33 23V12", e: "M10 10H20M10 6V14M28 10H38M38 6V14M18 35H30" },
  lateral_raise: { h: [24, 9], b: "M24 15V29L19 44M24 29L29 44M24 18L8 21M24 18L40 21", e: "M7 16V26M41 16V26" },
  face_pull: { h: [15, 10], b: "M15 16L17 29L12 44M17 29L23 44M16 19L29 20L21 14", e: "M21 14L44 9M44 4V44M21 10V18" },
  biceps_curl: { h: [20, 9], b: "M20 15V29L16 44M20 29L25 44M20 18L21 27L30 21", e: "M35 31Q40 27 37 22", w: [[32, 19, 4]] },
  hammer_curl: { h: [24, 9], b: "M24 15V30L19 44M24 30L29 44M24 18L16 27L13 19M24 18L32 27L35 19", e: "M13 12V23M10 12H16M10 23H16M35 12V23M32 12H38M32 23H38" },
  triceps_pushdown: { h: [18, 9], b: "M18 15L20 29L16 44M20 29L26 44M19 18L22 27L31 34", e: "M38 3L32 33M27 35H36" },
  squat: { h: [26, 9], b: "M23 14L17 28L32 31L27 43M23 17L29 23L19 16", e: "M8 45H40", w: [[17, 14, 6]] },
  leg_press: { h: [8, 18], b: "M11 23L18 37L28 26L35 22M13 27L21 34", e: "M5 25L15 41H24M31 13L43 30M25 45L45 32" },
  leg_extension: { h: [18, 10], b: "M18 16V30H30L41 25M18 19L24 28", e: "M12 15V34H27M16 34V45", w: [[40, 30, 3]] },
  leg_curl: { h: [8, 24], b: "M13 28H27H37L34 16M15 28L12 33", e: "M6 33H36M11 33V43M30 33V43", w: [[38, 14, 3]] },
  romanian_deadlift: { h: [37, 15], b: "M32 18L17 19L21 31L20 44M29 19V33", e: "M8 45H42", w: [[29, 37, 5]] },
  calf_raise: { h: [24, 7], b: "M23 13V27L24 37L29 36M23 15L29 20L18 14", e: "M27 39H41V45H27ZM39 29V18M35 22L39 18L43 22", w: [[17, 13, 5]] },
  cable_crunch: { h: [30, 19], b: "M25 23Q15 22 15 33L24 43H9M23 24L32 29L32 17", e: "M32 17L41 4M41 2V45" },
  hanging_leg_raise: { h: [16, 13], b: "M21 6V19L20 31L40 28M20 31L39 33", e: "M6 6H42" },
  treadmill: { h: [25, 7], b: "M23 13L19 26L28 30L26 39M19 26L14 34L6 33M22 16L30 21L35 17M22 16L14 18L12 25", e: "M5 43H40M37 43L43 17H36" },
  incline_walk: { h: [23, 8], b: "M22 14L21 26L27 31L29 37M21 26L18 34L14 41M22 17L29 23", e: "M4 46L43 33M39 34V15H32" },
  cycling: { h: [27, 9], b: "M24 14L19 25L29 29L26 39M24 17L31 22L37 19", e: "M10 45H43M14 27H24M19 27L25 39L34 35L37 18H41", c: [[34, 35, 9]] },
  elliptical: { h: [19, 8], b: "M19 14L20 27L26 34L23 41M20 27L14 33L11 40M19 17L26 22L32 14", e: "M5 45H43M34 8L28 42M8 42H28", c: [[38, 38, 6]] },
  rowing_machine: { h: [13, 13], b: "M14 19L17 33L27 26L33 36M15 22L27 28", e: "M4 40H42M12 36H22M27 28L37 32", c: [[39, 33, 6]] },
  stair_climber: { h: [21, 5], b: "M20 11L20 22L29 23L30 30M20 22L17 32L12 38M20 14L27 18", e: "M5 45H15V38H25V31H35V24H44" },
  jump_rope: { h: [24, 9], b: "M24 15V28L20 35L23 41M24 28L28 35L25 41M24 18L16 24L10 25M24 18L32 24L38 25", e: "M10 25C-2 52 50 52 38 25" },
  swimming: { h: [36, 20], b: "M30 24L15 28L5 24M15 28L6 33M29 24Q27 9 41 13", e: "M3 40Q8 36 13 40T23 40T33 40T43 40" },
};
const FALLBACK_POSE = {
  chest: "bench_press", back: "pull_up", shoulders: "shoulder_press", arms: "biceps_curl",
  legs: "squat", core: "hanging_leg_raise", cardio: "treadmill",
};
const figure = (exercise) => {
  const p = POSES[exercise?.id] || POSES[FALLBACK_POSE[exercise?.group] || "squat"];
  const circles = (list, cls) => (list || []).map(([x, y, r]) => `<circle class="${cls}" cx="${x}" cy="${y}" r="${r}"/>`).join("");
  return `<svg class="figure" viewBox="0 0 48 48" aria-hidden="true">
    <path class="e" d="${p.e}"/>${circles(p.c, "e")}
    <path class="b" d="${p.b}"/><circle class="head-dot" cx="${p.h[0]}" cy="${p.h[1]}" r="4.2"/>
    ${circles(p.w, "plate")}</svg>`;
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
      tab: "log", group: "all", selected: null, weight: 0, reps: 10, minutes: 20, distance: 0,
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
      reps: last?.reps || 10,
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
    const tiles = list
      .map((e) => {
        const g = GROUPS[e.group] || GROUPS.core;
        const history = this._history(e.id);
        const last = history.at(-1);
        const done = history.filter((s) => s.date === iso(new Date())).length;
        return `<button class="tile ${ui.selected === e.id ? "on" : ""}" data-name="${esc(plain(e.name))}" data-act="pick" data-value="${esc(e.id)}">
          <span class="badge">${figure(e)}</span>
          <span class="text"><span class="name">${esc(e.name)}</span>
          <span class="meta">${last ? `<b>${describe(last)}</b> · ${dayLabel(last.date)}` : "Chưa tập"}</span></span>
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
    const quick = [...new Set([base - 2 * e.step, base - e.step, base, base + e.step, base + 2 * e.step])]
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
.figure { width:88%; height:88%; fill:none; stroke-linecap:round; stroke-linejoin:round; }
.figure .b { stroke:var(--primary-text-color); stroke-width:3.4; }
.figure .head-dot { fill:var(--primary-text-color); }
.figure .e { stroke:var(--blue); stroke-width:2.2; }
.figure .plate { fill:var(--blue); stroke:none; }
.badge.large { width:76px; height:76px; border-radius:20px; }
.quick.distance input { flex:2; min-width:0; text-align:center; border-radius:999px; background:var(--soft); font-size:18px; }
.badge { flex:none; width:52px; height:52px; border-radius:14px; display:grid; place-items:center; background:var(--muted); color:var(--dim); }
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
  background:var(--card-background-color, #fff); box-shadow:-12px 0 40px rgba(0,0,0,.25); overflow:hidden; outline:none; }
.drawer[open] { animation:from-right .22s ease-out; }
.drawer::backdrop { background:var(--gp-scrim, rgba(0,0,0,.45)); -webkit-backdrop-filter:blur(4px); backdrop-filter:blur(4px); }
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
