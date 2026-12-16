/* Statistics tab: daily health metrics from the recorder, next to the workout log. */

/* key, label, icon, entity suffix, how a day is summarised, unit, whether training affects the same day or the next one */
export const METRICS = [
  { key: "steps", name: "Bước chân", icon: "mdi:shoe-print", suffix: "health_steps", type: "state", unit: "bước", lag: 0 },
  { key: "active_energy", name: "Năng lượng vận động", icon: "mdi:fire", suffix: "active_energy", type: "state", unit: "kcal", lag: 0 },
  { key: "sleep", name: "Giấc ngủ", icon: "mdi:sleep", suffix: "sleep_duration", type: "max", unit: "giờ", scale: 1 / 60, lag: 1 },
  { key: "weight", name: "Cân nặng", icon: "mdi:scale-bathroom", suffix: "weight", type: "mean", unit: "kg", trend: true, lag: null },
  { key: "resting_heart_rate", name: "Nhịp tim nghỉ", icon: "mdi:heart-pulse", suffix: "resting_heart_rate", type: "mean", unit: "bpm", trend: true, lag: 1 },
  { key: "hrv", name: "Biến thiên nhịp tim (HRV)", icon: "mdi:sine-wave", suffix: "heart_rate_variability", type: "mean", unit: "ms", trend: true, lag: 1 },
  { key: "water", name: "Nước uống", icon: "mdi:cup-water", suffix: "water", type: "state", unit: "ml", lag: null },
];

export const iso = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const addDays = (day, n) => {
  const d = new Date(`${day}T12:00:00`);
  d.setDate(d.getDate() + n);
  return iso(d);
};
export const lastDays = (n) => Array.from({ length: n }, (_, i) => addDays(iso(new Date()), i - n + 1));
const short = (day) => `${day.slice(8)}/${day.slice(5, 7)}`;
const fmt = (v, digits) => v.toLocaleString("vi-VN", { maximumFractionDigits: digits ?? (Math.abs(v) >= 100 ? 0 : 1) });
const avg = (list) => list.reduce((t, v) => t + v, 0) / list.length;

/* Series that only feed charts and explanations. */
const EXTRA = [
  { key: "deep", suffix: "deep_sleep", type: "max", scale: 1 / 60 },
  { key: "rem", suffix: "rem_sleep", type: "max", scale: 1 / 60 },
  { key: "hr", suffix: "heart_rate", type: "mean" },
  { key: "hr_min", suffix: "heart_rate", type: "min" },
  { key: "hr_max", suffix: "heart_rate", type: "max" },
];
const SERIES = [...METRICS, ...EXTRA];

/* Card config wins; otherwise the entities of the only phone that reports HealthKit steps. */
export function healthEntities(hass, configured) {
  if (configured) return configured;
  const phones = Object.keys(hass.states).filter((id) => /^sensor\..+_health_steps$/.test(id));
  if (phones.length !== 1) return {};
  const prefix = phones[0].slice(0, -"health_steps".length);
  return Object.fromEntries(
    SERIES.map((m) => [m.key, prefix + m.suffix]).filter(([, id]) => hass.states[id])
  );
}

/* { metricKey: Map(day -> value) } */
export async function loadHealth(hass, entities, days) {
  const ids = [...new Set(Object.values(entities))];
  if (!ids.length) return {};
  const rows = await hass.callWS({
    type: "recorder/statistics_during_period",
    start_time: new Date(`${addDays(iso(new Date()), -Math.max(days, 90) - 1)}T00:00:00`).toISOString(),
    statistic_ids: ids,
    period: "day",
    types: ["mean", "min", "max", "state"],
  });
  return Object.fromEntries(
    SERIES.filter((m) => entities[m.key]).map((m) => {
      const byDay = new Map();
      for (const row of rows[entities[m.key]] || []) {
        const value = row[m.type];
        if (value !== null && value !== undefined && !(m.key === "water" && !value)) byDay.set(iso(new Date(row.start)), value * (m.scale || 1));
      }
      return [m.key, byDay];
    })
  );
}

export const GOALS = { sleep: 7, water: 2500, steps: 8000 };

const W = 300, H = 90;
const metric = (key) => METRICS.find((m) => m.key === key);
const std = (list) => Math.sqrt(avg(list.map((v) => (v - avg(list)) ** 2)));
const pick = (map, days) => days.filter((d) => map?.has(d)).map((d) => map.get(d));

/* What is usual for this person: the 30 days before `day`. */
function baseline(map, day) {
  const values = pick(map, Array.from({ length: 30 }, (_, i) => addDays(day, -i - 1)));
  return values.length >= 7 ? { mean: avg(values), sd: std(values) } : null;
}

/* ---------- charts ---------- */

const svg = (inner) => `<svg class="chart" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">${inner}</svg>`;
const slot = (days) => W / days.length;
const hits = (days, title) => days
  .map((d, i) => `<rect class="hit" x="${i * slot(days)}" y="0" width="${slot(days)}" height="${H}" data-act="day" data-value="${d}"><title>${short(d)}: ${title(d)}</title></rect>`)
  .join("");
const scale = (lo, hi) => (v) => H - 4 - ((v - lo) / (hi - lo || 1)) * (H - 8);
const bounds = (values, pad = 0.15) => {
  const lo = Math.min(...values), hi = Math.max(...values), span = hi - lo || Math.abs(hi) * 0.1 || 1;
  return [lo - span * pad, hi + span * pad];
};
const path = (days, map, y) => {
  let out = "", pen = "M";
  days.forEach((d, i) => {
    if (!map.has(d)) return;
    out += `${pen}${((i + 0.5) * slot(days)).toFixed(1)} ${y(map.get(d)).toFixed(1)}`;
    pen = "L";
  });
  return out;
};
const dot = (days, map, y, cls, day) => {
  const i = days.indexOf(day);
  return map.has(day) && i >= 0 ? `<path class="dot ${cls}" d="M${(i + 0.5) * slot(days)} ${y(map.get(day))}h0"/>` : "";
};
const rule = (y, label) => `<line class="goal" x1="0" x2="${W}" y1="${y}" y2="${y}"><title>${label}</title></line>`;
const tip = (m, map) => (d) => (map.has(d) ? `${fmt(map.get(d))} ${m.unit}` : "không có dữ liệu");

/* Bars against a goal line; days that reach it are solid. */
function goalBars(days, map, goal, m, trained) {
  const max = Math.max(goal, ...pick(map, days)) * 1.08;
  const y = (v) => H - (v / max) * H, w = slot(days);
  return svg(days.map((d, i) => map.has(d)
    ? `<rect class="bar ${trained.has(d) ? "blue" : "orange"} ${map.get(d) >= goal ? "" : "faded"}" x="${i * w + w * 0.15}" y="${y(map.get(d))}" width="${w * 0.7}" height="${H - y(map.get(d))}" rx="2"/>`
    : "").join("") + rule(y(goal), `Mục tiêu ${fmt(goal)} ${m.unit}`) + hits(days, tip(m, map)));
}

function area(days, map, m, trained) {
  const y = scale(0, Math.max(...pick(map, days)) * 1.1);
  const line = path(days, map, y);
  const first = days.findIndex((d) => map.has(d)), last = days.length - 1 - [...days].reverse().findIndex((d) => map.has(d));
  return svg(`<path class="fill orange" d="${line}L${(last + 0.5) * slot(days)} ${H}L${(first + 0.5) * slot(days)} ${H}Z"/><path class="line orange" d="${line}"/>`
    + days.filter((d) => trained.has(d)).map((d) => dot(days, map, y, "blue", d)).join("") + hits(days, tip(m, map)));
}

/* Daily points with a 7-day moving average. */
function trend(days, map, m) {
  const smooth = new Map();
  for (const d of days) {
    const window = pick(map, Array.from({ length: 7 }, (_, i) => addDays(d, -i)));
    if (window.length) smooth.set(d, avg(window));
  }
  const y = scale(...bounds([...pick(map, days), ...smooth.values()]));
  return svg(days.map((d) => dot(days, map, y, "muted", d)).join("")
    + `<path class="line blue" d="${path(days, smooth, y)}"/>` + hits(days, tip(m, map)));
}

/* Line over the person's usual band (mean of the range plus or minus one deviation). */
function band(days, map, m, trained) {
  const values = pick(map, days), mean = avg(values), sd = std(values);
  const y = scale(...bounds([...values, mean - sd, mean + sd]));
  return svg(`<rect class="usual" x="0" y="${y(mean + sd)}" width="${W}" height="${Math.max(2, y(mean - sd) - y(mean + sd))}"/>`
    + `<path class="line orange" d="${path(days, map, y)}"/>`
    + days.filter((d) => map.has(d)).map((d) => dot(days, map, y, trained.has(d) ? "blue" : "orange", d)).join("")
    + hits(days, tip(m, map)));
}

/* Lowest to highest heart rate of each day, with the average. */
function ranges(days, low, high, mean) {
  const lo = pick(low, days), hi = pick(high, days);
  const y = scale(...bounds([...lo, ...hi], 0.05)), w = slot(days);
  return svg(days.map((d, i) => low.has(d) && high.has(d)
    ? `<rect class="bar orange faded" x="${i * w + w * 0.25}" y="${y(high.get(d))}" width="${w * 0.5}" height="${y(low.get(d)) - y(high.get(d))}" rx="3"/>` : "").join("")
    + days.map((d) => dot(days, mean, y, "blue", d)).join("")
    + hits(days, (d) => (low.has(d) ? `${fmt(low.get(d))}–${fmt(high.get(d))} bpm` : "không có dữ liệu")));
}

/* Deep + REM + the rest of the night. */
function sleepStages(days, total, deep, rem, goal) {
  const max = Math.max(goal, ...pick(total, days)) * 1.08;
  const h = (v) => (v / max) * H, w = slot(days);
  return svg(days.map((d, i) => {
    if (!total.has(d)) return "";
    const all = total.get(d), a = Math.min(deep?.get(d) || 0, all), b = Math.min(rem?.get(d) || 0, all - a);
    let top = H;
    return [["deep", a], ["rem", b], ["light", all - a - b]].map(([cls, v]) => {
      top -= h(v);
      return `<rect class="bar ${cls}" x="${i * w + w * 0.15}" y="${top}" width="${w * 0.7}" height="${h(v)}"/>`;
    }).join("");
  }).join("") + rule(H - h(goal), `Mục tiêu ${goal} giờ`) + hits(days, (d) => (total.has(d)
    ? `${fmt(total.get(d))} giờ (sâu ${fmt(deep?.get(d) || 0)}, REM ${fmt(rem?.get(d) || 0)})` : "không có dữ liệu")));
}

/* Today's share of the water goal as a ring, plus one dot per recent day. */
function waterRing(map, goal, days) {
  const today = map.get(days.at(-1)) || 0, part = Math.min(1, today / goal), c = 2 * Math.PI * 34;
  return `<div class="water">
    <svg viewBox="0 0 90 90"><circle class="track" cx="45" cy="45" r="34"/>
      ${part ? `<circle class="done-ring" cx="45" cy="45" r="34" stroke-dasharray="${part * c} ${c}" transform="rotate(-90 45 45)"/>` : ""}
      <text x="45" y="50">${Math.round(part * 100)}%</text></svg>
    <div class="drops">${days.slice(-28).map((d) => {
      const share = Math.min(1, (map.get(d) || 0) / goal);
      return `<button data-act="day" data-value="${d}" class="${map.has(d) ? "" : "none"}" style="--p:${Math.round(share * 100)}%" title="${short(d)}: ${map.has(d) ? `${fmt(map.get(d))} ml` : "chưa ghi"}"></button>`;
    }).join("")}</div></div>`;
}

/* One square per day of the last 13 weeks, darker with more sets. */
function calendar(sets) {
  const today = iso(new Date());
  const monday = addDays(today, -((new Date(`${today}T12:00:00`).getDay() + 6) % 7));
  const first = addDays(monday, -12 * 7);
  const count = new Map();
  for (const s of sets) count.set(s.date, (count.get(s.date) || 0) + 1);
  const cells = Array.from({ length: 13 * 7 }, (_, i) => addDays(first, i)).map((d) => {
    const n = count.get(d) || 0, level = !n ? 0 : n < 6 ? 1 : n < 12 ? 2 : 3;
    return d > today ? "<span></span>" : `<button class="l${level}" data-act="day" data-value="${d}" title="${short(d)}: ${n} set"></button>`;
  });
  return `<div class="panel"><h3><ha-icon icon="mdi:calendar-month"></ha-icon> Chuyên cần<small>13 tuần</small></h3>
    <div class="heat">${cells.join("")}</div><div class="label">${count.size} ngày có tập đã ghi</div></div>`;
}

/* ---------- explanations ---------- */

/* Things from the day before (or the night just slept) that may explain a reading. */
function reasons(health, day, trained, goals) {
  const out = [], before = addDays(day, -1);
  const sleep = health.sleep?.get(day), water = health.water?.get(before), energy = health.active_energy?.get(before);
  if (sleep !== undefined) out.push({ good: sleep >= goals.sleep, text: `đêm qua ngủ ${fmt(sleep)} giờ` });
  if (water !== undefined) out.push({ good: water >= goals.water, text: `hôm qua uống ${fmt(water)} ml` });
  const usual = baseline(health.active_energy, before);
  if (energy !== undefined && usual && Math.abs(energy - usual.mean) > usual.sd)
    out.push({ good: energy < usual.mean, text: `hôm qua vận động ${energy > usual.mean ? "nhiều" : "ít"} hơn thường (${fmt(energy)} kcal)` });
  if (trained.has(before)) out.push({ good: null, text: "hôm qua có tập tạ" });
  return out;
}

function todayPanel(health, trained, goals) {
  const today = iso(new Date());
  const rows = [];
  const add = (m, state, title, note) => rows.push(`<div class="insight ${state}">
    <ha-icon icon="${m.icon}"></ha-icon><div><b>${title}</b><span>${note}</span></div></div>`);
  const why = (bad) => {
    const list = reasons(health, today, trained, goals).filter((r) => r.good === null || r.good === !bad).map((r) => r.text);
    return list.length ? `Có thể liên quan: ${list.join(", ")}.` : "Chưa thấy yếu tố nào rõ trong dữ liệu.";
  };

  const sleep = health.sleep?.get(today);
  if (sleep !== undefined) {
    const deep = health.deep?.get(today), ok = sleep >= goals.sleep;
    add(metric("sleep"), ok ? "good" : "bad", `Ngủ ${fmt(sleep)} giờ${ok ? "" : `, thiếu ${fmt(goals.sleep - sleep)} giờ`}`,
      deep === undefined ? `Mục tiêu ${goals.sleep} giờ.` : `Ngủ sâu ${fmt(deep)} giờ (${Math.round((deep / sleep) * 100)}%).`);
  }
  /* For these two the direction that is worth a look differs. */
  for (const [key, worse, limit] of [["resting_heart_rate", 1, 3], ["hrv", -1, 5]]) {
    const m = metric(key), value = health[key]?.get(today), usual = value !== undefined && baseline(health[key], today);
    if (!usual) continue;
    const diff = value - usual.mean, off = Math.abs(diff) > Math.max(limit, usual.sd * 0.8);
    const bad = off && Math.sign(diff) === worse;
    add(m, !off ? "" : bad ? "bad" : "good", `${m.name} ${fmt(value)} ${m.unit}`,
      !off ? `Trong mức thường của bạn (khoảng ${fmt(usual.mean)}).`
        : `${diff > 0 ? "Cao" : "Thấp"} hơn mức thường ${fmt(Math.abs(diff))} ${m.unit}. ${why(bad)}`);
  }
  if (health.water) {
    const water = health.water.get(today);
    add(metric("water"), water >= goals.water ? "good" : "", water === undefined ? "Chưa ghi nước hôm nay" : `Đã uống ${fmt(water)} ml`,
      water >= goals.water ? "Đã đạt mục tiêu." : `Còn ${fmt(goals.water - (water || 0))} ml để đạt ${fmt(goals.water)} ml.`);
  }
  const steps = health.steps?.get(today), usualSteps = baseline(health.steps, today);
  if (steps !== undefined)
    add(metric("steps"), steps >= goals.steps ? "good" : "", `${fmt(steps)} bước`,
      `Mục tiêu ${fmt(goals.steps)}${usualSteps ? `, thường ngày khoảng ${fmt(usualSteps.mean)}` : ""}.`);
  return rows.length ? `<div class="panel"><h3><ha-icon icon="mdi:lightbulb-on-outline"></ha-icon> Hôm nay</h3>${rows.join("")}</div>` : "";
}

/* Outcomes on days where a factor was present against days where it was not. */
function factorsPanel(health, trained, goals) {
  const days = lastDays(90);
  const energyMid = pick(health.active_energy, days).sort((a, b) => a - b);
  const median = energyMid[Math.floor(energyMid.length / 2)];
  const factors = [
    { name: "Ngủ đủ đêm trước đó", icon: "mdi:sleep", of: (d) => (health.sleep?.has(d) ? health.sleep.get(d) >= goals.sleep : null) },
    { name: "Uống đủ nước hôm trước", icon: "mdi:cup-water", of: (d) => { const v = health.water?.get(addDays(d, -1)); return v === undefined ? null : v >= goals.water; } },
    { name: "Vận động nhiều hôm trước", icon: "mdi:fire", of: (d) => { const v = health.active_energy?.get(addDays(d, -1)); return v === undefined ? null : v > median; } },
    { name: "Tập tạ hôm trước", icon: "mdi:dumbbell", of: (d) => (trained.size ? trained.has(addDays(d, -1)) : null) },
  ];
  const outcomes = [["resting_heart_rate", -1], ["hrv", 1], ["sleep", 1]];
  const blocks = factors.map((f) => {
    let waiting = 0;
    const lines = outcomes.filter(([key]) => health[key] && !(key === "sleep" && f.icon === "mdi:sleep")).map(([key, better]) => {
      const m = metric(key), yes = [], no = [];
      for (const d of days) {
        const flag = f.of(d), value = health[key].get(d);
        if (flag !== null && value !== undefined) (flag ? yes : no).push(value);
      }
      if (yes.length < 4 || no.length < 4) {
        waiting = Math.max(waiting, 1);
        return "";
      }
      const diff = avg(yes) - avg(no), small = Math.abs(diff) < std([...yes, ...no]) * 0.25;
      return `<div class="effect ${small ? "" : Math.sign(diff) === better ? "good" : "bad"}">
        <span>${m.name}</span><b>${small ? "gần như không đổi" : `${diff > 0 ? "▲" : "▼"} ${fmt(Math.abs(diff))} ${m.unit}`}</b>
        <small>${fmt(avg(yes))} so với ${fmt(avg(no))} · ${yes.length}/${no.length} ngày</small></div>`;
    }).join("");
    return `<div class="factor"><h4><ha-icon icon="${f.icon}"></ha-icon> ${f.name}</h4>${lines || `<div class="label">Chưa đủ dữ liệu${waiting ? " (cần ít nhất 4 ngày mỗi bên)" : ""}.</div>`}</div>`;
  });
  return `<div class="panel wide"><h3><ha-icon icon="mdi:compare-horizontal"></ha-icon> Cái gì ảnh hưởng đến bạn<small>90 ngày</small></h3>
    <div class="factors">${blocks.join("")}</div>
    <div class="label">So sánh ngày có và không có từng yếu tố. Đây là tương quan trên dữ liệu của bạn, không phải kết luận y khoa.</div></div>`;
}

/* Sleep against the same morning's HRV or resting heart rate. */
function scatter(health) {
  const key = health.hrv ? "hrv" : "resting_heart_rate";
  const points = lastDays(90).filter((d) => health.sleep?.has(d) && health[key]?.has(d)).map((d) => [health.sleep.get(d), health[key].get(d), d]);
  if (points.length < 5) return "";
  const m = metric(key), [x0, x1] = bounds(points.map((p) => p[0])), [y0, y1] = bounds(points.map((p) => p[1]));
  return `<div class="panel"><h3><ha-icon icon="mdi:chart-scatter-plot"></ha-icon> Ngủ và ${key === "hrv" ? "HRV" : "nhịp tim nghỉ"}<small>${points.length} đêm</small></h3>
    <svg class="scatter" viewBox="0 0 300 108">${points.map(([x, y, d]) =>
      `<circle cx="${12 + ((x - x0) / (x1 - x0)) * 276}" cy="${99 - ((y - y0) / (y1 - y0)) * 90}" r="4" data-act="day" data-value="${d}"><title>${short(d)}: ${fmt(x)} giờ, ${fmt(y)} ${m.unit}</title></circle>`).join("")}</svg>
    <div class="axis"><span>${fmt(x0)} giờ ngủ</span><span>${fmt(x1)} giờ</span></div>
    <div class="label">Mỗi chấm là một đêm; càng cao thì ${m.name} càng lớn.</div></div>`;
}

/* ---------- metric cards ---------- */

function metricCard(m, health, days, trained, goals) {
  const map = health[m.key], present = days.filter((d) => map.has(d));
  if (!present.length) return "";
  const last = present.at(-1), values = present.map((d) => map.get(d)), mean = avg(values);
  const change = values.at(-1) - values[0];
  const hit = (goal) => `Đạt mục tiêu ${values.filter((v) => v >= goal).length}/${values.length} ngày`;
  const kinds = {
    steps: () => [goalBars(days, map, goals.steps, m, trained), `${hit(goals.steps)} · trung bình ${fmt(mean)}`],
    active_energy: () => [area(days, map, m, trained), `Tổng ${fmt(values.reduce((a, b) => a + b, 0))} kcal · trung bình ${fmt(mean)}`],
    sleep: () => [sleepStages(days, map, health.deep, health.rem, goals.sleep) + `<div class="keys"><i class="deep"></i>sâu<i class="rem"></i>REM<i class="light"></i>còn lại</div>`, `${hit(goals.sleep)} · trung bình ${fmt(mean)} giờ`],
    weight: () => [trend(days, map, m), `${change > 0 ? "Tăng" : "Giảm"} ${fmt(Math.abs(change))} kg trong kỳ · đường là trung bình 7 ngày`],
    resting_heart_rate: () => [band(days, map, m, trained), `Vùng nền là mức thường · trung bình ${fmt(mean)} bpm`],
    hrv: () => [band(days, map, m, trained), `Vùng nền là mức thường · trung bình ${fmt(mean)} ms`],
    water: () => [waterRing(map, goals.water, days), `Mục tiêu ${fmt(goals.water)} ml · ${present.length}/${days.length} ngày có ghi`],
  };
  const [drawing, note] = kinds[m.key]();
  return `<div class="panel metric">
    <h3><ha-icon icon="${m.icon}"></ha-icon> ${m.name}<small>${short(last)}</small></h3>
    <div class="value">${fmt(map.get(last))}<span>${m.unit}</span></div>
    ${drawing}
    <div class="label">${note}</div>
  </div>`;
}

function heartCard(health, days) {
  if (!health.hr_min || !days.some((d) => health.hr_min.has(d))) return "";
  const last = days.filter((d) => health.hr_min.has(d)).at(-1);
  return `<div class="panel metric"><h3><ha-icon icon="mdi:heart-flash"></ha-icon> Nhịp tim trong ngày<small>${short(last)}</small></h3>
    <div class="value">${fmt(health.hr_min.get(last))}–${fmt(health.hr_max.get(last))}<span>bpm</span></div>
    ${ranges(days, health.hr_min, health.hr_max, health.hr)}
    <div class="label">Thấp nhất đến cao nhất mỗi ngày, chấm là trung bình</div></div>`;
}

export function statsView({ health, entities, loading, range, trained, sets, goals: custom }) {
  const goals = { ...GOALS, ...custom };
  const days = lastDays(range);
  const chips = `<div class="ranges">${[7, 30, 90]
    .map((n) => `<button class="chip ${n === range ? "on" : ""}" data-act="range" data-value="${n}">${n} ngày</button>`)
    .join("")}<span class="legend"><i class="trained"></i> ngày có tập <i></i> ngày nghỉ</span></div>`;
  if (!Object.keys(entities).length)
    return `<div class="panel empty">Chưa biết sensor sức khỏe nào. Khai báo <code>health:</code> trong cấu hình card.</div>${calendar(sets)}`;
  if (!health) return `<div class="panel empty">${loading ? "Đang tải số liệu…" : "Chưa có số liệu."}</div>`;
  return `<div class="overview">${todayPanel(health, trained, goals)}${calendar(sets)}</div>
    ${chips}
    <div class="metrics">${METRICS.filter((m) => health[m.key]).map((m) => metricCard(m, health, days, trained, goals)).join("")}${heartCard(health, days)}</div>
    <div class="overview">${factorsPanel(health, trained, goals)}${scatter(health)}</div>`;
}
