/* =========================================================================
 * auto-bank.js —— 《Automate the Boring Stuff》题库视图
 * 三种模式：练习题（262 题 + 官方答案）/ 编程项目（47 个）/ 可运行练习（12 个）
 * 事件由 app.js 绑定；本模块只负责渲染与取数。
 * ========================================================================= */
(function (root) {
  'use strict';
  const DATA = root.AUTO_BANK;
  const RUN = root.AUTO_BANK_RUNNABLE.RUNNABLE;

  const MODES = [
    { k: 'questions', name: '练习题', count: DATA.STATS.questions },
    { k: 'programs', name: '编程项目', count: DATA.STATS.programs },
    { k: 'runnable', name: '可运行练习', count: RUN.length },
  ];

  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
  function nl(s) { return esc(s).replace(/\n/g, '<br>'); }
  function chapters() { return DATA.CHAPTERS; }
  function byChapter(n) { return DATA.CHAPTERS.find(c => c.num === Number(n)); }
  function runById(id) { return RUN.find(p => p.id === id) || RUN[0]; }
  function fmt(v) {
    if (typeof v === 'string') return JSON.stringify(v);
    if (Array.isArray(v)) return '[' + v.map(fmt).join(', ') + ']';
    if (v && typeof v === 'object') return '{' + Object.keys(v).map(k => k + ': ' + fmt(v[k])).join(', ') + '}';
    return String(v);
  }

  function renderQuestions(st) {
    const list = st.chapter === 'all' ? chapters() : chapters().filter(c => c.num === Number(st.chapter));
    return list.map(c => {
      const qs = c.questions.map(q => {
        const key = c.num + '-' + q.n;
        const open = !!st.shown[key];
        return `<div class="ab-q">
          <div class="ab-q-head"><span class="ab-qn">${q.n}</span><span class="ab-qtext">${nl(q.q)}</span></div>
          ${q.code ? `<pre class="ab-qcode">${esc(q.code)}</pre>` : ''}
          <button class="ab-toggle" data-abq="${key}">${open ? '隐藏答案' : '显示答案'}</button>
          ${open ? `<div class="ab-answer"><b>官方答案</b><div>${nl(q.a)}</div></div>` : ''}
        </div>`;
      }).join('');
      const extras = c.extra.map(x => `<div class="ab-extra">🌟 拓展：${nl(x)}</div>`).join('');
      return `<div class="ab-chapter">
        <div class="ab-ch-head"><span class="ab-ch-num">CH ${c.num}</span>
          <b>${esc(c.zh)}</b><span class="ab-ch-en">${esc(c.title)}</span><span class="ab-ch-cnt">${c.questions.length} 题</span></div>
        <div class="ab-ch-hw">⚙️ ${esc(c.hw)}</div>
        <div class="ab-qs">${qs}</div>${extras}
      </div>`;
    }).join('');
  }

  function renderPrograms(st) {
    const list = st.chapter === 'all' ? chapters() : chapters().filter(c => c.num === Number(st.chapter));
    const shown = list.filter(c => c.programs.length || c.ideas.length);
    if (!shown.length) return `<div class="ab-empty">本章节没有编程项目，试试其它章节。</div>`;
    return shown.map(c => {
      const ps = c.programs.map(p => `<div class="ab-prog">
        <div class="ab-prog-head"><b>${esc(p.zh)}</b><span>${esc(p.title)}</span></div>
        <div class="ab-prog-desc">${nl(p.desc)}</div>
        <div class="ab-prog-hw">⚙️ ${esc(p.hw)}</div>
      </div>`).join('');
      const ideas = c.ideas.length ? `<div class="ab-ideas"><b>💡 拓展思路（${c.ideas.length}）</b>${c.ideas.map(i => `<div>· ${nl(i)}</div>`).join('')}</div>` : '';
      return `<div class="ab-chapter">
        <div class="ab-ch-head"><span class="ab-ch-num">CH ${c.num}</span>
          <b>${esc(c.zh)}</b><span class="ab-ch-en">${esc(c.title)}</span><span class="ab-ch-cnt">${c.programs.length} 个项目</span></div>
        <div class="ab-qs">${ps}${ideas}</div>
      </div>`;
    }).join('');
  }

  function renderRunnable(st) {
    const p = runById(st.runId);
    const code = st.codes[p.id] !== undefined ? st.codes[p.id] : p.starter;
    const res = st.result;
    let resultHtml = `<div class="ab-empty">写好代码后点「编译并运行」，这里会显示每个测试用例的通过情况和实际输出。</div>`;
    if (res) {
      if (!res.compiled) {
        resultHtml = `<div class="ab-empty">编译失败：${esc(res.errors.join('；'))}</div>`;
      } else {
        const rows = res.rows.map(r => `<tr>
          <td class="mono">${fmt(r.input)}</td>
          <td class="mono">${fmt(r.expect)}</td>
          <td class="mono ${r.pass ? '' : 'ab-err'}">${fmt(r.actual)}${r.err ? '<br>' + esc(r.err) : ''}</td>
          <td>${r.pass ? '<span class="ab-pass">✓ 通过</span>' : '<span class="ab-fail">✗ 不符</span>'}</td>
        </tr>`).join('');
        resultHtml = `<table class="ab-table"><thead><tr><th>输入</th><th>期望</th><th>实际</th><th>结果</th></tr></thead><tbody>${rows}</tbody></table>`;
      }
    }
    const nav = RUN.map(x => `<button data-abrun="${x.id}" class="${x.id === p.id ? 'on' : ''}">CH${x.chapter} · ${esc(x.title)}</button>`).join('');
    return `<div class="ab-run">
      <div class="ab-run-nav">${nav}</div>
      <div class="ab-run-grid">
        <div class="ab-run-desc">
          <div class="ab-meta"><span>第 ${p.chapter} 章 · ${esc(byChapter(p.chapter).zh)}</span><span>改编自 ${esc(p.source)}</span></div>
          <h2>${esc(p.title)}</h2>
          <div class="ab-run-text">${nl(p.desc)}</div>
          <div class="ab-hint">💡 ${nl(p.hint)}</div>
          <div class="ab-prog-hw">⚙️ ${esc(p.hw)}</div>
          <div class="ab-sig">Python 签名：def ${p.fn}(${p.params.join(', ')}):</div>
          <div class="ab-case-title">测试用例</div>
          ${p.cases.map(c => `<div class="ab-case">输入 <b>${fmt(c.in)}</b> → 期望 ${fmt(c.expectPrint !== undefined ? c.expectPrint : c.expect)}</div>`).join('')}
        </div>
        <div class="ab-run-work">
          <div class="ab-work-head"><span>🐍 Python · ${p.fn}</span>
            <span><button class="btn" id="abReset">重置</button><button class="btn" id="abSolution">参考答案</button></span></div>
          <textarea class="ab-editor" id="abEditor" spellcheck="false">${esc(code)}</textarea>
          <div class="ab-actions"><button class="btn p" id="abRun">▶ 编译并运行</button>
            <span class="ab-note">浏览器内轻量执行器 · 支持本书基础语法</span></div>
          <div class="ab-result">${resultHtml}</div>
        </div>
      </div>
    </div>`;
  }

  function render(st) {
    const a = st.autoBank;
    const modeChips = MODES.map(m => `<button data-abmode="${m.k}" class="${m.k === a.mode ? 'on' : ''}">${m.name} <i>${m.count}</i></button>`).join('');
    const chChips = ['all'].concat(chapters().map(c => c.num)).map(n =>
      `<button data-abchapter="${n}" class="${String(n) === String(a.chapter) ? 'on' : ''}">${n === 'all' ? '全部章节' : 'CH ' + n}</button>`).join('');
    const attr = DATA.ATTRIBUTION;
    const content = a.mode === 'questions' ? renderQuestions(a)
      : a.mode === 'programs' ? renderPrograms(a) : renderRunnable(a);

    return `<div class="auto-bank">
      <div class="ab-top">
        <div><span class="guide-kicker">📝 自动化题库 · Automate the Boring Stuff 3e</span>
          <div class="ab-attr">原题与答案：${esc(attr.author)} · ${esc(attr.license)} ·
            <a href="${attr.licenseUrl}" target="_blank" rel="noopener">授权条款</a> ·
            <a href="${attr.source}" target="_blank" rel="noopener">原书在线版</a></div>
          <div class="ab-attr">${esc(attr.note)}</div></div>
        <div class="ab-stats"><span>${DATA.STATS.questions} 题</span><span>${DATA.STATS.programs} 项目</span><span>${DATA.STATS.ideas} 拓展</span></div>
      </div>
      <div class="ab-modes">${modeChips}</div>
      <div class="ab-chapters">${chChips}</div>
      ${content}
    </div>`;
  }

  const API = { MODES, render, chapters, byChapter, runById, fmt, esc };
  root.AUTO_BANK_VIEW = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
