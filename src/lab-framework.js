/* =========================================================================
 * lab-framework.js —— 统一实验教学框架
 * 布局：左 实验说明/知识/接线/思考题 · 中 硬件二维图 · 右 代码编辑 · 底 日志/寄存器/结果
 * 每个实验拥有独立状态；STM32 与 RV32I 严格分离，不共用指令执行规则。
 * ========================================================================= */
(function (root) {
  'use strict';

  const EXPERIMENTS = [
    {
      id: 'stm32-led', title: 'STM32F103C8T6 · PC13 板载 LED', arch: 'ARM Cortex-M3 / HAL',
      sim: 'stm32', target: 'lab', starterCode: STM32_SIM.BOARD_PROFILES[STM32_SIM.DEFAULT_PROFILE].starterCode,
      goal: '按 Blue Pill 板级配置，通过执行 C/HAL 代码让 PC13 输出低电平（0）点亮板载 LED；输出高电平（1）熄灭；PA5 默认为普通 GPIO，不影响板载 LED。',
      knowledge: ['开时钟：RCC_APB2ENR bit4（IOPCEN）', '配模式：GPIOC_CRH 中 PC13 的 4 位 = 推挽输出 10 MHz', '写电平：GPIOC_ODR bit13 = 0 低电平点亮 / 1 高电平熄灭'],
      connection: 'Blue Pill 板载 LED：3.3V → 220Ω 限流电阻 → 板载 LED 正极 → 板载 LED 负极 → PC13（LQFP48 第 2 脚，低电平点亮）。3.3V 电源指示灯独立常亮，不受代码控制。PA5 默认不接 LED。',
      question: { qid: 'lab-stm32-led-1', text: '在 Blue Pill 板上执行 HAL_GPIO_WritePin(GPIOC, GPIO_PIN_13, GPIO_PIN_SET) 后会发生什么？', options: ['PC13 输出低电平，板载 LED 亮', 'PC13 输出高电平，板载 LED 灭', 'PA5 外接 LED 被点亮', '3.3V 电源指示灯熄灭'], answer: 1, explain: 'Blue Pill 板载 LED 为低电平点亮：PC13 写 1（高电平）时 LED 两端无压差，熄灭；3.3V 电源灯不受代码控制。' },
    },
    {
      id: 'stm32-button', title: 'STM32 · PA0 按键控制板载 LED', arch: 'ARM Cortex-M3 / HAL',
      sim: 'stm32', target: 'lab', runSteps: 16, controls: ['pa0'],
      goal: '点击虚拟 PA0 按键改变 GPIOA_IDR bit0，主循环用 HAL_GPIO_ReadPin 读取按键并写 GPIOC_ODR，按 Blue Pill 低电平点亮规则控制 PC13 板载 LED。',
      knowledge: ['开时钟：RCC_APB2ENR bit2（GPIOA）与 bit4（GPIOC）', '配模式：PA0 为浮空/上拉输入（GPIOA_CRL），PC13 为推挽输出（GPIOC_CRH）', '读输入：HAL_GPIO_ReadPin 读取 GPIOA_IDR bit0，条件判断后写 GPIOC_ODR bit13'],
      connection: '按键一端接 3.3V、另一端接 PA0（LQFP48 第 10 脚，按下为高电平）；板载 LED 为 3.3V → 220Ω → LED → PC13（低电平点亮）。3.3V 电源指示灯常亮，不受代码控制。',
      starterCode: [
        '#include "stm32f1xx_hal.h"',
        'int main(void) {',
        '  HAL_RCC_GPIOA_CLK_ENABLE();',
        '  HAL_RCC_GPIOC_CLK_ENABLE();',
        '  GPIO_InitTypeDef GPIO_InitStruct = {0};',
        '  GPIO_InitStruct.Pin = GPIO_PIN_0;',
        '  GPIO_InitStruct.Mode = GPIO_MODE_INPUT;',
        '  GPIO_InitStruct.Pull = GPIO_PULLUP;',
        '  HAL_GPIO_Init(GPIOA, &GPIO_InitStruct);',
        '  GPIO_InitStruct.Pin = GPIO_PIN_13;',
        '  GPIO_InitStruct.Mode = GPIO_MODE_OUTPUT_PP;',
        '  HAL_GPIO_Init(GPIOC, &GPIO_InitStruct);',
        '  HAL_GPIO_WritePin(GPIOC, GPIO_PIN_13, GPIO_PIN_SET);',
        '  while(1) {',
        '    btn = HAL_GPIO_ReadPin(GPIOA, GPIO_PIN_0);',
        '    if (btn == 1) {',
        '      HAL_GPIO_WritePin(GPIOC, GPIO_PIN_13, GPIO_PIN_RESET);',
        '    } else {',
        '      HAL_GPIO_WritePin(GPIOC, GPIO_PIN_13, GPIO_PIN_SET);',
        '    }',
        '  }',
        '}',
      ].join('\n'),
      question: { qid: 'lab-stm32-button', text: '在 Blue Pill 上按住 PA0 按键（PA0 = 1）后，主循环执行结果是什么？', options: ['PC13 输出低电平，板载 LED 亮', 'PC13 输出高电平，板载 LED 灭', 'PA5 输出高电平，板载 LED 亮', '3.3V 电源指示灯熄灭'], answer: 0, explain: 'HAL_GPIO_ReadPin 读到 GPIOA_IDR bit0 = 1，if (btn == 1) 成立，写 GPIOC_ODR bit13 = 0；Blue Pill 板载 LED 低电平点亮。' },
    },
    {
      id: 'stm32-timer', title: 'STM32 · TIM2 定时器与延时', arch: 'ARM Cortex-M3 / TIM2',
      sim: 'stm32', target: 'lab', runSteps: 30, controls: [],
      goal: '通过 TIM2 预分频 PSC、自动重装载 ARR 与 HAL_Delay 观察定时器计数 TIM2_CNT 如何随虚拟时间推进，并同步翻转 PC13 板载 LED。',
      knowledge: ['PSC 预分频：72 MHz ÷ (PSC+1) 决定计数频率', 'ARR 自动重装载：TIM2_CNT 计到 ARR 后回绕到 0', 'HAL_Delay(ms) 推进虚拟时间，TIM2 启动时同步推进 TIM2_CNT'],
      connection: 'TIM2 是 Cortex-M3 内部外设，不额外占用 GPIO 引脚；本实验同时驱动 PC13 板载 LED（3.3V → 220Ω → LED → PC13，低电平点亮）作为节拍指示。',
      starterCode: [
        '#include "stm32f1xx_hal.h"',
        'int main(void) {',
        '  __HAL_RCC_TIM2_CLK_ENABLE();',
        '  HAL_RCC_GPIOC_CLK_ENABLE();',
        '  GPIO_InitTypeDef GPIO_InitStruct = {0};',
        '  GPIO_InitStruct.Pin = GPIO_PIN_13;',
        '  GPIO_InitStruct.Mode = GPIO_MODE_OUTPUT_PP;',
        '  HAL_GPIO_Init(GPIOC, &GPIO_InitStruct);',
        '  htim2.Instance = TIM2;',
        '  htim2.Init.Prescaler = 72;',
        '  htim2.Init.Period = 999;',
        '  HAL_TIM_Base_Init(&htim2);',
        '  HAL_TIM_Base_Start(&htim2);',
        '  HAL_GPIO_WritePin(GPIOC, GPIO_PIN_13, GPIO_PIN_RESET);',
        '  HAL_Delay(250);',
        '  HAL_GPIO_WritePin(GPIOC, GPIO_PIN_13, GPIO_PIN_SET);',
        '  HAL_Delay(300);',
        '  HAL_TIM_Base_Stop(&htim2);',
        '}',
      ].join('\n'),
      question: { qid: 'lab-stm32-timer', text: 'TIM2 的 ARR = 999、PSC = 72，启动后依次执行 HAL_Delay(250) 与 HAL_Delay(300)，TIM2_CNT 为多少？', options: ['250', '300', '550', '1000'], answer: 2, explain: 'TIM2_Base_Start 将 TIM2_CNT 清零，两次延时累计 550 ms，计数同步推进到 550（未达到 ARR=999，不回绕）。' },
    },
    {
      id: 'stm32-pwm', title: 'STM32 · TIM2_CH1 PWM 调光', arch: 'ARM Cortex-M3 / TIM2 PWM',
      sim: 'stm32', target: 'lab', runSteps: 20, controls: ['pwm'],
      goal: '设置 TIM2 的 ARR 与 CCR1，观察 PWM 占空比 = CCR1 / ARR 如何由寄存器真实计算，并可用快捷按钮写入不同占空比。',
      knowledge: ['PWM 周期由 ARR 决定，高电平时间由 CCR1 决定', '占空比 = CCR1 ÷ (ARR + 1) × 100%（教学模型按 CCR1/ARR 计算）', '改变占空比本质是写 TIM2_CCR1 寄存器，而不是播放亮度动画'],
      connection: 'TIM2_CH1 可复用映射到 PA0（LQFP48 第 10 脚）；外接 LED 需通过 PA0 → 220Ω 限流电阻 → LED → GND 构建（本板卡默认未创建该外接电路，仅展示 PWM 占空比波形）。板载 PC13 LED 与 3.3V 电源灯不受影响。',
      starterCode: [
        '#include "stm32f1xx_hal.h"',
        'int main(void) {',
        '  __HAL_RCC_TIM2_CLK_ENABLE();',
        '  htim2.Instance = TIM2;',
        '  htim2.Init.Prescaler = 72;',
        '  htim2.Init.Period = 100;',
        '  HAL_TIM_PWM_Init(&htim2);',
        '  HAL_TIM_PWM_Start(&htim2, TIM_CHANNEL_1);',
        '  __HAL_TIM_SET_COMPARE(&htim2, TIM_CHANNEL_1, 65);',
        '}',
      ].join('\n'),
      question: { qid: 'lab-stm32-pwm', text: 'TIM2_ARR = 100、TIM2_CCR1 = 65 时，PWM 占空比是多少？', options: ['35%', '50%', '65%', '100%'], answer: 2, explain: '占空比 = CCR1 / ARR = 65 / 100 = 65%；修改 CCR1 才是真正改变 PWM 输出。' },
    },
    {
      id: 'stm32-uart', title: 'STM32 · USART1 串口收发', arch: 'ARM Cortex-M3 / USART1',
      sim: 'stm32', target: 'lab', runSteps: 20, controls: ['uart'],
      goal: '使能 USART1 时钟，通过 PA9(TX) 发送 READY，从 PA10(RX) 接收字符并解析 ASCII 值 65（字符 A），由真实代码决定是否回复 OK。',
      knowledge: ['USART1 时钟位：RCC_APB2ENR bit14（USART1EN）', '发送：HAL_UART_Transmit 写 USART1_DR 并记录 PA9/TX 输出', '接收：HAL_UART_Receive 读 USART1_DR，ASCII「A」= 65'],
      connection: 'USART1_TX = PA9（LQFP48 第 30 脚），USART1_RX = PA10（第 31 脚）；与电脑 USB-TTL 交叉接线（TX↔RX、RX↔TX）并共 GND。板载 PC13 LED 与 3.3V 电源灯不受串口代码影响。',
      starterCode: [
        '#include "stm32f1xx_hal.h"',
        'int main(void) {',
        '  HAL_RCC_USART1_CLK_ENABLE();',
        '  HAL_UART_Transmit(&huart1, (uint8_t*)"READY", 5, 100);',
        '  HAL_UART_Receive(&huart1, (uint8_t*)rxBuf, 1, 100);',
        '  if (rxBuf == 65) {',
        '    HAL_UART_Transmit(&huart1, (uint8_t*)"OK", 2, 100);',
        '  } else {',
        '    HAL_UART_Transmit(&huart1, (uint8_t*)"ERR", 3, 100);',
        '  }',
        '}',
      ].join('\n'),
      question: { qid: 'lab-stm32-uart', text: 'USART1 收到字符「A」（ASCII 65）后，这段程序会从 PA9 发送什么？', options: ['READY', 'OK', 'ERR', '无发送'], answer: 1, explain: 'HAL_UART_Receive 将 USART1_DR = 0x41(65) 存入 rxBuf，if (rxBuf == 65) 成立，执行 HAL_UART_Transmit("OK")。' },
    },
    {
      id: 'stm32-exti', title: 'STM32 · PA0 外部中断 EXTI0', arch: 'ARM Cortex-M3 / NVIC EXTI',
      sim: 'stm32', target: 'lab', runSteps: 24, controls: ['exti'],
      goal: '配置 PA0 → EXTI0 上升沿中断并使能 NVIC；点击按键产生真实上升沿后置位 EXTI_PR，CPU 跳转 EXTI0_IRQHandler 翻转 PC13 板载 LED 并清除挂起标志。',
      knowledge: ['AFIO_EXTICR1 选择 EXTI0 输入线来源（PA0）', 'EXTI_IMR / EXTI_RTSR 使能中断与上升沿触发，EXTI_PR 记录挂起', 'NVIC 使能后才进入 EXTI0_IRQHandler；中断返回前须清 EXTI_PR'],
      connection: 'PA0 按键按下产生 0→1 上升沿，经 AFIO 映射到 EXTI0；板载 LED 接 PC13（低电平点亮，3.3V → 220Ω → LED → PC13）。3.3V 电源指示灯常亮且与中断无关。',
      starterCode: [
        '#include "stm32f1xx_hal.h"',
        'int main(void) {',
        '  __HAL_RCC_AFIO_CLK_ENABLE();',
        '  HAL_RCC_GPIOA_CLK_ENABLE();',
        '  HAL_RCC_GPIOC_CLK_ENABLE();',
        '  GPIO_InitTypeDef GPIO_InitStruct = {0};',
        '  GPIO_InitStruct.Pin = GPIO_PIN_0;',
        '  GPIO_InitStruct.Mode = GPIO_MODE_INPUT;',
        '  HAL_GPIO_Init(GPIOA, &GPIO_InitStruct);',
        '  GPIO_InitStruct.Pin = GPIO_PIN_13;',
        '  GPIO_InitStruct.Mode = GPIO_MODE_OUTPUT_PP;',
        '  HAL_GPIO_Init(GPIOC, &GPIO_InitStruct);',
        '  HAL_GPIO_WritePin(GPIOC, GPIO_PIN_13, GPIO_PIN_SET);',
        '  HAL_GPIO_EXTI_IT_Config(GPIOA, GPIO_PIN_0, EXTI_TRIGGER_RISING);',
        '  HAL_NVIC_EnableIRQ(EXTI0_IRQn);',
        '  while(1) {}',
        '}',
        'void EXTI0_IRQHandler(void) {',
        '  if (EXTI_GetITStatus(EXTI_Line0) == SET) {',
        '    HAL_GPIO_TogglePin(GPIOC, GPIO_PIN_13);',
        '    HAL_GPIO_EXTI_ClearITPendingBit(GPIO_PIN_0);',
        '  }',
        '}',
      ].join('\n'),
      question: { qid: 'lab-stm32-exti', text: 'PA0 产生上升沿并进入 EXTI0_IRQHandler 后，板载 PC13 LED 会发生什么？', options: ['保持熄灭，因为主循环没有读按键', '翻转一次：由灭变亮（PC13 变 0）', '3.3V 电源指示灯熄灭', 'PA5 外接 LED 被点亮'], answer: 1, explain: '中断服务程序执行 HAL_GPIO_TogglePin(GPIOC, GPIO_PIN_13)，把 PC13 从 1 翻转为 0；Blue Pill 低电平点亮，板载 LED 亮，随后清除 EXTI_PR。' },
    },
    {
      id: 'rv32i-add', title: 'RV32I · ADD 指令数据流', arch: 'RISC-V RV32I / ISA',
      sim: 'rv32i', target: 'lab',
      starterCode: 'addi t0, x0, 3\naddi t1, x0, 4\nadd t2, t0, t1\nsw t2, 0(sp)',
      goal: '单步观察 ADD 指令：读两个寄存器 → ALU 相加 → 写回目标寄存器，并查看五阶段硬件变化。',
      knowledge: ['RV32I 是 RISC-V 的 32 位基础整数指令集', 'R 型：funct7 + rs2 + rs1 + funct3 + rd + opcode', 'PC 顺序执行每次 +4 字节'],
      connection: '与 STM32 实验无关：使用 RV32I 独立模拟器与数据通路，不套用 Cortex-M 外设模型。',
      question: { qid: 'lab-rv32i-add-1', text: 'ADD 指令的结果在哪个阶段写回目标寄存器？', options: ['IF', 'ID', 'EX', 'WB'], answer: 3, explain: 'EX 阶段 ALU 算出结果，WB（写回）阶段把结果写入 rd 寄存器。' },
    },
  ];

  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

  /* 实验说明完全由当前板卡配置表推导：换板后目标、知识、接线、思考题同步更新 */
  function lessonFor(exp, hw) {
    if (!exp || exp.id !== 'stm32-led' || !hw || !hw.profile) return exp;
    const prof = hw.profile;
    const led = prof.onboardLed;
    const ext = prof.externalLed;
    const ledActive = led.activeLevel === 0 ? '低电平点亮' : '高电平点亮';
    const extActive = ext.activeLevel === 0 ? '低电平点亮' : '高电平点亮';
    const ledPinReg = led.port === 'GPIOC' ? 'GPIOC_CRH' : (led.port + (led.bit < 8 ? '_CRL' : '_CRH'));
    const ledOdrReg = led.port + '_ODR';
    const knowledge = [
      `开时钟：RCC_APB2ENR bit4（IOPCEN，使能 ${led.port}）`,
      `配模式：${ledPinReg} 中 ${led.pin} 的 4 位 = 推挽输出 10 MHz`,
      `写电平：${ledOdrReg} bit${led.bit} = ${led.activeLevel} ${ledActive} / ${1 - led.activeLevel} 熄灭`,
    ];
    let connection = `${prof.boardName} 板载 LED：${led.connection}（${led.pin} = LQFP48 第 ${led.num} 脚，${ledActive}）。${prof.powerLed.note}。`;
    let goal = `按 ${prof.boardName} 板级配置，通过执行 C/HAL 代码让 ${led.pin} 输出 ${led.activeLevel}（${ledActive}）点亮板载 LED，输出 ${1 - led.activeLevel} 熄灭；${ext.enabled ? `同时按已创建的外接电路控制 ${ext.pin} 外接 LED` : `${ext.pin} 默认为普通 GPIO，不影响板载 LED`}。`;
    let question = {
      qid: `lab-stm32-led-${prof.id}`,
      text: `在 ${prof.boardName} 上执行 HAL_GPIO_WritePin(GPIOC, GPIO_PIN_13, GPIO_PIN_SET) 后会发生什么？`,
      options: [`${led.pin} 输出低电平，板载 LED 亮`, `${led.pin} 输出高电平，板载 LED 灭`, `${ext.pin} 外接 LED 被点亮`, '3.3V 电源指示灯熄灭'],
      answer: 1,
      explain: `${prof.boardName} 板载 LED 为${ledActive}：${led.pin} 写 1（高电平）时 LED 两端无压差，熄灭；${prof.powerLed.label}不受代码控制。`,
    };
    if (ext.enabled) {
      const extPortBit = ext.port === 'GPIOA' ? 2 : 3;
      const extPinReg = ext.port + (ext.bit < 8 ? '_CRL' : '_CRH');
      knowledge.push(`外接电路：RCC_APB2ENR bit${extPortBit}（使能 ${ext.port}）`);
      knowledge.push(`配模式：${extPinReg} 中 ${ext.pin} 的 4 位 = 推挽输出 10 MHz`);
      knowledge.push(`写电平：${ext.port}_ODR bit${ext.bit} = ${ext.activeLevel} 外接 LED ${extActive}`);
      connection += ` 已创建的外接电路：${ext.connection}。`;
      question = {
        qid: `lab-stm32-led-${prof.id}`,
        text: `在 ${prof.boardName} 上执行 HAL_GPIO_WritePin(GPIOA, GPIO_PIN_5, GPIO_PIN_SET) 后会发生什么？`,
        options: [`${led.pin} 输出低电平，板载 LED 亮`, `${led.pin} 输出高电平，板载 LED 灭`, `${ext.pin} 外接 LED 被点亮（${extActive}）`, '3.3V 电源指示灯熄灭'],
        answer: 2,
        explain: `该板卡配置表已为 ${ext.pin} 创建外接 LED 电路（${extActive}），GPIOA_ODR bit5 = 1 时外接 LED 点亮；${led.pin} 板载 LED 与 ${prof.powerLed.label}均不受影响。`,
      };
    }
    return { ...exp, goal, knowledge, connection, question };
  }

  /* 由板卡配置表驱动的二维示意图：同一个 LED 状态贯穿 C 代码 / 寄存器 / 引脚 / 硬件图 */
  function boardSVG(hw, exp) {
    const p = hw.pins;
    const prof = hw.profile;
    const led = hw.led;
    const ext = hw.externalLed;
    const expId = exp ? exp.id : 'stm32-led';
    const pinColor = id => p[id] && p[id].level ? '#d97706' : '#94a3b8';
    const pin = (id, x, y, label) => `<g class="st-pin" data-stm-pin="${id}" style="cursor:pointer">
      <rect x="${x}" y="${y}" width="26" height="13" rx="2" fill="${pinColor(id)}" stroke="#475569" stroke-width="0.6"/>
      <text x="${x + 13}" y="${y + 10}" text-anchor="middle" font-size="8" fill="#fff" font-weight="700">${label}</text>
      <title>${id} · ${p[id] ? p[id].mode + ' · ' + p[id].outputState : ''}${id === led.pin ? ` · 板载 LED（${led.activeLevel === 0 ? '低电平点亮' : '高电平点亮'}）` : ''}</title>
    </g>`;
    const r = hw.regs || {};
    let expPanel = '';
    if (expId === 'stm32-button') expPanel = `PA0 按键输入 = ${p.PA0.level}（${p.PA0.level ? '按下' : '松开'}）· GPIOA_IDR bit0 = ${(r.GPIOA_IDR || 0) & 1} → 代码读取后写 GPIOC_ODR bit13 = ${(r.GPIOC_ODR >> 13) & 1} → 板载 LED ${led.on ? '亮' : '灭'}（低电平点亮）`;
    else if (expId === 'stm32-timer') expPanel = `TIM2 计数：PSC = ${r.TIM2_PSC} · ARR = ${r.TIM2_ARR} · CNT = ${r.TIM2_CNT} · CR1 = ${(r.TIM2_CR1 || 0) & 1 ? '运行中' : '停止'} · 虚拟时间 ${hw.timeMs} ms`;
    else if (expId === 'stm32-pwm') expPanel = `TIM2_CH1 PWM：CCR1 = ${r.TIM2_CCR1} / ARR = ${r.TIM2_ARR} → 占空比 ${hw.pwmDuty}%`;
    else if (expId === 'stm32-uart') expPanel = `USART1：TX(PA9) 已发送 ${hw.tx.length} 段 · RX(PA10) 字符「${hw.rx || '无'}」· USART1_DR = 0x${(r.USART1_DR || 0).toString(16).toUpperCase().padStart(8, '0')}`;
    else if (expId === 'stm32-exti') expPanel = `EXTI0：IMR=${hw.exti.enabled ? 1 : 0} · RTSR=${hw.exti.rising ? 1 : 0} · NVIC=${hw.exti.nvic ? 1 : 0} · PR=${hw.exti.pending ? 1 : 0} · ISR=${hw.exti.hasIsr ? '已定义' : '未定义'} → PC13 = ${(r.GPIOC_ODR >> 13) & 1}（板载 LED ${led.on ? '亮' : '灭'}）`;
    const pwmBar = expId === 'stm32-pwm'
      ? `<rect x="40" y="408" width="680" height="14" rx="7" fill="#e2e8f0"/><rect x="40" y="408" width="${Math.round(680 * hw.pwmDuty / 100)}" height="14" rx="7" fill="#1d4ed8"/><text x="730" y="419" font-size="10" fill="#1d4ed8" font-weight="700">${hw.pwmDuty}%</text>` : '';
    return `<svg class="stm-board" viewBox="0 0 760 470" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <filter id="ledGlow"><feGaussianBlur stdDeviation="5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      </defs>
      <rect x="0" y="0" width="760" height="470" rx="14" fill="#f1f5f9"/>
      <!-- 开发板（型号与板级配置由 BOARD_PROFILES 决定） -->
      <rect x="40" y="34" width="450" height="282" rx="10" fill="#0e7490" stroke="#0e5a70" stroke-width="2"/>
      <text x="60" y="55" font-size="12" fill="#e0f2fe" font-weight="700">${esc(prof.boardName)}</text>
      <text x="60" y="71" font-size="9" fill="#bae6fd">LQFP48 · ARM Cortex-M3 · 64 KB Flash / 20 KB SRAM</text>
      <text x="60" y="87" font-size="9" fill="#fde68a" font-weight="700">板级配置：板载 LED = ${led.pin}（${led.activeLevel === 0 ? '低电平点亮' : '高电平点亮'}）· ${ext.connected ? `${ext.pin} 已创建外接 LED 电路（${ext.activeLevel === 0 ? '低电平点亮' : '高电平点亮'}）` : `${ext.pin} 默认普通 GPIO`}</text>
      <!-- 左右排针 -->
      <g class="st-headers">
        ${['PA0','PA1','PA2','PA3','PA4','PA5','PA6','PA7','PB0','PB1'].map((id,i)=>pin(id, 50, 100+i*19, id)).join('')}
        ${['PA9','PA10','PA13','PA14','PC13','NRST','BOOT0'].map((id,i)=>pin(id, 430, 100+i*22, id)).join('')}
      </g>
      <!-- 主控芯片 -->
      <g class="st-mcu" data-stm-chip="1" style="cursor:pointer">
        <rect x="192" y="112" width="136" height="122" rx="7" fill="#1e293b" stroke="#0f172a" stroke-width="2"/>
        <circle cx="202" cy="122" r="3" fill="#94a3b8"/>
        <text x="260" y="156" text-anchor="middle" font-size="12" fill="#f8fafc" font-weight="700">STM32</text>
        <text x="260" y="175" text-anchor="middle" font-size="11" fill="#cbd5e1">F103C8T6</text>
        <text x="260" y="196" text-anchor="middle" font-size="8.5" fill="#93c5fd">Cortex-M3 · LQFP48</text>
        <text x="260" y="216" text-anchor="middle" font-size="8" fill="#fbbf24">ARM Thumb-2（非 RV32I）</text>
      </g>
      <!-- 板载 LED 连线与有效电平提示（由板卡配置表决定） -->
      <g class="st-onboard-circuit">
        <rect x="60" y="298" width="410" height="62" rx="8" fill="#083344" stroke="#22d3ee" stroke-width="1"/>
        <text x="72" y="314" font-size="9" fill="#a5f3fc" font-weight="700">板载可编程 LED 电路（${led.pin} ${led.activeLevel === 0 ? '低电平点亮' : '高电平点亮'}）</text>
        <text x="72" y="330" font-size="8.5" fill="#e0f2fe">${esc(led.connection.replace(/板载 LED 正极/g, 'LED+').replace(/板载 LED 负极/g, 'LED-').replace(/限流电阻/g, '电阻'))}（第 ${led.num} 脚）</text>
        <text x="72" y="348" font-size="9" fill="#fde68a" font-weight="700">${led.pin} = ${led.level === null ? '未配置' : led.level}（${led.mode || '—'}）→ 板载 LED ${led.on ? '亮' : '灭'}</text>
        <g class="st-part" data-stm-part="板载限流电阻" style="cursor:pointer">
          <rect x="292" y="320" width="34" height="22" rx="3" fill="#fef3c7" stroke="#d97706"/>
          <text x="309" y="334" text-anchor="middle" font-size="8" fill="#92400e">220Ω</text>
        </g>
        <g class="st-part" data-stm-pin="${led.pin}" style="cursor:pointer">
          <circle cx="385" cy="331" r="12" fill="${led.on ? '#ffd65c' : '#334155'}" stroke="#94a3b8" stroke-width="1.5" ${led.on ? 'filter="url(#ledGlow)"' : ''}/>
          <text x="385" y="334" text-anchor="middle" font-size="8" fill="#0f172a" font-weight="700">LED</text>
          <text x="405" y="334" font-size="9" fill="${led.on ? '#ffd65c' : '#cbd5e1'}" font-weight="700">${led.on ? '亮' : '灭'}</text>
        </g>
        <path d="M 350 331 L 373 331" stroke="#67e8f9" stroke-width="2"/>
        <path d="M 397 331 L 446 331" stroke="${led.level === 0 ? '#ffd65c' : '#64748b'}" stroke-width="2"/>
      </g>
      <!-- 3.3V 电源指示灯（独立于用户代码） -->
      <g class="st-part" data-stm-part="3.3V 电源指示灯" style="cursor:pointer">
        <rect x="300" y="248" width="176" height="40" rx="7" fill="#e6f5ec" stroke="#16803c"/>
        <circle cx="318" cy="268" r="7" fill="${hw.powerOn ? '#22c55e' : '#94a3b8'}" ${hw.powerOn ? 'filter="url(#ledGlow)"' : ''}/>
        <text x="334" y="265" font-size="9" fill="#14532d" font-weight="700">3.3V 电源指示灯 · 常亮</text>
        <text x="334" y="279" font-size="8" fill="#166534">独立供电，不受用户代码控制</text>
      </g>
      <!-- 晶振 / SWD / UART -->
      <g class="st-part" data-stm-part="晶振" style="cursor:pointer">
        <rect x="60" y="248" width="76" height="22" rx="3" fill="#e2e8f0" stroke="#64748b"/>
        <text x="98" y="263" text-anchor="middle" font-size="9" fill="#334155">8 MHz 晶振</text>
      </g>
      <g class="st-part" data-stm-part="SWD" style="cursor:pointer">
        <rect x="150" y="248" width="70" height="22" rx="3" fill="#e2e8f0" stroke="#64748b"/>
        <text x="185" y="263" text-anchor="middle" font-size="9" fill="#334155">SWD 调试</text>
      </g>
      <g class="st-part" data-stm-part="UART" style="cursor:pointer">
        <rect x="230" y="248" width="62" height="22" rx="3" fill="#e2e8f0" stroke="#64748b"/>
        <text x="261" y="263" text-anchor="middle" font-size="9" fill="#334155">USART1</text>
      </g>
      <!-- 虚拟面包板 / 外接电路区 -->
      <rect x="515" y="34" width="230" height="282" rx="10" fill="#fff" stroke="#cbd5e1" stroke-width="1.5"/>
      <text x="530" y="56" font-size="11.5" fill="#1d4ed8" font-weight="700">虚拟面包板 · 外接电路</text>
      ${ext.connected ? `<text x="530" y="73" font-size="9" fill="#64748b">${esc(ext.connection)}</text>
        <path d="M 76 238 L 76 326 L 560 326 L 560 168" fill="none" stroke="${p[ext.pin] && p[ext.pin].level ? '#d97706' : '#94a3b8'}" stroke-width="2.5"/>
        <g class="st-part" data-stm-part="外接限流电阻" style="cursor:pointer">
          <rect x="548" y="120" width="24" height="48" rx="3" fill="#fef3c7" stroke="#d97706"/>
          <text x="560" y="140" text-anchor="middle" font-size="8.5" fill="#92400e">220Ω</text>
        </g>
        <g class="st-led" data-stm-pin="${ext.pin}" style="cursor:pointer">
          <circle cx="560" cy="100" r="15" fill="${ext.on ? '#ffd65c' : '#e2e8f0'}" stroke="#64748b" stroke-width="1.5" ${ext.on ? 'filter="url(#ledGlow)"' : ''}/>
          <text x="560" y="104" text-anchor="middle" font-size="11" fill="#334155">LED</text>
          <text x="590" y="104" font-size="10" fill="${ext.on ? '#16803c' : '#64748b'}" font-weight="700">${ext.on ? '亮' : '灭'}</text>
        </g>
        <path d="M 560 168 L 560 115" stroke="${p[ext.pin] && p[ext.pin].level ? '#d97706' : '#94a3b8'}" stroke-width="2.5"/>
        <path d="M 560 85 L 560 60 L 690 60 L 690 240" fill="none" stroke="#64748b" stroke-width="2"/>
        <path d="M 680 240 L 700 240 L 690 256 Z" fill="#64748b"/>
        <text x="685" y="275" text-anchor="middle" font-size="9.5" fill="#475569">GND</text>
        <text x="530" y="202" font-size="8.5" fill="#1d4ed8" font-weight="700">${ext.pin} = ${ext.level === null ? '未配置' : ext.level} → 外接 LED ${ext.on ? '亮' : '灭'}</text>`
        : `<rect x="530" y="88" width="200" height="104" rx="8" fill="#f8fafc" stroke="#cbd5e1" stroke-dasharray="5 3"/>
           <text x="630" y="116" text-anchor="middle" font-size="10" fill="#475569" font-weight="700">未创建外接 LED 电路</text>
           <text x="630" y="136" text-anchor="middle" font-size="8.5" fill="#64748b">${ext.pin} 仅为普通 GPIO / 扩展排针</text>
           <text x="630" y="154" text-anchor="middle" font-size="8.5" fill="#64748b">修改 ${ext.pin} 不会改变板载 ${led.pin} LED</text>
           <text x="630" y="176" text-anchor="middle" font-size="8.5" fill="#1d4ed8">切换板卡配置可启用 PA5 外接电路</text>`}
      <!-- 按键 PA0 -->
      <g class="st-part" data-stm-pin="PA0" style="cursor:pointer">
        <rect x="620" y="220" width="100" height="60" rx="8" fill="${p.PA0.level ? '#e6f5ec' : '#f8fafc'}" stroke="#cbd5e1"/>
        <circle cx="670" cy="250" r="14" fill="${p.PA0.level ? '#16803c' : '#94a3b8'}"/>
        <text x="670" y="254" text-anchor="middle" font-size="9" fill="#fff">PA0</text>
        <text x="670" y="292" text-anchor="middle" font-size="9" fill="#64748b">${p.PA0.level ? '按下 · 高电平' : '松开 · 低电平'}</text>
      </g>
      <text x="40" y="368" font-size="10" fill="#475569">点任意引脚或部件查看：引脚编号 · 功能 · 模式 · 电平 · 寄存器 · 对应 C 代码 · 通俗解释</text>
      <text x="40" y="390" font-size="10" fill="#d97706">架构边界：本板为 ARM Cortex-M3，执行 ARM Thumb 指令，与 RV32I 路线完全分离；换板必须改板卡配置表。</text>
      ${expPanel ? `<rect x="40" y="400" width="680" height="${expId === 'stm32-pwm' ? 30 : 50}" rx="7" fill="#fff" stroke="#94a3b8" stroke-width="1"/>
        <text x="54" y="420" font-size="9.5" fill="#1d4ed8" font-weight="700">${esc(expPanel)}</text>
        ${expId === 'stm32-uart' && hw.tx.length ? `<text x="54" y="438" font-size="9" fill="#334155">最近发送：${esc(hw.tx.slice(-3).join(' | '))}</text>` : ''}
        ${pwmBar}` : ''}
    </svg>`;
  }

  function stateKey(expId) { return 'lab:' + expId; }

  /* 统一实验框架主视图 */
  function render(viewState, storeData) {
    const exp = EXPERIMENTS.find(e => e.id === viewState.labExp) || EXPERIMENTS[0];
    const ls = viewState.labs[exp.id];
    const storeExp = (storeData && storeData.experiments && storeData.experiments[exp.id]) || {};
    const isStm = exp.sim === 'stm32';
    const stm = ls.stm;
    const rvSim = ls.rvSim || null;
    const hw = stm ? stm.hardware() : null;
    const lesson = lessonFor(exp, hw);
    const logRows = (stm ? stm.log.slice(-40) : (rvSim ? rvSim.trace.slice(Math.max(0, rvSim.cursor - 20), rvSim.cursor + 1).map(e => ({ kind: 'ok', text: `${e.stage} · ${e.plain}`, line: e.step + 1 })) : []))
      .map(r => `<div class="lab-log ${r.kind || 'ok'}"><span>${r.line || r.n || ''}</span><i>${esc(r.text)}</i></div>`).join('');
    const stmRegs = ['RCC_APB2ENR','GPIOC_CRH','GPIOC_ODR','GPIOC_IDR','GPIOA_CRL','GPIOA_ODR','TIM2_PSC','TIM2_ARR','TIM2_CCR1','USART1_CR1'];
    if (exp.id === 'stm32-timer' || exp.id === 'stm32-pwm') stmRegs.push('TIM2_CR1','TIM2_CNT');
    if (exp.id === 'stm32-uart') stmRegs.push('USART1_DR','USART1_CR1');
    if (exp.id === 'stm32-exti') stmRegs.push('AFIO_EXTICR1','EXTI_IMR','EXTI_RTSR','EXTI_PR');
    const regRows = stm
      ? stmRegs.filter((k,i,a) => a.indexOf(k) === i)
          .map(k => {
            const v = stm.regs[k] >>> 0;
            const extra = k === 'GPIOC_ODR' ? ` (PC13 bit13=${(v >> 13) & 1})` : k === 'GPIOA_ODR' ? ` (PA5 bit5=${(v >> 5) & 1})` : '';
            return `<tr><td>${k}</td><td>${STM32_SIM.REG[k] ? '0x' + STM32_SIM.REG[k].toString(16).toUpperCase().padStart(8,'0') : '—'}</td><td>${'0x' + v.toString(16).toUpperCase().padStart(8,'0')}${extra}</td></tr>`;
          }).join('')
      : (rvSim ? ['t0','t1','t2','sp','ra'].map(name => `<tr><td>${name}</td><td>${rvSim.viewState().regs[RV32.R[name]] | 0}</td><td>pc=${SIM.hxShort(rvSim.viewState().pc)}</td></tr>`).join('') : '');
    const wire = stm ? stm.checkExperiment(exp.id) : { ok: true, errors: [], checks: ['RV32I 教学机无需 STM32 接线'] };

    return `<div class="wrap lab-frame">
      <div class="toolbar">
        <label>选择实验</label>
        <select id="labExpSel">${EXPERIMENTS.map(e => `<option value="${e.id}" ${e.id===exp.id?'selected':''}>${e.title}</option>`).join('')}</select>
        ${isStm ? `<label>开发板配置</label><select id="boardProfileSel">${Object.values(STM32_SIM.BOARD_PROFILES).map(b =>
          `<option value="${b.id}" ${b.id===hw.profile.id?'selected':''}>${b.boardName}</option>`).join('')}</select>` : ''}
        <span class="tag ${isStm?'':'o'}">${exp.arch}</span>
        ${storeExp.completed ? '<span class="tag done">✓ 已完成</span>' : ''}
        <div class="spacer"></div>
        <button class="btn p" id="labRun">▶ 运行</button>
        <button class="btn" id="labPause">⏸ 暂停</button>
        <button class="btn" id="labStep">⏭ 单步</button>
        <button class="btn warn" id="labReset">🔄 重置</button>
      </div>

      <div class="lab-grid">
        <!-- 左：实验说明 -->
        <div class="card lab-left"><h2>实验说明</h2><div class="body">
          <h4>实验目标</h4><p>${lesson.goal}</p>
          <h4>知识讲解</h4><ul>${lesson.knowledge.map(k => `<li>${k}</li>`).join('')}</ul>
          <h4>硬件连接图</h4><p class="lab-conn">${lesson.connection}</p>
          ${isStm ? `<button class="btn" id="labCheckWire" style="width:100%;margin-top:8px">🔍 检查接线</button>` : ''}
          <h4>思考题</h4>
          <div class="course-q compact"><b>请回答：</b> ${lesson.question.text}
            <div class="course-opts">${lesson.question.options.map((o,i)=>`<button class="course-opt" data-lab-opt="${i}">${String.fromCharCode(65+i)}. ${o}</button>`).join('')}</div>
            <div id="labQResult" class="course-qres"></div>
          </div>
        </div></div>

        <!-- 中：硬件二维图 -->
        <div class="card lab-center"><h2>硬件二维图 <span class="tag">${isStm ? esc(hw.profile.boardName) + ' · 寄存器驱动' : 'RV32I 数据通路'}</span></h2>
          <div class="body">${isStm ? boardSVG(hw, exp) : (rvSim ? HW.datapathView({ event: rvSim.current(), program: ls.rvProgram, execInstrIndex: Math.floor(rvSim.cursor / 5) }) : '<div class="lab-dim">汇编失败：' + esc(ls.rvError || '无程序') + '</div>')}
            ${isStm && exp.controls && exp.controls.length ? `<div class="lab-ctrls">
              ${exp.controls.includes('pa0') ? '<button class="btn" id="labPa0Toggle">按下 / 松开 PA0（真实写 GPIOA_IDR）</button>' : ''}
              ${exp.controls.includes('exti') ? '<button class="btn warn" id="labExtiEdge">产生 PA0 上升沿（触发 EXTI0 中断）</button>' : ''}
              ${exp.controls.includes('pwm') ? [20, 50, 80].map(v => `<button class="btn" data-stm-duty="${v}">占空比 ${v}%（写 CCR1）</button>`).join('') : ''}
              ${exp.controls.includes('uart') ? '<input id="labUartInput" maxlength="1" value="A" placeholder="输入 1 个字符"><button class="btn p" id="labUartSend">PA10 接收并运行</button>' : ''}
            </div>` : ''}
          </div>
        </div>

        <!-- 右：代码编辑 -->
        <div class="card lab-right"><h2>代码编辑 <span class="tag o">${isStm ? 'STM32 HAL C' : 'RV32I 汇编'}</span></h2>
          <div class="body">
            <textarea id="labEditor" class="lab-editor" spellcheck="false">${esc(ls.code)}</textarea>
            <div id="labPinInfo" class="lab-pininfo">${ls.selectedPin ? esc(ls.selectedPin) : '点击左侧硬件图任意引脚，查看引脚编号、寄存器与对应 C 代码。'}</div>
          </div>
        </div>
      </div>

      <!-- 底：日志 / 寄存器 / 结果 -->
      <div class="lab-bottom">
        <div class="card"><h2>执行日志</h2><div class="body">${logRows || '<div class="lab-dim">尚未执行</div>'}</div></div>
        <div class="card"><h2>${isStm ? '外设寄存器' : 'CPU 寄存器'}</h2><div class="body"><table class="lab-regs"><tr><th>寄存器</th><th>地址</th><th>当前值</th></tr>${regRows}</table></div></div>
        <div class="card"><h2>运行结果</h2><div class="body">
          ${isStm ? `<div class="lab-result"><b>板卡配置：</b>${esc(hw.profile.boardName)}</div>
            <div class="lab-result"><b>板载 LED（${hw.led.pin}，${hw.led.activeLevel === 0 ? '低电平点亮' : '高电平点亮'}）：</b>
              <span class="${hw.ledOnboard?'led-on':'led-off'}">${hw.ledOnboard ? '● 亮' : '○ 灭'}</span>
              · ${hw.led.pin} = ${hw.led.level === null ? '未配置' : hw.led.level}（${hw.led.mode || '—'}）</div>
            <div class="lab-result"><b>3.3V 电源指示灯：</b>${hw.powerOn ? '● 常亮（独立供电，不受代码控制）' : '○ 灭'}</div>
            <div class="lab-result"><b>${hw.externalLed.pin} 外接 LED：</b>${hw.externalLed.connected
              ? `<span class="${hw.externalLed.on?'led-on':'led-off'}">${hw.externalLed.on ? '● 亮' : '○ 灭'}</span>（${hw.externalLed.activeLevel === 0 ? '低电平点亮' : '高电平点亮'}，用户已创建外接电路）`
              : `未连接（${hw.externalLed.pin} 为普通 GPIO，不影响板载 ${hw.led.pin} LED）`}</div>
            <div class="lab-result"><b>已执行语句：</b>${stm.steps} 条 · 虚拟时间 ${hw.timeMs} ms</div>
            <div class="lab-result"><b>TIM2 PWM 占空比：</b>${hw.pwmDuty}%</div>
            <div class="lab-result"><b>UART TX：</b>${hw.tx.length ? esc(hw.tx.join(' | ')) : '（无发送）'}</div>
            ${exp.id === 'stm32-button' ? `<div class="lab-result"><b>PA0 按键：</b>${hw.pins.PA0.level ? '按下' : '松开'}（GPIOA_IDR bit0=${(stm.regs.GPIOA_IDR || 0) & 1}）· 变量 btn=${stm.vars.btn === undefined ? '—' : stm.vars.btn}</div>` : ''}
            ${exp.id === 'stm32-timer' ? `<div class="lab-result"><b>TIM2 计数：</b>PSC=${stm.regs.TIM2_PSC} · ARR=${stm.regs.TIM2_ARR} · CNT=${stm.regs.TIM2_CNT} · CR1=${(stm.regs.TIM2_CR1 || 0) & 1}</div>` : ''}
            ${exp.id === 'stm32-pwm' ? `<div class="lab-result"><b>PWM 寄存器：</b>TIM2_CCR1=${stm.regs.TIM2_CCR1} / TIM2_ARR=${stm.regs.TIM2_ARR} → ${hw.pwmDuty}%</div>` : ''}
            ${exp.id === 'stm32-uart' ? `<div class="lab-result"><b>UART RX：</b>${hw.rx ? esc(hw.rx) + '（ASCII ' + hw.rx.charCodeAt(0) + '）' : '（未收到）'} · USART1_DR=0x${(stm.regs.USART1_DR || 0).toString(16).toUpperCase().padStart(8, '0')}</div>` : ''}
            ${exp.id === 'stm32-exti' ? `<div class="lab-result"><b>EXTI0：</b>IMR=${hw.exti.enabled ? 1 : 0} · RTSR=${hw.exti.rising ? 1 : 0} · NVIC=${hw.exti.nvic ? 1 : 0} · PR=${hw.exti.pending ? 1 : 0} · ISR=${hw.exti.hasIsr ? '已定义' : '未定义'}</div>` : ''}
            <div class="lab-status ${stm.status}">状态：${stm.status}${stm.error ? ' · ' + esc(stm.error) : ''}</div>`
            : `<div class="lab-result"><b>当前阶段：</b>${rvSim && rvSim.current() ? rvSim.current().stage : '—'}</div>
               <div class="lab-result"><b>已执行微拍：</b>${rvSim ? rvSim.cursor : 0} / ${rvSim ? rvSim.trace.length : 0}</div>
               ${ls.rvError ? `<div class="lab-status error">汇编错误：${esc(ls.rvError)}</div>` : ''}`}
          <div id="labWireResult" class="lab-wire">${wire.ok ? '<span class="ok">✓ 接线与配置检查通过</span>' : wire.errors.map(e => `<div class="err">✕ ${esc(e)}</div>`).join('')}</div>
        </div></div>
      </div>
    </div>`;
  }

  const API = { EXPERIMENTS, boardSVG, lessonFor, render, stateKey };
  root.MLP_LAB = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
