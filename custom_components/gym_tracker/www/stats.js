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

/* Card config wins; otherwise the entities of the only phone that reports HealthKit steps. */
export function healthEntities(hass, configured) {
  if (configured) return configured;
  const phones = Object.keys(hass.states).filter((id) => /^sensor\..+_health_steps$/.test(id));
  if (phones.length !== 1) return {};
  const prefix = phones[0].slice(0, -"health_steps".length);
  return Object.fromEntries(
    METRICS.map((m) => [m.key, prefix + m.suffix]).filter(([, id]) => hass.states[id])
  );
}

/* { metricKey: Map(day -> value) } */
export async function loadHealth(hass, entities, days) {
  const ids = Object.values(entities);
  if (!ids.length) return {};
  const rows = await hass.callWS({
    type: "recorder/statistics_during_period",
    start_time: new Date(`${addDays(iso(new Date()), -days - 1)}T00:00:00`).toISOString(),
    statistic_ids: ids,
    period: "day",
    types: ["mean", "max", "state"],
  });
  return Object.fromEntries(
    METRICS.filter((m) => entities[m.key]).map((m) => {
      const byDay = new Map();
      for (const row of rows[entities[m.key]] || []) {
        const value = row[m.type];
        if (value !== null && value !== undefined) byDay.set(iso(new Date(row.start)), value * (m.scale || 1));
      }
      return [m.key, byDay];
    })
  );
}

function chart(metric, values, days, trained, selected) {
  const present = days.filter((d) => values.has(d)).map((d) => values.get(d));
  const max = Math.max(...present, 0);
  // Trend metrics move in a narrow band, so their bars start near the minimum instead of zero.
  const floor = metric.trend ? Math.min(...present) - (max - Math.min(...present) || 1) * 0.25 : 0;
  return `<div class="spark">${days
    .map((d) => {
      const v = values.get(d);
      const height = v === undefined || !max ? 0 : Math.max(3, ((v - floor) / (max - floor || 1)) * 100);
      return `<button data-act="day" data-value="${d}" class="${trained.has(d) ? "trained" : ""} ${d === selected ? "picked" : ""}"
        title="${short(d)}: ${v === undefined ? "không có dữ liệu" : `${fmt(v)} ${metric.unit}`}"><i style="height:${height}%"></i></button>`;
    })
    .join("")}</div>`;
}

function metricCard(metric, values, days, trained, selected) {
  const present = days.filter((d) => values.has(d));
  if (!present.length) return "";
  const shown = values.has(selected) ? selected : present.at(-1);
  return `<div class="panel metric">
    <h3><ha-icon icon="${metric.icon}"></ha-icon> ${metric.name}<small>${short(shown)}</small></h3>
    <div class="value">${fmt(values.get(shown))}<span>${metric.unit}</span></div>
    ${chart(metric, values, days, trained, selected)}
    <div class="label">Trung bình ${fmt(avg(present.map((d) => values.get(d))))} ${metric.unit}</div>
  </div>`;
}

/* Average of a metric on training days (or the day after) against all other days. */
function compare(health, days, trained) {
  const today = iso(new Date());
  return METRICS.filter((m) => m.lag !== null && health[m.key]).map((m) => {
    const split = { yes: [], no: [] };
    for (const day of days) {
      const measured = addDays(day, m.lag);
      const value = health[m.key].get(measured);
      // Today's running totals are not finished yet.
      if (value === undefined || (m.type === "state" && measured === today)) continue;
      split[trained.has(day) ? "yes" : "no"].push(value);
    }
    return { metric: m, ...split };
  });
}

function comparePanel(health, days, trained) {
  const rows = compare(health, days, trained)
    .map(({ metric, yes, no }) => {
      const enough = yes.length >= 3 && no.length >= 3;
      const diff = enough ? avg(yes) - avg(no) : 0;
      return `<tr><td>${metric.name}${metric.lag ? " <em>hôm sau</em>" : ""}</td>
        ${enough
          ? `<td><b>${fmt(avg(yes))}</b></td><td>${fmt(avg(no))}</td><td class="diff">${diff > 0 ? "▲" : "▼"} ${fmt(Math.abs(diff))}</td>`
          : `<td colspan="3" class="wait">chưa đủ dữ liệu (${yes.length} ngày tập / ${no.length} ngày nghỉ)</td>`}</tr>`;
    })
    .join("");
  if (!rows) return "";
  return `<div class="panel wide">
    <h3><ha-icon icon="mdi:compare-horizontal"></ha-icon> Ngày tập so với ngày nghỉ</h3>
    <table><thead><tr><th></th><th>Ngày tập</th><th>Ngày nghỉ</th><th>Chênh</th></tr></thead><tbody>${rows}</tbody></table>
    <div class="label">Cần ít nhất 3 ngày mỗi bên. Đây là tương quan, chưa chắc là nguyên nhân.</div>
  </div>`;
}

export function statsView({ health, entities, loading, range, selected, trained, dayDetail }) {
  const days = lastDays(range);
  const ranges = `<div class="ranges">${[7, 30, 90]
    .map((n) => `<button class="chip ${n === range ? "on" : ""}" data-act="range" data-value="${n}">${n} ngày</button>`)
    .join("")}<span class="legend"><i class="trained"></i> ngày có tập <i></i> ngày nghỉ</span></div>`;
  let body;
  if (!Object.keys(entities).length)
    body = `<div class="panel empty">Chưa biết sensor sức khỏe nào. Khai báo <code>health:</code> trong cấu hình card.</div>`;
  else if (loading && !health) body = `<div class="panel empty">Đang tải số liệu…</div>`;
  else
    body = `<div class="metrics">${METRICS.filter((m) => health?.[m.key])
      .map((m) => metricCard(m, health[m.key], days, trained, selected))
      .join("")}</div>${comparePanel(health || {}, days, trained)}`;
  return `${ranges}${dayDetail}${body}`;
}
