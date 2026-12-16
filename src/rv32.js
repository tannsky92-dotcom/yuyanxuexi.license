/* RV32I 子集（28 条）编解码器 —— 平台汇编/机器码对照功能的内核 */
(function (root) {
  const R = { x0: 0, ra: 1, sp: 2, gp: 3, tp: 4, t0: 5, t1: 6, t2: 7, s0: 8, s1: 9,
    a0: 10, a1: 11, a2: 12, a3: 13, a4: 14, a5: 15, a6: 16, a7: 17,
    s2: 18, s3: 19, s4: 20, s5: 21, s6: 22, s7: 23, s8: 24, s9: 25, s10: 26, s11: 27, t3: 28, t4: 29, t5: 30, t6: 31 };
  const REV = Object.fromEntries(Object.entries(R).map(([k, v]) => [v, k]));

  const OPC = { LUI: 0x37, JAL: 0x6f, JALR: 0x67, BRANCH: 0x63, LOAD: 0x03, STORE: 0x23, OPIMM: 0x13, OP: 0x33 };
  const F3 = { addi: 0, slti: 2, andi: 7, ori: 6, xori: 4, slli: 1, srli: 5, srai: 5,
    add: 0, sub: 0, and: 7, or: 6, xor: 4, sll: 1, srl: 5, sra: 5, slt: 2,
    lw: 2, sw: 2, lb: 0, sb: 0, beq: 0, bne: 1, blt: 4, bge: 5, jalr: 0 };

  const bits = (v, hi, lo) => (v >>> lo) & ((1 << (hi - lo + 1)) - 1);

  function reg(name) {
    if (name === undefined || name === null) return null;
    const k = String(name).trim();
    if (k in R) return R[k];
    const m = k.match(/^x(\d+)$/);
    if (m) return parseInt(m[1], 10);
    return null;
  }

  const encR = (f7, rs2, rs1, f3, rd, op) => ((f7 & 0x7f) << 25 | rs2 << 20 | rs1 << 15 | f3 << 12 | rd << 7 | op) >>> 0;
  const encI = (imm, rs1, f3, rd, op) => ((imm & 0xfff) << 20 | rs1 << 15 | f3 << 12 | rd << 7 | op) >>> 0;
  function encS(imm, rs2, rs1, f3, op) {
    const i = imm & 0xfff;
    return (bits(i, 11, 5) << 25 | rs2 << 20 | rs1 << 15 | f3 << 12 | bits(i, 4, 0) << 7 | op) >>> 0;
  }
  function encB(imm, rs2, rs1, f3, op) {
    const i = imm & 0x1fff;
    return (bits(i, 12, 12) << 31 | bits(i, 10, 5) << 25 | rs2 << 20 | rs1 << 15 | f3 << 12 |
      bits(i, 4, 1) << 8 | bits(i, 11, 11) << 7 | op) >>> 0;
  }
  const encU = (imm, rd, op) => (((imm >>> 12) & 0xfffff) << 12 | rd << 7 | op) >>> 0;
  function encJ(imm, rd, op) {
    const i = imm & 0x1fffff;
    return (bits(i, 20, 20) << 31 | bits(i, 10, 1) << 21 | bits(i, 11, 11) << 20 |
      bits(i, 19, 12) << 12 | rd << 7 | op) >>> 0;
  }

  const num = (v) => {
    if (v === undefined) return 0;
    const t = String(v).trim().replace(/^#/, '');
    return /^0x/i.test(t) ? parseInt(t, 16) : parseInt(t, 10);
  };
  /* "4(sp)" / "0(x2)" -> {imm, base} */
  function memOp(s) {
    const m = String(s || '').match(/^(-?(?:0x)?[0-9a-fA-F]+)?\((\w+)\)$/);
    if (!m) return null;
    return { imm: m[1] ? num(m[1]) : 0, base: reg(m[2]) };
  }

  function assemble(line) {
    const s = String(line).replace(/[#;].*$/, '').replace(/\s+/g, ' ').replace(/,\s*/g, ', ').trim();
    if (!s) return null;
    const sp = s.indexOf(' ');
    let mn = (sp < 0 ? s : s.slice(0, sp)).toLowerCase();
    let ops = sp < 0 ? [] : s.slice(sp + 1).split(',').map(t => t.trim()).filter(t => t.length);

    if (mn === 'li') { mn = 'addi'; ops = [ops[0], 'x0', ops[1]]; }
    if (mn === 'mv') { mn = 'addi'; ops = [ops[0], ops[1], '0']; }
    if (mn === 'j') { mn = 'jal'; ops = ['x0', ops[0]]; }
    if (mn === 'ret') { mn = 'jalr'; ops = ['x0', '0(ra)']; }
    if (mn === 'nop') { mn = 'addi'; ops = ['x0', 'x0', '0']; }

    let code = 0, form = '';
    const rd = reg(ops[0]), r1 = reg(ops[1]), r2 = reg(ops[2]);
    const mem = memOp(ops[1]);

    switch (mn) {
      case 'lui': code = encU(num(ops[1]), rd, OPC.LUI); form = 'U'; break;
      case 'jal':
        if (ops.length === 1) code = encJ(num(ops[0]), R.ra, OPC.JAL);
        else code = encJ(num(ops[1]), rd, OPC.JAL);
        form = 'J'; break;
      case 'jalr':
        if (mem) code = encI(mem.imm, mem.base, 0, rd, OPC.JALR);
        else code = encI(num(ops[2]), r1, 0, rd, OPC.JALR);
        form = 'I'; break;
      case 'beq': case 'bne': case 'blt': case 'bge':
        code = encB(num(ops[2]), reg(ops[1]), reg(ops[0]), F3[mn], OPC.BRANCH); form = 'B'; break;
      case 'lw': case 'lb':
        code = encI(mem.imm, mem.base, F3[mn], rd, OPC.LOAD); form = 'I'; break;
      case 'sw': case 'sb':
        code = encS(mem.imm, reg(ops[0]), mem.base, F3[mn], OPC.STORE); form = 'S'; break;
      case 'addi': case 'slti': case 'andi': case 'ori': case 'xori':
        code = encI(num(ops[2]), r1, F3[mn], rd, OPC.OPIMM); form = 'I'; break;
      case 'slli': case 'srli': case 'srai':
        code = encI((num(ops[2]) & 0x1f) | (mn === 'srai' ? 0x400 : 0), r1, F3[mn], rd, OPC.OPIMM); form = 'I'; break;
      case 'add': case 'sub': case 'and': case 'or': case 'xor': case 'sll': case 'srl': case 'sra': case 'slt':
        code = encR((mn === 'sub' || mn === 'sra') ? 0x20 : 0, r2, r1, F3[mn], rd, OPC.OP); form = 'R'; break;
      default: return null;
    }
    const word = code >>> 0;
    const dec = decode(word, mn);
    return { asm: s, hex: '0x' + word.toString(16).toUpperCase().padStart(8, '0'), word, form, dec, mn };
  }

  /* 反汇编：机器码 -> 指令与字段 */
  function decode(w, hintMn) {
    w = w >>> 0;
    const op = w & 0x7f, rd = (w >>> 7) & 0x1f, f3 = (w >>> 12) & 0x7;
    const rs1 = (w >>> 15) & 0x1f, rs2 = (w >>> 20) & 0x1f, f7 = (w >>> 25) & 0x7f;
    const immI = (w >> 20);
    let mn = hintMn, imm = 0, form = 'R';

    if (op === OPC.OP) {
      form = 'R';
      mn = mn || { 0: f7 === 0x20 ? 'sub' : 'add', 7: 'and', 6: 'or', 4: 'xor', 1: 'sll', 5: f7 === 0x20 ? 'sra' : 'srl', 2: 'slt' }[f3];
    } else if (op === OPC.OPIMM) {
      form = 'I'; imm = immI;
      mn = mn || { 0: 'addi', 2: 'slti', 7: 'andi', 6: 'ori', 4: 'xori', 1: 'slli', 5: (immI & 0x400) ? 'srai' : 'srli' }[f3];
    } else if (op === OPC.LOAD) {
      form = 'I'; imm = immI; mn = mn || { 2: 'lw', 0: 'lb' }[f3];
    } else if (op === OPC.STORE) {
      form = 'S'; mn = mn || { 2: 'sw', 0: 'sb' }[f3];
      imm = ((((w >>> 25) & 0x7f) << 5) | ((w >>> 7) & 0x1f)) << 20 >> 20;
    } else if (op === OPC.BRANCH) {
      form = 'B';
      imm = (((w >>> 31) & 1) << 12 | ((w >>> 7) & 1) << 11 | ((w >>> 25) & 0x3f) << 5 | ((w >>> 8) & 0xf) << 1) << 19 >> 19;
      mn = mn || { 0: 'beq', 1: 'bne', 4: 'blt', 5: 'bge' }[f3];
    } else if (op === OPC.JAL) {
      form = 'J';
      imm = (((w >>> 31) & 1) << 20 | ((w >>> 12) & 0xff) << 12 | ((w >>> 20) & 1) << 11 | ((w >>> 21) & 0x3ff) << 1) << 11 >> 11;
      mn = mn || 'jal';
    } else if (op === OPC.JALR) { form = 'I'; imm = immI; mn = mn || 'jalr'; }
    else if (op === OPC.LUI) { form = 'U'; mn = mn || 'lui'; imm = w & 0xfffff000; }

    const f = {
      opcode: '0x' + op.toString(16).toUpperCase().padStart(2, '0'),
      rd: REV[rd], rdN: rd, funct3: '0b' + f3.toString(2).padStart(3, '0'),
      rs1: REV[rs1], rs1N: rs1, rs2: REV[rs2], rs2N: rs2,
      funct7: '0b' + f7.toString(2).padStart(7, '0'), imm,
      bits: { opcode: [6, 0], rd: [11, 7], funct3: [14, 12], rs1: [19, 15], rs2: [24, 20], funct7: [31, 25] }
    };
    return { mn, form, fields: f, imm };
  }

  const API = { assemble, decode, R, toHex: (w) => '0x' + (w >>> 0).toString(16).toUpperCase().padStart(8, '0') };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  root.RV32 = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
