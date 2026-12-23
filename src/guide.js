/* =========================================================================
 * guide.js —— 零基础引导（默认入口）
 * 原则：一次只讲一件事；先讲人话，再给专业名字；不堆术语；大图小字。
 * ========================================================================= */
(function (root) {
  'use strict';

  const code = (s) => `<code>${s}</code>`;

  const steps = [
    {
      kicker: 'RV32I 路线 · 开场',
      title: '一行代码，怎么让一块铁片动起来？',
      sub: '以 RISC-V RV32I 指令集为例 · 5 分钟走一遍 · 不需要任何基础',
      visual: `
        <svg viewBox="0 0 720 300" class="g-svg">
          <defs><marker id="ga" markerWidth="10" markerHeight="10" refX="8" refY="3.2" orient="auto">
            <path d="M0,0 L8,3.2 L0,6.4 Z" fill="#1f6f5c"/></marker></defs>
          <rect x="30" y="70" width="190" height="150" rx="14" fill="#fff" stroke="#d9e3dc" stroke-width="2"/>
          <text x="125" y="100" text-anchor="middle" class="g-cap">你写的代码</text>
          <text x="52" y="135" class="g-code">int a = 3;</text>
          <text x="52" y="165" class="g-code">int b = 3;</text>
          <text x="52" y="195" class="g-code">int c = a + b;</text>
          <line x1="228" y1="145" x2="292" y2="145" class="g-arrow" marker-end="url(#ga)"/>
          <rect x="300" y="88" width="130" height="114" rx="14" fill="#1f6f5c"/>
          <text x="365" y="132" text-anchor="middle" class="g-chip">CPU</text>
          <text x="365" y="160" text-anchor="middle" class="g-chip-s">一块小铁片</text>
          <line x1="438" y1="145" x2="502" y2="145" class="g-arrow" marker-end="url(#ga)"/>
          <circle cx="560" cy="145" r="38" fill="#fbf0e3" stroke="#c9782e" stroke-width="2"/>
          <text x="560" y="155" text-anchor="middle" class="g-bulb">💡</text>
          <text x="560" y="215" text-anchor="middle" class="g-cap">屏幕上的答案</text>
        </svg>`,
      body: `你写过 ${code('int c = a + b;')} 吧？<br>按下运行，屏幕上就出现答案。<br><br>但中间发生了什么——电脑到底怎么"算"的——你从来没看见过。<br><b>今天让你亲眼看见。</b>`,
      cta: '开始走一遍 →',
    },
    {
      kicker: '第 1 步 / 共 7 步',
      title: '先看你会写的这 3 行',
      sub: '就用最简单的例子',
      visual: `
        <svg viewBox="0 0 720 240" class="g-svg">
          <rect x="70" y="30" width="580" height="180" rx="14" fill="#fff" stroke="#d9e3dc" stroke-width="2"/>
          <circle cx="96" cy="56" r="6" fill="#e7b3a6"/><circle cx="116" cy="56" r="6" fill="#e8d9a6"/><circle cx="136" cy="56" r="6" fill="#a9d4bb"/>
          <text x="104" y="110" class="g-code big">int a = 3;</text>
          <text x="104" y="150" class="g-code big">int b = 3;</text>
          <text x="104" y="190" class="g-code big">int c = a + b;</text>
          <g transform="translate(470,150)">
            <rect x="0" y="-30" width="160" height="58" rx="12" fill="#fbf0e3" stroke="#c9782e" stroke-width="1.5"/>
            <text x="80" y="-6" text-anchor="middle" class="g-bub">电脑：这些字母</text>
            <text x="80" y="14" text-anchor="middle" class="g-bub">我一个都不认识…</text>
          </g>
        </svg>`,
      body: `很简单对吧。<br><br>但有个大问题：电脑<b>不认识</b> ${code('int')}、${code('a')}、${code('b')} 这些字母。<br>它只认识电的开和关。<br><br>所以，得先<b>翻译</b>。`,
      cta: '翻译的第一步 →',
    },
    {
      kicker: '第 2 步 / 共 7 步',
      title: '先翻译成一张张"小纸条"',
      sub: '每张纸条只写一件小事',
      visual: `
        <svg viewBox="0 0 720 260" class="g-svg">
          ${[['记住 3','t0 ← 3',60],['再记住 3','t1 ← 3',270],['把它们加起来','t2 ← t0 + t1',480]].map(([big,small,x])=>`
            <g transform="translate(${x},40)">
              <rect x="0" y="0" width="170" height="150" rx="10" fill="#fffdf6" stroke="#d8cfae" stroke-width="2"/>
              <rect x="0" y="0" width="170" height="26" rx="10" fill="#f4ecd1"/>
              <text x="85" y="18" text-anchor="middle" class="g-note-t">小纸条</text>
              <text x="85" y="78" text-anchor="middle" class="g-note-b">${big}</text>
              <text x="85" y="115" text-anchor="middle" class="g-note-s">${small}</text>
            </g>`).join('')}
          <text x="360" y="235" text-anchor="middle" class="g-cap">一张纸条 = 一条"指令"</text>
        </svg>`,
      body: `有人把你的代码，翻译成一张张小纸条。<br><br>每张纸条只写一件最简单的事：<br>"记住 3"、"再记住 3"、"把这两个数加起来"。<br><br>这些小纸条，专业名字叫 <b>指令</b>。`,
      cta: '还没完，再翻译一次 →',
    },
    {
      kicker: '第 3 步 / 共 7 步',
      title: '机器只认"开"和"关"',
      sub: '于是纸条变成了一排开关',
      visual: `
        <svg viewBox="0 0 720 250" class="g-svg">
          <text x="360" y="35" text-anchor="middle" class="g-cap">32 个小开关排成一排 = 一条指令</text>
          ${Array.from({length:32},(_,i)=>{
            const on=[0,3,5,7,11,12,15,20,25,29].includes(i);
            return `<rect x="${40+i*20}" y="80" width="16" height="54" rx="4" fill="${on?'#1f6f5c':'#e3e9e4'}"/>
                    <text x="${48+i*20}" y="158" text-anchor="middle" class="g-bit" fill="${on?'#1f6f5c':'#9aa59e'}">${on?1:0}</text>`;
          }).join('')}
          <text x="360" y="205" text-anchor="middle" class="g-cap">开 = 1　　关 = 0</text>
          <text x="360" y="232" text-anchor="middle" class="g-note-s">这排 0 和 1，专业名字叫"机器码"</text>
        </svg>`,
      body: `纸条上还是字啊，机器看不懂。<br><br>于是再翻译一次：变成一排开关。<br>开关<b>开</b>记作 ${code('1')}，<b>关</b>记作 ${code('0')}。<br>32 个开关排成一排，就是一条 <b>机器码</b>。<br><br>只有到这一步，硬件才真的能"看懂"。`,
      cta: '那谁来算数？ →',
    },
    {
      kicker: '第 4 步 / 共 7 步',
      title: 'CPU 里有个"算数小盒子"',
      sub: '你就当它是个计算器',
      visual: `
        <svg viewBox="0 0 720 280" class="g-svg">
          <circle cx="120" cy="120" r="46" fill="#e7f0ec" stroke="#1f6f5c" stroke-width="2"/>
          <text x="120" y="132" text-anchor="middle" class="g-num">3</text>
          <circle cx="120" cy="220" r="46" fill="#e7f0ec" stroke="#1f6f5c" stroke-width="2"/>
          <text x="120" y="232" text-anchor="middle" class="g-num">3</text>
          <line x1="170" y1="120" x2="270" y2="150" class="g-arrow"/>
          <line x1="170" y1="220" x2="270" y2="190" class="g-arrow"/>
          <rect x="276" y="110" width="180" height="120" rx="16" fill="#1f6f5c"/>
          <text x="366" y="158" text-anchor="middle" class="g-chip">算数小盒子</text>
          <text x="366" y="190" text-anchor="middle" class="g-chip-s">专业名字：ALU</text>
          <line x1="464" y1="170" x2="540" y2="170" class="g-arrow"/>
          <circle cx="600" cy="170" r="52" fill="#fbf0e3" stroke="#c9782e" stroke-width="2"/>
          <text x="600" y="184" text-anchor="middle" class="g-result">6</text>
        </svg>`,
      body: `CPU 里有个专门算数的盒子。<br>你把 ${code('3')} 和 ${code('3')} 丢进去，它吐出 ${code('6')}。<br><br>加法、减法、比较大小，都是它在做。<br>它的专业名字叫 <b>ALU</b>——但你记住"算数小盒子"就够了。`,
      cta: '算完的数放哪？ →',
    },
    {
      kicker: '第 5 步 / 共 7 步',
      title: '算出来的数，放哪儿？',
      sub: '手边的便签，和远处的仓库',
      visual: `
        <svg viewBox="0 0 720 280" class="g-svg">
          <rect x="40" y="40" width="300" height="200" rx="14" fill="#fff" stroke="#c9d9d0" stroke-width="2"/>
          <text x="190" y="72" text-anchor="middle" class="g-cap">手边的便签</text>
          <text x="190" y="94" text-anchor="middle" class="g-note-s">专业名字：寄存器</text>
          ${['t0  3','t1  3','t2  6','t3   '].map((v,i)=>`
            <rect x="${78+(i%2)*130}" y="${120+Math.floor(i/2)*52}" width="110" height="42" rx="7" fill="#e7f0ec" stroke="#9dc4b5"/>
            <text x="${133+(i%2)*130}" y="${147+Math.floor(i/2)*52}" text-anchor="middle" class="g-code">${v}</text>`).join('')}
          <rect x="380" y="40" width="300" height="200" rx="14" fill="#fff" stroke="#e2d6be" stroke-width="2"/>
          <text x="530" y="72" text-anchor="middle" class="g-cap">远处的大仓库</text>
          <text x="530" y="94" text-anchor="middle" class="g-note-s">专业名字：内存</text>
          ${[0,1,2].map(r=>[0,1,2,3,4].map(c=>`
            <rect x="${418+c*50}" y="${120+r*36}" width="42" height="28" rx="4" fill="#f4ece0" stroke="#ddcfb6"/>
          `).join('')).join('')}
          <text x="530" y="232" text-anchor="middle" class="g-note-s">地方多，但跑一趟慢</text>
        </svg>`,
      body: `CPU 手边有几张<b>便签</b>（寄存器），写上去飞快，但只有 32 张。<br><br>远处还有个<b>大仓库</b>（内存），能放很多东西，但跑一趟很慢。<br><br>所以：常用的数放便签，不常用的放仓库。`,
      cta: '最后，放慢看一遍 →',
    },
    {
      kicker: '第 6 步 / 共 7 步',
      title: '把过程放慢，一张张看',
      sub: '一条指令其实分 5 小步',
      visual: `
        <svg viewBox="0 0 720 260" class="g-svg">
          ${[
            ['①','去拿纸条','从"说明书"取回一条指令','📖'],
            ['②','看懂它','认出这是"加起来"','👷'],
            ['③','算一算','3 + 3 = 6','🧮'],
            ['④','要跑仓库吗','这题不用，歇一拍','🏬'],
            ['⑤','写回便签','把 6 写到 t2 上','✍️'],
          ].map(([n,t,s,ic],i)=>`
            <g transform="translate(${18+i*142},40)">
              <rect x="0" y="0" width="128" height="170" rx="12" fill="#fff" stroke="${i===2?'#c9782e':'#d9e3dc'}" stroke-width="${i===2?2.5:1.5}"/>
              <text x="64" y="30" text-anchor="middle" class="g-num-emoji">${ic}</text>
              <text x="64" y="72" text-anchor="middle" class="g-step-t">${t}</text>
              <text x="64" y="108" text-anchor="middle" class="g-step-s">${s.slice(0,8)}</text>
              <text x="64" y="128" text-anchor="middle" class="g-step-s">${s.slice(8)}</text>
              <text x="64" y="156" text-anchor="middle" class="g-note-s">${n}</text>
            </g>`).join('')}
        </svg>`,
      body: `一条指令分 5 小步，快到你眨眼看不清。<br><br>我们把它<b>放慢 5 倍</b>，你就能一步步看清楚：<br>拿纸条 → 看懂 → 算 → 看要不要去仓库 → 写回便签。<br><br>专业名字是 ${code('IF / ID / EX / MEM / WB')}——但你只要记住这 5 张图。`,
      cta: '我去看动画 →',
    },
    {
      kicker: '完成',
      title: '你刚才看懂的，就是计算机在执行代码',
      sub: '就这么简单',
      visual: `
        <svg viewBox="0 0 720 200" class="g-svg">
          ${[['你写的代码','📝'],['小纸条','🗒️'],['0 和 1','🔢'],['算数盒子','🧮'],['写回便签','✍️']].map(([t,ic],i)=>`
            <g transform="translate(${20+i*142},50)">
              <circle cx="60" cy="50" r="42" fill="#e7f0ec" stroke="#1f6f5c" stroke-width="1.5"/>
              <text x="60" y="62" text-anchor="middle" class="g-num-emoji">${ic}</text>
              <text x="60" y="120" text-anchor="middle" class="g-cap">${t}</text>
              ${i<4?`<text x="132" y="58" class="g-arrow-txt">→</text>`:''}
            </g>`).join('')}
        </svg>`,
      body: `代码 → 纸条 → 0 和 1 → 算数 → 存结果。<br><br>没有别的了，就这么回事。<br>这里用的是 <b>RISC-V RV32I</b> 指令集；想学 STM32 / 51 的 GPIO、PWM、中断，请走独立的「嵌入式路线」。<br>现在先去看 RV32I 的动态演示，亲手一拍一拍点着玩。`,
      cta: '进入 RV32I 实验室 →',
    },
  ];

  const API = { steps };
  root.GUIDE = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
