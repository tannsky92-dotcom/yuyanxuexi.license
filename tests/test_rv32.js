/* 平台内核自测：28 条指令编码 + 8 条黄金向量 + 往返解码 + 性能 */
const RV = require('../src/rv32.js');

const CASES = [
  ['addi t1, t1, 1',    '0x00130313', 'addi'],
  ['add t0, t0, t1',    '0x006282B3', 'add'],
  ['bge t1, t2, 16',    '0x00735863', 'bge'],
  ['addi t0, x0, 0',    '0x00000293', 'addi'],
  ['addi t1, x0, 1',    '0x00100313', 'addi'],
  ['lw t0, 0(sp)',      '0x00012283', 'lw'],
  ['sw t0, 4(sp)',      '0x00512223', 'sw'],
  ['jal ra, 8',         '0x008000EF', 'jal'],
  ['beq t0, t1, 8',     '0x00628463', 'beq'],
  ['sub t2, t1, t0',    null, 'sub'],
  ['slt a0, t0, t1',    null, 'slt'],
  ['xor a1, a0, t0',    null, 'xor'],
  ['or  a2, a1, a0',    null, 'or'],
  ['and a3, a2, a1',    null, 'and'],
  ['sll a4, a3, a2',    null, 'sll'],
  ['srl a5, a4, a3',    null, 'srl'],
  ['sra s0, a5, a4',    null, 'sra'],
  ['slti s1, s0, -3',   null, 'slti'],
  ['slli s2, s1, 4',    null, 'slli'],
  ['srli s3, s2, 2',    null, 'srli'],
  ['srai s4, s3, 1',    null, 'srai'],
  ['andi s5, s4, 255',  null, 'andi'],
  ['ori  s6, s5, 16',   null, 'ori'],
  ['xori s7, s6, 1',    null, 'xori'],
  ['lui  s8, 4096',     null, 'lui'],
  ['lb   s9, 2(s8)',    null, 'lb'],
  ['sb   s9, 3(s8)',    null, 'sb'],
  ['bne  s9, s8, 12',   null, 'bne'],
];

let pass = 0, golden = 0, goldenPass = 0, rtPass = 0;
const fails = [];
for (const [asm, wantHex, wantMn] of CASES) {
  const r = RV.assemble(asm);
  if (!r) { fails.push(asm + ' 解析失败'); continue; }
  pass++;
  if (wantHex) {
    golden++;
    if (r.hex === wantHex) goldenPass++; else fails.push(`${asm} 黄金向量不符 ${r.hex} != ${wantHex}`);
  }
  const back = RV.decode(r.word);
  if (back.mn === wantMn) rtPass++; else fails.push(`${asm} 往返解码不符 ${back.mn}`);
}

/* 性能：编码 + 解码平均耗时 */
const N = 20000;
const t0 = process.hrtime.bigint();
for (let i = 0; i < N; i++) {
  const r = RV.assemble(CASES[i % CASES.length][0]);
  RV.decode(r.word);
}
const dt = Number(process.hrtime.bigint() - t0) / 1e6;
const avgUs = dt / N * 1000;

console.log(JSON.stringify({
  total: CASES.length, assembled: pass, golden, goldenPass, roundtrip: rtPass,
  avgEncodeDecodeUs: Number(avgUs.toFixed(2)), totalMs: Number(dt.toFixed(0)), fails
}, null, 2));
