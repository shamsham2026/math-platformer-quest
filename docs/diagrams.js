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

  function renderQ5() {
    // 4 shapes side by side WITHOUT A/B/C/D labels (no MC!)
    // Fig 1: Octagon (vertex at top, offset -90) 8 triangles alternating (4/8 = 1/2)
    const v1 = octagonVertices(70, 70, 52, -90);
    let f1 = '';
    for (let i = 0; i < 8; i++) {
      const p1 = v1[i];
      const p2 = v1[(i + 1) % 8];
      const shaded = i % 2 === 0;
      f1 += `<polygon points="70,70 ${polyStr([p1, p2])}" fill="${shaded ? '#94a3b8' : '#ffffff'}" stroke="#334155" stroke-width="1.5"/>`;
    }

    // Fig 2: Octagon (flat top/bottom, offset -67.5) 8 triangles, left 2 & right 2 shaded (4/8 = 1/2)
    const v2 = octagonVertices(70, 70, 52, -67.5);
    // Let's trace vertices from -67.5 deg clockwise:
    // 0: top-right, 1: upper-right, 2: lower-right, 3: bottom-right, 4: bottom-left, 5: lower-left, 6: upper-left, 7: top-left
    // Triangles: (7,0) top-right? No, top flat edge is 7-0, right flat is 1-2, bottom flat is 3-4, left flat is 5-6!
    // Wait: in PDF B, horizontal line splits middle (from left vertex? No, octagon has vertex at 0 deg (3 o'clock) if offset = 0!
    // Let's check PDF Q5 B: vertices are at 0, 45, 90? No, flat top & bottom, pointed left & right -> vertices at 0, 45, 90? No, 8 vertices at 0, 45, 90, 135, 180, 225, 270, 315? That has vertices at top (270) AND left (180).
    // If flat top/bottom AND pointed left/right: that's impossible for a regular octagon unless stretched, OR vertices at -67.5, -22.5, ... wait: -67.5 to -22.5 is top-right. Actually in PDF B: flat top (horizontal), flat bottom (horizontal), pointed left & right! That's a regular octagon? No, wait: if flat top is between 247.5 and 292.5, left is between 157.5 and 202.5 (flat left). In PDF B it's slightly squished vertically or rotated! Even cleaner: use regular octagon with vertices at 0, 45, 90, 135, 180, 225, 270, 315? No, in PDF B, top edge is horizontal, bottom is horizontal, left has 1 vertex, right has 1 vertex (so 6 outer vertices -> hexagon? Wait: look at PDF page 5 Q5 B: left side has 1 vertex, top has 2, right has 1, bottom has 2 = 6? No: top-left, top-right, right, bottom-right, bottom-left, left = 6 vertices? Wait: count the segments from center in B! 8 segments! Top-center vertical line! Wait: in B, top edge has 2 segments meeting at top-mid? Yes, slight angle -> regular octagon with offset -90? No, vertex at top, vertex at bottom, vertex at left, vertex at right = 8 vertices at 0, 45, 90, ...!).
    // Wait: in regular octagon with vertices at -90, -45, 0, 45, 90, 135, 180, 225:
    // Segments from center to all 8 vertices give 8 congruent triangles!
    // Shade the 2 leftmost (135-180, 180-225) and 2 rightmost (-45-0, 0-45) = 4/8 = 1/2!
    const v2r = octagonVertices(70, 70, 52, -90);
    let f2 = '';
    const shaded2 = new Set([1, 2, 5, 6]); // right 2 & left 2
    for (let i = 0; i < 8; i++) {
      const p1 = v2r[i];
      const p2 = v2r[(i + 1) % 8];
      f2 += `<polygon points="70,70 ${polyStr([p1, p2])}" fill="${shaded2.has(i) ? '#94a3b8' : '#ffffff'}" stroke="#334155" stroke-width="1.5"/>`;
    }

    // Fig 3: 16 equilateral-like triangles (rows 1, 3, 5, 7 = 16), 8 shaded (= 1/2)
    let f3 = '';
    const W = 112, H = 98;
    const ox = 70, oy = 18;
    const dx = W / 8, dy = H / 4;
    for (let r = 0; r < 4; r++) {
      const yTop = oy + r * dy;
      const yBot = oy + (r + 1) * dy;
      // Upward triangles: r + 1 of them
      for (let c = 0; c <= r; c++) {
        const cx = ox - r * dx + c * 2 * dx;
        const pts = [[cx, yTop], [cx - dx, yBot], [cx + dx, yBot]];
        const shade = (r === 1) || (r === 3); // row 2: 2 up, row 4: 4 up -> total 6 + wait: let's match 8/16: row 1(0), row 2(2 up), row 3(2 down), row 4(4 up) = 8!
        f3 += `<polygon points="${polyStr(pts)}" fill="${shade ? '#94a3b8' : '#ffffff'}" stroke="#334155" stroke-width="1.4"/>`;
      }
      // Downward triangles: r of them
      for (let c = 0; c < r; c++) {
        const cx = ox - (r - 1) * dx + c * 2 * dx;
        const pts = [[cx - dx, yTop], [cx + dx, yTop], [cx, yBot]];
        const shade = (r === 2); // row 3: 2 down -> total = 2 + 2 + 4 = 8!
        f3 += `<polygon points="${polyStr(pts)}" fill="${shade ? '#94a3b8' : '#ffffff'}" stroke="#334155" stroke-width="1.4"/>`;
      }
    }

    // Fig 4: 3x3 square grid with 4 corner squares shaded (4/9)
    let f4 = '';
    const sz = 32;
    const gx = 70 - 1.5 * sz, gy = 70 - 1.5 * sz;
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        const isCorner = (r === 0 || r === 2) && (c === 0 || c === 2);
        f4 += `<rect x="${gx + c * sz}" y="${gy + r * sz}" width="${sz}" height="${sz}" fill="${isCorner ? '#94a3b8' : '#ffffff'}" stroke="#334155" stroke-width="1.5"/>`;
      }
    }

    const figs = [
      { label: '圖 1', svg: f1 },
      { label: '圖 2', svg: f2 },
      { label: '圖 3', svg: f3 },
      { label: '圖 4', svg: f4 }
    ];

    return `
      <div class="diag-grid-4">
        ${figs.map(f => `
          <div class="diag-card">
            <svg viewBox="0 0 140 135" class="w-full h-28">${f.svg}</svg>
            <div class="text-xs font-bold text-slate-600 mt-1">${f.label}</div>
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

  function renderQ17() {
    // 4x4 grid: House at (col 0.5, row 1.5), Park at (col 1.5, row 2.5), Compass cross at (col 2.5, row 0.5) with ?
    const x0 = 30, y0 = 15, cs = 38;
    let grid = '';
    for (let i = 0; i <= 4; i++) {
      grid += `<line x1="${x0 + i * cs}" y1="${y0}" x2="${x0 + i * cs}" y2="${y0 + 4 * cs}" stroke="#475569" stroke-width="1.4"/>`;
      grid += `<line x1="${x0}" y1="${y0 + i * cs}" x2="${x0 + 4 * cs}" y2="${y0 + i * cs}" stroke="#475569" stroke-width="1.4"/>`;
    }
    const hx = x0 + 0.5 * cs, hy = y0 + 1.5 * cs;
    const px = x0 + 1.5 * cs, py = y0 + 2.5 * cs;
    const cx = x0 + 3.0 * cs, cy = y0 + 0.7 * cs;

    const star = (x, y) => `
      <line x1="${x - 5}" y1="${y - 5}" x2="${x + 5}" y2="${y + 5}" stroke="#0f172a" stroke-width="1.5"/>
      <line x1="${x + 5}" y1="${y - 5}" x2="${x - 5}" y2="${y + 5}" stroke="#0f172a" stroke-width="1.5"/>
      <line x1="${x}" y1="${y - 7}" x2="${x}" y2="${y + 7}" stroke="#0f172a" stroke-width="1.5"/>
      <line x1="${x - 7}" y1="${y}" x2="${x + 7}" y2="${y}" stroke="#0f172a" stroke-width="1.5"/>
    `;

    return `
      <svg viewBox="0 0 215 182" class="w-56 h-44 mx-auto">
        <rect x="${x0}" y="${y0}" width="${4 * cs}" height="${4 * cs}" fill="#ffffff" stroke="#334155" stroke-width="2"/>
        ${grid}
        ${star(hx, hy)}
        <text x="${hx}" y="${hy + 19}" text-anchor="middle" font-size="11" font-weight="bold" fill="#0f172a">House 小屋</text>
        ${star(px, py)}
        <text x="${px}" y="${py + 19}" text-anchor="middle" font-size="11" font-weight="bold" fill="#0f172a">Park 公園</text>
        <!-- Compass cross waiting for N direction -->
        <line x1="${cx}" y1="${cy - 18}" x2="${cx}" y2="${cy + 18}" stroke="#e11d48" stroke-width="2"/>
        <line x1="${cx - 18}" y1="${cy}" x2="${cx + 18}" y2="${cy}" stroke="#e11d48" stroke-width="2"/>
        <text x="${cx}" y="${cy - 21}" text-anchor="middle" font-size="11" font-weight="bold" fill="#e11d48">?</text>
        <text x="${cx}" y="${cy + 30}" text-anchor="middle" font-size="11" font-weight="bold" fill="#e11d48">?</text>
        <text x="${cx - 24}" y="${cy + 4}" text-anchor="middle" font-size="11" font-weight="bold" fill="#e11d48">?</text>
        <text x="${cx + 24}" y="${cy + 4}" text-anchor="middle" font-size="11" font-weight="bold" fill="#e11d48">?</text>
      </svg>
    `;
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
        <!-- Col 1: fully shaded -->
        <rect x="${x0}" y="${y0}" width="${w}" height="${h}" fill="#cbd5e1" stroke="#334155" stroke-width="1.8"/>
        <!-- Col 2+3 outer box -->
        <rect x="${x0 + w}" y="${y0}" width="${w * 2}" height="${h}" fill="#ffffff" stroke="#334155" stroke-width="1.8"/>
        <!-- Shaded triangle in top-left of Col 3: (x0+2w, y0), (x0+3w, y0), (x0+2w, y0+h/2) -->
        <polygon points="${x0 + 2 * w},${y0} ${x0 + 3 * w},${y0} ${x0 + 2 * w},${y0 + h / 2}" fill="#cbd5e1"/>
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

  const RENDERERS = {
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
  };

  root.renderQuestionDiagram = function (svgId) {
    if (!svgId || !RENDERERS[svgId]) return '';
    return `<div class="my-3 flex justify-center">${RENDERERS[svgId]()}</div>`;
  };
}(typeof window !== 'undefined' ? window : globalThis));
