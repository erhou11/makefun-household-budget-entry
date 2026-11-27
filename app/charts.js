// HearthLedger — dependency-free SVG chart builders.

function fmt(n) {
  return n.toLocaleString('en-US', { maximumFractionDigits: 0 });
}

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

// 10-step lightness ramp derived per-index so categories stay distinguishable.
function hueFor(i, total) {
  const hues = [16, 28, 42, 95, 175, 200, 225, 255, 285, 320];
  return hues[i % hues.length];
}

/**
 * Donut chart of top spending categories with a total in the center.
 * envelopes: [{ name, spent }] — uses `spent`, falls back to `allocated`.
 */
export function renderDonutChart(envelopes = []) {
  const W = 320, H = 320, cx = W / 2, cy = H / 2;
  const R_OUT = 120, R_IN = 78;
  const items = envelopes
    .map(e => ({ name: e.name, value: Number(e.spent || e.allocated || 0) }))
    .filter(e => e.value > 0)
    .sort((a, b) => b.value - a.value);

  const total = items.reduce((s, e) => s + e.value, 0);
  if (!total) {
    return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="No spending data">
      <text x="${cx}" y="${cy}" text-anchor="middle" fill="#6b7280">No spending yet</text></svg>`;
  }

  // Top 6 slices; remainder folded into "Other".
  const top = items.slice(0, 6);
  const rest = items.slice(6).reduce((s, e) => s + e.value, 0);
  const slices = top.map(e => ({ ...e }));
  if (rest > 0) slices.push({ name: 'Other', value: rest });

  let angle = -Math.PI / 2; // start at 12 o'clock
  const C = 2 * Math.PI;
  const arc = (a0, a1) => {
    const x0 = cx + R_OUT * Math.cos(a0), y0 = cy + R_OUT * Math.sin(a0);
    const x1 = cx + R_OUT * Math.cos(a1), y1 = cy + R_OUT * Math.sin(a1);
    const xi1 = cx + R_IN * Math.cos(a1), yi1 = cy + R_IN * Math.sin(a1);
    const xi0 = cx + R_IN * Math.cos(a0), yi0 = cy + R_IN * Math.sin(a0);
    const large = a1 - a0 > Math.PI ? 1 : 0;
    return `M ${x0} ${y0} A ${R_OUT} ${R_OUT} 0 ${large} 1 ${x1} ${y1}` +
      ` L ${xi1} ${yi1} A ${R_IN} ${R_IN} 0 ${large} 0 ${xi0} ${yi0} Z`;
  };

  const segs = slices.map((s, i) => {
    const frac = s.value / total;
    const a1 = angle + frac * C;
    const hue = hueFor(i, slices.length);
    const mid = angle + frac * C / 2;
    const lx = cx + (R_OUT + 26) * Math.cos(mid);
    const ly = cy + (R_OUT + 26) * Math.sin(mid);
    const seg = `<path d="${arc(angle, a1)}" fill="hsl(${hue} 62% ${62 - i * 2}%)" stroke="#ffffff" stroke-width="2">
      <title>${esc(s.name)}: $${fmt(s.value)}</title></path>
      <text x="${lx}" y="${ly}" text-anchor="middle" font-size="10" fill="#6b7280">${esc(s.name)}</text>`;
    angle = a1;
    return seg;
  }).join('');

  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Spending by category, total $${fmt(total)}">
    ${segs}
    <text x="${cx}" y="${cy - 6}" text-anchor="middle" font-size="13" fill="#6b7280">Spent</text>
    <text x="${cx}" y="${cy + 18}" text-anchor="middle" font-size="24" font-weight="600" fill="#1f2937">$${fmt(total)}</text>
  </svg>`;
}

/**
 * Grouped bar chart: income vs expenses per month.
 * history: [{ month, income, expenses }]
 */
export function renderMonthlyBarChart(history = []) {
  const W = 640, H = 300;
  const M = { top: 20, right: 16, bottom: 34, left: 56 };
  const iw = W - M.left - M.right, ih = H - M.top - M.bottom;
  const data = history.map(m => ({
    month: m.month, income: Number(m.income || 0), expenses: Number(m.expenses || 0)
  }));
  if (!data.length) {
    return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="No history">
      <text x="${W / 2}" y="${H / 2}" text-anchor="middle" fill="#6b7280">No history yet</text></svg>`;
  }

  const maxV = Math.max(...data.flatMap(d => [d.income, d.expenses]), 1);
  const yMax = Math.ceil(maxV / 1000) * 1000; // axis starts at zero, rounded up
  const y = v => M.top + ih - (v / yMax) * ih;

  const ticks = 5;
  const grid = Array.from({ length: ticks + 1 }, (_, i) => {
    const v = yMax * i / ticks;
    return `<line x1="${M.left}" y1="${y(v)}" x2="${M.left + iw}" y2="${y(v)}" stroke="#e5e7eb"/>
      <text x="${M.left - 8}" y="${y(v) + 4}" text-anchor="end" font-size="11" fill="#6b7280">${fmt(v / 1000)}k</text>`;
  }).join('');

  const slot = iw / data.length;
  const bw = Math.min(34, slot * 0.3);
  const bars = data.map((d, i) => {
    const gx = M.left + slot * i + slot / 2;
    const xInc = gx - bw - 3, xExp = gx + 3;
    const hi = y(d.income), he = y(d.expenses);
    const g = `<g>
      <rect x="${xInc}" y="${hi}" width="${bw}" height="${Math.max(0, y(0) - hi)}" rx="3" fill="hsl(160 55% 45%)">
        <title>Income ${esc(d.month)}: $${fmt(d.income)}</title></rect>
      <rect x="${xExp}" y="${he}" width="${bw}" height="${Math.max(0, y(0) - he)}" rx="3" fill="hsl(20 70% 52%)">
        <title>Expenses ${esc(d.month)}: $${fmt(d.expenses)}</title></rect>
      <text x="${gx}" y="${H - 12}" text-anchor="middle" font-size="11" fill="#4b5563">${esc(d.month)}</text>
      <text x="${xInc + bw / 2}" y="${hi - 5}" text-anchor="middle" font-size="10" fill="#4b5563">${fmt(d.income / 1000)}k</text>
      <text x="${xExp + bw / 2}" y="${he - 5}" text-anchor="middle" font-size="10" fill="#4b5563">${fmt(d.expenses / 1000)}k</text>
    </g>`;
    return g;
  }).join('');

  const legend = `<g font-size="12" fill="#4b5563">
    <rect x="${M.left}" y="2" width="10" height="10" rx="2" fill="hsl(160 55% 45%)"/><text x="${M.left + 14}" y="11">Income</text>
    <rect x="${M.left + 80}" y="2" width="10" height="10" rx="2" fill="hsl(20 70% 52%)"/><text x="${M.left + 94}" y="11">Expenses</text>
  </g>`;

  return `<svg viewBox="0 0 ${W} ${H}" role="img"
    aria-label="Monthly income versus expenses, last ${data.length} months">
    ${grid}
    <line x1="${M.left}" y1="${y(0)}" x2="${M.left + iw}" y2="${y(0)}" stroke="#9ca3af"/>
    ${bars}
    ${legend}
  </svg>`;
}
