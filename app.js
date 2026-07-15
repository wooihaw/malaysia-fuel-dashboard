/* =====================================================================
   Malaysia Fuel Price Dashboard
   - Live data from data.gov.my open API (free, no API key)
   - Weekly price cards with up/down change arrows
   - Fuel cost calculator (fuel type + subsidy + litres)
   ===================================================================== */

"use strict";

// ---- API ----------------------------------------------------------------
// Public open-data endpoint. Returns rows with series_type "level" (the
// actual price) and "change_weekly" (change vs. previous week). Two rows
// per date. Sorted newest-first, we fetch a few weeks for the trend chart.
const API_URL =
  "https://api.data.gov.my/data-catalogue?id=fuelprice&limit=40&sort=-date";

// ---- Fallback snapshot --------------------------------------------------
// Used only if the live fetch fails (offline / CORS). Keeps the page useful.
// Update by copying fresh "level" rows from the API if you ever need to.
const FALLBACK = {
  levels: [
    { date: "2026-07-09", ron95: 3.37, ron97: 4.0, diesel: 3.97, ron95_budi95: 1.99, ron95_skps: 2.05, diesel_budi: 2.10, diesel_skds: 2.15, diesel_eastmsia: 2.15 },
    { date: "2026-07-01", ron95: 3.37, ron97: 4.0, diesel: 3.97, ron95_budi95: 1.99, ron95_skps: 2.05, diesel_budi: 2.10, diesel_skds: 2.15, diesel_eastmsia: 2.15 },
    { date: "2026-06-25", ron95: 3.47, ron97: 4.10, diesel: 4.07, ron95_budi95: 1.99, ron95_skps: 2.05, diesel_budi: 2.10, diesel_skds: 2.15, diesel_eastmsia: 2.15 },
    { date: "2026-06-18", ron95: 3.72, ron97: 4.35, diesel: 4.37, ron95_budi95: 1.99, ron95_skps: 2.05, diesel_budi: 2.10, diesel_skds: 2.15, diesel_eastmsia: 2.15 },
    { date: "2026-06-11", ron95: 3.72, ron97: 4.35, diesel: 4.67, ron95_budi95: 1.99, ron95_skps: 2.05, diesel_budi: 2.10, diesel_skds: 2.15, diesel_eastmsia: 2.15 },
    { date: "2026-06-04", ron95: 3.72, ron97: 4.35, diesel: 4.67, ron95_budi95: 1.99, ron95_skps: 2.05, diesel_budi: 2.10, diesel_skds: 2.15, diesel_eastmsia: 2.15 },
    { date: "2026-05-28", ron95: 3.92, ron97: 4.65, diesel: 4.87, ron95_budi95: 1.99, ron95_skps: 2.05, diesel_budi: 2.10, diesel_skds: 2.15, diesel_eastmsia: 2.15 },
    { date: "2026-05-21", ron95: 4.07, ron97: 4.85, diesel: 4.97, ron95_budi95: 1.99, ron95_skps: 2.05, diesel_budi: 2.10, diesel_skds: 2.15, diesel_eastmsia: 2.15 },
    { date: "2026-05-14", ron95: 3.87, ron97: 4.70, diesel: 4.87, ron95_budi95: 1.99, ron95_skps: 2.05, diesel_budi: 2.10, diesel_skds: 2.15, diesel_eastmsia: 2.15 },
    { date: "2026-05-07", ron95: 4.02, ron97: 4.90, diesel: 5.17, ron95_budi95: 1.99, ron95_skps: 2.05, diesel_budi: 2.10, diesel_skds: 2.15, diesel_eastmsia: 2.15 },
    { date: "2026-04-30", ron95: 3.97, ron97: 4.90, diesel: 5.12, ron95_budi95: 1.99, ron95_skps: 2.05, diesel_budi: 2.10, diesel_skds: 2.15, diesel_eastmsia: 2.15 },
    { date: "2026-04-23", ron95: 3.87, ron97: 4.85, diesel: 5.12, ron95_budi95: 1.99, ron95_skps: 2.05, diesel_budi: 2.10, diesel_skds: 2.15, diesel_eastmsia: 2.15 },
  ],
  change: { date: "2026-07-09", ron95: 0, ron97: 0, diesel: 0, ron95_budi95: 0, ron95_skps: 0, diesel_budi: 0, diesel_skds: 0, diesel_eastmsia: 0 },
};

// ---- Column definitions -------------------------------------------------
// Which data column each fuel + subsidy choice maps to.
const SUBSIDY_OPTIONS = {
  ron95: [
    { key: "ron95",        label: "Without subsidy (market)", type: "unsub", note: "Full APM price" },
    { key: "ron95_budi95", label: "BUDI95 (eligible individuals)", type: "sub", note: "Targeted RON95 subsidy" },
    { key: "ron95_skps",   label: "SKPS (public transport)", type: "sub", note: "Subsidised control price" },
  ],
  ron97: [
    { key: "ron97", label: "Without subsidy (market)", type: "unsub", note: "RON97 has no subsidy scheme" },
  ],
  diesel: [
    { key: "diesel",          label: "Without subsidy (market)", type: "unsub", note: "Peninsular float price" },
    { key: "diesel_skds",     label: "SKDS (logistics fleet)", type: "sub", note: "Subsidised diesel — SKDS" },
    { key: "diesel_budi",     label: "BUDI (eligible individuals)", type: "sub", note: "Targeted diesel subsidy" },
    { key: "diesel_eastmsia", label: "East Malaysia (Sabah/Sarawak/Labuan)", type: "sub", note: "Subsidised in East Malaysia" },
  ],
};

const FUEL_LABEL = { ron95: "RON95", ron97: "RON97", diesel: "Diesel" };

// Cards shown at the top: fuel, column, label, subsidy tag.
const CARD_LIST = [
  { fuel: "ron95",  key: "ron95",        label: "RON95",  tag: "Unsubsidised", type: "unsub", note: "Market / APM float price" },
  { fuel: "ron95",  key: "ron95_budi95", label: "RON95",  tag: "Subsidised · BUDI95", type: "sub", note: "Eligible individuals" },
  { fuel: "ron97",  key: "ron97",        label: "RON97",  tag: "Unsubsidised", type: "unsub", note: "No subsidy scheme" },
  { fuel: "diesel", key: "diesel",       label: "Diesel", tag: "Unsubsidised", type: "unsub", note: "Peninsular market price" },
  { fuel: "diesel", key: "diesel_skds",  label: "Diesel", tag: "Subsidised · SKDS / East M'sia", type: "sub", note: "Eligible fleets & East Malaysia" },
];

// ---- State --------------------------------------------------------------
let latest = {};   // { column: value }  most recent non-null price
let change = {};   // { column: value }  most recent weekly change
let weekDate = ""; // date string of latest level
let trend = [];    // ascending level rows for the chart

// ---- Helpers ------------------------------------------------------------
const money = (n) => "RM " + Number(n).toFixed(2);

function pickLatest(levels, column) {
  // Carry-forward: find the most recent row where the column is not null.
  for (const row of levels) {
    if (row[column] !== null && row[column] !== undefined) return row[column];
  }
  return null;
}

// ---- Data loading -------------------------------------------------------
async function loadData() {
  try {
    const res = await fetch(API_URL, { headers: { accept: "application/json" } });
    if (!res.ok) throw new Error("HTTP " + res.status);
    const rows = await res.json();
    parseRows(rows);
    setStatus(true);
  } catch (err) {
    console.warn("Live fetch failed, using fallback snapshot:", err);
    const rows = [
      ...FALLBACK.levels.map((r) => ({ ...r, series_type: "level" })),
      { ...FALLBACK.change, series_type: "change_weekly" },
    ];
    parseRows(rows);
    setStatus(false);
  }
}

function parseRows(rows) {
  const levels = rows
    .filter((r) => r.series_type === "level")
    .sort((a, b) => (a.date < b.date ? 1 : -1)); // newest first
  const changes = rows
    .filter((r) => r.series_type === "change_weekly")
    .sort((a, b) => (a.date < b.date ? 1 : -1));

  weekDate = levels.length ? levels[0].date : "";

  const columns = [
    "ron95", "ron97", "diesel",
    "ron95_budi95", "ron95_skps",
    "diesel_budi", "diesel_skds", "diesel_eastmsia",
  ];
  latest = {};
  change = {};
  const latestChange = changes[0] || {};
  for (const c of columns) {
    latest[c] = pickLatest(levels, c);
    const v = latestChange[c];
    change[c] = (v === null || v === undefined) ? null : Number(v);
  }

  // Ascending last-12 for the chart.
  trend = levels.slice(0, 12).reverse();
}

function setStatus(isLive) {
  const el = document.getElementById("data-status");
  el.textContent = isLive ? "Live" : "Cached";
  el.className = "badge " + (isLive ? "live" : "cached");

  // Timestamp of when this page actually pulled the data.
  const stamp = new Date().toLocaleString("en-MY", {
    day: "numeric", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit", hour12: true,
  });
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "local time";
  const suffix = isLive ? "" : " (from cached snapshot — live fetch failed)";
  document.getElementById("last-updated").textContent = `${stamp} (${tz})${suffix}`;
}

// ---- Rendering ----------------------------------------------------------
function fmtWeek(d) {
  if (!d) return "—";
  const date = new Date(d + "T00:00:00");
  return date.toLocaleDateString("en-MY", { day: "numeric", month: "short", year: "numeric" });
}

function changeMarkup(delta) {
  if (delta === null) return '<div class="change flat"><span class="since">no change data</span></div>';
  const rounded = Math.round(delta * 100) / 100;
  if (Math.abs(rounded) < 0.005) {
    return '<div class="change flat"><span class="arrow">▬</span><span>No change</span><span class="since">vs last week</span></div>';
  }
  const up = rounded > 0;
  const cls = up ? "up" : "down";
  const arrow = up ? "▲" : "▼";
  const sign = up ? "+" : "−";
  return `<div class="change ${cls}"><span class="arrow">${arrow}</span>` +
         `<span>${sign}RM ${Math.abs(rounded).toFixed(2)}</span>` +
         `<span class="since">vs last week</span></div>`;
}

function renderCards() {
  const wrap = document.getElementById("cards");
  wrap.innerHTML = "";
  for (const c of CARD_LIST) {
    const price = latest[c.key];
    const tagClass = c.type === "sub" ? "sub" : "unsub";
    const el = document.createElement("div");
    el.className = "card " + c.fuel;
    el.innerHTML =
      `<div class="fuel-name">${c.label}<span class="tag ${tagClass}">${c.tag}</span></div>` +
      `<div class="price"><span class="cur">RM</span>${price === null ? "—" : Number(price).toFixed(2)}` +
      `<span class="per"> /L</span></div>` +
      changeMarkup(change[c.key]) +
      `<div class="scheme-note">${c.note}</div>`;
    wrap.appendChild(el);
  }
  document.getElementById("current-week").textContent = fmtWeek(weekDate);
}

let chart;
function renderChart() {
  const ctx = document.getElementById("trendChart");
  if (!ctx || typeof Chart === "undefined") return;
  const labels = trend.map((r) => fmtWeek(r.date));
  const mk = (col, color) => ({
    label: FUEL_LABEL[col] || col,
    data: trend.map((r) => r[col]),
    borderColor: color,
    backgroundColor: color,
    tension: 0.25,
    pointRadius: 2,
    borderWidth: 2,
  });
  const data = {
    labels,
    datasets: [
      mk("ron95", "#22c55e"),
      mk("ron97", "#eab308"),
      mk("diesel", "#f97316"),
    ],
  };
  const gridColor = "rgba(148,163,184,.15)";
  const opts = {
    responsive: true,
    interaction: { mode: "index", intersect: false },
    plugins: {
      legend: { labels: { color: "#e2e8f0" } },
      tooltip: { callbacks: { label: (c) => `${c.dataset.label}: RM ${Number(c.raw).toFixed(2)}` } },
    },
    scales: {
      x: { ticks: { color: "#94a3b8", maxRotation: 0, autoSkip: true }, grid: { color: gridColor } },
      y: { ticks: { color: "#94a3b8", callback: (v) => "RM " + v }, grid: { color: gridColor } },
    },
  };
  if (chart) chart.destroy();
  chart = new Chart(ctx, { type: "line", data, options: opts });
}

// ---- Calculator ---------------------------------------------------------
function refreshSubsidyOptions() {
  const fuel = document.getElementById("fuel").value;
  const sel = document.getElementById("subsidy");
  const opts = SUBSIDY_OPTIONS[fuel];
  sel.innerHTML = "";
  for (const o of opts) {
    const opt = document.createElement("option");
    opt.value = o.key;
    opt.textContent = o.label;
    sel.appendChild(opt);
  }
  calculate();
}

function currentSubsidyMeta() {
  const fuel = document.getElementById("fuel").value;
  const key = document.getElementById("subsidy").value;
  return SUBSIDY_OPTIONS[fuel].find((o) => o.key === key) || null;
}

function calculate() {
  const meta = currentSubsidyMeta();
  const key = meta ? meta.key : document.getElementById("subsidy").value;
  const unit = latest[key];
  const litres = parseFloat(document.getElementById("litres").value);

  const unitEl = document.getElementById("unit-price");
  const totalEl = document.getElementById("total-cost");
  const noteEl = document.getElementById("result-note");

  if (unit === null || unit === undefined) {
    unitEl.textContent = "Unavailable";
    totalEl.textContent = "RM 0.00";
    noteEl.textContent = "No price available for this option this week.";
    return;
  }
  unitEl.textContent = money(unit) + " / L";

  if (isNaN(litres) || litres <= 0) {
    totalEl.textContent = "RM 0.00";
    noteEl.textContent = "Enter a positive litre amount.";
    return;
  }
  const total = unit * litres;
  totalEl.textContent = money(total);
  const fuel = FUEL_LABEL[document.getElementById("fuel").value];
  noteEl.textContent = `${litres.toFixed(2)} L of ${fuel} × ${money(unit)}/L · ${meta ? meta.note : ""}`;
}

// ---- Init ---------------------------------------------------------------
async function init() {
  await loadData();
  renderCards();
  renderChart();
  refreshSubsidyOptions();

  document.getElementById("fuel").addEventListener("change", refreshSubsidyOptions);
  document.getElementById("subsidy").addEventListener("change", calculate);
  document.getElementById("litres").addEventListener("input", calculate);
}

document.addEventListener("DOMContentLoaded", init);
