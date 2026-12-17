(function () {
  'use strict';

  const urlParams = new URLSearchParams(location.search);
  let activePaper = Math.max(1, Math.min(6, Number(urlParams.get('paper')) || 1));
  let viewMode = 'paper'; // 'paper' | 'all'
  function getQuestion(id, pid) {
    return window.MATH_QUESTIONS.getQuestion(id, pid || activePaper);
  }
  function getStudentPaperRec(s, pid) {
    const p = pid || activePaper;
    if (s && s.papers && s.papers[p]) return s.papers[p];
    if (p === 1 && s && s.answers) {
      return { currentQ: s.currentQ || 1, status: s.status || 'platforming', score: s.score || 0, answers: s.answers };
    }
    return { currentQ: 1, status: 'platforming', score: 0, answers: {} };
  }

  const paperTabsBar = document.getElementById('paperTabsBar');
  const openStudentLink = document.getElementById('openStudentLink');
  const qrBtn = document.getElementById('qrBtn');
  const teacherPaperTitle = document.getElementById('teacherPaperTitle');

  let studentsMap = new Map();
  let teacherConfig = { mode: 'free', pacedQ: 1, paused: false, assignedPaper: null, hintBroadcast: null };
  let activityLog = [];
  let projQId = 1;
  let projShowAns = false;

  const connStatus = document.getElementById('connStatus');
  const joinUrlBanner = document.getElementById('joinUrlBanner');
  const modeFreeBtn = document.getElementById('modeFreeBtn');
  const modePacedBtn = document.getElementById('modePacedBtn');
  const pacedControls = document.getElementById('pacedControls');
  const pacedSelect = document.getElementById('pacedSelect');
  const nextUnlockBtn = document.getElementById('nextUnlockBtn');
  const pauseBtn = document.getElementById('pauseBtn');
  const projSelect = document.getElementById('projSelect');
  const projBtn = document.getElementById('projBtn');

  const kpiStudents = document.getElementById('kpiStudents');
  const kpiAnswering = document.getElementById('kpiAnswering');
  const kpiSolved = document.getElementById('kpiSolved');
  const kpiHardest = document.getElementById('kpiHardest');

  const matrixHead = document.getElementById('matrixHead');
  const matrixHeat = document.getElementById('matrixHeat');
  const matrixBody = document.getElementById('matrixBody');
  const feedList = document.getElementById('feedList');

  const projModal = document.getElementById('projModal');
  const pBadge = document.getElementById('pBadge');
  const pTopic = document.getElementById('pTopic');
  const pZh = document.getElementById('pZh');
  const pEn = document.getElementById('pEn');
  const pDiagram = document.getElementById('pDiagram');
  const pOptions = document.getElementById('pOptions');
  const pClassStats = document.getElementById('pClassStats');
  const pToggleAnsBtn = document.getElementById('pToggleAnsBtn');
  const pAnsBox = document.getElementById('pAnsBox');
  const pAnsVal = document.getElementById('pAnsVal');
  const pExplain = document.getElementById('pExplain');

  const inspectModal = document.getElementById('inspectModal');
  const inspTitle = document.getElementById('inspTitle');
  const inspBody = document.getElementById('inspBody');

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function fmtTime(ts) {
    if (!ts) return '';
    const d = new Date(ts);
    return d.toLocaleTimeString('zh-HK', { hour12: false });
  }

  function populateSelects() {
    const curProj = Number(projSelect.value) || 1;
    pacedSelect.innerHTML = '';
    projSelect.innerHTML = '';
    for (let i = 1; i <= 30; i++) {
      const q = getQuestion(i, activePaper);
      const opt1 = document.createElement('option');
      opt1.value = i;
      opt1.textContent = `第 ${i} 題`;
      pacedSelect.appendChild(opt1);

      const opt2 = document.createElement('option');
      opt2.value = i;
      opt2.textContent = `第 ${i} 題 · ${q.topic}`;
      projSelect.appendChild(opt2);
    }
    projSelect.value = String(curProj);
  }
  populateSelects();

  function buildHeader() {
    if (viewMode === 'all') {
      matrixHead.innerHTML = `<th class="sticky-col" style="min-width:170px;">學生</th>
        <th style="min-width:130px;">目前所在位置</th>
        <th style="min-width:65px;">總積分</th>
        <th style="min-width:110px;">試卷 1 🏃</th>
        <th style="min-width:110px;">試卷 2 🚀</th>
        <th style="min-width:110px;">試卷 3 🏎️</th>
        <th style="min-width:110px;">試卷 4 🏰</th>
        <th style="min-width:110px;">試卷 5 🐠</th>
        <th style="min-width:110px;">試卷 6 🗼</th>`;
      return;
    }
    let h = `<th class="sticky-col" style="min-width:170px;">學生</th>
      <th style="min-width:130px;">即時狀態</th>
      <th style="min-width:64px;">進度</th>
      <th style="min-width:58px;">本卷分</th>`;
    for (let i = 1; i <= 30; i++) {
      h += `<th><button type="button" class="q-col-btn" data-proj="${i}" title="點擊投影第 ${i} 題">${i}</button></th>`;
    }
    matrixHead.innerHTML = h;
  }
  buildHeader();

  function renderPaperTabs() {
    if (!paperTabsBar) return;
    const students = Array.from(studentsMap.values());
    const papers = Object.values(window.MATH_QUESTIONS.PAPERS || {});
    let html = papers.map(p => {
      const cnt = students.filter(s => (s.activePaper || 1) === p.id).length;
      const isAct = viewMode === 'paper' && activePaper === p.id;
      return `<button type="button" class="btn btn-sm ${isAct ? 'btn-primary' : 'btn-ghost'}" data-tab-paper="${p.id}">
        ${p.gameIcon} ${p.titleZh} ${cnt > 0 ? `<span style="background:rgba(0,0,0,0.16);padding:1px 6px;border-radius:999px;font-size:11px;margin-left:3px;">${cnt}</span>` : ''}
      </button>`;
    }).join('');
    html += `<button type="button" class="btn btn-sm ${viewMode === 'all' ? 'btn-primary' : 'btn-ghost'}" data-tab-all="1">📊 全部總覽 (${students.length}人)</button>`;
    paperTabsBar.innerHTML = html;
  }

  if (paperTabsBar) {
    paperTabsBar.addEventListener('click', e => {
      const bAll = e.target.closest('button[data-tab-all]');
      const bP = e.target.closest('button[data-tab-paper]');
      if (bAll) {
        viewMode = 'all';
        buildHeader();
        renderPaperTabs();
        renderDashboard();
        return;
      }
      if (bP) {
        viewMode = 'paper';
        activePaper = Number(bP.dataset.tabPaper);
        populateSelects();
        buildHeader();
        renderControls();
        renderPaperTabs();
        renderDashboard();
      }
    });
  }

  matrixHead.addEventListener('click', e => {
    const btn = e.target.closest('.q-col-btn');
    if (!btn) return;
    openProjector(Number(btn.dataset.proj));
  });

  function renderControls() {
    const isPaced = teacherConfig.mode === 'paced';
    modeFreeBtn.className = `btn btn-sm ${!isPaced ? 'btn-primary' : 'btn-ghost'}`;
    modePacedBtn.className = `btn btn-sm ${isPaced ? 'btn-primary' : 'btn-ghost'}`;
    pacedControls.classList.toggle('hidden', !isPaced);
    pacedSelect.value = teacherConfig.pacedQ || 1;
    const pm = window.MATH_QUESTIONS.getPaper(activePaper);
    if (teacherPaperTitle) {
      teacherPaperTitle.textContent = viewMode === 'all'
        ? `教師統一監察大廳 · 全部 6 份試卷總覽`
        : `教師統一監察大廳 · ${pm.gameIcon} ${pm.titleZh} (${pm.gameZh})`;
    }
    if (qrBtn) {
      qrBtn.textContent = `📱 試卷 ${activePaper} 學生 QR Code`;
    }
    if (openStudentLink) {
      const isHtml = location.pathname.endsWith('.html');
      openStudentLink.setAttribute('href', isHtml ? `./student.html?paper=${activePaper}` : `/student?paper=${activePaper}`);
      openStudentLink.textContent = `🦊 預覽試卷 ${activePaper} 學生端`;
    }
    if (serverInfoCache) {
      const ips = serverInfoCache.ips || [];
      const port = serverInfoCache.port;
      const lanLinks = ips.map(ip => `http://${ip}:${port}/student?paper=${activePaper}`).join(' ｜ ');
      joinUrlBanner.textContent = lanLinks
        ? `試卷 ${activePaper} 學生網址：${lanLinks} （本機：${studentEntryUrl(activePaper)}）`
        : `試卷 ${activePaper} 學生專屬網址：${studentEntryUrl(activePaper)}`;
    }

    if (teacherConfig.paused) {
      pauseBtn.className = 'btn btn-green btn-sm';
      pauseBtn.textContent = '▶ 繼續全班遊戲';
    } else {
      pauseBtn.className = 'btn btn-amber btn-sm';
      pauseBtn.textContent = '⏸ 暫停全班講解';
    }
  }

  function renderDashboard() {
    renderPaperTabs();
    const students = Array.from(studentsMap.values()).sort((a, b) => {
      if (viewMode === 'all') return (b.score || 0) - (a.score || 0);
      const pa = getStudentPaperRec(a, activePaper);
      const pb = getStudentPaperRec(b, activePaper);
      const sa = Object.values(pa.answers || {}).filter(x => x.solved).length;
      const sb = Object.values(pb.answers || {}).filter(x => x.solved).length;
      return sb - sa || (pb.score || 0) - (pa.score || 0);
    });

    const now = Date.now();
    let answeringCount = 0;
    let totalSolved = 0;
    const wrongByQ = new Array(31).fill(0);
    const solvedByQ = new Array(31).fill(0);

    for (const s of students) {
      if (s.status === 'answering' && now - (s.lastActiveAt || 0) < 300000) answeringCount++;
      if (viewMode === 'all') {
        for (let p = 1; p <= 6; p++) {
          const pr = getStudentPaperRec(s, p);
          totalSolved += Object.values(pr.answers || {}).filter(a => a.solved).length;
        }
      } else {
        const pr = getStudentPaperRec(s, activePaper);
        for (let i = 1; i <= 30; i++) {
          const a = (pr.answers || {})[i];
          if (a) {
            if (a.solved) {
              totalSolved++;
              solvedByQ[i]++;
            }
            wrongByQ[i] += (a.history || []).filter(h => !h.correct).length;
          }
        }
      }
    }

    let hardestQ = null;
    let maxWrong = 0;
    for (let i = 1; i <= 30; i++) {
      if (wrongByQ[i] > maxWrong) {
        maxWrong = wrongByQ[i];
        hardestQ = i;
      }
    }

    kpiStudents.textContent = students.length;
    kpiAnswering.textContent = answeringCount;
    kpiSolved.textContent = totalSolved;
    kpiHardest.textContent = viewMode === 'all' ? '切換分頁查看' : (hardestQ ? `第 ${hardestQ} 題 (${maxWrong}次錯)` : '暫無');

    if (viewMode === 'all') {
      matrixHeat.innerHTML = '';
      if (students.length === 0) {
        matrixBody.innerHTML = `<tr><td colspan="9" style="padding: 36px; color: #64748b;">目前未有學生加入，請分享學生統一 QR Code 或點擊右上角「開啟學生大廳」！</td></tr>`;
      } else {
        matrixBody.innerHTML = students.map(s => {
          const ap = s.activePaper || 1;
          const pm = window.MATH_QUESTIONS.getPaper(ap);
          let pCols = '';
          for (let p = 1; p <= 6; p++) {
            const pr = getStudentPaperRec(s, p);
            const cnt = Object.values(pr.answers || {}).filter(x => x.solved).length;
            const activeMark = ap === p ? 'border:2px solid #4f46e5;background:#eef2ff;' : '';
            pCols += `<td><button type="button" class="btn btn-sm btn-ghost" data-jump-paper="${p}" style="padding:4px 8px;${activeMark}">${cnt}/30${cnt >= 30 ? ' 🏆' : ''}</button></td>`;
          }
          return `<tr>
            <td class="sticky-col"><div style="display:flex;align-items:center;gap:8px;"><span style="font-size:20px;">${esc(s.avatar || '🦊')}</span><div><div style="font-weight:800;">${esc(s.name)}</div>${s.seatNo ? `<div style="font-size:11px;color:#64748b;">${esc(s.seatNo)}</div>` : ''}</div></div></td>
            <td><span class="badge badge-blue">${pm.gameIcon} 試卷 ${ap} · Q${s.currentQ || 1}</span></td>
            <td style="font-weight:800;color:#4f46e5;">${s.score || 0}</td>
            ${pCols}
          </tr>`;
        }).join('');
      }
      renderFeed();
      return;
    }

    // Render heat row
    let heatHtml = `<td class="sticky-col" style="font-size:11px;color:#64748b;font-weight:700;">全班答對人數</td>
      <td></td><td></td><td></td>`;
    for (let i = 1; i <= 30; i++) {
      const cnt = solvedByQ[i];
      const w = wrongByQ[i];
      heatHtml += `<td style="font-size:11px;font-weight:700;color:${w >= 3 ? '#e11d48' : '#475569'};" title="對 ${cnt} 人 / 錯 ${w} 次">${cnt}</td>`;
    }
    matrixHeat.innerHTML = heatHtml;

    if (students.length === 0) {
      matrixBody.innerHTML = `<tr><td colspan="34" style="padding: 36px; color: #64748b;">目前未有學生加入，請分享學生統一 QR Code 或點擊右上角「開啟學生大廳」！</td></tr>`;
    } else {
      matrixBody.innerHTML = students.map(s => {
        const pr = getStudentPaperRec(s, activePaper);
        const solvedCnt = Object.values(pr.answers || {}).filter(x => x.solved).length;
        const idle = now - (s.lastActiveAt || 0) > 120000;
        const curInPaper = (s.activePaper || 1) === activePaper;
        let statusBadge = '';
        if (solvedCnt >= 30) {
          statusBadge = `<span class="badge badge-green">🏆 全部完成</span>`;
        } else if (!curInPaper) {
          const apm = window.MATH_QUESTIONS.getPaper(s.activePaper || 1);
          statusBadge = `<span class="badge badge-slate">${apm.gameIcon} 正玩試卷 ${s.activePaper || 1}</span>`;
        } else if (pr.status === 'answering') {
          statusBadge = `<span class="badge badge-blue pulse-blue">✏️ Q${pr.currentQ} 作答中</span>`;
        } else if (idle) {
          statusBadge = `<span class="badge badge-slate">⚪ Q${pr.currentQ} 暫停中</span>`;
        } else {
          statusBadge = `<span class="badge badge-green">🏃 Q${pr.currentQ} 闖關中</span>`;
        }

        let cells = '';
        for (let i = 1; i <= 30; i++) {
          const a = (pr.answers || {})[i];
          let cls = 'c-none';
          let txt = '·';
          if (a && a.solved) {
            cls = a.firstTry ? 'c-first' : 'c-retry';
            txt = a.firstTry ? '✓' : `✓${a.attempts}`;
          } else if (a && a.attempts > 0) {
            cls = 'c-wrong';
            txt = `✗${a.attempts}`;
          } else if (curInPaper && pr.currentQ === i) {
            cls = 'c-active';
            txt = '▶';
          }
          cells += `<td><button type="button" class="cell-btn ${cls}" data-sid="${esc(s.id)}" data-q="${i}">${txt}</button></td>`;
        }

        return `<tr>
          <td class="sticky-col">
            <div style="display:flex;align-items:center;gap:8px;">
              <span style="font-size:20px;">${esc(s.avatar || '🦊')}</span>
              <div>
                <div style="font-weight:800;color:#0f172a;">${esc(s.name)}</div>
                ${s.seatNo ? `<div style="font-size:11px;color:#64748b;">${esc(s.seatNo)}</div>` : ''}
              </div>
            </div>
          </td>
          <td>${statusBadge}</td>
          <td style="font-weight:800;">${solvedCnt}/30</td>
          <td style="font-weight:800;color:#4f46e5;">${pr.score || 0}</td>
          ${cells}
        </tr>`;
      }).join('');
    }

    renderFeed();
    if (!projModal.classList.contains('hidden')) {
      updateProjStats();
    }
  }

  function renderFeed() {
    if (!activityLog.length) {
      feedList.innerHTML = `<div style="color: var(--muted); font-size: 13px; padding: 12px 0;">等待學生連線與作答…</div>`;
      return;
    }
    feedList.innerHTML = activityLog.slice(0, 40).map(item => `
      <div class="feed-item ${esc(item.type)}">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:2px;">
          <strong>${esc(item.avatar || '')} ${esc(item.studentName)}</strong>
          <span style="font-size:11px;color:#64748b;">${fmtTime(item.at)}</span>
        </div>
        <div>${esc(item.detail)}</div>
      </div>
    `).join('');
  }

  // Inspect cell or jump paper from overview
  matrixBody.addEventListener('click', e => {
    const jumpBtn = e.target.closest('button[data-jump-paper]');
    if (jumpBtn) {
      viewMode = 'paper';
      activePaper = Number(jumpBtn.dataset.jumpPaper);
      populateSelects();
      buildHeader();
      renderControls();
      renderPaperTabs();
      renderDashboard();
      return;
    }
    const btn = e.target.closest('.cell-btn');
    if (!btn) return;
    const s = studentsMap.get(btn.dataset.sid);
    const qId = Number(btn.dataset.q);
    if (!s) return;
    const q = getQuestion(qId, activePaper);
    const pr = getStudentPaperRec(s, activePaper);
    const a = (pr.answers || {})[qId];

    inspTitle.textContent = `${s.avatar || ''} ${s.name} · 試卷 ${activePaper} 第 ${qId} 題作答紀錄`;
    let html = `<div style="font-size:13px;color:#475569;margin-bottom:10px;">
      <strong>題目：</strong>${esc(q.zh)}<br>
      <strong>標準答案：</strong><span style="color:#16a34a;font-weight:800;">${esc(q.answerDisplay)}</span>
    </div>`;

    if (!a || !a.history || a.history.length === 0) {
      html += `<div style="padding:16px;background:#f8fafc;border-radius:10px;text-align:center;color:#64748b;">尚未提交過此題答案（目前位置：第 ${s.currentQ} 題）。</div>`;
    } else {
      html += `<div style="display:flex;flex-direction:column;gap:8px;">` +
        a.history.map((h, idx) => `
          <div style="padding:10px 12px;border-radius:10px;display:flex;justify-content:space-between;align-items:center;background:${h.correct ? '#f0fdf4' : '#fff1f2'};border:1px solid ${h.correct ? '#86efac' : '#fda4af'};">
            <div>
              <span style="font-weight:800;margin-right:8px;">第 ${idx + 1} 次：</span>
              <code style="font-size:15px;font-weight:800;">${esc(h.value)}</code>
            </div>
            <div style="font-size:12px;">
              ${h.correct ? '<span class="badge badge-green">✓ 正確</span>' : '<span class="badge badge-rose">✗ 錯誤</span>'}
              <span style="color:#64748b;margin-left:6px;">${fmtTime(h.at)}</span>
            </div>
          </div>
        `).join('') + `</div>`;
    }

    inspBody.innerHTML = html;
    inspectModal.classList.remove('hidden');
  });

  document.getElementById('inspCloseBtn').addEventListener('click', () => inspectModal.classList.add('hidden'));

  // Projector modal
  function updateProjStats() {
    const students = Array.from(studentsMap.values());
    let solved = 0, attempting = 0;
    const wrongSamples = [];
    for (const s of students) {
      const pr = getStudentPaperRec(s, activePaper);
      const a = (pr.answers || {})[projQId];
      if (a && a.solved) solved++;
      else if (a && a.attempts > 0) {
        attempting++;
        const last = a.history[a.history.length - 1];
        if (last) wrongSamples.push(`${s.name}:「${last.value}」`);
      }
    }
    pClassStats.innerHTML = `📊 <strong>試卷 ${activePaper} 此題狀況：</strong>已答對 <b>${solved}</b>/${students.length} 人 · 嘗試未過 <b>${attempting}</b> 人` +
      (wrongSamples.length ? `<br><span style="color:#be123c;">常見錯誤輸入：${esc(wrongSamples.slice(0, 6).join('、'))}</span>` : '');
  }

  function openProjector(qId) {
    projQId = Math.max(1, Math.min(30, qId));
    projSelect.value = projQId;
    projShowAns = false;
    const q = getQuestion(projQId, activePaper);
    pBadge.textContent = `試卷 ${activePaper} · 第 ${q.id} 題 / 30`;
    pTopic.textContent = q.topic;
    pZh.textContent = q.zh;
    pEn.textContent = q.en;
    pDiagram.innerHTML = q.svgId ? window.renderQuestionDiagram(q.svgId) : '';
    if (q.inputType === 'mc' && q.options) {
      pOptions.classList.remove('hidden');
      pOptions.innerHTML = q.options.map(opt => {
        const svgHtml = opt.svgOpt && window.renderOptionDiagram ? window.renderOptionDiagram(opt.svgOpt) : '';
        return `<div style="border:1.5px solid #cbd5e1;border-radius:12px;padding:10px 12px;background:#f8fafc;display:flex;align-items:center;gap:10px;">
          <span style="width:28px;height:28px;border-radius:8px;background:#e2e8f0;font-weight:800;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;">${opt.key}</span>
          <div style="flex:1;min-width:0;">
            ${svgHtml}
            <div style="font-weight:700;font-size:14px;">${esc(opt.zh)}</div>
            ${!opt.svgOpt ? `<div style="font-size:12px;color:#64748b;">${esc(opt.en)}</div>` : ''}
          </div>
        </div>`;
      }).join('');
    } else {
      pOptions.classList.add('hidden');
      pOptions.innerHTML = '';
    }
    pAnsBox.classList.add('hidden');
    pToggleAnsBtn.textContent = '👁 顯示標準答案與解析';
    pAnsVal.textContent = q.answerDisplay;
    pExplain.textContent = q.explanation;
    updateProjStats();
    projModal.classList.remove('hidden');
  }

  projBtn.addEventListener('click', () => openProjector(Number(projSelect.value)));
  document.getElementById('pPrevBtn').addEventListener('click', () => openProjector(projQId > 1 ? projQId - 1 : 30));
  document.getElementById('pNextBtn').addEventListener('click', () => openProjector(projQId < 30 ? projQId + 1 : 1));
  document.getElementById('pCloseBtn').addEventListener('click', () => projModal.classList.add('hidden'));

  pToggleAnsBtn.addEventListener('click', () => {
    projShowAns = !projShowAns;
    pAnsBox.classList.toggle('hidden', !projShowAns);
    pToggleAnsBtn.textContent = projShowAns ? '🙈 隱藏答案' : '👁 顯示標準答案與解析';
  });

  document.getElementById('pBroadcastHintBtn').addEventListener('click', async () => {
    await sendControl({ action: 'broadcast_hint', paper: activePaper, qId: projQId });
    alert(`已將試卷 ${activePaper} 第 ${projQId} 題的提示發送到所有學生的遊戲畫面上方！`);
  });

  // Teacher API controls
  async function sendControl(payload) {
    try {
      const data = await window.MQ_SYNC.sendTeacherControl(payload);
      if (data && data.teacherConfig) {
        teacherConfig = data.teacherConfig;
        renderControls();
      }
    } catch (_) {}
  }

  document.getElementById('exportBtn').addEventListener('click', async () => {
    const mode = await window.MQ_SYNC.getMode();
    if (mode === 'server') {
      location.href = `/api/teacher/export?paper=${activePaper}`;
      return;
    }
    const csvEsc = v => {
      const s = String(v == null ? '' : v);
      return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    };
    const headers = ['試卷', '學號', '姓名', '頭像', '目前關卡', '完成題數', '一次答對題數', '積分'];
    for (let i = 1; i <= 30; i++) headers.push(`Q${i}狀態`, `Q${i}嘗試次數`, `Q${i}作答紀錄`);
    const rows = [headers.map(csvEsc).join(',')];
    for (const s of studentsMap.values()) {
      const pr = getStudentPaperRec(s, activePaper);
      const ansList = Object.values(pr.answers || {});
      const solvedCount = ansList.filter(a => a.solved).length;
      const firstTryCount = ansList.filter(a => a.firstTry).length;
      const row = [`試卷${activePaper}`, s.seatNo || '', s.name, s.avatar, pr.currentQ, solvedCount, firstTryCount, pr.score || 0];
      for (let i = 1; i <= 30; i++) {
        const a = (pr.answers || {})[i];
        if (!a) row.push('未作答', 0, '');
        else {
          const st = a.solved ? (a.firstTry ? '一次答對' : '已答對') : '嘗試中未對';
          const hist = (a.history || []).map(h => `${h.value}(${h.correct ? '✓' : '✗'})`).join(' | ');
          row.push(st, a.attempts, hist);
        }
      }
      rows.push(row.map(csvEsc).join(','));
    }
    const blob = new Blob(['\uFEFF' + rows.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `math-quest-paper-${activePaper}-report.csv`;
    a.click();
  });

  if (assignedPaperSelect) {
    assignedPaperSelect.addEventListener('change', () => {
      const v = assignedPaperSelect.value;
      sendControl({ action: 'set_assigned_paper', assignedPaper: v ? Number(v) : null });
      if (v) {
        viewMode = 'paper';
        activePaper = Number(v);
        populateSelects();
        buildHeader();
        renderPaperTabs();
        renderDashboard();
      }
    });
  }

  modeFreeBtn.addEventListener('click', () => sendControl({ action: 'set_mode', mode: 'free' }));
  modePacedBtn.addEventListener('click', () => sendControl({ action: 'set_mode', mode: 'paced', pacedQ: Number(pacedSelect.value) || 1 }));
  pacedSelect.addEventListener('change', () => sendControl({ action: 'set_paced_q', pacedQ: Number(pacedSelect.value) }));
  nextUnlockBtn.addEventListener('click', () => {
    const next = Math.min(30, (Number(teacherConfig.pacedQ) || 1) + 1);
    sendControl({ action: 'set_paced_q', pacedQ: next });
  });
  pauseBtn.addEventListener('click', () => sendControl({ action: 'toggle_pause', paused: !teacherConfig.paused }));

  document.getElementById('resetBtn').addEventListener('click', () => {
    if (confirm('確定要清空所有學生作答紀錄並重置課堂嗎？（建議先匯出 CSV 備份）')) {
      sendControl({ action: 'reset_session' });
    }
  });

  let serverInfoCache = null;

  const qrModal = document.getElementById('qrModal');
  const qrBox = document.getElementById('qrBox');
  const qrUrlInput = document.getElementById('qrUrlInput');
  const qrPresetBtns = document.getElementById('qrPresetBtns');

  function renderQR(url) {
    if (!url || typeof window.qrcode !== 'function') return;
    try {
      const qr = window.qrcode(0, 'M');
      qr.addData(url);
      qr.make();
      qrBox.innerHTML = qr.createSvgTag({ cellSize: 6, margin: 2, scalable: true });
      const svg = qrBox.querySelector('svg');
      if (svg) {
        svg.style.width = '240px';
        svg.style.height = '240px';
      }
    } catch (err) {
      qrBox.textContent = 'QR 產生失敗：' + err.message;
    }
  }

  function studentEntryUrl(pid) {
    const pId = pid || activePaper;
    const p = location.pathname;
    const roomParam = urlParams.get('room') ? `&room=${encodeURIComponent(urlParams.get('room'))}` : '';
    const qs = `?paper=${pId}${roomParam}`;
    if (p.endsWith('/teacher.html')) return location.origin + p.replace(/\/teacher\.html$/, '/student.html') + qs;
    return location.origin + '/student' + qs;
  }

  function openQrModal() {
    const presets = [];
    const papers = Object.values(window.MATH_QUESTIONS.PAPERS || {});
    papers.forEach(p => {
      presets.push({
        paperId: p.id,
        label: `${p.gameIcon} 試卷 ${p.id}`,
        url: studentEntryUrl(p.id)
      });
    });
    const roomParam = urlParams.get('room') ? `&room=${encodeURIComponent(urlParams.get('room'))}` : '';
    if (serverInfoCache && Array.isArray(serverInfoCache.ips)) {
      serverInfoCache.ips.forEach(ip => {
        const u = `http://${ip}:${serverInfoCache.port}/student?paper=${activePaper}${roomParam}`;
        presets.push({ paperId: null, label: `區網 ${ip} (卷${activePaper})`, url: u });
      });
    }

    const activeIdx = presets.findIndex(pr => pr.paperId === activePaper);
    const pickIdx = (location.hostname === 'localhost' || location.hostname === '127.0.0.1') && serverInfoCache && serverInfoCache.ips && serverInfoCache.ips.length
      ? presets.findIndex(pr => pr.paperId === null)
      : (activeIdx >= 0 ? activeIdx : 0);

    qrPresetBtns.innerHTML = presets.map((p, idx) =>
      `<button type="button" class="btn btn-sm ${idx === pickIdx ? 'btn-primary' : 'btn-ghost'}" data-qrurl="${esc(p.url)}">${esc(p.label)}</button>`
    ).join('');

    const defaultUrl = presets[pickIdx >= 0 ? pickIdx : 0].url;
    qrUrlInput.value = defaultUrl;
    renderQR(defaultUrl);
    qrModal.classList.remove('hidden');
  }

  document.getElementById('qrBtn').addEventListener('click', openQrModal);
  document.getElementById('qrCloseBtn').addEventListener('click', () => qrModal.classList.add('hidden'));
  qrUrlInput.addEventListener('input', () => renderQR(qrUrlInput.value.trim()));
  qrPresetBtns.addEventListener('click', e => {
    const b = e.target.closest('button[data-qrurl]');
    if (!b) return;
    qrPresetBtns.querySelectorAll('button[data-qrurl]').forEach(x => {
      x.className = `btn btn-sm ${x === b ? 'btn-primary' : 'btn-ghost'}`;
    });
    qrUrlInput.value = b.dataset.qrurl;
    renderQR(b.dataset.qrurl);
  });
  document.getElementById('qrCopyBtn').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(qrUrlInput.value.trim());
      document.getElementById('qrCopyBtn').textContent = '已複製 ✓';
      setTimeout(() => { document.getElementById('qrCopyBtn').textContent = '複製'; }, 1500);
    } catch (_) {}
  });

  // SSE Connection
  function connectTeacherSSE() {
    window.MQ_SYNC.connectTeacherStream({
      onOpen: () => {
        connStatus.className = 'badge badge-green';
        connStatus.textContent = '🟢 即時同步中';
      },
      onError: () => {
        connStatus.className = 'badge badge-rose';
        connStatus.textContent = '🔴 重新連線中…';
      },
      onSnapshot: data => {
        studentsMap.clear();
        (data.students || []).forEach(s => studentsMap.set(s.id, s));
        teacherConfig = data.teacherConfig || teacherConfig;
        activityLog = data.activityLog || [];
        if (data.serverInfo) {
          serverInfoCache = data.serverInfo;
        }
        renderControls();
        renderDashboard();
      },
      onStudentUpdate: s => {
        studentsMap.set(s.id, s);
        renderDashboard();
      },
      onActivity: item => {
        activityLog.unshift(item);
        if (activityLog.length > 100) activityLog.length = 100;
        renderFeed();
      },
      onConfig: cfg => {
        teacherConfig = cfg;
        renderControls();
      }
    });
  }

  connectTeacherSSE();
  // Periodic refresh of idle status badges every 15s
  setInterval(renderDashboard, 15000);
})();
