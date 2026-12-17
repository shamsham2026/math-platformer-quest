(function () {
  'use strict';

  const urlParams = new URLSearchParams(location.search);
  let PAPER = Math.max(1, Math.min(6, Number(urlParams.get('paper')) || 1));
  let PAPER_META = window.MATH_QUESTIONS.getPaper(PAPER);
  let WORLDS = PAPER_META.worlds;
  let GAME_TYPE = PAPER_META.gameType || 'platformer';
  let MINI_ENGINE = GAME_TYPE !== 'platformer' && window.MATH_MINI_GAMES ? window.MATH_MINI_GAMES[GAME_TYPE] : null;
  function getQuestion(id) {
    return window.MATH_QUESTIONS.getQuestion(id, PAPER);
  }
  function getPaperRec() {
    if (!student) return { currentQ: 1, coins: 0, score: 0, answers: {} };
    if (student.papers && student.papers[PAPER]) return student.papers[PAPER];
    return { currentQ: student.currentQ || 1, coins: student.coins || 0, score: student.score || 0, answers: student.answers || {} };
  }
  function awardCoins(n) {
    if (!student) return;
    if (!student.papers) student.papers = {};
    if (!student.papers[PAPER]) student.papers[PAPER] = { currentQ: currentLevel, coins: 0, score: 0, answers: {} };
    student.papers[PAPER].coins = (student.papers[PAPER].coins || 0) + (n || 1);
    student.coins = (student.coins || 0) + (n || 1);
    updateHUD();
  }

  // --- Audio (Web Audio API synth, zero external assets) ---
  let audioCtx = null;
  let muted = false;
  function playSound(type) {
    if (muted) return;
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);

      if (type === 'jump') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(280, now);
        osc.frequency.exponentialRampToValueAtTime(560, now + 0.12);
        gain.gain.setValueAtTime(0.14, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.13);
        osc.start(now);
        osc.stop(now + 0.14);
      } else if (type === 'spring') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(320, now);
        osc.frequency.exponentialRampToValueAtTime(880, now + 0.22);
        gain.gain.setValueAtTime(0.16, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.24);
        osc.start(now);
        osc.stop(now + 0.25);
      } else if (type === 'coin') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(988, now);
        osc.frequency.setValueAtTime(1319, now + 0.06);
        gain.gain.setValueAtTime(0.12, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.18);
        osc.start(now);
        osc.stop(now + 0.19);
      } else if (type === 'win') {
        [523, 659, 784, 1046].forEach((f, idx) => {
          const o = audioCtx.createOscillator();
          const g = audioCtx.createGain();
          o.type = 'triangle';
          o.frequency.value = f;
          o.connect(g);
          g.connect(audioCtx.destination);
          g.gain.setValueAtTime(0.12, now + idx * 0.08);
          g.gain.exponentialRampToValueAtTime(0.01, now + idx * 0.08 + 0.2);
          o.start(now + idx * 0.08);
          o.stop(now + idx * 0.08 + 0.22);
        });
      } else if (type === 'wrong') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(220, now);
        osc.frequency.linearRampToValueAtTime(150, now + 0.2);
        gain.gain.setValueAtTime(0.09, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.22);
        osc.start(now);
        osc.stop(now + 0.23);
      } else if (type === 'stomp') {
        osc.type = 'square';
        osc.frequency.setValueAtTime(420, now);
        osc.frequency.exponentialRampToValueAtTime(160, now + 0.12);
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.13);
        osc.start(now);
        osc.stop(now + 0.14);
      }
    } catch (_) {}
  }

  // --- App State ---
  let student = null;
  let teacherConfig = { mode: 'free', pacedQ: 1, paused: false, hintBroadcast: null };
  let showEnglish = true;
  let currentLevel = 1;
  let modalOpen = false;
  let selectedAvatar = '🦊';
  let sse = null;

  // --- DOM refs ---
  const joinScreen = document.getElementById('joinScreen');
  const gameScreen = document.getElementById('gameScreen');
  const stuName = document.getElementById('stuName');
  const stuSeat = document.getElementById('stuSeat');
  const joinBtn = document.getElementById('joinBtn');
  const joinErr = document.getElementById('joinErr');
  const avatarGrid = document.getElementById('avatarGrid');

  const hudAvatar = document.getElementById('hudAvatar');
  const hudName = document.getElementById('hudName');
  const hudWorld = document.getElementById('hudWorld');
  const hudLevel = document.getElementById('hudLevel');
  const hudSolved = document.getElementById('hudSolved');
  const hudCoins = document.getElementById('hudCoins');
  const hudScore = document.getElementById('hudScore');

  const teacherBanner = document.getElementById('teacherBanner');
  const teacherBannerText = document.getElementById('teacherBannerText');
  const dismissBannerBtn = document.getElementById('dismissBannerBtn');

  const qModal = document.getElementById('qModal');
  const qModalCard = document.getElementById('qModalCard');
  const qBadge = document.getElementById('qBadge');
  const qTopic = document.getElementById('qTopic');
  const qSolvedBadge = document.getElementById('qSolvedBadge');
  const qZh = document.getElementById('qZh');
  const qEn = document.getElementById('qEn');
  const qDiagram = document.getElementById('qDiagram');
  const answerPromptLabel = document.getElementById('answerPromptLabel');
  const mcInputWrap = document.getElementById('mcInputWrap');
  const stdInputWrap = document.getElementById('stdInputWrap');
  const dateInputWrap = document.getElementById('dateInputWrap');
  const ansInput = document.getElementById('ansInput');
  const ansUnit = document.getElementById('ansUnit');
  const dateMonth = document.getElementById('dateMonth');
  const dateDay = document.getElementById('dateDay');
  const helperChips = document.getElementById('helperChips');
  const hintBtn = document.getElementById('hintBtn');
  const hintBox = document.getElementById('hintBox');
  const feedbackBox = document.getElementById('feedbackBox');
  const submitAnsBtn = document.getElementById('submitAnsBtn');
  const nextStageBtn = document.getElementById('nextStageBtn');

  const mapModal = document.getElementById('mapModal');
  const mapContent = document.getElementById('mapContent');
  const pauseOverlay = document.getElementById('pauseOverlay');

  const paperLobbyModal = document.getElementById('paperLobbyModal');
  const paperLobbyGrid = document.getElementById('paperLobbyGrid');
  const switchPaperBtn = document.getElementById('switchPaperBtn');
  const closeLobbyBtn = document.getElementById('closeLobbyBtn');

  function applyPaperUI() {
    if (controlsTip) controlsTip.textContent = `⌨️ 操作：${PAPER_META.controlsZh} | 右上角可「直接開題」或「切換試卷」`;
    if (btnUpEl) btnUpEl.classList.toggle('hidden', !(MINI_ENGINE && MINI_ENGINE.usesFourWay));
    if (btnDownEl) btnDownEl.classList.toggle('hidden', !(MINI_ENGINE && MINI_ENGINE.usesFourWay));
    if (btnJumpEl) btnJumpEl.textContent = (MINI_ENGINE && MINI_ENGINE.actionLabel) ? MINI_ENGINE.actionLabel : '⬆ 跳躍';
  }

  function applyPaperMeta(pId) {
    PAPER = Math.max(1, Math.min(6, Number(pId) || 1));
    PAPER_META = window.MATH_QUESTIONS.getPaper(PAPER);
    WORLDS = PAPER_META.worlds;
    GAME_TYPE = PAPER_META.gameType || 'platformer';
    MINI_ENGINE = GAME_TYPE !== 'platformer' && window.MATH_MINI_GAMES ? window.MATH_MINI_GAMES[GAME_TYPE] : null;
    applyPaperUI();
  }

  function renderPaperLobby() {
    if (!paperLobbyGrid) return;
    const papers = Object.values(window.MATH_QUESTIONS.PAPERS || {});
    const colors = ['#dcfce7', '#e0f2fe', '#fee2e2', '#f3e8ff', '#cffafe', '#fef3c7'];
    paperLobbyGrid.innerHTML = papers.map((p, idx) => {
      const pr = student && student.papers && student.papers[p.id];
      const solved = pr ? Object.values(pr.answers || {}).filter(a => a.solved).length : 0;
      const isCur = p.id === PAPER;
      return `<button type="button" data-pick-paper="${p.id}" style="text-align:left;padding:14px;border-radius:14px;border:2px solid ${isCur ? '#4f46e5' : '#cbd5e1'};background:${isCur ? '#eef2ff' : '#fff'};cursor:pointer;display:flex;gap:12px;align-items:center;">
        <span style="font-size:32px;width:48px;height:48px;border-radius:12px;background:${colors[idx % colors.length]};display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;">${p.gameIcon}</span>
        <div style="flex:1;min-width:0;">
          <div style="font-size:12px;font-weight:800;color:#4f46e5;">${p.titleZh}</div>
          <div style="font-size:15px;font-weight:800;color:#0f172a;">${p.gameZh}</div>
          <div style="font-size:12px;color:#64748b;margin-top:2px;">進度：${solved}/30 題 ${solved >= 30 ? '🏆' : ''}</div>
        </div>
      </button>`;
    }).join('');
  }

  function openPaperLobby() {
    renderPaperLobby();
    if (paperLobbyModal) paperLobbyModal.classList.remove('hidden');
  }

  function switchPaper(nextP) {
    applyPaperMeta(nextP);
    if (paperLobbyModal) paperLobbyModal.classList.add('hidden');
    if (modalOpen) closeQuestionModal();
    if (!mapModal.classList.contains('hidden')) mapModal.classList.add('hidden');
    const pr = getPaperRec();
    let q = pr.currentQ || 1;
    if (teacherConfig.mode === 'paced' && q > teacherConfig.pacedQ) q = teacherConfig.pacedQ;
    loadLevel(q);
  }

  if (switchPaperBtn) switchPaperBtn.addEventListener('click', openPaperLobby);
  if (closeLobbyBtn) closeLobbyBtn.addEventListener('click', () => paperLobbyModal && paperLobbyModal.classList.add('hidden'));
  if (paperLobbyGrid) {
    paperLobbyGrid.addEventListener('click', e => {
      const btn = e.target.closest('button[data-pick-paper]');
      if (!btn) return;
      switchPaper(Number(btn.dataset.pickPaper));
    });
  }

  applyPaperUI();

  // --- Join Logic ---
  avatarGrid.addEventListener('click', e => {
    const btn = e.target.closest('.avatar-btn');
    if (!btn) return;
    avatarGrid.querySelectorAll('.avatar-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    selectedAvatar = btn.dataset.av;
  });

  let loopStarted = false;
  async function joinGame(savedId) {
    const name = stuName.value.trim();
    const seatNo = stuSeat.value.trim();
    if (!savedId && !name) {
      joinErr.textContent = '請先輸入你的姓名喔！';
      return;
    }
    joinErr.textContent = '';
    try {
      const explicitPaper = urlParams.get('paper') ? Number(urlParams.get('paper')) : null;
      const data = await window.MQ_SYNC.joinStudent({ id: savedId, name, seatNo, avatar: selectedAvatar, paper: explicitPaper });
      student = data.student;
      teacherConfig = data.teacherConfig || teacherConfig;
      sessionStorage.setItem('mq_hub_student_id', student.id);
      sessionStorage.setItem('mq_student_name', student.name);
      sessionStorage.setItem('mq_student_seat', student.seatNo || '');
      sessionStorage.setItem('mq_student_avatar', student.avatar || '🦊');

      joinScreen.classList.add('hidden');
      gameScreen.classList.remove('hidden');

      const startPaper = explicitPaper || teacherConfig.assignedPaper || student.activePaper || 1;
      applyPaperMeta(startPaper);
      currentLevel = getPaperRec().currentQ || 1;
      applyTeacherConfig();
      connectSSE();
      loadLevel(currentLevel);
      updateHUD();
      if (!loopStarted) {
        loopStarted = true;
        requestAnimationFrame(gameLoop);
      }
      if (!explicitPaper && !teacherConfig.assignedPaper && !savedId) {
        openPaperLobby();
      }
    } catch (err) {
      joinErr.textContent = '無法連接伺服器，請確認伺服器已開啟。';
    }
  }

  joinBtn.addEventListener('click', () => joinGame(null));
  stuName.addEventListener('keydown', e => {
    if (e.key === 'Enter') joinGame(null);
  });

  // Auto-rejoin if sessionStorage has student info
  (function tryAutoRejoin() {
    const sid = sessionStorage.getItem('mq_hub_student_id');
    const sname = sessionStorage.getItem('mq_student_name');
    if (sname) stuName.value = sname;
    stuSeat.value = sessionStorage.getItem('mq_student_seat') || '';
    selectedAvatar = sessionStorage.getItem('mq_student_avatar') || '🦊';
    if (sid && sname) {
      joinGame(sid);
    }
  })();

  async function connectSSE() {
    if (sse && sse.close) sse.close();
    sse = await window.MQ_SYNC.connectStudentStream(student.id, cfg => {
      teacherConfig = cfg;
      applyTeacherConfig();
    });
  }

  function applyTeacherConfig() {
    if (teacherConfig.paused) {
      pauseOverlay.classList.remove('hidden');
    } else {
      pauseOverlay.classList.add('hidden');
    }

    if (teacherConfig.assignedPaper) {
      const targetP = Math.max(1, Math.min(6, Number(teacherConfig.assignedPaper)));
      if (switchPaperBtn) switchPaperBtn.classList.add('hidden');
      if (PAPER !== targetP) {
        switchPaper(targetP);
      }
    } else {
      if (switchPaperBtn) switchPaperBtn.classList.remove('hidden');
    }

    const banners = [];
    if (teacherConfig.assignedPaper) {
      const pm = window.MATH_QUESTIONS.getPaper(teacherConfig.assignedPaper);
      banners.push(`📌 老師指定全班做：${pm.gameIcon} ${pm.titleZh}`);
    }
    if (teacherConfig.mode === 'paced') {
      if (currentLevel > teacherConfig.pacedQ) {
        loadLevel(teacherConfig.pacedQ);
      }
      banners.push(`👩‍🏫 同步鎖定第 1–${teacherConfig.pacedQ} 題`);
    }
    if (teacherConfig.hintBroadcast && (!teacherConfig.hintBroadcast.paper || teacherConfig.hintBroadcast.paper === PAPER)) {
      banners.push(`💡 老師提示 (第 ${teacherConfig.hintBroadcast.qId} 題)：${teacherConfig.hintBroadcast.text}`);
    }

    if (banners.length) {
      teacherBannerText.textContent = banners.join(' ｜ ');
      teacherBanner.classList.remove('hidden');
    } else {
      teacherBanner.classList.add('hidden');
    }
  }

  dismissBannerBtn.addEventListener('click', () => {
    teacherBanner.classList.add('hidden');
  });

  async function syncStudentState(status) {
    if (!student) return;
    try {
      const pr = getPaperRec();
      await window.MQ_SYNC.updateStudentState({
        id: student.id,
        paper: PAPER,
        currentQ: currentLevel,
        status: status || 'platforming',
        coins: pr.coins || 0
      });
    } catch (_) {}
  }

  function updateHUD() {
    if (!student) return;
    const q = getQuestion(currentLevel);
    const w = WORLDS.find(x => x.id === q.world) || WORLDS[0];
    const pr = getPaperRec();
    const solvedCount = Object.values(pr.answers || {}).filter(a => a.solved).length;

    hudAvatar.textContent = student.avatar || '🦊';
    hudName.textContent = student.seatNo ? `${student.name} (${student.seatNo})` : student.name;
    hudWorld.textContent = `${PAPER_META.gameIcon} ${PAPER_META.titleZh} · ${w.nameZh} · ${q.topic}`;
    hudLevel.textContent = `第 ${currentLevel} / 30 關`;
    hudSolved.textContent = solvedCount;
    hudCoins.textContent = student.coins || 0;
    hudScore.textContent = student.score || 0;
  }

  // --- Platformer Engine (960 x 480) ---
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const W = 960, H = 480;

  const keys = { left: false, right: false, up: false, down: false, jump: false, action: false };
  let jumpBuffer = 0;

  // Bind keyboard
  window.addEventListener('keydown', e => {
    if (modalOpen || !mapModal.classList.contains('hidden')) {
      if (e.key === 'Escape') {
        closeQuestionModal();
        mapModal.classList.add('hidden');
      }
      return;
    }
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.left = true;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.right = true;
    if (e.code === 'ArrowUp' || e.code === 'KeyW') {
      e.preventDefault();
      keys.up = true;
      if (!MINI_ENGINE || GAME_TYPE === 'tower') {
        if (!keys.jump) jumpBuffer = 8;
        keys.jump = true;
      }
    }
    if (e.code === 'ArrowDown' || e.code === 'KeyS') {
      e.preventDefault();
      keys.down = true;
    }
    if (e.code === 'Space') {
      e.preventDefault();
      if (!keys.jump) jumpBuffer = 8;
      keys.jump = true;
      keys.action = true;
    }
    if (e.code === 'KeyE') {
      if (MINI_ENGINE) {
        if (distToChest() < 80) openQuestionModal();
      } else if (level && distToChest() < 75) {
        openQuestionModal();
      }
    }
  });

  window.addEventListener('keyup', e => {
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.left = false;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.right = false;
    if (e.code === 'ArrowUp' || e.code === 'KeyW') {
      keys.up = false;
      if (!MINI_ENGINE || GAME_TYPE === 'tower') keys.jump = false;
    }
    if (e.code === 'ArrowDown' || e.code === 'KeyS') keys.down = false;
    if (e.code === 'Space') {
      keys.jump = false;
      keys.action = false;
    }
  });

  // Bind touch buttons
  function bindTouch(id, onDown, onUp) {
    const el = document.getElementById(id);
    if (!el) return;
    const start = e => { e.preventDefault(); el.classList.add('pressed'); onDown(); };
    const end = e => { e.preventDefault(); el.classList.remove('pressed'); onUp(); };
    el.addEventListener('touchstart', start, { passive: false });
    el.addEventListener('touchend', end, { passive: false });
    el.addEventListener('touchcancel', end, { passive: false });
    el.addEventListener('mousedown', start);
    window.addEventListener('mouseup', () => {
      if (el.classList.contains('pressed')) {
        el.classList.remove('pressed');
        onUp();
      }
    });
  }
  bindTouch('btnLeft', () => { keys.left = true; }, () => { keys.left = false; });
  bindTouch('btnRight', () => { keys.right = true; }, () => { keys.right = false; });
  bindTouch('btnUp', () => { keys.up = true; }, () => { keys.up = false; });
  bindTouch('btnDown', () => { keys.down = true; }, () => { keys.down = false; });
  bindTouch('btnJump', () => { jumpBuffer = 8; keys.jump = true; keys.action = true; }, () => { keys.jump = false; keys.action = false; });

  // Deterministic pseudo-random per level
  function seededRng(seed) {
    let s = seed * 9301 + 49297;
    return () => {
      s = (s * 9301 + 49297) % 233280;
      return s / 233280;
    };
  }

  let level = null;
  let player = null;
  let particles = [];
  let floatTexts = [];
  let frameTick = 0;

  function buildLevel(qId) {
    const rng = seededRng(qId * 17 + 5);
    const q = getQuestion(qId);
    const world = WORLDS.find(w => w.id === q.world) || WORLDS[0];
    const archetype = (qId - 1) % 5; // 5 distinct fun platforming layouts

    const platforms = [];
    const springs = [];
    const coins = [];
    const enemies = [];

    // Left spawn ground
    platforms.push({ x: 20, y: 400, w: 180, h: 80, type: 'ground' });

    if (archetype === 0) {
      // Stepping stones & mid bridge
      platforms.push({ x: 230, y: 350, w: 110, h: 22 });
      platforms.push({ x: 375, y: 295, w: 120, h: 22 });
      platforms.push({ x: 530, y: 340, w: 140, h: 22 });
      platforms.push({ x: 700, y: 270, w: 230, h: 26, type: 'goalPlat' });
      springs.push({ x: 580, y: 326, w: 34, h: 14 });
      enemies.push({ x: 550, y: 314, minX: 535, maxX: 645, vx: 1.4, w: 28, h: 26, alive: true });
    } else if (archetype === 1) {
      // Moving lift + high road / low road
      platforms.push({ x: 230, y: 380, w: 130, h: 22 });
      platforms.push({ x: 390, y: 310, w: 110, h: 20, moveX: 55, speed: 0.03, baseX: 390 });
      platforms.push({ x: 540, y: 250, w: 130, h: 22 });
      platforms.push({ x: 390, y: 410, w: 260, h: 70, type: 'ground' });
      platforms.push({ x: 700, y: 330, w: 235, h: 26, type: 'goalPlat' });
      springs.push({ x: 605, y: 396, w: 34, h: 14 });
      enemies.push({ x: 440, y: 384, minX: 400, maxX: 610, vx: 1.6, w: 28, h: 26, alive: true });
    } else if (archetype === 2) {
      // Staircase climb to Castle Tower
      platforms.push({ x: 225, y: 365, w: 110, h: 22 });
      platforms.push({ x: 365, y: 315, w: 110, h: 22 });
      platforms.push({ x: 505, y: 265, w: 110, h: 22 });
      platforms.push({ x: 645, y: 220, w: 285, h: 26, type: 'goalPlat' });
      enemies.push({ x: 385, y: 289, minX: 368, maxX: 448, vx: 1.2, w: 28, h: 26, alive: true });
    } else if (archetype === 3) {
      // Bouncy spring valley
      platforms.push({ x: 220, y: 400, w: 140, h: 80, type: 'ground' });
      springs.push({ x: 310, y: 386, w: 34, h: 14 });
      platforms.push({ x: 400, y: 245, w: 140, h: 22 });
      platforms.push({ x: 575, y: 320, w: 110, h: 22, moveY: 45, speed: 0.035, baseY: 320 });
      platforms.push({ x: 720, y: 265, w: 210, h: 26, type: 'goalPlat' });
      enemies.push({ x: 430, y: 219, minX: 404, maxX: 512, vx: 1.3, w: 28, h: 26, alive: true });
    } else {
      // Sky bridge with twin jumps
      platforms.push({ x: 230, y: 345, w: 100, h: 20 });
      platforms.push({ x: 365, y: 285, w: 100, h: 20 });
      platforms.push({ x: 500, y: 230, w: 120, h: 20 });
      platforms.push({ x: 495, y: 395, w: 160, h: 22 });
      springs.push({ x: 590, y: 381, w: 34, h: 14 });
      platforms.push({ x: 690, y: 300, w: 240, h: 26, type: 'goalPlat' });
      enemies.push({ x: 520, y: 369, minX: 498, maxX: 620, vx: 1.5, w: 28, h: 26, alive: true });
    }

    // Place coins above platforms
    platforms.forEach((p, idx) => {
      if (idx === 0) return;
      const count = p.type === 'goalPlat' ? 2 : 2 + Math.floor(rng() * 2);
      for (let i = 0; i < count; i++) {
        const cx = p.x + 25 + i * 36;
        if (cx < p.x + p.w - 40) {
          coins.push({ x: cx, y: p.y - 34 - (i % 2) * 14, r: 11, collected: false });
        }
      }
    });

    const goalPlat = platforms[platforms.length - 1];
    const chest = {
      x: goalPlat.x + 48,
      y: goalPlat.y - 44,
      w: 44,
      h: 44
    };
    const flag = {
      x: goalPlat.x + goalPlat.w - 58,
      y: goalPlat.y - 68,
      w: 36,
      h: 68
    };

    return { qId, world, platforms, springs, coins, enemies, chest, flag };
  }

  function isSolved(qId) {
    const pr = getPaperRec();
    return Boolean(pr && pr.answers && pr.answers[qId] && pr.answers[qId].solved);
  }

  let miniState = null;

  function loadLevel(qId) {
    currentLevel = Math.max(1, Math.min(30, qId));
    const q = getQuestion(currentLevel);
    const world = WORLDS.find(w => w.id === q.world) || WORLDS[0];
    if (MINI_ENGINE) {
      miniState = MINI_ENGINE.init(currentLevel, world, student);
      level = { world, chest: { x: 480, y: 240, w: 40, h: 40 } };
      player = { x: 100, y: 240, w: 34, h: 40 };
    } else {
      miniState = null;
      level = buildLevel(currentLevel);
      player = {
        x: 70,
        y: 340,
        vx: 0,
        vy: 0,
        w: 34,
        h: 40,
        onGround: false,
        jumpsLeft: 2,
        facing: 1,
        safeX: 70,
        safeY: 340,
        invuln: 0
      };
    }
    particles = [];
    floatTexts = [];
    updateHUD();
    syncStudentState('platforming');
  }

  function distToChest() {
    if (!player || !level) return 9999;
    const px = player.x + player.w / 2;
    const py = player.y + player.h / 2;
    const cx = level.chest.x + level.chest.w / 2;
    const cy = level.chest.y + level.chest.h / 2;
    return Math.hypot(px - cx, py - cy);
  }

  function spawnBurst(x, y, color, count) {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 2 + Math.random() * 4;
      particles.push({
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 1.5,
        life: 32 + Math.random() * 16,
        color,
        r: 3 + Math.random() * 3
      });
    }
  }

  function addFloatText(x, y, text, color) {
    floatTexts.push({ x, y, text, color: color || '#fbbf24', life: 45 });
  }

  let chestCooldown = 0;
  let winCooldown = 0;

  function updateParticlesAndFloatTexts() {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.14;
      p.life--;
      if (p.life <= 0) particles.splice(i, 1);
    }
    for (let i = floatTexts.length - 1; i >= 0; i--) {
      const f = floatTexts[i];
      f.y -= 0.7;
      f.life--;
      if (f.life <= 0) floatTexts.splice(i, 1);
    }
  }

  function updatePhysics() {
    if (!level || !player || modalOpen || teacherConfig.paused || !mapModal.classList.contains('hidden')) return;

    if (MINI_ENGINE && miniState) {
      MINI_ENGINE.update(miniState, {
        keys,
        jumpBuffer,
        clearJumpBuffer: () => { jumpBuffer = 0; },
        W,
        H,
        solved: isSolved(currentLevel),
        cb: {
          playSound,
          spawnBurst,
          addFloatText,
          openQuestion: openQuestionModal,
          advanceNext: () => {
            if (winCooldown === 0) { winCooldown = 70; advanceNextLevel(); }
          },
          addCoin: n => {
            awardCoins(n || 1);
            syncStudentState('platforming');
          }
        }
      });
      if (jumpBuffer > 0) jumpBuffer--;
      if (winCooldown > 0) winCooldown--;
      updateParticlesAndFloatTexts();
      return;
    }

    frameTick++;
    if (chestCooldown > 0) chestCooldown--;
    if (winCooldown > 0) winCooldown--;
    if (player.invuln > 0) player.invuln--;

    // Update moving platforms
    for (const p of level.platforms) {
      if (p.moveX) {
        const prevX = p.x;
        p.x = p.baseX + Math.sin(frameTick * p.speed) * p.moveX;
        p.dx = p.x - prevX;
      } else {
        p.dx = 0;
      }
      if (p.moveY) {
        const prevY = p.y;
        p.y = p.baseY + Math.sin(frameTick * p.speed) * p.moveY;
        p.dy = p.y - prevY;
      } else {
        p.dy = 0;
      }
    }

    // Horizontal movement
    const speed = 4.6;
    if (keys.left && !keys.right) {
      player.vx = -speed;
      player.facing = -1;
    } else if (keys.right && !keys.left) {
      player.vx = speed;
      player.facing = 1;
    } else {
      player.vx *= 0.72;
      if (Math.abs(player.vx) < 0.2) player.vx = 0;
    }

    // Jump / double jump
    if (jumpBuffer > 0) {
      jumpBuffer--;
      if (player.onGround || player.jumpsLeft > 0) {
        player.vy = player.onGround ? -11.4 : -10.2;
        player.onGround = false;
        player.jumpsLeft = Math.max(0, player.jumpsLeft - 1);
        jumpBuffer = 0;
        playSound('jump');
        spawnBurst(player.x + player.w / 2, player.y + player.h, '#ffffff', 6);
      }
    }

    // Gravity
    player.vy = Math.min(13, player.vy + 0.56);

    // Move X
    player.x += player.vx;
    player.x = Math.max(8, Math.min(W - player.w - 8, player.x));

    // Move Y & Platform collision
    const prevBottom = player.y + player.h;
    player.y += player.vy;
    player.onGround = false;

    for (const p of level.platforms) {
      const overlapX = player.x + player.w > p.x + 4 && player.x < p.x + p.w - 4;
      if (overlapX && player.vy >= 0 && prevBottom <= p.y + 12 && player.y + player.h >= p.y) {
        player.y = p.y - player.h;
        player.vy = 0;
        player.onGround = true;
        player.jumpsLeft = 2;
        player.x += p.dx || 0;
        if (!p.moveX && !p.moveY) {
          player.safeX = Math.max(p.x + 8, Math.min(p.x + p.w - player.w - 8, player.x));
          player.safeY = p.y - player.h;
        }
      }
    }

    // Fall off bottom -> friendly respawn on last safe ledge
    if (player.y > H + 40) {
      player.x = player.safeX;
      player.y = player.safeY - 12;
      player.vx = 0;
      player.vy = 0;
      addFloatText(player.x + 16, player.y, '小心呀！', '#fb7185');
    }

    // Springs
    for (const s of level.springs) {
      if (
        player.x + player.w > s.x &&
        player.x < s.x + s.w &&
        player.y + player.h >= s.y &&
        player.y + player.h <= s.y + s.h + 14 &&
        player.vy >= 0
      ) {
        player.vy = -14.8;
        player.onGround = false;
        player.jumpsLeft = 1;
        playSound('spring');
        spawnBurst(s.x + s.w / 2, s.y, '#fbbf24', 10);
      }
    }

    // Coins
    for (const c of level.coins) {
      if (c.collected) continue;
      const dx = player.x + player.w / 2 - c.x;
      const dy = player.y + player.h / 2 - c.y;
      if (Math.hypot(dx, dy) < c.r + 18) {
        c.collected = true;
        awardCoins(10);
        playSound('coin');
        spawnBurst(c.x, c.y, '#fbbf24', 8);
        addFloatText(c.x, c.y - 10, '+10 🪙', '#fde047');
      }
    }

    // Enemies (math slimes)
    for (const en of level.enemies) {
      if (!en.alive) continue;
      en.x += en.vx;
      if (en.x < en.minX || en.x + en.w > en.maxX) en.vx *= -1;

      const hit =
        player.x + player.w - 4 > en.x &&
        player.x + 4 < en.x + en.w &&
        player.y + player.h > en.y &&
        player.y < en.y + en.h;

      if (hit) {
        if (player.vy > 0 && player.y + player.h - player.vy <= en.y + 14) {
          en.alive = false;
          player.vy = -9.5;
          awardCoins(20);
          playSound('stomp');
          spawnBurst(en.x + en.w / 2, en.y + en.h / 2, '#a855f7', 12);
          addFloatText(en.x, en.y - 10, '+20 踩扁！', '#e9d5ff');
          updateHUD();
        } else if (player.invuln === 0) {
          player.invuln = 45;
          player.vy = -6;
          player.vx = player.x < en.x ? -5 : 5;
          playSound('wrong');
          addFloatText(player.x, player.y - 8, '哎呀！', '#fb7185');
        }
      }
    }

    // Touching the Math Chest
    const ch = level.chest;
    const hitChest =
      player.x + player.w > ch.x &&
      player.x < ch.x + ch.w &&
      player.y + player.h > ch.y &&
      player.y < ch.y + ch.h;

    if (hitChest && !isSolved(currentLevel) && chestCooldown === 0) {
      chestCooldown = 45;
      openQuestionModal();
    }

    // Touching the Goal Flag (when solved!)
    const fl = level.flag;
    const hitFlag =
      player.x + player.w > fl.x &&
      player.x < fl.x + fl.w &&
      player.y + player.h > fl.y &&
      player.y < fl.y + fl.h;

    if (hitFlag && isSolved(currentLevel) && winCooldown === 0) {
      winCooldown = 60;
      advanceNextLevel();
    } else if (hitFlag && !isSolved(currentLevel) && chestCooldown === 0) {
      chestCooldown = 45;
      addFloatText(fl.x - 20, fl.y - 12, '請先打開📦寶箱答題！', '#fbbf24');
    }

    // Particles & floating texts
    particles = particles.filter(pt => {
      pt.x += pt.vx;
      pt.y += pt.vy;
      pt.vy += 0.15;
      pt.life--;
      return pt.life > 0;
    });
    floatTexts = floatTexts.filter(ft => {
      ft.y -= 0.7;
      ft.life--;
      return ft.life > 0;
    });
  }

  function advanceNextLevel() {
    if (currentLevel >= 30) {
      playSound('win');
      alert('🎉 恭喜你完成全部 30 關小六數學大冒險！太厲害了！');
      return;
    }
    if (teacherConfig.mode === 'paced' && currentLevel + 1 > teacherConfig.pacedQ) {
      addFloatText(player.x, player.y - 20, '等老師解鎖下一題喔！', '#38bdf8');
      return;
    }
    playSound('win');
    loadLevel(currentLevel + 1);
  }

  function renderCanvas() {
    if (!level || !player) return;
    if (MINI_ENGINE && miniState) {
      MINI_ENGINE.draw(ctx, W, H, miniState, student ? student.avatar : '🦊', isSolved(currentLevel));
      for (const pt of particles) {
        ctx.fillStyle = pt.color;
        ctx.globalAlpha = Math.max(0, pt.life / 40);
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      for (const ft of floatTexts) {
        ctx.font = 'bold 14px system-ui';
        ctx.textAlign = 'center';
        ctx.fillStyle = ft.color;
        ctx.globalAlpha = Math.max(0, ft.life / 45);
        ctx.fillText(ft.text, ft.x, ft.y);
      }
      ctx.globalAlpha = 1;
      return;
    }
    const wTheme = level.world;

    // Sky gradient
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, wTheme.bgTop);
    grad.addColorStop(1, wTheme.bgBot);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Decorative background elements
    if (wTheme.dark) {
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      for (let i = 0; i < 28; i++) {
        const sx = (i * 97 + currentLevel * 31) % W;
        const sy = (i * 53 + 20) % 260;
        const r = 1 + ((i + Math.floor(frameTick / 20)) % 2);
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      for (let i = 0; i < 4; i++) {
        const cx = ((i * 250 + frameTick * 0.25) % (W + 140)) - 70;
        const cy = 65 + (i % 2) * 45;
        ctx.beginPath();
        ctx.arc(cx, cy, 24, 0, Math.PI * 2);
        ctx.arc(cx + 22, cy - 8, 28, 0, Math.PI * 2);
        ctx.arc(cx + 46, cy, 22, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Subtle big stage watermark
    ctx.fillStyle = wTheme.dark ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.06)';
    ctx.font = 'bold 88px system-ui';
    ctx.textAlign = 'center';
    ctx.fillText(`STAGE ${currentLevel}`, W / 2, 160);

    // Platforms
    for (const p of level.platforms) {
      ctx.fillStyle = p.type === 'ground' ? wTheme.ground : wTheme.plat;
      ctx.beginPath();
      ctx.roundRect(p.x, p.y, p.w, p.h, 8);
      ctx.fill();

      // Top grass/icing cap
      ctx.fillStyle = wTheme.theme;
      ctx.beginPath();
      ctx.roundRect(p.x, p.y, p.w, 8, [8, 8, 2, 2]);
      ctx.fill();
    }

    // Springs
    for (const s of level.springs) {
      ctx.fillStyle = '#f43f5e';
      ctx.fillRect(s.x, s.y, s.w, 6);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(s.x + 6, s.y + 6, s.w - 12, s.h - 6);
    }

    // Coins
    for (const c of level.coins) {
      if (c.collected) continue;
      const bob = Math.sin(frameTick * 0.1 + c.x) * 3;
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(c.x, c.y + bob, c.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ca8a04';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#fef08a';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('$', c.x, c.y + bob + 4);
    }

    // Enemies
    for (const en of level.enemies) {
      if (!en.alive) continue;
      ctx.fillStyle = '#9333ea';
      ctx.beginPath();
      ctx.roundRect(en.x, en.y, en.w, en.h, [14, 14, 4, 4]);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(en.x + 9, en.y + 10, 3.5, 0, Math.PI * 2);
      ctx.arc(en.x + 19, en.y + 10, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(en.x + 9 + Math.sign(en.vx), en.y + 10, 1.6, 0, Math.PI * 2);
      ctx.arc(en.x + 19 + Math.sign(en.vx), en.y + 10, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }

    // Math Chest (?)
    const ch = level.chest;
    const solved = isSolved(currentLevel);
    ctx.save();
    if (!solved) {
      const glow = 0.5 + 0.5 * Math.sin(frameTick * 0.12);
      ctx.shadowColor = '#f59e0b';
      ctx.shadowBlur = 10 + glow * 10;
    }
    ctx.fillStyle = solved ? '#22c55e' : '#f59e0b';
    ctx.beginPath();
    ctx.roundRect(ch.x, ch.y, ch.w, ch.h, 8);
    ctx.fill();
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = '#fff';
    ctx.font = 'bold 24px system-ui';
    ctx.textAlign = 'center';
    ctx.fillText(solved ? '✓' : '?', ch.x + ch.w / 2, ch.y + 30);

    // Label above chest
    ctx.font = 'bold 12px system-ui';
    ctx.fillStyle = wTheme.dark ? '#fde68a' : '#0f172a';
    ctx.fillText(solved ? '已開啟！' : `第${currentLevel}題寶箱`, ch.x + ch.w / 2, ch.y - 8);

    // Goal Flag
    const fl = level.flag;
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(fl.x + 4, fl.y, 5, fl.h);
    ctx.fillStyle = solved ? '#22c55e' : '#94a3b8';
    ctx.beginPath();
    ctx.moveTo(fl.x + 9, fl.y + 4);
    ctx.lineTo(fl.x + 42, fl.y + 16);
    ctx.lineTo(fl.x + 9, fl.y + 28);
    ctx.closePath();
    ctx.fill();
    ctx.font = 'bold 11px system-ui';
    ctx.fillStyle = wTheme.dark ? '#f8fafc' : '#0f172a';
    ctx.fillText(solved ? '終點門 ▶' : '🔒 先答題', fl.x + 16, fl.y - 6);

    // Player (avatar inside cheerful capsule)
    ctx.save();
    if (player.invuln > 0 && Math.floor(frameTick / 4) % 2 === 0) {
      ctx.globalAlpha = 0.45;
    }
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.beginPath();
    ctx.roundRect(player.x, player.y, player.w, player.h, 12);
    ctx.fill();
    ctx.strokeStyle = '#4f46e5';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.font = '26px system-ui';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(student ? student.avatar : '🦊', player.x + player.w / 2, player.y + player.h / 2 + 2);
    ctx.restore();

    // Particles
    for (const pt of particles) {
      ctx.fillStyle = pt.color;
      ctx.globalAlpha = Math.max(0, pt.life / 40);
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Floating texts
    for (const ft of floatTexts) {
      ctx.font = 'bold 14px system-ui';
      ctx.textAlign = 'center';
      ctx.fillStyle = ft.color;
      ctx.globalAlpha = Math.max(0, ft.life / 45);
      ctx.fillText(ft.text, ft.x, ft.y);
    }
    ctx.globalAlpha = 1;
  }

  function gameLoop() {
    updatePhysics();
    renderCanvas();
    requestAnimationFrame(gameLoop);
  }

  // --- Question Modal (Fill-in-the-blank, NO MC options) ---
  function openQuestionModal() {
    const q = getQuestion(currentLevel);
    if (!q) return;
    modalOpen = true;
    keys.left = keys.right = keys.up = keys.down = keys.jump = keys.action = false;

    qBadge.textContent = `第 ${q.id} 題 / 30`;
    qTopic.textContent = q.topic;
    qZh.textContent = q.zh;
    qEn.textContent = q.en;
    qEn.classList.toggle('hidden', !showEnglish);
    qDiagram.innerHTML = q.svgId ? window.renderQuestionDiagram(q.svgId) : '';

    const solved = isSolved(q.id);
    qSolvedBadge.classList.toggle('hidden', !solved);
    nextStageBtn.classList.toggle('hidden', !solved);

    // Configure input type
    hintBox.classList.add('hidden');
    feedbackBox.classList.add('hidden');
    mcInputWrap.dataset.selected = '';

    if (q.inputType === 'mc') {
      answerPromptLabel.textContent = '🔘 請選出正確的答案（四選一）：';
      stdInputWrap.classList.add('hidden');
      dateInputWrap.classList.add('hidden');
      helperChips.classList.add('hidden');
      mcInputWrap.classList.remove('hidden');

      mcInputWrap.innerHTML = (q.options || []).map(opt => {
        const svgHtml = opt.svgOpt && window.renderOptionDiagram ? window.renderOptionDiagram(opt.svgOpt) : '';
        return `<button type="button" class="mc-btn" data-key="${opt.key}">
          <span class="mc-key">${opt.key}</span>
          <div style="flex:1;min-width:0;">
            ${svgHtml}
            <div style="font-weight:700;font-size:15px;color:#0f172a;">${opt.zh}</div>
            ${showEnglish && !opt.svgOpt ? `<div class="mc-en" style="font-size:12px;color:#64748b;margin-top:2px;">${opt.en}</div>` : ''}
          </div>
        </button>`;
      }).join('');
    } else if (q.inputType === 'date_md') {
      answerPromptLabel.textContent = '✏️ 請在空格填寫答案（計算題，無選項）：';
      mcInputWrap.classList.add('hidden');
      stdInputWrap.classList.add('hidden');
      dateInputWrap.classList.remove('hidden');
      dateMonth.value = '';
      dateDay.value = '';
      helperChips.classList.add('hidden');
      setTimeout(() => dateMonth.focus(), 80);
    } else {
      answerPromptLabel.textContent = '✏️ 請在空格填寫答案（計算題，無選項）：';
      mcInputWrap.classList.add('hidden');
      dateInputWrap.classList.add('hidden');
      stdInputWrap.classList.remove('hidden');
      ansInput.value = '';
      ansInput.placeholder = q.placeholder || '請填寫答案…';
      if (q.unit) {
        ansUnit.textContent = q.unit;
        ansUnit.classList.remove('hidden');
      } else {
        ansUnit.classList.add('hidden');
      }

      // Helper chips for fractions or algebra
      helperChips.innerHTML = '';
      if (q.inputType === 'fraction') {
        helperChips.classList.remove('hidden');
        helperChips.innerHTML = `
          <span style="font-size:12px;color:#64748b;font-weight:700;">快速輸入：</span>
          <button type="button" class="chip-btn" data-ins="/">/ (分數線)</button>
          <button type="button" class="chip-btn" data-ins=" ">空格 (帶分數，例: 3 13/25)</button>
        `;
      } else if (q.inputType === 'algebra') {
        helperChips.classList.remove('hidden');
        helperChips.innerHTML = `
          <span style="font-size:12px;color:#64748b;font-weight:700;">快速符號：</span>
          <button type="button" class="chip-btn" data-ins="Y">Y</button>
          <button type="button" class="chip-btn" data-ins="-">−</button>
          <button type="button" class="chip-btn" data-ins="+">+</button>
          <button type="button" class="chip-btn" data-ins="(">(</button>
          <button type="button" class="chip-btn" data-ins=")">)</button>
        `;
      } else {
        helperChips.classList.add('hidden');
      }

      setTimeout(() => ansInput.focus(), 80);
    }

    if (solved) {
      const rec = student.answers[q.id];
      const lastGood = rec && rec.history ? rec.history.find(h => h.correct) : null;
      if (lastGood) {
        if (q.inputType === 'mc') {
          mcInputWrap.dataset.selected = lastGood.value;
          const btn = mcInputWrap.querySelector(`.mc-btn[data-key="${lastGood.value}"]`);
          if (btn) btn.classList.add('selected');
        } else if (q.inputType !== 'date_md') {
          ansInput.value = lastGood.value;
        }
      }
      feedbackBox.className = 'feedback-box fb-ok';
      feedbackBox.innerHTML = `✅ 你已經通過這關了！<br><strong>解析：</strong>${q.explanation}`;
      feedbackBox.classList.remove('hidden');
    }

    qModal.classList.remove('hidden');
    syncStudentState('answering');
  }

  function closeQuestionModal() {
    if (!modalOpen) return;
    modalOpen = false;
    qModal.classList.add('hidden');
    syncStudentState(isSolved(currentLevel) ? 'platforming' : 'platforming');
  }

  mcInputWrap.addEventListener('click', e => {
    const btn = e.target.closest('.mc-btn');
    if (!btn) return;
    mcInputWrap.querySelectorAll('.mc-btn').forEach(b => b.classList.remove('selected'));
    btn.classList.add('selected');
    mcInputWrap.dataset.selected = btn.dataset.key;
  });

  helperChips.addEventListener('click', e => {
    const btn = e.target.closest('.chip-btn');
    if (!btn) return;
    const ins = btn.dataset.ins;
    const start = ansInput.selectionStart || ansInput.value.length;
    const end = ansInput.selectionEnd || ansInput.value.length;
    ansInput.value = ansInput.value.slice(0, start) + ins + ansInput.value.slice(end);
    ansInput.focus();
    ansInput.setSelectionRange(start + ins.length, start + ins.length);
  });

  hintBtn.addEventListener('click', () => {
    const q = getQuestion(currentLevel);
    if (!q) return;
    hintBox.textContent = `💡 提示：${q.hint}`;
    hintBox.classList.remove('hidden');
  });

  async function submitAnswer() {
    const q = getQuestion(currentLevel);
    if (!q || !student) return;

    let raw = '';
    if (q.inputType === 'mc') {
      raw = mcInputWrap.dataset.selected || '';
      if (!raw) {
        feedbackBox.className = 'feedback-box fb-err';
        feedbackBox.textContent = '請先點選 A、B、C 或 D 其中一個選項！';
        feedbackBox.classList.remove('hidden');
        return;
      }
    } else if (q.inputType === 'date_md') {
      const m = dateMonth.value.trim();
      const d = dateDay.value.trim();
      if (!m || !d) {
        feedbackBox.className = 'feedback-box fb-err';
        feedbackBox.textContent = '請同時填寫「月」和「日」喔！';
        feedbackBox.classList.remove('hidden');
        return;
      }
      raw = `${m}月${d}日`;
    } else {
      raw = ansInput.value.trim();
      if (!raw) {
        feedbackBox.className = 'feedback-box fb-err';
        feedbackBox.textContent = '請先在空格內填寫你的答案！';
        feedbackBox.classList.remove('hidden');
        ansInput.focus();
        return;
      }
    }

    submitAnsBtn.disabled = true;
    try {
      const data = await window.MQ_SYNC.submitAnswer({ id: student.id, paper: PAPER, qId: q.id, answer: raw });

      student = data.student;
      updateHUD();

      if (data.correct) {
        playSound('win');
        qSolvedBadge.classList.remove('hidden');
        nextStageBtn.classList.remove('hidden');
        feedbackBox.className = 'feedback-box fb-ok';
        feedbackBox.innerHTML = `🎉 <strong>${data.feedback}</strong><br>📖 解析：${data.explanation}`;
        feedbackBox.classList.remove('hidden');
        spawnBurst(level.chest.x + 22, level.chest.y, '#22c55e', 18);
      } else {
        playSound('wrong');
        qModalCard.classList.remove('shake');
        void qModalCard.offsetWidth;
        qModalCard.classList.add('shake');
        feedbackBox.className = 'feedback-box fb-err';
        feedbackBox.textContent = `❌ ${data.feedback}`;
        feedbackBox.classList.remove('hidden');
      }
    } catch (err) {
      feedbackBox.className = 'feedback-box fb-err';
      feedbackBox.textContent = (err && err.message) || '網路連線異常，請重試！';
      feedbackBox.classList.remove('hidden');
    } finally {
      submitAnsBtn.disabled = false;
    }
  }

  submitAnsBtn.addEventListener('click', submitAnswer);
  ansInput.addEventListener('keydown', e => {
    if (e.key === 'Enter') submitAnswer();
  });
  dateDay.addEventListener('keydown', e => {
    if (e.key === 'Enter') submitAnswer();
  });

  nextStageBtn.addEventListener('click', () => {
    closeQuestionModal();
    advanceNextLevel();
  });

  document.getElementById('closeModalBtn').addEventListener('click', closeQuestionModal);
  document.getElementById('openQuestionBtn').addEventListener('click', openQuestionModal);

  // --- Stage Map ---
  function openStageMap() {
    let html = '';
    for (const w of WORLDS) {
      html += `<div class="world-block">
        <div style="font-weight:800;font-size:15px;color:#0f172a;">世界 ${w.id}：${w.nameZh} <span style="color:#64748b;font-size:12px;">(${w.nameEn})</span></div>
        <div class="stage-grid-6">`;
      for (let qId = w.range[0]; qId <= w.range[1]; qId++) {
        const solved = isSolved(qId);
        const locked = teacherConfig.mode === 'paced' && qId > teacherConfig.pacedQ;
        const isCurr = qId === currentLevel;
        const cls = locked ? 'locked' : solved ? 'solved' : isCurr ? 'current' : '';
        const icon = locked ? '🔒' : solved ? '✓' : isCurr ? '🚩' : '';
        html += `<button type="button" class="stage-tile ${cls}" data-q="${qId}" ${locked ? 'disabled' : ''}>
          第 ${qId} 題 ${icon}
        </button>`;
      }
      html += `</div></div>`;
    }
    mapContent.innerHTML = html;
    mapModal.classList.remove('hidden');
  }

  mapContent.addEventListener('click', e => {
    const btn = e.target.closest('.stage-tile');
    if (!btn || btn.disabled) return;
    const qId = Number(btn.dataset.q);
    mapModal.classList.add('hidden');
    loadLevel(qId);
  });

  document.getElementById('mapBtn').addEventListener('click', openStageMap);
  document.getElementById('closeMapBtn').addEventListener('click', () => mapModal.classList.add('hidden'));

  // Language & Sound toggles
  document.getElementById('langBtn').addEventListener('click', e => {
    showEnglish = !showEnglish;
    e.target.textContent = showEnglish ? '中+英' : '純中文';
    if (modalOpen) qEn.classList.toggle('hidden', !showEnglish);
  });
  document.getElementById('soundBtn').addEventListener('click', e => {
    muted = !muted;
    e.target.textContent = muted ? '🔇' : '🔊';
  });
})();
