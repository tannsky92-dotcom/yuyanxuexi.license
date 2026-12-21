/* 教材例题自测：每例原书代码都能在本平台执行，且输出与原书一致 */
require('../src/codelab-engine.js');
require('../src/book-examples.js');
const E = globalThis.CODELAB_ENGINE;
const B = globalThis.BOOK_EXAMPLES;

let total = 0, pass = 0;
const wrap = body => 'def __bookmain__():\n' + body.split('\n').map(l => '    ' + l).join('\n');

for (const ex of B.EXAMPLES) {
  total++;
  const c = E.compile(wrap(ex.code), 'python', '__bookmain__');
  if (!c.ok) {
    console.log(`FAIL 编译 ${ex.id}: ${c.errors.join(' | ')}`);
    console.log(c.js);
    continue;
  }
  const rs = E.run(c.artifact, [{ in: [], expectPrint: ex.output }]);
  const r = rs[0];
  if (r.err) {
    console.log(`FAIL 运行 ${ex.id}: ${r.err}`);
  } else if (r.pass) {
    pass++;
  } else {
    console.log(`FAIL 输出 ${ex.id}: 期望=${JSON.stringify(ex.output)} 实际=${JSON.stringify(r.printed)}`);
  }
}

/* 渲染与署名检查 */
total++;
try {
  const html = B.render({ book: { step: 0, chapter: 'all', code: null, result: null } });
  if (!html.includes('bkEditor') || !html.includes('原书代码')) throw new Error('渲染缺少关键结构');
  pass++;
} catch (e) { console.log('FAIL 渲染: ' + e.message); }

total++;
if (/CC BY-NC-SA/.test(B.ATTRIBUTION) && /Severance/.test(B.ATTRIBUTION)) pass++;
else console.log('FAIL 署名信息不完整');

/* 语法高亮不得把字符串里的符号误染 */
total++;
const hl = B.highlightPy("print('Count: ', 6)  # hi");
if (hl.includes('bk-str') && hl.includes('bk-cm') && hl.includes('bk-kw')) pass++;
else console.log('FAIL 语法高亮: ' + hl);

console.log(`\n教材例题编译运行：${pass} / ${total} 通过`);
process.exit(pass === total ? 0 : 1);
