/* =========================================================================
 * app.js —— 应用主逻辑：视图编排、单步控制、四层联动、硬件图解接线
 * ========================================================================= */
(function () {
  'use strict';
  const app = document.getElementById('app');
  const toastEl = document.getElementById('toast');
  const modalEl = document.getElementById('modal');
  const SEGCOLORS = ['#1f6f5c','#3d8a76','#5aa28e','#c9782e','#b88a3a','#6b7770'];

  /* ---------- 示例程序 ---------- */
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

  let state = {
    view: 'routes',           // 默认进入学习路线总览（先分清架构，再选路线）
    guideStep: 0,
    embedStep: 0,
    embedLab: EMBED_LAB.defaultState(),
    langMode: 'compare',      // compare | solo
    langTask: 0,
    langKey: 'python',
    langStep: 0,
    code: {
      topic: 'all', level: 0, problemId: CODEBANK[0].id, lang: 'python',
      codes: {},          // problemId_lang -> 用户代码
      solved: {},         // problemId -> true
      result: null,
    },
    book: {
      step: 0,
      chapter: 'all',
      code: null,         // null = 显示原书代码；否则是用户改过的代码
      result: null,       // {ok, passed, printed, err}
    },
    autoBank: {
      mode: 'questions',  // questions | programs | runnable
      chapter: 'all',     // 'all' 或章节号
      shown: {},          // 题号 -> true（展开官方答案）
      runId: AUTO_BANK_RUNNABLE.RUNNABLE[0].id,
      codes: {},          // 练习 id -> 用户代码
      result: null,
    },
    programKey: 'sum',
    program: null,       // 汇编后的 [{addr,asm,enc}]
    sim: null,
    explainTab: '机制',
    hwLayer: 'board',    // board | datapath | pipeline
    execInstrIndex: 0,
    answer: null,
  };

  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastEl._t);
    toastEl._t = setTimeout(() => toastEl.classList.remove('show'), 2200);
  }
  function showModal(html) {
    modalEl.innerHTML = `<div class="inner">${html}<div style="margin-top:16px;text-align:right">
      <button class="btn p" id="modalClose">知道了</button></div></div>`;
    modalEl.hidden = false;
    document.getElementById('modalClose').onclick = () => modalEl.hidden = true;
    modalEl.onclick = (e) => { if (e.target === modalEl) modalEl.hidden = true; };
  }
  function esc(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}

  function loadProgram(key) {
    state.programKey = key;
    const def = PROGRAMS[key];
    try {
      state.program = SIM.assembleProgram(def.asm);
      state.sim = new SIM.Simulator(state.program);
      // 预执行整段程序，生成完整轨迹；界面只移动游标，保证 IF→ID→EX→MEM→WB 逐拍可见
      let guard = 0;
      while (!state.sim.halted && guard++ < 100) state.sim.stepInstruction();
      state.sim.cursor = 0;
      state.execInstrIndex = 1;
      state.answer = null;
      render();
    } catch (e) { toast('汇编失败：' + e.message); }
  }

  /* ---------- 单步：推进一个微事件（一个时钟拍），让硬件逐拍流动 ---------- */
  function step() {
    const sim = state.sim;
    if (sim.cursor >= sim.trace.length - 1) { toast('已到最后一步'); return; }
    sim.rewindTo(sim.cursor + 1);
    state.execInstrIndex = Math.floor(sim.cursor / 5) + 1;
    state.answer = null;
    render();
  }
  function stepBack() {
    const sim = state.sim;
    sim.rewindTo(Math.max(0, sim.cursor - 1));
    state.execInstrIndex = Math.floor(sim.cursor / 5) + 1;
    render();
  }
  function runToEnd() {
    const sim = state.sim;
    sim.rewindTo(sim.trace.length - 1);
    state.execInstrIndex = state.program.length;
    render();
  }
  function onTimeline(v) {
    state.sim.rewindTo(Number(v));
    state.execInstrIndex = Math.floor(Number(v)/5) + 1;
    render();
  }

  /* ================= 视图：学习路线总览（默认入口） ================= */
  function viewRoutes() {
    return APP_ROUTES.render();
  }

  /* ================= 视图：零基础引导（RV32I 路线） ================= */
  function viewGuide() {
    const steps = GUIDE.steps;
    const i = state.guideStep;
    const s = steps[i];
    const last = i === steps.length - 1;
    return `
      <div class="guide">
        <div class="guide-head">
          <span class="guide-kicker">${s.kicker}</span>
          <button class="guide-skip" id="gSkip">跳过引导，直接看实验室 →</button>
        </div>
        <div class="guide-dots">${steps.map((_,j)=>`<i class="${j<=i?'on':''}"></i>`).join('')}</div>
        <div class="guide-card">
          <div class="visual">${s.visual}</div>
          <div class="text">
            <h1>${s.title}</h1>
            <div class="sub">${s.sub}</div>
            <div class="body">${s.body}</div>
            <div class="guide-actions">
              ${i>0?'<button class="guide-prev" id="gPrev">← 上一步</button>':''}
              <button class="guide-next" id="gNext">${s.cta}</button>
              <span class="guide-hint">${i+1} / ${steps.length}</span>
            </div>
          </div>
        </div>
        <div class="guide-foot">RV32I 路线 · 每一页只讲一件事 · 先讲人话，再给专业名字 · 与 STM32/51 嵌入式路线独立</div>
      </div>`;
  }

  /* ================= 视图：嵌入式零基础引导 ================= */
  function viewEmbedGuide() {
    const steps = EMBED_GUIDE.steps;
    const i = state.embedStep;
    const s = steps[i];
    return `
      <div class="guide">
        <div class="guide-head">
          <span class="guide-kicker">${s.kicker}</span>
          <button class="guide-skip" id="eSkip">跳过引导，直接做实验 →</button>
        </div>
        <div class="guide-dots">${steps.map((_,j)=>`<i class="${j<=i?'on':''}"></i>`).join('')}</div>
        <div class="guide-card">
          <div class="visual">${s.visual}</div>
          <div class="text">
            <h1>${s.title}</h1>
            <div class="sub">${s.sub}</div>
            <div class="body">${s.body}</div>
            <div class="guide-actions">
              ${i>0?'<button class="guide-prev" id="ePrev">← 上一步</button>':''}
              <button class="guide-next" id="eNext">${s.cta}</button>
              <span class="guide-hint">${i+1} / ${steps.length}</span>
            </div>
          </div>
        </div>
        <div class="guide-foot">嵌入式 MCU 路线（51 / STM32 / ARM Cortex-M）· 从身边电器讲起 · 不涉及 RV32I 指令</div>
      </div>`;
  }

  function viewEmbedLab() {
    return EMBED_LAB.render(state.embedLab);
  }

  /* ================= 视图：四语言格式对照 / 单独学习 ================= */
  function viewLang() {
    return state.langMode === 'solo' ? LANG.renderSolo(state) : LANG.renderCompare(state);
  }

  /* ================= 视图：编程题库（写代码 → 编译 → 运行） ================= */
  function viewCodeLab() {
    return CODELAB.renderCodeLab(state);
  }

  function runCode() {
    const cl = state.code;
    const p = CODELAB.byId(cl.problemId);
    const key = cl.problemId + '_' + cl.lang;
    const editor = document.getElementById('clEditor');
    if (editor) cl.codes[key] = editor.value;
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

  /* ================= 视图：教材例题（Python for Everybody） ================= */
  function viewBook() {
    return BOOK_EXAMPLES.render(state);
  }

  function runBookCode() {
    const bk = state.book;
    const ex = BOOK_EXAMPLES.byIndex(bk.step);
    const editor = document.getElementById('bkEditor');
    if (editor) bk.code = editor.value;
    const code = bk.code !== null ? bk.code : ex.code;
    // 把书里的脚本包进一个函数，才能交给轻量执行器运行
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

  /* ================= 视图：自动化题库（Automate the Boring Stuff 3e） ================= */
  function viewAutoBank() {
    return AUTO_BANK_VIEW.render(state);
  }

  function runAutoBank() {
    const ab = state.autoBank;
    const p = AUTO_BANK_VIEW.runById(ab.runId);
    const editor = document.getElementById('abEditor');
    if (editor) ab.codes[p.id] = editor.value;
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

  /* ================= 视图：学习实验室 ================= */
  function viewLab() {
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
    const scale = slices.map((s,i)=>`<div style="flex:${s.bits}">${s.name}</div>`).join('');

    const regRows = ['t0','t1','t2','sp','ra'].map((name) => {
      const n = RV32.R[name];
      const v = vs.regs[n] | 0;
      const changing = cur && cur.writesReg && cur.rd === n;
      return `<tr class="${v===0?'zero':''}"><td>${name}</td><td>${v}</td>
        ${changing?`<td class="ch">→ ${cur.writeVal}</td>`:'<td></td>'}</tr>`;
    }).join('');

    const explain = renderExplain(cur);

    return `
    <div class="wrap">
      <div class="toolbar">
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
        <!-- 左：源码 + 寄存器 + 四层联动说明 -->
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
          <div class="card" style="flex:1"><h2>🔗 四层联动说明</h2>
            <div class="body" style="font-size:12.5px;line-height:1.9;color:var(--sub)">
              同一行代码，四种看法：<br>
              <b style="color:var(--ink)">① C 源码</b> 你写的<br>
              <b style="color:var(--ink)">② 汇编</b> 翻译成人能读的指令<br>
              <b style="color:var(--ink)">③ 机器码</b> 01 串，CPU 才认识<br>
              <b style="color:var(--ink)">④ 硬件</b> 电流真的走了哪些路<br>
              <span style="color:var(--orange)">点右边的汇编行或机器码字段，左边同步高亮。</span>
            </div>
          </div>
        </div>

        <!-- 中：汇编↔机器码 + 字段拆解 -->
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
          </div>
        </div>

        <!-- 右：讲解卡 + 追问 -->
        <div class="col">
          <div class="card"><h2>讲解卡 <span class="tag">AI 助教</span></h2>
            <div class="body explain">${explain}</div>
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

  /* ================= 视图：硬件图解（重点） ================= */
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
          <br><span style="color:var(--orange);font-size:12px">适用范围：RISC-V RV32I 指令集与通用 CPU 组成原理；STM32 / 51 的外设与寄存器请切到「嵌入式路线」。</span>
        </div>
      </div>
    </div>
    <div class="controls"><div class="pulse"></div><div class="mini">硬件图解 · <b>${cur?esc(cur.ins):'—'}</b></div>
      <div class="spacer"></div>
      <button class="btn" id="cBack">← 上一步</button>
      <button class="btn p" id="cStep">单步执行 →</button></div>`;
  }

  /* ================= 视图：学习报告 ================= */
  function viewReport() {
    const weeks=[18,27,36,44,53,62];
    const errs=[['机器码字段拆解',46,true],['流水线冒险',28,true],['寻址方式',18,false],['其他',8,false]];
    return `<div class="wrap">
      <div class="grid" style="grid-template-columns:1fr 1fr">
        <div class="col">
          <div class="card"><h2>本周学习报告 · RV32I 路线 <span class="tag">第 6 周</span></h2><div class="body">
            <div class="stats">
              <div class="stat"><span>掌握度</span><b>62<em>%</em></b></div>
              <div class="stat"><span>完成指令</span><b>21<em>/28</em></b></div>
              <div class="stat"><span>单步总数</span><b>318<em>步</em></b></div>
              <div class="stat"><span>连续打卡</span><b>6<em>天</em></b></div>
            </div></div></div>
          <div class="card"><h2>六周掌握度趋势</h2><div class="body"><div class="trend">
            ${weeks.map((v,i)=>`<div class="${i===5?'cur':''}"><i style="height:${v*1.3}px"></i>${v}%<br>W${i+1}</div>`).join('')}
          </div></div></div>
          <div class="card" style="flex:1"><h2>错因分布</h2><div class="body">
            ${errs.map(e=>`<div class="rowbar"><span>${e[0]}</span><div class="track"><i class="${e[2]?'warn':''}" style="width:${e[1]}%"></i></div><span style="text-align:right">${e[1]}%</span></div>`).join('')}
          </div></div>
        </div>
        <div class="col">
          <div class="card"><h2>下一步练什么</h2><div class="body">
            ${['R 型 funct7 专项：分清 sub/sra 与 add/srl','load-use 冒险单步：看转发何时失效','把 sum(8) 跑完整：8 次回跳共 49 步']
              .map((t,i)=>`<div class="qitem"><div class="ico">${i+1}</div><div>${t}</div></div>`).join('')}
          </div></div>
          <div class="card" style="flex:1"><h2>本平台如何帮你</h2><div class="body" style="font-size:13px;line-height:2">
            <p>✅ 每一步都能<b>看见硬件变化</b>，不再背指令</p>
            <p>✅ 源码、汇编、机器码、电路<b>四层对齐</b></p>
            <p>✅ 出错后给出<b>首个偏离的那一拍</b></p>
            <p>✅ 硬件图解用<b>生活比喻</b>，初学者也能看懂</p>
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
    app.innerHTML = state.view==='routes' ? viewRoutes()
      : state.view==='guide' ? viewGuide()
      : state.view==='embedGuide' ? viewEmbedGuide()
      : state.view==='embedLab' ? viewEmbedLab()
      : state.view==='lang' ? viewLang()
      : state.view==='book' ? viewBook()
      : state.view==='autoBank' ? viewAutoBank()
      : state.view==='codelab' ? viewCodeLab()
      : state.view==='lab' ? viewLab()
      : state.view==='hardware' ? viewHardware() : viewReport();
    bind();
    document.querySelectorAll('#topTabs .tab').forEach(b=>b.classList.toggle('on', b.dataset.view===state.view));
  }

  function bind() {
    // 路线总览里的入口按钮
    app.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{ state.view=b.dataset.view; render(); });
    // 顶部标签
    document.getElementById('topTabs').onclick = e => {
      const b = e.target.closest('.tab'); if (!b) return;
      state.view = b.dataset.view; render();
    };
    // 程序选择
    const sel = document.getElementById('progSel');
    if (sel) sel.onchange = e => loadProgram(e.target.value);
    const on = (id, fn) => { const el=document.getElementById(id); if(el) el.onclick=fn; };
    // 引导页导航
    on('gNext', () => {
      if (state.guideStep < GUIDE.steps.length - 1) { state.guideStep++; render(); }
      else { state.view = 'lab'; render(); }
    });
    on('gPrev', () => { state.guideStep = Math.max(0, state.guideStep - 1); render(); });
    on('gSkip', () => { state.view = 'lab'; render(); });
    // 嵌入式引导导航
    on('eNext', () => {
      if (state.embedStep < EMBED_GUIDE.steps.length - 1) { state.embedStep++; render(); }
      else { state.view = 'embedLab'; render(); }
    });
    on('ePrev', () => { state.embedStep = Math.max(0, state.embedStep - 1); render(); });
    on('eSkip', () => { state.view = 'embedLab'; render(); });
    // 嵌入式实验台
    on('elBack', () => { state.view = 'embedGuide'; render(); });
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
    // 语言格式对照：模式切换 / 任务切换 / 单独学习选语言与翻页
    app.querySelectorAll('[data-langmode]').forEach(b=>b.onclick=()=>{
      state.langMode = b.dataset.langmode; render();
    });
    app.querySelectorAll('[data-ltask]').forEach(b=>b.onclick=()=>{
      state.langTask = Number(b.dataset.ltask); render();
    });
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
    // 教材例题：章节/例题切换、编辑、运行、恢复、跳题库练习
    const saveBookEditor = () => {
      const ed = document.getElementById('bkEditor');
      if (ed) state.book.code = ed.value;
    };
    app.querySelectorAll('[data-bkchapter]').forEach(b=>b.onclick=()=>{
      saveBookEditor();
      state.book.chapter = b.dataset.bkchapter;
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
      saveBookEditor();
      state.view = 'codelab';
      state.code.problemId = b.dataset.bkpractice;
      state.code.topic = 'all'; state.code.level = 0; state.code.result = null;
      render();
    });
    // 自动化题库：模式/章节切换、答案展开、练习切换、编辑、运行、重置、参考答案
    const saveAutoEditor = () => {
      const ed = document.getElementById('abEditor');
      if (ed) state.autoBank.codes[state.autoBank.runId] = ed.value;
    };
    app.querySelectorAll('[data-abmode]').forEach(b=>b.onclick=()=>{
      saveAutoEditor(); state.autoBank.mode = b.dataset.abmode; state.autoBank.result = null; render();
    });
    app.querySelectorAll('[data-abchapter]').forEach(b=>b.onclick=()=>{
      saveAutoEditor(); state.autoBank.chapter = b.dataset.abchapter; state.autoBank.result = null; render();
    });
    app.querySelectorAll('[data-abq]').forEach(b=>b.onclick=()=>{
      const k = b.dataset.abq;
      state.autoBank.shown[k] = !state.autoBank.shown[k]; render();
    });
    app.querySelectorAll('[data-abrun]').forEach(b=>b.onclick=()=>{
      saveAutoEditor(); state.autoBank.runId = b.dataset.abrun; state.autoBank.result = null; render();
    });
    on('abRun', runAutoBank);
    on('abReset', () => {
      delete state.autoBank.codes[state.autoBank.runId];
      state.autoBank.result = null; render(); toast('已重置为起始代码');
    });
    on('abSolution', () => {
      const p = AUTO_BANK_VIEW.runById(state.autoBank.runId);
      state.autoBank.codes[p.id] = p.solution;
      state.autoBank.result = null; render(); toast('已填入参考答案，可点运行验证');
    });
    // 编程题库：知识点/难度/选题/语言筛选、编辑、编译运行、重置、参考答案
    const saveEditor = () => {
      const ed = document.getElementById('clEditor');
      if (ed) state.code.codes[state.code.problemId + '_' + state.code.lang] = ed.value;
    };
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
    app.querySelectorAll('[data-clproblem]').forEach(b=>b.onclick=()=>{
      saveEditor(); state.code.problemId = b.dataset.clproblem; state.code.result = null; render();
    });
    app.querySelectorAll('[data-cllang]').forEach(b=>b.onclick=()=>{
      saveEditor(); state.code.lang = b.dataset.cllang; state.code.result = null; render();
    });
    on('clRun', runCode);
    on('clResetCode', () => {
      delete state.code.codes[state.code.problemId + '_' + state.code.lang];
      state.code.result = null; render(); toast('已恢复到起始代码');
    });
    on('clSolution', () => {
      const p = CODELAB.byId(state.code.problemId);
      state.code.codes[state.code.problemId + '_' + state.code.lang] = p.solution[state.code.lang];
      state.code.result = null; render(); toast('已填入参考答案，可点编译运行验证');
    });
    // 编辑器 Tab 键插入空格
    const editorEl = document.getElementById('clEditor');
    if (editorEl) editorEl.onkeydown = e => {
      if (e.key === 'Tab') {
        e.preventDefault();
        const s = editorEl.selectionStart, t = editorEl.selectionEnd;
        editorEl.value = editorEl.value.slice(0, s) + '    ' + editorEl.value.slice(t);
        editorEl.selectionStart = editorEl.selectionEnd = s + 4;
      }
    };
    on('btnStep', step); on('btnBack', stepBack); on('btnReset', ()=>{loadProgram(state.programKey);toast('已重置');});
    on('btnRun', runToEnd); on('cStep', step); on('cBack', stepBack);
    on('hwStep', step); on('hwBack', stepBack);
    // 时间轴
    const tl = document.getElementById('timeline');
    if (tl) tl.oninput = e => onTimeline(e.target.value);
    // 讲解 tab
    app.querySelectorAll('.seg-tabs button').forEach(b=>b.onclick=()=>{state.explainTab=b.dataset.tab;render();});
    // 追问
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
    // 四层联动：点汇编行 → 跳到该指令
    app.querySelectorAll('[data-ins]').forEach(tr=>tr.onclick=()=>{
      const i=Number(tr.dataset.ins);
      state.sim.rewindTo(i*5); state.execInstrIndex=i+1; render();
      toast('已定位到该指令');
    });
    // 硬件三层导航
    app.querySelectorAll('.layer-nav button').forEach(b=>b.onclick=()=>{state.hwLayer=b.dataset.layer;render();});
    // 部件点击 → 解释卡
    app.querySelectorAll('[data-part]').forEach(g=>{
      const open=()=>showModal(HW.partInfo(g.dataset.part));
      g.onclick=open; g.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();open();}};
    });
  }

  /* ---------- 启动 ---------- */
  loadProgram('sum');
})();
