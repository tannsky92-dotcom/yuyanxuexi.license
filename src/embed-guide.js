/* =========================================================================
 * embed-guide.js —— 零基础学嵌入式（引导模式，与 guide.js 同风格）
 * 从身边电器切入 → 单片机 → 51 / STM32 → GPIO → 点灯 → 算法调控 → 闭环
 * 原则：一次只讲一件事；先讲人话，再给专业名字；多用生活比喻。
 * ========================================================================= */
(function (root) {
  'use strict';

  const code = (s) => `<code>${s}</code>`;

  const steps = [
    {
      kicker: '嵌入式 MCU 路线 · 开场',
      title: '你身边，藏着好几台"小电脑"',
      sub: '51（8051）与 STM32（ARM Cortex-M）· 5 分钟认识嵌入式 · 不需要任何基础',
      visual: `
        <svg viewBox="0 0 720 250" class="e-svg">
          ${[
            ['微波炉','🍲','加热几分钟就停'],
            ['洗衣机','🌀','洗完自己甩干'],
            ['空调','❄️','冷了就停、热了再开'],
            ['电动牙刷','🪥','震两分钟自动停'],
          ].map(([name,ic,desc],i)=>`
            <g transform="translate(${20+i*176},30)">
              <rect x="0" y="0" width="160" height="180" rx="16" fill="#fff" stroke="#d9e3dc" stroke-width="2"/>
              <text x="80" y="62" text-anchor="middle" class="e-emoji">${ic}</text>
              <text x="80" y="108" text-anchor="middle" class="e-t">${name}</text>
              <text x="80" y="142" text-anchor="middle" class="e-s">${desc.slice(0,7)}</text>
              <text x="80" y="162" text-anchor="middle" class="e-s">${desc.slice(7)}</text>
            </g>`).join('')}
          <text x="360" y="238" text-anchor="middle" class="e-cap">它们里面，都有一台专心干活的小电脑</text>
        </svg>`,
      body: `这些东西里，都藏着一台小电脑。<br>它不刷视频、不聊微信，只专心做一件事：<b>控制这台机器</b>。<br><br>这种"藏在设备里、专门干一件事的电脑"，就叫 <b>嵌入式</b>。`,
      cta: '那台小电脑长什么样？ →',
    },
    {
      kicker: '第 1 步 / 共 10 步',
      title: '把一台电脑，压缩进一块小芯片',
      sub: '这就叫"单片机"',
      visual: `
        <svg viewBox="0 0 720 260" class="e-svg">
          <g transform="translate(60,45)">
            <rect x="0" y="0" width="230" height="160" rx="12" fill="#eef4f0" stroke="#c9d9d0" stroke-width="2"/>
            <rect x="30" y="25" width="170" height="34" rx="6" fill="#fff" stroke="#b9cec2"/>
            <text x="115" y="47" text-anchor="middle" class="e-s">CPU（大脑）</text>
            <rect x="30" y="72" width="78" height="62" rx="6" fill="#fff" stroke="#b9cec2"/>
            <text x="69" y="108" text-anchor="middle" class="e-s">内存</text>
            <rect x="122" y="72" width="78" height="62" rx="6" fill="#fff" stroke="#b9cec2"/>
            <text x="161" y="108" text-anchor="middle" class="e-s">各种接口</text>
            <text x="115" y="182" text-anchor="middle" class="e-cap">一整台电脑：占一张桌子</text>
          </g>
          <text x="350" y="130" text-anchor="middle" class="e-arrow-txt">压缩 →</text>
          <g transform="translate(430,70)">
            <rect x="0" y="0" width="150" height="110" rx="12" fill="#1f6f5c"/>
            <text x="75" y="52" text-anchor="middle" class="e-chip-t">单片机</text>
            <text x="75" y="78" text-anchor="middle" class="e-chip-s">指甲盖大小</text>
            ${[0,1,2,3,4,5].map(i=>`<rect x="${12+i*24}" y="-14" width="12" height="14" fill="#c9a24a"/><rect x="${12+i*24}" y="110" width="12" height="14" fill="#c9a24a"/>`).join('')}
            <text x="75" y="150" text-anchor="middle" class="e-cap">大脑+内存+接口，全在一块</text>
          </g>
        </svg>`,
      body: `普通电脑的 CPU、内存、各种接口，是分开的好几块。<br><br><b>单片机</b>把它们全塞进一块指甲盖大的芯片：有大脑、有记忆、还能直接连外面的电路。<br><br>一块几块钱，就能让一盏灯、一个电机听话。`,
      cta: '它有很多型号，先认识两个 →',
    },
    {
      kicker: '第 2 步 / 共 10 步 · 嵌入式路线',
      title: '51 与 STM32：两套不同的芯片体系',
      sub: '经典 8051 体系 vs ARM Cortex-M 内核',
      visual: `
        <svg viewBox="0 0 720 240" class="e-svg">
          <g transform="translate(70,35)">
            <rect x="0" y="0" width="260" height="170" rx="14" fill="#fffdf6" stroke="#d8cfae" stroke-width="2"/>
            <text x="130" y="38" text-anchor="middle" class="e-t">51 单片机</text>
            <text x="130" y="66" text-anchor="middle" class="e-s">经典 8051 体系 · 8 位</text>
            <text x="30" y="100" class="e-s">✓ 结构最简单，适合第一次摸</text>
            <text x="30" y="128" class="e-s">✓ 指令集：8051</text>
            <text x="30" y="156" class="e-s">△ 速度慢、功能少</text>
          </g>
          <g transform="translate(390,35)">
            <rect x="0" y="0" width="260" height="170" rx="14" fill="#f3faf6" stroke="#a9cdb9" stroke-width="2"/>
            <text x="130" y="38" text-anchor="middle" class="e-t">STM32</text>
            <text x="130" y="66" text-anchor="middle" class="e-s">ST 出品 · 内核为 ARM Cortex-M</text>
            <text x="30" y="100" class="e-s">✓ 快、省电、接口多（32 位）</text>
            <text x="30" y="128" class="e-s">✓ 指令集：ARM Thumb</text>
            <text x="30" y="156" class="e-s">△ 一开始配置稍复杂</text>
          </g>
        </svg>`,
      body: `<b>51 单片机</b>基于经典 <b>8051 体系</b>，像学车先开教练车：慢、简单、资料多，适合第一次摸硬件。<br><br>
        <b>STM32</b>是意法半导体（ST）的<b>微控制器产品系列</b>，内部采用 <b>ARM Cortex-M 内核</b>，执行 ARM Thumb 指令，像家用车：快、省电、接口多。<br><br>
        <b>注意分清层次：</b>8051 与 ARM Cortex-M 是两套不同的处理器体系，STM32 只是用 Cortex-M 做的芯片系列；它们都<b>不执行 RV32I</b>。RV32I 属于 RISC-V 指令集路线，和本路线相互独立。`,
      cta: '那它怎么"碰"到真实电路？ →',
    },
    {
      kicker: '第 3 步 / 共 10 步',
      title: '芯片两边的小脚，就是它的"手"',
      sub: '专业名字：GPIO 引脚',
      visual: `
        <svg viewBox="0 0 720 270" class="e-svg">
          <rect x="270" y="45" width="180" height="170" rx="14" fill="#1f6f5c"/>
          <text x="360" y="130" text-anchor="middle" class="e-chip-t">芯片</text>
          ${[0,1,2,3,4].map(i=>`
            <rect x="${290+i*32}" y="20" width="18" height="25" fill="#c9a24a"/>
            <circle cx="${299+i*32}" cy="18" r="5" fill="${i<2?'#c9782e':'#c9d2cb'}"/>
            <text x="${299+i*32}" y="248" text-anchor="middle" class="e-s">${i<2?'输出':'输入'}</text>
          `).join('')}
          <line x1="600" y1="80" x2="470" y2="80" class="e-arrow"/>
          <text x="610" y="86" class="e-cap">当"手"：去开灯、转电机</text>
          <line x1="600" y1="180" x2="470" y2="180" class="e-arrow"/>
          <text x="610" y="186" class="e-cap">当"眼"：读按钮、读温度</text>
        </svg>`,
      body: `芯片两边那些小金属脚，是它和外界打交道的唯一通道。<br><br>每根脚可以当<b>手</b>（输出：去开灯、转电机），也可以当<b>眼</b>（输入：读按钮、读温度）。<br><br>脚上电压<b>高</b>（比如 3.3V）≈ "开"，电压<b>低</b>（0V）≈ "关"。就像墙上的开关。这些脚叫 <b>GPIO</b>。`,
      cta: '第一件事：点亮一盏灯 →',
    },
    {
      kicker: '第 4 步 / 共 10 步',
      title: '第一个实验：点亮一盏 LED',
      sub: '嵌入式的 "Hello World"',
      visual: `
        <svg viewBox="0 0 720 250" class="e-svg">
          <rect x="40" y="80" width="150" height="90" rx="12" fill="#1f6f5c"/>
          <text x="115" y="125" text-anchor="middle" class="e-chip-t">芯片</text>
          <text x="115" y="150" text-anchor="middle" class="e-chip-s">某根 GPIO</text>
          <line x1="190" y1="125" x2="270" y2="125" class="e-arrow"/>
          <rect x="275" y="112" width="60" height="26" rx="5" fill="#fff" stroke="#b9cec2"/>
          <text x="305" y="130" text-anchor="middle" class="e-s">电阻</text>
          <line x1="335" y1="125" x2="400" y2="125" class="e-arrow"/>
          <circle cx="440" cy="125" r="30" fill="#fff5cf" stroke="#d8a93c" stroke-width="2"/>
          <text x="440" y="138" text-anchor="middle" class="e-emoji sm">💡</text>
          <line x1="470" y1="125" x2="560" y2="125" class="e-arrow"/>
          <text x="600" y="130" text-anchor="middle" class="e-cap">接地</text>
          <text x="360" y="215" text-anchor="middle" class="e-code-lg">代码：把那根脚设为"高" → 电流流过 → 灯亮</text>
        </svg>`,
      body: `把 GPIO 设为<b>高电平</b>，电流从芯片流出、经过电阻、穿过 LED、流回地，灯就亮了。<br><br>代码简单到只有一句（以 STM32 为例）：${code('HAL_GPIO_WritePin(GPIOA, GPIO_PIN_5, GPIO_PIN_SET);')}<br><br>看懂这一句，你就已经"用程序控制硬件"了。`,
      cta: '只会亮不够，让它闪 →',
    },
    {
      kicker: '第 5 步 / 共 10 步',
      title: '用"算法"调控：让灯闪起来',
      sub: '算法 = 如果…就… 的规则',
      visual: `
        <svg viewBox="0 0 720 250" class="e-svg">
          <text x="360" y="34" text-anchor="middle" class="e-cap">时间轴 →</text>
          ${Array.from({length:10},(_,i)=>{
            const on=i%2===0;
            return `<g transform="translate(${60+i*60},60)">
              <rect x="0" y="0" width="50" height="70" rx="6" fill="${on?'#fff2c9':'#eef1ee'}" stroke="${on?'#d8a93c':'#d5dbd5'}"/>
              <text x="25" y="32" text-anchor="middle" class="e-emoji sm">${on?'💡':'○'}</text>
              <text x="25" y="58" text-anchor="middle" class="e-s">${on?'亮':'灭'}</text>
              <text x="25" y="92" text-anchor="middle" class="e-s">${i*0.5}s</text>
            </g>`;
          }).join('')}
          <text x="360" y="190" text-anchor="middle" class="e-code-lg">循环 { 亮 0.5 秒 → 灭 0.5 秒 → 重复 }</text>
          <text x="360" y="222" text-anchor="middle" class="e-cap">这就是"算法"：一套决定什么时候开、开多久的规则</text>
        </svg>`,
      body: `灯亮起来只是第一步。<br><br>要它闪，就得给它一套规则：<b>亮半秒、灭半秒、一直重复</b>。<br><br>这套"什么时候开、开多久"的规则，就是<b>算法</b>。在代码里就是 ${code('循环')} 加 ${code('延时')}。自动洗衣机、红绿灯，靠的都是这种简单规则。`,
      cta: '还能更细：调亮度 →',
    },
    {
      kicker: '第 6 步 / 共 10 步',
      title: '快速开关，就能"调亮度"',
      sub: '专业名字：PWM',
      visual: `
        <svg viewBox="0 0 720 260" class="e-svg">
          <text x="190" y="40" text-anchor="middle" class="e-t">开得久 → 更亮</text>
          <text x="530" y="40" text-anchor="middle" class="e-t">开得短 → 更暗</text>
          ${[0,1].map((g,gi)=>`
            <g transform="translate(${70+gi*340},60)">
              <rect x="0" y="0" width="260" height="90" rx="8" fill="#f7faf8" stroke="#d9e3dc"/>
              ${Array.from({length:8},(_,i)=>{
                const on=i<(gi===0?6:2);
                return `<rect x="${8+i*31}" y="8" width="26" height="74" rx="3" fill="${on?'#1f6f5c':'#e3e9e4'}"/>`;
              }).join('')}
              <text x="130" y="120" text-anchor="middle" class="e-s">${gi===0?'亮的占比 75%':'亮的占比 25%'}</text>
              <circle cx="130" cy="170" r="28" fill="${gi===0?'#fff0b8':'#fbf4dc'}" stroke="#d8a93c"/>
              <text x="130" y="180" text-anchor="middle" class="e-emoji sm">${gi===0?'💡':'🌑'}</text>
            </g>`).join('')}
          <text x="360" y="252" text-anchor="middle" class="e-cap">人眼反应慢，快速闪烁就看成"半亮"——这叫 PWM 调光</text>
        </svg>`,
      body: `灯只有"开"和"关"两档，怎么调出中间亮度？<br><br>诀窍：<b>飞快地反复开关</b>。开的时间占比越多，看起来就越亮。<br><br>这叫 <b>PWM</b>。调光、调电机转速、舵机角度，全靠它。就像水龙头一会儿开一会儿关，水流看起来就变小了。`,
      cta: '还有更聪明的：会"打断" →',
    },
    {
      kicker: '第 7 步 / 共 10 步',
      title: '有急事，就先放下手头的活',
      sub: '专业名字：中断',
      visual: `
        <svg viewBox="0 0 720 260" class="e-svg">
          ${[
            ['① 正常干活','📖','一直数数：1、2、3…'],
            ['② 门铃响了','🔔','有人按了按钮'],
            ['③ 立刻去处理','🏃','放下书，先开门'],
            ['④ 回来接着干','📖','从刚才数到的地方继续'],
          ].map(([t,ic,d],i)=>`
            <g transform="translate(${18+i*176},45)">
              <rect x="0" y="0" width="160" height="160" rx="14" fill="${i===1?'#fbf0e3':'#fff'}" stroke="${i===1?'#c9782e':'#d9e3dc'}" stroke-width="2"/>
              <text x="80" y="52" text-anchor="middle" class="e-emoji">${ic}</text>
              <text x="80" y="92" text-anchor="middle" class="e-t sm">${t}</text>
              <text x="80" y="124" text-anchor="middle" class="e-s">${d.slice(0,7)}</text>
              <text x="80" y="144" text-anchor="middle" class="e-s">${d.slice(7)}</text>
            </g>`).join('')}
          <text x="360" y="244" text-anchor="middle" class="e-cap">不用一直傻等按钮，有事它会"叫"你 —— 这叫中断</text>
        </svg>`,
      body: `如果程序一直傻等按钮按下，就什么别的都干不了。<br><br><b>中断</b>就像门铃：你在看书，铃响了就放下书去开门，回来接着看。<br><br>这样芯片平时能干别的，急事来了立刻响应。按键、定时器到点、收到数据，都用中断。这是嵌入式最灵魂的机制。`,
      cta: '让它能"感知"世界 →',
    },
    {
      kicker: '第 8 步 / 共 10 步',
      title: '让芯片"感知"温度、光线、声音',
      sub: '传感器 + 模数转换',
      visual: `
        <svg viewBox="0 0 720 250" class="e-svg">
          <g transform="translate(50,55)">
            <rect x="0" y="0" width="170" height="130" rx="12" fill="#fff" stroke="#d9e3dc" stroke-width="2"/>
            <text x="85" y="46" text-anchor="middle" class="e-emoji">🌡️</text>
            <text x="85" y="82" text-anchor="middle" class="e-t sm">温度传感器</text>
            <text x="85" y="112" text-anchor="middle" class="e-s">给出连续电压</text>
          </g>
          <text x="265" y="130" text-anchor="middle" class="e-arrow-txt">→</text>
          <g transform="translate(295,55)">
            <rect x="0" y="0" width="150" height="130" rx="12" fill="#e7f0ec" stroke="#1f6f5c" stroke-width="2"/>
            <text x="75" y="46" text-anchor="middle" class="e-emoji">🔢</text>
            <text x="75" y="82" text-anchor="middle" class="e-t sm">转换成数字</text>
            <text x="75" y="112" text-anchor="middle" class="e-s">25℃ → 250</text>
          </g>
          <text x="490" y="130" text-anchor="middle" class="e-arrow-txt">→</text>
          <g transform="translate(520,55)">
            <rect x="0" y="0" width="160" height="130" rx="12" fill="#1f6f5c"/>
            <text x="80" y="55" text-anchor="middle" class="e-chip-t">芯片判断</text>
            <text x="80" y="90" text-anchor="middle" class="e-chip-s">太热了？开风扇</text>
          </g>
          <text x="360" y="222" text-anchor="middle" class="e-cap">把连续变化的电压变成数字，这一步叫 ADC</text>
        </svg>`,
      body: `传感器给的是<b>连续变化</b>的电压（比如温度一点点升高），但芯片只会算数字。<br><br>所以要先把电压<b>翻译成数字</b>（25℃ → 250），这步叫 <b>ADC</b>。<br><br>拿到数字后，算法就能判断："超过 28 度就开风扇"。芯片于是从"只会执行"变成"能看情况做事"。`,
      cta: '把前面全串起来 →',
    },
    {
      kicker: '第 9 步 / 共 10 步',
      title: '完整闭环：一个"智能小风扇"',
      sub: '这就是算法调控硬件',
      visual: `
        <svg viewBox="0 0 720 280" class="e-svg">
          <g transform="translate(40,70)">
            <rect x="0" y="0" width="150" height="120" rx="12" fill="#fff" stroke="#d9e3dc" stroke-width="2"/>
            <text x="75" y="46" text-anchor="middle" class="e-emoji">🌡️</text>
            <text x="75" y="86" text-anchor="middle" class="e-t sm">读温度</text>
            <text x="75" y="110" text-anchor="middle" class="e-s">现在是 30℃</text>
          </g>
          <text x="230" y="140" text-anchor="middle" class="e-arrow-txt">→</text>
          <g transform="translate(270,70)">
            <rect x="0" y="0" width="180" height="120" rx="12" fill="#e7f0ec" stroke="#1f6f5c" stroke-width="2"/>
            <text x="90" y="40" text-anchor="middle" class="e-t sm">算法判断</text>
            <text x="90" y="72" text-anchor="middle" class="e-s">超过 28℃？</text>
            <text x="90" y="100" text-anchor="middle" class="e-s">是 → 转快些</text>
          </g>
          <text x="490" y="140" text-anchor="middle" class="e-arrow-txt">→</text>
          <g transform="translate(530,70)">
            <rect x="0" y="0" width="150" height="120" rx="12" fill="#fff" stroke="#d9e3dc" stroke-width="2"/>
            <text x="75" y="46" text-anchor="middle" class="e-emoji">🌀</text>
            <text x="75" y="86" text-anchor="middle" class="e-t sm">PWM 调速</text>
            <text x="75" y="110" text-anchor="middle" class="e-s">凉快了就转慢</text>
          </g>
          <path d="M605 200 Q360 260 115 200" fill="none" stroke="#c9782e" stroke-width="2" stroke-dasharray="6 4"/>
          <text x="360" y="248" text-anchor="middle" class="e-cap">凉下来后温度又被读回去 → 形成"反馈闭环"</text>
        </svg>`,
      body: `把前面全串起来：<br><b>读温度 → 算法判断 → 调风扇转速 → 温度变了再读 → 再调</b>。<br><br>这就是"算法调控硬件"的完整闭环，也是所有自动控制的本质。<br>空调恒温、无人机悬停、3D 打印，都是这个套路——只不过变量更多、算法更精细。`,
      cta: '我亲手试一试 →',
    },
    {
      kicker: '完成',
      title: '你已经懂嵌入式了',
      sub: '就这套思路',
      visual: `
        <svg viewBox="0 0 720 200" class="e-svg">
          ${[['读传感器','🌡️'],['算法判断','🧠'],['控制引脚','🔌'],['驱动硬件','🌀'],['再看结果','👀']].map(([t,ic],i)=>`
            <g transform="translate(${16+i*142},45)">
              <circle cx="60" cy="50" r="42" fill="#e7f0ec" stroke="#1f6f5c" stroke-width="1.5"/>
              <text x="60" y="62" text-anchor="middle" class="e-emoji">${ic}</text>
              <text x="60" y="120" text-anchor="middle" class="e-cap">${t}</text>
              ${i<4?`<text x="132" y="58" class="e-arrow-txt">→</text>`:''}
            </g>`).join('')}
        </svg>`,
      body: `别的都是细节：<b>读 → 想 → 做 → 再看</b>，一直转下去。<br><br>51（8051）还是 STM32（ARM Cortex-M），只是这台"小电脑"用的体系不同、脚多不多；本路线聚焦外设控制，不涉及 RV32I 指令。<br>现在去实验台，亲手点灯、调光、让风扇自己转起来。`,
      cta: '进入嵌入式实验台 →',
    },
  ];

  const API = { steps };
  root.EMBED_GUIDE = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
