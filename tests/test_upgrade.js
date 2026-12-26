/* 12 项导航、分级题库、统一实验框架、拓展学习完整性自测 */
const fs = require('fs');
const path = require('path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
require('../src/stm32-sim.js');
require('../src/graded-bank.js');
require('../src/lab-framework.js');
require('../src/extra.js');
require('../src/routes.js');
const B = globalThis.MLP_BANK;
const L = globalThis.MLP_LAB;
const E = globalThis.MLP_EXTRA;
const R = globalThis.APP_ROUTES;
let total = 0, pass = 0;
function check(name, cond, detail) {
  total++;
  if (cond) pass++;
  else console.log('FAIL ' + name + (detail ? ': ' + detail : ''));
}

/* 12 项导航与首页 */
const index = read('index.html');
const labels = ['学习首页','计算机基础','C语言基础','汇编与机器语言','RV32I 指令学习','CPU 工作原理','嵌入式开发','交互式硬件实验室','分级题库','综合编程实验','学习报告','拓展学习'];
check('12 项导航文案完整', labels.every(l => index.includes(l)));
check('首页 12 模块入口', R.HOME_MODULES.length === 12 && R.HOME_MODULES.every(m => index.includes('data-view="' + m.view + '"')));
check('首页显示真实掌握度', /id="masteryVal">0%/.test(index));
check('全部新脚本已引入', ['store.js','courses.js','stm32-sim.js','lab-framework.js','graded-bank.js','extra.js'].every(f => index.includes('src/' + f)));
check('新样式已引入', index.includes('styles/courses.css'));

/* A–L 分级题库 */
check('A–L 十二类完整', B.CATS.length === 12 && B.CATS.map(c => c.id).join('') === 'ABCDEFGHIJKL');
check('每类至少 10 题', B.CATS.every(c => B.byCat(c.id).length >= 10), B.counts().map(c => c.id + ':' + c.count).join(' '));
check('题库总量不少于 120', B.QUESTIONS.length >= 120, String(B.QUESTIONS.length));
check('十种题型全部覆盖', B.TYPES.every(t => B.QUESTIONS.some(q => q.type === t)));
check('每题含解析与难度', B.QUESTIONS.every(q => q.explain && q.explain.length > 8 && q.level >= 1 && q.level <= 3));
check('题号无重复', new Set(B.QUESTIONS.map(q => q.id)).size === B.QUESTIONS.length);
check('题干无重复凑数', new Set(B.QUESTIONS.map(q => q.stem)).size === B.QUESTIONS.length);
check('单选判分正确', B.grade(B.QUESTIONS.find(q => q.type === '单选'), 0).correct === (B.QUESTIONS.find(q => q.type === '单选').answer === 0));
const multi = B.QUESTIONS.find(q => q.type === '多选');
check('多选判分正确', B.grade(multi, multi.answer.slice()).correct && !B.grade(multi, [0]).correct);
const blank = B.QUESTIONS.find(q => q.type === '填空');
check('填空判分支持大小写与空格归一', B.grade(blank, ' ' + blank.answer.toUpperCase() + ' ').correct);
check('题库渲染含错题本与筛选', B.render({ bankCat: 'A', bankType: 'all', bankLevel: 0 }, { wrong: ['A-01'], answers: [] }).includes('只看错题'));

/* 统一实验框架 */
check('统一框架含 STM32 与 RV32I 独立架构实验', L.EXPERIMENTS.length >= 7 && L.EXPERIMENTS.filter(e => e.sim === 'stm32').length >= 6 && L.EXPERIMENTS.some(e => e.sim === 'rv32i'));
check('每个实验具备目标/讲解/连接/初始代码/思考题', L.EXPERIMENTS.every(e => e.goal && e.knowledge.length >= 3 && e.connection && e.question && (e.sim === 'rv32i' || e.starterCode)));
check('STM32 实验覆盖 LED/按键/定时器/PWM/UART/EXTI', ['stm32-led','stm32-button','stm32-timer','stm32-pwm','stm32-uart','stm32-exti'].every(id => L.EXPERIMENTS.some(e => e.id === id)));
const stmForSvg = new globalThis.STM32_SIM.STM32Sim();
stmForSvg.runTo(30); // PC13 = 0 → 板载 LED 亮
const boardHtml = L.boardSVG(stmForSvg.hardware());
check('2D 开发板含板卡型号/PC13 连线/低电平点亮/电源灯区别/PA5 普通 GPIO',
  ['STM32F103C8T6 最小系统板', 'PC13', '低电平点亮', '3.3V 电源指示灯 · 常亮', '不受用户代码控制', 'PA5 仅为普通 GPIO'].every(k => boardHtml.includes(k)));
check('2D 开发板全部关键部件可点击', (boardHtml.match(/data-stm-pin=/g) || []).length >= 10 && (boardHtml.match(/data-stm-part=/g) || []).length >= 4);

/* 拓展学习保留原有模块 */
check('拓展学习保留语言对照/教材例题/自动化题库/旧实验台', E.TABS.map(t => t.id).join() === 'lang,book,autoBank,embedLab');
check('拓展学习渲染调用原模块', /LANG\.renderCompare/.test(read('src/extra.js')) && /BOOK_EXAMPLES\.render/.test(read('src/extra.js')) && /AUTO_BANK_VIEW\.render/.test(read('src/extra.js')) && /EMBED_LAB\.render/.test(read('src/extra.js')));
check('app.js 无硬编码掌握度 62%', !/62%/.test(read('src/app.js')) && !/62%/.test(index));
check('app.js 使用真实持久化模块', /MLP_STORE/.test(read('src/app.js')) && /recordAnswer/.test(read('src/app.js')));

console.log(`\n导航/题库/实验框架/拓展完整性：${pass} / ${total} 通过`);
process.exit(pass === total ? 0 : 1);
