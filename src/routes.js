/* =========================================================================
 * routes.js —— 学习路线总览与概念辨析
 * 明确区分：指令集架构（ISA）≠ 处理器内核（Core）≠ 微控制器产品系列（MCU）
 * RV32I 仅用于 RISC-V 路线；STM32（ARM Cortex-M）与 51（8051）属嵌入式路线。
 * ========================================================================= */
(function (root) {
  'use strict';

  const CONCEPTS = [
    {
      term: 'RV32I',
      layer: '指令集架构（ISA）',
      owner: 'RISC-V 国际基金会',
      desc: 'RISC-V 的 32 位基础整数指令集。它只规定「指令长什么样、有哪些操作、寄存器怎么用」，是一套规范，本身不是某款具体芯片。',
      use: '本平台路线一：汇编 ↔ 机器码 ↔ 单步数据通路',
    },
    {
      term: 'ARM Cortex-M',
      layer: '处理器内核架构',
      owner: 'Arm 公司',
      desc: '面向微控制器的 32 位 RISC 内核系列（M0/M3/M4/M7 等），执行 ARM Thumb 指令集。它是「内核」，不是完整的芯片。',
      use: 'STM32 芯片内部跑的就是这个内核',
    },
    {
      term: 'STM32',
      layer: '微控制器产品系列（MCU）',
      owner: '意法半导体（ST）',
      desc: '以 ARM Cortex-M 为内核的一整条芯片产品线，除内核外还集成了 GPIO、定时器、ADC、USART 等外设。STM32 ≠ RV32I。',
      use: '本平台路线二：GPIO / PWM / 中断 / ADC 外设实验',
    },
    {
      term: '51（8051）',
      layer: '经典 8 位 MCU 体系（8051）',
      owner: 'Intel 起源，多家厂商兼容',
      desc: '经典 8 位微控制器体系，有自己独立的 8051 指令集和 P0–P3、定时器、串口等外设，与 ARM、RISC-V 都没有指令集关系。',
      use: '本平台路线二：入门对照，理解外设与寄存器',
    },
  ];

  const ROUTES = [
    {
      id: 'riscv',
      name: '路线一 · RISC-V / RV32I 指令集与 CPU 硬件',
      kicker: 'ISA 与计算机组成',
      focus: '一条指令怎么编码成 0 和 1，CPU 又怎么一拍一拍把它执行完',
      entry: 'guide',
      entryText: '从零开始学 RV32I →',
      tone: 'green',
      items: [
        { view: 'guide', icon: '🌱', name: '机器语言入门', desc: '7 页零基础引导：代码 → 指令 → 0/1 → ALU → 寄存器/内存 → 五步执行' },
        { view: 'lab', icon: '🔬', name: '学习实验室', desc: 'RV32I 28 条指令汇编、机器码字段拆解、逐拍单步与四层联动' },
        { view: 'hardware', icon: '🔧', name: '硬件图解', desc: 'RV32I 整机实物、IF/ID/EX/MEM/WB 数据通路、五级流水动画' },
      ],
      boundary: '这里的寄存器（t0、t1、sp）、指令（add、lw、sw）、PC 每次 +4 字节，全部属于 RV32I 规范；不用于 STM32 或 51 仿真。',
    },
    {
      id: 'mcu',
      name: '路线二 · 嵌入式微控制器（51 / STM32 / ARM Cortex-M）',
      kicker: 'MCU 与外设控制',
      focus: '用 C 语言和 HAL/寄存器配置 GPIO、PWM、中断、ADC，让芯片控制真实电路',
      entry: 'embedGuide',
      entryText: '从零开始学嵌入式 →',
      tone: 'orange',
      items: [
        { view: 'embedGuide', icon: '🔌', name: '嵌入式入门', desc: '11 页零基础引导：51（8051）与 STM32（Cortex-M）的区别、GPIO、PWM、中断、传感器、闭环' },
        { view: 'embedLab', icon: '🎛️', name: '嵌入式实验台', desc: 'STM32 HAL 外设模型：点灯、闪烁、PWM 调光、温度控制风扇闭环' },
      ],
      boundary: 'STM32 运行 ARM Thumb 指令（Cortex-M 内核），51 运行 8051 指令；二者都不执行 RV32I。本路线只在「芯片外设层」模拟，不加载 RV32I 汇编。',
    },
    {
      id: 'lang',
      name: '路线三 · 编程语言与题库（跨路线通用）',
      kicker: '语言与算法练习',
      focus: 'Python / C / C++ / Java 的语法、格式对照与真编译真运行',
      entry: 'lang',
      entryText: '开始语言学习 →',
      tone: 'blue',
      items: [
        { view: 'lang', icon: '🧩', name: '语言格式对照', desc: '四语并排对照 + 单语言 5 页零基础引导' },
        { view: 'book', icon: '📚', name: '教材例题精讲', desc: '《Python 人人学》11 个经典例题，可改代码直接运行' },
        { view: 'autoBank', icon: '📝', name: '自动化题库', desc: '《用 Python 自动化枯燥工作》24 章 / 262 题 + 答案 / 47 项目' },
        { view: 'codelab', icon: '💻', name: '编程题库', desc: '15 题 × 4 语言，写代码、编译、跑测试用例' },
        { view: 'report', icon: '📊', name: '学习报告', desc: 'RV32I 路线掌握度与练习建议' },
      ],
      boundary: '语言层跨两条硬件路线通用：C 既能写 RV32I 教学示例，也能写 STM32/51 固件；但编译目标和运行硬件由所选路线决定，不能把一种架构的机器码搬到另一种架构上执行。',
    },
  ];

  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  /* 12 项学习导航：与前台顶部导航一一对应 */
  const HOME_MODULES = [
    { view: 'home', icon: '🏠', name: '学习首页', desc: '总览架构路线、真实学习进度与十二个学习模块' },
    { view: 'basics', icon: '🧮', name: '计算机基础', desc: '二进制、寄存器、内存、总线与地址的零基础课程' },
    { view: 'cbase', icon: '🔤', name: 'C语言基础', desc: '变量、类型、条件、循环与函数，代码可真实运行' },
    { view: 'asm', icon: '📜', name: '汇编与机器语言', desc: '人话 → 助记符 → 01 机器码，理解翻译过程' },
    { view: 'rv32i', icon: '⚙️', name: 'RV32I 指令学习', desc: '28 条 RISC-V 基础整数指令、汇编与机器码互转' },
    { view: 'cpu', icon: '🧠', name: 'CPU 工作原理', desc: 'IF/ID/EX/MEM/WB 逐拍数据通路与硬件图解' },
    { view: 'embed', icon: '🔌', name: '嵌入式开发', desc: '51 与 STM32（Cortex-M）体系、GPIO、PWM、中断' },
    { view: 'lab', icon: '🧪', name: '交互式硬件实验室', desc: '统一实验框架：STM32F103C8T6 代码驱动硬件' },
    { view: 'quiz', icon: '📝', name: '分级题库', desc: 'A–L 十二类分级题、十种题型、详细解析与错题本' },
    { view: 'codelab', icon: '💻', name: '综合编程实验', desc: '四语言写代码、编译、跑测试用例与硬件解释' },
    { view: 'report', icon: '📊', name: '学习报告', desc: '由真实学习记录计算的掌握度、答题与实验统计' },
    { view: 'extra', icon: '📚', name: '拓展学习', desc: '语言对照、Python 教材例题与 262 题自动化题库' },
  ];

  function renderHome(store) {
    const m = store && store.MLP_STORE ? store.MLP_STORE.masteryDetail((store.MLP_COURSES ? store.MLP_COURSES.COURSES.length : 8), (store.MLP_LAB ? store.MLP_LAB.EXPERIMENTS.length : 2)) : null;
    const stats = m ? `<div class="home-stats">
        <div><span>真实掌握度</span><b>${m.overall}%</b></div>
        <div><span>已完成课程</span><b>${m.doneCourses}/${m.totalCourses}</b></div>
        <div><span>答题记录</span><b>${m.rightAns}/${m.totalAns}</b></div>
        <div><span>已完成实验</span><b>${m.doneExp}/${m.totalExperiments}</b></div>
        <div><span>连续学习</span><b>${store.MLP_STORE.streak()} 天</b></div>
      </div>` : '';
    const modules = HOME_MODULES.map(x => `<button class="home-mod" data-view="${x.view}">
      <span class="home-ico">${x.icon}</span><span><b>${x.name}</b><i>${x.desc}</i></span><span class="home-go">→</span>
    </button>`).join('');
    return `<div class="routes">
      <div class="rt-top">
        <span class="guide-kicker">🏠 学习首页 · 软硬融合的机器语言学习平台</span>
        <h1>从开关与 0/1 出发，分别走通 RISC-V 与 STM32</h1>
        <p class="rt-lead">RV32I 是 RISC-V 的指令集规范；STM32 是采用 ARM Cortex-M 内核的芯片系列；51 是经典 8051 体系。<br>
          它们处在<b>不同层次</b>，各自有各自的指令与硬件模型，不能把 RV32I 指令直接搬到 STM32 或 51 上仿真。</p>
        ${stats}
      </div>
      <div class="home-mods">${modules}</div>
      ${legacySections()}
    </div>`;
  }

  function legacySections() {
    const conceptRows = CONCEPTS.map(c => `<tr>
      <td><b>${esc(c.term)}</b></td>
      <td><span class="rt-layer">${esc(c.layer)}</span></td>
      <td>${esc(c.owner)}</td>
      <td>${esc(c.desc)}</td>
      <td class="rt-use">${esc(c.use)}</td>
    </tr>`).join('');

    const routeCards = ROUTES.map(r => `<div class="rt-card ${r.tone}">
      <div class="rt-card-head">
        <span class="rt-kicker">${esc(r.kicker)}</span>
        <h2>${esc(r.name)}</h2>
        <p>${esc(r.focus)}</p>
      </div>
      <div class="rt-items">
        ${r.items.map(it => `<button class="rt-item" data-view="${it.view}">
          <span class="rt-ico">${it.icon}</span>
          <span><b>${esc(it.name)}</b><i>${esc(it.desc)}</i></span>
          <span class="rt-go">→</span>
        </button>`).join('')}
      </div>
      <div class="rt-boundary"><b>边界说明</b>${esc(r.boundary)}</div>
      <button class="rt-entry" data-view="${r.entry}">${esc(r.entryText)}</button>
    </div>`).join('');

    return `<div class="rt-legacy">
      <div class="rt-top">
        <span class="guide-kicker">🧭 学习路线总览 · 先分清架构，再开始学</span>
        <h1>三条独立路线，不混用指令集</h1>
        <p class="rt-lead">RV32I 是 RISC-V 的指令集规范；STM32 是采用 ARM Cortex-M 内核的芯片系列；51 是经典 8051 体系。<br>
          它们处在<b>不同层次</b>，各自有各自的指令与硬件模型，不能把 RV32I 指令直接搬到 STM32 或 51 上仿真。</p>
      </div>

      <div class="rt-card rt-rule">
        <div class="rt-rule-head">📐 一张表分清四个名字</div>
        <div class="rt-table-wrap"><table class="rt-table">
          <thead><tr><th>名称</th><th>属于哪一层</th><th>归属</th><th>是什么</th><th>在本平台</th></tr></thead>
          <tbody>${conceptRows}</tbody>
        </table></div>
        <div class="rt-stack">
          <span><b>① 指令集架构 ISA</b><i>RV32I / ARM Thumb / 8051 ISA</i></span>
          <span class="rt-arrow">↓ 实现</span>
          <span><b>② 处理器内核 Core</b><i>RISC-V 核 / ARM Cortex-M / 8051 核</i></span>
          <span class="rt-arrow">↓ 集成外设成芯片</span>
          <span><b>③ 微控制器产品 MCU</b><i>RV32I 开发板 / STM32 系列 / 51 系列</i></span>
        </div>
      </div>

      <div class="rt-grid">${routeCards}</div>
    </div>`;
  }

  function render() { return renderHome(null); }

  const API = { CONCEPTS, ROUTES, HOME_MODULES, render, renderHome };

  root.APP_ROUTES = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
