/* =========================================================================
 * graded-bank.js —— A–L 十二类分级题库（客观题 + 详细解析 + 真实判分）
 * 题型：单选 / 多选 / 判断 / 填空 / 代码阅读 / 代码补全 / 代码纠错 / 指令分析 / 硬件连接 / 实验任务
 * 题库与做题记录、错题本对接 MLP_STORE，不写死任何成绩。
 * ========================================================================= */
(function (root) {
  'use strict';

  const CATS = [
    { id: 'A', name: '计算机基础' }, { id: 'B', name: '二进制与进制转换' },
    { id: 'C', name: 'C语言' }, { id: 'D', name: '汇编语言' },
    { id: 'E', name: 'RV32I 指令' }, { id: 'F', name: 'CPU 工作原理' },
    { id: 'G', name: '51 单片机' }, { id: 'H', name: 'STM32' },
    { id: 'I', name: 'ARM Cortex-M' }, { id: 'J', name: 'RISC-V' },
    { id: 'K', name: '硬件连接' }, { id: 'L', name: '嵌入式综合项目' },
  ];
  const TYPES = ['单选', '多选', '判断', '填空', '代码阅读', '代码补全', '代码纠错', '指令分析', '硬件连接', '实验任务'];

  const Q = [];
  function q(cat, type, level, stem, options, answer, explain) {
    Q.push({ id: cat + '-' + String(Q.filter(x => x.cat === cat).length + 1).padStart(2, '0'), cat, type, level, stem, options, answer, explain });
  }
  const s = (cat, lv, stem, opts, ans, exp) => q(cat, '单选', lv, stem, opts, ans, exp);
  const m = (cat, lv, stem, opts, ans, exp) => q(cat, '多选', lv, stem, opts, ans, exp);
  const j = (cat, lv, stem, ans, exp) => q(cat, '判断', lv, stem, ['正确', '错误'], ans, exp);
  const b = (cat, lv, stem, ans, exp) => q(cat, '填空', lv, stem, null, ans, exp);
  const t = (cat, type, lv, stem, opts, ans, exp) => q(cat, type, lv, stem, opts, ans, exp);

  /* ---------- A 计算机基础 ---------- */
  s('A',1,'CPU 中执行整数算术与逻辑运算的部件是？',['ALU','PC','寄存器堆','指令寄存器'],0,'ALU（算术逻辑单元）负责加减、与或、移位等运算。');
  s('A',1,'断电后内容会丢失的存储器是？',['Flash','ROM','SRAM','硬盘'],2,'SRAM 是易失性存储器，断电丢失；Flash/ROM 非易失。');
  s('A',1,'一个字节等于多少位？',['4','8','16','32'],1,'1 Byte = 8 bit。');
  j('A',1,'程序计数器 PC 保存的是当前正在执行的指令内容。',1,'PC 保存的是下一条待取指令的地址，不是指令内容。');
  m('A',2,'下面属于 CPU 内部高速存储的有？',['通用寄存器','程序计数器 PC','指令寄存器 IR','SRAM 内存芯片'],[0,1,2],'寄存器、PC、IR 都在 CPU 内部；SRAM 芯片属于外部主存。');
  b('A',2,'CPU 按地址从内存取指令，这种按地址编号访问的方式称为____编址。','字节','现代通用计算机内存一般按字节编址，每个字节有唯一地址。');
  s('A',2,'地址总线宽度为 16 位时，最多可寻址多少个存储单元（按字节编址）？',['256 B','1024 B','64 KB','16 MB'],2,'2^16 = 65536 = 64 KB。');
  s('A',2,'在存储器层次中，速度最快、容量最小的是？',['寄存器','L1 缓存','SRAM','Flash'],0,'寄存器在 CPU 内部，速度最快、容量最小。');
  j('A',3,'总线只传输数据，不传输地址和控制信号。',1,'总线分为地址总线、数据总线、控制总线三类。');
  b('A',3,'将源程序翻译成目标机器码的程序称为____。','编译器','编译器完成高级语言到机器码/汇编的转换。');

  /* ---------- B 二进制与进制转换 ---------- */
  s('B',1,'二进制 1011 转为十进制是？',['9','10','11','13'],2,'1×8+0×4+1×2+1×1=11。');
  s('B',1,'十进制 13 的二进制表示是？',['1011','1101','1110','1001'],1,'13=8+4+1=1101₂。');
  b('B',1,'十六进制 0x2A 等于十进制____。','42','0x2A = 2×16+10 = 42。');
  j('B',1,'二进制 1111 等于十六进制 0xF。',0,'4 位一组，1111₂ = 15 = 0xF。');
  s('B',2,'十六进制 0xFF 转为十进制是？',['128','255','256','1024'],1,'0xFF = 15×16+15 = 255。');
  b('B',2,'十进制 25 转为十六进制是 0x____。','19','25 = 1×16 + 9 = 0x19。');
  s('B',2,'8 位无符号二进制数能表示的最大十进制值是？',['127','128','255','256'],2,'2^8−1 = 255。');
  t('B','代码阅读',2,'Python 代码 print(bin(10)) 的输出是？',['0b1010','0xA','10','1010'],0,'bin() 返回带 0b 前缀的二进制字符串，10=1010₂。');
  s('B',3,'8 位补码 11111111 表示的带符号十进制数是？',['−1','−128','255','−255'],0,'补码全 1 表示 −1。');
  b('B',3,'二进制 1101 1010 转为十六进制是 0x____。','DA','高四位 1101=D，低四位 1010=A。');

  /* ---------- C C语言 ---------- */
  t('C','代码阅读',1,'int a = 3; int b = a + 2; 执行后 b 的值是？',['3','4','5','6'],2,'a=3，b=3+2=5。');
  s('C',1,'C 语言程序执行的入口函数是？',['start','main','init','loop'],1,'标准 C 入口为 main。');
  j('C',1,'C 语言中每条语句必须以分号 ; 结尾。',0,'表达式语句需要分号；预处理指令和函数头不需要。');
  t('C','代码补全',2,'若要把 GPIOA 的第 5 位置 1，横线处应填：GPIOA->ODR ____ (1<<5);',['=','|=','&=','^='],1,'按位或置位 |= 只把目标位设为 1，不影响其他位。');
  t('C','代码纠错',2,'for (int i = 0; i < 5; i--) { } 的错误是？',['缺少分号','循环变量递减导致死循环','i 类型错误','条件应为 i>5'],1,'i 从 0 递减且条件 i<5 恒真，无法结束。');
  s('C',2,'C 语言中 int 数组 int a[4]; 的下标范围是？',['1–4','0–3','0–4','−1–2'],1,'数组下标从 0 开始，共 4 个元素 0–3。');
  m('C',2,'下面哪些是 C 语言的关键字？',['while','return','printf','sizeof'],[0,1,3],'printf 是标准库函数名，不是关键字。');
  t('C','代码阅读',3,'int x = 7; int y = x / 2; 执行后 y 的值是？',['3.5','4','3','7'],2,'整数除法截断小数部分，7/2=3。');
  b('C',3,'在 C 中，用____运算符可以清除寄存器的某一位（配合按位取反）。','&','如 ODR &= ~(1<<5) 清零第 5 位。');
  s('C',3,'函数形参默认传递方式是？',['引用传递','值传递','地址传递','指针传递'],1,'C 函数参数按值传递，传指针才能修改外部变量。');

  /* ---------- D 汇编语言 ---------- */
  s('D',1,'汇编语言中的助记符主要作用是？',['让 CPU 直接执行','代替二进制操作码便于人阅读','自动分配内存','提供图形界面'],1,'汇编器把助记符翻译成机器码。');
  j('D',1,'同一份汇编源代码可以在任意指令集芯片上直接运行。',1,'汇编与 ISA 强绑定，RV32I、ARM Thumb、8051 汇编互不通用。');
  s('D',2,'汇编器（Assembler）的输出通常是？',['C 源码','目标机器码/目标文件','可执行文件 installer','HTML 页面'],1,'汇编器把助记符转为对应 ISA 的机器码。');
  b('D',2,'把汇编助记符翻译成机器码的工具叫____。','汇编器','Assembler 即汇编器。');
  m('D',2,'汇编程序通常包含哪些要素？',['操作码助记符','寄存器名','立即数/标签','CSS 选择器'],[0,1,2],'CSS 属于网页样式，与汇编无关。');
  s('D',2,'伪指令（如 li、mv、nop）的特点是？',['CPU 有独立硬件电路','由汇编器展开为一条或多条真实指令','只能在 ARM 上使用','执行速度一定加倍'],1,'伪指令是汇编器提供的简写，不对应独立硬件操作。');
  t('D','代码阅读',3,'RV32I 汇编 add t0, t1, t2 中，结果写入哪个寄存器？',['t1','t2','t0','pc'],2,'RV32I 语法为 op rd, rs1, rs2，第一个操作数是目标寄存器。');
  j('D',3,'标签（label）在汇编中用于标记代码地址，便于跳转。',0,'汇编器把标签解析为具体地址。');
  s('D',3,'立即数在汇编指令中表示？',['内存地址编号','直接写在指令中的常数','寄存器编号','中断向量'],1,'立即数是编码在指令字段里的常量。');
  b('D',3,'汇编中箭头 -> 左侧通常是____寄存器（目标寄存器）。','rd','例如 add rd, rs1, rs2 中 rd 为目的寄存器。');

  /* ---------- E RV32I 指令 ---------- */
  s('E',1,'RV32I 一条指令固定长度为？',['8 位','16 位','32 位','64 位'],2,'RV32I 所有基础指令都是 32 位。');
  s('E',1,'addi t0, x0, 3 执行后 t0 的值是？',['0','3','x0','未定义'],1,'x0 恒为 0，加立即数 3 后写 t0=3。');
  j('E',1,'RV32I 中 x0 寄存器可以被程序写入非零值。',1,'x0 硬连线为 0，写入被忽略。');
  t('E','指令分析',2,'add 与 sub 的机器码主要区别在哪个字段？',['opcode','funct7','rd','imm'],1,'两者 opcode 同为 0110011，funct7 分别为 0000000 与 0100000。');
  s('E',2,'lw t0, 0(sp) 属于哪种指令格式？',['R 型','I 型','S 型','U 型'],1,'load 类使用 I 型，12 位立即数加基址 rs1。');
  s('E',2,'sw t0, 4(sp) 属于哪种指令格式？',['R 型','I 型','S 型','J 型'],2,'store 类使用 S 型，立即数被拆成两段。');
  m('E',2,'以下哪些属于 RV32I 的 I 型指令？',['addi','lw','jalr','sw'],[0,1,2],'sw 为 S 型指令。');
  t('E','指令分析',3,'顺序执行时 PC 每次增加多少？',['1','2','4','8'],2,'32 位定长指令按字节编址，PC+4。');
  b('E',3,'R 型指令中指明具体运算类型（区分 add/sub/and/or）的 3 位字段叫____。','funct3','funct3 选运算类别，funct7 进一步区分同类别内的 add/sub 等。');
  t('E','指令分析',3,'beq t0, t1, label 在 t0=5、t1=5 时？',['跳转到 label','不跳转','触发异常','PC 清零'],0,'beq 在两寄存器相等时跳转（分支偏移为 B 型立即数）。');

  /* ---------- F CPU 工作原理 ---------- */
  s('F',1,'CPU 取指阶段依据哪个寄存器找到指令？',['SP','PC','LR','FLAGS'],1,'IF 阶段按 PC 中的地址从指令存储器取指。');
  s('F',1,'五级流水线的正确顺序是？',['IF-ID-EX-MEM-WB','ID-IF-EX-WB-MEM','IF-EX-ID-MEM-WB','WB-MEM-EX-ID-IF'],0,'取指→译码→执行→访存→写回。');
  j('F',1,'ALU 运算发生在 IF 取指阶段。',1,'ALU 运算发生在 EX 执行阶段。');
  m('F',2,'一条指令的完整执行通常涉及哪些阶段？',['取指 IF','译码 ID','执行 EX','写回 WB'],[0,1,2,3],'访存 MEM 只对 load/store 有实际动作，其余四阶段通用。');
  s('F',2,'load 紧跟着使用其结果的指令，可能发生？',['load-use 冒险','除零异常','总线复位','时钟丢失'],0,'load 数据在 MEM 末才可用，下一条立即使用需停顿或转发。');
  b('F',2,'流水线中把前一条指令的结果直接送给后一条指令输入的技术叫____。','转发','Forwarding（旁路）可避免部分数据冒险。');
  t('F','代码阅读',3,'ADD 指令数据流为：读 rs1/rs2 → ____ → 写回 rd。',['ALU 相加','写 ODR','USART 发送','等待中断'],0,'ADD 在 EX 阶段由 ALU 完成相加。');
  s('F',3,'流水线提高的是？',['单条指令延迟','整体吞吐率','每拍时钟周期','寄存器数量'],1,'流水线重叠多条指令，提高单位时间完成的指令数。');
  j('F',3,'本平台的五级流水线动画是示意表，不是真实并发核的周期精确仿真。',0,'平台如实标注为教学示意，真实事件由单指令状态机产生。');
  b('F',3,'CPU 中保存下一条指令地址的寄存器缩写是____。','PC','Program Counter。');

  /* ---------- G 51 单片机 ---------- */
  s('G',1,'经典 51 单片机采用几位数据总线？',['4 位','8 位','16 位','32 位'],1,'8051 是经典 8 位微控制器。');
  s('G',1,'51 单片机的并行端口通常记作？',['P0–P3','PA–PD','GPIOA–GPIOD','PORT0–PORT3'],0,'8051 有 P0、P1、P2、P3 四组 8 位端口。');
  j('G',1,'51 单片机执行 RV32I 指令。',1,'51 使用独立的 8051 指令集，与 RV32I/ARM 均无关。');
  b('G',2,'AT89C51 属于____位单片机体系。','8','基于 Intel 8051 的 8 位体系。');
  s('G',2,'51 单片机中 P0 口作通用 I/O 输出时通常需要外接？',['上拉电阻','下拉电容','晶振','复位二极管'],0,'P0 为开漏输出，需外接上拉电阻才能输出高电平。');
  m('G',2,'经典 8051 片内资源包括？',['定时器/计数器 T0、T1','全双工串口 UART','4 组 8 位 I/O 口','ARM Cortex-M3 内核'],[0,1,2],'8051 内核不是 ARM Cortex-M。');
  s('G',2,'51 单片机常用机器周期与晶振频率的关系中，12 MHz 晶振下 1 个机器周期约为？',['1 μs','12 μs','1 ms','83 ns'],0,'经典 12 分频：12 MHz / 12 = 1 MHz → 1 μs。');
  t('G','硬件连接',3,'51 单片机的 P1.0 驱动 LED 时，更常见的接法是？',['P1.0→电阻→LED→VCC（低电平亮）','P1.0→电阻→LED→GND（高电平亮）','P1.0 直接接 GND','LED 直接接 P1.0 与 P1.1'],0,'8051 I/O 灌电流能力强，常低电平点亮。');
  b('G',3,'51 单片机复位引脚通常记作____。','RST','9 脚 RST 高电平复位。');
  j('G',3,'STC89C52 与 STM32F103C8T6 使用同一套指令集。',1,'STC89C52 属 8051 指令集，STM32 属 ARM Thumb 指令集。');

  /* ---------- H STM32 ---------- */
  s('H',1,'STM32F103C8T6 的内部 FLASH 容量与 SRAM 容量分别是？',['64 KB / 20 KB','32 KB / 8 KB','128 KB / 20 KB','256 KB / 48 KB'],0,'C8T6：64 KB Flash、20 KB SRAM。');
  s('H',1,'使用 GPIOA 前必须首先？',['使能 GPIOA 时钟','关闭 SysTick','设置 UART 波特率','写 ODR'],0,'外设默认无时钟，需置位 RCC_APB2ENR 的 IOPAEN。');
  t('H','硬件连接',1,'Blue Pill 板载 LED（PC13，低电平点亮）点亮的条件是？',['PC13 输出低电平','PC13 输出高电平','PA5 输出高电平','关闭 GPIOC 时钟'],0,'3.3V → 220Ω → LED → PC13，PC13 输出 0 时形成电流点亮。');
  b('H',2,'STM32F103C8T6（LQFP48）中 PA5 对应第____脚。','15','DS8399 LQFP48 引脚表：PA5 = 15。');
  s('H',2,'HAL_GPIO_WritePin 函数最终修改的是哪个寄存器？',['GPIOx_IDR','GPIOx_ODR','GPIOx_CRL','RCC_APB2ENR'],1,'写引脚电平本质是置位/清零 ODR。');
  m('H',2,'STM32F103C8T6 集成的外设包括？',['TIM2 通用定时器','USART1 串口','ADC1 模数转换器','CAN 总线控制器'],[0,1,2],'F103C8T6 无 CAN，USB 也仅部分型号具备。');
  t('H','代码纠错',2,'在 Blue Pill 上执行 HAL_GPIO_WritePin(GPIOC, GPIO_PIN_13, GPIO_PIN_SET) 后板载 LED 不亮，原因是？',['PC13 为低电平点亮，写 1 应熄灭','未使能 USART1 时钟','PA5 没有接 LED','3.3V 电源灯坏了'],0,'Blue Pill 板载 LED 低电平有效：SET 使 PC13 输出高电平，LED 熄灭；要点亮应写 GPIO_PIN_RESET。');
  b('H',3,'GPIOA_ODR 的寄存器地址是 0x____。','4001080C','RM0008：GPIOA 基址 0x40010800，ODR 偏移 0x0C。');
  s('H',3,'TIM2 占空比由哪个寄存器与 ARR 共同决定？',['PSC','CCR1','CNT','CR1'],1,'占空比 ≈ CCR1 / ARR。');
  j('H',3,'Blue Pill 板载 LED 接在 PC13，低电平点亮；3.3V 电源指示灯不受代码控制。',0,'这是 Blue Pill 的板级配置；PA5 默认只是普通 GPIO，换板需通过板卡配置表重新指定 LED 引脚与有效电平。');

  /* ---------- I ARM Cortex-M ---------- */
  s('I',1,'ARM Cortex-M3 属于哪一层概念？',['指令集架构 ISA','处理器内核 Core','微控制器产品 MCU','开发板'],1,'Cortex-M3 是 Arm 设计的内核，ST 用它做成 STM32 芯片。');
  s('I',1,'ARM Cortex-M 系列执行的指令集是？',['RV32I','ARM Thumb','8051 ISA','x86'],1,'Cortex-M 执行 Thumb/Thumb-2 指令集。');
  j('I',1,'Cortex-M 内核本身不等于 STM32 芯片。',0,'STM32 = Cortex-M 内核 + ST 集成的存储器与外设。');
  m('I',2,'ARM Cortex-M 内核具备的特性有？',['嵌套向量中断控制器 NVIC','SysTick 系统滴答定时器','向量表中断响应','硬件浮点单元 FPU（M4/M7 部分型号）'],[0,1,2],'Cortex-M3 无 FPU；M4/M7 才有可选 FPU。');
  b('I',2,'Cortex-M 中负责中断优先级与嵌套管理的部件缩写是____。','NVIC','Nested Vectored Interrupt Controller。');
  s('I',2,'Cortex-M3 的中断响应采用？',['轮询查询','向量表直接跳转','软件查表','DMA 搬运'],1,'向量表存放各中断服务程序入口地址，硬件自动跳转。');
  s('I',3,'STM32F103C8T6 使用的 Cortex-M 具体型号是？',['M0','M0+','M3','M4'],2,'F103 系列基于 Cortex-M3。');
  j('I',3,'Cortex-M 内核可以直接执行 RV32I 机器码。',1,'内核只译码自己 ISA 的指令，RV32I 机器码在 Cortex-M 上无效。');
  b('I',3,'Cortex-M 的系统滴答定时器缩写为____。','SysTick','常用于 HAL_Delay 与操作系统节拍。');
  s('I',3,'下列哪项正确描述了 Arm、ST 与 STM32 的关系？',['ST 设计 Cortex-M，Arm 生产 STM32','Arm 设计内核，ST 基于它生产 STM32 芯片','Arm 与 ST 无关','STM32 是 RISC-V 芯片'],1,'Arm 授权内核，ST 集成外设制造 MCU。');

  /* ---------- J RISC-V ---------- */
  s('J',1,'RISC-V 是什么？',['某款具体芯片','开放的指令集架构标准','一家芯片公司','一种编程语言'],1,'RISC-V 是由基金会维护的开放 ISA 标准。');
  s('J',1,'RV32I 中的 “I” 表示？',['整数基础指令集','中断','输入','内联'],0,'I = Integer，基础整数指令集。');
  j('J',1,'RV32I 是 RISC-V 的 32 位基础整数指令集。',0,'RV32I 含 32 位地址/寄存器与基础整数指令。');
  m('J',2,'RISC-V 模块化扩展中常见的有？',['M（乘除）','A（原子）','F（单精度浮点）','C（压缩指令）'],[0,1,2,3],'RV32IMAFDC 是常见组合。');
  b('J',2,'RV32I 有____个 32 位通用寄存器（含 x0）。','32','x0–x31，其中 x0 恒为 0。');
  s('J',2,'RV32I 中 x0 的作用是？',['栈指针','恒为零的寄存器','返回地址','全局指针'],1,'x0 硬连线为 0，简化指令编码与伪指令。');
  s('J',2,'RISC-V 与 ARM Cortex-M 的根本区别是？',['两者指令集架构不同','RISC-V 只能是 8 位','Cortex-M 不是 RISC','两者寄存器数量完全相同'],0,'RISC-V 与 ARM Thumb 是不同 ISA。');
  j('J',3,'RV32I 指令可以直接在 STM32 上运行。',1,'STM32 是 ARM Cortex-M，不执行 RV32I；必须换用 RISC-V 芯片。');
  b('J',3,'RISC-V 中用于保存返回地址的寄存器别名是____。','ra','调用 jal 时硬件会把返回地址（下一条指令地址）写入 x1，汇编别名 ra = x1，函数结束时用 ret（jalr x0, ra, 0）返回。');
  s('J',3,'RV32I 的 J 型指令主要用于？',['条件分支','无条件跳转 jal','加载字节','存储字'],1,'jal 使用 J 型格式，保存返回地址并跳转。');

  /* ---------- K 硬件连接 ---------- */
  s('K',1,'LED 与 GPIO 之间串联电阻的主要作用是？',['提高电压','限制电流保护 LED 与引脚','增加亮度','储存电荷'],1,'限流电阻防止过流烧毁。');
  s('K',1,'3.3 V 供电、LED 压降约 2 V、限流 220Ω 时，电流约为？',['约 1 mA','约 6 mA','约 30 mA','约 100 mA'],1,'(3.3−2)/220 ≈ 5.9 mA。');
  j('K',1,'把 LED 直接接在 GPIO 与 GND 之间而不加限流电阻是安全的。',1,'会过流损坏 LED 或 GPIO，必须加限流电阻。');
  m('K',2,'Blue Pill 板载 LED 电路包含哪些元件/连接？',['PC13 引脚','220Ω 限流电阻','板载 LED','3.3V 电源'],[0,1,2,3],'3.3V → 220Ω → 板载 LED → PC13，低电平点亮；PA5 默认不在此电路中。');
  s('K',2,'按键一端接 GPIO、另一端接地时，GPIO 通常需要配置为？',['浮空输入且外加/启用上拉','推挽输出','开漏输出并写 1','模拟输入'],0,'上拉使未按下时为高，按下接地变低。');
  b('K',2,'电路图中 GND 表示____。','地','GND 是参考电位 0 V。');
  t('K','硬件连接',2,'Blue Pill 板载 LED 接在 PC13，程序写 0 后 LED 状态是？',['亮','灭','闪烁','短路'],0,'PC13 输出低电平时，3.3V 经电阻和 LED 流入芯片，形成压差而点亮。');
  s('K',3,'STM32 的 UART 与电脑 USB-TTL 模块连接时，正确交叉方式是？',['TX↔TX，RX↔RX','TX↔RX，RX↔TX，共 GND','只接 TX','只接 VCC'],1,'串口收发交叉并共地。');
  j('K',3,'SWD 调试至少需要 SWDIO、SWCLK 与 GND，通常还需 VCC 参考。',0,'SWD 标准连接包含 SWDIO、SWCLK、GND、VCC（可选 NRST）。');
  t('K','硬件连接',3,'接线检查提示「GPIOC 时钟未使能」，应首先修改？',['LED 颜色','代码中添加 HAL_RCC_GPIOC_CLK_ENABLE()','导线长度','LED 限流电阻'],1,'Blue Pill 板载 LED 在 PC13，外设无时钟时寄存器写入无效，需先使能 GPIOC 时钟。');

  /* ---------- L 嵌入式综合项目 ---------- */
  s('L',1,'按键控制 LED 的轮询方式是指？',['主循环不断读取引脚电平','依赖中断回调','使用 DMA 自动搬运','由定时器强制翻转'],0,'轮询是在 while(1) 中主动反复查询。');
  s('L',1,'相比轮询，外部中断的优势是？',['无需时刻查询，事件到来才响应','代码一定更短','不需要配置引脚','不需要电源'],0,'中断由硬件事件触发，CPU 不用空转等待。');
  j('L',1,'机械按键在按下瞬间可能出现抖动，需要消抖处理。',0,'机械触点抖动会造成多次电平跳变，需延时或滤波消抖。');
  t('L','实验任务',2,'要完成「Blue Pill 板载 LED 每 500 ms 闪烁」，代码中至少应包含？',['翻转 PC13 并延时 500 ms','只写一次 SET','关闭 GPIOC 时钟','设置 UART 波特率'],0,'循环内 HAL_GPIO_TogglePin(GPIOC, GPIO_PIN_13) + HAL_Delay(500)。');
  m('L',2,'温度超过阈值开风扇的闭环控制通常包含？',['温度采集（传感器/ADC）','阈值比较','风扇驱动输出','持续反馈调节'],[0,1,2,3],'闭环 = 采集 → 决策 → 执行 → 反馈。');
  b('L',2,'PWM 中高电平在一个周期内所占比例称为____。','占空比','Duty Cycle，决定平均输出功率。');
  t('L','实验任务',3,'串口收到字符「A」后点亮 Blue Pill 板载 LED，缺少的处理环节是？',['USART1 时钟使能、PA9/PA10 配置及 PC13 输出低电平','把 LED 接到 PA9','关闭 TIM2','把晶振改为 32.768 kHz'],0,'需先开 USART1 与 GPIOC 时钟，配置收发引脚，再让 PC13 输出低电平（有效电平由板卡配置表决定）。');
  s('L',3,'PWM 调光相比简单开关 LED 的优势是？',['可连续调节平均亮度','完全不耗电','不需要限流电阻','无需 GPIO'],0,'改变占空比即可平滑调节亮度。');
  j('L',3,'在 STM32 项目中可以把 RV32I 汇编直接下载到芯片运行。',1,'STM32 只执行 ARM Thumb 指令，RV32I 代码无法在其 Cortex-M3 上运行。');
  t('L','实验任务',3,'运行 HAL_GPIO_WritePin(GPIOC,GPIO_PIN_13,GPIO_PIN_RESET) 后板载 LED 未亮，排查顺序合理的是？',['查 GPIOC 时钟→查 PC13 模式→查板载 LED 接线→查有效电平','先换芯片→再改电源→最后看代码','先改 LED 颜色→再改电阻封装','直接认定 HAL 库有 Bug'],0,'按「时钟→模式→接线→有效电平」由内到外排查最有效；PC13 低电平才点亮。');

  /* ---------- 判分与渲染 ---------- */
  function byId(id) { return Q.find(x => x.id === id) || null; }
  function byCat(cat) { return Q.filter(x => x.cat === cat); }
  function counts() {
    return CATS.map(c => ({ ...c, count: byCat(c.id).length }));
  }

  function normalize(s) {
    return String(s == null ? '' : s).trim().toLowerCase().replace(/\s+/g, ' ').replace(/[，。；、]/g, x => ({ '，': ',', '。': '.', '；': ';', '、': ',' }[x] || x));
  }

  /* 返回 {correct, got, expect}，支持单选/多选/判断/填空/任务关键词 */
  function grade(item, userAnswer) {
    if (!item) return { correct: false, got: userAnswer, expect: '' };
    if (item.type === '多选') {
      const got = Array.isArray(userAnswer) ? userAnswer.slice().sort().join(',') : String(userAnswer || '');
      const expect = (item.answer || []).slice().sort().join(',');
      return { correct: got === expect, got, expect };
    }
    if (item.type === '填空' || item.type === '实验任务') {
      const got = normalize(userAnswer);
      const expect = normalize(item.answer);
      const ok = got && (got === expect || (item.type === '实验任务' && got.includes(expect)));
      return { correct: !!ok, got, expect };
    }
    return { correct: String(userAnswer) === String(item.answer), got: userAnswer, expect: item.answer };
  }

  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

  function render(viewState, storeData) {
    const cat = viewState.bankCat || 'A';
    const type = viewState.bankType || 'all';
    const level = viewState.bankLevel || 0;
    const wrongOnly = !!viewState.bankWrongOnly;
    const wrongSet = new Set((storeData && storeData.wrong) || []);
    let list = Q.filter(x => (cat === 'ALL' || x.cat === cat)
      && (type === 'all' || x.type === type)
      && (!level || x.level === level)
      && (!wrongOnly || wrongSet.has(x.id)));
    if (!list.length) list = Q.filter(x => x.cat === cat);
    const cur = list.find(x => x.id === viewState.bankQid) || list[0] || Q[0];
    const res = viewState.bankResult && viewState.bankResult.qid === cur.id ? viewState.bankResult : null;
    const rec = storeData && storeData.answers ? storeData.answers.filter(a => a.qid === cur.id) : [];
    const acc = rec.length ? Math.round(rec.filter(a => a.correct).length / rec.length * 100) : null;

    return `<div class="wrap bank-wrap">
      <div class="bank-head"><span class="guide-kicker">📚 A–L 十二类分级题库</span>
        <h1>按知识点分级练习 · 真实判分与错题本</h1>
        <p>共 ${Q.length} 道结构化题目，覆盖 ${TYPES.length} 种题型；每道题都有详细解析，答题结果写入本地学习档案。</p></div>
      <div class="bank-cats">${counts().map(c => `<button class="bank-cat ${c.id===cat?'on':''}" data-bank-cat="${c.id}">
        <b>${c.id}</b><span>${c.name}</span><i>${c.count} 题</i></button>`).join('')}
        <button class="bank-cat ${cat==='ALL'?'on':''}" data-bank-cat="ALL"><b>∑</b><span>全部题目</span><i>${Q.length} 题</i></button>
      </div>
      <div class="toolbar">
        <label>题型</label><select id="bankTypeSel"><option value="all">全部题型</option>${TYPES.map(t=>`<option value="${t}" ${t===type?'selected':''}>${t}</option>`).join('')}</select>
        <label>难度</label><select id="bankLevelSel"><option value="0">全部难度</option>${[1,2,3].map(l=>`<option value="${l}" ${l===level?'selected':''}>${['','★ 基础','★★ 提高','★★★ 进阶'][l]}</option>`).join('')}</select>
        <button class="btn ${wrongOnly?'warn':''}" id="bankWrongBtn">${wrongOnly ? '✓ 只看错题' : '只看错题'}（${wrongSet.size}）</button>
        <span class="tag">当前筛选 ${list.length} 题</span>
      </div>
      <div class="bank-grid">
        <div class="card bank-list"><h2>题单</h2><div class="body">
          ${list.map(x => `<button class="bank-qitem ${x.id===cur.id?'on':''}" data-bank-q="${x.id}">
            <span>${x.id}</span><b>${esc(x.stem.slice(0, 36))}${x.stem.length>36?'…':''}</b>${wrongSet.has(x.id)?'<i class="bad">错</i>':''}</button>`).join('')}
        </div></div>
        <div class="card bank-detail"><h2>${cur.id} · ${cur.cat} 类 · ${cur.type} <span class="tag o">${['','★ 基础','★★ 提高','★★★ 进阶'][cur.level]}</span></h2>
          <div class="body">
            <div class="bank-stem">${esc(cur.stem)}</div>
            ${cur.options ? `<div class="bank-opts">${cur.options.map((o,i) =>
              cur.type === '多选'
                ? `<label class="bank-opt"><input type="checkbox" name="bankAns" value="${i}"> ${String.fromCharCode(65+i)}. ${esc(o)}</label>`
                : `<label class="bank-opt"><input type="radio" name="bankAns" value="${i}"> ${String.fromCharCode(65+i)}. ${esc(o)}</label>`).join('')}</div>`
              : `<div class="bank-fill"><input type="text" id="bankTextAns" placeholder="在此填写答案"></div>`}
            <div class="bank-actions">
              <button class="btn p" id="bankSubmit">提交判分</button>
              <button class="btn" id="bankNext">下一题 →</button>
              ${acc !== null ? `<span class="tag">本题历史正确率 ${acc}%</span>` : '<span class="tag o">尚未作答</span>'}
            </div>
            ${res ? `<div class="bank-res ${res.correct ? 'ok' : 'bad'}">
              <b>${res.correct ? '✓ 回答正确' : '✕ 回答错误'}</b>　正确答案：${esc(String(res.expect))}<br>
              <div class="bank-exp"><b>解析：</b>${esc(cur.explain)}</div></div>` : ''}
          </div>
        </div>
      </div>
    </div>`;
  }

  const API = { CATS, TYPES, QUESTIONS: Q, byId, byCat, counts, grade, render };
  root.MLP_BANK = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
