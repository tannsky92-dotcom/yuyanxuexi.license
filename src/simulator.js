/* =========================================================================
 * simulator.js —— RV32I 单步模拟器（确定性状态机）
 * 职责：把一条指令拆成 IF/ID/EX/MEM/WB 五个微事件，产出事件流；
 *       提供快照回退、轨迹比对。所有界面数值都从这里取，讲解只引用事件。
 * 依赖：rv32.js（全局 RV32）
 * ========================================================================= */
(function (root) {
  'use strict';
  const RV32 = root.RV32;
  if (!RV32) throw new Error('simulator.js 需要 rv32.js 先加载');

  const S = (v, bits) => {
    // 有符号渲染（按 bits 位宽）
    v = v | 0;
    const sign = 1 << (bits - 1);
    if (v & sign) v -= 1 << bits;
    return v;
  };
  const hx = (v) => '0x' + (v >>> 0).toString(16).toUpperCase().padStart(8, '0');
  const hxShort = (v) => '0x' + (v >>> 0).toString(16).toUpperCase().padStart(4, '0');

  /* 把 32 位机器码按字段切成「二进制片段」，供图解上色 */
  function fieldSlices(word, form) {
    const w = word >>> 0;
    const b = (hi, lo) => ((w >>> lo) & ((1 << (hi - lo + 1)) - 1));
    const bin = (v, n) => (v >>> 0).toString(2).padStart(n, '0');
    const order = {
      R: [['funct7', 31, 25], ['rs2', 24, 20], ['rs1', 19, 15], ['funct3', 14, 12], ['rd', 11, 7], ['opcode', 6, 0]],
      I: [['imm[11:0]', 31, 20], ['rs1', 19, 15], ['funct3', 14, 12], ['rd', 11, 7], ['opcode', 6, 0]],
      S: [['imm[11:5]', 31, 25], ['rs2', 24, 20], ['rs1', 19, 15], ['funct3', 14, 12], ['imm[4:0]', 11, 7], ['opcode', 6, 0]],
      B: [['imm[12|10:5]', 31, 25], ['rs2', 24, 20], ['rs1', 19, 15], ['funct3', 14, 12], ['imm[4:1|11]', 11, 7], ['opcode', 6, 0]],
      U: [['imm[31:12]', 31, 12], ['rd', 11, 7], ['opcode', 6, 0]],
      J: [['imm[20|10:1|11|19:12]', 31, 12], ['rd', 11, 7], ['opcode', 6, 0]],
    }[form] || [];
    return order.map(([name, hi, lo]) => ({
      name,
      bits: hi - lo + 1,
      value: bin(b(hi, lo), hi - lo + 1),
      raw: b(hi, lo),
      hi, lo,
    }));
  }

  /** 生成一条指令的五个微事件 */
  function microEvents(pc, enc, regs, mem) {
    const dec = enc.dec;
    const f = dec.fields;
    const rs1 = f.rs1N, rs2 = f.rs2N, rd = f.rdN;
    const a = regs[rs1] | 0, b = regs[rs2] | 0;
    const imm = dec.imm | 0;
    const isR = enc.form === 'R';
    const aluSrc = !isR; // I/S/U/J/B 型第二操作数来自立即数
    const opB = aluSrc ? imm : b;

    // 计算 ALU 结果（按助记符）
    let alu = 0, aluOp = 'ADD', memAddr = null, memVal = null, writeVal = 0, nextPc = (pc + 4) >>> 0;
    const mn = enc.mn;
    switch (mn) {
      case 'add': case 'addi': alu = (a + opB) | 0; aluOp = 'ADD'; break;
      case 'sub': alu = (a - opB) | 0; aluOp = 'SUB'; break;
      case 'and': case 'andi': alu = a & opB; aluOp = 'AND'; break;
      case 'or': case 'ori': alu = a | opB; aluOp = 'OR'; break;
      case 'xor': case 'xori': alu = a ^ opB; aluOp = 'XOR'; break;
      case 'sll': case 'slli': alu = a << (opB & 0x1f); aluOp = 'SLL'; break;
      case 'srl': case 'srli': alu = (a >>> 0) >>> (opB & 0x1f); aluOp = 'SRL'; break;
      case 'sra': case 'srai': alu = a >> (opB & 0x1f); aluOp = 'SRA'; break;
      case 'slt': case 'slti': alu = a < opB ? 1 : 0; aluOp = 'SLT'; break;
      case 'lui': alu = imm & 0xfffff000; aluOp = 'LUI'; break;
      case 'auipc': alu = (pc + (imm & 0xfffff000)) | 0; aluOp = 'AUIPC'; break;
      case 'lw': case 'lb':
        memAddr = (a + imm) | 0; alu = memAddr; aluOp = 'ADD';
        memVal = mn === 'lw' ? (mem[memAddr] | mem[memAddr + 1] << 8 | mem[memAddr + 2] << 16 | mem[memAddr + 3] << 24 | 0)
          : S(mem[memAddr], 8);
        writeVal = memVal; break;
      case 'sw': case 'sb':
        memAddr = (a + imm) | 0; alu = memAddr; aluOp = 'ADD';
        memVal = b; break;
      case 'beq': case 'bne': case 'blt': case 'bge': {
        aluOp = 'CMP';
        const cond = mn === 'beq' ? a === b : mn === 'bne' ? a !== b : mn === 'blt' ? a < b : a >= b;
        alu = cond ? 1 : 0;
        if (cond) nextPc = (pc + imm) >>> 0;
        break;
      }
      case 'jal': alu = 1; aluOp = 'JUMP'; writeVal = (pc + 4) >>> 0; nextPc = (pc + imm) >>> 0; break;
      case 'jalr': alu = 1; aluOp = 'JUMP'; writeVal = (pc + 4) >>> 0; nextPc = (a + imm) >>> 0; break;
      default: alu = 0;
    }
    if (mn === 'add' || mn === 'addi' || mn === 'sub' || mn === 'and' || mn === 'andi' ||
        mn === 'or' || mn === 'ori' || mn === 'xor' || mn === 'xori' || mn === 'sll' || mn === 'slli' ||
        mn === 'srl' || mn === 'srli' || mn === 'sra' || mn === 'srai' || mn === 'slt' || mn === 'slti' ||
        mn === 'lui' || mn === 'auipc') writeVal = alu;

    const writesReg = !(mn === 'sw' || mn === 'sb' || mn === 'beq' || mn === 'bne' || mn === 'blt' || mn === 'bge') && rd !== 0;
    const accessesMem = mn === 'lw' || mn === 'lb' || mn === 'sw' || mn === 'sb';
    const slices = fieldSlices(enc.word, enc.form);

    const base = { pc, ins: enc.asm, hex: enc.hex, mn, form: enc.form, fields: f, slices,
      rs1, rs2, rd, a, b, imm, alu, aluOp, memAddr, memVal, writeVal, writesReg, accessesMem, nextPc,
      word: enc.word };

    return [
      Object.assign({}, base, { stage: 'IF', phase: 0,
        plain: `按工单号 PC=${hxShort(pc)}，去「指令仓库」取回一条 32 位指令：${enc.hex}`,
        detail: `取指部件把 PC 指向的地址送到指令存储器，读回 32 位二进制字。取完 PC 先加 4，指向下一条指令。`,
        active: ['pc', 'imem'], values: { pc: hxShort(pc), word: enc.hex } }),
      Object.assign({}, base, { stage: 'ID', phase: 1,
        plain: `领班看懂工单：这是 ${mn}，要用 ${f.rs1} 和 ${f.rs2}，结果写进 ${f.rd}`,
        detail: `译码器拆开 opcode 与 funct 字段认出指令类型，同时从寄存器堆读出 rs1、rs2 的值。`,
        active: ['imem', 'decode', 'regfile'], values: { rs1: `${f.rs1}=${a}`, rs2: `${f.rs2}=${b}` } }),
      Object.assign({}, base, { stage: 'EX', phase: 2,
        plain: accessesMem
          ? `计算器算出要去的内存地址：${a} + ${imm} = ${alu}`
          : (mn.startsWith('b') || mn === 'jal' || mn === 'jalr')
            ? `计算器比较 ${a} 与 ${opB}，决定是否跳转`
            : `计算器算 ${a} ${({ADD:'+',SUB:'−',AND:'&',OR:'|',XOR:'^',SLL:'<<',SRL:'>>',SRA:'>>',SLT:'<',LUI:'|',AUIPC:'+'})[aluOp] || '?'} ${opB} = ${alu}`,
        detail: `ALU（算术逻辑单元）像计算器：控制单元根据 opcode/funct 告诉它做哪种运算，两个操作数来自寄存器或立即数。`,
        active: ['decode', 'regfile', 'alu'], values: { A: a, B: opB, Y: alu, aluOp } }),
      Object.assign({}, base, { stage: 'MEM', phase: 3,
        plain: accessesMem
          ? (mn[0] === 's' ? `把 ${memVal} 存到内存地址 ${hxShort(memAddr)}` : `从内存地址 ${hxShort(memAddr)} 取回 ${memVal}`)
          : `这条指令不访问内存，歇一拍（MEM 空转）`,
        detail: `访存阶段只有读写内存的指令才用数据总线；其余指令在这里等待，仍然消耗一个时钟周期。`,
        active: accessesMem ? ['alu', 'dmem'] : [], idle: !accessesMem,
        values: accessesMem ? { addr: hxShort(memAddr), data: memVal } : {} }),
      Object.assign({}, base, { stage: 'WB', phase: 4,
        plain: writesReg
          ? `把算好的 ${writeVal} 写回便签 ${f.rd}，这一拍完成`
          : `这条指令不写寄存器，本拍结束`,
        detail: `写回阶段在时钟上升沿把结果写进目标寄存器。因为先读后写，即使 rd 与 rs1 相同，读到的仍是旧值。`,
        active: writesReg ? ['alu', 'dmem', 'regfile'] : [], values: writesReg ? { rd: f.rd, value: writeVal } : {} }),
    ];
  }

  class Simulator {
    constructor(program) {
      this.program = program; // [{addr, asm, enc}]
      this.reset();
    }
    reset() {
      this.pc = this.program.length ? this.program[0].addr : 0;
      this.regs = new Array(32).fill(0);
      this.mem = new Uint8Array(64 * 1024);
      this.cycle = 0;
      this.trace = [];
      this.cursor = -1; // 当前处于第几条微事件
      this.snapshots = [this.snapshot()];
      this.halted = false;
      return this;
    }
    snapshot() {
      return { pc: this.pc, regs: this.regs.slice(), mem: this.mem.slice(), cycle: this.cycle,
        traceLen: this.trace.length };
    }
    restore(snap) {
      this.pc = snap.pc; this.regs = snap.regs.slice(); this.mem = snap.mem.slice();
      this.cycle = snap.cycle; this.trace = this.trace.slice(0, snap.traceLen);
      this.cursor = this.trace.length - 1; this.halted = false;
    }
    instrAt(pc) {
      return this.program.find(i => i.addr === pc) || null;
    }
    /** 执行下一条「指令」，把它的 5 个微事件加入轨迹；返回事件数组 */
    stepInstruction() {
      if (this.halted) return null;
      const ins = this.instrAt(this.pc);
      if (!ins) { this.halted = true; return null; }
      const events = microEvents(this.pc, ins.enc, this.regs, this.mem);
      // 真正落库：按事件里的结果更新状态
      const last = events[4];
      if (last.accessesMem) {
        if (last.mn === 'sw' || last.mn === 'sb') {
          const v = last.memVal;
          this.mem[last.memAddr] = v & 0xff;
          if (last.mn === 'sw') {
            this.mem[last.memAddr + 1] = (v >>> 8) & 0xff;
            this.mem[last.memAddr + 2] = (v >>> 16) & 0xff;
            this.mem[last.memAddr + 3] = (v >>> 24) & 0xff;
          }
        }
      }
      if (last.writesReg) this.regs[last.rd] = last.writeVal | 0;
      this.pc = last.nextPc >>> 0;
      this.cycle += 5;
      events.forEach(e => { e.step = this.trace.length; this.trace.push(e); });
      this.cursor = this.trace.length - 1;
      this.snapshots.push(this.snapshot());
      if (!this.instrAt(this.pc)) this.halted = true;
      return events;
    }
    /** 在微事件级别前后移动（用于时间轴单拍/回退），仅移动游标不重算 */
    moveCursor(delta) {
      this.cursor = Math.max(0, Math.min(this.trace.length - 1, this.cursor + delta));
      return this.current();
    }
    current() { return this.trace[this.cursor] || null; }
    /** 把游标移到指定微事件（纯回放，不重算、不截断轨迹） */
    rewindTo(cursor) {
      this.cursor = Math.max(0, Math.min(this.trace.length - 1, cursor));
      this.halted = false;
      return this.current();
    }
    /** 从轨迹重放出「游标所在时刻」的状态：执行完前 n 条指令后的寄存器/内存/PC。
     *  这样回退、拖动时间轴都得到确定结果，且不依赖快照是否被截断。 */
    viewState() {
      const regs = new Array(32).fill(0);
      const mem = new Uint8Array(64 * 1024);
      let pc = this.program.length ? this.program[0].addr : 0;
      const cur = this.current();
      const curStep = cur ? cur.step : -1;
      // 重放所有「已经写回」的指令（其 WB 微事件 step <= 当前游标）
      for (let i = 0; i < this.trace.length; i += 5) {
        const wb = this.trace[i + 4];
        if (!wb || wb.step > curStep) break;
        if (wb.writesReg) regs[wb.rd] = wb.writeVal | 0;
        if (wb.mn === 'sw' || wb.mn === 'sb') {
          const v = wb.memVal, m = wb.memAddr;
          mem[m] = v & 0xff;
          if (wb.mn === 'sw') {
            mem[m + 1] = (v >>> 8) & 0xff; mem[m + 2] = (v >>> 16) & 0xff; mem[m + 3] = (v >>> 24) & 0xff;
          }
        }
        pc = wb.nextPc >>> 0;
      }
      // 当前指令正在执行、尚未写回：PC 仍显示该指令地址
      if (cur && cur.stage !== 'WB') pc = cur.pc;
      const cycle = cur ? cur.step + 1 : 0;
      return { regs, pc, mem, cycle };
    }
  }

  /** 汇编一个程序（地址从 base 起，每条 +4），返回 program 数组 */
  function assembleProgram(lines, base = 0x00400000) {
    const out = [];
    let addr = base >>> 0;
    lines.forEach(line => {
      const enc = RV32.assemble(line);
      if (!enc) throw new Error('无法汇编：' + line);
      out.push({ addr, asm: enc.asm, enc });
      addr = (addr + 4) >>> 0;
    });
    return out;
  }

  /** 轨迹比对：返回首个偏离步与错因 */
  function diffTrace(got, expected) {
    const n = Math.min(got.length, expected.length);
    for (let i = 0; i < n; i++) {
      const g = got[i], e = expected[i];
      for (const key of ['stage', 'pc', 'alu', 'writeVal']) {
        if (g[key] !== e[key]) {
          const cause = key === 'alu' ? '取值错' : key === 'writeVal' ? '写回错' : key === 'pc' ? '时序错' : '阶段错';
          return { step: i, key, cause, got: g[key], expected: e[key] };
        }
      }
    }
    if (got.length !== expected.length) return { step: n, key: 'length', cause: '步数不符', got: got.length, expected: expected.length };
    return null; // 完全一致
  }

  const API = { Simulator, assembleProgram, fieldSlices, microEvents, diffTrace, hx, hxShort, S };
  root.SIM = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
