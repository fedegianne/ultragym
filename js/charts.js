import { date, dateLabel, num } from "./model.js";
const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const coord = (v) => Number(v.toFixed(2));
const labelFor = (p, unit) =>
  `${dateLabel(p[2])}: ${num(p[3], unit.startsWith("× BW") ? 2 : 1)}${unit ? " " + unit : ""}${p[4] ? " · BW from " + dateLabel(p[4]) : ""}${p[5] ? " · in progress" : ""}`;
const shortDate = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
});
const shortYear = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "2-digit",
});
// One continuous path and one interaction surface avoid thousands of overlapping
// SVG hit circles and labels. Every original measurement remains selectable.
export function chart(
  points,
  { unit = "", key = "chart", empty = "No data for this selection." } = {},
) {
  const p = points
    .filter((x) => Number.isFinite(x.value))
    .sort((a, b) => a.date.localeCompare(b.date));
  if (!p.length) return `<p class="empty">${esc(empty)}</p>`;
  const W = 340,
    H = 205,
    L = 53,
    R = 12,
    T = 15,
    B = 35;
  const times = p.map((q) => date(q.date).getTime());
  const t0 = times[0],
    t1 = times[times.length - 1];
  let low = Infinity,
    high = -Infinity;
  for (const q of p) {
    low = Math.min(low, q.value);
    high = Math.max(high, q.value);
  }
  const pad = Math.max((high - low) * 0.12, Math.abs(high) * 0.025, 0.02);
  const min = Math.max(0, low - pad),
    max = high + pad;
  const x = (t) =>
    t1 === t0 ? (L + W - R) / 2 : L + ((t - t0) / (t1 - t0)) * (W - L - R);
  const y = (v) => T + ((max - v) / (max - min || 1)) * (H - T - B);
  const precision = unit.startsWith("× BW") ? 2 : max - min < 1 ? 2 : 1;
  const fmt = (v) => num(v, precision);
  const ticks = Array.from(
    { length: 4 },
    (_, i) => min + ((max - min) * i) / 3,
  );
  const dates = [
    t0,
    ...(t1 - t0 > 86400000 * 4 ? [(t0 + t1) / 2] : []),
    ...(t1 !== t0 ? [t1] : []),
  ];
  const dateFormat =
    new Date(t0).getFullYear() !== new Date(t1).getFullYear()
      ? shortYear
      : shortDate;
  const data = p.map((q, i) => [
    coord(x(times[i])),
    coord(y(q.value)),
    q.date,
    q.value,
    q.bwDate || null,
    !!q.active,
  ]);
  const last = data[data.length - 1];
  const path = data.map((q, i) => `${i ? "L" : "M"}${q[0]} ${q[1]}`).join(" ");
  // Sparse charts retain small dots; dense charts display the line unobscured.
  const markers =
    data.length <= 35
      ? data
          .map(
            (q) => `<circle class="marker" cx="${q[0]}" cy="${q[1]}" r="2.2"/>`,
          )
          .join("")
      : "";
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="group" aria-label="Progress over time" data-chart-points="${esc(JSON.stringify(data))}" data-chart-unit="${esc(unit)}" data-chart-index="${data.length - 1}">
    ${ticks.map((v) => `<line class="gridline" x1="${L}" x2="${W - R}" y1="${coord(y(v))}" y2="${coord(y(v))}"/><text x="${L - 6}" y="${coord(y(v) + 4)}" text-anchor="end">${esc(fmt(v))}</text>`).join("")}
    ${data.length > 1 ? `<path class="series" d="${path}" fill="none"/>` : ""}
    ${markers}<circle class="point-selected" cx="${last[0]}" cy="${last[1]}" r="4"/>
    ${dates.map((t, i) => `<text x="${coord(x(t))}" y="${H - 10}" text-anchor="${dates.length === 1 ? "middle" : i === 0 ? "start" : i === dates.length - 1 ? "end" : "middle"}">${esc(dateFormat.format(t))}</text>`).join("")}
    <rect class="hit" x="${L - 8}" y="${T - 8}" width="${W - L - R + 16}" height="${H - T - B + 16}" tabindex="0" role="button" aria-label="Explore chart points with arrow keys" data-chart="${esc(key)}"/>
  </svg><div class="chart-caption" id="${esc(key)}" aria-live="polite">${esc(labelFor(last, unit))}</div>`;
}
const chartData = new WeakMap();
function readPoints(svg) {
  if (!chartData.has(svg))
    chartData.set(svg, JSON.parse(svg.dataset.chartPoints));
  return chartData.get(svg);
}
function selectPoint(target, index) {
  const svg = target.closest("svg"),
    data = readPoints(svg);
  index = Math.max(0, Math.min(data.length - 1, index));
  const p = data[index];
  svg.dataset.chartIndex = String(index);
  const marker = svg.querySelector(".point-selected");
  marker.setAttribute("cx", p[0]);
  marker.setAttribute("cy", p[1]);
  const label = document.getElementById(target.dataset.chart);
  if (label) label.textContent = labelFor(p, svg.dataset.chartUnit);
  target.setAttribute(
    "aria-label",
    `${labelFor(p, svg.dataset.chartUnit)}. Use arrow keys to explore chart points.`,
  );
}
export function chartClick(event) {
  const target = event.target.closest("[data-chart]");
  if (!target) return false;
  const svg = target.closest("svg"),
    data = readPoints(svg);
  if (!event.detail) {
    selectPoint(target, Number(svg.dataset.chartIndex));
    return true;
  }
  const point = svg.createSVGPoint();
  point.x = event.clientX;
  point.y = event.clientY;
  const matrix = svg.getScreenCTM();
  if (!matrix) return true;
  const local = point.matrixTransform(matrix.inverse());
  // Choose the closest date; break close/identical x-coordinate ties by y.
  let best = 0,
    score = Infinity;
  for (let i = 0; i < data.length; i++) {
    const p = data[i],
      distance = Math.abs(p[0] - local.x) + Math.abs(p[1] - local.y) * 0.15;
    if (distance < score) {
      score = distance;
      best = i;
    }
  }
  selectPoint(target, best);
  return true;
}
export function chartKey(event) {
  const target = event.target.closest("[data-chart]");
  if (
    !target ||
    !["ArrowLeft", "ArrowRight", "Home", "End", "Enter", " "].includes(
      event.key,
    )
  )
    return;
  event.preventDefault();
  const svg = target.closest("svg"),
    data = readPoints(svg),
    current = Number(svg.dataset.chartIndex);
  selectPoint(
    target,
    event.key === "ArrowLeft"
      ? current - 1
      : event.key === "ArrowRight"
        ? current + 1
        : event.key === "Home"
          ? 0
          : event.key === "End"
            ? data.length - 1
            : current,
  );
}
