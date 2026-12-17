(function (root) {
  'use strict';

  const params = new URLSearchParams(location.search);
  const ROOM = (params.get('room') || 'sham2026-p6').replace(/[^a-zA-Z0-9_-]/g, '');
  const PAPER = Math.max(1, Math.min(6, Number(params.get('paper')) || 1));
  const DATA_TOPIC = `mq-data-${ROOM}-p${PAPER}-v1`;
  const CTRL_TOPIC = `mq-ctrl-${ROOM}-p${PAPER}-v1`;
  const STU_KEY = `mq_cloud_stu_p${PAPER}`;
  const NTFY_BASE = 'https://ntfy.sh';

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
    await fetch(`${NTFY_BASE}/${topic}`, {
      method: 'POST',
      body: JSON.stringify(obj)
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
      let cfg = { mode: 'free', pacedQ: 1, paused: false, hintBroadcast: null };
      let resetAt = 0;
      for (const line of text.split('\n')) {
        if (!line.trim()) continue;
        try {
          const ev = JSON.parse(line);
          if (ev.event === 'message' && ev.message) {
            const p = JSON.parse(ev.message);
            if (p.teacherConfig) cfg = p.teacherConfig;
            if (p.resetAt) resetAt = Math.max(resetAt, p.resetAt);
          }
        } catch (_) {}
      }
      return { cfg, resetAt };
    } catch (_) {
      return { cfg: { mode: 'free', pacedQ: 1, paused: false, hintBroadcast: null }, resetAt: 0 };
    }
  }

  const API = {
    PAPER,
    getMode: detectMode,

    async getInfo() {
      const mode = await detectMode();
      if (mode === 'server') {
        const res = await fetch(`/api/info?paper=${PAPER}`);
        return res.json();
      }
      return { mode: 'cloud', room: ROOM, paper: PAPER, ips: [], port: '' };
    },

    async joinStudent({ id, name, seatNo, avatar }) {
      const mode = await detectMode();
      if (mode === 'server') {
        const res = await fetch(`/api/student/join?paper=${PAPER}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id, name, seatNo, avatar, paper: PAPER })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || '連線失敗');
        return data;
      }

      let student = loadLocalStudent();
      const now = Date.now();
      if (!student || (name && student.name !== name)) {
        student = {
          id: id || ('stu_' + Math.random().toString(36).slice(2, 10)),
          name,
          seatNo,
          avatar: avatar || '🦊',
          joinedAt: now,
          lastActiveAt: now,
          currentQ: 1,
          status: 'platforming',
          coins: 0,
          score: 0,
          answers: {}
        };
      } else {
        student.avatar = avatar || student.avatar;
        student.lastActiveAt = now;
      }
      saveLocalStudent(student);
      const { cfg } = await fetchLatestConfig();
      ntfyPost(DATA_TOPIC, { eventType: 'join', at: now, student }).catch(() => {});
      return { student, teacherConfig: cfg };
    },

    async updateStudentState({ id, currentQ, status, coins }) {
      const mode = await detectMode();
      if (mode === 'server') {
        await fetch(`/api/student/state?paper=${PAPER}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id, currentQ, status, coins, paper: PAPER })
        });
        return;
      }

      const student = loadLocalStudent();
      if (!student) return;
      const prevQ = student.currentQ;
      const prevStatus = student.status;
      if (typeof currentQ === 'number') student.currentQ = currentQ;
      if (typeof status === 'string') student.status = status;
      if (typeof coins === 'number') student.coins = Math.max(student.coins || 0, coins);
      student.lastActiveAt = Date.now();
      saveLocalStudent(student);

      ntfyPost(DATA_TOPIC, {
        eventType: 'state',
        at: student.lastActiveAt,
        id: student.id,
        name: student.name,
        seatNo: student.seatNo,
        avatar: student.avatar,
        currentQ: student.currentQ,
        status: student.status,
        coins: student.coins,
        openedChest: status === 'answering' && (prevStatus !== 'answering' || prevQ !== student.currentQ)
      }).catch(() => {});
    },

    async submitAnswer({ id, qId, answer }) {
      const mode = await detectMode();
      if (mode === 'server') {
        const res = await fetch(`/api/student/answer?paper=${PAPER}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id, qId, answer, paper: PAPER })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || '提交失敗');
        return data;
      }

      const q = root.MATH_QUESTIONS.getQuestion(qId, PAPER);
      const student = loadLocalStudent();
      if (!q || !student) throw new Error('資料異常，請重新整理頁面');

      const { cfg } = await fetchLatestConfig();
      if (cfg.mode === 'paced' && qId > cfg.pacedQ) {
        throw new Error(`老師目前同步鎖定在第 ${cfg.pacedQ} 題，請等老師解鎖下一題！`);
      }

      const result = q.validate(answer);
      const now = Date.now();
      student.lastActiveAt = now;
      if (!student.answers[qId]) {
        student.answers[qId] = { solved: false, attempts: 0, firstTry: false, solvedAt: null, history: [] };
      }
      const rec = student.answers[qId];
      rec.attempts += 1;
      rec.history.push({ value: answer, correct: result.correct, at: now });

      if (result.correct) {
        if (!rec.solved) {
          rec.solved = true;
          rec.solvedAt = now;
          rec.firstTry = rec.attempts === 1;
          student.score = (student.score || 0) + (rec.firstTry ? 100 : Math.max(40, 100 - (rec.attempts - 1) * 15));
        }
        const solvedCount = Object.values(student.answers).filter(a => a.solved).length;
        student.status = solvedCount >= 30 ? 'completed' : 'platforming';
      } else {
        student.status = 'answering';
      }
      saveLocalStudent(student);

      ntfyPost(DATA_TOPIC, {
        eventType: 'answer',
        at: now,
        id: student.id,
        name: student.name,
        seatNo: student.seatNo,
        avatar: student.avatar,
        qId,
        rawAnswer: answer,
        correct: result.correct,
        rec,
        score: student.score,
        status: student.status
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
        const sse = new EventSource(`/api/student/stream?id=${encodeURIComponent(studentId)}&paper=${PAPER}`);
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
        const es = new EventSource(`/api/teacher/stream?paper=${PAPER}`);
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
      let teacherConfig = { mode: 'free', pacedQ: 1, paused: false, hintBroadcast: null };
      let resetCutoff = 0;

      const { cfg, resetAt } = await fetchLatestConfig();
      teacherConfig = cfg;
      resetCutoff = resetAt || 0;

      handlers.onSnapshot({
        students: [],
        teacherConfig,
        activityLog: [],
        serverInfo: { mode: 'cloud', room: ROOM, paper: PAPER, ips: [], port: '' }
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
            currentQ: 1,
            status: 'platforming',
            coins: 0,
            score: 0,
            answers: {}
          };
        }
        return students[p.id];
      }

      function applyDataMsg(p) {
        if (!p || !p.at || p.at <= resetCutoff) return;
        if (p.eventType === 'join' && p.student) {
          const s = p.student;
          const cur = students[s.id];
          students[s.id] = cur ? Object.assign(cur, s, { answers: Object.assign({}, cur.answers, s.answers) }) : s;
          handlers.onStudentUpdate(students[s.id]);
          handlers.onActivity({ id: 'a_' + p.at + Math.random(), at: p.at, type: 'join', studentName: s.name, avatar: s.avatar, detail: '加入了數學冒險！' });
        } else if (p.eventType === 'state') {
          const s = ensureStudent(p);
          s.currentQ = p.currentQ || s.currentQ;
          s.status = p.status || s.status;
          s.coins = Math.max(s.coins || 0, p.coins || 0);
          s.lastActiveAt = Math.max(s.lastActiveAt || 0, p.at);
          handlers.onStudentUpdate(s);
          if (p.openedChest) {
            handlers.onActivity({ id: 'a_' + p.at + Math.random(), at: p.at, type: 'open', studentName: s.name, avatar: s.avatar, detail: `開啟了第 ${s.currentQ} 題寶箱` });
          }
        } else if (p.eventType === 'answer') {
          const s = ensureStudent(p);
          s.lastActiveAt = Math.max(s.lastActiveAt || 0, p.at);
          s.score = Math.max(s.score || 0, p.score || 0);
          s.status = p.status || s.status;
          if (p.rec) s.answers[p.qId] = p.rec;
          handlers.onStudentUpdate(s);
          handlers.onActivity({
            id: 'a_' + p.at + Math.random(),
            at: p.at,
            type: p.correct ? 'correct' : 'wrong',
            studentName: s.name,
            avatar: s.avatar,
            detail: p.correct
              ? `第 ${p.qId} 題答對了！「${p.rawAnswer}」${p.rec && p.rec.firstTry ? ' (一次過 ⭐)' : ` (第 ${p.rec ? p.rec.attempts : 1} 次)`}`
              : `第 ${p.qId} 題填了「${p.rawAnswer}」（未正確 · 第 ${p.rec ? p.rec.attempts : 1} 次）`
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
        const res = await fetch(`/api/teacher/control?paper=${PAPER}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(Object.assign({}, payload, { paper: PAPER }))
        });
        return res.json();
      }

      const cur = (API._cloudConfigRef && API._cloudConfigRef()) || { mode: 'free', pacedQ: 1, paused: false, hintBroadcast: null };
      let next = Object.assign({}, cur);
      let resetAt = null;
      if (payload.action === 'set_mode') {
        next.mode = payload.mode === 'paced' ? 'paced' : 'free';
        if (typeof payload.pacedQ === 'number') next.pacedQ = Math.max(1, Math.min(30, payload.pacedQ));
      } else if (payload.action === 'set_paced_q') {
        next.pacedQ = Math.max(1, Math.min(30, Number(payload.pacedQ) || 1));
      } else if (payload.action === 'toggle_pause') {
        next.paused = Boolean(payload.paused);
      } else if (payload.action === 'broadcast_hint') {
        const q = root.MATH_QUESTIONS.getQuestion(Number(payload.qId), PAPER);
        next.hintBroadcast = q ? { qId: q.id, text: payload.text || q.hint, at: Date.now() } : null;
      } else if (payload.action === 'clear_hint') {
        next.hintBroadcast = null;
      } else if (payload.action === 'reset_session') {
        next = { mode: 'free', pacedQ: 1, paused: false, hintBroadcast: null };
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
