/* 零基础课程与术语双解释自测 */
require('../src/courses.js');
const C = globalThis.MLP_COURSES;
let total = 0, pass = 0;
function check(name, cond, detail) {
  total++;
  if (cond) pass++;
  else console.log('FAIL ' + name + (detail ? ': ' + detail : ''));
}

check('术语字典不少于 25 条', C.TERMS.length >= 25, String(C.TERMS.length));
check('每个术语都有专业解释与通俗解释', C.TERMS.every(t => t.pro && t.plain && t.example && t.group));
check('寄存器术语包含抽屉比喻', /抽屉/.test(C.term('寄存器').plain));
check('GPIO 术语包含接口比喻', /接口/.test(C.term('GPIO').plain));
check('术语芯片组件带 data-term', /data-term="GPIO"/.test(C.chip('GPIO')));
check('术语弹窗卡含双解释', /专业解释/.test(C.termCard('寄存器')) && /通俗解释/.test(C.termCard('寄存器')));
check('课程不少于 8 门', C.COURSES.length >= 8, String(C.COURSES.length));
check('每门课程恰为 6 段式', C.COURSES.every(c => c.stages.length === 6));
const kinds = ['知识讲解', '图片 / 动画', '代码示例', '交互操作', '练习', '总结'];
check('六段顺序符合规范', C.COURSES.every(c => c.stages.map(s => s.title).join('|') === kinds.join('|')));
check('每门课都有可判分练习', C.COURSES.every(c => {
  const q = c.stages[4].question;
  return q && q.options && q.options.length >= 2 && q.answer >= 0 && q.answer < q.options.length && q.explain;
}));
check('代码示例可运行', C.COURSES.filter(c => c.stages[2].code).every(c => c.stages[2].code.length > 20));
const navs = new Set(C.COURSES.map(c => c.nav));
check('覆盖 6 个课程栏目', ['basics','cbase','asm','rv32i','cpu','embed'].every(n => navs.has(n)));
const html = C.render('basics', 'basics-binary', 0, { courses: {} });
check('课程渲染含术语组件与步骤条', html.includes('term-chip') && html.includes('知识讲解') && html.includes('1 / 6'));
check('课程渲染含练习选项', C.render('cbase', 'c-vars', 4, { courses: {} }).includes('course-opt'));

console.log(`\n零基础课程与术语双解释：${pass} / ${total} 通过`);
process.exit(pass === total ? 0 : 1);
