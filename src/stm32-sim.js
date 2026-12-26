/* =========================================================================
 * stm32-sim.js —— STM32F103C8T6 教学级外设仿真状态机（独立于 RV32I 模拟器）
 * 依据 STM32F103xx 数据手册（DS8399, LQFP48）与参考手册 RM0008 建立引脚与寄存器模型。
 * 硬件状态一律由寄存器（RCC / CRL / ODR / IDR / TIM / USART）推导，
 * 程序执行更新寄存器，寄存器再驱动 LED / 引脚 / 串口，绝不由按钮直接改硬件。
 * ========================================================================= */
(function (root) {
  'use strict';

  const CHIP = {
    name: 'STM32F103C8T6',
    board: 'STM32F103C8T6 最小系统板（Blue Pill）',
    package: 'LQFP48',
    core: 'ARM Cortex-M3',
    isa: 'ARM Thumb-2',
    flash: '64 KB',
    sram: '20 KB',
    clock: '72 MHz（HSE 8 MHz × PLL9）',
    note: 'STM32 基于 ARM Cortex-M 内核，执行 ARM Thumb 指令；本模块绝不加载 RV32I 指令。',
  };

  /* =========================================================================
   * 板卡配置表：不同开发板的 LED 引脚、有效电平、连接方式必须在此重新指定
   * 不得把某一块板的引脚映射当成通用规则
   * ========================================================================= */
  const BOARD_PROFILES = {
    'blue-pill-f103c8t6': {
      id: 'blue-pill-f103c8t6',
      boardName: 'STM32F103C8T6 最小系统板（Blue Pill 常见参考板）',
      chip: 'STM32F103C8T6',
      onboardLed: {
        pin: 'PC13', port: 'GPIOC', bit: 13, num: 2,
        activeLevel: 0,                     // 低电平点亮，高电平熄灭
        connection: '3.3V → 220Ω 限流电阻 → 板载 LED 正极 → 板载 LED 负极 → PC13',
        hint: 'PC13 输出低电平（0）时点亮，输出高电平（1）时熄灭',
        plain: '板载 LED 一端经限流电阻接 3.3 V，另一端接 PC13。程序让 PC13 输出 0，电流从 3.3 V 流过 LED 进入芯片，灯就亮；输出 1 时两端没有压差，灯灭。',
      },
      powerLed: {
        label: '3.3V 电源指示灯',
        note: '由板载稳压电源直接供电，常亮，不受用户代码或 GPIO 控制',
      },
      externalLed: {
        enabled: false,
        pin: 'PA5', activeLevel: 1,
        connection: '默认未连接；用户明确创建 PA5 外接 LED 电路后才生效',
      },
      starterCode: [
        '#include "stm32f1xx_hal.h"',
        'int main(void) {',
        '  HAL_RCC_GPIOC_CLK_ENABLE();',
        '  GPIO_InitTypeDef GPIO_InitStruct = {0};',
        '  GPIO_InitStruct.Pin = GPIO_PIN_13;',
        '  GPIO_InitStruct.Mode = GPIO_MODE_OUTPUT_PP;',
        '  GPIO_InitStruct.Pull = GPIO_NOPULL;',
        '  HAL_GPIO_Init(GPIOC, &GPIO_InitStruct);',
        '  HAL_GPIO_WritePin(GPIOC, GPIO_PIN_13, GPIO_PIN_RESET);  // 低电平点亮板载 LED',
        '  while(1) {}',
        '}',
      ].join('\n'),
    },
    'f103-pa5-external': {
      id: 'f103-pa5-external',
      boardName: 'STM32F103C8T6 教学扩展板（PA5 外接 LED 电路）',
      chip: 'STM32F103C8T6',
      onboardLed: {
        pin: 'PC13', port: 'GPIOC', bit: 13, num: 2,
        activeLevel: 0,
        connection: '3.3V → 220Ω 限流电阻 → 板载 LED 正极 → 板载 LED 负极 → PC13',
        hint: 'PC13 输出低电平（0）时点亮，输出高电平（1）时熄灭',
        plain: 'PC13 仍按 Blue Pill 接法低电平点亮，与外接 PA5 LED 各自独立。',
      },
      powerLed: {
        label: '3.3V 电源指示灯',
        note: '由板载稳压电源直接供电，常亮，不受用户代码或 GPIO 控制',
      },
      externalLed: {
        enabled: true,
        pin: 'PA5', port: 'GPIOA', bit: 5, activeLevel: 1,
        connection: 'PA5 → 220Ω 限流电阻 → 外接 LED 正极 → 外接 LED 负极 → GND（高电平点亮）',
      },
      starterCode: [
        '#include "stm32f1xx_hal.h"',
        'int main(void) {',
        '  HAL_RCC_GPIOA_CLK_ENABLE();',
        '  GPIO_InitTypeDef GPIO_InitStruct = {0};',
        '  GPIO_InitStruct.Pin = GPIO_PIN_5;',
        '  GPIO_InitStruct.Mode = GPIO_MODE_OUTPUT_PP;',
        '  GPIO_InitStruct.Pull = GPIO_NOPULL;',
        '  HAL_GPIO_Init(GPIOA, &GPIO_InitStruct);',
        '  HAL_GPIO_WritePin(GPIOA, GPIO_PIN_5, GPIO_PIN_SET);  // 外接 LED 高电平点亮',
        '  while(1) {}',
        '}',
      ].join('\n'),
    },
  };
  const DEFAULT_PROFILE = 'blue-pill-f103c8t6';

  /* LQFP48 真实引脚映射（DS8399） */
  const PINS = [
    { id: 'PC13', num: 2,  port: 'GPIOC', bit: 13, alt: 'TAMPER-RTC', board: 'Blue Pill 板载 LED 连接脚（低电平点亮，见板卡配置表）' },
    { id: 'PD0',  num: 5,  port: 'RCC',   bit: 0,  alt: 'OSC_IN', board: '8 MHz 外部晶振' },
    { id: 'PD1',  num: 6,  port: 'RCC',   bit: 1,  alt: 'OSC_OUT', board: '8 MHz 外部晶振' },
    { id: 'NRST', num: 7,  port: 'RESET', bit: 0,  alt: 'NRST', board: '复位按键（低电平复位）' },
    { id: 'PA0',  num: 10, port: 'GPIOA', bit: 0,  alt: 'WKUP / ADC_IN0 / TIM2_CH1_ETR', board: '用户按键 / 扩展排针' },
    { id: 'PA1',  num: 11, port: 'GPIOA', bit: 1,  alt: 'ADC_IN1 / TIM2_CH2', board: '扩展排针' },
    { id: 'PA2',  num: 12, port: 'GPIOA', bit: 2,  alt: 'USART2_TX / ADC_IN2', board: '扩展排针' },
    { id: 'PA3',  num: 13, port: 'GPIOA', bit: 3,  alt: 'USART2_RX / ADC_IN3', board: '扩展排针' },
    { id: 'PA4',  num: 14, port: 'GPIOA', bit: 4,  alt: 'SPI1_NSS / ADC_IN4', board: '扩展排针' },
    { id: 'PA5',  num: 15, port: 'GPIOA', bit: 5,  alt: 'SPI1_SCK / ADC_IN5', board: '普通 GPIO / 扩展排针（默认不接 LED）' },
    { id: 'PA6',  num: 16, port: 'GPIOA', bit: 6,  alt: 'SPI1_MISO / ADC_IN6 / TIM3_CH1', board: '扩展排针' },
    { id: 'PA7',  num: 17, port: 'GPIOA', bit: 7,  alt: 'SPI1_MOSI / ADC_IN7 / TIM3_CH2', board: '扩展排针' },
    { id: 'PB0',  num: 18, port: 'GPIOB', bit: 0,  alt: 'ADC_IN8 / TIM3_CH3', board: '扩展排针' },
    { id: 'PB1',  num: 19, port: 'GPIOB', bit: 1,  alt: 'ADC_IN9 / TIM3_CH4', board: '扩展排针' },
    { id: 'PA9',  num: 30, port: 'GPIOA', bit: 9,  alt: 'USART1_TX', board: '串口发送（接 USB-TTL RX）' },
    { id: 'PA10', num: 31, port: 'GPIOA', bit: 10, alt: 'USART1_RX', board: '串口接收（接 USB-TTL TX）' },
    { id: 'PA13', num: 34, port: 'GPIOA', bit: 13, alt: 'SWDIO', board: 'SWD 调试数据' },
    { id: 'PA14', num: 37, port: 'GPIOA', bit: 14, alt: 'SWCLK', board: 'SWD 调试时钟' },
    { id: 'BOOT0',num: 44, port: 'BOOT',  bit: 0,  alt: 'BOOT0', board: '启动模式选择（接 GND 从 Flash 启动）' },
  ];
  const PIN_MAP = Object.fromEntries(PINS.map(p => [p.id, p]));

  /* RM0008 寄存器地址 */
  const REG = {
    RCC_APB2ENR: 0x40021018,
    RCC_APB1ENR: 0x4002101C,
    GPIOA_CRL: 0x40010800, GPIOA_CRH: 0x40010804, GPIOA_IDR: 0x40010808, GPIOA_ODR: 0x4001080C,
    GPIOB_CRL: 0x40010C00, GPIOB_CRH: 0x40010C04, GPIOB_IDR: 0x40010C08, GPIOB_ODR: 0x40010C0C,
    GPIOC_CRL: 0x40011000, GPIOC_CRH: 0x40011004, GPIOC_IDR: 0x40011008, GPIOC_ODR: 0x4001100C,
    EXTI_IMR: 0x40010400, EXTI_RTSR: 0x40010408, EXTI_FTSR: 0x4001040C,
    EXTI_PR: 0x40010414, AFIO_EXTICR1: 0x40010008,
    TIM2_CR1: 0x40000000, TIM2_CCMR1: 0x40000018, TIM2_CCER: 0x40000020,
    TIM2_CNT: 0x40000024, TIM2_PSC: 0x40000028, TIM2_ARR: 0x4000002C, TIM2_CCR1: 0x40000034,
    USART1_SR: 0x40013800, USART1_DR: 0x40013804, USART1_BRR: 0x40013808, USART1_CR1: 0x4001380C,
  };

  const RCC_PORT_BIT = { GPIOA: 2, GPIOB: 3, GPIOC: 4, USART1: 14 };
  const PORT_BASE = { GPIOA: 0x40010800, GPIOB: 0x40010C00, GPIOC: 0x40011000 };

  function hx(v) { return '0x' + (v >>> 0).toString(16).toUpperCase().padStart(8, '0'); }
  function defaultRegs() {
    return {
      RCC_APB2ENR: 0, RCC_APB1ENR: 0,
      GPIOA_CRL: 0x44444444, GPIOA_CRH: 0x44444444, GPIOA_IDR: 0, GPIOA_ODR: 0,
      GPIOB_CRL: 0x44444444, GPIOB_CRH: 0x44444444, GPIOB_IDR: 0, GPIOB_ODR: 0,
      GPIOC_CRL: 0x44444444, GPIOC_CRH: 0x44444444, GPIOC_IDR: 0, GPIOC_ODR: 0,
      EXTI_IMR: 0, EXTI_RTSR: 0, EXTI_FTSR: 0, EXTI_PR: 0, AFIO_EXTICR1: 0,
      TIM2_CR1: 0, TIM2_CCMR1: 0, TIM2_CCER: 0, TIM2_CNT: 0, TIM2_PSC: 0, TIM2_ARR: 0xFFFFFFFF, TIM2_CCR1: 0,
      USART1_SR: 0x40, USART1_DR: 0, USART1_BRR: 0, USART1_CR1: 0,
    };
  }

  /* 把源码整理成带原始行号与控制流跳转的可执行语句列表
   * 支持 main 中的 if/else 条件分支、while(1) 主循环，以及 EXTI0_IRQHandler 中断服务程序 */
  function parseCode(code) {
    const out = [], isr = [], ifStack = [], clean = [];
    let section = 'main', loop = false, loopStart = null, isrBrace = 0;
    String(code || '').split('\n').forEach((raw, idx) => {
      const s = raw.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/, '').trim();
      if (s && !s.startsWith('#')) clean.push({ line: idx + 1, text: s });
    });
    for (let i = 0; i < clean.length; i++) {
      const { line, text: s } = clean[i];
      const next = clean[i + 1] ? clean[i + 1].text : '';
      if (/^void\s+EXTI0_IRQHandler\s*\(\s*(void)?\s*\)\s*\{?$/i.test(s)) { section = 'isr'; isrBrace = (s.match(/\{/g) || []).length; continue; }
      if (/^(int\s+main\s*\(|void\s+[A-Za-z_]\w*\s*\(|GPIO_InitTypeDef|TIM_HandleTypeDef|UART_HandleTypeDef)/.test(s)) continue;
      const target = section === 'isr' ? isr : out;
      if (section === 'isr') {
        isrBrace += (s.match(/\{/g) || []).length - (s.match(/\}/g) || []).length;
        if (isrBrace <= 0) { section = 'main'; continue; }
      }
      if (/^(while\s*\(\s*1\s*\)|for\s*\(\s*;\s*;\s*\))/.test(s)) {
        loop = true;
        if (section === 'main' && loopStart === null) loopStart = out.length;
        continue;
      }
      let m;
      if ((m = s.match(/^if\s*\((.+)\)\s*\{?$/i))) {
        const stmt = { line, text: s, kind: 'if', cond: m[1].trim(), elseJump: -1, endJump: -1 };
        target.push(stmt);
        ifStack.push(stmt);
        stmt.target = target;
        continue;
      }
      if (/^\}\s*else\s*\{?$/i.test(s) || /^else\s*\{?$/i.test(s)) {
        const marker = { line, text: s, kind: 'else', endJump: -1 };
        const top = ifStack[ifStack.length - 1];
        target.push(marker);
        if (top) { top.elseJump = target.length; top.elseMarker = marker; }
        continue;
      }
      if (s === '}') {
        if (ifStack.length && !/^else\b/i.test(next)) {
          const top = ifStack.pop();
          top.endJump = target.length;
          if (top.elseMarker) top.elseMarker.endJump = target.length;
        }
        continue;
      }
      if (s === '{') continue;
      target.push({ line, text: s });
    }
    ifStack.forEach(st => {
      const len = (st.target || out).length;
      if (st.endJump < 0) st.endJump = len;
      if (st.elseMarker && st.elseMarker.endJump < 0) st.elseMarker.endJump = len;
    });
    return { statements: out, loop, loopStart, isr };
  }

  function crlValue(mode, cnf, speed) {
    const md = mode === 'input' || mode === 'analog' ? 0 : (speed === 'HIGH' ? 3 : speed === 'MEDIUM' ? 2 : 1);
    let cf = 1; // 默认浮空输入
    if (mode === 'analog') cf = 0;
    else if (mode === 'input') cf = cnf === 'PULLUP' || cnf === 'PULLDOWN' ? 2 : 1;
    else if (mode === 'af') cf = cnf === 'OD' ? 3 : 2;
    else cf = cnf === 'OD' ? 1 : 0;
    return (cf << 2) | md;
  }

  /* 从 CRL/CRH 解码某一引脚的模式 */
  function decodePinMode(regs, port, bit) {
    const regName = bit < 8 ? port + '_CRL' : port + '_CRH';
    const shift = (bit % 8) * 4;
    const v = (regs[regName] >>> shift) & 0xF;
    const md = v & 3, cnf = (v >> 2) & 3;
    if (md === 0) {
      if (cnf === 0) return '模拟输入';
      if (cnf === 1) return '浮空输入';
      if (cnf === 2) return cnf === 2 ? '上拉/下拉输入' : '保留';
      return '保留';
    }
    const speed = md === 1 ? '10 MHz' : md === 2 ? '2 MHz' : '50 MHz';
    if (cnf === 0) return '推挽输出 ' + speed;
    if (cnf === 1) return '开漏输出 ' + speed;
    if (cnf === 2) return '复用推挽输出 ' + speed;
    return '复用开漏输出 ' + speed;
  }

  class STM32Sim {
    constructor(code, profileId) {
      this.profile = BOARD_PROFILES[profileId] || BOARD_PROFILES[DEFAULT_PROFILE];
      this.wiring = { externalLed: !!this.profile.externalLed.enabled, pa0Button: true };
      this.load(code || this.profile.starterCode);
    }

    /* 切换开发板必须通过板卡配置表重新指定 LED 引脚、有效电平与连接方式 */
    loadProfile(profileId) {
      const p = BOARD_PROFILES[profileId];
      if (!p) throw new Error('未知板卡配置：' + profileId);
      this.profile = p;
      this.wiring = { externalLed: !!p.externalLed.enabled, pa0Button: true };
      this.load(p.starterCode);
      this._log('sys', `切换板卡配置：${p.boardName}；板载 LED=${p.onboardLed.pin}（${p.onboardLed.activeLevel === 0 ? '低电平点亮' : '高电平点亮'}）；${p.onboardLed.connection}`);
      return p;
    }

    load(code) {
      this.code = String(code);
      const p = parseCode(this.code);
      this.statements = p.statements;
      this.loop = p.loop;
      this.loopStart = p.loopStart;
      this.isr = { statements: p.isr, pc: 0 };
      this.reset();
    }

    reset() {
      this.regs = defaultRegs();
      this.pc = 0;
      this.status = 'idle';   // idle | running | paused | done | error
      this.log = [];
      this.steps = 0;
      this.timeMs = 0;
      this.tx = [];
      this.rx = '';
      this.vars = {};
      this.irqEnabled = false;
      this.pendingIrq = false;
      this.inIsr = false;
      this.isr.pc = 0;
      this.error = null;
      this.pending = { port: null, pinMask: 0, mode: 'input', pull: 'NOPULL', speed: 'LOW' };
      this._log('sys', `复位完成：${this.profile.boardName} 恢复默认状态；RCC 外设时钟全关、GPIO 为浮空输入，${this.profile.onboardLed.pin} 板载 LED 熄灭；3.3V 电源指示灯常亮（不受代码控制）`);
    }

    /* 通过寄存器写入 GPIO 输出电平（等价于 HAL_GPIO_WritePin，不直接改 LED） */
    setPinLevel(pinId, level) {
      const p = PIN_MAP[pinId];
      if (!p || !PORT_BASE[p.port]) return false;
      const pinState = this.hardware().pins[pinId];
      if (!this._clockEnabled(p.port)) throw new Error(`${pinId} 所在端口 ${p.port} 时钟未使能`);
      if (!/输出/.test(pinState.mode)) throw new Error(`${pinId} 当前为「${pinState.mode}」，须先配置为输出模式`);
      const odr = p.port + '_ODR';
      if (level) this.regs[odr] |= (1 << p.bit);
      else this.regs[odr] &= ~(1 << p.bit);
      this._log('ok', `设置 ${pinId} 输出 ${level ? '1（高电平）' : '0（低电平）'}：${odr} = ${hx(this.regs[odr])}`);
      return true;
    }

    _log(kind, text, line) {
      this.log.push({ kind, text, line: line || 0, t: this.timeMs, n: this.log.length + 1 });
      if (this.log.length > 300) this.log.shift();
    }

    setInput(pinId, level) {
      const p = PIN_MAP[pinId];
      if (!p || !PORT_BASE[p.port]) return false;
      const idr = p.port + '_IDR';
      const oldLevel = (this.regs[idr] >> p.bit) & 1;
      const newLevel = level ? 1 : 0;
      if (level) this.regs[idr] |= (1 << p.bit);
      else this.regs[idr] &= ~(1 << p.bit);
      this._log('in', `${pinId} 输入电平注入为 ${newLevel ? '高(1)' : '低(0)'}（${idr} bit${p.bit}）`);
      /* EXTI0 线固定映射 PA0：检测边沿并按 EXTI_IMR/RTSR/FTSR 置位 EXTI_PR */
      if (pinId === 'PA0' && oldLevel !== newLevel && (this.regs.EXTI_IMR & 1)) {
        const rising = newLevel === 1;
        const hit = rising ? (this.regs.EXTI_RTSR & 1) : (this.regs.EXTI_FTSR & 1);
        if (hit) {
          this.regs.EXTI_PR |= 1;
          this.pendingIrq = this.irqEnabled;
          this._log('irq', `PA0 ${rising ? '上升沿' : '下降沿'}触发 EXTI0：EXTI_PR bit0 置位；${this.pendingIrq ? 'NVIC 已使能，等待执行 EXTI0_IRQHandler' : 'NVIC 未使能（HAL_NVIC_EnableIRQ），仅挂起标志'}`);
        }
      }
      return true;
    }

    /* 向 USART1 接收缓冲注入字符，供 HAL_UART_Receive 读取 */
    setRx(text) {
      this.rx = String(text == null ? '' : text);
      this._log('in', `USART1_RX(PA10) 收到字符「${this.rx}」`);
      return true;
    }

    _clockEnabled(port) {
      return port === 'USART1'
        ? !!(this.regs.RCC_APB2ENR & (1 << RCC_PORT_BIT.USART1))
        : !!(this.regs.RCC_APB2ENR & (1 << RCC_PORT_BIT[port]));
    }

    _requireClock(port, line) {
      if (!this._clockEnabled(port)) {
        throw new Error(`第 ${line} 行错误：${port} 时钟未使能。请先调用 HAL_RCC_${port}_CLK_ENABLE()（RCC_APB2ENR bit${RCC_PORT_BIT[port]}）`);
      }
    }

    _parsePortPin(portStr, pinStr, line) {
      const port = (portStr || '').toUpperCase();
      if (!PORT_BASE[port]) throw new Error(`第 ${line} 行错误：未知端口 ${portStr}，STM32F103C8T6 支持 GPIOA/GPIOB/GPIOC`);
      let mask = 0;
      const bits = String(pinStr || '').match(/GPIO_PIN_(\d+)/g) || [];
      bits.forEach(b => { mask |= (1 << Number(b.split('_')[2])); });
      if (!mask) throw new Error(`第 ${line} 行错误：无法识别引脚 ${pinStr || ''}`);
      return { port, mask };
    }

    /* 执行一条语句；返回 {ok, line, text, note, isr, done} */
    step() {
      if (this.status === 'error') return { ok: false, error: this.error };
      /* 中断优先：只要 EXTI_PR 挂起且已定义 ISR，就先执行中断服务程序 */
      if (!this.inIsr && this.pendingIrq && this.isr.statements.length) {
        this.inIsr = true;
        this.isr.pc = 0;
        this._log('irq', 'EXTI0 中断响应：进入 EXTI0_IRQHandler');
      }
      if (this.inIsr) {
        if (this.isr.pc >= this.isr.statements.length) {
          this.inIsr = false;
          this.pendingIrq = false;
          this.regs.EXTI_PR &= ~1;
          if (this.status === 'running') this.status = 'done';
          this._log('irq', 'EXTI0 中断返回：清除 EXTI_PR bit0');
          return { ok: true, isrDone: true };
        }
        const st = this.isr.statements[this.isr.pc++];
        const r = this._execStmt(st, true);
        if (r.jump !== null && r.jump !== undefined) this.isr.pc = r.jump;
        this._log(r.ok ? 'ok' : 'err', '[ISR] ' + (r.ok ? r.note : r.error), st.line);
        if (!r.ok) { this.status = 'error'; this.error = r.error; }
        return { ok: r.ok, line: st.line, text: st.text, note: r.note, error: r.error, isr: true };
      }
      if (this.pc >= this.statements.length) {
        if (this.loop && this.loopStart !== null && this.loopStart < this.statements.length) {
          this.pc = this.loopStart; // 只循环 while(1) 循环体，初始化语句只执行一次
        } else {
          this.status = 'done';
          this._log('sys', '程序执行结束');
          return { ok: true, done: true };
        }
      }
      const st = this.statements[this.pc++];
      const r = this._execStmt(st, false);
      if (r.jump !== null && r.jump !== undefined) this.pc = r.jump;
      this._log(r.ok ? 'ok' : 'err', r.ok ? r.note : r.error, st.line);
      if (r.ok) { if (this.status === 'idle' || this.status === 'running') this.status = 'running'; }
      else { this.status = 'error'; this.error = r.error; }
      return { ok: r.ok, line: st.line, text: st.text, note: r.note, error: r.error };
    }

    /* 执行单条（含 if/else 控制流）语句，主程序与 ISR 共用 */
    _execStmt(st, isr) {
      this.steps++;
      const end = isr ? this.isr.statements.length : this.statements.length;
      if (st.kind === 'else') return { ok: true, jump: st.endJump >= 0 ? st.endJump : end, note: 'if 分支已执行，跳过 else' };
      if (st.kind === 'if') {
        let cond;
        try { cond = this._evalCond(st.cond, st.line); }
        catch (e) { return { ok: false, error: e.message }; }
        const jump = cond ? null : (st.elseJump >= 0 ? st.elseJump : (st.endJump >= 0 ? st.endJump : end));
        const note = `条件「${st.cond}」为 ${cond ? '真' : '假'} → ${cond ? '进入 if 分支' : '转入 else 或跳过'}`;
        return { ok: true, jump, note };
      }
      try { return { ok: true, note: this._exec(st.text, st.line) }; }
      catch (e) { return { ok: false, error: e.message }; }
    }

    /* 连续执行到指定步数（供测试与批量运行） */
    runTo(maxSteps) {
      const limit = Math.min(400, Math.max(1, maxSteps || 200));
      this.status = 'running';
      for (let i = 0; i < limit; i++) {
        if (this.status === 'error' || this.status === 'done') break;
        const r = this.step();
        if (r.done || r.isrDone) continue;
      }
      if (this.status === 'running') this.status = 'paused';
      return this.hardware();
    }

    /* 中断注入后执行完 ISR；由真实按钮事件调用，不直接改 LED */
    runIsr() {
      let guard = 0;
      while (this.pendingIrq && guard++ < 60) {
        const r = this.step();
        if (!r.ok) break;
      }
      return this.hardware();
    }

    /* 输入变化后让 while(1) 主循环再执行一遍（真实读取 IDR 再写 ODR） */
    pollLoop(maxSteps) {
      if (this.status === 'error' || !this.loop || this.loopStart === null || this.loopStart >= this.statements.length) return this.hardware();
      const before = this.steps;
      this.pc = this.loopStart;
      this.status = 'running';
      let guard = 0;
      while (this.pc < this.statements.length && guard++ < (maxSteps || 60)) {
        const r = this.step();
        if (!r.ok || r.done || r.isrDone) break;
      }
      if (this.status === 'running') this.status = 'done';
      this._log('sys', `主循环响应输入：重新执行 ${this.steps - before} 条代码`);
      return this.hardware();
    }

    pause() {
      if (this.status === 'running') { this.status = 'paused'; this._log('sys', '已暂停执行'); }
      return this.status;
    }

    _evalCond(cond, line) {
      const norm = String(cond || '').replace(/\s+/g, ' ').trim();
      let m;
      if ((m = norm.match(/^HAL_GPIO_ReadPin\s*\(\s*(GPIO[A-C])\s*,\s*GPIO_PIN_(\d+)\s*\)\s*(==|!=)\s*(GPIO_PIN_(?:SET|RESET)|[01])$/i))) {
        const val = (this.regs[m[1].toUpperCase() + '_IDR'] >> Number(m[2])) & 1;
        const exp = /SET$/i.test(m[4]) ? 1 : /RESET$/i.test(m[4]) ? 0 : Number(m[4]);
        return m[3] === '==' ? val === exp : val !== exp;
      }
      if ((m = norm.match(/^(\w+)\s*(==|!=)\s*(GPIO_PIN_(?:SET|RESET)|\d+)$/i))) {
        const val = (this.vars[m[1]] || 0) | 0;
        const exp = /SET$/i.test(m[3]) ? 1 : /RESET$/i.test(m[3]) ? 0 : Number(m[3]);
        return m[2] === '==' ? val === exp : val !== exp;
      }
      if ((m = norm.match(/^EXTI_GetITStatus\s*\(\s*EXTI_Line0\s*\)\s*(==|!=)\s*(SET|RESET)$/i))) {
        const val = (this.regs.EXTI_PR & 1) ? 1 : 0;
        const exp = m[2].toUpperCase() === 'SET' ? 1 : 0;
        return m[1] === '==' ? val === exp : val !== exp;
      }
      throw new Error(`第 ${line} 行错误：本教学仿真暂不支持条件「${norm}」；支持 HAL_GPIO_ReadPin(...) == GPIO_PIN_SET/RESET、变量 == 0/1、EXTI_GetITStatus(EXTI_Line0) == SET。`);
    }

    _exec(s, line) {
      let m;

      /* 1. 时钟使能 */
      if ((m = s.match(/^_{0,2}HAL_RCC_(GPIOA|GPIOB|GPIOC|USART1)_CLK_ENABLE\s*\(\s*\)\s*;?$/i))) {
        const who = m[1].toUpperCase();
        this.regs.RCC_APB2ENR |= (1 << RCC_PORT_BIT[who]);
        return `使能 ${who} 时钟：RCC_APB2ENR = ${hx(this.regs.RCC_APB2ENR)}`;
      }
      if (/^__HAL_RCC_AFIO_CLK_ENABLE\s*\(\s*\)\s*;?$/i.test(s)) {
        this.regs.RCC_APB2ENR |= 1; // AFIOEN
        return `使能 AFIO 时钟：RCC_APB2ENR = ${hx(this.regs.RCC_APB2ENR)}`;
      }
      if (/^__HAL_RCC_TIM2_CLK_ENABLE\s*\(\s*\)\s*;?$/i.test(s)) {
        this.regs.RCC_APB1ENR |= 1;
        return `使能 TIM2 时钟：RCC_APB1ENR = ${hx(this.regs.RCC_APB1ENR)}`;
      }

      /* 2. GPIO_InitStruct 字段赋值 */
      if ((m = s.match(/^GPIO_InitStruct\.Pin\s*=\s*(.+?)\s*;?$/))) {
        const parsed = this._parsePortPin('GPIOA', m[1], line);
        this.pending.pinMask = parsed.mask;
        return `待配置引脚掩码 = 0x${parsed.mask.toString(16).toUpperCase()}`;
      }
      if ((m = s.match(/^GPIO_InitStruct\.Mode\s*=\s*GPIO_MODE_([A-Z_]+)\s*;?$/i))) {
        this.pending.mode = m[1].toLowerCase();
        return `待配置模式 = GPIO_MODE_${m[1]}`;
      }
      if ((m = s.match(/^GPIO_InitStruct\.Pull\s*=\s*GPIO_([A-Z_]+)\s*;?$/i))) {
        this.pending.pull = m[1];
        return `待配置上下拉 = GPIO_${m[1]}`;
      }
      if ((m = s.match(/^GPIO_InitStruct\.Speed\s*=\s*GPIO_SPEED_FREQ_([A-Z_]+)\s*;?$/i))) {
        this.pending.speed = m[1];
        return `待配置速度 = GPIO_SPEED_FREQ_${m[1]}`;
      }

      /* 3. HAL_GPIO_Init：按待配置字段写 CRL/CRH */
      if ((m = s.match(/^HAL_GPIO_Init\s*\(\s*(GPIO[A-C])\s*,\s*&?\w+\s*\)\s*;?$/i))) {
        const port = m[1].toUpperCase();
        this._requireClock(port, line);
        if (!this.pending.pinMask) throw new Error(`第 ${line} 行错误：未设置 GPIO_InitStruct.Pin`);
        const cfg = crlValue(this.pending.mode, this.pending.pull, this.pending.speed);
        const changed = [];
        for (let bit = 0; bit < 16; bit++) {
          if (!(this.pending.pinMask & (1 << bit))) continue;
          const rname = bit < 8 ? `${port}_CRL` : `${port}_CRH`;
          const shift = (bit % 8) * 4;
          this.regs[rname] = (this.regs[rname] & ~(0xF << shift)) | (cfg << shift);
          changed.push(`${port}${bit}`);
        }
        this.pending = { port: null, pinMask: 0, mode: 'input', pull: 'NOPULL', speed: 'LOW' };
        return `配置 ${changed.join(',')} 模式 ${this.decodePinMode(port, Number(changed[0].replace(/\D/g, '')))}（CRL/CRH 写入 0x${cfg.toString(16)}）`;
      }

      /* 4. 变量赋值（0/1 或 GPIO_PIN_SET/RESET） */
      if ((m = s.match(/^(\w+)\s*=\s*(GPIO_PIN_(?:SET|RESET)|[01])\s*;?$/i))) {
        this.vars[m[1]] = /SET$/i.test(m[2]) ? 1 : /RESET$/i.test(m[2]) ? 0 : Number(m[2]);
        return `变量 ${m[1]} = ${this.vars[m[1]]}`;
      }

      /* 5. HAL_GPIO_WritePin（支持 GPIO_PIN_SET/RESET 与 btn ? ... : ... 三元表达式） */
      if ((m = s.match(/^HAL_GPIO_WritePin\s*\(\s*(GPIO[A-C])\s*,\s*([^,]+?)\s*,\s*(.+?)\s*\)\s*;?$/i))) {
        const { port, mask } = this._parsePortPin(m[1], m[2], line);
        this._requireClock(port, line);
        const expr = m[3].trim();
        let set;
        const tm = expr.match(/^(\w+)\s*\?\s*GPIO_PIN_(SET|RESET)\s*:\s*GPIO_PIN_(SET|RESET)$/i);
        if (tm) set = (this.vars[tm[1]] || 0) ? (tm[2].toUpperCase() === 'SET') : (tm[3].toUpperCase() === 'SET');
        else if (/^GPIO_PIN_SET$/i.test(expr)) set = true;
        else if (/^GPIO_PIN_RESET$/i.test(expr)) set = false;
        else throw new Error(`第 ${line} 行错误：无法识别写引脚电平「${expr}」；支持 GPIO_PIN_SET / GPIO_PIN_RESET 或 btn ? GPIO_PIN_RESET : GPIO_PIN_SET。`);
        const bit = Math.round(Math.log2(mask));
        const mode = decodePinMode(this.regs, port, bit);
        if (!/输出/.test(mode)) throw new Error(`第 ${line} 行错误：${port}${bit} 当前为「${mode}」，须先配置为输出模式`);
        const odr = port + '_ODR';
        if (set) this.regs[odr] |= mask;
        else this.regs[odr] &= ~mask;
        return `写 ${port}${bit} = ${set ? '1（高电平）' : '0（低电平）'}：${odr} = ${hx(this.regs[odr])}`;
      }

      /* 5. HAL_GPIO_TogglePin */
      if ((m = s.match(/^HAL_GPIO_TogglePin\s*\(\s*(GPIO[A-C])\s*,\s*([^)]+?)\s*\)\s*;?$/i))) {
        const { port, mask } = this._parsePortPin(m[1], m[2], line);
        this._requireClock(port, line);
        const bit = Math.round(Math.log2(mask));
        if (!/输出/.test(decodePinMode(this.regs, port, bit))) throw new Error(`第 ${line} 行错误：${port}${bit} 不是输出模式`);
        const odr = port + '_ODR';
        this.regs[odr] ^= mask;
        return `翻转 ${port}${bit}：${odr} = ${hx(this.regs[odr])}`;
      }

      /* 6. HAL_GPIO_ReadPin */
      if ((m = s.match(/^(\w+)\s*=\s*HAL_GPIO_ReadPin\s*\(\s*(GPIO[A-C])\s*,\s*([^)]+?)\s*\)\s*;?$/i))) {
        const { port, mask } = this._parsePortPin(m[2], m[3], line);
        this._requireClock(port, line);
        const idr = port + '_IDR';
        const v = (this.regs[idr] & mask) ? 1 : 0;
        this.vars = this.vars || {};
        this.vars[m[1]] = v;
        return `读 ${port} 输入：${idr} = ${hx(this.regs[idr])} → ${m[1]} = ${v}`;
      }

      /* 7. HAL_Delay（若 TIM2 正在计数，同步推进 TIM2_CNT） */
      if ((m = s.match(/^HAL_Delay\s*\(\s*(\d+)\s*\)\s*;?$/i))) {
        const ms = Number(m[1]);
        this.timeMs += ms;
        let timerNote = '';
        if ((this.regs.TIM2_CR1 & 1) && this.regs.TIM2_ARR > 0 && this.regs.TIM2_ARR !== 0xFFFFFFFF) {
          this.regs.TIM2_CNT = (this.regs.TIM2_CNT + ms) % (this.regs.TIM2_ARR + 1);
          timerNote = `；TIM2_CNT = ${this.regs.TIM2_CNT} / ARR = ${this.regs.TIM2_ARR}`;
        }
        return `延时 ${ms} ms（虚拟时间累计 ${this.timeMs} ms${timerNote}）`;
      }

      /* 8. TIM2 定时器 / PWM 教学配置 */
      if (/^htim2\.Instance\s*=\s*TIM2\s*;?$/i.test(s)) return '选择定时器 TIM2';
      if ((m = s.match(/^htim2\.Init\.Prescaler\s*=\s*(\d+)\s*;?$/i))) { this.regs.TIM2_PSC = Number(m[1]); return `TIM2_PSC = ${m[1]}`; }
      if ((m = s.match(/^htim2\.Init\.Period\s*=\s*(\d+)\s*;?$/i))) { this.regs.TIM2_ARR = Number(m[1]); return `TIM2_ARR = ${m[1]}`; }
      if (/^HAL_TIM_PWM_Init\s*\(\s*&htim2\s*\)\s*;?$/i.test(s) || /^HAL_TIM_Base_Init\s*\(\s*&htim2\s*\)\s*;?$/i.test(s)) { this.regs.TIM2_CR1 = 0; return 'TIM2 初始化完成'; }
      if (/^HAL_TIM_Base_Start\s*\(\s*&htim2\s*\)\s*;?$/i.test(s)) {
        if (!(this.regs.RCC_APB1ENR & 1)) throw new Error(`第 ${line} 行错误：TIM2 时钟未使能，请先调用 __HAL_RCC_TIM2_CLK_ENABLE()`);
        this.regs.TIM2_CR1 |= 1;
        this.regs.TIM2_CNT = 0;
        return `TIM2 启动计数：TIM2_CR1 = ${hx(this.regs.TIM2_CR1)}，TIM2_CNT = 0`;
      }
      if (/^HAL_TIM_Base_Stop\s*\(\s*&htim2\s*\)\s*;?$/i.test(s)) { this.regs.TIM2_CR1 &= ~1; return 'TIM2 停止计数'; }
      if ((m = s.match(/^__HAL_TIM_SET_COUNTER\s*\(\s*&htim2\s*,\s*(\d+)\s*\)\s*;?$/i))) { this.regs.TIM2_CNT = Number(m[1]); return `TIM2_CNT = ${m[1]}`; }
      if (/^HAL_TIM_PWM_Start\s*\(\s*&htim2\s*,\s*TIM_CHANNEL_1\s*\)\s*;?$/i.test(s)) {
        this.regs.TIM2_CCER |= 1;
        this.regs.TIM2_CR1 |= 1;
        return 'TIM2_CH1 PWM 输出启动';
      }
      if ((m = s.match(/^__HAL_TIM_SET_COMPARE\s*\(\s*&htim2\s*,\s*TIM_CHANNEL_1\s*,\s*(\d+)\s*\)\s*;?$/i))) {
        this.regs.TIM2_CCR1 = Number(m[1]);
        return `TIM2_CCR1 = ${m[1]}，占空比 ${this.pwmDuty()}%`;
      }

      /* 9. USART1 发送与接收 */
      if ((m = s.match(/^HAL_UART_Transmit\s*\(\s*&huart1\s*,\s*\(?uint8_t\s*\*?\)?\s*"([^"]*)"\s*,\s*\d+\s*,\s*\d+\s*\)\s*;?$/i))) {
        this._requireClock('USART1', line);
        this.regs.USART1_CR1 |= (1 << 3); // TE
        this.regs.USART1_DR = m[1].length ? m[1].charCodeAt(0) : 0;
        this.tx.push(m[1]);
        return `USART1_TX(PA9) 发送："${m[1]}"`;
      }
      if (/^HAL_UART_Receive\s*\(\s*&huart1\s*,\s*\(?uint8_t\s*\*?\)?\s*\w+\s*,\s*\d+\s*,\s*\d+\s*\)\s*;?$/i.test(s)) {
        this._requireClock('USART1', line);
        this.regs.USART1_CR1 |= (1 << 2); // RE
        const ch = this.rx ? this.rx[0] : '';
        this.regs.USART1_DR = ch ? ch.charCodeAt(0) : 0;
        this.vars.rxBuf = this.regs.USART1_DR;
        return `USART1_RX(PA10) 读取："${ch || '（无输入）'}"，USART1_DR = ${hx(this.regs.USART1_DR)}`;
      }

      /* 10. EXTI0 外部中断教学配置 */
      if ((m = s.match(/^HAL_GPIO_EXTI_IT_Config\s*\(\s*(GPIO[A-C])\s*,\s*GPIO_PIN_(\d+)\s*,\s*EXTI_TRIGGER_(RISING|FALLING)\s*\)\s*;?$/i))) {
        const port = m[1].toUpperCase(), bit = Number(m[2]);
        if (port !== 'GPIOA' || bit !== 0) throw new Error(`第 ${line} 行错误：教学仿真仅支持 PA0 → EXTI0 线，请使用 HAL_GPIO_EXTI_IT_Config(GPIOA, GPIO_PIN_0, ...)`);
        this._requireClock('GPIOA', line);
        this.regs.AFIO_EXTICR1 = (this.regs.AFIO_EXTICR1 & ~0xF) | 0; // EXTI0 ← PA0
        this.regs.EXTI_IMR |= 1;
        if (m[3].toUpperCase() === 'RISING') this.regs.EXTI_RTSR |= 1;
        else this.regs.EXTI_FTSR |= 1;
        return `配置 PA0 → EXTI0（${m[3].toUpperCase() === 'RISING' ? '上升沿' : '下降沿'}触发）：EXTI_IMR = ${hx(this.regs.EXTI_IMR)}`;
      }
      if (/^HAL_NVIC_EnableIRQ\s*\(\s*EXTI0_IRQn\s*\)\s*;?$/i.test(s)) {
        this.irqEnabled = true;
        return 'NVIC 使能 EXTI0_IRQn（允许中断进入 EXTI0_IRQHandler）';
      }
      if (/^HAL_GPIO_EXTI_ClearITPendingBit\s*\(\s*GPIO_PIN_0\s*\)\s*;?$/i.test(s)) {
        this.regs.EXTI_PR &= ~1;
        return `清除 EXTI_PR bit0：EXTI_PR = ${hx(this.regs.EXTI_PR)}`;
      }

      /* 未支持语句：必须明确报错，不允许静默忽略 */
      throw new Error(`第 ${line} 行错误：本教学仿真暂不支持语句「${s}」。支持 RCC 时钟使能、GPIO 初始化/写/读/翻转、if/else 条件、变量赋值、HAL_Delay、TIM2 定时/PWM、USART1 收发与 EXTI0 外部中断。`);
    }

    decodePinMode(port, bit) { return decodePinMode(this.regs, port, bit); }

    pwmDuty() {
      const arr = this.regs.TIM2_ARR;
      if (!arr || arr === 0xFFFFFFFF) return 0;
      return Math.min(100, Math.round(this.regs.TIM2_CCR1 / arr * 100));
    }

    /* 由寄存器推导硬件状态 */
    hardware() {
      const r = this.regs;
      const pin = id => {
        const p = PIN_MAP[id];
        if (!p) return null;
        if (!PORT_BASE[p.port]) return { ...p, mode: '专用引脚', level: 0 };
        const mode = decodePinMode(r, p.port, p.bit);
        const idr = r[p.port + '_IDR'], odr = r[p.port + '_ODR'];
        const level = /输出/.test(mode) ? ((odr >> p.bit) & 1) : ((idr >> p.bit) & 1);
        return {
          ...p, mode, level, clock: this._clockEnabled(p.port),
          outputState: /输出/.test(mode) ? (level ? '高电平' : '低电平') : '输入',
        };
      };
      const prof = this.profile;
      const ledSpec = prof.onboardLed;
      const ledPin = pin(ledSpec.pin);
      const ledOn = !!(ledPin && ledPin.clock && /输出/.test(ledPin.mode) && ledPin.level === ledSpec.activeLevel);
      const extSpec = prof.externalLed;
      const extPin = extSpec.enabled && extSpec.pin ? pin(extSpec.pin) : null;
      const extConnected = !!(this.wiring.externalLed && extSpec.enabled);
      const extOn = !!(extConnected && extPin && extPin.clock && /输出/.test(extPin.mode) && extPin.level === extSpec.activeLevel);
      return {
        chip: CHIP,
        regs: { ...r },
        profile: prof,
        powerOn: true,                       // 3.3V 电源灯常亮，与用户代码无关
        pins: Object.fromEntries(PINS.map(p => [p.id, pin(p.id)])),
        led: { ...ledSpec, level: ledPin ? ledPin.level : null, mode: ledPin ? ledPin.mode : '', on: ledOn },
        ledOnboard: ledOn,
        ledPC13: ledSpec.pin === 'PC13' ? ledOn : false,
        externalLed: { ...extSpec, connected: extConnected, level: extPin ? extPin.level : null, on: extOn },
        ledPA5: extSpec.pin === 'PA5' ? extOn : false,
        pwmDuty: (this.regs.TIM2_CR1 & 1) ? this.pwmDuty() : 0,
        tx: this.tx.slice(),
        rx: this.rx,
        vars: { ...this.vars },
        exti: {
          enabled: !!(r.EXTI_IMR & 1), rising: !!(r.EXTI_RTSR & 1), falling: !!(r.EXTI_FTSR & 1),
          pending: !!(r.EXTI_PR & 1), nvic: this.irqEnabled, hasIsr: this.isr.statements.length > 0,
        },
        timeMs: this.timeMs,
        status: this.status,
      };
    }

    /* 点击 GPIO 时展示的完整信息 */
    pinInfo(id) {
      const p = this.hardware().pins[id];
      if (!p) return null;
      const cr = p.bit < 8 ? `${p.port}_CRL` : `${p.port}_CRH`;
      const regs = p.port && PORT_BASE[p.port]
        ? [{ name: 'RCC_APB2ENR', addr: hx(REG.RCC_APB2ENR), value: hx(this.regs.RCC_APB2ENR) },
           { name: cr, addr: hx(REG[cr]), value: hx(this.regs[cr]) },
           { name: `${p.port}_ODR`, addr: hx(REG[p.port + '_ODR']), value: hx(this.regs[p.port + '_ODR']) },
           { name: `${p.port}_IDR`, addr: hx(REG[p.port + '_IDR']), value: hx(this.regs[p.port + '_IDR']) }]
        : [];
      const code = p.port && PORT_BASE[p.port]
        ? `HAL_RCC_${p.port}_CLK_ENABLE();\nGPIO_InitStruct.Pin = GPIO_PIN_${p.bit};\nGPIO_InitStruct.Mode = GPIO_MODE_OUTPUT_PP;\nHAL_GPIO_Init(${p.port}, &GPIO_InitStruct);\nHAL_GPIO_WritePin(${p.port}, GPIO_PIN_${p.bit}, GPIO_PIN_${p.level ? 'SET' : 'RESET'});`
        : `// ${id} 为芯片专用引脚（${p.alt}）`;
      const prof = this.profile;
      const hw = this.hardware();
      let plain = `${p.id} 是 LQFP48 封装第 ${p.num} 脚，可复用为 ${p.alt}；${p.board}。`;
      if (id === prof.onboardLed.pin) {
        plain = `${prof.onboardLed.plain} 板卡：${prof.boardName}。${prof.onboardLed.hint}。`;
      } else if (id === prof.externalLed.pin) {
        plain = prof.externalLed.enabled && this.wiring.externalLed
          ? `${id} 已按板卡配置表接外接 LED：${prof.externalLed.connection}（有效电平 ${prof.externalLed.activeLevel}）。`
          : `${id} 是普通 GPIO / 扩展排针，默认没有接板载 LED；改动它不会影响 ${prof.onboardLed.pin} 板载 LED。如需外接 LED 必须由板卡配置表明确创建电路。`;
      }
      return { ...p, registers: regs, code, plain, activeHint: id === prof.onboardLed.pin ? prof.onboardLed.hint : '', connection: id === prof.onboardLed.pin ? prof.onboardLed.connection : '' };
    }

    /* 按实验目标检查当前寄存器与接线（给出具体错误原因，不用假结果） */
    checkExperiment(expId) {
      const errs = [], ok = [], h = this.hardware(), r = this.regs;
      const clk = (port, bit) => this._clockEnabled(port) ? ok.push(`${port} 时钟已使能（RCC_APB2ENR bit${bit}）`) : errs.push(`${port} 时钟未使能：执行 HAL_RCC_${port}_CLK_ENABLE()`);
      if (expId === 'stm32-led') return this.checkWiring();
      if (expId === 'stm32-button') {
        clk('GPIOA', 2); clk('GPIOC', 4);
        if (!/输入/.test(h.pins.PA0.mode)) errs.push('PA0 须配置为输入模式（GPIO_MODE_INPUT）');
        else ok.push(`PA0 输入模式：${h.pins.PA0.mode}，当前电平 ${h.pins.PA0.level}`);
        if (!/输出/.test(h.pins.PC13.mode)) errs.push('PC13 须配置为输出模式以驱动板载 LED');
        else ok.push(`PC13 输出模式：${h.pins.PC13.mode}，板载 LED ${h.led.on ? '亮' : '灭'}`);
        if (!this.wiring.pa0Button) errs.push('PA0 按键未接入虚拟电路');
        else ok.push('PA0 用户按键已接入（按下为高电平，松开为低电平）');
      } else if (expId === 'stm32-timer' || expId === 'stm32-pwm') {
        if (!(r.RCC_APB1ENR & 1)) errs.push('TIM2 时钟未使能：执行 __HAL_RCC_TIM2_CLK_ENABLE()');
        else ok.push('TIM2 时钟已使能（RCC_APB1ENR bit0）');
        if (r.TIM2_ARR === 0 || r.TIM2_ARR === 0xFFFFFFFF) errs.push('TIM2_ARR 未设置：请设置 htim2.Init.Period');
        else ok.push(`TIM2 预分频 PSC=${r.TIM2_PSC}，自动重装载 ARR=${r.TIM2_ARR}`);
        if (!(r.TIM2_CR1 & 1)) {
          if (expId === 'stm32-timer' && r.TIM2_CNT > 0) ok.push(`TIM2 已启动并计数后停止，当前 TIM2_CNT=${r.TIM2_CNT}`);
          else errs.push('TIM2 未启动：执行 HAL_TIM_Base_Start / HAL_TIM_PWM_Start');
        } else ok.push(`TIM2 已启动，当前 TIM2_CNT=${r.TIM2_CNT}`);
        if (expId === 'stm32-pwm') {
          if (!(r.TIM2_CCER & 1)) errs.push('TIM2_CH1 输出未使能：执行 HAL_TIM_PWM_Start(&htim2, TIM_CHANNEL_1)');
          else ok.push(`TIM2_CH1 PWM 占空比 = ${h.pwmDuty}%（CCR1=${r.TIM2_CCR1} / ARR=${r.TIM2_ARR}）`);
        }
      } else if (expId === 'stm32-uart') {
        clk('USART1', 14);
        if (!(r.USART1_CR1 & (1 << 3))) errs.push('USART1 发送器未使能：执行 HAL_UART_Transmit');
        else ok.push(`USART1 发送已使能（TE=1，PA9/TX），已发送 ${h.tx.length} 段文本`);
        if (!(r.USART1_CR1 & (1 << 2))) errs.push('USART1 接收器未使能：执行 HAL_UART_Receive');
        else ok.push('USART1 接收已使能（RE=1，PA10/RX）');
      } else if (expId === 'stm32-exti') {
        clk('GPIOA', 2);
        if (!(r.RCC_APB2ENR & 1)) errs.push('AFIO 时钟未使能：执行 __HAL_RCC_AFIO_CLK_ENABLE()');
        else ok.push('AFIO 时钟已使能（RCC_APB2ENR bit0，EXTI0 映射 PA0）');
        if (!(r.EXTI_IMR & 1)) errs.push('EXTI0 中断屏蔽未解除：执行 HAL_GPIO_EXTI_IT_Config(GPIOA, GPIO_PIN_0, ...)');
        else ok.push(`EXTI0 已使能：${h.exti.rising ? '上升沿' : ''}${h.exti.rising && h.exti.falling ? ' / ' : ''}${h.exti.falling ? '下降沿' : ''}触发`);
        if (!h.exti.nvic) errs.push('NVIC 未使能：执行 HAL_NVIC_EnableIRQ(EXTI0_IRQn)');
        else ok.push('NVIC 已使能 EXTI0_IRQn');
        if (!h.exti.hasIsr) errs.push('未定义 void EXTI0_IRQHandler(void) 中断服务程序');
        else ok.push('已定义 EXTI0_IRQHandler，中断触发后由真实代码执行');
      }
      return { ok: errs.length === 0, errors: errs, checks: ok };
    }

    /* 按占空比写入 TIM2_CCR1 寄存器（真实寄存器写入，不改假动画） */
    setPwmDuty(pct) {
      if (!(this.regs.RCC_APB1ENR & 1)) throw new Error('TIM2 时钟未使能，无法设置占空比');
      if (!this.regs.TIM2_ARR || this.regs.TIM2_ARR === 0xFFFFFFFF) throw new Error('TIM2_ARR 未设置，无法计算 CCR1');
      const v = Math.max(0, Math.min(100, Number(pct) || 0));
      this.regs.TIM2_CCR1 = Math.round(v / 100 * this.regs.TIM2_ARR);
      this._log('ok', `设置 TIM2_CCR1 = ${this.regs.TIM2_CCR1}（占空比 ${this.pwmDuty()}%）`);
      return this.hardware();
    }

    /* 按当前板卡配置表检查接线与配置（给出具体错误原因） */
    checkWiring() {
      const errs = [], ok = [];
      const prof = this.profile;
      const ledSpec = prof.onboardLed;
      const pin = this.hardware().pins[ledSpec.pin];
      ok.push(`${prof.powerLed.label}：${prof.powerLed.note}`);
      ok.push(`板载 LED 连线：${ledSpec.connection}（${ledSpec.hint}）`);
      if (!this._clockEnabled(ledSpec.port)) errs.push(`${ledSpec.port} 时钟未使能：执行 HAL_RCC_${ledSpec.port}_CLK_ENABLE()（RCC_APB2ENR bit${RCC_PORT_BIT[ledSpec.port]}）。`);
      else ok.push(`${ledSpec.port} 时钟已使能`);
      if (!pin || !/输出/.test(pin.mode)) errs.push(`${ledSpec.pin} 不是输出模式：请设置 GPIO_InitStruct.Mode = GPIO_MODE_OUTPUT_PP 并调用 HAL_GPIO_Init。`);
      else ok.push(`${ledSpec.pin} 已配置为 ${pin.mode}，当前 ${pin.level ? '高电平(1)' : '低电平(0)'}`);
      if (this.wiring.externalLed && prof.externalLed.enabled) {
        const ext = prof.externalLed;
        const ep = this.hardware().pins[ext.pin];
        ok.push(`外接 LED 连线：${ext.connection}`);
        if (!this._clockEnabled(ext.port)) errs.push(`${ext.port} 时钟未使能（外接 LED 无法工作）。`);
        if (!ep || !/输出/.test(ep.mode)) errs.push(`${ext.pin} 不是输出模式（外接 LED 无法工作）。`);
      }
      return { ok: errs.length === 0, errors: errs, checks: ok };
    }
  }

  STM32Sim.CHIP = CHIP;
  STM32Sim.PINS = PINS;
  STM32Sim.PIN_MAP = PIN_MAP;
  STM32Sim.REG = REG;
  STM32Sim.parseCode = parseCode;
  STM32Sim.decodePinMode = decodePinMode;
  STM32Sim.BOARD_PROFILES = BOARD_PROFILES;
  STM32Sim.DEFAULT_PROFILE = DEFAULT_PROFILE;
  STM32Sim.STARTER_LED = BOARD_PROFILES[DEFAULT_PROFILE].starterCode;

  const API = { STM32Sim, CHIP, PINS, PIN_MAP, REG, BOARD_PROFILES, DEFAULT_PROFILE, parseCode };
  root.STM32_SIM = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
