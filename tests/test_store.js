/* 持久化与真实掌握度自测 */
const mem = {};
globalThis.localStorage = {
  getItem: k => (k in mem ? mem[k] : null),
  setItem: (k, v) => { mem[k] = String(v); },
  removeItem: k => { delete mem[k]; },
};
require('../src/store.js');
const S = globalThis.MLP_STORE;
let total = 0, pass = 0;
function check(name, cond, detail) {
  total++;
  if (cond) pass++;
  else console.log('FAIL ' + name + (detail ? ': ' + detail : ''));
}

check('空白档案掌握度为 0（不写死）', S.mastery(8, 2) === 0);
check('持久化键存在', !!S.KEY);
S.visit('home');
S.visit('lab');
check('记录已访问视图', S.load().visited.includes('lab'));
S.recordAnswer('A-01', 'A', true, 2);
S.recordAnswer('A-02', 'A', false, 0);
check('记录答题与错题', S.load().answers.length === 2 && S.load().wrong.join() === 'A-02');
S.recordAnswer('A-02', 'A', true, 1);
check('答对后移出错题本', S.load().wrong.length === 0);
S.completeStage('basics-binary', 0);
S.completeStage('basics-binary', 1);
check('记录课程阶段', S.load().courses['basics-binary'].stages.length === 2);
S.completeCourse('basics-binary');
check('记录课程完成', S.load().courses['basics-binary'].completed === true);
S.recordCode('lab:stm32-led', 'HAL_Delay(1);');
check('保存用户代码', S.load().codes['lab:stm32-led'] === 'HAL_Delay(1);');
S.recordExperiment('stm32-led', { completed: true, runs: 3 });
check('记录实验完成与运行次数', S.load().experiments['stm32-led'].completed && S.load().experiments['stm32-led'].runs === 3);
const m = S.masteryDetail(8, 2);
check('掌握度由真实记录计算', m.overall > 0 && m.overall <= 100 && m.rightAns === 2 && m.totalAns === 3 && m.doneCourses === 1 && m.doneExp === 1, JSON.stringify(m));
check('活跃日与连续打卡', m.days >= 1 && S.streak() >= 1);

/* 模拟刷新页面：重新加载模块并从 localStorage 恢复 */
delete require.cache[require.resolve('../src/store.js')];
require('../src/store.js');
const S2 = globalThis.MLP_STORE;
check('刷新后恢复答题记录', S2.load().answers.length === 3);
check('刷新后恢复用户代码', S2.load().codes['lab:stm32-led'] === 'HAL_Delay(1);');
check('刷新后掌握度一致', S2.mastery(8, 2) === m.overall);
S2.reset();
check('清空档案后掌握度归零', S2.mastery(8, 2) === 0 && S2.load().answers.length === 0);

console.log(`\n持久化与真实掌握度：${pass} / ${total} 通过`);
process.exit(pass === total ? 0 : 1);
