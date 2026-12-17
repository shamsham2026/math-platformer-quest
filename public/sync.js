(function (root) {
  'use strict';

  const params = new URLSearchParams(location.search);
  const ROOM = (params.get('room') || 'sham2026-p6').replace(/[^a-zA-Z0-9_-]/g, '');
  const INIT_PAPER = params.get('paper') ? Math.max(1, Math.min(6, Number(params.get('paper')) || 1)) : null;
  const DATA_TOPIC = `mq-data-${ROOM}-hub-v1`;
  const CTRL_TOPIC = `mq-ctrl-${ROOM}-hub-v1`;
  const STU_KEY = `mq_cloud_hub_${ROOM}`;
  const NTFY_BASE = 'https://ntfy.sh';

  function normPaper(p) {
    return Math.max(1, Math.min(6, Number(p) || 1));
  }

  function ensurePaperRec(student, p) {
    const pid = normPaper(p);
    if (!student.papers) student.papers = {};
    if (!student.papers[pid]) {
      student.papers[pid] = { currentQ: 1, status: 'platforming', coins: 0, score: 0, answers: {} };
    }
    return student.papers[pid];
  }

  function recomputeTotals(student) {
    const ps = Object.values(student.papers || {});
    student.score = ps.reduce((sum, x) => sum + (x.score || 0), 0);
    student.coins = ps.reduce((sum, x) => sum + (x.coins || 0), 0);
  }

  let detectedMode = null; // 'server' | 'cloud'

  async function detectMode() {
    if (detectedMode) return detectedMode;
    if (location.hostname.endsWith('.github.io') || location.hostname.endsWith('.vercel.app') || location.protocol === 'file:') {
      detectedMode = 'cloud';
      return detectedMode;
    }
    try {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 1600);
      const res = await fetch('/api/info', { signal: ctrl.signal, cache: 'no-store' });
      clearTimeout(t);
      const ct = res.headers.get('content-type') || '';
      if (res.ok && ct.includes('application/json')) {
        detectedMode = 'server';
        return detectedMode;
      }
    } catch (_) {}
    detectedMode = 'cloud';
    return detectedMode;
  }

  async function ntfyPost(topic, obj) {
    const msg = encodeURIComponent(JSON.stringify(obj));
    await fetch(`${NTFY_BASE}/${topic}/publish?message=${msg}`, {
      mode: 'no-cors',
      referrerPolicy: 'no-referrer'
    });
  }

  // Local student record in cloud mode
  function loadLocalStudent() {
    try {
      return JSON.parse(sessionStorage.getItem(STU_KEY) || 'null');
    } catch (_) {
      return null;
    }
  }
  function saveLocalStudent(s) {
    try {
      sessionStorage.setItem(STU_KEY, JSON.stringify(s));
    } catch (_) {}
  }

  async function fetchLatestConfig() {
    try {
      const res = await fetch(`${NTFY_BASE}/${CTRL_TOPIC}/json?poll=1&since=6h`, { cache: 'no-store' });
      const text = await res.text();
      let cfg = { mode: 'free', pacedQ: 1, paused: false, assignedPaper: null, hintBroadcast: null };
      let resetAt = 0;
      for (const line of text.split('\n')) {
        if (!line.trim()) continue;
        try {
          const ev = JSON.parse(line);
          if (ev.event === 'message' && ev.message) {
            const p = JSON.parse(ev.message);
            if (p.teacherConfig) cfg = Object.assign({ mode: 'free', pacedQ: 1, paused: false, assignedPaper: null, hintBroadcast: null }, p.teacherConfig);
            if (p.resetAt) resetAt = Math.max(resetAt, p.resetAt);
          }
        } catch (_) {}
      }
      return { cfg, resetAt };
    } catch (_) {
      return { cfg: { mode: 'free', pacedQ: 1, paused: false, assignedPaper: null, hintBroadcast: null }, resetAt: 0 };
    }
  }

  const API = {
    INIT_PAPER,
    getMode: detectMode,

    async getInfo() {
      const mode = await detectMode();
      if (mode === 'server') {
        const res = await fetch('/api/info');
        return res.json();
      }
      return { mode: 'cloud', room: ROOM, ips: [], port: '' };
    },

    async joinStudent({ id, name, seatNo, avatar, paper }) {
      const mode = await detectMode();
      if (mode === 'server') {
        const res = await fetch('/api/student/join', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id, name, seatNo, avatar, paper })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || '連線失敗');
        return data;
      }

      let student = loadLocalStudent();
      const now = Date.now();
      const activeP = normPaper(paper || INIT_PAPER || 1);
      if (!student || (name && student.name !== name)) {
        student = {
          id: id || ('stu_' + Math.random().toString(36).slice(2, 10)),
          name,
          seatNo,
          avatar: avatar || '🦊',
          joinedAt: now,
          lastActiveAt: now,
          activePaper: activeP,
          currentQ: 1,
          status: 'platforming',
          coins: 0,
          score: 0,
          papers: {}
        };
      } else {
        student.avatar = avatar || student.avatar;
        if (paper) student.activePaper = activeP;
        student.lastActiveAt = now;
      }
      ensurePaperRec(student, student.activePaper || 1);
      recomputeTotals(student);
      saveLocalStudent(student);
      const { cfg } = await fetchLatestConfig();
      const slimStudent = {
        id: student.id,
        name: student.name,
        seatNo: student.seatNo,
        avatar: student.avatar,
        activePaper: student.activePaper,
        currentQ: student.currentQ,
        status: student.status,
        joinedAt: student.joinedAt,
        lastActiveAt: student.lastActiveAt
      };
      ntfyPost(DATA_TOPIC, { eventType: 'join', at: now, student: slimStudent }).catch(() => {});
      return { student, teacherConfig: cfg };
    },

    async updateStudentState({ id, paper, currentQ, status, coins }) {
      const pid = normPaper(paper || 1);
      const mode = await detectMode();
      if (mode === 'server') {
        await fetch('/api/student/state', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id, paper: pid, currentQ, status, coins })
        });
        return;
      }

      const student = loadLocalStudent();
      if (!student) return;
      const pr = ensurePaperRec(student, pid);
      const prevQ = pr.currentQ;
      const prevStatus = pr.status;
      student.activePaper = pid;
      if (typeof currentQ === 'number') {
        pr.currentQ = currentQ;
        student.currentQ = currentQ;
      }
      if (typeof status === 'string') {
        pr.status = status;
        student.status = status;
      }
      if (typeof coins === 'number') {
        pr.coins = Math.max(pr.coins || 0, coins);
      }
      recomputeTotals(student);
      student.lastActiveAt = Date.now();
      saveLocalStudent(student);

      if (prevStatus !== pr.status || prevQ !== pr.currentQ) {
        ntfyPost(DATA_TOPIC, {
          eventType: 'state',
          at: student.lastActiveAt,
          id: student.id,
          name: student.name,
          seatNo: student.seatNo,
          avatar: student.avatar,
          paper: pid,
          currentQ: pr.currentQ,
          status: pr.status,
          paperCoins: pr.coins,
          coins: student.coins,
          openedChest: status === 'answering' && (prevStatus !== 'answering' || prevQ !== pr.currentQ)
        }).catch(() => {});
      }
    },

    async submitAnswer({ id, paper, qId, answer }) {
      const pid = normPaper(paper || 1);
      const mode = await detectMode();
      if (mode === 'server') {
        const res = await fetch('/api/student/answer', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id, paper: pid, qId, answer })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || '提交失敗');
        return data;
      }

      const q = root.MATH_QUESTIONS.getQuestion(qId, pid);
      const student = loadLocalStudent();
      if (!q || !student) throw new Error('資料異常，請重新整理頁面');

      const { cfg } = await fetchLatestConfig();
      if (cfg.mode === 'paced' && qId > cfg.pacedQ) {
        throw new Error(`老師目前同步鎖定在第 ${cfg.pacedQ} 題，請等老師解鎖下一題！`);
      }

      const pr = ensurePaperRec(student, pid);
      student.activePaper = pid;
      const result = q.validate(answer);
      const now = Date.now();
      student.lastActiveAt = now;
      if (!pr.answers[qId]) {
        pr.answers[qId] = { solved: false, attempts: 0, firstTry: false, solvedAt: null, history: [] };
      }
      const rec = pr.answers[qId];
      rec.attempts += 1;
      rec.history.push({ value: answer, correct: result.correct, at: now });

      if (result.correct) {
        if (!rec.solved) {
          rec.solved = true;
          rec.solvedAt = now;
          rec.firstTry = rec.attempts === 1;
          pr.score = (pr.score || 0) + (rec.firstTry ? 100 : Math.max(40, 100 - (rec.attempts - 1) * 15));
        }
        const solvedCount = Object.values(pr.answers).filter(a => a.solved).length;
        pr.status = solvedCount >= 30 ? 'completed' : 'platforming';
      } else {
        pr.status = 'answering';
      }
      student.status = pr.status;
      student.currentQ = pr.currentQ;
      recomputeTotals(student);
      saveLocalStudent(student);

      ntfyPost(DATA_TOPIC, {
        eventType: 'answer',
        at: now,
        id: student.id,
        name: student.name,
        seatNo: student.seatNo,
        avatar: student.avatar,
        paper: pid,
        qId,
        rawAnswer: answer,
        correct: result.correct,
        rec,
        paperScore: pr.score,
        score: student.score,
        status: pr.status
      }).catch(() => {});

      return {
        correct: result.correct,
        feedback: result.feedback || (result.correct ? '答對了！魔法門已開啟！' : '差少少！再算一算或看看提示吧～'),
        explanation: result.correct ? q.explanation : null,
        student
      };
    },

    async connectStudentStream(studentId, onConfig) {
      const mode = await detectMode();
      if (mode === 'server') {
        const sse = new EventSource(`/api/student/stream?id=${encodeURIComponent(studentId)}`);
        sse.addEventListener('config', e => {
          try { onConfig(JSON.parse(e.data)); } catch (_) {}
        });
        return sse;
      }

      const sse = new EventSource(`${NTFY_BASE}/${CTRL_TOPIC}/sse?since=2h`);
      sse.onmessage = e => {
        try {
          const ev = JSON.parse(e.data);
          if (ev.event === 'message' && ev.message) {
            const p = JSON.parse(ev.message);
            if (p.teacherConfig) onConfig(p.teacherConfig);
          }
        } catch (_) {}
      };
      return sse;
    },

    async connectTeacherStream(handlers) {
      const mode = await detectMode();
      if (mode === 'server') {
        const es = new EventSource('/api/teacher/stream');
        es.onopen = handlers.onOpen;
        es.onerror = handlers.onError;
        es.addEventListener('snapshot', e => handlers.onSnapshot(JSON.parse(e.data)));
        es.addEventListener('student_update', e => handlers.onStudentUpdate(JSON.parse(e.data)));
        es.addEventListener('activity', e => handlers.onActivity(JSON.parse(e.data)));
        es.addEventListener('config', e => handlers.onConfig(JSON.parse(e.data)));
        return { mode: 'server', close: () => es.close() };
      }

      // Cloud SSE mode (ntfy.sh)
      const students = {};
      const activity = [];
      let teacherConfig = { mode: 'free', pacedQ: 1, paused: false, assignedPaper: null, hintBroadcast: null };
      let resetCutoff = 0;

      const { cfg, resetAt } = await fetchLatestConfig();
      teacherConfig = cfg;
      resetCutoff = resetAt || 0;

      handlers.onSnapshot({
        students: [],
        teacherConfig,
        activityLog: [],
        serverInfo: { mode: 'cloud', room: ROOM, ips: [], port: '' }
      });

      function ensureStudent(p) {
        if (!students[p.id]) {
          students[p.id] = {
            id: p.id,
            name: p.name || '同學',
            seatNo: p.seatNo || '',
            avatar: p.avatar || '🦊',
            joinedAt: p.at,
            lastActiveAt: p.at,
            activePaper: normPaper(p.paper || 1),
            currentQ: 1,
            status: 'platforming',
            coins: 0,
            score: 0,
            papers: {}
          };
        }
        return students[p.id];
      }

      function applyDataMsg(p) {
        if (!p || !p.at || p.at <= resetCutoff) return;
        if (p.eventType === 'join' && p.student) {
          const s = p.student;
          const cur = students[s.id];
          if (cur) {
            const mergedPapers = Object.assign({}, cur.papers || {}, s.papers || {});
            students[s.id] = Object.assign(cur, s, { papers: mergedPapers });
          } else {
            students[s.id] = s;
          }
          ensurePaperRec(students[s.id], students[s.id].activePaper || 1);
          handlers.onStudentUpdate(students[s.id]);
          handlers.onActivity({ id: 'a_' + p.at + Math.random(), at: p.at, type: 'join', studentName: s.name, avatar: s.avatar, detail: '加入了數學冒險大廳！' });
        } else if (p.eventType === 'state') {
          const s = ensureStudent(p);
          const pid = normPaper(p.paper || s.activePaper || 1);
          const pr = ensurePaperRec(s, pid);
          s.activePaper = pid;
          pr.currentQ = p.currentQ || pr.currentQ;
          pr.status = p.status || pr.status;
          if (typeof p.paperCoins === 'number') pr.coins = Math.max(pr.coins || 0, p.paperCoins);
          s.currentQ = pr.currentQ;
          s.status = pr.status;
          recomputeTotals(s);
          s.lastActiveAt = Math.max(s.lastActiveAt || 0, p.at);
          handlers.onStudentUpdate(s);
          if (p.openedChest) {
            handlers.onActivity({ id: 'a_' + p.at + Math.random(), at: p.at, type: 'open', studentName: s.name, avatar: s.avatar, detail: `[試卷${pid}] 開啟第 ${pr.currentQ} 題寶箱` });
          }
        } else if (p.eventType === 'answer') {
          const s = ensureStudent(p);
          const pid = normPaper(p.paper || s.activePaper || 1);
          const pr = ensurePaperRec(s, pid);
          s.activePaper = pid;
          s.lastActiveAt = Math.max(s.lastActiveAt || 0, p.at);
          if (p.rec) pr.answers[p.qId] = p.rec;
          if (typeof p.paperScore === 'number') pr.score = Math.max(pr.score || 0, p.paperScore);
          pr.status = p.status || pr.status;
          s.status = pr.status;
          recomputeTotals(s);
          handlers.onStudentUpdate(s);
          handlers.onActivity({
            id: 'a_' + p.at + Math.random(),
            at: p.at,
            type: p.correct ? 'correct' : 'wrong',
            studentName: s.name,
            avatar: s.avatar,
            detail: p.correct
              ? `[試卷${pid} Q${p.qId}] 答對了！「${p.rawAnswer}」${p.rec && p.rec.firstTry ? ' (一次過 ⭐)' : ` (第 ${p.rec ? p.rec.attempts : 1} 次)`}`
              : `[試卷${pid} Q${p.qId}] 填了「${p.rawAnswer}」（未正確 · 第 ${p.rec ? p.rec.attempts : 1} 次）`
          });
        }
      }

      const esData = new EventSource(`${NTFY_BASE}/${DATA_TOPIC}/sse?since=6h`);
      esData.onopen = handlers.onOpen;
      esData.onerror = handlers.onError;
      esData.onmessage = e => {
        try {
          const ev = JSON.parse(e.data);
          if (ev.event === 'message' && ev.message) {
            applyDataMsg(JSON.parse(ev.message));
          }
        } catch (_) {}
      };

      const esCtrl = new EventSource(`${NTFY_BASE}/${CTRL_TOPIC}/sse?since=10m`);
      esCtrl.onmessage = e => {
        try {
          const ev = JSON.parse(e.data);
          if (ev.event === 'message' && ev.message) {
            const p = JSON.parse(ev.message);
            if (p.resetAt && p.resetAt > resetCutoff) {
              resetCutoff = p.resetAt;
              Object.keys(students).forEach(k => delete students[k]);
              activity.length = 0;
              handlers.onSnapshot({ students: [], teacherConfig: p.teacherConfig || teacherConfig, activityLog: [] });
            }
            if (p.teacherConfig) {
              teacherConfig = p.teacherConfig;
              handlers.onConfig(teacherConfig);
            }
          }
        } catch (_) {}
      };

      // Save current config getter for sendTeacherControl
      API._cloudConfigRef = () => teacherConfig;
      API._cloudSetConfig = cfgObj => { teacherConfig = cfgObj; };
      API._cloudResetCutoff = ts => {
        resetCutoff = ts;
        Object.keys(students).forEach(k => delete students[k]);
        handlers.onSnapshot({ students: [], teacherConfig, activityLog: [] });
      };

      return { mode: 'cloud', close: () => { esData.close(); esCtrl.close(); } };
    },

    async sendTeacherControl(payload) {
      const mode = await detectMode();
      if (mode === 'server') {
        const res = await fetch('/api/teacher/control', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        return res.json();
      }

      const cur = (API._cloudConfigRef && API._cloudConfigRef()) || { mode: 'free', pacedQ: 1, paused: false, assignedPaper: null, hintBroadcast: null };
      let next = Object.assign({}, cur);
      let resetAt = null;
      if (payload.action === 'set_mode') {
        next.mode = payload.mode === 'paced' ? 'paced' : 'free';
        if (typeof payload.pacedQ === 'number') next.pacedQ = Math.max(1, Math.min(30, payload.pacedQ));
      } else if (payload.action === 'set_paced_q') {
        next.pacedQ = Math.max(1, Math.min(30, Number(payload.pacedQ) || 1));
      } else if (payload.action === 'set_assigned_paper') {
        next.assignedPaper = payload.assignedPaper ? normPaper(payload.assignedPaper) : null;
      } else if (payload.action === 'toggle_pause') {
        next.paused = Boolean(payload.paused);
      } else if (payload.action === 'broadcast_hint') {
        const pid = normPaper(payload.paper || 1);
        const q = root.MATH_QUESTIONS.getQuestion(Number(payload.qId), pid);
        next.hintBroadcast = q ? { paper: pid, qId: q.id, text: payload.text || q.hint, at: Date.now() } : null;
      } else if (payload.action === 'clear_hint') {
        next.hintBroadcast = null;
      } else if (payload.action === 'reset_session') {
        next = { mode: 'free', pacedQ: 1, paused: false, assignedPaper: null, hintBroadcast: null };
        resetAt = Date.now();
        if (API._cloudResetCutoff) API._cloudResetCutoff(resetAt);
      }

      if (API._cloudSetConfig) API._cloudSetConfig(next);
      await ntfyPost(CTRL_TOPIC, { eventType: 'config', teacherConfig: next, resetAt });
      return { ok: true, teacherConfig: next };
    }
  };

  root.MQ_SYNC = API;
}(typeof window !== 'undefined' ? window : globalThis));
