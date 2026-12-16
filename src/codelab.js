/* =========================================================================
 * codelab.js —— 编程题库视图：筛选 / 编辑器 / 编译日志 / 运行结果 / 硬件解释
 * 事件由 app.js 绑定；本模块只负责渲染与数据访问。
 * ========================================================================= */
(function (root) {
  'use strict';
  const BANK = root.CODEBANK;
  const LANGS = [
    { k: 'python', name: 'Python', emoji: '🐍' },
    { k: 'c', name: 'C', emoji: '🔧' },
    { k: 'cpp', name: 'C++', emoji: '⚙️' },
    { k: 'java', name: 'Java', emoji: '☕' },
  ];
  const LNAME = { python: 'Python', c: 'C', cpp: 'C++', java: 'Java' };
  const LEVEL = { 1: ['入门', 'easy'], 2: ['进阶', 'mid'], 3: ['挑战', 'hard'] };

  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function topics() {
    return [...new Set(BANK.map(p => p.topic))];
  }
  function byId(id) { return BANK.find(p => p.id === id); }
  function filtered(topic, level) {
    return BANK.filter(p => (topic === 'all' || p.topic === topic) && (!level || p.level === level));
  }

  function fmtVal(v) {
    if (typeof v === 'string') return JSON.stringify(v);
    if (Array.isArray(v)) return '[' + v.map(fmtVal).join(', ') + ']';
    return String(v);
  }

  function renderCodeLab(state) {
    const cl = state.code;
    const p = byId(cl.problemId) || BANK[0];
    const lang = cl.lang;
    const code = cl.codes[p.id + '_' + lang] !== undefined ? cl.codes[p.id + '_' + lang] : p.starter[lang];
    const res = cl.result;              // {compiled, errors, log, rows, passAll} 或 null
    const list = filtered(cl.topic, cl.level);
    const solved = Object.keys(cl.solved || {}).length;

    /* 筛选 chips */
    const topicChips = ['all'].concat(topics()).map(t =>
      `<button data-cltopic="${esc(t)}" class="${t === cl.topic ? 'on' : ''}">${t === 'all' ? '全部知识点' : esc(t)}</button>`).join('');
    const levelChips = [[0, '全部难度'], [1, '入门'], [2, '进阶'], [3, '挑战']].map(([v, n]) =>
      `<button data-cllevel="${v}" class="${v === cl.level ? 'on' : ''}">${n}</button>`).join('');
    /* 题目导航 */
    const nav = list.map(x => {
      const done = cl.solved && cl.solved[x.id];
      return `<button data-clproblem="${x.id}" class="clf-chip ${x.id === p.id ? 'on' : ''}" style="${done ? 'border-color:#8fc4ae;color:var(--green)' : ''}">${x.title}${done ? ' ✓' : ''}</button>`;
    }).join('');
    /* 语言切换 */
    const langBar = LANGS.map(l =>
      `<button data-cllang="${l.k}" class="${l.k === lang ? 'on' : ''}">${l.emoji} ${l.name}</button>`).join('');

    /* 运行结果 */
    let resultHtml;
    if (!res) {
      resultHtml = `<div class="cl-empty">写好代码后点「编译并运行」，这里会显示每个测试用例的通过情况和实际输出。</div>`;
    } else if (!res.compiled) {
      resultHtml = `<div class="cl-empty">编译未通过，请修改代码后重试。</div>`;
    } else {
      const rows = res.rows.map(r => `
        <tr>
          <td class="mono">${fmtVal(r.input)}</td>
          <td class="mono">${fmtVal(r.expect)}</td>
          <td class="mono ${r.pass ? '' : 'cl-row-err'}">${fmtVal(r.actual)}${r.printed ? '<br><span style="color:#9aa59e">输出：' + esc(r.printed.replace(/\n/g, '↵')) + '</span>' : ''}</td>
          <td>${r.err ? '<span class="cl-fail">运行错误</span>' : (r.pass ? '<span class="cl-pass">✓ 通过</span>' : '<span class="cl-fail">✗ 不符</span>')}${r.err ? '<br><span class="cl-row-err">' + esc(r.err) + '</span>' : ''}</td>
          <td class="mono">${r.ms.toFixed(2)} ms</td>
        </tr>`).join('');
      const passCount = res.rows.filter(r => r.pass).length;
      resultHtml = `
        <div class="cl-result-head">
          <span>测试结果 · ${LNAME[lang]}</span>
          <span class="cl-badge ${res.passAll ? 'ok' : 'no'}">${passCount} / ${res.rows.length} 通过</span>
        </div>
        <table class="cl-table">
          <thead><tr><th>输入</th><th>期望</th><th>实际</th><th>结果</th><th>耗时</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>`;
    }

    const logHtml = res && res.log
      ? `<div class="cl-log">${res.log.map(l => `<div class="${l.k}">${esc(l.t)}</div>`).join('')}</div>`
      : '';

    return `<div class="codelab">
      <div class="cl-top">
        <span class="guide-kicker">💻 编程题库 · ${BANK.length} 道题 · 写代码真编译真运行</span>
        <span class="cl-stat">已通过 ${solved} / ${BANK.length}</span>
      </div>

      <div class="cl-filters">
        <div class="clf-row"><span class="clf-label">知识点</span><div class="clf-chips">${topicChips}</div></div>
        <div class="clf-row"><span class="clf-label">难度</span><div class="clf-chips">${levelChips}</div></div>
        <div class="clf-row"><span class="clf-label">选题</span><div class="clf-chips">${nav || '<span class="lg-dim">无匹配题目</span>'}</div></div>
      </div>

      <div class="cl-main">
        <div class="cl-panel cl-desc">
          <div class="cl-head">
            <h1>${esc(p.title)}</h1>
            <span class="cl-lv ${LEVEL[p.level][1]}">${LEVEL[p.level][0]}</span>
          </div>
          <div class="cl-topic">${esc(p.topic)} · 函数 ${p.fn}(${p.params.join(', ')})</div>
          <div class="cl-text" style="margin-top:10px">${esc(p.desc)}</div>
          <div class="cl-sig">示例签名（Python）：def ${p.fn}(${p.params.join(', ')}):</div>
          <div class="cl-cases-t">测试用例</div>
          ${p.cases.map(c => `<div class="cl-case">输入 <b>${fmtVal(c.in)}</b> → 期望 ${fmtVal(c.expectPrint !== undefined ? c.expectPrint : c.expect)}</div>`).join('')}
          <div class="cl-hint">💡 提示：${esc(p.hint)}</div>
          <div class="cl-hw">
            <div class="cl-hw-t">⚙️ 这题在硬件里发生了什么</div>
            <div class="cl-hw-b">${esc(p.hw)}</div>
          </div>
        </div>

        <div class="cl-work">
          <div class="cl-langbar">
            ${langBar}
            <span class="cl-spacer"></span>
            <button class="btn" id="clResetCode">重置代码</button>
            <button class="btn" id="clSolution">参考答案</button>
          </div>

          <div class="cl-editor-wrap">
            <div class="cl-editor-bar"><span><span class="dot"></span>${LNAME[lang]} · ${p.fn}</span><span>可直接编辑 · Tab 缩进</span></div>
            <textarea class="cl-editor" id="clEditor" spellcheck="false">${esc(code)}</textarea>
          </div>

          <div class="cl-actions">
            <button class="btn run" id="clRun">▶ 编译并运行</button>
            <span class="note">编译 = 语法检查 + 生成可执行函数；运行 = 逐个测试用例比对</span>
          </div>

          ${logHtml}

          <div class="cl-result">${resultHtml}</div>
        </div>
      </div>
    </div>`;
  }

  root.CODELAB = {
    LANGS, LNAME, LEVEL, topics, byId, filtered, renderCodeLab, fmtVal,
  };
})(window);
