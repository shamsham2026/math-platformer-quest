(function (root) {
  'use strict';

  function seededRng(seed) {
    let s = (seed * 9301 + 49297) % 233280;
    return () => {
      s = (s * 9301 + 49297) % 233280;
      return s / 233280;
    };
  }

  function drawMissionBanner(ctx, qId, solved, unsolvedMsg, solvedMsg) {
    ctx.save();
    ctx.fillStyle = 'rgba(15,23,42,0.78)';
    ctx.beginPath();
    ctx.roundRect(14, 14, 370, 30, 8);
    ctx.fill();
    ctx.font = 'bold 12px system-ui';
    ctx.textAlign = 'left';
    ctx.fillStyle = solved ? '#4ade80' : '#fde047';
    ctx.fillText(solved ? solvedMsg : unsolvedMsg, 24, 33);
    ctx.restore();
  }

  function drawSkyBg(ctx, W, H, wTheme, tick, qId) {
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, wTheme.bgTop);
    grad.addColorStop(1, wTheme.bgBot);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = wTheme.dark ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.06)';
    ctx.font = 'bold 84px system-ui';
    ctx.textAlign = 'center';
    ctx.fillText(`STAGE ${qId}`, W / 2, H / 2 + 24);
  }

  function drawAvatarBadge(ctx, x, y, r, avatar, borderColor) {
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = borderColor || '#4f46e5';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.font = `${Math.round(r * 1.15)}px system-ui`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(avatar || '🦊', x, y + 1);
    ctx.textBaseline = 'alphabetic';
  }

  // ============================================================================
  // PAPER 2: 🚀 Space Math Blaster (Space Shooter)
  // ============================================================================
  const spaceEngine = {
    usesFourWay: true,
    actionLabel: '🔫 發射',
    init(qId, world) {
      const rng = seededRng(qId * 31 + 7);
      const stars = Array.from({ length: 55 }, () => ({
        x: rng() * 960,
        y: rng() * 480,
        r: 1 + rng() * 2,
        spd: 0.6 + rng() * 1.8
      }));
      const count = 4 + (qId % 3);
      const meteors = Array.from({ length: count }, (_, i) => ({
        x: 340 + i * 110 + rng() * 40,
        y: 65 + rng() * 350,
        vx: -(1.2 + rng() * 1.4),
        vy: (rng() - 0.5) * 1.2,
        r: 22 + (i % 2) * 6,
        hp: 2,
        alive: true
      }));
      const coins = Array.from({ length: 5 }, (_, i) => ({
        x: 260 + i * 120,
        y: 80 + rng() * 320,
        r: 12,
        collected: false
      }));
      return {
        qId, world, stars, meteors, coins,
        bullets: [],
        ship: { x: 90, y: 240, r: 22, invuln: 0, fireCd: 0 },
        core: { x: 865, y: 240, r: 30 },
        tick: 0,
        chestCd: 0
      };
    },
    update(st, { keys, W, H, solved, cb }) {
      st.tick++;
      if (st.chestCd > 0) st.chestCd--;
      const s = st.ship;
      if (s.invuln > 0) s.invuln--;
      if (s.fireCd > 0) s.fireCd--;

      const spd = 4.8;
      if (keys.left) s.x -= spd;
      if (keys.right) s.x += spd;
      if (keys.up) s.y -= spd;
      if (keys.down) s.y += spd;
      s.x = Math.max(30, Math.min(W - 30, s.x));
      s.y = Math.max(34, Math.min(H - 34, s.y));

      // Fire lasers (Space/Jump or auto when holding action)
      if ((keys.jump || keys.action) && s.fireCd === 0) {
        st.bullets.push({ x: s.x + 24, y: s.y, vx: 11 });
        s.fireCd = 11;
        cb.playSound('jump');
      }

      // Stars scroll
      for (const star of st.stars) {
        star.x -= star.spd;
        if (star.x < 0) { star.x = W; star.y = (star.y + 73) % H; }
      }

      // Bullets vs Meteors
      for (let i = st.bullets.length - 1; i >= 0; i--) {
        const b = st.bullets[i];
        b.x += b.vx;
        if (b.x > W + 20) { st.bullets.splice(i, 1); continue; }
        for (const m of st.meteors) {
          if (!m.alive) continue;
          if (Math.hypot(b.x - m.x, b.y - m.y) < m.r + 6) {
            st.bullets.splice(i, 1);
            m.hp--;
            cb.spawnBurst(b.x, b.y, '#38bdf8', 6);
            if (m.hp <= 0) {
              m.alive = false;
              cb.playSound('stomp');
              cb.spawnBurst(m.x, m.y, '#f97316', 14);
              cb.addCoin(1);
              cb.addFloatText(m.x, m.y, '💥 擊碎 +1', '#facc15');
            }
            break;
          }
        }
      }

      // Meteors move & ship collision
      for (const m of st.meteors) {
        if (!m.alive) continue;
        m.x += m.vx;
        m.y += m.vy;
        if (m.x < -30) m.x = W - 120;
        if (m.y < 40 || m.y > H - 40) m.vy *= -1;
        if (s.invuln === 0 && Math.hypot(s.x - m.x, s.y - m.y) < s.r + m.r - 6) {
          s.invuln = 45;
          s.x = Math.max(40, s.x - 45);
          cb.playSound('wrong');
          cb.addFloatText(s.x, s.y - 25, '護盾震盪！', '#fb7185');
        }
      }

      // Coins
      for (const c of st.coins) {
        if (!c.collected && Math.hypot(s.x - c.x, s.y - c.y) < s.r + c.r) {
          c.collected = true;
          cb.playSound('coin');
          cb.spawnBurst(c.x, c.y, '#facc15', 8);
          cb.addCoin(1);
          cb.addFloatText(c.x, c.y - 10, '+1 ⭐', '#fde047');
        }
      }

      // Core (chest / portal)
      st.core.y = 240 + Math.sin(st.tick * 0.04) * 55;
      if (Math.hypot(s.x - st.core.x, s.y - st.core.y) < s.r + st.core.r) {
        if (solved) {
          cb.advanceNext();
        } else if (st.chestCd === 0) {
          st.chestCd = 65;
          cb.openQuestion();
        }
      }
    },
    draw(ctx, W, H, st, avatar, solved) {
      drawSkyBg(ctx, W, H, st.world, st.tick, st.qId);
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      for (const star of st.stars) {
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
        ctx.fill();
      }
      // Coins
      for (const c of st.coins) {
        if (c.collected) continue;
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(c.x, c.y + Math.sin(st.tick * 0.1 + c.x) * 4, c.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#92400e';
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('★', c.x, c.y + Math.sin(st.tick * 0.1 + c.x) * 4 + 4);
      }
      // Meteors
      for (const m of st.meteors) {
        if (!m.alive) continue;
        ctx.fillStyle = '#64748b';
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.fillStyle = '#475569';
        ctx.beginPath();
        ctx.arc(m.x - 6, m.y - 4, m.r * 0.25, 0, Math.PI * 2);
        ctx.arc(m.x + 7, m.y + 5, m.r * 0.18, 0, Math.PI * 2);
        ctx.fill();
      }
      // Lasers
      ctx.fillStyle = '#38bdf8';
      for (const b of st.bullets) {
        ctx.fillRect(b.x - 8, b.y - 3, 18, 6);
      }
      // Energy Core / Warp Gate
      const cx = st.core.x, cy = st.core.y;
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, st.core.r + 6 + Math.sin(st.tick * 0.15) * 4, 0, Math.PI * 2);
      ctx.fillStyle = solved ? 'rgba(34,197,94,0.28)' : 'rgba(250,204,21,0.28)';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx, cy, st.core.r, 0, Math.PI * 2);
      ctx.fillStyle = solved ? '#16a34a' : '#eab308';
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 14px system-ui';
      ctx.textAlign = 'center';
      ctx.fillText(solved ? '傳送門' : `Q${st.qId} 核`, cx, cy + 5);
      ctx.restore();

      // Ship
      const s = st.ship;
      if (!(s.invuln > 0 && Math.floor(s.invuln / 4) % 2 === 1)) {
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.moveTo(s.x + 26, s.y);
        ctx.lineTo(s.x - 20, s.y - 18);
        ctx.lineTo(s.x - 12, s.y);
        ctx.lineTo(s.x - 20, s.y + 18);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2;
        ctx.stroke();
        drawAvatarBadge(ctx, s.x - 2, s.y, 14, avatar, '#0284c7');
      }
      drawMissionBanner(
        ctx, st.qId, solved,
        `🎯 第 ${st.qId} 關：飛入右側 Q${st.qId} 能量核答對題目先可傳送！`,
        `✅ 第 ${st.qId} 題已過關！飛入綠色傳送門去下一題！`
      );
    }
  };

  // ============================================================================
  // PAPER 3: 🏎️ Turbo Math Racer (Lane Dodger)
  // ============================================================================
  const racerEngine = {
    usesFourWay: false,
    actionLabel: '🔥 加速',
    init(qId, world) {
      const rng = seededRng(qId * 43 + 11);
      const trackLen = 1900;
      const obstacles = [];
      const coins = [];
      for (let d = 320; d < trackLen - 220; d += 195) {
        const lane = Math.floor(rng() * 4);
        obstacles.push({ dist: d, lane, hit: false });
        const coinLane = (lane + 1 + Math.floor(rng() * 2)) % 4;
        coins.push({ dist: d + 65, lane: coinLane, collected: false });
      }
      return {
        qId, world, trackLen, obstacles, coins,
        progress: 0,
        carLane: 1,
        carX: 300 + 1 * 120,
        switchCd: 0,
        invuln: 0,
        tick: 0,
        chestCd: 0
      };
    },
    update(st, { keys, solved, cb }) {
      st.tick++;
      if (st.chestCd > 0) st.chestCd--;
      if (st.switchCd > 0) st.switchCd--;
      if (st.invuln > 0) st.invuln--;

      if (st.switchCd === 0) {
        if (keys.left && st.carLane > 0) { st.carLane--; st.switchCd = 11; cb.playSound('jump'); }
        else if (keys.right && st.carLane < 3) { st.carLane++; st.switchCd = 11; cb.playSound('jump'); }
      }
      const targetX = 300 + st.carLane * 120;
      st.carX += (targetX - st.carX) * 0.28;

      const baseSpd = (keys.jump || keys.up || keys.action) ? 11.5 : 7.0;
      const spd = st.invuln > 20 ? 3.0 : baseSpd;
      if (st.progress < st.trackLen) {
        st.progress = Math.min(st.trackLen, st.progress + spd);
      }

      // Coins
      for (const c of st.coins) {
        if (!c.collected && Math.abs(c.dist - st.progress) < 38 && Math.abs((300 + c.lane * 120) - st.carX) < 42) {
          c.collected = true;
          cb.playSound('coin');
          cb.addCoin(1);
          cb.spawnBurst(st.carX, 375, '#facc15', 8);
          cb.addFloatText(st.carX, 340, '+1 🪙', '#fde047');
        }
      }
      // Obstacles
      for (const o of st.obstacles) {
        if (!o.hit && st.invuln === 0 && Math.abs(o.dist - st.progress) < 32 && Math.abs((300 + o.lane * 120) - st.carX) < 40) {
          o.hit = true;
          st.invuln = 35;
          cb.playSound('wrong');
          cb.spawnBurst(st.carX, 375, '#ef4444', 10);
          cb.addFloatText(st.carX, 340, '撞到路障！減速', '#fca5a5');
        }
      }
      // Reach Finish Gate
      if (st.progress >= st.trackLen) {
        if (solved) {
          cb.advanceNext();
        } else if (st.chestCd === 0) {
          st.chestCd = 70;
          cb.openQuestion();
        }
      }
    },
    draw(ctx, W, H, st, avatar, solved) {
      drawSkyBg(ctx, W, H, st.world, st.tick, st.qId);
      // Road
      const roadLeft = 240, roadW = 480;
      ctx.fillStyle = '#334155';
      ctx.fillRect(roadLeft, 0, roadW, H);
      ctx.fillStyle = '#e11d48';
      ctx.fillRect(roadLeft - 14, 0, 14, H);
      ctx.fillRect(roadLeft + roadW, 0, 14, H);

      // Dashed lane markings scrolling
      ctx.strokeStyle = 'rgba(255,255,255,0.65)';
      ctx.lineWidth = 4;
      ctx.setLineDash([28, 24]);
      ctx.lineDashOffset = -st.progress;
      for (let l = 1; l <= 3; l++) {
        ctx.beginPath();
        ctx.moveTo(roadLeft + l * 120, 0);
        ctx.lineTo(roadLeft + l * 120, H);
        ctx.stroke();
      }
      ctx.setLineDash([]);

      const carY = 385;
      // Draw Finish Gate when visible
      const gateY = carY - (st.trackLen - st.progress);
      if (gateY > -80 && gateY < H + 40) {
        ctx.fillStyle = solved ? '#22c55e' : '#facc15';
        ctx.fillRect(roadLeft, gateY - 18, roadW, 36);
        ctx.fillStyle = '#0f172a';
        ctx.font = 'bold 18px system-ui';
        ctx.textAlign = 'center';
        ctx.fillText(solved ? `🏁 第 ${st.qId} 關過關！衝刺下一關！` : `🏁 第 ${st.qId} 題檢查站！`, W / 2, gateY + 6);
      }

      // Coins
      for (const c of st.coins) {
        if (c.collected) continue;
        const y = carY - (c.dist - st.progress);
        if (y < -20 || y > H + 20) continue;
        const x = 300 + c.lane * 120;
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.arc(x, y, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#854d0e';
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('$', x, y + 4);
      }

      // Obstacles
      for (const o of st.obstacles) {
        const y = carY - (o.dist - st.progress);
        if (y < -30 || y > H + 30) continue;
        const x = 300 + o.lane * 120;
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.roundRect(x - 26, y - 14, 52, 28, 6);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 12px system-ui';
        ctx.textAlign = 'center';
        ctx.fillText('🚧', x, y + 4);
      }

      // Car
      ctx.save();
      ctx.fillStyle = st.world.theme || '#ef4444';
      ctx.beginPath();
      ctx.roundRect(st.carX - 24, carY - 34, 48, 68, 12);
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      drawAvatarBadge(ctx, st.carX, carY, 15, avatar, '#0f172a');
      ctx.restore();

      // Progress bar HUD on canvas top
      const pct = Math.round((st.progress / st.trackLen) * 100);
      drawMissionBanner(
        ctx, st.qId, solved,
        `🏎️ 賽道 ${pct}%｜🎯 衝過第 ${st.qId} 題檢查站並答對先可進下一關！`,
        `✅ 第 ${st.qId} 題過關！加速衝過終點線去第 ${st.qId + 1} 題！`
      );
    }
  };

  // ============================================================================
  // PAPER 4: 🏰 Dungeon Maze Explorer (4-Way Grid Maze)
  // ============================================================================
  const mazeEngine = {
    usesFourWay: true,
    actionLabel: '🗝️ 開箱',
    init(qId, world) {
      const rng = seededRng(qId * 59 + 3);
      // 15x9 walkable maze cells with guaranteed path
      const cols = 15, rows = 9;
      const grid = Array.from({ length: rows }, () => Array(cols).fill(1));
      // Carve snake-plus-branches guaranteed path from (1,1) to (13,7)
      let cx = 1, cy = 1;
      grid[cy][cx] = 0;
      const dirs = [[2,0],[-2,0],[0,2],[0,-2]];
      const stack = [[1, 1]];
      while (stack.length) {
        const [x, y] = stack[stack.length - 1];
        const choices = dirs.map(([dx, dy]) => [x + dx, y + dy, x + dx / 2, y + dy / 2])
          .filter(([nx, ny]) => nx > 0 && nx < cols - 1 && ny > 0 && ny < rows - 1 && grid[ny][nx] === 1);
        if (choices.length) {
          const [nx, ny, mx, my] = choices[Math.floor(rng() * choices.length)];
          grid[my][mx] = 0;
          grid[ny][nx] = 0;
          stack.push([nx, ny]);
        } else {
          stack.pop();
        }
      }
      // Open a couple extra shortcuts so P6 kids don't get stuck
      for (let k = 0; k < 6; k++) {
        const rx = 2 + Math.floor(rng() * (cols - 4));
        const ry = 1 + Math.floor(rng() * (rows - 2));
        grid[ry][rx] = 0;
      }
      grid[1][1] = 0;
      grid[rows - 2][cols - 2] = 0;

      const tile = 48;
      const ox = (960 - cols * tile) / 2;
      const oy = (480 - rows * tile) / 2;

      const coins = [];
      for (let r = 1; r < rows - 1; r++) {
        for (let c = 1; c < cols - 1; c++) {
          if (grid[r][c] === 0 && !(r === 1 && c === 1) && !(r === rows - 2 && c === cols - 2) && rng() < 0.18) {
            coins.push({ x: ox + c * tile + tile / 2, y: oy + r * tile + tile / 2, collected: false });
          }
        }
      }

      return {
        qId, world, grid, cols, rows, tile, ox, oy, coins,
        player: { x: ox + tile * 1.5, y: oy + tile * 1.5, r: 15, invuln: 0 },
        chest: { x: ox + (cols - 1.5) * tile, y: oy + (rows - 1.5) * tile },
        ghost: { x: ox + 7.5 * tile, y: oy + 4.5 * tile, ang: 0 },
        tick: 0, chestCd: 0
      };
    },
    update(st, { keys, solved, cb }) {
      st.tick++;
      if (st.chestCd > 0) st.chestCd--;
      const p = st.player;
      if (p.invuln > 0) p.invuln--;

      const spd = 4.0;
      let vx = (keys.right ? spd : 0) - (keys.left ? spd : 0);
      let vy = (keys.down ? spd : 0) - (keys.up ? spd : 0);

      function canStand(px, py) {
        const pts = [[-p.r + 3, -p.r + 3], [p.r - 3, -p.r + 3], [-p.r + 3, p.r - 3], [p.r - 3, p.r - 3]];
        for (const [dx, dy] of pts) {
          const c = Math.floor((px + dx - st.ox) / st.tile);
          const r = Math.floor((py + dy - st.oy) / st.tile);
          if (r < 0 || r >= st.rows || c < 0 || c >= st.cols || st.grid[r][c] === 1) return false;
        }
        return true;
      }
      if (canStand(p.x + vx, p.y)) p.x += vx;
      if (canStand(p.x, p.y + vy)) p.y += vy;

      // Floating patrolling ghost
      st.ghost.ang += 0.03;
      const gx = st.ox + 7.5 * st.tile + Math.cos(st.ghost.ang) * 140;
      const gy = st.oy + 4.5 * st.tile + Math.sin(st.ghost.ang * 1.3) * 90;
      st.ghost.x = gx; st.ghost.y = gy;
      if (p.invuln === 0 && Math.hypot(p.x - gx, p.y - gy) < 28) {
        p.invuln = 60;
        p.x = st.ox + 1.5 * st.tile;
        p.y = st.oy + 1.5 * st.tile;
        cb.playSound('wrong');
        cb.addFloatText(p.x, p.y - 20, '碰到迷宮幽靈！回到起點', '#fb7185');
      }

      for (const c of st.coins) {
        if (!c.collected && Math.hypot(p.x - c.x, p.y - c.y) < 24) {
          c.collected = true;
          cb.playSound('coin');
          cb.addCoin(1);
          cb.spawnBurst(c.x, c.y, '#facc15', 8);
          cb.addFloatText(c.x, c.y - 10, '+1 💎', '#fde047');
        }
      }

      if (Math.hypot(p.x - st.chest.x, p.y - st.chest.y) < 32) {
        if (solved) cb.advanceNext();
        else if (st.chestCd === 0) { st.chestCd = 65; cb.openQuestion(); }
      }
    },
    draw(ctx, W, H, st, avatar, solved) {
      drawSkyBg(ctx, W, H, st.world, st.tick, st.qId);
      for (let r = 0; r < st.rows; r++) {
        for (let c = 0; c < st.cols; c++) {
          const x = st.ox + c * st.tile, y = st.oy + r * st.tile;
          if (st.grid[r][c] === 1) {
            ctx.fillStyle = st.world.theme || '#64748b';
            ctx.fillRect(x, y, st.tile, st.tile);
            ctx.strokeStyle = 'rgba(0,0,0,0.35)';
            ctx.strokeRect(x, y, st.tile, st.tile);
          } else {
            ctx.fillStyle = 'rgba(15,23,42,0.45)';
            ctx.fillRect(x, y, st.tile, st.tile);
          }
        }
      }
      // Coins
      for (const c of st.coins) {
        if (c.collected) continue;
        ctx.font = '18px system-ui';
        ctx.textAlign = 'center';
        ctx.fillText('💎', c.x, c.y + 6);
      }
      // Chest
      ctx.font = '32px system-ui';
      ctx.textAlign = 'center';
      ctx.fillText(solved ? '🚪' : '🧰', st.chest.x, st.chest.y + 10);
      ctx.font = 'bold 11px system-ui';
      ctx.fillStyle = solved ? '#4ade80' : '#facc15';
      ctx.fillText(solved ? '出口' : `Q${st.qId}`, st.chest.x, st.chest.y - 22);

      // Ghost
      ctx.font = '26px system-ui';
      ctx.fillText('👻', st.ghost.x, st.ghost.y + 8);

      // Player
      drawAvatarBadge(ctx, st.player.x, st.player.y, 17, avatar, '#fbbf24');
      drawMissionBanner(
        ctx, st.qId, solved,
        `🏰 第 ${st.qId} 關：穿過迷宮開啟🧰寶箱答對先可通往下一關！`,
        `✅ 第 ${st.qId} 題已答對！前往🚪出口找下一題！`
      );
    }
  };

  // ============================================================================
  // PAPER 5: 🐠 Ocean Submarine Diver (4-Way Underwater Explorer)
  // ============================================================================
  const diverEngine = {
    usesFourWay: true,
    actionLabel: '🫧 加速',
    init(qId, world) {
      const rng = seededRng(qId * 71 + 19);
      const jellies = Array.from({ length: 4 + (qId % 3) }, (_, i) => ({
        x: 240 + i * 115 + rng() * 35,
        y: 85 + rng() * 300,
        baseY: 85 + rng() * 300,
        amp: 45 + rng() * 50,
        spd: 0.035 + rng() * 0.025
      }));
      const pearls = Array.from({ length: 6 }, (_, i) => ({
        x: 180 + i * 115,
        y: 75 + rng() * 310,
        collected: false
      }));
      const bubbles = Array.from({ length: 24 }, () => ({
        x: rng() * 960, y: rng() * 480, r: 3 + rng() * 5, spd: 0.6 + rng() * 1.1
      }));
      return {
        qId, world, jellies, pearls, bubbles,
        sub: { x: 85, y: 240, invuln: 0 },
        chest: { x: 870, y: 375 },
        tick: 0, chestCd: 0
      };
    },
    update(st, { keys, W, H, solved, cb }) {
      st.tick++;
      if (st.chestCd > 0) st.chestCd--;
      const s = st.sub;
      if (s.invuln > 0) s.invuln--;

      const spd = (keys.jump || keys.action) ? 6.2 : 4.2;
      if (keys.left) s.x -= spd;
      if (keys.right) s.x += spd;
      if (keys.up) s.y -= spd;
      if (keys.down) s.y += spd;
      s.x = Math.max(36, Math.min(W - 36, s.x));
      s.y = Math.max(36, Math.min(H - 36, s.y));

      for (const b of st.bubbles) {
        b.y -= b.spd;
        if (b.y < -10) b.y = H + 10;
      }
      for (const j of st.jellies) {
        j.y = Math.max(45, Math.min(H - 45, j.baseY + Math.sin(st.tick * j.spd) * j.amp));
        if (s.invuln === 0 && Math.hypot(s.x - j.x, s.y - j.y) < 34) {
          s.invuln = 45;
          s.x = Math.max(40, s.x - 50);
          cb.playSound('wrong');
          cb.addFloatText(s.x, s.y - 25, '電水母電擊！', '#fb7185');
        }
      }
      for (const p of st.pearls) {
        if (!p.collected && Math.hypot(s.x - p.x, s.y - p.y) < 32) {
          p.collected = true;
          cb.playSound('coin');
          cb.addCoin(1);
          cb.spawnBurst(p.x, p.y, '#e0f2fe', 8);
          cb.addFloatText(p.x, p.y - 10, '+1 🫧', '#7dd3fc');
        }
      }
      if (Math.hypot(s.x - st.chest.x, s.y - st.chest.y) < 42) {
        if (solved) cb.advanceNext();
        else if (st.chestCd === 0) { st.chestCd = 65; cb.openQuestion(); }
      }
    },
    draw(ctx, W, H, st, avatar, solved) {
      drawSkyBg(ctx, W, H, st.world, st.tick, st.qId);
      // Seabed
      ctx.fillStyle = '#d97706';
      ctx.fillRect(0, H - 36, W, 36);
      // Bubbles
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 1.5;
      for (const b of st.bubbles) {
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.stroke();
      }
      // Pearls
      for (const p of st.pearls) {
        if (p.collected) continue;
        ctx.font = '22px system-ui';
        ctx.textAlign = 'center';
        ctx.fillText('🦪', p.x, p.y + 6);
      }
      // Jellies
      for (const j of st.jellies) {
        ctx.font = '28px system-ui';
        ctx.textAlign = 'center';
        ctx.fillText('🪼', j.x, j.y + 9);
      }
      // Chest
      ctx.font = '40px system-ui';
      ctx.textAlign = 'center';
      ctx.fillText(solved ? '🔱' : '🧰', st.chest.x, st.chest.y + 12);
      ctx.font = 'bold 12px system-ui';
      ctx.fillStyle = solved ? '#4ade80' : '#fde047';
      ctx.fillText(solved ? '珊瑚門(下一關)' : `海底寶箱 Q${st.qId}`, st.chest.x, st.chest.y - 26);

      // Submarine + Avatar
      const s = st.sub;
      if (!(s.invuln > 0 && Math.floor(s.invuln / 4) % 2 === 1)) {
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.ellipse(s.x, s.y, 28, 19, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#854d0e';
        ctx.lineWidth = 2.5;
        ctx.stroke();
        drawAvatarBadge(ctx, s.x, s.y, 14, avatar, '#0284c7');
      }
      drawMissionBanner(
        ctx, st.qId, solved,
        `🐠 第 ${st.qId} 關：潛入右下方🧰寶箱答對題目先可前進！`,
        `✅ 第 ${st.qId} 題已答對！進入🔱珊瑚門去下一題！`
      );
    }
  };

  // ============================================================================
  // PAPER 6: 🗼 Sky Tower Climber (Vertical Ascending Tower)
  // ============================================================================
  const towerEngine = {
    usesFourWay: false,
    actionLabel: '跳躍 ⬆️',
    init(qId, world) {
      const rng = seededRng(qId * 89 + 29);
      const towerH = 1280;
      const ledges = [
        { x: 180, y: towerH - 45, w: 600, spring: false } // Base
      ];
      let curY = towerH - 155;
      while (curY > 180) {
        const w = 135 + rng() * 65;
        const x = 150 + rng() * (660 - w);
        ledges.push({ x, y: curY, w, spring: rng() < 0.35 });
        curY -= 110 + rng() * 25;
      }
      // Summit Goal platform
      ledges.push({ x: 320, y: 120, w: 320, spring: false, summit: true });

      const stars = ledges.slice(1, -1).map(l => ({ x: l.x + l.w / 2, y: l.y - 24, collected: false }));
      return {
        qId, world, towerH, ledges, stars,
        player: { x: 460, y: towerH - 90, w: 34, h: 34, vx: 0, vy: 0, onGround: false, jumps: 2 },
        gate: { x: 480, y: 78 },
        camY: towerH - 480,
        tick: 0, chestCd: 0
      };
    },
    update(st, { keys, jumpBuffer, clearJumpBuffer, W, solved, cb }) {
      st.tick++;
      if (st.chestCd > 0) st.chestCd--;
      const p = st.player;

      if (keys.left && !keys.right) p.vx = -5.0;
      else if (keys.right && !keys.left) p.vx = 5.0;
      else { p.vx *= 0.72; if (Math.abs(p.vx) < 0.2) p.vx = 0; }

      if (jumpBuffer > 0 && (p.onGround || p.jumps > 0)) {
        p.vy = p.onGround ? -12.6 : -11.2;
        p.onGround = false;
        p.jumps = Math.max(0, p.jumps - 1);
        clearJumpBuffer();
        cb.playSound('jump');
      }

      p.vy = Math.min(13, p.vy + 0.52);
      p.x = Math.max(120, Math.min(W - 120 - p.w, p.x + p.vx));

      const prevBot = p.y + p.h;
      p.y += p.vy;
      p.onGround = false;

      for (const l of st.ledges) {
        if (p.vy >= 0 && prevBot <= l.y + 12 && p.y + p.h >= l.y && p.x + p.w > l.x && p.x < l.x + l.w) {
          p.y = l.y - p.h;
          if (l.spring) {
            p.vy = -17.5;
            p.jumps = 2;
            cb.playSound('spring');
            cb.addFloatText(p.x + p.w / 2, p.y, '彈簧衝刺！', '#f43f5e');
          } else {
            p.vy = 0;
            p.onGround = true;
            p.jumps = 2;
          }
        }
      }

      if (p.y > st.towerH + 60) {
        p.x = 460; p.y = st.towerH - 95; p.vy = 0;
      }

      // Smooth camera tracking
      const targetCam = Math.max(0, Math.min(st.towerH - 480, p.y - 230));
      st.camY += (targetCam - st.camY) * 0.14;

      for (const s of st.stars) {
        if (!s.collected && Math.hypot(p.x + p.w / 2 - s.x, p.y + p.h / 2 - s.y) < 30) {
          s.collected = true;
          cb.playSound('coin');
          cb.addCoin(1);
          cb.addFloatText(s.x, s.y - 10, '+1 ⭐', '#fde047');
        }
      }

      if (Math.hypot(p.x + p.w / 2 - st.gate.x, p.y + p.h / 2 - st.gate.y) < 42) {
        if (solved) cb.advanceNext();
        else if (st.chestCd === 0) { st.chestCd = 65; cb.openQuestion(); }
      }
    },
    draw(ctx, W, H, st, avatar, solved) {
      drawSkyBg(ctx, W, H, st.world, st.tick, st.qId);
      // Tower side walls
      ctx.fillStyle = 'rgba(15,23,42,0.18)';
      ctx.fillRect(0, 0, 120, H);
      ctx.fillRect(W - 120, 0, 120, H);

      ctx.save();
      ctx.translate(0, -st.camY);

      for (const l of st.ledges) {
        ctx.fillStyle = l.summit ? '#eab308' : st.world.theme || '#3b82f6';
        ctx.beginPath();
        ctx.roundRect(l.x, l.y, l.w, 16, 8);
        ctx.fill();
        if (l.spring) {
          ctx.fillStyle = '#f43f5e';
          ctx.fillRect(l.x + l.w / 2 - 18, l.y - 7, 36, 7);
        }
      }
      for (const s of st.stars) {
        if (s.collected) continue;
        ctx.font = '20px system-ui';
        ctx.textAlign = 'center';
        ctx.fillText('⭐', s.x, s.y + 6);
      }
      // Top Gate
      ctx.font = '40px system-ui';
      ctx.textAlign = 'center';
      ctx.fillText(solved ? '🌈' : '🏰', st.gate.x, st.gate.y + 12);
      ctx.font = 'bold 13px system-ui';
      ctx.fillStyle = solved ? '#16a34a' : '#f59e0b';
      ctx.fillText(solved ? '天頂傳送門' : `塔頂第 ${st.qId} 題`, st.gate.x, st.gate.y - 28);

      drawAvatarBadge(ctx, st.player.x + st.player.w / 2, st.player.y + st.player.h / 2, 18, avatar, '#4f46e5');
      ctx.restore();

      const alt = Math.max(0, Math.round((1 - st.player.y / (st.towerH - 90)) * 100));
      drawMissionBanner(
        ctx, st.qId, solved,
        `🗼 高度 ${Math.min(100, alt)}%｜🎯 登上塔頂🏰答對第 ${st.qId} 題先可上層！`,
        `✅ 第 ${st.qId} 題過關！進入🌈天頂門前往下一題！`
      );
    }
  };

  root.MATH_MINI_GAMES = {
    space: spaceEngine,
    racer: racerEngine,
    maze: mazeEngine,
    diver: diverEngine,
    tower: towerEngine
  };
}(typeof window !== 'undefined' ? window : globalThis));