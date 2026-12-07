/* charts.js — dependency-free SVG charts */
const Charts = {
  donut(el, data, opts = {}) {
    // data: [{label, value, color}]
    const total = data.reduce((s, d) => s + d.value, 0) || 1;
    const size = opts.size || 140, r = size / 2 - 8, cx = size / 2, cy = size / 2;
    let angle = -Math.PI / 2;
    const circles = data.map(d => {
      const frac = d.value / total;
      const a0 = angle, a1 = angle + frac * Math.PI * 2;
      angle = a1;
      const large = frac > 0.5 ? 1 : 0;
      const x0 = cx + r * Math.cos(a0), y0 = cy + r * Math.sin(a0);
      const x1 = cx + r * Math.cos(a1), y1 = cy + r * Math.sin(a1);
      return `<path d="M${cx},${cy} L${x0},${y0} A${r},${r} 0 ${large} 1 ${x1},${y1} Z" fill="${d.color}"/>`;
    }).join("");
    el.innerHTML = `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">${circles}
      <text x="${cx}" y="${cy - 4}" text-anchor="middle" font-size="22" font-weight="800" fill="#1a2233">${total}</text>
      <text x="${cx}" y="${cy + 14}" text-anchor="middle" font-size="10" fill="#5b6b85">${opts.centerLabel || "total"}</text></svg>`;
  },

  bars(el, data, opts = {}) {
    // data: [{label, value}]
    const w = opts.width || 520, h = opts.height || 160, pad = 8;
    const max = Math.max(...data.map(d => d.value), 1);
    const bw = Math.min(46, (w - pad * 2) / data.length - 8);
    const colors = ["#4f46e9", "#0ea5e9", "#7c3aed", "#16a34a", "#f59e0b", "#ec4899", "#64748b", "#14b8a6"];
    const bars = data.map((d, i) => {
      const x = pad + i * ((w - pad * 2) / data.length) + 4;
      const bh = (d.value / max) * (h - 48);
      const y = h - 26 - bh;
      return `<rect x="${x}" y="${y}" width="${bw}" height="${Math.max(bh, 2)}" rx="5" fill="${colors[i % colors.length]}">
        <title>${d.label}: ${d.value}</title></rect>
        <text x="${x + bw / 2}" y="${h - 10}" text-anchor="middle" font-size="9.5" fill="#5b6b85">${U.escape(String(d.label).slice(0, 10))}</text>
        <text x="${x + bw / 2}" y="${y - 4}" text-anchor="middle" font-size="10" font-weight="700" fill="#1a2233">${d.value}</text>`;
    }).join("");
    el.innerHTML = `<svg width="100%" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid meet">${bars}</svg>`;
  },

  hbars(el, data, opts = {}) {
    // horizontal bars [{label, value}]
    const max = Math.max(...data.map(d => d.value), 1);
    el.innerHTML = data.map(d => {
      const pct = Math.round((d.value / max) * 100);
      return `<div style="margin-bottom:10px">
        <div class="flex between" style="font-size:12px;margin-bottom:4px"><span class="truncate" style="max-width:60%">${U.escape(d.label)}</span><b>${d.value}</b></div>
        <div class="progress progress-sm"><div style="width:${pct}%"></div></div></div>`;
    }).join("") || `<p class="muted" style="font-size:13px">No data yet.</p>`;
  }
};
