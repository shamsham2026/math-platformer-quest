const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');
const { URL } = require('url');
const { QUESTIONS, getQuestion } = require('./public/questions.js');

const PORT = Number(process.env.PORT || 3030);
const PUBLIC_DIR = path.join(__dirname, 'public');
const DATA_DIR = path.join(__dirname, 'data');
const SAVE_FILE = path.join(DATA_DIR, 'session.json');

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon'
};

function createEmptyPaperState() {
  return {
    students: {},
    teacherConfig: {
      mode: 'free', // 'free' | 'paced'
      pacedQ: 1,
      paused: false,
      hintBroadcast: null
    },
    activityLog: []
  };
}

function normPaper(p) {
  const n = Number(p) || 1;
  return Math.max(1, Math.min(6, Math.floor(n)));
}

// In-memory state keyed by paperId (1..6)
let papersState = {};
for (let p = 1; p <= 6; p++) papersState[p] = createEmptyPaperState();

function getPaperState(p) {
  const id = normPaper(p);
  if (!papersState[id]) papersState[id] = createEmptyPaperState();
  return papersState[id];
}

function loadSession() {
  try {
    if (fs.existsSync(SAVE_FILE)) {
      const raw = JSON.parse(fs.readFileSync(SAVE_FILE, 'utf8'));
      if (raw && typeof raw === 'object') {
        if (raw.papers) {
          for (const k of Object.keys(raw.papers)) {
            const id = normPaper(k);
            const ps = raw.papers[k] || {};
            papersState[id] = {
              students: ps.students || {},
              teacherConfig: Object.assign(createEmptyPaperState().teacherConfig, ps.teacherConfig || {}),
              activityLog: Array.isArray(ps.activityLog) ? ps.activityLog : []
            };
          }
        } else {
          // Legacy single-paper migration into Paper 1
          papersState[1] = {
            students: raw.students || {},
            teacherConfig: Object.assign(createEmptyPaperState().teacherConfig, raw.teacherConfig || {}),
            activityLog: Array.isArray(raw.activityLog) ? raw.activityLog : []
          };
        }
      }
    }
  } catch (err) {
    console.warn('Failed to load saved session:', err.message);
  }
}

let saveTimer = null;
function scheduleSave() {
  if (saveTimer) return;
  saveTimer = setTimeout(() => {
    saveTimer = null;
    try {
      fs.writeFileSync(SAVE_FILE, JSON.stringify({ papers: papersState }, null, 2), 'utf8');
    } catch (err) {
      console.warn('Failed to save session:', err.message);
    }
  }, 400);
}

loadSession();

// SSE clients per paperId
const teacherClientsByPaper = new Map(); // paperId -> Set(res)
const studentClientsByPaper = new Map(); // paperId -> Map(studentId -> Set(res))

function getTeacherClients(p) {
  const id = normPaper(p);
  if (!teacherClientsByPaper.has(id)) teacherClientsByPaper.set(id, new Set());
  return teacherClientsByPaper.get(id);
}

function getStudentClients(p) {
  const id = normPaper(p);
  if (!studentClientsByPaper.has(id)) studentClientsByPaper.set(id, new Map());
  return studentClientsByPaper.get(id);
}

function sendSSE(res, event, data) {
  try {
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  } catch (_) {}
}

function broadcastTeacher(paperId, event, data) {
  for (const res of getTeacherClients(paperId)) {
    sendSSE(res, event, data);
  }
}

function broadcastAllStudents(paperId, event, data) {
  for (const set of getStudentClients(paperId).values()) {
    for (const res of set) {
      sendSSE(res, event, data);
    }
  }
}

function addActivity(paperId, entry) {
  const st = getPaperState(paperId);
  const item = {
    id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + Math.random()),
    at: Date.now(),
    ...entry
  };
  st.activityLog.unshift(item);
  if (st.activityLog.length > 100) st.activityLog.length = 100;
  broadcastTeacher(paperId, 'activity', item);
}

function getLanIPs() {
  const nets = os.networkInterfaces();
  const ips = [];
  for (const name of Object.keys(nets)) {
    for (const net of nets[name]) {
      if (net.family === 'IPv4' && !net.internal) {
        ips.push(net.address);
      }
    }
  }
  return ips;
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let buf = '';
    req.on('data', chunk => {
      buf += chunk;
      if (buf.length > 1e6) {
        req.destroy();
        reject(new Error('Body too large'));
      }
    });
    req.on('end', () => {
      try {
        resolve(buf ? JSON.parse(buf) : {});
      } catch (e) {
        reject(new Error('Invalid JSON'));
      }
    });
    req.on('error', reject);
  });
}

function json(res, code, obj) {
  const payload = JSON.stringify(obj);
  res.writeHead(code, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(payload);
}

function serveFile(res, filePath) {
  fs.readFile(filePath, (err, content) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not Found');
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, {
      'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
      'Cache-Control': 'no-store'
    });
    res.end(content);
  });
}

function getTeacherSnapshot(paperId) {
  const p = normPaper(paperId);
  const st = getPaperState(p);
  return {
    paper: p,
    students: Object.values(st.students),
    teacherConfig: st.teacherConfig,
    activityLog: st.activityLog,
    serverInfo: {
      port: PORT,
      ips: getLanIPs(),
      paper: p
    }
  };
}

function csvEscape(v) {
  const s = String(v == null ? '' : v);
  if (/[",\n\r]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
  return s;
}

const server = http.createServer(async (req, res) => {
  const parsed = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = parsed.pathname;
  const queryPaper = normPaper(parsed.searchParams.get('paper'));

  // Routes for HTML pages
  if (req.method === 'GET' && (pathname === '/' || pathname === '/index.html')) {
    return serveFile(res, path.join(PUBLIC_DIR, 'index.html'));
  }
  if (req.method === 'GET' && (pathname === '/student' || pathname === '/student.html')) {
    return serveFile(res, path.join(PUBLIC_DIR, 'student.html'));
  }
  if (req.method === 'GET' && (pathname === '/teacher' || pathname === '/teacher.html')) {
    return serveFile(res, path.join(PUBLIC_DIR, 'teacher.html'));
  }

  // API endpoints
  if (req.method === 'GET' && pathname === '/api/info') {
    return json(res, 200, { port: PORT, ips: getLanIPs(), totalQuestions: QUESTIONS.length, paper: queryPaper });
  }

  if (req.method === 'GET' && pathname === '/api/teacher/state') {
    return json(res, 200, getTeacherSnapshot(queryPaper));
  }

  if (req.method === 'GET' && pathname === '/api/teacher/stream') {
    const tClients = getTeacherClients(queryPaper);
    res.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive'
    });
    res.write(': connected\n\n');
    tClients.add(res);
    sendSSE(res, 'snapshot', getTeacherSnapshot(queryPaper));
    const ka = setInterval(() => {
      try { res.write(': ping\n\n'); } catch (_) {}
    }, 20000);
    req.on('close', () => {
      clearInterval(ka);
      tClients.delete(res);
    });
    return;
  }

  if (req.method === 'GET' && pathname === '/api/student/stream') {
    const id = parsed.searchParams.get('id') || '';
    const sClients = getStudentClients(queryPaper);
    const st = getPaperState(queryPaper);
    res.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive'
    });
    res.write(': connected\n\n');
    if (id) {
      if (!sClients.has(id)) sClients.set(id, new Set());
      sClients.get(id).add(res);
    }
    sendSSE(res, 'config', st.teacherConfig);
    const ka = setInterval(() => {
      try { res.write(': ping\n\n'); } catch (_) {}
    }, 20000);
    req.on('close', () => {
      clearInterval(ka);
      if (id && sClients.has(id)) {
        sClients.get(id).delete(res);
        if (sClients.get(id).size === 0) sClients.delete(id);
      }
    });
    return;
  }

  if (req.method === 'POST' && pathname === '/api/student/join') {
    try {
      const body = await readBody(req);
      const paperId = normPaper(body.paper || queryPaper);
      const st = getPaperState(paperId);
      const name = String(body.name || '').trim().slice(0, 24);
      const seatNo = String(body.seatNo || '').trim().slice(0, 10);
      const avatar = String(body.avatar || '🦊').slice(0, 8);
      if (!name) return json(res, 400, { error: '請輸入姓名' });

      // Reuse existing student if same id provided or matching name+seatNo
      let student = body.id && st.students[body.id] ? st.students[body.id] : null;
      if (!student) {
        const existing = Object.values(st.students).find(
          s => s.name === name && (s.seatNo || '') === seatNo
        );
        if (existing) student = existing;
      }

      if (!student) {
        const id = 'stu_' + crypto.randomBytes(5).toString('hex');
        student = {
          id,
          name,
          seatNo,
          avatar,
          joinedAt: Date.now(),
          lastActiveAt: Date.now(),
          currentQ: 1,
          status: 'platforming',
          coins: 0,
          score: 0,
          answers: {}
        };
        st.students[id] = student;
        addActivity(paperId, { type: 'join', studentId: id, studentName: name, avatar, detail: '加入了數學冒險！' });
      } else {
        student.avatar = avatar || student.avatar;
        student.lastActiveAt = Date.now();
        addActivity(paperId, { type: 'join', studentId: student.id, studentName: student.name, avatar: student.avatar, detail: '重新連線繼續闖關' });
      }

      scheduleSave();
      broadcastTeacher(paperId, 'student_update', student);
      return json(res, 200, { student, teacherConfig: st.teacherConfig });
    } catch (e) {
      return json(res, 400, { error: e.message });
    }
  }

  if (req.method === 'POST' && pathname === '/api/student/state') {
    try {
      const body = await readBody(req);
      const paperId = normPaper(body.paper || queryPaper);
      const st = getPaperState(paperId);
      const student = st.students[body.id];
      if (!student) return json(res, 404, { error: 'Student not found' });

      const prevQ = student.currentQ;
      const prevStatus = student.status;
      if (typeof body.currentQ === 'number' && body.currentQ >= 1 && body.currentQ <= 30) {
        student.currentQ = body.currentQ;
      }
      if (typeof body.status === 'string') {
        student.status = body.status;
      }
      if (typeof body.coins === 'number') {
        student.coins = Math.max(student.coins, body.coins);
      }
      student.lastActiveAt = Date.now();

      if (body.status === 'answering' && (prevStatus !== 'answering' || prevQ !== student.currentQ)) {
        addActivity(paperId, {
          type: 'open',
          studentId: student.id,
          studentName: student.name,
          avatar: student.avatar,
          qId: student.currentQ,
          detail: `開啟了第 ${student.currentQ} 題寶箱`
        });
      }

      scheduleSave();
      broadcastTeacher(paperId, 'student_update', student);
      return json(res, 200, { ok: true, teacherConfig: st.teacherConfig });
    } catch (e) {
      return json(res, 400, { error: e.message });
    }
  }

  if (req.method === 'POST' && pathname === '/api/student/answer') {
    try {
      const body = await readBody(req);
      const paperId = normPaper(body.paper || queryPaper);
      const st = getPaperState(paperId);
      const student = st.students[body.id];
      if (!student) return json(res, 404, { error: 'Student not found' });

      const qId = Number(body.qId);
      const q = getQuestion(qId, paperId);
      if (!q) return json(res, 400, { error: 'Invalid question ID' });

      const rawAnswer = String(body.answer || '').trim();
      if (!rawAnswer) return json(res, 400, { error: '請先填寫答案喔！' });

      if (st.teacherConfig.mode === 'paced' && qId > st.teacherConfig.pacedQ) {
        return json(res, 403, { error: `老師目前同步鎖定在第 ${st.teacherConfig.pacedQ} 題，請等老師解鎖下一題！` });
      }

      const result = q.validate(rawAnswer);
      const now = Date.now();
      student.lastActiveAt = now;

      if (!student.answers[qId]) {
        student.answers[qId] = {
          solved: false,
          attempts: 0,
          firstTry: false,
          solvedAt: null,
          history: []
        };
      }
      const rec = student.answers[qId];
      rec.attempts += 1;
      rec.history.push({
        value: rawAnswer,
        correct: result.correct,
        at: now
      });

      if (result.correct) {
        if (!rec.solved) {
          rec.solved = true;
          rec.solvedAt = now;
          rec.firstTry = rec.attempts === 1;
          student.score += rec.firstTry ? 100 : Math.max(40, 100 - (rec.attempts - 1) * 15);
        }
        const solvedCount = Object.values(student.answers).filter(a => a.solved).length;
        student.status = solvedCount >= 30 ? 'completed' : 'platforming';
        addActivity(paperId, {
          type: 'correct',
          studentId: student.id,
          studentName: student.name,
          avatar: student.avatar,
          qId,
          detail: `第 ${qId} 題答對了！「${rawAnswer}」${rec.firstTry ? ' (一次過 ⭐)' : ` (第 ${rec.attempts} 次)`}`
        });
      } else {
        student.status = 'answering';
        addActivity(paperId, {
          type: 'wrong',
          studentId: student.id,
          studentName: student.name,
          avatar: student.avatar,
          qId,
          detail: `第 ${qId} 題填了「${rawAnswer}」（未正確 · 第 ${rec.attempts} 次）`
        });
      }

      scheduleSave();
      broadcastTeacher(paperId, 'student_update', student);

      return json(res, 200, {
        correct: result.correct,
        feedback: result.feedback || (result.correct ? '答對了！魔法門已開啟！' : '差少少！再算一算或看看提示吧～'),
        explanation: result.correct ? q.explanation : null,
        student
      });
    } catch (e) {
      return json(res, 400, { error: e.message });
    }
  }

  if (req.method === 'POST' && pathname === '/api/teacher/control') {
    try {
      const body = await readBody(req);
      const paperId = normPaper(body.paper || queryPaper);
      const st = getPaperState(paperId);
      if (body.action === 'set_mode') {
        st.teacherConfig.mode = body.mode === 'paced' ? 'paced' : 'free';
        if (typeof body.pacedQ === 'number') {
          st.teacherConfig.pacedQ = Math.max(1, Math.min(30, body.pacedQ));
        }
      } else if (body.action === 'set_paced_q') {
        st.teacherConfig.pacedQ = Math.max(1, Math.min(30, Number(body.pacedQ) || 1));
      } else if (body.action === 'toggle_pause') {
        st.teacherConfig.paused = Boolean(body.paused);
      } else if (body.action === 'broadcast_hint') {
        const qId = Number(body.qId);
        const q = getQuestion(qId, paperId);
        st.teacherConfig.hintBroadcast = q
          ? { qId, text: body.text || q.hint, at: Date.now() }
          : null;
      } else if (body.action === 'clear_hint') {
        st.teacherConfig.hintBroadcast = null;
      } else if (body.action === 'reset_session') {
        st.students = {};
        st.activityLog = [];
        st.teacherConfig = { mode: 'free', pacedQ: 1, paused: false, hintBroadcast: null };
        broadcastTeacher(paperId, 'snapshot', getTeacherSnapshot(paperId));
      } else if (body.action === 'remove_student' && body.studentId) {
        delete st.students[body.studentId];
        broadcastTeacher(paperId, 'snapshot', getTeacherSnapshot(paperId));
      }

      scheduleSave();
      broadcastTeacher(paperId, 'config', st.teacherConfig);
      broadcastAllStudents(paperId, 'config', st.teacherConfig);
      return json(res, 200, { ok: true, teacherConfig: st.teacherConfig });
    } catch (e) {
      return json(res, 400, { error: e.message });
    }
  }

  if (req.method === 'GET' && pathname === '/api/teacher/export') {
    const st = getPaperState(queryPaper);
    const headers = ['學號', '姓名', '頭像', '目前關卡', '完成題數', '一次答對題數', '積分'];
    for (let i = 1; i <= 30; i++) {
      headers.push(`Q${i}狀態`, `Q${i}嘗試次數`, `Q${i}作答紀錄`);
    }
    const rows = [headers.map(csvEscape).join(',')];
    for (const s of Object.values(st.students)) {
      const ansList = Object.values(s.answers || {});
      const solvedCount = ansList.filter(a => a.solved).length;
      const firstTryCount = ansList.filter(a => a.firstTry).length;
      const row = [s.seatNo || '', s.name, s.avatar, s.currentQ, solvedCount, firstTryCount, s.score];
      for (let i = 1; i <= 30; i++) {
        const a = (s.answers || {})[i];
        if (!a) {
          row.push('未作答', 0, '');
        } else {
          const stLabel = a.solved ? (a.firstTry ? '一次答對' : '已答對') : '嘗試中未對';
          const hist = (a.history || []).map(h => `${h.value}(${h.correct ? '✓' : '✗'})`).join(' | ');
          row.push(stLabel, a.attempts, hist);
        }
      }
      rows.push(row.map(csvEscape).join(','));
    }
    const csv = '\uFEFF' + rows.join('\r\n');
    res.writeHead(200, {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="math-quest-paper-${queryPaper}-report.csv"`
    });
    return res.end(csv);
  }

  // Fallback static files inside public/
  const safePath = path.normalize(pathname).replace(/^(\.\.[/\\])+/, '');
  const fullPath = path.join(PUBLIC_DIR, safePath);
  if (fullPath.startsWith(PUBLIC_DIR) && fs.existsSync(fullPath) && fs.statSync(fullPath).isFile()) {
    return serveFile(res, fullPath);
  }

  res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('Not Found');
});

server.listen(PORT, '0.0.0.0', () => {
  const ips = getLanIPs();
  console.log('\n======================================================');
  console.log('  🎮 小六數學平台冒險 (1-30題) 已啟動！');
  console.log(`  本機網址:   http://localhost:${PORT}`);
  if (ips.length) {
    ips.forEach(ip => {
      console.log(`  區網分享:   http://${ip}:${PORT}`);
    });
  }
  console.log(`  學生入口:   http://localhost:${PORT}/student`);
  console.log(`  教師控制台: http://localhost:${PORT}/teacher`);
  console.log('======================================================\n');
});
