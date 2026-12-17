(function (root) {
  'use strict';

  function octagonVertices(cx, cy, r, offsetDeg) {
    const pts = [];
    for (let i = 0; i < 8; i++) {
      const a = ((offsetDeg + i * 45) * Math.PI) / 180;
      pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
    }
    return pts;
  }

  function polyStr(pts) {
    return pts.map(p => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
  }

  function q5Figures() {
    // Fig A: Octagon (vertex at top, offset -90) 8 triangles alternating (4/8 = 1/2)
    const v1 = octagonVertices(70, 70, 52, -90);
    let f1 = '';
    for (let i = 0; i < 8; i++) {
      const p1 = v1[i];
      const p2 = v1[(i + 1) % 8];
      const shaded = i % 2 === 0;
      f1 += `<polygon points="70,70 ${polyStr([p1, p2])}" fill="${shaded ? '#94a3b8' : '#ffffff'}" stroke="#334155" stroke-width="1.5"/>`;
    }

    // Fig B: Regular dodecagon (12 sectors), 5/12 shaded
    const v2r = [];
    for (let i = 0; i < 12; i++) {
      const ang = (-90 + i * 30) * Math.PI / 180;
      v2r.push([70 + 52 * Math.cos(ang), 70 + 52 * Math.sin(ang)]);
    }
    let f2 = '';
    const shaded2 = new Set([0, 2, 5, 7, 10]);
    for (let i = 0; i < 12; i++) {
      const p1 = v2r[i];
      const p2 = v2r[(i + 1) % 12];
      f2 += `<polygon points="70,70 ${polyStr([p1, p2])}" fill="${shaded2.has(i) ? '#94a3b8' : '#ffffff'}" stroke="#334155" stroke-width="1.4"/>`;
    }

    // Fig C: 16 triangles, 9 shaded (= 9/16)
    let f3 = '';
    const W = 112, H = 98;
    const ox = 70, oy = 18;
    const dx = W / 8, dy = H / 4;
    for (let r = 0; r < 4; r++) {
      const yTop = oy + r * dy;
      const yBot = oy + (r + 1) * dy;
      for (let c = 0; c <= r; c++) {
        const cx = ox - r * dx + c * 2 * dx;
        const pts = [[cx, yTop], [cx - dx, yBot], [cx + dx, yBot]];
        const shade = (r === 0) || (r === 1) || (r === 3);
        f3 += `<polygon points="${polyStr(pts)}" fill="${shade ? '#94a3b8' : '#ffffff'}" stroke="#334155" stroke-width="1.4"/>`;
      }
      for (let c = 0; c < r; c++) {
        const cx = ox - (r - 1) * dx + c * 2 * dx;
        const pts = [[cx - dx, yTop], [cx + dx, yTop], [cx, yBot]];
        const shade = (r === 2);
        f3 += `<polygon points="${polyStr(pts)}" fill="${shade ? '#94a3b8' : '#ffffff'}" stroke="#334155" stroke-width="1.4"/>`;
      }
    }

    // Fig D: 3x3 square grid with 4 corner squares shaded (4/9)
    let f4 = '';
    const sz = 32;
    const gx = 70 - 1.5 * sz, gy = 70 - 1.5 * sz;
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        const isCorner = (r === 0 || r === 2) && (c === 0 || c === 2);
        f4 += `<rect x="${gx + c * sz}" y="${gy + r * sz}" width="${sz}" height="${sz}" fill="${isCorner ? '#94a3b8' : '#ffffff'}" stroke="#334155" stroke-width="1.5"/>`;
      }
    }

    return { A: f1, B: f2, C: f3, D: f4 };
  }

  function renderQ5() {
    const figs = q5Figures();
    return `
      <div class="diag-grid-4">
        ${['A', 'B', 'C', 'D'].map(k => `
          <div class="diag-card">
            <svg viewBox="0 0 140 135" class="w-full h-28">${figs[k]}</svg>
            <div class="text-xs font-bold text-slate-600 mt-1">${k}</div>
          </div>
        `).join('')}
      </div>
    `;
  }

  function renderQ9() {
    return `
      <div class="flex items-center justify-center py-2">
        <div class="bg-slate-50 border-2 border-slate-200 rounded-xl px-6 py-3 text-2xl font-bold text-slate-800 flex items-center gap-3 font-mono">
          <span>12.202 = 12 +</span>
          <span class="inline-flex flex-col items-center leading-tight">
            <span class="border-b-2 border-slate-800 px-2 pb-0.5">101</span>
            <span class="text-rose-600 pt-0.5">?</span>
          </span>
        </div>
      </div>
    `;
  }

  function renderQ10() {
    return `
      <div class="bg-amber-50 border-2 border-amber-300 rounded-xl p-3 max-w-sm mx-auto text-sm shadow-sm">
        <div class="text-center font-bold text-amber-900 border-b border-amber-300 pb-1.5 mb-2">
          🍔 Joy Fast Food Shop · 喜樂快餐廳
        </div>
        <div class="grid grid-cols-2 gap-y-1.5 text-slate-800 px-2">
          <div>Fried Chicken Meal<br><span class="text-xs text-slate-500">炸雞套餐</span></div>
          <div class="text-right font-bold self-center">$32.20</div>
          <div>Fried Fish Fillet Meal<br><span class="text-xs text-slate-500">炸魚柳套餐</span></div>
          <div class="text-right font-bold self-center text-rose-700">$30.60</div>
          <div>Ice-cream Sundae<br><span class="text-xs text-slate-500">雪糕新地</span></div>
          <div class="text-right font-bold self-center text-rose-700">$11.20</div>
          <div>Coke<br><span class="text-xs text-slate-500">可樂</span></div>
          <div class="text-right font-bold self-center">$9.60</div>
        </div>
      </div>
    `;
  }

  function renderQ15() {
    // Regular octagon with vertices oriented with horizontal top/bottom and vertical left/right
    // Side length s = 44, let's compute exact coordinates
    const s = 44;
    const d = s / Math.SQRT2;
    // Let's place v5 (bottom-left) at (cx - s/2, cy + s/2 + d)
    const cx = 110, cy = 85;
    const x0 = cx - s / 2;
    const x1 = cx + s / 2;
    const xL = x0 - d;
    const xR = x1 + d;
    const yT = cy - s / 2 - d;
    const y1 = cy - s / 2;
    const y2 = cy + s / 2;
    const yB = cy + s / 2 + d;

    const v0 = [x0, yT];
    const v1 = [x1, yT];
    const v2 = [xR, y1];
    const v3 = [xR, y2];
    const v4 = [x1, yB];
    const v5 = [x0, yB];
    const v6 = [xL, y2];
    const v7 = [xL, y1];

    return `
      <svg viewBox="0 0 220 170" class="w-56 h-44 mx-auto">
        <polygon points="${polyStr([v0, v1, v2, v3, v4, v5, v6, v7])}" fill="#e2e8f0" stroke="#334155" stroke-width="2"/>
        <line x1="${v1[0]}" y1="${v1[1]}" x2="${v7[0]}" y2="${v7[1]}" stroke="#334155" stroke-width="1.8"/>
        <line x1="${v1[0]}" y1="${v1[1]}" x2="${v6[0]}" y2="${v6[1]}" stroke="#334155" stroke-width="1.8"/>
        <line x1="${v1[0]}" y1="${v1[1]}" x2="${v5[0]}" y2="${v5[1]}" stroke="#334155" stroke-width="1.8"/>
        <text x="${cx - 10}" y="${yT + 19}" font-size="14" font-weight="bold" fill="#1e293b">P</text>
        <text x="${xL + 22}" y="${cy - 4}" font-size="14" font-weight="bold" fill="#1e293b">Q</text>
        <text x="${xL + 36}" y="${y2 + 12}" font-size="14" font-weight="bold" fill="#1e293b">R</text>
        <text x="${cx + 26}" y="${cy + 14}" font-size="16" font-weight="bold" fill="#e11d48">S</text>
      </svg>
    `;
  }

  function renderQ16() {
    // 4 vertical rectangles + 4 top right-triangle pairs + 4 bottom pairs matching Page 10 net
    const x0 = 40, y0 = 45, w = 36, h = 72, fh = 22;
    let rects = '';
    for (let i = 0; i < 4; i++) {
      const rx = x0 + i * w;
      rects += `<rect x="${rx}" y="${y0}" width="${w}" height="${h}" fill="#cbd5e1" stroke="#334155" stroke-width="1.6"/>`;
      // Top flap triangle: alternating peak at boundary 1 (rx+w for i=0,2) and (rx for i=1,3)
      const peakX = (i % 2 === 0) ? (rx + w) : rx;
      rects += `<polygon points="${rx},${y0} ${rx + w},${y0} ${peakX},${y0 - fh}" fill="#cbd5e1" stroke="#334155" stroke-width="1.6"/>`;
      // Bottom flap triangle
      rects += `<polygon points="${rx},${y0 + h} ${rx + w},${y0 + h} ${peakX},${y0 + h + fh}" fill="#cbd5e1" stroke="#334155" stroke-width="1.6"/>`;
    }
    return `<svg viewBox="0 0 225 162" class="w-56 h-40 mx-auto">${rects}</svg>`;
  }

  function renderQ17Grid(dirKey) {
    // 4x4 grid: House at (col 0.5, row 1.5), Park at (col 1.5, row 2.5), Compass at (col 2.5, row 0.5)
    const x0 = 24, y0 = 12, cs = 36;
    let grid = '';
    for (let i = 0; i <= 4; i++) {
      grid += `<line x1="${x0 + i * cs}" y1="${y0}" x2="${x0 + i * cs}" y2="${y0 + 4 * cs}" stroke="#475569" stroke-width="1.3"/>`;
      grid += `<line x1="${x0}" y1="${y0 + i * cs}" x2="${x0 + 4 * cs}" y2="${y0 + i * cs}" stroke="#475569" stroke-width="1.3"/>`;
    }
    const hx = x0 + 0.5 * cs, hy = y0 + 1.5 * cs;
    const px = x0 + 1.5 * cs, py = y0 + 2.5 * cs;
    const cx = x0 + 2.5 * cs, cy = y0 + 0.5 * cs;

    const star = (x, y) => `
      <line x1="${x - 4}" y1="${y - 4}" x2="${x + 4}" y2="${y + 4}" stroke="#0f172a" stroke-width="1.4"/>
      <line x1="${x + 4}" y1="${y - 4}" x2="${x - 4}" y2="${y + 4}" stroke="#0f172a" stroke-width="1.4"/>
      <line x1="${x}" y1="${y - 6}" x2="${x}" y2="${y + 6}" stroke="#0f172a" stroke-width="1.4"/>
      <line x1="${x - 6}" y1="${y}" x2="${x + 6}" y2="${y}" stroke="#0f172a" stroke-width="1.4"/>
    `;

    // Compass rose rotated by dirKey: A = -45deg (NW), B = 0deg (Up), C = 90deg (Right), D = 180deg (Down)
    const rot = dirKey === 'A' ? -45 : dirKey === 'B' ? 0 : dirKey === 'C' ? 90 : 180;
    const compass = `
      <g transform="translate(${cx},${cy}) rotate(${rot})">
        <line x1="0" y1="13" x2="0" y2="-13" stroke="#0f172a" stroke-width="1.8"/>
        <line x1="-10" y1="3" x2="10" y2="3" stroke="#0f172a" stroke-width="1.4"/>
        <polygon points="0,-16 -3.5,-9 3.5,-9" fill="#0f172a"/>
        <text x="0" y="-18" text-anchor="middle" font-size="10" font-weight="bold" fill="#e11d48" transform="rotate(${-rot},0,-18)">N</text>
      </g>
    `;

    return `
      <svg viewBox="0 0 192 168" class="w-full h-36 mx-auto">
        <rect x="${x0}" y="${y0}" width="${4 * cs}" height="${4 * cs}" fill="#ffffff" stroke="#334155" stroke-width="1.8"/>
        ${grid}
        ${star(hx, hy)}
        <text x="${hx}" y="${hy + 17}" text-anchor="middle" font-size="9.5" font-weight="bold" fill="#0f172a">House 小屋</text>
        ${star(px, py)}
        <text x="${px}" y="${py + 17}" text-anchor="middle" font-size="9.5" font-weight="bold" fill="#0f172a">Park 公園</text>
        ${compass}
      </svg>
    `;
  }

  function renderQ17() {
    return renderQ17Grid('D');
  }

  function renderQ20() {
    // Triangular prism framework: 6 balls, 9 sticks
    const pts = [
      [55, 110], [105, 125], [85, 70], // front triangle
      [145, 70], [195, 85], [175, 30]  // back triangle
    ];
    const edges = [
      [0, 1], [1, 2], [2, 0],
      [3, 4], [4, 5], [5, 3],
      [0, 3], [1, 4], [2, 5]
    ];
    let lines = edges.map(([a, b]) =>
      `<line x1="${pts[a][0]}" y1="${pts[a][1]}" x2="${pts[b][0]}" y2="${pts[b][1]}" stroke="#334155" stroke-width="3"/>`
    ).join('');
    let balls = pts.map(([x, y]) =>
      `<circle cx="${x}" cy="${y}" r="6.5" fill="#64748b" stroke="#1e293b" stroke-width="1.5"/>`
    ).join('');
    return `<svg viewBox="0 0 250 150" class="w-60 h-36 mx-auto">${lines}${balls}</svg>`;
  }

  function renderQ21() {
    // 3 rectangles of width 4cm (45px), height 8cm (90px)
    const x0 = 55, y0 = 20, w = 44, h = 88;
    return `
      <svg viewBox="0 0 240 138" class="w-60 h-36 mx-auto">
        <!-- Col 1: fully shaded (4/12 = 32 cm²) -->
        <rect x="${x0}" y="${y0}" width="${w}" height="${h}" fill="#cbd5e1" stroke="#334155" stroke-width="1.8"/>
        <!-- Col 2+3 outer box -->
        <rect x="${x0 + w}" y="${y0}" width="${w * 2}" height="${h}" fill="#ffffff" stroke="#334155" stroke-width="1.8"/>
        <!-- Shaded 3/8 of Col 2+3 (= 3/12 of whole = 24 cm², total = 56 cm²) -->
        <polygon points="${x0 + 2 * w},${y0} ${x0 + 3 * w},${y0} ${x0 + 2 * w},${y0 + h / 2}" fill="#cbd5e1"/>
        <polygon points="${x0 + 3 * w},${y0} ${x0 + 3 * w},${y0 + h} ${x0 + 2 * w},${y0 + h / 2}" fill="#cbd5e1"/>
        <!-- Dashed divider and diagonals -->
        <line x1="${x0 + 2 * w}" y1="${y0}" x2="${x0 + 2 * w}" y2="${y0 + h}" stroke="#334155" stroke-width="1.3" stroke-dasharray="4 3"/>
        <line x1="${x0 + w}" y1="${y0}" x2="${x0 + 3 * w}" y2="${y0 + h}" stroke="#334155" stroke-width="1.3" stroke-dasharray="4 3"/>
        <line x1="${x0 + w}" y1="${y0 + h}" x2="${x0 + 3 * w}" y2="${y0}" stroke="#334155" stroke-width="1.3" stroke-dasharray="4 3"/>
        <!-- Labels -->
        <text x="${x0 - 8}" y="${y0 + h / 2 + 4}" text-anchor="end" font-size="13" font-weight="bold" fill="#0f172a">8 cm</text>
        <line x1="${x0}" y1="${y0 + h + 6}" x2="${x0}" y2="${y0 + h + 16}" stroke="#334155" stroke-width="1.2"/>
        <line x1="${x0 + w}" y1="${y0 + h + 6}" x2="${x0 + w}" y2="${y0 + h + 16}" stroke="#334155" stroke-width="1.2"/>
        <line x1="${x0}" y1="${y0 + h + 11}" x2="${x0 + w}" y2="${y0 + h + 11}" stroke="#334155" stroke-width="1.2"/>
        <text x="${x0 + w / 2}" y="${y0 + h + 26}" text-anchor="middle" font-size="13" font-weight="bold" fill="#0f172a">4 cm</text>
      </svg>
    `;
  }

  function renderQ22() {
    // Polygon: bottom 13cm, height 11cm, right vertical 6cm, dashed horizontal 10cm
    // Scale 1 cm = 10 px
    const bx0 = 70, by = 130;
    const bx1 = bx0 + 130; // 13 cm
    const ry = by - 60;    // 6 cm up
    const lxMid = bx1 - 100; // 10 cm left from right edge
    // Top apex: height 11 cm = 110 px above by => y = 20, x = bx0 + 50 (consistent with slope through (bx0,by) and (lxMid,ry): dx=30, dy=-60 -> at dy=-110, dx=55!)
    const tx = bx0 + 55, ty = by - 110;
    return `
      <svg viewBox="0 0 260 160" class="w-64 h-40 mx-auto">
        <polygon points="${bx0},${by} ${bx1},${by} ${bx1},${ry} ${tx},${ty}" fill="#cbd5e1" stroke="#334155" stroke-width="1.8"/>
        <line x1="${lxMid}" y1="${ry}" x2="${bx1}" y2="${ry}" stroke="#334155" stroke-width="1.5" stroke-dasharray="4 3"/>
        <!-- Right angle marks -->
        <polyline points="${bx1 - 8},${by} ${bx1 - 8},${by - 8} ${bx1},${by - 8}" fill="none" stroke="#334155" stroke-width="1.2"/>
        <polyline points="${bx1 - 8},${ry} ${bx1 - 8},${ry + 8} ${bx1},${ry + 8}" fill="none" stroke="#334155" stroke-width="1.2"/>
        <!-- Dimension lines for 11 cm -->
        <line x1="35" y1="${ty}" x2="${tx}" y2="${ty}" stroke="#64748b" stroke-width="1"/>
        <line x1="35" y1="${by}" x2="${bx0}" y2="${by}" stroke="#64748b" stroke-width="1"/>
        <line x1="42" y1="${ty}" x2="42" y2="${by}" stroke="#334155" stroke-width="1.2"/>
        <text x="38" y="${(ty + by) / 2 + 4}" text-anchor="end" font-size="12" font-weight="bold" fill="#0f172a">11 cm</text>
        <!-- Labels -->
        <text x="${(lxMid + bx1) / 2}" y="${ry + 14}" text-anchor="middle" font-size="12" font-weight="bold" fill="#0f172a">10 cm</text>
        <text x="${bx1 + 8}" y="${(ry + by) / 2 + 4}" font-size="12" font-weight="bold" fill="#0f172a">6 cm</text>
        <text x="${(bx0 + bx1) / 2}" y="${by + 18}" text-anchor="middle" font-size="12" font-weight="bold" fill="#0f172a">13 cm</text>
      </svg>
    `;
  }

  function renderQ23() {
    // Isometric cuboid 6 cm x 6 cm x 3 cm
    return `
      <svg viewBox="0 0 220 145" class="w-56 h-36 mx-auto">
        <!-- Top face -->
        <polygon points="110,25 165,50 110,75 55,50" fill="#cbd5e1" stroke="#334155" stroke-width="1.8"/>
        <!-- Left face -->
        <polygon points="55,50 110,75 110,115 55,90" fill="#94a3b8" stroke="#334155" stroke-width="1.8"/>
        <!-- Right face -->
        <polygon points="110,75 165,50 165,90 110,115" fill="#cbd5e1" stroke="#334155" stroke-width="1.8"/>
        <text x="76" y="34" text-anchor="end" font-size="13" font-weight="bold" fill="#0f172a">6 cm</text>
        <text x="144" y="34" text-anchor="start" font-size="13" font-weight="bold" fill="#0f172a">6 cm</text>
        <text x="48" y="75" text-anchor="end" font-size="13" font-weight="bold" fill="#0f172a">3 cm</text>
      </svg>
    `;
  }

  function renderQ24() {
    const x0 = 45, y0 = 20, s = 44;
    let cells = '';
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 3; c++) {
        cells += `<rect x="${x0 + c * s}" y="${y0 + r * s}" width="${s}" height="${s}" fill="#cbd5e1" stroke="#334155" stroke-width="1.8"/>`;
      }
    }
    return `<svg viewBox="0 0 220 128" class="w-56 h-32 mx-auto">${cells}</svg>`;
  }

  function renderQ25() {
    // Two identical rhombuses, centers P and Q
    // Left rhombus center P=(85, 65), rx=65, ry=35 => vertices (20,65), (85,30), (150,65), (85,100)
    // Right rhombus center Q=(150, 65), rx=65, ry=35 => vertices (85,65), (150,30), (215,65), (150,100)
    // Overlap diamond: (85,65), (117.5,47.5), (150,65), (117.5,82.5)
    return `
      <svg viewBox="0 0 240 130" class="w-64 h-36 mx-auto">
        <polygon points="20,65 85,30 150,65 85,100" fill="#cbd5e1" stroke="#334155" stroke-width="1.8"/>
        <polygon points="85,65 150,30 215,65 150,100" fill="#cbd5e1" fill-opacity="0.7" stroke="#334155" stroke-width="1.8"/>
        <polygon points="85,65 117.5,47.5 150,65 117.5,82.5" fill="#94a3b8" stroke="#334155" stroke-width="1.8"/>
        <circle cx="85" cy="65" r="3" fill="#0f172a"/>
        <text x="73" y="69" font-size="13" font-weight="bold" fill="#0f172a">P</text>
        <circle cx="150" cy="65" r="3" fill="#0f172a"/>
        <text x="157" y="69" font-size="13" font-weight="bold" fill="#0f172a">Q</text>
      </svg>
    `;
  }

  function renderQ27() {
    // Stacked bar chart: Favourite Sports (0..5 in 0.2 steps)
    // Badminton: Boys 2.0, Total 4.0
    // Football: Boys 2.6, Total 4.2
    // Tennis: Boys 1.2, Total 3.2
    // Basketball: Boys 2.8, Total 4.6
    const x0 = 54, y0 = 28, w = 240, h = 150;
    const maxV = 5.0;
    const py = v => y0 + h - (v / maxV) * h;

    let grid = '';
    for (let i = 0; i <= 25; i++) {
      const v = i * 0.2;
      const y = py(v);
      const major = i % 5 === 0;
      grid += `<line x1="${x0}" y1="${y}" x2="${x0 + w}" y2="${y}" stroke="${major ? '#64748b' : '#cbd5e1'}" stroke-width="${major ? 1.2 : 0.7}"/>`;
      if (major) {
        grid += `<text x="${x0 - 6}" y="${y + 4}" text-anchor="end" font-size="11" fill="#0f172a">${v.toFixed(0)}</text>`;
      }
    }

    const data = [
      { label: '羽毛球', en: 'Badminton', boys: 2.0, total: 4.0 },
      { label: '足球', en: 'Football', boys: 2.6, total: 4.2 },
      { label: '網球', en: 'Tennis', boys: 1.2, total: 3.2 },
      { label: '籃球', en: 'Basketball', boys: 2.8, total: 4.6 }
    ];

    let bars = '';
    data.forEach((d, idx) => {
      const bx = x0 + 18 + idx * 56;
      const bw = 28;
      const yTot = py(d.total);
      const yBoys = py(d.boys);
      const yBot = py(0);
      // Girls top segment
      bars += `<rect x="${bx}" y="${yTot}" width="${bw}" height="${yBoys - yTot}" fill="#e2e8f0" stroke="#334155" stroke-width="1.2"/>`;
      // Boys bottom segment
      bars += `<rect x="${bx}" y="${yBoys}" width="${bw}" height="${yBot - yBoys}" fill="#64748b" stroke="#334155" stroke-width="1.2"/>`;
      bars += `<text x="${bx + bw / 2}" y="${yBot + 15}" text-anchor="middle" font-size="10.5" font-weight="bold" fill="#0f172a">${d.label}</text>`;
      bars += `<text x="${bx + bw / 2}" y="${yBot + 26}" text-anchor="middle" font-size="8.5" fill="#475569">${d.en}</text>`;
    });

    return `
      <svg viewBox="0 0 380 220" class="w-full max-w-md mx-auto">
        <text x="${x0 + w / 2}" y="15" text-anchor="middle" font-size="12" font-weight="bold" fill="#0f172a">小學生最喜愛的運動 Favourite Sports</text>
        <text x="15" y="${y0 + h / 2}" text-anchor="middle" font-size="10" fill="#334155" transform="rotate(-90 15 ${y0 + h / 2})">學生人數 (百人)</text>
        ${grid}
        <rect x="${x0}" y="${y0}" width="${w}" height="${h}" fill="none" stroke="#334155" stroke-width="1.5"/>
        ${bars}
        <!-- Legend -->
        <rect x="305" y="42" width="14" height="14" fill="#e2e8f0" stroke="#334155" stroke-width="1.2"/>
        <text x="324" y="53" font-size="11" fill="#0f172a">女生 Girls</text>
        <rect x="305" y="66" width="14" height="14" fill="#64748b" stroke="#334155" stroke-width="1.2"/>
        <text x="324" y="77" font-size="11" fill="#0f172a">男生 Boys</text>
      </svg>
    `;
  }

  function renderQ28() {
    // Grouped bar chart: Money spent by 4 women (0..8 hundred dollars)
    const x0 = 54, y0 = 28, w = 250, h = 152;
    const maxV = 8.0;
    const py = v => y0 + h - (v / maxV) * h;

    let grid = '';
    for (let i = 0; i <= 8; i++) {
      const y = py(i);
      grid += `<line x1="${x0}" y1="${y}" x2="${x0 + w}" y2="${y}" stroke="#94a3b8" stroke-width="1"/>`;
      grid += `<text x="${x0 - 6}" y="${y + 4}" text-anchor="end" font-size="11" fill="#0f172a">${i}</text>`;
    }

    const data = [
      { label: '黃太', en: 'Mrs Wong', wai: 7.5, chin: 3.5 },
      { label: '李太', en: 'Mrs Lee', wai: 3.5, chin: 6.0 },
      { label: '陳太', en: 'Mrs Chan', wai: 5.5, chin: 2.5 },
      { label: '何太', en: 'Mrs Ho', wai: 2.0, chin: 7.0 }
    ];

    let bars = '';
    data.forEach((d, idx) => {
      const gx = x0 + 15 + idx * 60;
      const bw = 19;
      const yW = py(d.wai), yC = py(d.chin), yB = py(0);
      bars += `<rect x="${gx}" y="${yW}" width="${bw}" height="${yB - yW}" fill="#e2e8f0" stroke="#334155" stroke-width="1.2"/>`;
      bars += `<rect x="${gx + bw}" y="${yC}" width="${bw}" height="${yB - yC}" fill="#64748b" stroke="#334155" stroke-width="1.2"/>`;
      bars += `<text x="${gx + bw}" y="${yB + 15}" text-anchor="middle" font-size="10.5" font-weight="bold" fill="#0f172a">${d.label}</text>`;
      bars += `<text x="${gx + bw}" y="${yB + 26}" text-anchor="middle" font-size="8.5" fill="#475569">${d.en}</text>`;
    });

    return `
      <svg viewBox="0 0 390 220" class="w-full max-w-md mx-auto">
        <text x="${x0 + w / 2}" y="15" text-anchor="middle" font-size="12" font-weight="bold" fill="#0f172a">上月四位女士於超市花費的款項</text>
        <text x="15" y="${y0 + h / 2}" text-anchor="middle" font-size="10" fill="#334155" transform="rotate(-90 15 ${y0 + h / 2})">款項 (百元)</text>
        ${grid}
        <rect x="${x0}" y="${y0}" width="${w}" height="${h}" fill="none" stroke="#334155" stroke-width="1.5"/>
        ${bars}
        <!-- Legend -->
        <rect x="312" y="42" width="14" height="14" fill="#e2e8f0" stroke="#334155" stroke-width="1.2"/>
        <text x="331" y="53" font-size="10.5" fill="#0f172a">惠眾 WaiChong</text>
        <rect x="312" y="66" width="14" height="14" fill="#64748b" stroke="#334155" stroke-width="1.2"/>
        <text x="331" y="77" font-size="10.5" fill="#0f172a">千佳 ChinKai</text>
      </svg>
    `;
  }

  function renderQ30() {
    return `
      <div class="flex items-center justify-center py-2">
        <div class="bg-slate-50 border-2 border-slate-200 rounded-xl px-6 py-3 text-2xl font-bold text-slate-800 flex items-center gap-3 font-mono">
          <span class="inline-flex flex-col items-center leading-tight">
            <span class="border-b-2 border-slate-800 px-2 pb-0.5 italic">x</span>
            <span class="pt-0.5">2</span>
          </span>
          <span>− 12 = 12</span>
          <span class="text-slate-400 mx-1">⇒</span>
          <span class="text-rose-600">2<i>x</i> = ?</span>
        </div>
      </div>
    `;
  }

  // ---- Shared Chart/Grid Helpers for Papers 2-6 ----
  function makeTable(title, headers, rows) {
    return `
      <div class="w-full max-w-md mx-auto bg-white rounded-xl border border-slate-300 overflow-hidden shadow-sm text-xs">
        ${title ? `<div class="bg-slate-100 px-3 py-1.5 font-extrabold text-slate-800 border-b border-slate-300 text-center">${title}</div>` : ''}
        <table class="w-full text-center border-collapse">
          <thead><tr class="bg-slate-50">${headers.map(h => `<th class="px-2 py-1.5 border border-slate-200 font-bold text-slate-700">${h}</th>`).join('')}</tr></thead>
          <tbody>${rows.map(r => `<tr>${r.map(c => `<td class="px-2 py-1.5 border border-slate-200 text-slate-800 font-semibold">${c}</td>`).join('')}</tr>`).join('')}</tbody>
        </table>
      </div>
    `;
  }

  function pieSlicesSvg(cx, cy, r, slices, showLabels) {
    let startDeg = -90;
    let out = '';
    const total = slices.reduce((s, x) => s + x.val, 0);
    slices.forEach(sl => {
      const ang = (sl.val / total) * 360;
      const a1 = (startDeg * Math.PI) / 180;
      const a2 = ((startDeg + ang) * Math.PI) / 180;
      const x1 = cx + r * Math.cos(a1), y1 = cy + r * Math.sin(a1);
      const x2 = cx + r * Math.cos(a2), y2 = cy + r * Math.sin(a2);
      const large = ang > 180 ? 1 : 0;
      out += `<path d="M${cx},${cy} L${x1.toFixed(1)},${y1.toFixed(1)} A${r},${r} 0 ${large},1 ${x2.toFixed(1)},${y2.toFixed(1)} Z" fill="${sl.color}" stroke="#1e293b" stroke-width="1.4"/>`;
      if (showLabels && sl.label) {
        const mid = ((startDeg + ang / 2) * Math.PI) / 180;
        const lx = cx + r * 0.62 * Math.cos(mid);
        const ly = cy + r * 0.62 * Math.sin(mid);
        out += `<text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="middle" dominant-baseline="middle" font-size="10" font-weight="bold" fill="#0f172a">${sl.label}</text>`;
      }
      startDeg += ang;
    });
    return out;
  }

  // ---- Paper 2 Diagrams ----
  const P2 = {
    p2_q3: () => makeTable('開心數學雜誌訂閱收費表', ['計劃', '月費', '說明'], [
      ['原價計劃', '$28 / 月', '按月訂閱'],
      ['12 個月或以上特價', '$25 / 月', '13 人共訂閱 52 個月']
    ]),
    p2_q8: () => {
      let s1 = '', s2 = '';
      const shaded1 = new Set([0, 1, 4, 5, 6, 10, 15]); // 7/16
      for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
        s1 += `<rect x="${20 + c * 22}" y="${20 + r * 22}" width="22" height="22" fill="${shaded1.has(r * 4 + c) ? '#94a3b8' : '#fff'}" stroke="#334155" stroke-width="1.4"/>`;
      }
      const shaded2 = new Set([0, 4]); // 2/9
      for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
        s2 += `<rect x="${146 + c * 28}" y="${22 + r * 28}" width="28" height="28" fill="${shaded2.has(r * 3 + c) ? '#94a3b8' : '#fff'}" stroke="#334155" stroke-width="1.4"/>`;
      }
      return `<svg viewBox="0 0 260 124" class="w-64 h-32 mx-auto">${s1}<text x="128" y="68" text-anchor="middle" font-size="20" font-weight="bold" fill="#334155">+</text>${s2}</svg>`;
    },
    p2_q9: () => `
      <svg viewBox="0 0 220 145" class="w-56 h-36 mx-auto">
        <path d="M55,20 L65,130 L155,130 L165,20" fill="#f8fafc" stroke="#334155" stroke-width="2.2"/>
        <polygon points="62,67 158,67 155,130 65,130" fill="#7dd3fc" opacity="0.8"/>
        <line x1="62" y1="67" x2="158" y2="67" stroke="#0284c7" stroke-width="2"/>
        <line x1="125" y1="105" x2="156" y2="105" stroke="#334155" stroke-width="1.5"/>
        <line x1="120" y1="80" x2="159" y2="80" stroke="#334155" stroke-width="1.8"/>
        <text x="166" y="84" font-size="12" font-weight="bold" fill="#0f172a">1 L</text>
        <line x1="125" y1="55" x2="161" y2="55" stroke="#334155" stroke-width="1.5"/>
        <line x1="120" y1="30" x2="164" y2="30" stroke="#334155" stroke-width="1.8"/>
        <text x="168" y="34" font-size="12" font-weight="bold" fill="#0f172a">2 L</text>
      </svg>`,
    p2_q11: () => {
      const cells = new Set([12,13,16,17,22,23,26,27,52,57,62,63,64,65,66,67,73,74,75,76]); // exact 20 cells smiley
      let g = '';
      for (let r = 0; r < 10; r++) for (let c = 0; c < 10; c++) {
        g += `<rect x="${30 + c * 14}" y="${10 + r * 14}" width="14" height="14" fill="${cells.has(r * 10 + c) ? '#94a3b8' : '#fff'}" stroke="#475569" stroke-width="1"/>`;
      }
      return `<svg viewBox="0 0 200 160" class="w-48 h-40 mx-auto">${g}</svg>`;
    },
    p2_q13: () => `
      <svg viewBox="0 0 260 95" class="w-64 h-24 mx-auto">
        <rect x="14" y="18" width="76" height="58" rx="8" fill="#fef3c7" stroke="#d97706" stroke-width="1.8"/>
        <text x="52" y="42" text-anchor="middle" font-size="12" font-weight="bold" fill="#92400e">6 包糖果</text>
        <text x="52" y="60" text-anchor="middle" font-size="11" fill="#b45309">每包 630 g</text>
        <text x="110" y="52" font-size="18" font-weight="bold" fill="#334155">➔</text>
        <rect x="132" y="18" width="114" height="58" rx="8" fill="#e0f2fe" stroke="#0284c7" stroke-width="1.8"/>
        <text x="189" y="42" text-anchor="middle" font-size="12" font-weight="bold" fill="#0369a1">平分進 10 個瓶</text>
        <text x="189" y="60" text-anchor="middle" font-size="11" fill="#0284c7">餘下 80 g</text>
      </svg>`,
    p2_q15: () => {
      let dots = '';
      for (let r = 0; r < 5; r++) for (let c = 0; c < 6; c++) {
        dots += `<circle cx="${35 + c * 32}" cy="${18 + r * 26}" r="2.2" fill="#94a3b8"/>`;
      }
      return `<svg viewBox="0 0 230 140" class="w-56 h-36 mx-auto">${dots}<polygon points="67,44 131,44 163,96 131,122 67,122" fill="#fef3c7" fill-opacity="0.7" stroke="#0f172a" stroke-width="2.2"/></svg>`;
    },
    p2_q16: () => `
      <svg viewBox="0 0 260 145" class="w-64 h-36 mx-auto">
        <rect x="8" y="8" width="244" height="129" rx="8" fill="#ecfdf5" stroke="#10b981"/>
        <circle cx="55" cy="36" r="14" fill="#fff" stroke="#334155" stroke-width="1.6"/><text x="55" y="40" text-anchor="middle" font-size="11" font-weight="bold">入口</text>
        <circle cx="165" cy="36" r="14" fill="#fff" stroke="#334155" stroke-width="1.6"/><text x="165" y="40" text-anchor="middle" font-size="11" font-weight="bold">宿舍</text>
        <circle cx="135" cy="78" r="14" fill="#fff" stroke="#334155" stroke-width="1.6"/><text x="135" y="82" text-anchor="middle" font-size="10" font-weight="bold">攀爬牆</text>
        <circle cx="135" cy="118" r="14" fill="#fff" stroke="#334155" stroke-width="1.6"/><text x="135" y="122" text-anchor="middle" font-size="11" font-weight="bold">樹屋</text>
        <line x1="69" y1="36" x2="151" y2="36" stroke="#94a3b8" stroke-dasharray="4 3"/>
        <line x1="67" y1="44" x2="123" y2="72" stroke="#0284c7" stroke-width="2"/>
        <line x1="135" y1="92" x2="135" y2="104" stroke="#0284c7" stroke-width="2"/>
      </svg>`,
    p2_q18: () => `
      <svg viewBox="0 0 180 120" class="w-44 h-28 mx-auto">
        <ellipse cx="90" cy="28" rx="34" ry="12" fill="#e2e8f0" stroke="#334155" stroke-width="2"/>
        <path d="M56,28 L56,92 A34,12 0 0,0 124,92 L124,28" fill="#cbd5e1" stroke="#334155" stroke-width="2"/>
        <line x1="40" y1="60" x2="140" y2="60" stroke="#ef4444" stroke-width="2.2" stroke-dasharray="5 3"/>
      </svg>`,
    p2_q19: () => `
      <svg viewBox="0 0 240 135" class="w-60 h-32 mx-auto">
        <circle cx="120" cy="68" r="56" fill="#eff6ff" stroke="#1d4ed8" stroke-width="2"/>
        <circle cx="92" cy="68" r="28" fill="#fef3c7" stroke="#d97706" stroke-width="2"/>
        <line x1="56" y1="68" x2="184" y2="68" stroke="#0f172a" stroke-width="1.5"/>
        <circle cx="64" cy="68" r="3" fill="#0f172a"/><text x="58" y="84" font-size="11" font-weight="bold">P</text>
        <circle cx="92" cy="68" r="3" fill="#d97706"/><text x="90" y="84" font-size="11" font-weight="bold">Q</text>
        <circle cx="120" cy="68" r="3" fill="#1d4ed8"/><text x="118" y="84" font-size="11" font-weight="bold">R</text>
        <circle cx="176" cy="68" r="3" fill="#0f172a"/><text x="176" y="84" font-size="11" font-weight="bold">S</text>
        <text x="78" y="59" text-anchor="middle" font-size="10" fill="#92400e">4 cm</text>
      </svg>`,
    p2_q21: () => {
      let grid = '';
      for (let i = 0; i <= 10; i++) grid += `<line x1="${20 + i * 20}" y1="15" x2="${20 + i * 20}" y2="115" stroke="#cbd5e1"/>`;
      for (let j = 0; j <= 5; j++) grid += `<line x1="20" y1="${15 + j * 20}" x2="220" y2="${15 + j * 20}" stroke="#cbd5e1"/>`;
      return `<svg viewBox="0 0 240 130" class="w-60 h-32 mx-auto">${grid}
        <polygon points="40,15 70,15 110,95 40,95" fill="#bfdbfe" fill-opacity="0.7" stroke="#1d4ed8" stroke-width="2"/>
        <text x="66" y="65" font-size="14" font-weight="bold" fill="#1e3a8a">M</text>
        <polygon points="150,15 190,15 170,95 130,95" fill="#fbcfe8" fill-opacity="0.7" stroke="#be185d" stroke-width="2"/>
        <text x="160" y="65" font-size="14" font-weight="bold" fill="#831843">N</text>
      </svg>`;
    },
    p2_q22: () => `
      <svg viewBox="0 0 180 135" class="w-44 h-32 mx-auto">
        <rect x="45" y="20" width="90" height="90" fill="#f8fafc" stroke="#334155" stroke-width="2"/>
        <line x1="45" y1="20" x2="135" y2="110" stroke="#475569" stroke-width="1.5"/>
        <line x1="135" y1="20" x2="45" y2="110" stroke="#475569" stroke-width="1.5"/>
        <circle cx="90" cy="65" r="3" fill="#ef4444"/>
        <text x="36" y="20" font-size="11" font-weight="bold">A</text><text x="140" y="20" font-size="11" font-weight="bold">B</text>
        <text x="140" y="116" font-size="11" font-weight="bold">C</text><text x="36" y="116" font-size="11" font-weight="bold">D</text>
        <text x="90" y="80" text-anchor="middle" font-size="11" font-weight="bold">O</text>
        <text x="120" y="47" font-size="10" font-weight="bold" fill="#dc2626">6cm</text>
      </svg>`,
    p2_q24: () => `
      <svg viewBox="0 0 210 105" class="w-52 h-24 mx-auto">
        <polygon points="35,45 145,45 170,28 60,28" fill="#fde68a" stroke="#92400e" stroke-width="1.6"/>
        <rect x="35" y="45" width="110" height="22" fill="#f59e0b" stroke="#92400e" stroke-width="1.6"/>
        <polygon points="145,45 170,28 170,50 145,67" fill="#d97706" stroke="#92400e" stroke-width="1.6"/>
        <text x="90" y="86" text-anchor="middle" font-size="12" font-weight="bold" fill="#0f172a">6 cm</text>
        <text x="172" y="65" font-size="11" font-weight="bold" fill="#0f172a">4 cm</text>
        <text x="18" y="60" font-size="11" font-weight="bold" fill="#0f172a">1 cm</text>
      </svg>`,
    p2_q25: () => `
      <svg viewBox="0 0 230 135" class="w-56 h-32 mx-auto">
        <polygon points="85,22 145,22 195,105 35,105" fill="#e0f2fe" stroke="#0369a1" stroke-width="2"/>
        <line x1="85" y1="22" x2="85" y2="105" stroke="#0369a1" stroke-dasharray="4 3"/>
        <rect x="85" y="96" width="9" height="9" fill="none" stroke="#0369a1"/>
        <text x="115" y="16" text-anchor="middle" font-size="11" font-weight="bold">4 cm</text>
        <text x="92" y="66" font-size="11" font-weight="bold" fill="#0369a1">8 cm</text>
        <text x="48" y="60" font-size="11" font-weight="bold">10 cm</text>
        <text x="115" y="122" text-anchor="middle" font-size="11" font-weight="bold" fill="#1e293b">面積 = 80 cm²</text>
      </svg>`,
    p2_q27: () => {
      const data = [['1月',500],['2月',850],['3月',600],['4月',350],['5月',700],['6月',900]];
      let bars = '';
      data.forEach(([m, v], i) => {
        const y = 16 + i * 21;
        const w = (v / 1000) * 160;
        bars += `<text x="34" y="${y + 11}" text-anchor="end" font-size="10" font-weight="bold">${m}</text><rect x="40" y="${y}" width="${w}" height="14" rx="2" fill="#3b82f6"/><text x="${44 + w}" y="${y + 11}" font-size="10" font-weight="bold" fill="#1e3a8a">$${v}</text>`;
      });
      return `<svg viewBox="0 0 250 150" class="w-64 h-36 mx-auto bg-white rounded border border-slate-200"><line x1="40" y1="10" x2="40" y2="142" stroke="#334155"/>${bars}</svg>`;
    },
    p2_q28: () => {
      const days = [['一',30,20],['二',35,25],['三',25,40],['四',45,30],['五',20,30]];
      let bars = '';
      days.forEach(([d, c, m], i) => {
        const x = 36 + i * 42;
        const ch = c * 1.6, mh = m * 1.6;
        bars += `<rect x="${x}" y="${115 - ch}" width="13" height="${ch}" fill="#78350f"/><rect x="${x + 14}" y="${115 - mh}" width="13" height="${mh}" fill="#f59e0b"/><text x="${x + 13}" y="128" text-anchor="middle" font-size="10" font-weight="bold">${d}</text>`;
      });
      return `<svg viewBox="0 0 255 142" class="w-64 h-36 mx-auto bg-white rounded border border-slate-200"><line x1="28" y1="15" x2="28" y2="115" stroke="#334155"/><line x1="28" y1="115" x2="245" y2="115" stroke="#334155"/>${bars}<rect x="130" y="6" width="8" height="8" fill="#78350f"/><text x="142" y="13" font-size="9">咖啡$38</text><rect x="184" y="6" width="8" height="8" fill="#f59e0b"/><text x="196" y="13" font-size="9">奶茶$26</text></svg>`;
    }
  };

  // ---- Paper 3 Diagrams ----
  const P3 = {
    p3_q6: () => makeTable('停車場收費表', ['時段', '收費'], [
      ['首小時', '$16'],
      ['以後每半小時（不足半小時亦作半小時計）', '$7']
    ]),
    p3_q9: () => {
      const tris = [
        ['110,16 80,68 140,68', true],
        ['80,68 50,120 110,120', false],
        ['140,68 110,120 170,120', true],
        ['80,68 140,68 110,120', false],
        ['110,16 95,42 125,42', true] // wait clean 8 triangles: top triangle split into 4 rows? Let's draw a neat 4-column triangle or split rectangle? Wait: standard 8-triangle equilateral or 2x2 rect split diagonally! Let's draw 8 congruent triangles cleanly!
      ];
      // 4x1 grid of squares each divided into 2 triangles = 8 triangles, 5 shaded & 3 white (or large triangle of 4 sub-triangles each split in 2 = 8)!
      let g = '';
      for (let i = 0; i < 4; i++) {
        const x = 35 + i * 42;
        g += `<polygon points="${x},30 ${x + 42},30 ${x},95" fill="${i < 3 ? '#94a3b8' : '#fff'}" stroke="#334155" stroke-width="1.5"/>`;
        g += `<polygon points="${x + 42},30 ${x + 42},95 ${x},95" fill="${i < 2 ? '#94a3b8' : '#fff'}" stroke="#334155" stroke-width="1.5"/>`;
      }
      return `<svg viewBox="0 0 240 120" class="w-60 h-28 mx-auto">${g}<text x="120" y="114" text-anchor="middle" font-size="11" fill="#475569">共 8 個相等小三角形（3 個白色）</text></svg>`;
    },
    p3_q13: () => `
      <svg viewBox="0 0 200 85" class="w-48 h-20 mx-auto">
        <rect x="20" y="12" width="160" height="60" rx="10" fill="#fdf2f8" stroke="#db2777" stroke-width="2"/>
        <text x="100" y="36" text-anchor="middle" font-size="13" font-weight="bold" fill="#9d174d">紅肉火龍果</text>
        <text x="100" y="57" text-anchor="middle" font-size="14" font-weight="bold" fill="#be185d">原價：每公斤 $112</text>
      </svg>`,
    p3_q16: () => `
      <svg viewBox="0 0 240 135" class="w-60 h-32 mx-auto bg-emerald-50 rounded border border-emerald-200">
        <circle cx="95" cy="40" r="14" fill="#fff" stroke="#334155" stroke-width="1.5"/><text x="95" y="44" text-anchor="middle" font-size="10" font-weight="bold">涼亭</text>
        <circle cx="175" cy="40" r="14" fill="#fff" stroke="#334155" stroke-width="1.5"/><text x="175" y="44" text-anchor="middle" font-size="10" font-weight="bold">山頂</text>
        <line x1="109" y1="40" x2="161" y2="40" stroke="#64748b" stroke-dasharray="4 3"/>
        ${[['P',45,40],['Q',45,95],['R',95,95],['S',150,95]].map(([l,x,y]) => `<circle cx="${x}" cy="${y}" r="11" fill="#fef3c7" stroke="#d97706" stroke-width="1.5"/><text x="${x}" y="${y+4}" text-anchor="middle" font-size="11" font-weight="bold">${l}</text>`).join('')}
      </svg>`,
    p3_q17: () => {
      const cells = [[0,1,4],[1,1,5],[2,1,1],[3,1,6],[1,0,2],[2,2,3]];
      return `<svg viewBox="0 0 180 125" class="w-44 h-32 mx-auto">${cells.map(([c,r,n]) => `<rect x="${26 + c * 32}" y="${12 + r * 32}" width="32" height="32" fill="#f8fafc" stroke="#334155" stroke-width="1.6"/><text x="${42 + c * 32}" y="${33 + r * 32}" text-anchor="middle" font-size="14" font-weight="bold">${n}</text>`).join('')}</svg>`;
    },
    p3_q18: () => `
      <svg viewBox="0 0 260 120" class="w-64 h-28 mx-auto">
        <circle cx="65" cy="60" r="32" fill="none" stroke="#2563eb" stroke-width="2"/>
        <circle cx="135" cy="60" r="32" fill="none" stroke="#059669" stroke-width="2"/>
        <circle cx="185" cy="60" r="32" fill="none" stroke="#dc2626" stroke-width="2"/>
        <line x1="33" y1="60" x2="217" y2="60" stroke="#0f172a" stroke-width="1.4"/>
        <text x="65" y="75" text-anchor="middle" font-size="11" font-weight="bold">P</text>
        <text x="135" y="75" text-anchor="middle" font-size="11" font-weight="bold">Q</text>
        <text x="185" y="75" text-anchor="middle" font-size="11" font-weight="bold">R</text>
        <text x="100" y="53" text-anchor="middle" font-size="10" font-weight="bold">12</text>
        <text x="160" y="53" text-anchor="middle" font-size="10" font-weight="bold">8</text>
        <text x="125" y="108" text-anchor="middle" font-size="11" font-weight="bold">總長 = 26 cm</text>
      </svg>`,
    p3_q19: () => `
      <svg viewBox="0 0 240 100" class="w-60 h-24 mx-auto">
        <rect x="20" y="25" width="70" height="50" fill="#dbeafe" stroke="#1d4ed8" stroke-width="2.4"/>
        <text x="115" y="55" font-size="18" font-weight="bold">➔</text>
        <polygon points="155,25 225,25 205,75 135,75" fill="#fef3c7" stroke="#b45309" stroke-width="2.4"/>
      </svg>`,
    p3_q21: () => `
      <svg viewBox="0 0 200 135" class="w-48 h-32 mx-auto">
        <polygon points="45,18 145,18 145,42 95,42 95,94 145,94 145,118 45,118" fill="#cbd5e1" stroke="#334155" stroke-width="2"/>
        <text x="38" y="72" text-anchor="end" font-size="11" font-weight="bold">14 cm</text>
        <text x="95" y="132" text-anchor="middle" font-size="11" font-weight="bold">14 cm</text>
        <text x="125" y="72" text-anchor="middle" font-size="11" font-weight="bold">缺口 8×8</text>
      </svg>`,
    p3_q22: () => `
      <svg viewBox="0 0 230 135" class="w-56 h-32 mx-auto">
        <rect x="35" y="22" width="88" height="88" fill="#f8fafc" stroke="#334155" stroke-width="2"/>
        <rect x="123" y="55" width="55" height="55" fill="#f8fafc" stroke="#334155" stroke-width="2"/>
        <polygon points="35,22 123,110 178,110" fill="#94a3b8" fill-opacity="0.7" stroke="#0f172a" stroke-width="1.6"/>
        <text x="79" y="18" text-anchor="middle" font-size="11" font-weight="bold">16 cm</text>
        <text x="106" y="126" text-anchor="middle" font-size="11" font-weight="bold">26 cm</text>
      </svg>`,
    p3_q23: () => `
      <svg viewBox="0 0 210 105" class="w-52 h-24 mx-auto">
        <rect x="25" y="20" width="65" height="65" fill="#e0f2fe" stroke="#0369a1" stroke-width="2"/>
        <text x="57" y="56" text-anchor="middle" font-size="12" font-weight="bold" fill="#0369a1">1 L 盒</text>
        <text x="115" y="56" font-size="16" font-weight="bold">+</text>
        <rect x="145" y="38" width="26" height="26" fill="#fde68a" stroke="#b45309" stroke-width="1.8"/>
        <text x="158" y="80" text-anchor="middle" font-size="11" font-weight="bold">邊長 2cm</text>
      </svg>`,
    p3_q25: () => `
      <svg viewBox="0 0 180 155" class="w-44 h-36 mx-auto">
        <circle cx="58" cy="52" r="24" fill="#bfdbfe" stroke="#1d4ed8" stroke-width="1.8"/>
        <circle cx="122" cy="52" r="24" fill="#bfdbfe" stroke="#1d4ed8" stroke-width="1.8"/>
        <circle cx="58" cy="102" r="24" fill="#bfdbfe" stroke="#1d4ed8" stroke-width="1.8"/>
        <circle cx="122" cy="102" r="24" fill="#bfdbfe" stroke="#1d4ed8" stroke-width="1.8"/>
        <rect x="58" y="52" width="64" height="50" fill="#dbeafe" stroke="#1d4ed8" stroke-width="1.6" stroke-dasharray="4 3"/>
        <text x="90" y="80" text-anchor="middle" font-size="11" font-weight="bold">30 cm</text>
      </svg>`,
    p3_q27: () => {
      const d = [['一',5,3],['二',6,3.5],['三',4.5,3],['四',5.5,2.5],['五',6,4],['六',4,2.5]];
      let bars = '';
      d.forEach(([m, inc, exp], i) => {
        const x = 32 + i * 36;
        bars += `<rect x="${x}" y="${115 - inc * 14}" width="11" height="${inc * 14}" fill="#22c55e"/><rect x="${x + 12}" y="${115 - exp * 14}" width="11" height="${exp * 14}" fill="#ef4444"/><text x="${x + 11}" y="128" text-anchor="middle" font-size="10" font-weight="bold">${m}</text>`;
      });
      return `<svg viewBox="0 0 255 142" class="w-64 h-36 mx-auto bg-white rounded border border-slate-200"><line x1="24" y1="15" x2="24" y2="115" stroke="#334155"/><line x1="24" y1="115" x2="248" y2="115" stroke="#334155"/>${bars}<text x="165" y="14" font-size="9" fill="#15803d">■ 收入(千)</text><text x="212" y="14" font-size="9" fill="#b91c1c">■ 支出(千)</text></svg>`;
    }
  };

  // ---- Paper 4 Diagrams ----
  const P4 = {
    p4_q6: () => {
      function hex(cx, cy, shadeSet) {
        let out = '';
        for (let i = 0; i < 12; i++) {
          const a1 = (i * 30) * Math.PI / 180;
          const a2 = ((i + 1) * 30) * Math.PI / 180;
          const x1 = cx + 44 * Math.cos(a1), y1 = cy + 44 * Math.sin(a1);
          const x2 = cx + 44 * Math.cos(a2), y2 = cy + 44 * Math.sin(a2);
          out += `<polygon points="${cx},${cy} ${x1.toFixed(1)},${y1.toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)}" fill="${shadeSet.has(i) ? '#94a3b8' : '#fff'}" stroke="#334155" stroke-width="1.3"/>`;
        }
        return out;
      }
      return `<svg viewBox="0 0 230 115" class="w-56 h-28 mx-auto">${hex(65, 58, new Set([0,1,2,3,4,5]))}${hex(165, 58, new Set([0,2,4,6,8]))}</svg>`;
    },
    p4_q8: () => makeTable('俊賢跑步距離', ['星期一', '星期二', '星期三', '星期四'], [['1 又 2/25 km', '0.81 km', '1.12 km', '9/10 km']]),
    p4_q11: () => `
      <svg viewBox="0 0 220 85" class="w-56 h-20 mx-auto">
        <rect x="15" y="10" width="190" height="65" rx="10" fill="#eff6ff" stroke="#2563eb" stroke-width="2"/>
        <text x="110" y="34" text-anchor="middle" font-size="13" font-weight="bold" fill="#1e40af">超級洗衣店 招聘兼職</text>
        <text x="110" y="56" text-anchor="middle" font-size="12" font-weight="bold" fill="#1d4ed8">每日 3.5 小時 ｜ 時薪 $50</text>
      </svg>`,
    p4_q13: () => `
      <svg viewBox="0 0 200 75" class="w-48 h-20 mx-auto">
        <rect x="20" y="12" width="160" height="50" rx="8" fill="#fef3c7" stroke="#d97706" stroke-width="2"/>
        <text x="100" y="42" text-anchor="middle" font-size="14" font-weight="bold" fill="#92400e">標價：$390（成本 $200）</text>
      </svg>`,
    p4_q15: () => `
      <svg viewBox="0 0 240 135" class="w-60 h-32 mx-auto">
        <circle cx="120" cy="68" r="56" fill="#f8fafc" stroke="#334155" stroke-width="2"/>
        <circle cx="92" cy="68" r="28" fill="#e0f2fe" stroke="#0284c7" stroke-width="1.6"/>
        <circle cx="148" cy="68" r="28" fill="#e0f2fe" stroke="#0284c7" stroke-width="1.6"/>
        <circle cx="78" cy="68" r="14" fill="#fef3c7" stroke="#d97706" stroke-width="1.5"/>
        <circle cx="106" cy="68" r="14" fill="#fef3c7" stroke="#d97706" stroke-width="1.5"/>
        <text x="78" y="72" text-anchor="middle" font-size="10" font-weight="bold">X</text>
        <text x="148" y="72" text-anchor="middle" font-size="10" font-weight="bold">Y</text>
        <text x="120" y="25" text-anchor="middle" font-size="10" font-weight="bold">Z</text>
      </svg>`,
    p4_q18: () => `
      <svg viewBox="0 0 160 135" class="w-40 h-32 mx-auto">
        <rect x="60" y="48" width="40" height="40" fill="#dbeafe" stroke="#1d4ed8" stroke-width="1.8"/>
        <polygon points="60,48 100,48 80,14" fill="#eff6ff" stroke="#1d4ed8" stroke-width="1.8"/>
        <polygon points="60,88 100,88 80,122" fill="#eff6ff" stroke="#1d4ed8" stroke-width="1.8"/>
        <polygon points="60,48 60,88 26,68" fill="#eff6ff" stroke="#1d4ed8" stroke-width="1.8"/>
        <polygon points="100,48 100,88 134,68" fill="#eff6ff" stroke="#1d4ed8" stroke-width="1.8"/>
      </svg>`,
    p4_q19: () => `
      <svg viewBox="0 0 260 130" class="w-64 h-32 mx-auto bg-white rounded border border-slate-200">
        <polygon points="35,20 55,40 43,40 43,65 27,65 27,40 15,40" fill="#cbd5e1" stroke="#334155"/><text x="35" y="82" text-anchor="middle" font-size="11" font-weight="bold">P</text>
        <rect x="85" y="25" width="40" height="35" fill="#cbd5e1" stroke="#334155"/><text x="105" y="82" text-anchor="middle" font-size="11" font-weight="bold">Q</text>
        <polygon points="155,25 185,25 170,60 140,60" fill="#cbd5e1" stroke="#334155"/><text x="163" y="82" text-anchor="middle" font-size="11" font-weight="bold">R</text>
        <polygon points="215,25 235,25 245,60 205,60" fill="#cbd5e1" stroke="#334155"/><text x="225" y="82" text-anchor="middle" font-size="11" font-weight="bold">S</text>
      </svg>`,
    p4_q21: () => `
      <svg viewBox="0 0 200 135" class="w-48 h-32 mx-auto">
        <path d="M90,95 L90,30 A65,65 0 0,1 155,95 Z" fill="#fef3c7" stroke="#d97706" stroke-width="2"/>
        <polygon points="90,30 34,62 90,95" fill="#dbeafe" stroke="#1d4ed8" stroke-width="2"/>
        <text x="122" y="108" font-size="11" font-weight="bold">15 cm</text>
      </svg>`,
    p4_q23: () => `
      <svg viewBox="0 0 220 130" class="w-56 h-32 mx-auto">
        <rect x="20" y="15" width="180" height="100" fill="#94a3b8" stroke="#334155" stroke-width="2"/>
        <polygon points="20,15 100,15 20,95" fill="#ffffff" stroke="#334155" stroke-width="1.5"/>
        <polygon points="200,115 120,115 200,35" fill="#ffffff" stroke="#334155" stroke-width="1.5"/>
        <text x="110" y="128" text-anchor="middle" font-size="11" font-weight="bold">18 cm × 10 cm（白角 8×8）</text>
      </svg>`,
    p4_q24: () => `
      <svg viewBox="0 0 220 115" class="w-56 h-28 mx-auto">
        <rect x="40" y="20" width="140" height="75" fill="#e0f2fe" stroke="#0369a1" stroke-width="2"/>
        <rect x="40" y="38" width="140" height="57" fill="#7dd3fc" opacity="0.7"/>
        <text x="110" y="109" text-anchor="middle" font-size="11" font-weight="bold">20 cm × 18 cm（水位降 0.5 cm）</text>
      </svg>`,
    p4_q25: () => `
      <svg viewBox="0 0 245 140" class="w-60 h-36 mx-auto bg-white rounded border border-slate-200">
        <line x1="35" y1="15" x2="35" y2="115" stroke="#334155"/><line x1="35" y1="115" x2="225" y2="115" stroke="#334155"/>
        <polyline points="35,115 215,20" fill="none" stroke="#2563eb" stroke-width="2.5"/>
        <polyline points="35,115 215,58" fill="none" stroke="#dc2626" stroke-width="2.5" stroke-dasharray="5 3"/>
        <text x="218" y="22" font-size="10" font-weight="bold" fill="#2563eb">P(100)</text>
        <text x="218" y="60" font-size="10" font-weight="bold" fill="#dc2626">Q(60)</text>
        <text x="35" y="130" font-size="9">08:00</text><text x="200" y="130" font-size="9">10:30</text>
      </svg>`,
    p4_q27: () => `
      <svg viewBox="0 0 250 135" class="w-64 h-32 mx-auto bg-white rounded border border-slate-200">
        <line x1="30" y1="15" x2="30" y2="110" stroke="#334155"/><line x1="30" y1="110" x2="235" y2="110" stroke="#334155"/>
        <line x1="30" y1="62" x2="235" y2="62" stroke="#ef4444" stroke-dasharray="3 3"/><text x="6" y="65" font-size="9" fill="#ef4444">37°C</text>
        <polyline points="35,85 55,62 115,30 155,40 195,62 230,88" fill="none" stroke="#2563eb" stroke-width="2.5"/>
        <text x="35" y="124" font-size="8">17:00</text><text x="55" y="124" font-size="8">17:30</text><text x="188" y="124" font-size="8">21:00</text><text x="220" y="124" font-size="8">22:00</text>
      </svg>`,
    p4_q28: () => `
      <svg viewBox="0 0 220 135" class="w-56 h-32 mx-auto">
        ${pieSlicesSvg(110, 68, 54, [
          { val: 42, color: '#60a5fa', label: '中央42%' },
          { val: 20, color: '#fbbf24', label: '南20%' },
          { val: 25, color: '#34d399', label: '北25%' },
          { val: 13, color: '#f472b6', label: '東13%' }
        ], true)}
      </svg>`
  };

  // ---- Paper 5 Diagrams ----
  const P5 = {
    p5_q3: () => `
      <svg viewBox="0 0 200 70" class="w-48 h-16 mx-auto">
        ${[0,1,8].map((n,i) => `<rect x="${25 + i * 55}" y="10" width="40" height="50" rx="6" fill="#fef3c7" stroke="#d97706" stroke-width="2"/><text x="${45 + i * 55}" y="42" text-anchor="middle" font-size="22" font-weight="bold" fill="#92400e">${n}</text>`).join('')}
      </svg>`,
    p5_q9: () => makeTable('快餐店餐牌（換購玩具 +$4.50）', ['A 餐', 'B 餐', 'C 餐'], [['$20.80', '$18.90', '$22.50']]),
    p5_q13: () => `
      <svg viewBox="0 0 240 120" class="w-60 h-28 mx-auto bg-slate-50 rounded border border-slate-200">
        <circle cx="155" cy="36" r="16" fill="#fff" stroke="#334155"/><text x="155" y="40" text-anchor="middle" font-size="10" font-weight="bold">圖書館</text>
        <circle cx="85" cy="86" r="16" fill="#fff" stroke="#334155"/><text x="85" y="90" text-anchor="middle" font-size="10" font-weight="bold">商場</text>
        <circle cx="185" cy="86" r="16" fill="#fff" stroke="#334155"/><text x="185" y="90" text-anchor="middle" font-size="10" font-weight="bold">郵政局</text>
        <line x1="142" y1="47" x2="98" y2="75" stroke="#94a3b8" stroke-dasharray="4 3"/>
        <line x1="101" y1="86" x2="169" y2="86" stroke="#94a3b8" stroke-dasharray="4 3"/>
      </svg>`,
    p5_q15: () => `
      <svg viewBox="0 0 180 140" class="w-44 h-32 mx-auto">
        <circle cx="70" cy="50" r="32" fill="none" stroke="#2563eb" stroke-width="1.8"/>
        <circle cx="102" cy="50" r="32" fill="none" stroke="#2563eb" stroke-width="1.8"/>
        <circle cx="70" cy="82" r="32" fill="none" stroke="#2563eb" stroke-width="1.8"/>
        <circle cx="102" cy="82" r="32" fill="none" stroke="#2563eb" stroke-width="1.8"/>
        <rect x="70" y="50" width="32" height="32" fill="#dbeafe" fill-opacity="0.5" stroke="#0f172a" stroke-width="1.6"/>
        <text x="60" y="45" font-size="10" font-weight="bold">P</text><text x="108" y="45" font-size="10" font-weight="bold">Q</text>
        <text x="108" y="94" font-size="10" font-weight="bold">R</text><text x="60" y="94" font-size="10" font-weight="bold">S</text>
      </svg>`,
    p5_q19: () => `
      <svg viewBox="0 0 210 120" class="w-52 h-28 mx-auto">
        <rect x="25" y="18" width="76" height="76" fill="#94a3b8" stroke="#334155" stroke-width="2"/>
        <rect x="101" y="46" width="48" height="48" fill="#cbd5e1" stroke="#334155" stroke-width="2"/>
        <text x="63" y="60" text-anchor="middle" font-size="12" font-weight="bold">P=121</text>
        <text x="125" y="74" text-anchor="middle" font-size="11" font-weight="bold">Q=49</text>
      </svg>`,
    p5_q20: () => `
      <svg viewBox="0 0 200 130" class="w-48 h-32 mx-auto">
        <polygon points="100,15 35,115 165,115" fill="#ffffff" stroke="#334155" stroke-width="2"/>
        <polygon points="100,15 67.5,65 132.5,65" fill="#94a3b8" stroke="#334155" stroke-width="1.5"/>
        <text x="172" y="70" font-size="11" font-weight="bold">高32</text>
        <text x="142" y="44" font-size="10" font-weight="bold">高16</text>
      </svg>`,
    p5_q21: () => `
      <svg viewBox="0 0 220 120" class="w-56 h-28 mx-auto">
        <path d="M40,20 L180,20 L180,90 L145,90 A35,35 0 0,0 75,90 L40,90 Z" fill="#cbd5e1" stroke="#334155" stroke-width="2"/>
        <text x="110" y="14" text-anchor="middle" font-size="11" font-weight="bold">60 cm</text>
        <text x="188" y="58" font-size="11" font-weight="bold">30</text>
        <text x="110" y="78" text-anchor="middle" font-size="10" font-weight="bold">r=25</text>
      </svg>`,
    p5_q22: () => `
      <svg viewBox="0 0 210 110" class="w-52 h-24 mx-auto">
        <rect x="25" y="20" width="65" height="65" fill="#e0f2fe" stroke="#0369a1" stroke-width="2"/>
        <rect x="25" y="52" width="65" height="33" fill="#38bdf8" opacity="0.7"/>
        <text x="57" y="100" text-anchor="middle" font-size="10" font-weight="bold">12×12×12 (半滿)</text>
        <text x="108" y="58" font-size="16" font-weight="bold">➔</text>
        <rect x="140" y="25" width="36" height="60" rx="8" fill="#bae6fd" stroke="#0369a1" stroke-width="2"/>
      </svg>`,
    p5_q25: () => `
      <svg viewBox="0 0 245 130" class="w-60 h-32 mx-auto bg-white rounded border border-slate-200">
        <line x1="30" y1="15" x2="30" y2="105" stroke="#334155"/><line x1="30" y1="105" x2="230" y2="105" stroke="#334155"/>
        <polyline points="30,105 90,75 130,75 170,27 220,27" fill="none" stroke="#2563eb" stroke-width="2.5"/>
        <text x="145" y="48" font-size="10" font-weight="bold" fill="#dc2626">+24km / 0.5h</text>
      </svg>`,
    p5_q27: () => `
      <svg viewBox="0 0 200 130" class="w-48 h-32 mx-auto">
        ${pieSlicesSvg(100, 65, 52, [
          { val: 60, color: '#93c5fd', label: '冬60°' },
          { val: 90, color: '#86efac', label: '春90°' },
          { val: 120, color: '#fde047', label: '夏120°' },
          { val: 90, color: '#fca5a5', label: '秋90°' }
        ], true)}
      </svg>`,
    p5_q28: () => `
      <svg viewBox="0 0 220 130" class="w-56 h-32 mx-auto bg-white rounded border border-slate-200">
        <line x1="30" y1="15" x2="30" y2="105" stroke="#334155"/><line x1="30" y1="105" x2="205" y2="105" stroke="#334155"/>
        <rect x="55" y="69" width="18" height="36" fill="#60a5fa"/><rect x="75" y="65" width="18" height="40" fill="#f472b6"/><text x="74" y="120" text-anchor="middle" font-size="10">戲劇(18,20)</text>
        <rect x="135" y="69" width="18" height="36" fill="#60a5fa"/><rect x="155" y="33" width="18" height="72" fill="#f472b6"/><text x="154" y="120" text-anchor="middle" font-size="10">歌詠(18,36)</text>
      </svg>`,
    p5_q29: () => makeTable('五種公共交通工具數目（平均 369 輛）', ['的士', '貨車', '私家車', '巴士', '小巴'], [['227', '410', '608', '比小巴多168', '?']])
  };

  // ---- Paper 6 Diagrams ----
  const P6 = {
    p6_q6: () => makeTable('水果重量比較', ['西瓜', '哈密瓜', '木瓜', '榴槤'], [['2 又 5/6 kg', '2 又 3/8 kg', '2.6 kg', '2 又 5/7 kg']]),
    p6_q7: () => {
      const sh = new Set([0,1,2,4,5,8,12]); // 7/16
      let g = '';
      for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
        g += `<rect x="${45 + c * 24}" y="${12 + r * 24}" width="24" height="24" fill="${sh.has(r * 4 + c) ? '#94a3b8' : '#fff'}" stroke="#334155" stroke-width="1.5"/>`;
      }
      return `<svg viewBox="0 0 186 120" class="w-44 h-28 mx-auto">${g}</svg>`;
    },
    p6_q11: () => makeTable('蔬果價目表', ['紅蘿蔔', '牛油果'], [['每盒 $18.40', '每盒 $14.70']]),
    p6_q14: () => `
      <svg viewBox="0 0 180 95" class="w-44 h-24 mx-auto">
        <polygon points="45,70 115,70 140,25 70,25" fill="#fde68a" stroke="#b45309" stroke-width="2"/>
        <text x="68" y="64" font-size="11" font-weight="bold">60°</text>
      </svg>`,
    p6_q15: () => `
      <svg viewBox="0 0 230 120" class="w-56 h-28 mx-auto bg-emerald-50 rounded border border-emerald-200">
        <circle cx="115" cy="36" r="15" fill="#fff" stroke="#334155"/><text x="115" y="40" text-anchor="middle" font-size="10" font-weight="bold">營地</text>
        <circle cx="185" cy="36" r="15" fill="#fff" stroke="#334155"/><text x="185" y="40" text-anchor="middle" font-size="10" font-weight="bold">樹屋</text>
        <circle cx="65" cy="86" r="15" fill="#fff" stroke="#334155"/><text x="65" y="90" text-anchor="middle" font-size="10" font-weight="bold">營火</text>
      </svg>`,
    p6_q16: () => `
      <svg viewBox="0 0 270 125" class="w-64 h-32 mx-auto bg-white rounded border border-slate-200">
        ${[[0,1],[1,1],[2,1],[3,1],[1,0],[2,2]].map(([c,r]) => `<rect x="${10+c*12}" y="${22+r*12}" width="12" height="12" fill="#bfdbfe" stroke="#1e40af"/>`).join('')}
        <text x="34" y="82" text-anchor="middle" font-size="10" font-weight="bold">I</text>
        ${[[0,1],[1,1],[2,1],[3,1],[1,0],[2,0]].map(([c,r]) => `<rect x="${75+c*12}" y="${22+r*12}" width="12" height="12" fill="#fed7aa" stroke="#9a3412"/>`).join('')}
        <text x="99" y="82" text-anchor="middle" font-size="10" font-weight="bold">II</text>
        ${[[0,0],[1,0],[1,1],[2,1],[2,2],[3,2]].map(([c,r]) => `<rect x="${140+c*12}" y="${22+r*12}" width="12" height="12" fill="#bbf7d0" stroke="#166534"/>`).join('')}
        <text x="164" y="82" text-anchor="middle" font-size="10" font-weight="bold">III</text>
        ${[[0,0],[1,0],[0,1],[1,1],[2,1],[2,2]].map(([c,r]) => `<rect x="${205+c*12}" y="${22+r*12}" width="12" height="12" fill="#fecaca" stroke="#991b1b"/>`).join('')}
        <text x="223" y="82" text-anchor="middle" font-size="10" font-weight="bold">IV</text>
      </svg>`,
    p6_q19: () => `
      <svg viewBox="0 0 180 135" class="w-44 h-32 mx-auto">
        <circle cx="90" cy="68" r="50" fill="#f8fafc" stroke="#334155" stroke-width="2"/>
        <line x1="40" y1="68" x2="140" y2="68" stroke="#1d4ed8" stroke-width="1.6"/>
        <line x1="65" y1="25" x2="115" y2="111" stroke="#1d4ed8" stroke-width="1.6"/>
        <line x1="49" y1="39" x2="132" y2="39" stroke="#dc2626" stroke-width="1.8"/>
        <circle cx="90" cy="68" r="2.8" fill="#0f172a"/>
        <text x="30" y="72" font-size="10" font-weight="bold">B</text><text x="144" y="72" font-size="10" font-weight="bold">E</text>
        <text x="58" y="22" font-size="10" font-weight="bold">C</text><text x="118" y="122" font-size="10" font-weight="bold">F</text>
        <text x="41" y="36" font-size="10" font-weight="bold" fill="#dc2626">A</text><text x="135" y="36" font-size="10" font-weight="bold" fill="#dc2626">D</text>
        <text x="95" y="62" font-size="10" font-weight="bold">H</text>
      </svg>`,
    p6_q21: () => `
      <svg viewBox="0 0 220 120" class="w-56 h-28 mx-auto">
        <polygon points="35,20 135,20 175,90 35,90" fill="#cbd5e1" stroke="#334155" stroke-width="2"/>
        <polygon points="135,20 175,20 175,90" fill="#ffffff" stroke="#334155" stroke-dasharray="4 3"/>
        <text x="28" y="58" text-anchor="end" font-size="11" font-weight="bold">8</text>
        <text x="85" y="15" text-anchor="middle" font-size="11" font-weight="bold">10</text>
        <text x="155" y="15" text-anchor="middle" font-size="11" font-weight="bold">4</text>
      </svg>`,
    p6_q22: () => `
      <svg viewBox="0 0 180 110" class="w-44 h-24 mx-auto">
        ${[0,1,2,3].map(i => `<rect x="${45 + i*18}" y="58" width="18" height="18" fill="#bfdbfe" stroke="#1e40af"/>`).join('')}
        ${[0,1,2].map(i => `<rect x="${54 + i*18}" y="40" width="18" height="18" fill="#93c5fd" stroke="#1e40af"/>`).join('')}
        ${[0,1].map(i => `<rect x="${63 + i*18}" y="22" width="18" height="18" fill="#60a5fa" stroke="#1e40af"/>`).join('')}
        <text x="90" y="96" text-anchor="middle" font-size="11" font-weight="bold">共 20 粒（每粒邊長 2 cm）</text>
      </svg>`,
    p6_q23: () => `
      <svg viewBox="0 0 230 115" class="w-56 h-28 mx-auto">
        <path d="M25,95 A90,90 0 0,1 205,95 Z" fill="#94a3b8" stroke="#334155" stroke-width="2"/>
        <path d="M25,95 A45,45 0 0,1 115,95 Z" fill="#ffffff" stroke="#334155" stroke-width="1.6"/>
        <path d="M115,95 A45,45 0 0,1 205,95 Z" fill="#ffffff" stroke="#334155" stroke-width="1.6"/>
        <text x="70" y="109" text-anchor="middle" font-size="10" font-weight="bold">28 cm</text>
        <text x="160" y="109" text-anchor="middle" font-size="10" font-weight="bold">28 cm</text>
      </svg>`,
    p6_q25: () => `
      <svg viewBox="0 0 245 100" class="w-60 h-24 mx-auto">
        <rect x="8" y="14" width="108" height="72" rx="8" fill="#f8fafc" stroke="#334155"/>
        <circle cx="34" cy="38" r="11" fill="#3b82f6"/><circle cx="56" cy="42" r="6" fill="#f59e0b"/>
        <text x="62" y="72" text-anchor="middle" font-size="11" font-weight="bold">= 150 g</text>
        <rect x="128" y="14" width="110" height="72" rx="8" fill="#f8fafc" stroke="#334155"/>
        <circle cx="145" cy="38" r="11" fill="#3b82f6"/><circle cx="168" cy="38" r="11" fill="#3b82f6"/>
        <circle cx="187" cy="42" r="5" fill="#f59e0b"/><circle cx="199" cy="42" r="5" fill="#f59e0b"/><circle cx="211" cy="42" r="5" fill="#f59e0b"/><circle cx="223" cy="42" r="5" fill="#f59e0b"/>
        <text x="183" y="72" text-anchor="middle" font-size="11" font-weight="bold">= 350 g</text>
      </svg>`,
    p6_q26: () => {
      const vals = [['第1天',9],['第2天',3],['第3天',8],['第4天',4]];
      return `<svg viewBox="0 0 220 120" class="w-52 h-28 mx-auto bg-white rounded border border-slate-200"><line x1="25" y1="12" x2="25" y2="95" stroke="#334155"/><line x1="25" y1="95" x2="205" y2="95" stroke="#334155"/>${vals.map(([l,v],i) => `<rect x="${42+i*40}" y="${95-v*8}" width="22" height="${v*8}" fill="#60a5fa"/><text x="${53+i*40}" y="${90-v*8}" text-anchor="middle" font-size="10" font-weight="bold">${v}</text><text x="${53+i*40}" y="109" text-anchor="middle" font-size="9">${l}</text>`).join('')}</svg>`;
    },
    p6_q27: () => {
      const pts = [14,9,11,10,10,12].map((v,i) => `${38+i*35},${110 - (v-6)*10}`).join(' ');
      return `<svg viewBox="0 0 245 128" class="w-60 h-32 mx-auto bg-white rounded border border-slate-200"><line x1="26" y1="12" x2="26" y2="105" stroke="#334155"/><line x1="26" y1="105" x2="230" y2="105" stroke="#334155"/><polyline points="${pts}" fill="none" stroke="#2563eb" stroke-width="2.2"/>${[14,9,11,10,10,12].map((v,i) => `<circle cx="${38+i*35}" cy="${110-(v-6)*10}" r="3.5" fill="#1d4ed8"/><text x="${38+i*35}" y="${102-(v-6)*10}" text-anchor="middle" font-size="9" font-weight="bold">${v}</text><text x="${38+i*35}" y="119" text-anchor="middle" font-size="9">W${i+1}</text>`).join('')}</svg>`;
    }
  };

  function renderOptionExtra(svgOpt) {
    // Paper 2 Q18 cylinder cross sections
    const p2_18 = {
      p2_q18A: '<polygon points="45,28 95,28 105,65 35,65" fill="#94a3b8" stroke="#334155" stroke-width="2"/>',
      p2_q18B: '<circle cx="70" cy="48" r="30" fill="#94a3b8" stroke="#334155" stroke-width="2"/>',
      p2_q18C: '<polygon points="45,75 95,75 45,22" fill="#94a3b8" stroke="#334155" stroke-width="2"/>',
      p2_q18D: '<polygon points="50,25 90,25 105,72 35,72" fill="#94a3b8" stroke="#334155" stroke-width="2"/>'
    };
    if (p2_18[svgOpt]) return `<svg viewBox="0 0 140 96" class="w-full" style="height:85px;display:block;">${p2_18[svgOpt]}</svg>`;

    // Paper 5 Q14 symmetry options (C is Yin-Yang / non-symmetric)
    const p5_14 = {
      p5_q14A: '<circle cx="70" cy="48" r="32" fill="#fff" stroke="#334155" stroke-width="2"/><ellipse cx="70" cy="48" rx="14" ry="32" fill="#cbd5e1" stroke="#334155"/><ellipse cx="70" cy="48" rx="32" ry="14" fill="none" stroke="#334155"/>',
      p5_q14B: '<polygon points="70,12 80,38 106,48 80,58 70,84 60,58 34,48 60,38" fill="#cbd5e1" stroke="#334155" stroke-width="1.8"/>',
      p5_q14C: '<circle cx="70" cy="48" r="32" fill="#fff" stroke="#334155" stroke-width="2"/><path d="M70,16 A16,16 0 0,1 70,48 A16,16 0 0,0 70,80 A32,32 0 0,1 70,16 Z" fill="#64748b"/>',
      p5_q14D: '<circle cx="70" cy="48" r="32" fill="#fff" stroke="#334155" stroke-width="2"/><circle cx="70" cy="48" r="16" fill="#cbd5e1" stroke="#334155"/><line x1="38" y1="48" x2="102" y2="48" stroke="#334155"/><line x1="70" y1="16" x2="70" y2="80" stroke="#334155"/>'
    };
    if (p5_14[svgOpt]) return `<svg viewBox="0 0 140 96" class="w-full" style="height:85px;display:block;">${p5_14[svgOpt]}</svg>`;

    // Paper 6 Q18 symmetry count (A=5, B=4, C=0, D=4)
    if (svgOpt.startsWith('p6_q18')) {
      const k = svgOpt.slice(-1);
      if (k === 'A') {
        const pts = [0,1,2,3,4].map(i => { const a = (-90 + i*72)*Math.PI/180; return `${70+32*Math.cos(a)},${48+32*Math.sin(a)}`; }).join(' ');
        return `<svg viewBox="0 0 140 96" class="w-full" style="height:85px;display:block;"><polygon points="${pts}" fill="#bfdbfe" stroke="#1e40af" stroke-width="2"/></svg>`;
      }
      if (k === 'B') return `<svg viewBox="0 0 140 96" class="w-full" style="height:85px;display:block;"><rect x="42" y="20" width="56" height="56" fill="#bfdbfe" stroke="#1e40af" stroke-width="2"/><line x1="42" y1="48" x2="98" y2="48" stroke="#1e40af"/><line x1="70" y1="20" x2="70" y2="76" stroke="#1e40af"/></svg>`;
      if (k === 'C') return `<svg viewBox="0 0 140 96" class="w-full" style="height:85px;display:block;"><path d="M70,48 L70,18 A15,15 0 0,1 85,33 Z M70,48 L100,48 A15,15 0 0,1 85,63 Z M70,48 L70,78 A15,15 0 0,1 55,63 Z M70,48 L40,48 A15,15 0 0,1 55,33 Z" fill="#94a3b8" stroke="#334155" stroke-width="1.5"/></svg>`;
      return `<svg viewBox="0 0 140 96" class="w-full" style="height:85px;display:block;"><polygon points="70,14 82,36 104,48 82,60 70,82 58,60 36,48 58,36" fill="#fde68a" stroke="#b45309" stroke-width="1.8"/></svg>`;
    }

    // Paper 6 Q20 cross-section options (A=cone vertical -> triangle)
    const p6_20 = {
      p6_q20A: '<polygon points="70,14 38,80 102,80" fill="#e2e8f0" stroke="#334155" stroke-width="2"/><line x1="70" y1="14" x2="70" y2="80" stroke="#ef4444" stroke-width="2" stroke-dasharray="4 2"/>',
      p6_q20B: '<rect x="44" y="18" width="52" height="62" fill="#e2e8f0" stroke="#334155" stroke-width="2"/><line x1="70" y1="18" x2="70" y2="80" stroke="#ef4444" stroke-width="2" stroke-dasharray="4 2"/>',
      p6_q20C: '<polygon points="70,14 38,80 102,80" fill="#e2e8f0" stroke="#334155" stroke-width="2"/><line x1="46" y1="54" x2="94" y2="54" stroke="#ef4444" stroke-width="2" stroke-dasharray="4 2"/>',
      p6_q20D: '<circle cx="70" cy="48" r="32" fill="#e2e8f0" stroke="#334155" stroke-width="2"/><line x1="40" y1="48" x2="100" y2="48" stroke="#ef4444" stroke-width="2" stroke-dasharray="4 2"/>'
    };
    if (p6_20[svgOpt]) return `<svg viewBox="0 0 140 96" class="w-full" style="height:85px;display:block;">${p6_20[svgOpt]}</svg>`;

    // Paper 6 Q26 Pie charts (B is exact: Day1=9, Day2=3, Day3=8, Day4=4 out of 24)
    if (svgOpt.startsWith('p6_q26')) {
      const sets = {
        p6_q26A: [{val:6,color:'#60a5fa',label:'1'},{val:6,color:'#fbbf24',label:'2'},{val:6,color:'#34d399',label:'3'},{val:6,color:'#f472b6',label:'4'}],
        p6_q26B: [{val:9,color:'#60a5fa',label:'1'},{val:3,color:'#fbbf24',label:'2'},{val:8,color:'#34d399',label:'3'},{val:4,color:'#f472b6',label:'4'}],
        p6_q26C: [{val:12,color:'#60a5fa',label:'1'},{val:4,color:'#fbbf24',label:'2'},{val:4,color:'#34d399',label:'3'},{val:4,color:'#f472b6',label:'4'}],
        p6_q26D: [{val:8,color:'#60a5fa',label:'1'},{val:8,color:'#fbbf24',label:'2'},{val:5,color:'#34d399',label:'3'},{val:3,color:'#f472b6',label:'4'}]
      };
      return `<svg viewBox="0 0 140 96" class="w-full" style="height:85px;display:block;">${pieSlicesSvg(70, 48, 38, sets[svgOpt], true)}</svg>`;
    }
    return '';
  }

  const RENDERERS = Object.assign({
    q5: renderQ5,
    q9: renderQ9,
    q10: renderQ10,
    q15: renderQ15,
    q16: renderQ16,
    q17: renderQ17,
    q20: renderQ20,
    q21: renderQ21,
    q22: renderQ22,
    q23: renderQ23,
    q24: renderQ24,
    q25: renderQ25,
    q27: renderQ27,
    q28: renderQ28,
    q30: renderQ30
  }, P2, P3, P4, P5, P6);

  root.renderQuestionDiagram = function (svgId) {
    if (!svgId || !RENDERERS[svgId]) return '';
    return `<div class="my-3 flex justify-center">${RENDERERS[svgId]()}</div>`;
  };

  root.renderOptionDiagram = function (svgOpt) {
    if (!svgOpt) return '';
    if (svgOpt.startsWith('q5')) {
      const k = svgOpt.slice(2);
      const figs = q5Figures();
      return figs[k] ? `<svg viewBox="0 0 140 135" class="w-full" style="height:105px;display:block;">${figs[k]}</svg>` : '';
    }
    if (svgOpt.startsWith('q17')) {
      const k = svgOpt.slice(3);
      return renderQ17Grid(k);
    }
    return renderOptionExtra(svgOpt);
  };
}(typeof window !== 'undefined' ? window : globalThis));
