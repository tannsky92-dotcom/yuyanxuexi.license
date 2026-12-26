/* =========================================================================
 * courses.js —— 零基础教学系统：术语双解释 + 六段式课程
 * 每个术语同时给出「专业解释」与「通俗解释」；
 * 每门课按 知识讲解 → 图片/动画 → 代码示例 → 交互操作 → 练习 → 总结 推进。
 * ========================================================================= */
(function (root) {
  'use strict';

  const TERMS = [
    { name: 'CPU', group: '计算机基础', pro: '中央处理器（Central Processing Unit），按指令集取指、译码、执行并控制整机协调工作的核心部件。', plain: ' CPU 是电脑的「领班」：它按工单本一条条领任务，自己算，也指挥仓库和公路配合。', example: '执行 add t0, t1, t2 时，由 CPU 完成取指、译码、运算与写回。' },
    { name: '寄存器', group: '计算机基础', pro: 'CPU 内部用于存放操作数、地址或控制信息的高速存储单元，访问速度最快、容量最小。', plain: 'CPU 手边的小抽屉，执行任务时随手拿、随手放，比去大仓库（内存）快得多。', example: 'RV32I 有 32 个通用寄存器 x0–x31；STM32 也有 R0–R12、SP、LR、PC。' },
    { name: '内存', group: '计算机基础', pro: '按字节编址的易失性存储器，CPU 通过地址总线读写指令与数据，断电后内容丢失。', plain: '一排带门牌号的大储物柜，CPU 按门牌号（地址）存取东西。', example: 'STM32F103C8T6 有 20 KB SRAM，RV32I 教学机用 128 字节字地址内存。' },
    { name: '总线', group: '计算机基础', pro: '在 CPU、存储器与外设之间传输地址、数据和控制信息的公共信号线集合。', plain: '连接各个房间的公路：有的车道送地址，有的车道送货，有的车道喊「开始」。', example: '地址总线决定去哪个门牌号，数据总线负责搬运 0 和 1。' },
    { name: 'ALU', group: '计算机基础', pro: '算术逻辑单元（Arithmetic Logic Unit），执行加、减、与、或、移位等整数运算的组合逻辑电路。', plain: 'CPU 里的「算数小盒子」，只管把送来的两个数按规则算出结果。', example: 'ADD 指令让 ALU 做加法；CMP 类操作让 ALU 做减法并产生标志。' },
    { name: 'PC', group: '计算机基础', pro: '程序计数器（Program Counter），保存下一条待取指令地址的专用寄存器。', plain: '领班手里的「工单页码」，看完一页就翻到下一页。', example: 'RV32I 每条指令 4 字节，顺序执行时 PC 每次 +4。' },
    { name: '指令', group: '汇编与机器语言', pro: '规定 CPU 执行某种操作及操作数的二进制编码，是指令集架构的最小可执行单位。', plain: '写给 CPU 看的一张工单：干什么、拿谁的数、结果放哪。', example: 'add t0, t1, t2 是汇编写法，对应 32 位机器码 0x007332B3。' },
    { name: '机器码', group: '汇编与机器语言', pro: '由 0 和 1 组成、可被目标指令集直接译码执行的指令二进制表示。', plain: 'CPU 真正能读懂的「数字暗号」，人读起来费劲，机器一眼就明白。', example: 'addi t0, x0, 3 编码为 0x00300293。' },
    { name: '汇编语言', group: '汇编与机器语言', pro: '用助记符和寄存器名表示机器指令的低级编程语言，与特定指令集一一对应。', plain: '给 0 和 1 起了好记的外号，比如用 add 代替一串二进制。', example: 'RV32I 汇编与 ARM Thumb 汇编、8051 汇编互不通用。' },
    { name: '指令集架构 ISA', group: '汇编与机器语言', pro: 'Instruction Set Architecture，规定指令格式、寄存器、寻址方式与异常模型的规范，是软件与硬件的界面。', plain: '一份「通用语法说明书」：规定工单长什么样，不规定谁家工厂来造。', example: 'RV32I 是 RISC-V 的 ISA；ARM Thumb 是 Cortex-M 使用的 ISA。' },
    { name: '编译', group: 'C语言基础', pro: '把高级语言源程序翻译成目标平台可执行机器码或汇编的过程，通常包含词法、语法、语义分析与代码生成。', plain: '把人写的代码「翻译」成芯片听得懂的工单。', example: 'C 代码在 RV32I 与 STM32 上要分别用对应工具链编译，机器码不能互换。' },
    { name: '变量', group: 'C语言基础', pro: '由类型、名称和存储位置组成的程序实体，其值可在运行期间被读写。', plain: '贴了标签的储物盒，盒子里放的东西可以换。', example: 'int led = 1; 表示放整数的盒子，名字叫 led。' },
    { name: '函数', group: 'C语言基础', pro: '具有名称、参数列表与返回值的可复用代码单元，调用时建立独立栈帧。', plain: '一份写好步骤的「操作说明书」，需要时喊一声就能照着做一遍。', example: 'HAL_GPIO_WritePin(...) 就是 ST 官方写好的函数。' },
    { name: '数组', group: 'C语言基础', pro: '连续存储的同类型元素集合，通过下标与基址偏移访问每个元素。', plain: '一排连号储物柜，只要知道第一格编号，就能按序号找到任意一格。', example: 'int a[3]; 的 a[0]、a[1]、a[2] 在内存里紧挨着。' },
    { name: '流水线', group: 'CPU 工作原理', pro: '把指令执行拆成多个阶段并让不同指令重叠执行的技术，以提高吞吐率；冒险可能导致停顿或转发。', plain: '像洗衣服流水线：第一件在脱水时，第二件已经进洗衣机了，不必干等。', example: 'RV32I 教学模型展示 IF→ID→EX→MEM→WB 五阶段；本平台为逐拍教学演示，非真实并发核。' },
    { name: '数据通路', group: 'CPU 工作原理', pro: '指令执行过程中数据在各功能部件与寄存器之间流动的路径，由控制信号选择。', plain: '数据走的「路线图」：从便签出发，经过算数小盒子，再回到便签。', example: 'ADD 指令：读 rs1/rs2 → ALU 相加 → 写回 rd。' },
    { name: '微控制器 MCU', group: '嵌入式开发', pro: '把 CPU 内核、存储器与定时计数、GPIO、串口等外设集成在单颗芯片上的片上系统。', plain: '一台缩到指甲盖大小的「小电脑」，专门用来控制灯、电机、传感器。', example: 'STM32F103C8T6、AT89C51 都是 MCU。' },
    { name: 'ARM Cortex-M', group: '嵌入式开发', pro: 'Arm 公司设计的面向微控制器的 32 位 RISC 处理器内核系列，执行 ARM Thumb 指令集。', plain: '芯片内部负责「跑程序」的那颗心脏，由 Arm 设计、别的厂商拿来配外设做成芯片。', example: 'STM32F103C8T6 内部是 Cortex-M3 内核。' },
    { name: 'STM32', group: '嵌入式开发', pro: '意法半导体（ST）基于 ARM Cortex-M 内核推出的 32 位微控制器产品系列，集成 GPIO、TIM、ADC、USART 等外设。', plain: 'ST 家出的一整个系列「控制芯片」，内部心脏是 Cortex-M，能直接接灯和按钮。', example: 'STM32F103C8T6 是其中一款，64 KB Flash、20 KB SRAM、LQFP48 封装。' },
    { name: '51 单片机', group: '嵌入式开发', pro: '以 Intel 8051 体系为基础的经典 8 位微控制器家族，使用独立的 8051 指令集与 P0–P3 端口。', plain: '老牌 8 位小控制芯片，结构简单，常用来入门学「寄存器控制硬件」。', example: 'AT89C51、STC89C52 属于 51 系列，不执行 ARM 或 RV32I 指令。' },
    { name: 'GPIO', group: '嵌入式开发', pro: '通用输入输出（General Purpose Input/Output），可由程序配置为输入或输出并读取/驱动数字电平的芯片引脚。', plain: '芯片伸出来的可控制接口，既能「听」按钮，也能「指挥」灯亮灭。', example: 'Blue Pill 板载 LED 接 PC13，配置为推挽输出后写 0 点亮；PA5 默认为普通 GPIO。' },
    { name: '高电平 / 低电平', group: '嵌入式开发', pro: '数字电路中用两个电压范围表示逻辑 1 与逻辑 0；STM32 的 3.3 V 供电下约 3.3 V 为高、0 V 为低。', plain: '像水龙头开关：开（有电）记 1，关（没电）记 0。', example: 'Blue Pill 板载 LED 是低电平点亮：PC13 输出 0 时灯亮，输出 1 时灯灭。' },
    { name: 'HAL', group: '嵌入式开发', pro: '硬件抽象层（Hardware Abstraction Layer），ST 提供的外设驱动库，用统一函数封装寄存器操作。', plain: '芯片厂商送的「遥控器」，按一下按钮就替你去改复杂的寄存器。', example: 'HAL_GPIO_WritePin(GPIOA, GPIO_PIN_5, GPIO_PIN_SET) 实际修改 GPIOA_ODR 第 5 位。' },
    { name: '寄存器（外设）', group: '嵌入式开发', pro: '外设内部按地址映射的特殊功能寄存器（MMIO），读写这些地址即可配置硬件行为或读取状态。', plain: '芯片里每个外设面前的「控制面板」，往指定拨杆上拨，硬件就照着做。', example: 'GPIOC_ODR 地址 0x4001100C，第 13 位控制 PC13 输出电平。' },
    { name: '时钟使能', group: '嵌入式开发', pro: 'STM32 外设默认关闭时钟以省电，须先置位 RCC 对应使能位，外设寄存器才可被访问。', plain: '先给这个模块「通电开门」，不然写再多条指令它也不工作。', example: '使用 Blue Pill 板载 LED（PC13）前要调用 HAL_RCC_GPIOC_CLK_ENABLE()，即置位 RCC_APB2ENR 第 4 位。' },
    { name: '延时', group: '嵌入式开发', pro: '让程序等待指定时间，常由 SysTick 定时器计数实现，用于闪烁、时序配合等。', plain: '「等一拍再动」，让灯亮够 500 毫秒再熄灭。', example: 'HAL_Delay(500) 期间 CPU 不执行下一条语句，但定时器仍在计数。' },
    { name: '定时器', group: '嵌入式开发', pro: '按时钟脉冲递增/递减计数的外设，可产生精确时间基准、周期中断或 PWM 波形。', plain: '芯片自带的秒表，数到设定值就「叮」一下提醒程序。', example: 'TIM2 的 PSC 分频、ARR 重装、CNT 当前计数值共同决定周期。' },
    { name: 'PWM', group: '嵌入式开发', pro: '脉冲宽度调制，通过周期性方波中高电平所占比例（占空比）等效调节平均电压或功率。', plain: '快速反复开关灯，开得久一点就显得亮，开得短一点就显得暗。', example: 'TIM2_CH1 占空比 30% 时，LED 平均亮度约为全额的 30%。' },
    { name: '中断', group: '嵌入式开发', pro: '外设事件打断当前主程序、转去执行中断服务函数，处理完再返回原执行点的机制。', plain: '正在看书时门铃响了，先去开门，回来接着看刚才那一行。', example: '按键触发外部中断 EXTI0，立刻执行回调而不是一直傻等。' },
    { name: 'UART', group: '嵌入式开发', pro: '通用异步收发传输器，以约定波特率按帧发送/接收串行数据，常用于与电脑通信。', plain: '芯片和电脑之间拉的一根「电报线」，一个比特一个比特地报消息。', example: 'STM32F103C8T6 的 PA9 是 USART1_TX，PA10 是 USART1_RX。' },
    { name: '限流电阻', group: '硬件连接', pro: '串联在 LED 回路中限制电流大小的电阻，防止 LED 或 GPIO 过流损坏。', plain: '给电流装的「减速带」，不让太多电流冲坏小灯。', example: '3.3 V 供电、LED 压降约 2 V 时，220 Ω 电阻把电流限制在约 6 mA。' },
  ];

  const TERM_MAP = Object.fromEntries(TERMS.map(t => [t.name, t]));

  function term(name) { return TERM_MAP[name] || null; }
  function chip(name) {
    return `<button type="button" class="term-chip" data-term="${name}" title="查看专业解释与通俗解释">${name}</button>`;
  }
  function termCard(name) {
    const t = term(name);
    if (!t) return '<h3>未找到术语</h3>';
    return `<h3>${t.name} <span class="tag">${t.group}</span></h3>
      <div class="term-def"><b>专业解释</b><p>${t.pro}</p></div>
      <div class="term-def plain"><b>通俗解释</b><p>${t.plain}</p></div>
      <div class="term-def"><b>举个例子</b><p>${t.example}</p></div>`;
  }

  /* 六段式课程：讲解 → 图示 → 代码 → 交互 → 练习 → 总结 */
  const COURSES = [
    {
      id: 'basics-binary', nav: 'basics', category: 'A 计算机基础',
      title: '第 1 课 · 从开关到二进制', kicker: '零基础 · 计算机基础',
      stages: [
        { title: '知识讲解', html: `计算机里只有「有电」和「没电」两种状态，我们用 <b>1</b> 和 <b>0</b> 表示。一个 0 或 1 叫一位（bit），8 位组成一个字节（Byte）。${chip('CPU')} 和 ${chip('内存')} 之间传递的全部信息，最后都是一串 0 和 1。` },
        { title: '图片 / 动画', html: `<svg viewBox="0 0 520 150" class="course-svg">
          <rect x="10" y="20" width="120" height="110" rx="10" fill="#e8efff" stroke="#1d4ed8"/>
          <text x="70" y="45" text-anchor="middle" font-size="13" fill="#1d4ed8">8 位 = 1 字节</text>
          ${[0,1,0,1,1,0,1,0].map((b,i)=>`<g><rect x="${22+i*12}" y="60" width="10" height="34" rx="3" fill="${b?'#1d4ed8':'#dbe4f5'}"/><text x="${27+i*12}" y="112" text-anchor="middle" font-size="11" fill="#475569">${b}</text></g>`).join('')}
          <text x="160" y="85" font-size="22" fill="#1d4ed8">→</text>
          <rect x="200" y="20" width="300" height="110" rx="10" fill="#f8fafc" stroke="#cbd5e1"/>
          <text x="350" y="52" text-anchor="middle" font-size="13" fill="#17233a">权重：128 64 32 16 8 4 2 1</text>
          <text x="350" y="92" text-anchor="middle" font-size="18" fill="#16803c" font-weight="700">0×128+1×64+0×32+1×16+1×8+0×4+1×2+0×1 = 90</text>
        </svg><p class="course-note">点开下面的交互开关，亲手改一改每一位，看十进制怎么变。</p>` },
        { title: '代码示例', code: `def binary_to_int(bits):\n    value = 0\n    for b in bits:\n        value = value * 2 + b\n    return value\n\nprint(binary_to_int([0, 1, 0, 1, 1, 0, 1, 0]))`, lang: 'python', fn: '__course_main__', expectPrint: '90', html: `<p>把 8 个开关从左到右读一遍：每读一位，旧结果乘 2 再加这一位。点「运行示例」看真实输出。</p>` },
        { title: '交互操作', interactive: 'binary', html: `<p>下面 8 个开关就是 1 个字节，点开关切换 0/1，右侧实时计算十进制值。</p>` },
        { title: '练习', question: { qid: 'basics-binary-1', text: '二进制 1010 对应的十进制数是多少？', options: ['8', '10', '12', '1010'], answer: 1, explain: '1010₂ = 1×8 + 0×4 + 1×2 + 0×1 = 10。' } },
        { title: '总结', html: `<p>① 计算机只认 0 和 1；② 8 位 = 1 字节；③ 二进制转十进制按 2 的幂累加。</p><p class="course-note">下一课：这么多 0 和 1 放在哪里？看 ${chip('内存')} 与 ${chip('寄存器')}。</p>` },
      ],
    },
    {
      id: 'basics-memory', nav: 'basics', category: 'A 计算机基础',
      title: '第 2 课 · 寄存器、内存与地址', kicker: '零基础 · 计算机基础',
      stages: [
        { title: '知识讲解', html: `程序跑起来时，数据要放在能快速读写的地方。${chip('寄存器')} 在 ${chip('CPU')} 手边，最快但极少；${chip('内存')} 容量大得多，按「地址」编号存取；${chip('总线')} 像公路把两者连起来。` },
        { title: '图片 / 动画', html: `<svg viewBox="0 0 520 150" class="course-svg">
          <rect x="12" y="22" width="140" height="106" rx="10" fill="#e8efff" stroke="#1d4ed8"/>
          <text x="82" y="46" text-anchor="middle" font-size="13" fill="#1d4ed8">CPU 手边小抽屉</text>
          <text x="82" y="80" text-anchor="middle" font-size="12" fill="#17233a">t0 = 3　t1 = 5</text>
          <text x="82" y="105" text-anchor="middle" font-size="11" fill="#5d6b82">寄存器 · 纳秒级</text>
          <line x1="152" y1="75" x2="205" y2="75" stroke="#d97706" stroke-width="3"/>
          <text x="178" y="65" text-anchor="middle" font-size="11" fill="#d97706">地址/数据总线</text>
          <rect x="205" y="22" width="300" height="106" rx="10" fill="#f8fafc" stroke="#cbd5e1"/>
          <text x="355" y="46" text-anchor="middle" font-size="13" fill="#17233a">内存 · 带门牌号的储物柜</text>
          ${[0,1,2,3].map(i=>`<g><rect x="${225+i*68}" y="62" width="60" height="46" rx="6" fill="${i===2?'#e6f5ec':'#fff'}" stroke="#cbd5e1"/><text x="${255+i*68}" y="80" text-anchor="middle" font-size="10" fill="#5d6b82">0x0${i}</text><text x="${255+i*68}" y="99" text-anchor="middle" font-size="12" fill="#17233a">${[10,20,30,40][i]}</text></g>`).join('')}
        </svg>` },
        { title: '代码示例', code: `def mem_read(mem, addr):\n    return mem[addr]\n\nmem = [10, 20, 30, 40]\nprint(mem_read(mem, 2))`, lang: 'python', fn: '__course_main__', expectPrint: '30', html: `<p>列表下标就像内存地址：给出 2，就取第 3 个柜子里的 30。</p>` },
        { title: '交互操作', target: 'rv32i', targetText: '去 RV32I 实验室看寄存器实时变化 →', html: `<p>在 RV32I 实验室里单步执行，寄存器表和内存表会随 ${chip('ALU')} 运算真实变化。</p>` },
        { title: '练习', question: { qid: 'basics-memory-1', text: '关于寄存器和内存，下面哪句话正确？', options: ['寄存器容量比内存大', '寄存器在 CPU 内部，访问比内存快', '内存断电后数据不丢', '寄存器按字节地址编号'], answer: 1, explain: '寄存器位于 CPU 内部、速度最快但数量少；内存容量大、按地址访问且断电丢失。' } },
        { title: '总结', html: `<p>① 寄存器快而少，内存大而慢；② 地址是内存的门牌号；③ 总线负责搬运地址、数据与控制信号。</p>` },
      ],
    },
    {
      id: 'c-vars', nav: 'cbase', category: 'C 语言 C',
      title: '第 1 课 · 变量、类型与输出', kicker: '零基础 · C 语言基础',
      stages: [
        { title: '知识讲解', html: `C 语言用 ${chip('变量')} 保存数据，类型决定它能装什么：int 装整数，float 装小数，char 装字符。每条语句以分号 ; 结尾，main 是程序入口。` },
        { title: '图片 / 动画', html: `<svg viewBox="0 0 520 130" class="course-svg">
          <rect x="16" y="20" width="150" height="90" rx="10" fill="#e8efff" stroke="#1d4ed8"/><text x="91" y="48" text-anchor="middle" font-size="13" fill="#1d4ed8">int a = 5;</text><text x="91" y="78" text-anchor="middle" font-size="12" fill="#17233a">标签 a · 整数盒</text>
          <rect x="185" y="20" width="150" height="90" rx="10" fill="#e6f5ec" stroke="#16803c"/><text x="260" y="48" text-anchor="middle" font-size="13" fill="#16803c">float b = 2.5;</text><text x="260" y="78" text-anchor="middle" font-size="12" fill="#17233a">标签 b · 小数盒</text>
          <rect x="354" y="20" width="150" height="90" rx="10" fill="#fff3e0" stroke="#d97706"/><text x="429" y="48" text-anchor="middle" font-size="13" fill="#d97706">char c = 'A';</text><text x="429" y="78" text-anchor="middle" font-size="12" fill="#17233a">标签 c · 字符盒</text>
        </svg>` },
        { title: '代码示例', code: `def main():\n    led = 5\n    duty = 2.5\n    print(led, duty)\n    return 0`, lang: 'python', fn: 'main', expectPrint: '5 2.5', html: `<p>先声明再赋值，最后打印。点「运行示例」执行真实代码。</p>` },
        { title: '交互操作', target: 'codelab', targetText: '去综合编程实验写 C 代码 →', html: `<p>综合编程实验支持 C / C++ / Java / Python 四种语言编辑、编译并运行测试用例。</p>` },
        { title: '练习', question: { qid: 'c-vars-1', text: 'C 语句 int led = 1; 中，led 是什么？', options: ['函数名', '整型变量名', '头文件', '常量宏'], answer: 1, explain: 'int 指定整型，led 是变量名，= 1 是初始化。' } },
        { title: '总结', html: `<p>① 变量 = 类型 + 名字 + 值；② 语句以分号结束；③ 编译把 C 翻译成目标芯片的 ${chip('机器码')}。</p>` },
      ],
    },
    {
      id: 'c-control', nav: 'cbase', category: 'C 语言 C',
      title: '第 2 课 · 条件、循环与函数', kicker: '零基础 · C 语言基础',
      stages: [
        { title: '知识讲解', html: `if 让程序「看情况办事」，for/while 让它「重复做事」，${chip('函数')} 把一段步骤打包复用。STM32 固件里 main 的 while(1) 就是不断检查按钮、更新 LED 的主循环。` },
        { title: '图片 / 动画', html: `<svg viewBox="0 0 520 130" class="course-svg">
          <rect x="20" y="42" width="100" height="46" rx="8" fill="#e8efff" stroke="#1d4ed8"/><text x="70" y="70" text-anchor="middle" font-size="12" fill="#1d4ed8">温度 &gt; 30?</text>
          <line x1="120" y1="65" x2="180" y2="35" stroke="#16803c" stroke-width="2"/><text x="150" y="30" font-size="11" fill="#16803c">是</text>
          <line x1="120" y1="65" x2="180" y2="100" stroke="#d97706" stroke-width="2"/><text x="150" y="116" font-size="11" fill="#d97706">否</text>
          <rect x="180" y="14" width="140" height="42" rx="8" fill="#e6f5ec" stroke="#16803c"/><text x="250" y="40" text-anchor="middle" font-size="12" fill="#16803c">开风扇</text>
          <rect x="180" y="78" width="140" height="42" rx="8" fill="#fff3e0" stroke="#d97706"/><text x="250" y="104" text-anchor="middle" font-size="12" fill="#d97706">关风扇</text>
          <text x="345" y="70" font-size="12" fill="#5d6b82">放进 while(1) 就每秒重复判断</text>
        </svg>` },
        { title: '代码示例', code: `def fan_control(temp):\n    if temp > 30:\n        return "开风扇"\n    return "关风扇"\n\nprint(fan_control(35))`, lang: 'python', fn: '__course_main__', expectPrint: '开风扇', html: `<p>把阈值改成 35 再运行，观察分支如何改变结果。</p>` },
        { title: '交互操作', target: 'lab', targetText: '去交互式硬件实验室运行 STM32 代码 →', html: `<p>实验室里改一行 C 代码再点运行，LED 的亮灭由程序执行真实决定。</p>` },
        { title: '练习', question: { qid: 'c-control-1', text: '在 C 语言中，若想让 LED 每 500 ms 翻转一次，最合适的结构是？', options: ['只写一次 HAL_GPIO_TogglePin', '在 while(1) 中翻转并 HAL_Delay(500)', '把变量改名', '删除主函数'], answer: 1, explain: '需要循环重复翻转，并用延时控制间隔。' } },
        { title: '总结', html: `<p>① if 选择分支；② while/for 重复；③ 函数封装可复用动作；④  embedded 主循环 = 条件判断 + ${chip('延时')}。</p>` },
      ],
    },
    {
      id: 'asm-intro', nav: 'asm', category: 'D 汇编语言',
      title: '第 1 课 · 人话、汇编与机器码', kicker: '零基础 · 汇编与机器语言',
      stages: [
        { title: '知识讲解', html: `${chip('汇编语言')} 是 ${chip('机器码')} 的「外号版」。CPU 不认识 add 这几个字母，只认识 32 位 0/1；汇编器把 add t0, t1, t2 翻成一条 32 位 ${chip('指令')}。` },
        { title: '图片 / 动画', html: `<svg viewBox="0 0 520 120" class="course-svg">
          <rect x="10" y="25" width="135" height="70" rx="9" fill="#e8efff" stroke="#1d4ed8"/><text x="77" y="52" text-anchor="middle" font-size="12" fill="#1d4ed8">C：c = a + b</text><text x="77" y="76" text-anchor="middle" font-size="11" fill="#5d6b82">人写的代码</text>
          <text x="155" y="65" font-size="16" fill="#d97706">→</text>
          <rect x="185" y="25" width="145" height="70" rx="9" fill="#e6f5ec" stroke="#16803c"/><text x="257" y="52" text-anchor="middle" font-size="12" fill="#16803c">add t2, t0, t1</text><text x="257" y="76" text-anchor="middle" font-size="11" fill="#5d6b82">汇编助记符</text>
          <text x="340" y="65" font-size="16" fill="#d97706">→</text>
          <rect x="370" y="25" width="140" height="70" rx="9" fill="#fff3e0" stroke="#d97706"/><text x="440" y="52" text-anchor="middle" font-size="12" fill="#d97706">0x007332B3</text><text x="440" y="76" text-anchor="middle" font-size="11" fill="#5d6b82">机器码</text>
        </svg>` },
        { title: '代码示例', code: `def main():\n    a, b = 3, 4\n    c = a + b\n    print(c)\n    return 0`, lang: 'python', fn: 'main', expectPrint: '7', html: `<p>高级语言一行 c = a + b，在 RV32I 里对应一条 add 指令。</p>` },
        { title: '交互操作', target: 'rv32i', targetText: '去 RV32I 实验室逐拍拆解机器码 →', html: `<p>可输入自己的汇编，实时看 opcode / funct3 / funct7 字段与 ${chip('ALU')} 结果。</p>` },
        { title: '练习', question: { qid: 'asm-intro-1', text: 'CPU 直接执行的是哪一种表示？', options: ['C 源码', '汇编助记符', '二进制机器码', '中文注释'], answer: 2, explain: 'CPU 只能译码执行二进制机器码，汇编需先汇编成机器码。' } },
        { title: '总结', html: `<p>① 汇编是机器码的可读写法；② ${chip('指令集架构 ISA')} 决定助记符和编码规则；③ 不同 ISA 的汇编互不通用。</p>` },
      ],
    },
    {
      id: 'rv32i-formats', nav: 'rv32i', category: 'E RV32I 指令',
      title: '第 1 课 · RV32I 六种指令格式', kicker: '零基础 · RV32I 指令学习',
      stages: [
        { title: '知识讲解', html: `RV32I 每条指令固定 32 位，按用途分为 R / I / S / B / U / J 六种格式。${chip('寄存器')} 号、立即数和 opcode 各占固定比特位，所以机器码可以反向拆开读懂。` },
        { title: '图片 / 动画', html: `<svg viewBox="0 0 560 150" class="course-svg">
          ${[['R 型','funct7 7','rs2 5','rs1 5','funct3 3','rd 5','opcode 7'],['I 型','imm[11:0] 12','rs1 5','funct3 3','rd 5','opcode 7']].map((row,ri)=>`
            <text x="10" y="${38+ri*62}" font-size="12" fill="#1d4ed8" font-weight="700">${row[0]}</text>
            ${row.slice(1).map((cell,ci)=>`<rect x="${58+ci*82}" y="${18+ri*62}" width="80" height="30" rx="4" fill="${ci%2?'#e8efff':'#dbe8ff'}" stroke="#93b4f5"/><text x="${98+ci*82}" y="${38+ri*62}" text-anchor="middle" font-size="9.5" fill="#17233a">${cell}</text>`).join('')}
          `).join('')}
        </svg><p class="course-note">R 型（add/sub）与 I 型（addi/lw）的区别：I 型把低 12 位让给立即数。</p>` },
        { title: '代码示例', code: `def main():\n    t0, t1 = 3, 4\n    print("add:", t0 + t1)\n    print("sub:", t0 - t1)\n    return 0`, lang: 'python', fn: 'main', expectPrint: 'add: 7\nsub: -1', html: `<p>add 与 sub 都是 R 型、opcode 相同，只差 funct7 一位。</p>` },
        { title: '交互操作', target: 'rv32i', targetText: '打开 RV32I 汇编 ↔ 机器码工作台 →', html: `<p>在实验室里改一条指令，观察 32 位字段切片立刻变化。</p>` },
        { title: '练习', question: { qid: 'rv32i-formats-1', text: 'RV32I 中 addi 属于哪种指令格式？', options: ['R 型', 'I 型', 'S 型', 'U 型'], answer: 1, explain: 'addi 需要 12 位立即数，使用 I 型格式。' } },
        { title: '总结', html: `<p>① 固定 32 位；② 格式决定字段位置；③ ${chip('PC')} 顺序执行时每次 +4 字节。</p>` },
      ],
    },
    {
      id: 'cpu-pipeline', nav: 'cpu', category: 'F CPU 工作原理',
      title: '第 1 课 · 一条指令的五步旅程', kicker: '零基础 · CPU 工作原理',
      stages: [
        { title: '知识讲解', html: `${chip('PC')} 指向 ${chip('内存')} 中的指令，${chip('CPU')} 按 IF（取指）→ ID（译码）→ EX（执行）→ MEM（访存）→ WB（写回）五拍完成它。${chip('ALU')} 在 EX 拍真正做加减。` },
        { title: '图片 / 动画', html: `<svg viewBox="0 0 560 110" class="course-svg">
          ${['IF 取指','ID 译码','EX 执行','MEM 访存','WB 写回'].map((s,i)=>`<g><rect x="${10+i*110}" y="26" width="98" height="56" rx="9" fill="${i===2?'#e6f5ec':'#e8efff'}" stroke="${i===2?'#16803c':'#1d4ed8'}"/><text x="${59+i*110}" y="59" text-anchor="middle" font-size="12" fill="#17233a">${s}</text></g>${i<4?`<text x="${110+i*110}" y="59" font-size="16" fill="#d97706">→</text>`:''}`).join('')}
        </svg>` },
        { title: '代码示例', code: `def main():\n    x = 3\n    y = 4\n    z = x + y\n    print(z)\n    return 0`, lang: 'python', fn: 'main', expectPrint: '7', html: `<p>每一行在 CPU 内部都要经历类似的取指与执行过程。</p>` },
        { title: '交互操作', target: 'cpu', targetText: '去 CPU 工作原理看数据通路逐拍点亮 →', html: `<p>硬件图解会随真实模拟事件点亮 ${chip('数据通路')}，例如 ADD 读取两个寄存器 → ALU 相加 → 写回目标寄存器。</p>` },
        { title: '练习', question: { qid: 'cpu-pipeline-1', text: 'ADD 指令在哪个阶段由 ALU 完成加法？', options: ['IF', 'ID', 'EX', 'WB'], answer: 2, explain: 'EX（执行）阶段 ALU 根据译码出的操作与操作数计算结果。' } },
        { title: '总结', html: `<p>① 五阶段分解一条指令；② ${chip('流水线')} 让多条指令重叠执行；③ 本平台逐拍演示真实事件，不把示意动画当成并发硬件。</p>` },
      ],
    },
    {
      id: 'embed-gpio', nav: 'embed', category: 'H STM32',
      title: '第 1 课 · GPIO 点灯：从代码到引脚', kicker: '零基础 · 嵌入式开发',
      stages: [
        { title: '知识讲解', html: `以 <b>STM32F103C8T6 最小系统板（Blue Pill）</b>为例，板载可编程 LED 接在 <b>PC13</b>，且是<b>低电平点亮</b>。控制它要三步：① 开时钟（${chip('时钟使能')}）；② 配置 ${chip('GPIO')} 为输出；③ 往 ${chip('寄存器（外设）')} 写 0 点亮、写 1 熄灭。${chip('HAL')} 把这三步封装成了好记的调用；3.3V 电源指示灯独立常亮，不受代码控制。` },
        { title: '图片 / 动画', html: `<svg viewBox="0 0 540 130" class="course-svg">
          <rect x="12" y="22" width="150" height="86" rx="9" fill="#e8efff" stroke="#1d4ed8"/><text x="87" y="50" text-anchor="middle" font-size="12" fill="#1d4ed8">① RCC 开时钟</text><text x="87" y="78" text-anchor="middle" font-size="10" fill="#5d6b82">APB2ENR bit4 (IOPCEN)</text>
          <text x="170" y="68" font-size="16" fill="#d97706">→</text>
          <rect x="195" y="22" width="150" height="86" rx="9" fill="#fff3e0" stroke="#d97706"/><text x="270" y="50" text-anchor="middle" font-size="12" fill="#d97706">② CRH 设输出</text><text x="270" y="78" text-anchor="middle" font-size="10" fill="#5d6b82">PC13 推挽输出</text>
          <text x="353" y="68" font-size="16" fill="#d97706">→</text>
          <rect x="378" y="22" width="150" height="86" rx="9" fill="#e6f5ec" stroke="#16803c"/><text x="453" y="50" text-anchor="middle" font-size="12" fill="#16803c">③ ODR 写 0</text><text x="453" y="78" text-anchor="middle" font-size="10" fill="#5d6b82">PC13 低电平 → LED 亮</text>
        </svg><p class="course-note">连线：3.3V → 220Ω → 板载 LED → PC13；PA5 默认为普通 GPIO，换板必须改板卡配置表。</p>` },
        { title: '代码示例', code: `#include "stm32f1xx_hal.h"\nint main(void) {\n  HAL_RCC_GPIOC_CLK_ENABLE();\n  GPIO_InitTypeDef g = {0};\n  g.Pin = GPIO_PIN_13;\n  g.Mode = GPIO_MODE_OUTPUT_PP;\n  HAL_GPIO_Init(GPIOC, &g);\n  HAL_GPIO_WritePin(GPIOC, GPIO_PIN_13, GPIO_PIN_RESET);\n  while(1) {}\n}`, lang: 'c', note: '这是 Blue Pill 板载 LED 的 STM32 HAL 固件示例，请在「交互式硬件实验室」执行，它不经过 RV32I 模拟器。', html: `<p>每一行都对应一次真实的寄存器写入：开 GPIOC 时钟 → 设 PC13 输出 → 清零 ODR 第 13 位（低电平点亮）。</p>` },
        { title: '交互操作', target: 'lab', targetText: '去实验室亲手运行 PC13 点灯 →', html: `<p>把 GPIO_PIN_RESET 改成 GPIO_PIN_SET 再点运行，看 PC13 板载 LED 由程序结果熄灭；点 PC13 引脚可直接通过 ODR 输出 0 或 1。</p>` },
        { title: '练习', question: { qid: 'embed-gpio-1', text: '在 Blue Pill（板载 LED 接 PC13、低电平点亮）上，要点亮板载 LED 应先做的是？', options: ['直接写 GPIOA_ODR', '使能 GPIOC 时钟、配置 PC13 为输出并输出低电平', '设置 UART 波特率', '关闭 SysTick'], answer: 1, explain: '外设默认无时钟，先置位 RCC_APB2ENR 的 IOPCEN，再用 GPIOC_CRH 配置 PC13 输出模式，最后清零 GPIOC_ODR 第 13 位。' } },
        { title: '总结', html: `<p>① STM32 是 ${chip('STM32')} 系列，内核为 ${chip('ARM Cortex-M')}，执行 ARM Thumb 指令，与 RV32I 不是一回事；② Blue Pill 板载 LED 在 PC13，低电平点亮；③ 3.3V 电源灯与板载可编程 LED 是两颗灯；④ 换板须通过板卡配置表重新指定引脚、有效电平与连接方式。</p>` },
      ],
    },
  ];

  function byId(id) { return COURSES.find(c => c.id === id) || null; }
  function byNav(nav) { return COURSES.filter(c => c.nav === nav); }

  /* 生成课程页面：左侧课程列表 + 六段进度条 + 当前阶段内容 */
  function render(nav, activeId, activeStage, data) {
    const list = byNav(nav);
    if (!list.length) return '<div class="wrap"><div class="card"><div class="body">该栏目暂无课程。</div></div></div>';
    const course = byId(activeId) && byId(activeId).nav === nav ? byId(activeId) : list[0];
    const si = Math.max(0, Math.min(5, activeStage || 0));
    const stage = course.stages[si];
    const done = (data && data.courses && data.courses[course.id]) || { stages: [], completed: false };
    const navLabels = ['知识讲解', '图片 / 动画', '代码示例', '交互操作', '练习', '总结'];

    let content = '';
    if (stage.question) {
      const q = stage.question;
      content += `<div class="course-q"><b>${q.text}</b><div class="course-opts">${q.options.map((o, i) =>
        `<button class="course-opt" data-course-opt="${i}">${String.fromCharCode(65 + i)}. ${o}</button>`).join('')}</div>
        <div id="courseQResult" class="course-qres"></div></div>`;
    }
    if (stage.code) {
      content += `<pre class="course-code" id="courseCode">${stage.code}</pre>
        <div class="course-run"><button class="btn p" id="courseRun">▶ 运行示例</button><span id="courseOut" class="course-out"></span></div>`;
    }
    if (stage.interactive === 'binary') {
      content += `<div class="bin-widget" id="binWidget"></div>`;
    }
    if (stage.target) {
      content += `<button class="btn p" data-view="${stage.target}">${stage.targetText || '前往交互操作 →'}</button>`;
    }

    return `<div class="wrap courses-wrap">
      <div class="crs-head"><span class="guide-kicker">${course.kicker}</span><h1>${course.title}</h1>
        <p>按「知识讲解 → 图片/动画 → 代码示例 → 交互操作 → 练习 → 总结」一步一步学；点蓝色术语可同时看专业解释与通俗解释。</p></div>
      <div class="crs-grid">
        <div class="card crs-side"><h2>本栏目课程</h2><div class="body">
          ${list.map(c => `<button class="crs-item ${c.id===course.id?'on':''}" data-course-id="${c.id}">
            <b>${c.title}</b>${(data && data.courses && data.courses[c.id] && data.courses[c.id].completed) ? '<span class="tag done">已完成</span>' : ''}
          </button>`).join('')}
          <div class="crs-progress">课程完成：<b>${Object.values(data.courses || {}).filter(c => c.completed).length} / ${COURSES.length}</b></div>
        </div></div>
        <div class="card crs-main">
          <h2>学习步骤 <span class="tag">${si + 1} / 6</span></h2>
          <div class="body">
            <div class="crs-stepper">${navLabels.map((lb, i) => `<button class="crs-step ${i===si?'on':''} ${(done.stages||[]).includes(i)?'ok':''}" data-course-stage="${i}">
              <i>${(done.stages||[]).includes(i)?'✓':i+1}</i>${lb}</button>`).join('')}</div>
            <div class="crs-stage">
              <h3>${stage.title}</h3>
              <div class="crs-text">${stage.html || ''}</div>
              ${content}
            </div>
            <div class="crs-actions">
              ${si > 0 ? `<button class="btn" id="crsPrev">← 上一步</button>` : ''}
              ${si < 5 ? `<button class="btn p" id="crsNext">下一步 →</button>` : `<button class="btn p" id="crsDone">${done.completed ? '✓ 已完成本课程' : '✓ 标记完成本课程'}</button>`}
            </div>
          </div>
        </div>
      </div>
    </div>`;
  }

  const API = { TERMS, TERM_MAP, COURSES, term, chip, termCard, byId, byNav, render };
  root.MLP_COURSES = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
