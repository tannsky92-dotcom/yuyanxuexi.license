/* =========================================================================
 * app.js —— 应用主逻辑：12 项导航、视图编排、持久化、统一实验框架与 RV32I 控制
 * ========================================================================= */
(function () {
  'use strict';
  const app = document.getElementById('app');
  const toastEl = document.getElementById('toast');
  const modalEl = document.getElementById('modal');
  const SEGCOLORS = ['#1d4ed8','#3b6fe0','#6090ec','#d97706','#b88a3a','#64748b'];

  /* ---------- 示例程序（RV32I 路线） ---------- */
  const PROGRAMS = {
    sum: {
      name: '求和循环 sum(n)',
      src: ['int sum(int n) {','  int total = 0;','  for (int i = 0; i < n; i++) {','    total += i;','  }','  return total;','}'],
      srcLine: 3,
      asm: ['addi t0, x0, 0','addi t1, x0, 3','add t0, t0, t1','add t0, t0, t1','addi t1, t1, 1','sw t0, 0(sp)'],
    },
    rtype: {
      name: 'R 型指令家族',
      src: ['int a = 3, b = 3;','int c = a + b;   // add','int d = a - b;   // sub','int e = a & b;   // and','return c;'],
      srcLine: 1,
      asm: ['addi t0, x0, 3','addi t1, x0, 3','add t2, t0, t1','sub t3, t0, t1','and t4, t0, t1','or t5, t0, t1'],
    },
    hazard: {
      name: 'load-use 冒险',
      src: ['int a = mem[0];','int b = a + 1;','return b;'],
      srcLine: 1,
      asm: ['addi sp, x0, 0','lw t0, 0(sp)','add t1, t0, t1','addi t1, t1, 1','sw t1, 4(sp)'],
    },
  };

  const store = MLP_STORE;
  const saved = store.load();

  function makeLabState() {
    const profileId = saved.settings && saved.settings.boardProfile || STM32_SIM.DEFAULT_PROFILE;
    const profile = STM32_SIM.BOARD_PROFILES[profileId] || STM32_SIM.BOARD_PROFILES[STM32_SIM.DEFAULT_PROFILE];
    // 仅当保存的代码明确属于当前板卡配置时才恢复，避免旧板代码误套到新板
    const ledCode = saved.settings && saved.settings.boardProfile === profile.id
      ? saved.codes['lab:stm32-led'] : profile.starterCode;
    if (!saved.settings || saved.settings.boardProfile !== profile.id) store.setSetting('boardProfile', profile.id);
    const labs = {};
    MLP_LAB.EXPERIMENTS.forEach(exp => {
      if (exp.sim === 'stm32') {
        const code = exp.id === 'stm32-led' ? ledCode : (saved.codes['lab:' + exp.id] || exp.starterCode);
        labs[exp.id] = { code, stm: new STM32_SIM.STM32Sim(code, profile.id), selectedPin: '' };
      } else {
        const ls = { code: saved.codes['lab:' + exp.id] || exp.starterCode || 'addi t0, x0, 3\naddi t1, x0, 4\nadd t2, t0, t1\nsw t2, 0(sp)' };
        rebuildRv32iLab(ls);
        labs[exp.id] = ls;
      }
    });
    return labs;
  }
  function rebuildRv32iLab(ls) {
    try {
      const lines = String(ls.code || '').split('\n').map(s => s.replace(/\/\/.*$/, '').trim()).filter(Boolean);
      ls.rvProgram = SIM.assembleProgram(lines);
      ls.rvSim = new SIM.Simulator(ls.rvProgram);
      let guard = 0;
      while (!ls.rvSim.halted && guard++ < 200) ls.rvSim.stepInstruction();
      ls.rvSim.cursor = 0;
      ls.rvError = null;
    } catch (e) { ls.rvError = e.message; }
  }

  let state = {
    view: 'home',
    // 兼容旧视图别名
    guideStep: 0,
    embedStep: 0,
    embedLab: EMBED_LAB.defaultState(),
    langMode: 'compare', langTask: 0, langKey: 'python', langStep: 0,
    code: {
      topic: 'all', level: 0, problemId: CODEBANK[0].id, lang: 'python',
      codes: Object.assign({}, saved.codes['codelab'] || {}),
      solved: {}, result: null,
    },
    book: { step: 0, chapter: 'all', code: saved.codes['book'] || null, result: null },
    autoBank: {
      mode: 'questions', chapter: 'all', shown: {},
      runId: AUTO_BANK_RUNNABLE.RUNNABLE[0].id,
      codes: Object.assign({}, saved.codes['autobank'] || {}),
      result: null,
    },
    // 零基础课程
    courseNav: 'basics', courseId: null, courseStage: 0,
    binaryBits: [0,1,0,1,1,0,1,0],
    courseResult: null,
    // 统一实验框架
    labExp: 'stm32-led', labs: makeLabState(), labResult: null, labTimer: null,
    // 分级题库
    bankCat: 'A', bankType: 'all', bankLevel: 0, bankWrongOnly: false, bankQid: null, bankResult: null,
    // 拓展学习
    extraTab: 'lang',
    // RV32I
    programKey: 'sum', program: null, sim: null,
    explainTab: '机制', hwLayer: 'board', execInstrIndex: 0, answer: null,
  };

  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastEl._t);
    toastEl._t = setTimeout(() => toastEl.classList.remove('show'), 2400);
  }
  function showModal(html) {
    modalEl.innerHTML = `<div class="inner">${html}<div style="margin-top:16px;text-align:right">
      <button class="btn p" id="modalClose">知道了</button></div></div>`;
    modalEl.hidden = false;
    document.getElementById('modalClose').onclick = () => modalEl.hidden = true;
    modalEl.onclick = (e) => { if (e.target === modalEl) modalEl.hidden = true; };
  }
  function esc(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}

  function stopLabTimer() {
    if (state.labTimer) { clearInterval(state.labTimer); state.labTimer = null; }
  }
  function navigate(view) {
    const alias = {
      routes: 'home', guide: 'asm', embedGuide: 'embed', hardware: 'cpu',
      lang: 'extra', book: 'extra', autoBank: 'extra', embedLab: 'extra',
    };
    const v = alias[view] || view;
    stopLabTimer();
    state.view = v;
    if (view === 'lang') state.extraTab = 'lang';
    if (view === 'book') state.extraTab = 'book';
    if (view === 'autoBank') state.extraTab = 'autoBank';
    if (view === 'embedLab') state.extraTab = 'embedLab';
    store.visit(v);
    render();
    window.scrollTo && window.scrollTo(0, 0);
  }

  /* ---------- RV32I 程序加载与逐拍控制 ---------- */
  function loadProgram(key) {
    state.programKey = key;
    const def = PROGRAMS[key];
    try {
      state.program = SIM.assembleProgram(def.asm);
      state.sim = new SIM.Simulator(state.program);
      let guard = 0;
      while (!state.sim.halted && guard++ < 100) state.sim.stepInstruction();
      state.sim.cursor = 0;
      state.execInstrIndex = 1;
      state.answer = null;
      render();
    } catch (e) { toast('汇编失败：' + e.message); }
  }
  function loadRv32iText(code) {
    const lines = String(code || '').split('\n').map(s => s.replace(/\/\/.*$/, '').trim()).filter(Boolean);
    if (!lines.length) { toast('请输入至少一条 RV32I 汇编指令'); return false; }
    try {
      const program = SIM.assembleProgram(lines);
      const sim = new SIM.Simulator(program);
      let guard = 0;
      while (!sim.halted && guard++ < 200) sim.stepInstruction();
      sim.cursor = 0;
      state.program = program;
      state.sim = sim;
      state.execInstrIndex = 1;
      state.answer = null;
      return true;
    } catch (e) {
      toast('汇编失败（未支持指令会明确提示）：' + e.message);
      return false;
    }
  }
  function step() {
    const sim = state.sim;
    if (sim.cursor >= sim.trace.length - 1) { toast('已到最后一步'); return; }
    sim.rewindTo(sim.cursor + 1);
    state.execInstrIndex = Math.floor(sim.cursor / 5) + 1;
    state.answer = null;
    store.recordActivity('steps', 1);
    render();
  }
  function stepBack() {
    const sim = state.sim;
    sim.rewindTo(Math.max(0, sim.cursor - 1));
    state.execInstrIndex = Math.floor(sim.cursor / 5) + 1;
    render();
  }
  function runToEnd() {
    state.sim.rewindTo(state.sim.trace.length - 1);
    state.execInstrIndex = state.program.length;
    store.recordActivity('steps', 5);
    render();
  }
  function onTimeline(v) {
    state.sim.rewindTo(Number(v));
    state.execInstrIndex = Math.floor(Number(v)/5) + 1;
    render();
  }

  /* ================= 12 项导航视图 ================= */
  function viewHome() { return APP_ROUTES.renderHome(window); }
  function viewCourse(nav) {
    const list = MLP_COURSES.byNav(nav);
    const active = list.some(c => c.id === state.courseId) ? state.courseId : (list[0] && list[0].id);
    const modeMap = { asm: 'asmMode', rv32i: 'rv32iMode', cpu: 'cpuMode', embed: 'embedMode' };
    const modeKey = modeMap[nav];
    const switcher = modeKey ? `<div class="toolbar"><b>本节两种方式</b>
        <button class="btn p" data-mode-switch="${nav}" data-mode="course">零基础课程</button>
        <button class="btn" data-mode-switch="${nav}" data-mode="${nav==='asm'?'guide':nav==='rv32i'?'lab':nav==='cpu'?'hardware':'guide'}">
          ${nav==='asm'?'看 8 页图解引导':nav==='rv32i'?'进入 RV32I 汇编工作台':nav==='cpu'?'看 CPU 硬件图解':'看嵌入式图解引导'}</button>
        <span class="tag">术语可点开双解释</span></div>` : '';
    return switcher + MLP_COURSES.render(nav, active, state.courseStage, store.load());
  }
  function viewAsmGuide() {
    const steps = GUIDE.steps;
    const i = Math.min(state.guideStep, steps.length - 1);
    const s = steps[i];
    return `<div class="toolbar"><b>汇编与机器语言</b><button class="btn" data-mode-switch="asm" data-mode="course">← 返回零基础课程</button><span class="tag">RV32I 路线</span></div>
    <div class="guide">
      <div class="guide-head"><span class="guide-kicker">${s.kicker}</span>
        <button class="guide-skip" id="gSkip">跳过引导，直接看 RV32I 实验室 →</button></div>
      <div class="guide-dots">${steps.map((_,j)=>`<i class="${j<=i?'on':''}"></i>`).join('')}</div>
      <div class="guide-card"><div class="visual">${s.visual}</div><div class="text">
        <h1>${s.title}</h1><div class="sub">${s.sub}</div><div class="body">${s.body}</div>
        <div class="guide-actions">
          ${i>0?'<button class="guide-prev" id="gPrev">← 上一步</button>':''}
          <button class="guide-next" id="gNext">${s.cta}</button>
          <span class="guide-hint">${i+1} / ${steps.length}</span>
        </div></div></div>
      <div class="guide-foot">RV32I 路线 · 每一页只讲一件事 · 先讲人话，再给专业名字 · 与 STM32/51 嵌入式路线独立</div>
    </div>`;
  }
  function viewEmbedGuide() {
    const steps = EMBED_GUIDE.steps;
    const i = Math.min(state.embedStep, steps.length - 1);
    const s = steps[i];
    return `<div class="guide">
      <div class="guide-head"><span class="guide-kicker">${s.kicker}</span>
        <button class="guide-skip" id="eSkip">跳过引导，直接做 STM32 实验 →</button></div>
      <div class="guide-dots">${steps.map((_,j)=>`<i class="${j<=i?'on':''}"></i>`).join('')}</div>
      <div class="guide-card"><div class="visual">${s.visual}</div><div class="text">
        <h1>${s.title}</h1><div class="sub">${s.sub}</div><div class="body">${s.body}</div>
        <div class="guide-actions">
          ${i>0?'<button class="guide-prev" id="ePrev">← 上一步</button>':''}
          <button class="guide-next" id="eNext">${s.cta}</button>
          <span class="guide-hint">${i+1} / ${steps.length}</span>
        </div></div></div>
      <div class="guide-foot">嵌入式 MCU 路线（51 / STM32 / ARM Cortex-M）· 从身边电器讲起 · 不涉及 RV32I 指令</div>
    </div>`;
  }
  function viewEmbedCourse() {
    return `<div class="wrap" style="padding-bottom:24px">
      <div class="toolbar"><b>嵌入式开发 · 零基础引导</b><span class="tag o">51 / STM32 / ARM Cortex-M</span>
        <button class="btn" data-mode-switch="embed" data-mode="course">零基础课程</button>
        <div class="spacer"></div><button class="btn p" data-view="lab">进入 STM32 交互实验 →</button></div>
      ${viewEmbedGuide()}
    </div>`;
  }
  function viewLang() { return state.langMode === 'solo' ? LANG.renderSolo(state) : LANG.renderCompare(state); }
  function viewCodeLab() { return CODELAB.renderCodeLab(state); }
  function viewBook() { return BOOK_EXAMPLES.render(state); }
  function viewAutoBank() { return AUTO_BANK_VIEW.render(state); }
  function viewExtra() { return MLP_EXTRA.render(state.extraTab, state); }
  function viewQuiz() { return MLP_BANK.render(state, store.load()); }
  function viewUnifiedLab() { return MLP_LAB.render(state, store.load()); }

  /* ================= 视图：RV32I 指令学习（保留原实验室） ================= */
  function viewRv32iLab() {
    const def = PROGRAMS[state.programKey];
    const cur = state.sim.current();
    const vs = state.sim.viewState();
    const sim = state.sim;
    const isFirst = sim.cursor <= 0;
    const maxStep = Math.max(1, sim.trace.length - 1);

    const srcRows = def.src.map((line, i) => {
      const hl = i === def.srcLine;
      const col = line.replace(/(\/\/.*)$/, '<span class="cm">$1</span>')
                      .replace(/\b(int|for|return|void)\b/g, '<span class="kw">$1</span>');
      return `<div class="row${hl?' hl':''}" data-line="${i}"><span class="ln">${i+1}</span>${col}</div>`;
    }).join('');

    const asmRows = state.program.map((it, i) => {
      const on = cur && cur.pc === it.addr;
      const mn = it.enc.mn;
      return `<tr class="${on?'on':''}" data-ins="${i}">
        <td class="addr">${SIM.hxShort(it.addr)}</td>
        <td><span style="color:var(--green);font-weight:700">${mn}</span>${it.asm.slice(mn.length)}</td>
        <td class="hexv">${it.enc.hex}</td></tr>`;
    }).join('');

    const curEnc = cur ? state.program.find(p => p.addr === cur.pc) : null;
    const slices = cur && cur.slices ? cur.slices : (curEnc ? SIM.fieldSlices(curEnc.enc.word, curEnc.enc.form) : []);
    const fieldBar = slices.map((s,i)=>`<div class="seg" style="flex:${s.bits};background:${SEGCOLORS[i%SEGCOLORS.length]}">${s.value}</div>`).join('');
    const scale = slices.map(s=>`<div style="flex:${s.bits}">${s.name}</div>`).join('');

    const regRows = ['t0','t1','t2','sp','ra'].map((name) => {
      const n = RV32.R[name];
      const v = vs.regs[n] | 0;
      const changing = cur && cur.writesReg && cur.rd === n;
      return `<tr class="${v===0?'zero':''}"><td>${name}</td><td>${v}</td>
        ${changing?`<td class="ch">→ ${cur.writeVal}</td>`:'<td></td>'}</tr>`;
    }).join('');

    const memRows = Object.keys(vs.mem).slice(0, 8).map(a =>
      `<tr><td>${SIM.hxShort(Number(a))}</td><td>${vs.mem[a]}</td></tr>`).join('')
      || '<tr><td colspan="2" style="color:var(--sub)">暂无写入（执行 sw 后显示）</td></tr>';

    return `
    <div class="wrap">
      <div class="toolbar">
        <button class="btn" data-mode-switch="rv32i" data-mode="course">← 返回零基础课程</button>
        <label>示例程序</label>
        <select id="progSel">${Object.keys(PROGRAMS).map(k=>`<option value="${k}" ${k===state.programKey?'selected':''}>${PROGRAMS[k].name}</option>`).join('')}</select>
        <span class="tag">RV32I · ${state.program.length} 条指令</span>
        <div class="spacer"></div>
        <button class="btn" id="btnReset">🔄 重置</button>
        <button class="btn" id="btnBack" ${isFirst?'disabled':''}>← 回退</button>
        <button class="btn p" id="btnStep">单步执行 →</button>
        <button class="btn warn" id="btnRun">运行到底</button>
      </div>

      <div class="grid lab" style="grid-template-columns:360px 1fr 380px">
        <div class="col">
          <div class="card"><h2>C 源码 <span class="tag">第 ${def.srcLine+1} 行 → 当前执行</span></h2>
            <div class="body editor">${srcRows}</div>
          </div>
          <div class="card"><h2>寄存器 / 变量 <span class="tag o">实时</span></h2>
            <div class="body"><table class="regs">
              <tr><td style="color:var(--sub)">寄存器</td><td style="color:var(--sub)">当前值</td><td></td></tr>
              ${regRows}
              <tr><td>pc</td><td>${SIM.hxShort(vs.pc)}</td><td></td></tr>
            </table></div>
          </div>
          <div class="card"><h2>内存（sw 写入）</h2><div class="body"><table class="regs">
            <tr><td style="color:var(--sub)">地址</td><td style="color:var(--sub)">值</td></tr>${memRows}</table></div></div>
        </div>

        <div class="card"><h2>汇编 ↔ 机器码 对照 <span class="tag o">${cur?esc(cur.ins):'等待开始'}</span></h2>
          <div class="body">
            <table class="align">
              <tr><th style="width:74px">地址</th><th>汇编指令</th><th style="width:110px">机器码(十六进制)</th></tr>
              ${asmRows}
            </table>
            <div class="fields">
              <div class="cap"><span>32 位机器码 · 按字段切片</span><code>${cur?cur.hex:'—'}</code></div>
              <div class="segrow">${fieldBar||'<div style="margin:auto;color:#9aa59e;font-size:12px">开始单步后显示</div>'}</div>
              <div class="scale">${scale}</div>
              <div style="font-size:12px;color:var(--sub);line-height:1.8;margin-top:10px">
                ${cur ? `${cur.plain}<br><span style="color:var(--orange)">字段 → 硬件：${fieldHint(cur)}</span>` : '字段位置由指令格式决定，与数值大小无关。'}
              </div>
            </div>
            <div style="margin-top:14px;padding-top:12px;border-top:1px solid var(--line)">
              <h3 style="font-size:13px;margin-bottom:8px">🔁 机器码反向解码（输入 8 位十六进制）</h3>
              <div style="display:flex;gap:8px">
                <input type="text" id="decHex" placeholder="如 007332B3" style="font-family:var(--mono);flex:1">
                <button class="btn p" id="decBtn">解码</button>
              </div>
              <div id="decOut" style="font-size:12.5px;margin-top:8px;line-height:1.8;color:var(--sub)"></div>
            </div>
          </div>
        </div>

        <div class="col">
          <div class="card"><h2>讲解卡 <span class="tag">逐拍解释</span></h2>
            <div class="body explain">${renderExplain(cur)}</div>
          </div>
          <div class="card" style="flex:1"><h2>继续追问</h2>
            <div class="body">
              ${['这条指令为什么这样编码？','换成 sub 机器码差在哪？','它在五级流水里停了没？'].map((q,i)=>
                `<div class="qitem"><div class="ico">?</div><div data-ask="${i}" style="cursor:pointer">${q}</div></div>`).join('')}
              ${state.answer!==null?`<div class="ansbox"><b>答：</b>${esc(state.answer)}</div>`:''}
            </div>
          </div>
        </div>
      </div>
    </div>
    ${controlsHtml(sim, maxStep)}`;
  }

  function fieldHint(cur) {
    const map = {rs1:'读口 A', rs2:'读口 B', rd:'写回口', funct3:'选运算类型', funct7:'区分 add/sub', opcode:'指令大类', 'imm[11:0]':'立即数'};
    return cur.slices.map(s=>`${s.name}→${map[s.name]||'参与译码'}`).join('、');
  }

  function renderExplain(cur) {
    if (!cur) return `<div class="plainline">点「单步执行」，这里会按「事实 → 机制 → 迁移」三层讲解当前指令。</div>`;
    const tabs = ['事实','机制','迁移'].map(t=>`<button data-tab="${t}" class="${state.explainTab===t?'on':''}">${t}</button>`).join('');
    let body = '';
    if (state.explainTab === '事实') {
      body = `<p><span class="k">事实</span>　${esc(cur.plain)}</p>
        <div class="kv"><span>指令</span><b>${esc(cur.ins)}</b></div>
        <div class="kv"><span>机器码</span><b>${cur.hex}</b></div>
        <div class="kv"><span>当前阶段</span><b>${cur.stage}（第 ${cur.phase+1}/5 拍）</b></div>`;
    } else if (state.explainTab === '机制') {
      body = `<p><span class="k">机制</span>　${esc(cur.detail)}</p>
        <p><span class="o">大白话</span>　${esc(cur.plain)}</p>
        <div class="kv"><span>本步变化</span><b>${cur.writesReg?(cur.fields.rd+' ← '+cur.writeVal):(cur.accessesMem?'读写内存':'无写回')}</b></div>`;
    } else {
      const tips = {
        add:'把 add 换成 sub，只改 funct7（0000000→0100000），opcode 不变 —— 同族指令只差几格。',
        addi:'addi 的立即数放在高 12 位，因为低 12 位要留给 rd、funct3、opcode。',
        sw:'sw 采用 S 型格式，立即数被拆成两段塞进机器码，这是为了让 rs1/rs2 位置统一。',
      };
      body = `<p><span class="o">迁移</span>　${tips[cur.mn]||'把这条指令的操作数换一换，看机器码字段怎么跟着变；这正是理解指令格式的关键。'}</p>
        <div class="kv"><span>易错点</span><b>rd 与 rs1 同号时先读后写，读到的仍是旧值</b></div>`;
    }
    return `<div class="seg-tabs">${tabs}</div>${body}`;
  }

  /* ================= 视图：CPU 工作原理（保留原硬件三层图解） ================= */
  function viewHardware() {
    const cur = state.sim.current();
    const s = { event: cur, program: state.program, execInstrIndex: state.execInstrIndex - 1 };
    let panel = '';
    if (state.hwLayer === 'board') panel = HW.boardView(s);
    else if (state.hwLayer === 'datapath') panel = HW.datapathView(s);
    else panel = HW.pipelineView(s);

    return `
    <div class="wrap">
      <div class="toolbar">
        <button class="btn" data-mode-switch="cpu" data-mode="course">← 返回零基础课程</button>
        <div class="layer-nav" style="flex:1">
          <button data-layer="board" class="${state.hwLayer==='board'?'on':''}"><b>① 整机实物</b>程序在哪、CPU 在哪、总线像什么</button>
          <button data-layer="datapath" class="${state.hwLayer==='datapath'?'on':''}"><b>② 数据通路</b>逐拍看 0 和 1 怎么流动</button>
          <button data-layer="pipeline" class="${state.hwLayer==='pipeline'?'on':''}"><b>③ 五级流水</b>为什么指令不是瞬间完成</button>
        </div>
        <div class="spacer"></div>
        <button class="btn" id="hwBack">← 回退</button>
        <button class="btn p" id="hwStep">单步执行 →</button>
      </div>
      <div class="card"><h2>${state.hwLayer==='board'?'① 整机图解 · RV32I 从你熟悉的东西讲起':state.hwLayer==='datapath'?'② 数据通路 · RV32I 跟着绿色箭头走':'③ 五级流水 · RV32I 像洗衣服一样流水线'}
        <span class="tag">${cur?cur.stage+' 阶段 · '+esc(cur.mn):'等待开始'}</span></h2>
        <div class="body">${panel}</div>
      </div>
      <div class="card" style="margin-top:14px"><h2>💡 一句话记住</h2>
        <div class="body" style="font-size:13.5px;line-height:1.9">
          ${state.hwLayer==='board'
            ? '程序像<b>工单本</b>放在指令仓库，CPU 里的<b>领班</b>看懂工单、<b>计算器</b>做运算，<b>便签</b>暂存数据，<b>大仓库</b>放大量数据，三种<b>总线</b>像公路把大家连起来。'
            : state.hwLayer==='datapath'
            ? '一条指令分 5 拍走完：取工单(IF) → 看懂它(ID) → 算一算(EX) → 存取货(MEM) → 记结果(WB)。绿色路径就是这一拍真实走过的路。'
            : '五级流水像洗衣服的流水线：同一时刻，第 1 件在取指、第 2 件在译码、第 3 件在执行……不用等一件洗完才放下一件，所以快。'}
          <br><span style="color:var(--orange);font-size:12px">适用范围：RISC-V RV32I 指令集与通用 CPU 组成原理；STM32 / 51 的外设与寄存器请切到「嵌入式开发」或「交互式硬件实验室」。</span>
        </div>
      </div>
    </div>
    <div class="controls"><div class="pulse"></div><div class="mini">硬件图解 · <b>${cur?esc(cur.ins):'—'}</b></div>
      <div class="spacer"></div>
      <button class="btn" id="cBack">← 上一步</button>
      <button class="btn p" id="cStep">单步执行 →</button></div>`;
  }

  /* ================= 视图：学习报告（完全由真实记录计算） ================= */
  function viewReport() {
    const data = store.load();
    const m = store.masteryDetail(MLP_COURSES.COURSES.length, MLP_LAB.EXPERIMENTS.length);
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(); d.setDate(d.getDate() - i);
      const p = n => String(n).padStart(2, '0');
      const key = `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}`;
      const a = data.activity[key] || { steps: 0, answers: 0, runs: 0 };
      days.push({ key: key.slice(5), total: a.steps + a.answers + a.runs });
    }
    const maxV = Math.max(1, ...days.map(d => d.total));
    const wrongItems = data.wrong.map(id => MLP_BANK.byId(id)).filter(Boolean).slice(0, 12);
    const courses = MLP_COURSES.COURSES;
    const catStats = MLP_BANK.CATS.map(c => {
      const arr = data.answers.filter(a => a.category === c.id);
      return { name: c.id + ' ' + c.name, total: arr.length, right: arr.filter(a => a.correct).length };
    }).filter(x => x.total > 0);
    const next = [];
    if (m.doneCourses < m.totalCourses) {
      const c = courses.find(x => !(data.courses[x.id] && data.courses[x.id].completed));
      if (c) next.push(`继续学习未完成课程：${c.title}`);
    }
    if (data.wrong.length) next.push(`复习错题本中的 ${data.wrong.length} 道错题`);
    if (m.doneExp < m.totalExperiments) {
      const e = MLP_LAB.EXPERIMENTS.find(x => !(data.experiments[x.id] && data.experiments[x.id].completed));
      if (e) next.push(`完成实验：${e.title}`);
    }
    if (!next.length) next.push('所有当前课程与实验均已完成，可在分级题库挑战进阶难度');
    const trend = days.map(d => `<div class="${d.total===maxV&&d.total>0?'cur':''}">
      <i style="height:${Math.max(4, Math.round(d.total / maxV * 86))}px"></i>${d.total}<br>${d.key}</div>`).join('');

    return `<div class="wrap">
      <div class="toolbar"><b>学习报告 · 真实学习记录</b><span class="tag">无记录时掌握度为 0%</span>
        <div class="spacer"></div><button class="btn warn" id="reportReset">清空学习档案</button></div>
      <div class="grid" style="grid-template-columns:1fr 1fr">
        <div class="col">
          <div class="card"><h2>总览 <span class="tag">${data.visited.length} 个模块已访问</span></h2><div class="body">
            <div class="stats">
              <div class="stat"><span>综合掌握度</span><b>${m.overall}<em>%</em></b></div>
              <div class="stat"><span>课程完成</span><b>${m.doneCourses}<em>/${m.totalCourses}</em></b></div>
              <div class="stat"><span>答题正确率</span><b>${m.totalAns?m.answerScore:0}<em>%</em></b></div>
              <div class="stat"><span>实验完成</span><b>${m.doneExp}<em>/${m.totalExperiments}</em></b></div>
            </div>
            <div style="margin-top:12px;font-size:12.5px;color:var(--sub);line-height:2">
              课程分 ${m.courseScore}（40%）· 答题分 ${m.answerScore}（35%）· 实验分 ${m.expScore}（25%）<br>
              累计答题 ${m.totalAns} 次（正确 ${m.rightAns} 次）· 当前错题 ${m.wrongCount} 道 · 连续学习 ${store.streak()} 天
            </div>
          </div></div>
          <div class="card"><h2>近 7 天真实活动量（步数 + 答题 + 运行）</h2><div class="body"><div class="trend">${trend}</div></div></div>
          <div class="card" style="flex:1"><h2>各知识点答题分布</h2><div class="body">
            ${catStats.length ? catStats.map(c => `<div class="rowbar"><span>${c.name}</span>
              <div class="track"><i style="width:${Math.round(c.right/c.total*100)}%"></i></div>
              <span style="text-align:right">${c.right}/${c.total}</span></div>`).join('')
              : '<div style="color:var(--sub);font-size:12.5px">尚无答题记录，去「分级题库」作答后这里会显示真实分布。</div>'}
          </div></div>
        </div>
        <div class="col">
          <div class="card"><h2>错题本 <span class="tag o">${data.wrong.length} 道</span></h2><div class="body">
            ${wrongItems.length ? wrongItems.map(x => `<div class="qitem"><div class="ico">${x.cat}</div><div>${esc(x.stem.slice(0, 60))}${x.stem.length>60?'…':''}</div></div>`).join('')
              : '<div style="color:var(--sub);font-size:12.5px">暂无错题。</div>'}
          </div></div>
          <div class="card" style="flex:1"><h2>下一步建议（依据真实记录生成）</h2><div class="body">
            ${next.map((t,i)=>`<div class="qitem"><div class="ico">${i+1}</div><div>${esc(t)}</div></div>`).join('')}
          </div></div>
        </div>
      </div>
    </div>`;
  }

  function controlsHtml(sim, maxStep) {
    const cur = sim.current();
    return `<div class="controls">
      <div class="pulse"></div>
      <div class="mini">正在执行 <b>${cur?esc(cur.ins):'—'}</b>　·　第 <b>${cur?cur.step+1:0}</b> 微步</div>
      <div class="timeline">
        <input type="range" id="timeline" min="0" max="${maxStep}" value="${Math.max(0,sim.cursor)}">
        <span class="cnt">${Math.max(0,sim.cursor)+1} / ${sim.trace.length||1}</span>
      </div>
      <button class="btn" id="cBack">←</button>
      <button class="btn p" id="cStep">执行一条 →</button>
    </div>`;
  }

  /* ---------- 渲染 ---------- */
  function render() {
    const data = store.load();
    const v = state.view;
    app.innerHTML =
      v === 'home' ? viewHome()
      : v === 'basics' || v === 'cbase' ? viewCourse(v)
      : v === 'asm' ? (state.asmMode === 'course' ? viewCourse('asm') : viewAsmGuide())
      : v === 'rv32i' ? (state.rv32iMode === 'course' ? viewCourse('rv32i') : viewRv32iLab())
      : v === 'cpu' ? (state.cpuMode === 'course' ? viewCourse('cpu') : viewHardware())
      : v === 'embed' ? (state.embedMode === 'guide' ? viewEmbedCourse() : viewCourse('embed'))
      : v === 'lab' ? viewUnifiedLab()
      : v === 'quiz' ? viewQuiz()
      : v === 'codelab' ? viewCodeLab()
      : v === 'report' ? viewReport()
      : v === 'extra' ? viewExtra() : viewHome();
    bind();
    const el = document.getElementById('masteryVal');
    if (el) el.textContent = store.mastery(MLP_COURSES.COURSES.length, MLP_LAB.EXPERIMENTS.length) + '%';
    document.querySelectorAll('#topTabs .tab').forEach(b=>b.classList.toggle('on', b.dataset.view===state.view));
    if (state.view === 'basics' && state.courseStage === 3) initBinaryWidget();
  }

  /* ---------- 代码运行（编程题库 / 教材 / 自动化题库） ---------- */
  function runCode() {
    const cl = state.code;
    const p = CODELAB.byId(cl.problemId);
    const key = cl.problemId + '_' + cl.lang;
    const editor = document.getElementById('clEditor');
    if (editor) cl.codes[key] = editor.value;
    store.recordCode('codelab', cl.codes);
    const code = cl.codes[key] !== undefined ? cl.codes[key] : p.starter[cl.lang];
    const log = [];
    const compiled = CODELAB_ENGINE.compile(code, cl.lang, p.fn);
    if (!compiled.ok) {
      log.push({ k: 'lg-err', t: '✕ 编译失败：' + compiled.errors.join('；') });
      log.push({ k: 'lg-dim', t: '提示：检查函数定义、括号配对与语句结尾。' });
      cl.result = { compiled: false, log, rows: [], passAll: false };
      render(); return;
    }
    log.push({ k: 'lg-ok', t: '✓ 编译成功：语法检查通过，已生成可执行函数。' });
    log.push({ k: 'lg-dim', t: '转译片段（前几行）：' + compiled.js.split('\n').slice(0, 2).join(' / ') });
    const rows = CODELAB_ENGINE.run(compiled.artifact, p.cases);
    const passAll = rows.every(r => r.pass);
    if (passAll) { cl.solved[p.id] = true; log.push({ k: 'lg-ok', t: '✓ 全部测试用例通过，本题完成！' }); }
    else log.push({ k: 'lg-err', t: '✕ 有 ' + rows.filter(r => !r.pass).length + ' 个用例未通过，请对照期望输出修改。' });
    cl.result = { compiled: true, log, rows, passAll };
    render();
  }
  function runBookCode() {
    const bk = state.book;
    const ex = BOOK_EXAMPLES.byIndex(bk.step);
    const editor = document.getElementById('bkEditor');
    if (editor) bk.code = editor.value;
    if (bk.code !== null) store.recordCode('book', bk.code);
    const code = bk.code !== null ? bk.code : ex.code;
    const wrapped = 'def __bookmain__():\n' + code.split('\n').map(l => '    ' + l).join('\n');
    const compiled = CODELAB_ENGINE.compile(wrapped, 'python', '__bookmain__');
    if (!compiled.ok) {
      bk.result = { ok: false, err: compiled.errors.join('；') };
      render(); return;
    }
    const rows = CODELAB_ENGINE.run(compiled.artifact, [{ in: [], expectPrint: ex.output }]);
    const r = rows[0];
    bk.result = { ok: !r.err, passed: !r.err && r.pass, printed: r.printed, err: r.err };
    render();
  }
  function runAutoBank() {
    const ab = state.autoBank;
    const p = AUTO_BANK_VIEW.runById(ab.runId);
    const editor = document.getElementById('abEditor');
    if (editor) ab.codes[p.id] = editor.value;
    store.recordCode('autobank', ab.codes);
    const code = ab.codes[p.id] !== undefined ? ab.codes[p.id] : p.starter;
    const compiled = CODELAB_ENGINE.compile(code, 'python', p.fn);
    if (!compiled.ok) {
      ab.result = { compiled: false, errors: compiled.errors };
      render(); return;
    }
    const rows = CODELAB_ENGINE.run(compiled.artifact, p.cases);
    ab.result = { compiled: true, rows, passAll: rows.every(r => r.pass) };
    render();
  }

  /* ---------- 统一实验框架控制 ---------- */
  function currentLab() { return state.labs[state.labExp]; }
  function saveLabEditor() {
    const ed = document.getElementById('labEditor');
    if (!ed) return;
    const ls = currentLab();
    ls.code = ed.value;
    store.recordCode('lab:' + state.labExp, ls.code);
  }
  function labRun() {
    saveLabEditor();
    const exp = MLP_LAB.EXPERIMENTS.find(e => e.id === state.labExp);
    if (exp.sim === 'stm32') {
      const ls = currentLab();
      ls.stm.load(ls.code);
      ls.stm.status = 'running';
      stopLabTimer();
      state.labTimer = setInterval(() => {
        const r = ls.stm.step();
        if (!r.ok || r.done || ls.stm.status === 'done' || ls.stm.steps >= (exp.runSteps || 40)) {
          stopLabTimer();
          if (!r.ok) toast('执行错误：' + r.error);
          else if (exp.controls && exp.controls.length) toast('初始化完成，可点击下方硬件交互控件');
          render();
        } else render();
      }, 180);
      store.recordExperiment(exp.id, { runs: 1, steps: ls.stm.steps, lastCode: ls.code });
      render();
      toast('正在按代码执行，观察引脚与寄存器变化');
    } else {
      const ls = currentLab();
      rebuildRv32iLab(ls);
      if (ls.rvError) { toast('汇编失败：' + ls.rvError); return; }
      ls.rvSim.rewindTo(ls.rvSim.trace.length - 1);
      store.recordExperiment(exp.id, { runs: 1, steps: ls.rvSim.trace.length, lastCode: ls.code });
      render();
      toast('RV32I 汇编执行完成，可单步回看');
    }
  }
  function labStep() {
    saveLabEditor();
    const exp = MLP_LAB.EXPERIMENTS.find(e => e.id === state.labExp);
    if (exp.sim === 'stm32') {
      const ls = currentLab();
      if (ls.stm.code !== ls.code) ls.stm.load(ls.code);
      stopLabTimer();
      const r = ls.stm.step();
      store.recordExperiment(exp.id, { steps: 1, lastCode: ls.code });
      render();
      if (!r.ok) toast(r.error);
    } else {
      const ls = currentLab();
      if (!ls.rvSim || !ls.rvProgram) rebuildRv32iLab(ls);
      if (ls.rvError) { toast('汇编失败：' + ls.rvError); return; }
      if (ls.rvSim.cursor >= ls.rvSim.trace.length - 1) ls.rvSim.rewindTo(0);
      else ls.rvSim.rewindTo(ls.rvSim.cursor + 1);
      store.recordExperiment(exp.id, { steps: 1, lastCode: ls.code });
      render();
    }
  }
  function labReset() {
    stopLabTimer();
    const exp = MLP_LAB.EXPERIMENTS.find(e => e.id === state.labExp);
    if (exp.sim === 'stm32') {
      const ls = currentLab();
      ls.stm.load(ls.code);
      ls.stm.reset();
    } else rebuildRv32iLab(currentLab());
    render();
    toast('已复位：硬件状态回到初始值');
  }
  function labComplete() {
    const exp = MLP_LAB.EXPERIMENTS.find(e => e.id === state.labExp);
    store.recordExperiment(exp.id, { completed: true, lastCode: currentLab().code });
    toast('已记录实验完成');
    render();
  }

  /* ---------- 课程练习与代码运行 ---------- */
  function activeCourse() {
    const list = MLP_COURSES.byNav(state.courseNav);
    return MLP_COURSES.byId(state.courseId) && MLP_COURSES.byId(state.courseId).nav === state.courseNav
      ? MLP_COURSES.byId(state.courseId) : list[0];
  }
  function courseRunExample() {
    const c = activeCourse();
    const st = c.stages[state.courseStage];
    if (!st || !st.code) return;
    const out = document.getElementById('courseOut');
    const code = document.getElementById('courseCode').value;
    const wrapped = st.lang === 'python' && st.fn === '__course_main__'
      ? 'def __course_main__():\n' + code.split('\n').map(l => '    ' + l).join('\n') : code;
    const compiled = CODELAB_ENGINE.compile(wrapped, st.lang, st.fn);
    if (!compiled.ok) { out.textContent = '✕ 运行失败：' + compiled.errors.join('；'); return; }
    const rows = CODELAB_ENGINE.run(compiled.artifact, [{ in: [], expectPrint: st.expectPrint }]);
    const r = rows[0];
    out.textContent = r.err ? '✕ 运行异常：' + r.err : '输出：\n' + r.printed;
    store.recordCode('course:' + c.id, code);
  }
  function initBinaryWidget() {
    const el = document.getElementById('binWidget');
    if (!el) return;
    const draw = () => {
      const v = state.binaryBits.reduce((a, b) => a * 2 + b, 0);
      el.innerHTML = `<div style="display:flex;gap:6px">${state.binaryBits.map((b,i)=>
        `<button class="bin-bit ${b?'on':''}" data-bit="${i}">${b}</button>`).join('')}</div>
        <div>十进制 = <span class="bin-val" id="binVal">${v}</span>　（点上方位切换 0 / 1）</div>`;
      el.querySelectorAll('[data-bit]').forEach(btn => btn.onclick = () => {
        const i = Number(btn.dataset.bit);
        state.binaryBits[i] = state.binaryBits[i] ? 0 : 1;
        draw();
        store.recordActivity('steps', 1);
      });
    };
    draw();
  }

  /* ---------- 分级题库提交 ---------- */
  function submitBankAnswer() {
    const cur = MLP_BANK.byId(state.bankQid) || MLP_BANK.QUESTIONS[0];
    let ans;
    if (cur.type === '多选') {
      ans = Array.from(document.querySelectorAll('input[name="bankAns"]:checked')).map(x => Number(x.value));
      if (!ans.length) { toast('请至少选择一个选项'); return; }
    } else if (cur.options) {
      const sel = document.querySelector('input[name="bankAns"]:checked');
      if (!sel) { toast('请先选择一个答案'); return; }
      ans = Number(sel.value);
    } else {
      const inp = document.getElementById('bankTextAns');
      ans = inp ? inp.value : '';
      if (!String(ans).trim()) { toast('请填写答案'); return; }
    }
    const g = MLP_BANK.grade(cur, ans);
    store.recordAnswer(cur.id, cur.cat, g.correct, Array.isArray(ans) ? ans.join(',') : ans);
    state.bankResult = { qid: cur.id, correct: g.correct, expect: g.expect };
    render();
    toast(g.correct ? '回答正确，已记录' : '回答错误，已加入错题本');
  }

  function bind() {
    // 所有 data-view 跳转（顶部导航 + 页面内入口）
    app.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>navigate(b.dataset.view));
    document.getElementById('topTabs').onclick = e => {
      const b = e.target.closest('.tab'); if (!b) return;
      navigate(b.dataset.view);
    };
    // 术语双解释组件
    app.querySelectorAll('[data-term]').forEach(b=>b.onclick=(e)=>{
      e.stopPropagation(); showModal(MLP_COURSES.termCard(b.dataset.term));
    });
    const on = (id, fn) => { const el=document.getElementById(id); if(el) el.onclick=fn; };

    /* --- 零基础课程 --- */
    app.querySelectorAll('[data-course-id]').forEach(b=>b.onclick=()=>{
      state.courseId = b.dataset.courseId; state.courseStage = 0; state.courseResult = null; render();
    });
    app.querySelectorAll('[data-course-stage]').forEach(b=>b.onclick=()=>{
      state.courseStage = Number(b.dataset.courseStage); store.completeStage(activeCourse().id, state.courseStage); render();
    });
    on('crsPrev', () => { state.courseStage = Math.max(0, state.courseStage - 1); render(); });
    on('crsNext', () => {
      store.completeStage(activeCourse().id, state.courseStage);
      state.courseStage = Math.min(5, state.courseStage + 1); render();
    });
    on('crsDone', () => { store.completeCourse(activeCourse().id); toast('课程已完成并记录到学习档案'); render(); });
    on('courseRun', courseRunExample);
    app.querySelectorAll('[data-course-opt]').forEach(b=>b.onclick=()=>{
      const c = activeCourse();
      const q = c.stages[state.courseStage].question;
      if (!q) return;
      const idx = Number(b.dataset.courseOpt);
      const ok = idx === q.answer;
      store.recordAnswer(q.qid, c.category, ok, idx);
      store.completeStage(c.id, state.courseStage);
      state.courseResult = { ok, idx };
      render();
      const box = document.getElementById('courseQResult');
      if (box) box.innerHTML = `<div style="color:${ok?'var(--success)':'#be123c'}"><b>${ok?'✓ 正确':'✕ 再想想'}</b>　${esc(q.explain)}</div>`;
      app.querySelectorAll('[data-course-opt]').forEach((x,i)=>{
        if (i===q.answer) x.classList.add('ok');
        else if (i===idx) x.classList.add('bad');
      });
    });

    /* --- 课程与实验室之间的入口切换 --- */
    app.querySelectorAll('[data-mode-switch]').forEach(b=>b.onclick=()=>{
      const k = b.dataset.modeSwitch;
      if (k==='asm') state.asmMode = b.dataset.mode;
      if (k==='rv32i') state.rv32iMode = b.dataset.mode;
      if (k==='cpu') state.cpuMode = b.dataset.mode;
      if (k==='embed') state.embedMode = b.dataset.mode;
      render();
    });

    /* --- 统一实验框架 --- */
    const selLab = document.getElementById('labExpSel');
    if (selLab) selLab.onchange = e => { stopLabTimer(); state.labExp = e.target.value; state.labResult = null; render(); };
    const selBoard = document.getElementById('boardProfileSel');
    if (selBoard) selBoard.onchange = e => {
      stopLabTimer();
      let profile = null;
      Object.keys(state.labs).forEach(id => {
        const ls = state.labs[id];
        if (!ls.stm) return;
        profile = ls.stm.loadProfile(e.target.value);
        if (id === 'stm32-led') { ls.code = ls.stm.code; store.recordCode('lab:' + id, ls.code); }
      });
      store.setSetting('boardProfile', profile.id);
      render();
      toast(`已切换板卡：${profile.boardName}；板载 LED=${profile.onboardLed.pin}`);
    };
    on('labRun', labRun); on('labStep', labStep); on('labReset', labReset);
    const pa0Btn = document.getElementById('labPa0Toggle');
    if (pa0Btn) pa0Btn.onclick = () => {
      const stm = currentLab().stm;
      const next = stm.hardware().pins.PA0.level ? 0 : 1;
      stm.setInput('PA0', next);
      stm.pollLoop(60);
      render();
      toast(`PA0 输入 ${next}（GPIOA_IDR bit0），主循环重新执行代码`);
    };
    const extiBtn = document.getElementById('labExtiEdge');
    if (extiBtn) extiBtn.onclick = () => {
      const stm = currentLab().stm;
      stm.setInput('PA0', 0);
      stm.setInput('PA0', 1);
      stm.runIsr();
      render();
      toast('PA0 上升沿已触发 EXTI0 中断，ISR 已执行');
    };
    app.querySelectorAll('[data-stm-duty]').forEach(b => b.onclick = () => {
      try { currentLab().stm.setPwmDuty(Number(b.dataset.stmDuty)); render(); toast(`已写 TIM2_CCR1，占空比 ${currentLab().stm.hardware().pwmDuty}%`); }
      catch (e) { toast(e.message); }
    });
    const uartBtn = document.getElementById('labUartSend');
    if (uartBtn) uartBtn.onclick = () => {
      const inp = document.getElementById('labUartInput');
      const ls = currentLab();
      const ch = (inp && inp.value ? inp.value : 'A')[0];
      ls.stm.load(ls.code);
      ls.stm.setRx(ch);
      ls.stm.runTo(30);
      render();
      toast(`USART1 收到「${ch}」，程序重新执行并按 rxBuf 回复`);
    };
    on('labPause', () => { stopLabTimer(); const ls = currentLab(); if (ls.stm) ls.stm.pause(); render(); toast('已暂停'); });
    on('labCheckWire', () => {
      const w = currentLab().stm.checkExperiment(state.labExp);
      const box = document.getElementById('labWireResult');
      if (box) box.innerHTML = w.ok
        ? '<span class="ok">✓ ' + w.checks.map(esc).join('；') + '</span>'
        : w.errors.map(x => '<div class="err">✕ ' + esc(x) + '</div>').join('');
      toast(w.ok ? '接线与配置检查通过' : '发现 ' + w.errors.length + ' 处问题');
    });
    const labEd = document.getElementById('labEditor');
    if (labEd) labEd.oninput = () => saveLabEditor();
    app.querySelectorAll('[data-stm-pin]').forEach(g=>g.onclick=()=>{
      const id = g.dataset.stmPin;
      const info = currentLab().stm.pinInfo(id);
      const ls = currentLab();
      ls.selectedPin = id;
      const box = document.getElementById('labPinInfo');
      const prof = currentLab().stm.profile;
      const isLedPin = id === prof.onboardLed.pin;
      if (box && info) box.innerHTML = `<b>${info.id} · LQFP48 第 ${info.num} 脚</b>${isLedPin ? ' <span class="tag o">板载 LED</span>' : ''}<br>
        功能：${esc(info.alt)}<br>模式：${esc(info.mode)} · ${esc(info.outputState)}<br>
        板载用途：${esc(info.board)}<br>通俗解释：${esc(info.plain)}
        ${isLedPin ? `<div style="margin-top:6px;color:var(--orange)"><b>连线：</b>${esc(info.connection)}<br><b>有效电平：</b>${esc(info.activeHint)}</div>` : ''}
        <div style="margin-top:8px"><b>相关寄存器</b><br>${info.registers.map(r=>`${r.name}(${r.addr}) = ${r.value}`).join('<br>')||'专用引脚'}</div>
        <code>${esc(info.code)}</code>
        ${isLedPin ? `<div style="margin-top:8px;display:flex;gap:6px;flex-wrap:wrap">
          <button class="btn p" id="pinSet0">${id} 输出 0（${prof.onboardLed.activeLevel === 0 ? '点亮' : '熄灭'}）</button>
          <button class="btn" id="pinSet1">${id} 输出 1（${prof.onboardLed.activeLevel === 1 ? '点亮' : '熄灭'}）</button></div>` : ''}
        ${PORT_BASE_CHECK(info) ? `<button class="btn" id="pinInject" style="margin-top:8px">切换输入电平（模拟按键）</button>` : ''}`;
      const bindSet = (btnId, lv) => {
        const el = document.getElementById(btnId);
        if (el) el.onclick = () => {
          try { currentLab().stm.setPinLevel(id, lv); render(); toast(`${id} 已通过 ODR 寄存器输出 ${lv}`); }
          catch (e) { toast(e.message); }
        };
      };
      bindSet('pinSet0', 0); bindSet('pinSet1', 1);
      const inj = document.getElementById('pinInject');
      if (inj) inj.onclick = () => {
        const lv = currentLab().stm.hardware().pins[id].level ? 0 : 1;
        currentLab().stm.setInput(id, lv);
        render();
        const box2 = document.getElementById('labPinInfo');
        if (box2) box2.innerHTML = `已向 ${id} 注入输入电平 ${lv}（IDR 寄存器已更新）`;
      };
    });
    app.querySelectorAll('[data-stm-part]').forEach(g=>g.onclick=()=>{
      const box = document.getElementById('labPinInfo');
      const prof = currentLab().stm.profile;
      if (box) box.innerHTML = `<b>${esc(g.dataset.stmPart)}</b><br>${esc(
        g.dataset.stmPart==='板载限流电阻' ? '220Ω 限流电阻：串在 3.3 V 与板载 LED 之间，把电流限制在约 6 mA，保护 LED 与 PC13 引脚。'
        : g.dataset.stmPart==='外接限流电阻' ? '220Ω 限流电阻：串在外接 LED 回路中，保护 LED 与 GPIO 引脚。'
        : g.dataset.stmPart==='晶振' ? '8 MHz 外部晶振：经 PLL 倍频到 72 MHz，为 Cortex-M3 与外设提供时钟节拍。'
        : g.dataset.stmPart==='3.3V 电源指示灯' ? prof.powerLed.note + ' 它与板载可编程 LED（' + prof.onboardLed.pin + '）是两颗不同的灯。'
        : g.dataset.stmPart==='SWD' ? 'SWD 调试口：PA13(SWDIO) / PA14(SWCLK)，用于下载程序与在线调试。'
        : 'USART1 异步串口：PA9 发送、PA10 接收，与电脑通信需交叉接线并共 GND。')}`;
    });
    app.querySelectorAll('[data-lab-opt]').forEach(b=>b.onclick=()=>{
      const exp = MLP_LAB.EXPERIMENTS.find(e=>e.id===state.labExp);
      const lesson = MLP_LAB.lessonFor(exp, currentLab().stm ? currentLab().stm.hardware() : null);
      const q = lesson.question;
      const idx = Number(b.dataset.labOpt);
      const ok = idx === q.answer;
      store.recordAnswer(q.qid, exp.cat || 'H', ok, idx);
      if (ok) labComplete();
      const box = document.getElementById('labQResult');
      if (box) box.innerHTML = `<div style="color:${ok?'var(--success)':'#be123c'}"><b>${ok?'✓ 正确':'✕ 再想想'}</b>　${esc(q.explain)}</div>`;
      app.querySelectorAll('[data-lab-opt]').forEach((x,i)=>{
        if (i===q.answer) x.classList.add('ok');
        else if (i===idx) x.classList.add('bad');
      });
    });

    /* --- 分级题库 --- */
    app.querySelectorAll('[data-bank-cat]').forEach(b=>b.onclick=()=>{
      state.bankCat = b.dataset.bankCat; state.bankQid = null; state.bankResult = null; render();
    });
    app.querySelectorAll('[data-bank-q]').forEach(b=>b.onclick=()=>{
      state.bankQid = b.dataset.bankQ; state.bankResult = null; render();
    });
    const bt = document.getElementById('bankTypeSel');
    if (bt) bt.onchange = e => { state.bankType = e.target.value; state.bankQid = null; state.bankResult = null; render(); };
    const bl = document.getElementById('bankLevelSel');
    if (bl) bl.onchange = e => { state.bankLevel = Number(e.target.value); state.bankQid = null; state.bankResult = null; render(); };
    on('bankWrongBtn', () => { state.bankWrongOnly = !state.bankWrongOnly; state.bankQid = null; state.bankResult = null; render(); });
    on('bankSubmit', submitBankAnswer);
    on('bankNext', () => {
      const cur = MLP_BANK.byId(state.bankQid) || MLP_BANK.QUESTIONS[0];
      const list = MLP_BANK.QUESTIONS.filter(x => x.cat === state.bankCat);
      const i = list.findIndex(x => x.id === cur.id);
      state.bankQid = list[(i + 1) % list.length].id;
      state.bankResult = null; render();
    });

    /* --- 拓展学习子标签 --- */
    app.querySelectorAll('[data-extra-tab]').forEach(b=>b.onclick=()=>{
      state.extraTab = b.dataset.extraTab; render();
    });

    /* --- 学习报告 --- */
    on('reportReset', () => {
      if (!window.confirm('确定清空全部学习进度、答题记录、错题与用户代码？')) return;
      store.reset();
      state.code.codes = {}; state.autoBank.codes = {}; state.book.code = null;
      state.labs = makeLabState();
      toast('学习档案已清空'); render();
    });

    /* --- 引导页导航（保留于 asm / embed 视图） --- */
    on('gNext', () => {
      if (state.guideStep < GUIDE.steps.length - 1) { state.guideStep++; render(); }
      else navigate('rv32i');
    });
    on('gPrev', () => { state.guideStep = Math.max(0, state.guideStep - 1); render(); });
    on('gSkip', () => navigate('rv32i'));
    on('eNext', () => {
      if (state.embedStep < EMBED_GUIDE.steps.length - 1) { state.embedStep++; render(); }
      else navigate('lab');
    });
    on('ePrev', () => { state.embedStep = Math.max(0, state.embedStep - 1); render(); });
    on('eSkip', () => navigate('lab'));

    /* --- 嵌入式旧实验台（保留于拓展学习） --- */
    on('elBack', () => navigate('embed'));
    on('elToggle', () => {
      state.embedLab.ledOn = !state.embedLab.ledOn;
      const st = state.embedLab;
      const code = app.querySelector('.e-lab-grid .card:first-child .e-code-line');
      if (code) code.textContent = `HAL_GPIO_WritePin(GPIOA, GPIO_PIN_5, GPIO_PIN_${st.ledOn ? 'SET' : 'RESET'});`;
      const cap = app.querySelector('.e-lab-grid .card:first-child .e-cap');
      if (cap) cap.textContent = st.ledOn ? '亮' : '灭';
      const led = app.querySelector('.e-lab-grid .card:first-child circle');
      if (led) {
        led.setAttribute('fill', st.ledOn ? '#ffd65c' : '#e8ece8');
        led.setAttribute('style', st.ledOn ? 'filter:drop-shadow(0 0 12px #ffd65c)' : 'none');
      }
      const btn = document.getElementById('elToggle');
      if (btn) btn.textContent = st.ledOn ? '熄灭 LED' : '点亮 LED';
    });
    on('elBlink', () => { state.embedLab.blinkOn = !state.embedLab.blinkOn; render(); });
    app.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{state.embedLab.mode=b.dataset.mode;render();});
    const pwm = document.getElementById('elPwm');
    if (pwm) pwm.oninput = e => {
      state.embedLab.pwm = Number(e.target.value);
      const lab = e.target.parentElement.querySelector('b');
      if (lab) lab.textContent = state.embedLab.pwm + '%';
      const led = app.querySelector('.e-lab-grid .card:first-child circle');
      if (led) {
        const a = 0.35 + state.embedLab.pwm / 100 * 0.65;
        led.setAttribute('fill', `rgba(255,214,92,${a})`);
        led.setAttribute('style', `filter:drop-shadow(0 0 ${state.embedLab.pwm/12}px #ffd65c)`);
      }
      const cap = app.querySelector('.e-lab-grid .card:first-child .e-cap');
      if (cap) cap.textContent = `亮度 ${state.embedLab.pwm}%`;
      const code = app.querySelector('.e-lab-grid .card:first-child .e-code-line');
      if (code) code.textContent = `PWM_SetDuty(TIM2, CH1, ${state.embedLab.pwm});   // 占空比 ${state.embedLab.pwm}%`;
    };
    const fanUpdate = () => {
      const st = state.embedLab;
      st.fanOn = st.temp > st.threshold;
      const cards = app.querySelectorAll('.e-lab-grid .card');
      const fan = cards[1];
      if (!fan) return;
      const tLab = document.getElementById('elTemp')?.parentElement.querySelector('b');
      const thLab = document.getElementById('elTh')?.parentElement.querySelector('b');
      if (tLab) tLab.textContent = st.temp + '℃';
      if (thLab) thLab.textContent = st.threshold + '℃';
      const tempTxt = fan.querySelector('svg .e-t.sm');
      if (tempTxt) tempTxt.textContent = st.temp + '℃';
      const judge = fan.querySelectorAll('svg .e-s')[0];
      if (judge) judge.textContent = '>' + st.threshold + '℃ ?';
      const reason = fan.querySelector('.e-cap');
      if (reason) reason.textContent = st.fanOn
        ? `温度 ${st.temp}℃ > 阈值 ${st.threshold}℃ → 开风扇`
        : `温度 ${st.temp}℃ ≤ 阈值 ${st.threshold}℃ → 关风扇`;
      const speed = st.fanOn ? Math.min(100, Math.max(1, Math.round((st.temp-st.threshold+4)*12))) : 0;
      const result = fan.querySelector('.e-result');
      if (result) {
        result.textContent = st.fanOn ? `风扇运转中 · 转速约 ${speed}%` : '风扇已关闭';
        result.classList.toggle('warn', st.fanOn);
      }
      const code = fan.querySelector('.e-code-line');
      if (code) code.innerHTML = `if (temp &gt; ${st.threshold}) fan_on(); else fan_off();`;
      const icon = document.getElementById('eFanIcon');
      if (icon) {
        if (st.fanOn) {
          icon.classList.add('e-fan');
          icon.style.animation = '';
          icon.style.animationDuration = Math.max(0.25, 3 - speed/100*2.5).toFixed(2) + 's';
        } else {
          icon.classList.remove('e-fan');
          icon.style.animation = 'none';
        }
      }
    };
    const temp = document.getElementById('elTemp');
    if (temp) temp.oninput = e => { state.embedLab.temp = Number(e.target.value); fanUpdate(); };
    const th = document.getElementById('elTh');
    if (th) th.oninput = e => { state.embedLab.threshold = Number(e.target.value); fanUpdate(); };

    /* --- 语言格式对照 --- */
    app.querySelectorAll('[data-langmode]').forEach(b=>b.onclick=()=>{ state.langMode = b.dataset.langmode; render(); });
    app.querySelectorAll('[data-ltask]').forEach(b=>b.onclick=()=>{ state.langTask = Number(b.dataset.ltask); render(); });
    app.querySelectorAll('[data-gosolo]').forEach(b=>b.onclick=()=>{
      state.langMode = 'solo'; state.langKey = b.dataset.gosolo; state.langStep = 0; render();
    });
    app.querySelectorAll('[data-lkey]').forEach(b=>b.onclick=()=>{
      state.langKey = b.dataset.lkey; state.langStep = 0; render();
    });
    on('langBackCompare', () => { state.langMode = 'compare'; render(); });
    on('langPrev', () => { state.langStep = Math.max(0, state.langStep - 1); render(); });
    on('langNext', () => {
      const pages = LANG.SOLO[state.langKey];
      if (state.langStep < pages.length - 1) { state.langStep++; render(); }
      else { state.langMode = 'compare'; render(); }
    });

    /* --- 教材例题 --- */
    const saveBookEditor = () => { const ed = document.getElementById('bkEditor'); if (ed) state.book.code = ed.value; };
    app.querySelectorAll('[data-bkchapter]').forEach(b=>b.onclick=()=>{
      saveBookEditor(); state.book.chapter = b.dataset.bkchapter;
      const list = state.book.chapter === 'all' ? BOOK_EXAMPLES.EXAMPLES
        : BOOK_EXAMPLES.EXAMPLES.filter(e => e.chapter === state.book.chapter);
      if (list.length) state.book.step = BOOK_EXAMPLES.EXAMPLES.indexOf(list[0]);
      state.book.code = null; state.book.result = null; render();
    });
    app.querySelectorAll('[data-bkstep]').forEach(b=>b.onclick=()=>{
      saveBookEditor(); state.book.step = Number(b.dataset.bkstep);
      state.book.code = null; state.book.result = null; render();
    });
    on('bkPrev', () => {
      saveBookEditor(); state.book.step = Math.max(0, state.book.step - 1);
      state.book.code = null; state.book.result = null; render();
    });
    on('bkNext', () => {
      saveBookEditor(); state.book.step = Math.min(BOOK_EXAMPLES.EXAMPLES.length - 1, state.book.step + 1);
      state.book.code = null; state.book.result = null; render();
    });
    on('bkRun', runBookCode);
    on('bkReset', () => { state.book.code = null; state.book.result = null; render(); toast('已恢复原书代码'); });
    app.querySelectorAll('[data-bkpractice]').forEach(b=>b.onclick=()=>{
      saveBookEditor(); navigate('codelab');
      state.code.problemId = b.dataset.bkpractice;
      state.code.topic = 'all'; state.code.level = 0; state.code.result = null; render();
    });

    /* --- 自动化题库 --- */
    const saveAutoEditor = () => { const ed = document.getElementById('abEditor'); if (ed) state.autoBank.codes[state.autoBank.runId] = ed.value; };
    app.querySelectorAll('[data-abmode]').forEach(b=>b.onclick=()=>{ saveAutoEditor(); state.autoBank.mode = b.dataset.abmode; state.autoBank.result = null; render(); });
    app.querySelectorAll('[data-abchapter]').forEach(b=>b.onclick=()=>{ saveAutoEditor(); state.autoBank.chapter = b.dataset.abchapter; state.autoBank.result = null; render(); });
    app.querySelectorAll('[data-abq]').forEach(b=>b.onclick=()=>{ const k=b.dataset.abq; state.autoBank.shown[k]=!state.autoBank.shown[k]; render(); });
    app.querySelectorAll('[data-abrun]').forEach(b=>b.onclick=()=>{ saveAutoEditor(); state.autoBank.runId = b.dataset.abrun; state.autoBank.result = null; render(); });
    on('abRun', runAutoBank);
    on('abReset', () => { delete state.autoBank.codes[state.autoBank.runId]; state.autoBank.result = null; render(); toast('已重置为起始代码'); });
    on('abSolution', () => { const p = AUTO_BANK_VIEW.runById(state.autoBank.runId); state.autoBank.codes[p.id] = p.solution; state.autoBank.result = null; render(); });

    /* --- 编程题库 --- */
    const saveEditor = () => { const ed = document.getElementById('clEditor'); if (ed) state.code.codes[state.code.problemId + '_' + state.code.lang] = ed.value; };
    app.querySelectorAll('[data-cltopic]').forEach(b=>b.onclick=()=>{
      saveEditor(); state.code.topic = b.dataset.cltopic;
      const list = CODELAB.filtered(state.code.topic, state.code.level);
      if (list.length && !list.find(p=>p.id===state.code.problemId)) state.code.problemId = list[0].id;
      state.code.result = null; render();
    });
    app.querySelectorAll('[data-cllevel]').forEach(b=>b.onclick=()=>{
      saveEditor(); state.code.level = Number(b.dataset.cllevel);
      const list = CODELAB.filtered(state.code.topic, state.code.level);
      if (list.length && !list.find(p=>p.id===state.code.problemId)) state.code.problemId = list[0].id;
      state.code.result = null; render();
    });
    app.querySelectorAll('[data-clproblem]').forEach(b=>b.onclick=()=>{ saveEditor(); state.code.problemId = b.dataset.clproblem; state.code.result = null; render(); });
    app.querySelectorAll('[data-cllang]').forEach(b=>b.onclick=()=>{ saveEditor(); state.code.lang = b.dataset.cllang; state.code.result = null; render(); });
    on('clRun', runCode);
    on('clResetCode', () => { delete state.code.codes[state.code.problemId + '_' + state.code.lang]; state.code.result = null; render(); });
    on('clSolution', () => {
      const p = CODELAB.byId(state.code.problemId);
      state.code.codes[state.code.problemId + '_' + state.code.lang] = p.solution[state.code.lang];
      state.code.result = null; render(); toast('已填入参考答案，可点编译运行验证');
    });
    const editorEl = document.getElementById('clEditor');
    if (editorEl) editorEl.onkeydown = e => {
      if (e.key === 'Tab') {
        e.preventDefault();
        const s = editorEl.selectionStart, t = editorEl.selectionEnd;
        editorEl.value = editorEl.value.slice(0, s) + '    ' + editorEl.value.slice(t);
        editorEl.selectionStart = editorEl.selectionEnd = s + 4;
      }
    };

    /* --- RV32I 指令学习 --- */
    const sel = document.getElementById('progSel');
    if (sel) sel.onchange = e => loadProgram(e.target.value);
    on('btnStep', step); on('btnBack', stepBack); on('btnReset', ()=>{loadProgram(state.programKey);toast('已重置');});
    on('btnRun', runToEnd); on('cStep', step); on('cBack', stepBack);
    on('hwStep', step); on('hwBack', stepBack);
    const tl = document.getElementById('timeline');
    if (tl) tl.oninput = e => onTimeline(e.target.value);
    app.querySelectorAll('.seg-tabs button').forEach(b=>b.onclick=()=>{state.explainTab=b.dataset.tab;render();});
    app.querySelectorAll('[data-ask]').forEach(el=>el.onclick=()=>{
      const cur=state.sim.current();
      const i=Number(el.dataset.ask);
      const answers=[
        cur?`${cur.ins} 被编码为 ${cur.hex}。opcode 说明指令大类，funct 字段说明具体做哪种运算，寄存器号占固定的位。`:'先单步一条指令。',
        'add 与 sub 的 opcode 都是 0110011，区别只在 funct7：add 是 0000000，sub 是 0100000 —— 换一格就是另一种运算。',
        '只要后面的指令不依赖当前指令还没写回的结果，就不需要停顿；若紧跟 lw 再用它的结果，就要停一拍（load-use 冒险）。'
      ];
      state.answer=answers[i]; render();
    });
    app.querySelectorAll('[data-ins]').forEach(tr=>tr.onclick=()=>{
      const i=Number(tr.dataset.ins);
      state.sim.rewindTo(i*5); state.execInstrIndex=i+1; render(); toast('已定位到该指令');
    });
    app.querySelectorAll('.layer-nav button').forEach(b=>b.onclick=()=>{state.hwLayer=b.dataset.layer;render();});
    app.querySelectorAll('[data-part]').forEach(g=>{
      const open=()=>showModal(HW.partInfo(g.dataset.part));
      g.onclick=open; g.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();open();}};
    });
    on('decBtn', () => {
      const inp = document.getElementById('decHex');
      const out = document.getElementById('decOut');
      if (!inp || !out) return;
      const hex = inp.value.trim().replace(/^0x/i, '');
      if (!/^[0-9a-fA-F]{8}$/.test(hex)) { out.innerHTML = '<span style="color:#be123c">✕ 请输入 8 位十六进制（32 位机器码）</span>'; return; }
      try {
        const w = parseInt(hex, 16) >>> 0;
        const d = RV32.decode(w);
        out.innerHTML = `<span style="color:var(--success)">✓ 解码成功</span>：格式 <b>${d.form}</b> · 指令 <b>${d.asm}</b><br>
          opcode=${d.opcode} · funct3=${d.funct3} · funct7=${d.funct7} · rd=${d.rd} · rs1=${d.rs1} · rs2=${d.rs2} · imm=${d.imm}`;
      } catch (e) { out.innerHTML = '<span style="color:#be123c">✕ 无法解码：' + esc(e.message) + '</span>'; }
    });
  }

  function PORT_BASE_CHECK(info) {
    return !!(info && ['GPIOA', 'GPIOB', 'GPIOC'].includes(info.port));
  }

  /* ---------- 启动 ---------- */
  state.asmMode = 'guide';
  state.rv32iMode = 'lab';
  state.cpuMode = 'hardware';
  state.embedMode = 'guide';
  loadProgram('sum');
  store.visit('home');
  render();
})();
