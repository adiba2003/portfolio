/* Lightweight zero-dependency inline SVG charts */
window.CHARTS = {
  renderRatingSparkline(history, { maxRating = 1076, color = '#22d3ee' } = {}) {
    if (!Array.isArray(history) || history.length < 2) {
      return `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;font-size:12px;color:var(--text-muted);padding:8px 2px;">
          <span>Live contest rating history loads automatically when Codeforces API is reachable.</span>
          <span class="badge badge-cyan mono">Peak ${maxRating}</span>
        </div>`;
    }
    const w = 420;
    const h = 78;
    const pad = 6;
    const values = history.map((p) => Number(p.newRating));
    const minV = Math.min(...values) - 30;
    const maxV = Math.max(...values, maxRating) + 30;
    const range = Math.max(1, maxV - minV);

    const pts = values.map((v, i) => {
      const x = pad + (i / (values.length - 1)) * (w - pad * 2);
      const y = h - pad - ((v - minV) / range) * (h - pad * 2);
      return [x, y];
    });

    const linePath = pts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
    const areaPath = `${linePath} L${pts[pts.length - 1][0].toFixed(1)},${h - pad} L${pts[0][0].toFixed(1)},${h - pad} Z`;
    const last = pts[pts.length - 1];

    return `
      <svg viewBox="0 0 ${w} ${h}" width="100%" height="${h}" preserveAspectRatio="none" role="img" aria-label="Codeforces rating trend">
        <defs>
          <linearGradient id="cfArea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="${color}" stop-opacity="0.32"/>
            <stop offset="100%" stop-color="${color}" stop-opacity="0"/>
          </linearGradient>
        </defs>
        <path d="${areaPath}" fill="url(#cfArea)"/>
        <path d="${linePath}" fill="none" stroke="${color}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
        <circle cx="${last[0].toFixed(1)}" cy="${last[1].toFixed(1)}" r="4" fill="${color}"/>
      </svg>`;
  },

  renderMiniBars(daily) {
    if (!Array.isArray(daily) || daily.length === 0) {
      return '<div style="font-size:12px;color:var(--text-muted);">No view data recorded yet.</div>';
    }
    const maxC = Math.max(...daily.map((d) => d.count), 1);
    return `
      <div style="display:flex;align-items:flex-end;gap:4px;height:54px;padding-top:6px;">
        ${daily
          .map((d) => {
            const pct = Math.max(8, Math.round((d.count / maxC) * 100));
            return `<div title="${d.day}: ${d.count} view(s)" style="flex:1;height:${pct}%;background:var(--accent);opacity:0.85;border-radius:4px 4px 2px 2px;"></div>`;
          })
          .join('')}
      </div>`;
  },
};
