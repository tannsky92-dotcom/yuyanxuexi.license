/* 模拟器自测：汇编、单步执行、事件流、快照回退、轨迹比对 */
const RV32 = require('../src/rv32.js');
global.RV32 = RV32;
const SIM = require('../src/simulator.js');

const progText = [
  'addi t0, x0, 0',
  'addi t1, x0, 3',
  'add t0, t0, t1',   // t0 = 3
  'add t0, t0, t1',   // t0 = 6
  'addi t1, t1, 1',   // t1 = 4
  'sw t0, 0(sp)',
];

let pass = 0, fail = 0;
function ok(cond, msg) { if (cond) { pass++; } else { fail++; console.log('  FAIL:', msg); } }

// 1. 汇编程序
const prog = SIM.assembleProgram(progText);
ok(prog.length === 6, '程序 6 条指令');
ok(prog[2].enc.hex === '0x006282B3', 'add t0,t0,t1 = 0x006282B3');

// 2. 单步执行
const sim = new SIM.Simulator(prog);
let third = null;
for (let i = 0; i < 6; i++) {
  const ev = sim.stepInstruction();
  ok(ev && ev.length === 5, `第 ${i+1} 条产生 5 个微事件`);
  if (i === 3) third = ev; // 第 4 条 add t0,t0,t1（此时 t0=3,t1=3 → 6）
}
ok(sim.regs[5] === 6, 't0 累加两次 = 6，实际=' + sim.regs[5]);
ok(sim.regs[6] === 4, 't1 = 4，实际=' + sim.regs[6]);
ok(sim.mem[0] === 6, 'sw 把 6 写入内存，实际=' + sim.mem[0]);
ok(sim.trace.length === 30, '轨迹 30 个微事件');

// 3. 事件字段（检查第 3 条 add）
ok(third[2].stage === 'EX', '第 3 个事件是 EX');
ok(third[2].alu === 6, 'EX 算出 6，实际=' + third[2].alu);
ok(third[2].plain.length > 5, 'EX 有大白话讲解');
ok(third[4].plain.includes('写回'), 'WB 讲解含写回，实际=' + third[4].plain);

// 4. 时间轴回退（cursor=14 是第 3 条指令的 WB，此时 t0 已=3）
sim.rewindTo(14);
ok(sim.viewState().regs[5] === 3, '回退后 t0=3，实际=' + sim.viewState().regs[5]);
sim.rewindTo(4); // 第 1 条 addi t0,x0,0 完成
ok(sim.viewState().regs[5] === 0, '回退到第 1 条后 t0=0');

// 5. 轨迹比对
const expected = sim.trace.map(e => ({ stage: e.stage, pc: e.pc, alu: e.alu, writeVal: e.writeVal }));
ok(SIM.diffTrace(expected, expected) === null, '相同轨迹无偏离');
const broken = expected.map(x => Object.assign({}, x)); broken[2].alu = 999;
const d = SIM.diffTrace(broken, expected);
ok(d && d.step === 2 && d.cause === '取值错', '篡改 ALU 检出取值错');

// 6. 分支
const bp = SIM.assembleProgram(['addi t0,x0,1', 'beq t0,x0,8', 'addi t0,x0,9', 'addi t1,x0,7']);
const bs = new SIM.Simulator(bp);
bs.stepInstruction(); // t0=1
bs.stepInstruction(); // beq 不成立，顺序执行
bs.stepInstruction(); // t0=9
bs.stepInstruction(); // t1=7
ok(bs.regs[6] === 7, 'beq 不成立顺序执行到 t1=7，实际=' + bs.regs[6]);

console.log(`\n结果：${pass} 通过 / ${fail} 失败`);
process.exit(fail ? 1 : 0);
