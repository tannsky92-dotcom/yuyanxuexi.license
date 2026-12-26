/* =========================================================================
 * extra.js —— 拓展学习：收纳四语言对照、Python 教材例题、自动化题库与原实验台
 * 原有有效模块全部保留，不删除任何数据或功能。
 * ========================================================================= */
(function (root) {
  'use strict';
  const TABS = [
    { id: 'lang', icon: '🧩', name: '四语言格式对照与单独学习' },
    { id: 'book', icon: '📚', name: '《Python 人人学》教材例题（11 例）' },
    { id: 'autoBank', icon: '📝', name: '《用 Python 自动化枯燥工作》题库（262 题 / 47 项目）' },
    { id: 'embedLab', icon: '🎛️', name: '旧版嵌入式基础演示台（保留）' },
  ];
  function render(sub, state) {
    const cur = TABS.some(t => t.id === sub) ? sub : 'lang';
    let body = '';
    if (cur === 'lang') body = LANG.renderCompare(state);
    else if (cur === 'book') body = BOOK_EXAMPLES.render(state);
    else if (cur === 'autoBank') body = AUTO_BANK_VIEW.render(state);
    else body = EMBED_LAB.render(state.embedLab);
    return `<div class="wrap extra-wrap">
      <div class="extra-head"><span class="guide-kicker">📚 拓展学习</span>
        <h1>语言对照与 Python 教材题库</h1>
        <p>这些内容从主导航移入拓展学习，全部保留并继续可用；核心硬件路线请从「计算机基础 / RV32I 指令学习 / 交互式硬件实验室」进入。</p>
      </div>
      <div class="extra-tabs">${TABS.map(t => `<button class="extra-tab ${t.id===cur?'on':''}" data-extra-tab="${t.id}">${t.icon} ${t.name}</button>`).join('')}</div>
      ${body}
    </div>`;
  }
  const API = { TABS, render };
  root.MLP_EXTRA = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
