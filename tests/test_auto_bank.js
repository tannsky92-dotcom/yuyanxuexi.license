/* 自动化题库自测：完整性（不缺题）+ 运行 + 渲染 + 署名 */
require('../src/codelab-engine.js');
require('../src/auto-bank-data.js');
require('../src/auto-bank-runnable.js');
require('../src/auto-bank.js');
const D = globalThis.AUTO_BANK;
const R = globalThis.AUTO_BANK_RUNNABLE.RUNNABLE;
const V = globalThis.AUTO_BANK_VIEW;
const E = globalThis.CODELAB_ENGINE;

let total = 0, pass = 0;
function check(name, cond, detail) {
  total++;
  if (cond) pass++;
  else console.log('FAIL ' + name + (detail ? ': ' + detail : ''));
}

/* 完整性 */
check('24 章', D.CHAPTERS.length === 24, D.CHAPTERS.length);
check('章节编号 1..24 连续', D.CHAPTERS.every((c, i) => c.num === i + 1));
const qCount = D.CHAPTERS.reduce((s, c) => s + c.questions.length, 0);
const aCount = D.CHAPTERS.reduce((s, c) => s + c.questions.filter(q => q.a && q.a.trim()).length, 0);
const pCount = D.CHAPTERS.reduce((s, c) => s + c.programs.length, 0);
const iCount = D.CHAPTERS.reduce((s, c) => s + c.ideas.length, 0);
check('262 道题', qCount === 262, qCount);
check('每题都有官方答案（不缺漏）', aCount === qCount, aCount + '/' + qCount);
check('47 个编程项目', pCount === 47, pCount);
check('40 条拓展思路', iCount === 40, iCount);
check('统计对象一致', D.STATS.questions === qCount && D.STATS.programs === pCount && D.STATS.answered === aCount);
check('题号在章内连续', D.CHAPTERS.every(c => c.questions.every((q, i) => q.n === i + 1)));
check('每题都有中文章节名', D.CHAPTERS.every(c => c.zh && /[\u4e00-\u9fa5]/.test(c.zh)));
check('题目已全中文（答案允许纯代码）', D.CHAPTERS.every(c => c.questions.every(q =>
  /[\u4e00-\u9fa5]/.test(q.q) && q.a && q.a.trim())));
check('项目说明已全中文', D.CHAPTERS.every(c => c.programs.every(p => /[\u4e00-\u9fa5]/.test(p.desc))));
check('每个项目都有中文名和硬件讲解', D.CHAPTERS.every(c => c.programs.every(p => p.zh && p.hw)));

/* 署名 */
check('署名含作者与出版社', /Al Sweigart/.test(D.ATTRIBUTION.author) && /No Starch Press/.test(D.ATTRIBUTION.author));
check('署名含 CC BY-NC-SA 4.0', /CC BY-NC-SA 4\.0/.test(D.ATTRIBUTION.license));
check('署名含授权链接', /creativecommons\.org\/licenses\/by-nc-sa\/4\.0/.test(D.ATTRIBUTION.licenseUrl));

/* 可运行练习 */
check('12 个可运行练习', R.length === 12, R.length);
for (const p of R) {
  const c = E.compile(p.solution, 'python', p.fn);
  if (!c.ok) { check('编译 ' + p.id, false, c.errors.join('|')); continue; }
  const rs = E.run(c.artifact, p.cases);
  check('运行 ' + p.id, rs.every(r => r.pass),
    rs.filter(r => !r.pass).map(r => JSON.stringify(r.expect) + '!=' + JSON.stringify(r.actual)).join(' '));
}

/* 渲染三种模式 */
const st = { autoBank: { mode: 'questions', chapter: 'all', shown: {}, runId: R[0].id, codes: {}, result: null } };
check('练习题模式渲染', V.render(st).includes('显示答案'));
st.autoBank.mode = 'programs';
check('项目模式渲染', V.render(st).includes('ab-prog'));
st.autoBank.mode = 'runnable';
check('可运行模式渲染', V.render(st).includes('abEditor'));
st.autoBank.shown['1-1'] = true; st.autoBank.mode = 'questions';
check('答案展开渲染', V.render(st).includes('官方答案'));
st.autoBank.chapter = '9';
check('章节筛选渲染', V.render(st).includes('第 9 章'));

console.log(`\n自动化题库：${pass} / ${total} 通过`);
process.exit(pass === total ? 0 : 1);
