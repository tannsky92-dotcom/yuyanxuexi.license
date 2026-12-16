require('../src/codelab-engine.js');
require('../src/codebank-data.js');
const E = globalThis.CODELAB_ENGINE;
const BANK = globalThis.CODEBANK;
const LANGS = ['python', 'c', 'cpp', 'java'];
const LNAME = { python: 'Python', c: 'C', cpp: 'C++', java: 'Java' };

let total = 0, pass = 0;
for (const p of BANK) {
  for (const lang of LANGS) {
    const code = p.solution[lang];
    const c = E.compile(code, lang, p.fn);
    if (!c.ok) {
      console.log(`FAIL 编译 ${LNAME[lang]} ${p.title}: ${c.errors.join(' | ')}`);
      console.log(c.js);
      total++; continue;
    }
    const rs = E.run(c.artifact, p.cases);
    const bad = rs.filter(r => !r.pass);
    total++;
    if (!bad.length) { pass++; }
    else {
      console.log(`FAIL 运行 ${LNAME[lang]} ${p.title}:`);
      bad.forEach(r => console.log(`   ${JSON.stringify(r.input)} 期望=${JSON.stringify(r.expect)} 实际=${JSON.stringify(r.actual)} ${r.err || ''}`));
    }
  }
}
console.log(`\n参考答案编译运行：${pass} / ${total} 通过`);
process.exit(pass === total ? 0 : 1);
