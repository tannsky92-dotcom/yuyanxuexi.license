/* 学习路线边界自测：RV32I 与 STM32/51 不得混为一谈 */
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
require('../src/routes.js');
require('../src/guide.js');
require('../src/embed-guide.js');
require('../src/embed-lab.js');
require('../src/hardware.js');
const R = globalThis.APP_ROUTES;

let total = 0, pass = 0;
function check(name, cond, detail) {
  total++;
  if (cond) pass++;
  else console.log('FAIL ' + name + (detail ? ': ' + detail : ''));
}

/* 概念层次 */
check('4 个核心概念', R.CONCEPTS.length === 4);
const byTerm = Object.fromEntries(R.CONCEPTS.map(c => [c.term, c]));
check('RV32I 是指令集架构', /指令集架构/.test(byTerm.RV32I.layer));
check('ARM Cortex-M 是处理器内核', /内核/.test(byTerm['ARM Cortex-M'].layer));
check('STM32 是微控制器产品系列', /产品系列|MCU/.test(byTerm.STM32.layer));
check('51 是 8051 体系', /8051/.test(byTerm['51（8051）'].layer));

/* 三条路线视图互不重叠 */
check('3 条学习路线', R.ROUTES.length === 3);
const sets = R.ROUTES.map(r => new Set(r.items.map(i => i.view)));
const allViews = R.ROUTES.flatMap(r => r.items.map(i => i.view));
check('路线视图无重复', new Set(allViews).size === allViews.length);
check('RV32I 路线 = guide/lab/hardware',
  ['guide', 'lab', 'hardware'].every(v => sets[0].has(v)) && sets[0].size === 3);
check('嵌入式路线 = embedGuide/embedLab',
  ['embedGuide', 'embedLab'].every(v => sets[1].has(v)) && sets[1].size === 2);
check('嵌入式路线不含 RV32I 实验室视图', !sets[1].has('lab') && !sets[1].has('hardware'));
check('每条路线都有边界说明', R.ROUTES.every(r => r.boundary && r.boundary.length > 20));

/* 渲染 */
const html = R.render();
check('总览含架构辨析表', html.includes('一张表分清四个名字') && html.includes('Cortex-M'));
check('总览含三条路线入口', R.ROUTES.every(r => html.includes(r.entryText)));
check('总览明确不混用', html.includes('不混用指令集') && html.includes('不执行 RV32I'));

/* 嵌入式模块不得出现 RV32I 指令或寄存器 */
check('嵌入式引导讲清 Cortex-M', /ARM Cortex-M/.test(read('src/embed-guide.js')));
check('嵌入式引导讲清 8051', /8051/.test(read('src/embed-guide.js')));
check('嵌入式引导声明不执行 RV32I', /不执行 RV32I/.test(read('src/embed-guide.js')));
check('嵌入式实验台标注 Cortex-M', /ARM Cortex-M/.test(read('src/embed-lab.js')));
check('嵌入式实验台声明不执行 RV32I', /不加载也不执行 RV32I/.test(read('src/embed-lab.js')));
check('嵌入式引导页脚独立声明', /不涉及 RV32I 指令/.test(read('src/app.js')));
check('嵌入式模块无 RV32I 指令助记符', !/\b(addi|lw|sw|funct7)\b/.test(read('src/embed-guide.js') + read('src/embed-lab.js')));

/* RV32I 模块明确标注适用路线 */
check('硬件图解标注 RV32I', /RV32I/.test(read('src/hardware.js')));
check('硬件图解声明不适用 STM32/51', /不适用于 STM32 \/ 51/.test(read('src/hardware.js')));
check('机器语言入门标注 RV32I 路线', /RV32I 路线/.test(read('src/guide.js')));

/* 顶栏 12 项导航与架构边界 */
const index = read('index.html');
const NAV = ['home','basics','cbase','asm','rv32i','cpu','embed','lab','quiz','codelab','report','extra'];
check('顶栏不再用 RV32I 概括全平台', /12 个学习模块/.test(index) && !/RV32I · 28 条指令/.test(index));
check('12 项导航完整', NAV.every(v => new RegExp('data-view="' + v + '"').test(index)));
check('导航恰为 12 项', (index.match(/class="tab[" ]/g) || []).length === 12);
check('Python 自动化与教材例题保留在拓展学习', /data-view="extra"/.test(index) && /autoBank/.test(read('src/extra.js')) && /BOOK_EXAMPLES/.test(read('src/extra.js')));
check('总览含 12 个模块入口', NAV.every(v => new RegExp('view: \'' + v + '\'').test(read('src/routes.js'))));

console.log(`\n学习路线边界：${pass} / ${total} 通过`);
process.exit(pass === total ? 0 : 1);
