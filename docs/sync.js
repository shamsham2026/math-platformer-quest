(function (root) {
  'use strict';

  const params = new URLSearchParams(location.search);
  const ROOM = (params.get('room') || 'sham2026-p6').replace(/[^a-zA-Z0-9_-]/g, '');
  const CLOUD_BASE = 'https://math-quest-sync.mysham.workers.dev';

  let detectedMode = null; // 'server' | 'cloud'

  function normPaper(p) {
    return Math.max(1, Math.min(6, Number(p) || 1));
  }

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

  async function apiUrl(path) {
    const mode = await detectMode();
    const sep = path.includes('?') ? '&' : '?';
    if (mode === 'server') return path;
    return `${CLOUD_BASE}${path}${sep}room=${encodeURIComponent(ROOM)}`;
  }

  const API = {
    getMode: detectMode,

    async getInfo() {
      const u = await apiUrl('/api/info');
      const res = await fetch(u, { cache: 'no-store' });
      return res.json();
    },

    async joinStudent({ id, name, seatNo, avatar, paper }) {
      const u = await apiUrl('/api/student/join');
      const res = await fetch(u, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, name, seatNo, avatar, paper: normPaper(paper || 1) })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || '連線失敗');
      return data;
    },

    async updateStudentState({ id, paper, currentQ, status, coins }) {
      const u = await apiUrl('/api/student/state');
      await fetch(u, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, paper: normPaper(paper || 1), currentQ, status, coins })
      });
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
      if (!q) throw new Error('題目資料異常');
      const result = q.validate(answer);

      const u = await apiUrl('/api/student/answer');
      const res = await fetch(u, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, paper: pid, qId, answer, correct: result.correct })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || '提交失敗');

      return {
        correct: result.correct,
        feedback: result.feedback || (result.correct ? '答對了！魔法門已開啟！' : '差少少！再算一算或看看提示吧～'),
        explanation: result.correct ? q.explanation : null,
        student: data.student
      };
    },

    async connectStudentStream(studentId, onConfig) {
      const u = await apiUrl(`/api/student/stream?id=${encodeURIComponent(studentId)}`);
      const sse = new EventSource(u);
      sse.addEventListener('config', e => {
        try { onConfig(JSON.parse(e.data)); } catch (_) {}
      });
      return sse;
    },

    async connectTeacherStream(handlers) {
      const mode = await detectMode();
      const u = await apiUrl('/api/teacher/stream');
      const es = new EventSource(u);
      es.onopen = handlers.onOpen;
      es.onerror = handlers.onError;
      es.addEventListener('snapshot', e => handlers.onSnapshot(JSON.parse(e.data)));
      es.addEventListener('student_update', e => handlers.onStudentUpdate(JSON.parse(e.data)));
      es.addEventListener('activity', e => handlers.onActivity(JSON.parse(e.data)));
      es.addEventListener('config', e => handlers.onConfig(JSON.parse(e.data)));

      // Backup snapshot poll every 10s in cloud mode in case school proxy drops idle SSE
      let pollId = null;
      if (mode === 'cloud') {
        pollId = setInterval(async () => {
          try {
            const stateUrl = await apiUrl('/api/teacher/state');
            const r = await fetch(stateUrl, { cache: 'no-store' });
            if (r.ok) {
              const snap = await r.json();
              handlers.onSnapshot(snap);
            }
          } catch (_) {}
        }, 10000);
      }

      return {
        mode,
        close: () => {
          es.close();
          if (pollId) clearInterval(pollId);
        }
      };
    },

    async sendTeacherControl(payload) {
      const out = Object.assign({}, payload);
      if (out.action === 'broadcast_hint' && out.qId && !out.text) {
        const pid = normPaper(out.paper || 1);
        const q = root.MATH_QUESTIONS.getQuestion(Number(out.qId), pid);
        if (q) out.text = q.hint;
      }
      const u = await apiUrl('/api/teacher/control');
      const res = await fetch(u, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(out)
      });
      return res.json();
    }
  };

  root.MQ_SYNC = API;
}(typeof window !== 'undefined' ? window : globalThis));
