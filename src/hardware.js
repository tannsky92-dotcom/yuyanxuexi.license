/* =========================================================================
 * hardware.js —— 通俗硬件图解（本项目重点）
 * 三层下钻：① 整机/主板实物  ② CPU 数据通路  ③ 五级流水
 * 特点：生活化比喻 + 可点击部件 + 逐拍流动动画 + 大白话讲解
 * 范围：仅对应 RISC-V RV32I 指令集路线，不用于 STM32（ARM Cortex-M）或 51（8051）
 * 依赖：无（接收 SIM 的事件对象）
 * ========================================================================= */
(function (root) {
  'use strict';

  /* ---------- 生活化比喻词典：每个硬件部件对应一个日常事物 ---------- */
  const ANALOGY = {
    pc:       { icon: '🔖', title: 'PC · 程序计数器（RV32I）', like: '像书签', desc: '记住「下一次该做哪一步」。RV32I 指令固定 32 位，每取一条指令，书签就往后翻一格（+4 字节）。' },
    imem:     { icon: '📖', title: '指令存储器', like: '像菜谱/工单本', desc: '程序的所有指令按顺序写在这里。按 PC 这个书签，就能翻到对应那一行。' },
    decode:   { icon: '👷', title: '译码 + 控制', like: '像看懂工单的领班', desc: '把 32 位机器码翻译成「要做什么」，再发出一排开关信号，指挥别的部件干活。' },
    regfile:  { icon: '🗒️', title: '手边的便签（RV32I 寄存器堆）', like: '像便签纸', desc: 'RV32I 有 32 个通用寄存器，读写极快但容量小。t0、t1 就是其中的纸条编号。' },
    alu:      { icon: '🧮', title: '算数小盒子（ALU）', like: '像计算器', desc: '真正做加减与、比较的地方。领班告诉它按哪个键，它就按哪个键。' },
    dmem:     { icon: '🏬', title: '数据存储器（RV32I）', like: '像大仓库', desc: '容量大但取货慢。RV32I 是加载/存储架构，只有 lw / sw 这类指令才会来这里存东西、取东西。' },
    busAddr:  { icon: '🛤️', title: '地址总线', like: '像送货地址牌', desc: '告诉仓库「去哪个格子拿」。宽度决定能访问多大内存。' },
    busData:  { icon: '🚚', title: '数据总线', like: '像运货的卡车', desc: '真正搬运 0 和 1 的通道，来回双向。' },
    busCtrl:  { icon: '🚦', title: '控制总线', like: '像红绿灯', desc: '领班发出「读/写/开闸」的信号，协调谁在什么时候动。' },
    clock:    { icon: '⏰', title: '时钟', like: '像节拍器', desc: '每「滴」一下，所有部件同时前进一步。五级流水就是跟着这个节拍走的。' },
  };

  /* ---------- 第 1 层：整机 / 主板实物图解 ---------- */
  function boardView(state) {
    const cur = state.event;
    const active = cur ? cur.active : [];
    const hot = (k) => active.includes(k) ? ' on' : '';
    const parts = [
      { k: 'pc', x: 60, y: 70, w: 150, h: 70, label: 'PC 书签', sub: '下一步做哪条' },
      { k: 'imem', x: 60, y: 175, w: 150, h: 84, label: '指令仓库', sub: '程序/工单本' },
      { k: 'decode', x: 265, y: 118, w: 170, h: 92, label: 'CPU 芯片', sub: '领班 + 计算器' },
      { k: 'regfile', x: 265, y: 245, w: 170, h: 78, label: '便签夹(寄存器)', sub: 't0 t1 t2 …' },
      { k: 'dmem', x: 500, y: 175, w: 160, h: 92, label: '内存条', sub: '大仓库' },
      { k: 'clock', x: 500, y: 290, w: 160, h: 60, label: '节拍器(时钟)', sub: '滴、滴、滴' },
    ];
    const node = p => `
      <g class="node${hot(p.k)}" data-part="${p.k}" tabindex="0" role="button" aria-label="${p.label}">
        <rect x="${p.x}" y="${p.y}" width="${p.w}" height="${p.h}" rx="12"/>
        <text class="ico" x="${p.x + p.w/2}" y="${p.y + 30}" text-anchor="middle">${ANALOGY[p.k].icon}</text>
        <text class="ttl" x="${p.x + p.w/2}" y="${p.y + 50}" text-anchor="middle">${p.label}</text>
        <text class="sub" x="${p.x + p.w/2}" y="${p.y + 68}" text-anchor="middle">${p.sub}</text>
      </g>`;
    const lane = (y, name, color, k) => `
      <g class="lane${hot(k)}">
        <rect x="250" y="${y}" width="430" height="18" rx="9" fill="${color}" opacity=".18"/>
        <text x="258" y="${y+13}" class="lbl" style="fill:${color}">${name}</text>
      </g>`;

    return `
      <div class="hw-layer">
        <div class="hw-tip">🖱️ 点任意部件，看它「像什么、干什么」。绿色＝这一拍正在用。</div>
        <svg class="board-svg" viewBox="0 0 700 390" role="img" aria-label="整机主板图解">
          <defs>
            <linearGradient id="chip" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stop-color="#2c7a66"/><stop offset="1" stop-color="#155343"/>
            </linearGradient>
          </defs>
          <rect x="30" y="40" width="650" height="330" rx="18" fill="#eef4f0" stroke="#cddbd2" stroke-width="2"/>
          <text x="48" y="66" class="board-title">一块「电脑主板」上，程序是这样跑起来的</text>
          ${parts.map(node).join('')}
          ${lane(340, '🛤️ 地址总线(地址牌)', '#c9782e', 'busAddr')}
          <!-- 连接线 -->
          <path class="wire${hot('pc')}" d="M135 140 L135 175" />
          <path class="wire" d="M210 217 L265 165" />
          <path class="wire${hot('regfile')}" d="M350 210 L350 245" />
          <path class="wire${hot('dmem')}" d="M435 165 L500 215" />
          <path class="wire" d="M580 267 L580 290" />
        </svg>
        <div class="hw-legend">
          <span><i class="dot green"></i>本拍活跃</span>
          <span><i class="dot gray"></i>待命</span>
          <span class="muted">对应关系：程序→工单本　CPU→领班+计算器　寄存器→便签　内存→仓库</span>
        </div>
      </div>`;
  }

  /* ---------- 第 2 层：CPU 数据通路（逐拍流动） ---------- */
  function datapathView(state) {
    const cur = state.event;
    const stage = cur ? cur.phase : -1;    // 0-4
    const active = cur ? cur.active : [];
    const hot = (k) => active.includes(k) ? ' on' : '';
    if (!cur) {
      return `<div class="hw-layer"><div class="hw-tip">先点「单步执行」，这里会逐拍亮起数据的流动路径。</div>
        ${emptyDatapath()}</div>`;
    }
    const box = (x, y, w, h, key, icon, title, sub) => `
      <g class="dp-node${hot(key)}" data-part="${key}" tabindex="0" role="button">
        <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10"/>
        <text class="ico" x="${x+w/2}" y="${y+26}" text-anchor="middle">${icon}</text>
        <text class="ttl" x="${x+w/2}" y="${y+46}" text-anchor="middle">${title}</text>
        <text class="sub" x="${x+w/2}" y="${y+64}" text-anchor="middle">${sub}</text>
      </g>`;
    // 流动动画：按当前阶段点亮对应连线，并在上面标注数值
    const flow = (x1,y1,x2,y2,on,label) => `
      <g class="flow${on?' on':''}">
        <line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" marker-end="url(#arrowOn)"/>
        ${on ? `<circle class="spark" r="4"><animateMotion dur="1.1s" repeatCount="indefinite" path="M${x1},${y1} L${x2},${y2}"/></circle>` : ''}
        ${label ? `<text class="flowval" x="${(x1+x2)/2}" y="${(y1+y2)/2-8}" text-anchor="middle">${label}</text>` : ''}
      </g>`;
    const v = cur.values || {};
    return `
      <div class="hw-layer">
        <div class="hw-tip">🧮 跟着绿色箭头看：数据这一拍从哪走到哪。每拍只做一件事。</div>
        <svg class="dp-svg" viewBox="0 0 760 520" role="img" aria-label="数据通路逐拍图解">
          <defs>
            <marker id="arrowOn" markerWidth="10" markerHeight="10" refX="8" refY="3.2" orient="auto">
              <path d="M0,0 L8,3.2 L0,6.4 Z" fill="#1f6f5c"/></marker>
            <marker id="arrowOff" markerWidth="10" markerHeight="10" refX="8" refY="3.2" orient="auto">
              <path d="M0,0 L8,3.2 L0,6.4 Z" fill="#c9d2cb"/></marker>
          </defs>
          ${box(40,46,120,64,'pc','🔖','PC 书签', v.pc||'0x0040')}
          ${box(40,150,120,72,'imem','📖','指令仓库', '取一条指令')}
          ${box(215,150,150,72,'decode','👷','看懂指令的领班', cur.mn+' · '+cur.form+'型')}
          ${box(430,46,150,96,'regfile','🗒️','便签夹', (v.rs1||'')+' '+(v.rs2||''))}
          ${box(430,258,150,92,'alu','🧮','算数小盒子', v.Y!==undefined?('= '+v.Y):(v.aluOp||''))}
          ${box(630,258,110,92,'dmem','🏬','大仓库', v.addr||('内存'))}
          ${box(630,46,110,92,'wb','📝','写回', v.rd?(v.rd+' ← '+v.value):'—')}
          ${flow(100,110,100,150, stage===0, v.word||'')}
          ${flow(160,186,215,186, stage===0||stage===1, '')}
          ${flow(290,150,430,94, stage===1, (v.rs1||'')+' '+(v.rs2||''))}
          ${flow(505,142,505,258, stage===1||stage===2, (v.A!==undefined?('A='+v.A):''))}
          ${flow(580,304,630,304, stage===3, v.addr||'')}
          ${flow(685,258,685,138, stage===4, v.value!==undefined?(String(v.value)):'')}
          ${flow(555,94,650,94, stage===4, v.rd?(v.rd+' ← '+v.value):'')}
          <text x="30" y="400" class="stepnote">第 ${stage+1} / 5 拍 · <tspan class="mono">${cur.stage}</tspan> 阶段</text>
          <text x="30" y="428" class="plain">${escapeXml(cur.plain)}</text>
          <text x="30" y="470" class="detail">${escapeXml(cur.detail)}</text>
        </svg>
        <div class="stage-track">
          ${['IF 取指','ID 译码','EX 执行','MEM 访存','WB 写回'].map((s,i)=>
            `<div class="st ${i===stage?'on':''} ${i<stage?'done':''}"><b>${i+1}</b>${s}</div>`).join('')}
        </div>
      </div>`;
  }

  function emptyDatapath() {
    return `<svg class="dp-svg" viewBox="0 0 760 520">
      <rect x="30" y="30" width="700" height="460" rx="16" fill="#f7faf8" stroke="#e2e9e4"/>
      <text x="380" y="260" text-anchor="middle" class="plain">点击「单步执行」，绿色箭头会一格一格亮起来</text>
    </svg>`;
  }

  /* ---------- 第 3 层：五级流水（洗衣机比喻） ---------- */
  function pipelineView(state) {
    const cur = state.event;
    const prog = state.program || [];
    const curPhase = cur ? cur.phase : -1;
    // 每条指令相对当前执行进度的流水位置
    const count = Math.min(prog.length, 8);
    const rows = [];
    for (let i = 0; i < count; i++) {
      // 指令 i 的完成拍数 = i*? 用简化：当前指令在第 cur.execInstr 条
      const lead = (state.execInstrIndex || 0) - i;
      const cells = [0,1,2,3,4].map(k=>{
        const pos = k - lead; // >=0 且 <=4 表示该周期处于阶段 k
        if (pos < 0 || pos > 4) return '<td></td>';
        const isNow = (pos === curPhase) && (lead === 0);
        return `<td><div class="pc ${isNow?'now':''}">${['IF','ID','EX','MEM','WB'][k]}</div></td>`;
      }).join('');
      rows.push(`<tr><td class="ilbl">${escapeXml(prog[i].asm)}</td>${cells}</tr>`);
    }
    return `
      <div class="hw-layer">
        <div class="hw-tip">👕 想象成洗衣服：5 台机器串成流水线，衣服一件件往前传，不用等一件洗完再放下一件。</div>
        <div class="pipeline-legend">
          <div class="pl-step"><b>1 取指</b><span>📖 拿工单</span></div>
          <div class="pl-step"><b>2 译码</b><span>👷 看懂它</span></div>
          <div class="pl-step"><b>3 执行</b><span>🧮 算一算</span></div>
          <div class="pl-step"><b>4 访存</b><span>🏬 存取货</span></div>
          <div class="pl-step"><b>5 写回</b><span>📝 记结果</span></div>
        </div>
        <table class="pipe-table">
          <tr><th>指令 \\ 周期</th><th>1</th><th>2</th><th>3</th><th>4</th><th>5</th></tr>
          ${rows.join('')}
        </table>
        <div class="hw-legend">
          <span><i class="dot green"></i>当前拍</span>
          <span class="muted">同一时刻，不同指令在不同阶段——这就是「流水」。</span>
        </div>
      </div>`;
  }

  function escapeXml(s) {
    return String(s == null ? '' : s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }

  /* ---------- 部件解释卡（点击后弹出） ---------- */
  function partInfo(key) {
    const a = ANALOGY[key];
    if (!a) return '';
    return `<div class="part-card">
      <div class="pc-ico">${a.icon}</div>
      <div><h4>${a.title}</h4>
        <p class="like">${a.like}</p>
        <p>${a.desc}</p>
        <p style="margin-top:6px;font-size:11.5px;color:#c9782e">本图解属于 RISC-V RV32I 路线，不适用于 STM32 / 51 的寄存器与外设。</p>
      </div>
    </div>`;
  }

  const API = { ANALOGY, boardView, datapathView, pipelineView, partInfo };
  root.HW = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
