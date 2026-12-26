/* STM32F103C8T6 Blue Pill 板级 LED 约束与验收自测 */
const fs = require('fs');
const path = require('path');
require('../src/stm32-sim.js');
require('../src/lab-framework.js');
const { STM32Sim, CHIP, PIN_MAP, REG, BOARD_PROFILES, DEFAULT_PROFILE } = globalThis.STM32_SIM;
const LAB = globalThis.MLP_LAB;
let total = 0, pass = 0;
function check(name, cond, detail) {
  total++;
  if (cond) pass++;
  else console.log('FAIL ' + name + (detail ? ': ' + detail : ''));
}

/* 1. 板卡配置表与型号 */
check('默认板卡为 Blue Pill F103C8T6', DEFAULT_PROFILE === 'blue-pill-f103c8t6');
check('板卡配置表含板名/芯片/电源灯/板载LED/外接LED',
  !!BOARD_PROFILES[DEFAULT_PROFILE].boardName && BOARD_PROFILES[DEFAULT_PROFILE].chip === 'STM32F103C8T6'
  && !!BOARD_PROFILES[DEFAULT_PROFILE].powerLed && !!BOARD_PROFILES[DEFAULT_PROFILE].onboardLed
  && !!BOARD_PROFILES[DEFAULT_PROFILE].externalLed);
check('板载 LED 指定为 PC13', BOARD_PROFILES[DEFAULT_PROFILE].onboardLed.pin === 'PC13');
check('PC13 有效电平为低电平 0', BOARD_PROFILES[DEFAULT_PROFILE].onboardLed.activeLevel === 0);
check('PC13 连线写明 3.3V → 电阻 → LED → PC13', /3\.3V.*220Ω.*PC13/.test(BOARD_PROFILES[DEFAULT_PROFILE].onboardLed.connection));
check('PA5 默认不启用外接 LED', BOARD_PROFILES[DEFAULT_PROFILE].externalLed.enabled === false);
check('3.3V 电源指示灯独立于用户代码', /不受用户代码/.test(BOARD_PROFILES[DEFAULT_PROFILE].powerLed.note));
check('主控与封装正确', CHIP.name === 'STM32F103C8T6' && CHIP.package === 'LQFP48' && CHIP.core === 'ARM Cortex-M3' && CHIP.isa === 'ARM Thumb-2');
check('真实引脚映射 PA5=15 / PC13=2 / PA9=30 / PA10=31',
  PIN_MAP.PA5.num === 15 && PIN_MAP.PC13.num === 2 && PIN_MAP.PA9.num === 30 && PIN_MAP.PA10.num === 31);
check('RCC_APB2ENR / GPIOC_ODR 地址正确', REG.RCC_APB2ENR === 0x40021018 && REG.GPIOC_ODR === 0x4001100C);
check('PA5 说明为普通 GPIO（非板载 LED）', /普通 GPIO/.test(PIN_MAP.PA5.board));

/* 2. 初始/复位默认状态 */
const sim = new STM32Sim();
check('初始 PC13 LED 熄灭', sim.hardware().ledOnboard === false && sim.hardware().ledPC13 === false);
check('初始 3.3V 电源指示灯常亮', sim.hardware().powerOn === true);
check('初始 PA5 外接 LED 未连接', sim.hardware().externalLed.connected === false && sim.hardware().ledPA5 === false);
check('初始 GPIOC 时钟关闭、PC13 浮空输入', sim.regs.RCC_APB2ENR === 0 && /浮空输入/.test(sim.hardware().pins.PC13.mode));

/* 3. 验收：PC13=0 点亮，PC13=1 熄灭 */
sim.runTo(30);
check('执行示例后 GPIOC 时钟使能', (sim.regs.RCC_APB2ENR & (1 << 4)) !== 0);
check('执行示例后 PC13 为推挽输出', /推挽输出/.test(sim.hardware().pins.PC13.mode));
check('执行示例后 GPIOC_ODR bit13 = 0', ((sim.regs.GPIOC_ODR >> 13) & 1) === 0);
check('验收①：PC13 设置为 0，仿真板载 LED 点亮', sim.hardware().pins.PC13.level === 0 && sim.hardware().led.on === true && sim.hardware().ledOnboard === true);
check('while(1) 空循环只执行一次初始化', sim.steps === 6 && sim.status === 'done');
sim.setPinLevel('PC13', 1);
check('验收②：PC13 设置为 1，仿真板载 LED 熄灭', sim.hardware().pins.PC13.level === 1 && sim.hardware().led.on === false && sim.hardware().ledOnboard === false);
sim.setPinLevel('PC13', 0);
check('PC13 改回 0 再次点亮', sim.hardware().led.on === true && ((sim.regs.GPIOC_ODR >> 13) & 1) === 0);
check('电源灯始终常亮，与 PC13 无关', sim.hardware().powerOn === true);

/* 4. 验收：重置后恢复开发板默认状态 */
sim.reset();
check('验收③：重置后 LED 灭、时钟关、模式浮空、电源灯常亮',
  sim.hardware().ledOnboard === false && sim.regs.RCC_APB2ENR === 0
  && sim.regs.GPIOC_ODR === 0 && sim.regs.GPIOC_CRH === 0x44444444
  && /浮空输入/.test(sim.hardware().pins.PC13.mode) && sim.hardware().powerOn === true);

/* 5. 验收：修改 PA5 不改变板载 PC13 LED（除非明确创建外接电路） */
sim.runTo(30); // PC13 = 0 → 亮
const pa5Code = [
  'HAL_RCC_GPIOA_CLK_ENABLE();',
  'GPIO_InitStruct.Pin = GPIO_PIN_5;',
  'GPIO_InitStruct.Mode = GPIO_MODE_OUTPUT_PP;',
  'HAL_GPIO_Init(GPIOA, &GPIO_InitStruct);',
  'HAL_GPIO_WritePin(GPIOA, GPIO_PIN_5, GPIO_PIN_SET);',
  'HAL_GPIO_WritePin(GPIOA, GPIO_PIN_5, GPIO_PIN_RESET);',
].join('\n');
const pa5 = new STM32Sim(pa5Code);
pa5.runTo(30);
check('仅操作 PA5 时板载 PC13 LED 保持熄灭', pa5.hardware().ledOnboard === false && pa5.hardware().pins.PC13.level === 0);
const pa5OnPc13 = new STM32Sim([
  'HAL_RCC_GPIOC_CLK_ENABLE();',
  'GPIO_InitStruct.Pin = GPIO_PIN_13;',
  'GPIO_InitStruct.Mode = GPIO_MODE_OUTPUT_PP;',
  'HAL_GPIO_Init(GPIOC, &GPIO_InitStruct);',
  'HAL_GPIO_WritePin(GPIOC, GPIO_PIN_13, GPIO_PIN_RESET);',
  'HAL_RCC_GPIOA_CLK_ENABLE();',
  'GPIO_InitStruct.Pin = GPIO_PIN_5;',
  'HAL_GPIO_Init(GPIOA, &GPIO_InitStruct);',
  'HAL_GPIO_WritePin(GPIOA, GPIO_PIN_5, GPIO_PIN_SET);',
].join('\n'));
pa5OnPc13.runTo(30);
check('验收④：修改 PA5 不改变板载 PC13 LED 状态', pa5OnPc13.hardware().ledOnboard === true
  && ((pa5OnPc13.regs.GPIOC_ODR >> 13) & 1) === 0 && pa5OnPc13.hardware().ledPA5 === false);
check('PA5 引脚详情说明默认无 LED 且不影响 PC13', /默认没有接板载 LED/.test(pa5OnPc13.pinInfo('PA5').plain));

/* 6. 验收：代码、GPIO、寄存器、2D 图显示同一个 PC13 状态 */
const s3 = new STM32Sim();
s3.runTo(30);   // 代码写 GPIO_PIN_RESET → ODR13=0 → PC13=0 → LED 亮
const h3 = s3.hardware();
const svg3 = LAB.boardSVG(h3);
check('验收⑤：代码/ODR/PC13/2D 图同为点亮状态',
  /GPIO_PIN_RESET/.test(s3.code) && ((s3.regs.GPIOC_ODR >> 13) & 1) === 0
  && h3.pins.PC13.level === 0 && h3.led.on === true && svg3.includes('PC13 = 0') && svg3.includes('板载 LED 亮'));
s3.setPinLevel('PC13', 1);
const svg4 = LAB.boardSVG(s3.hardware());
check('设置 PC13=1 后寄存器/引脚/2D 图同为熄灭',
  ((s3.regs.GPIOC_ODR >> 13) & 1) === 1 && s3.hardware().pins.PC13.level === 1
  && s3.hardware().led.on === false && svg4.includes('PC13 = 1') && svg4.includes('板载 LED 灭'));
check('2D 图明确显示板卡型号、PC13 连线、低电平点亮、电源指示灯区别',
  svg3.includes('STM32F103C8T6 最小系统板') && svg3.includes('3.3V → 220Ω 电阻 → LED+ → LED- → PC13（第 2 脚）')
  && svg3.includes('低电平点亮') && svg3.includes('3.3V 电源指示灯 · 常亮') && svg3.includes('不受用户代码控制'));
check('2D 图默认显示 PA5 未接外接 LED', svg3.includes('未创建外接 LED 电路') && svg3.includes('PA5 仅为普通 GPIO'));
check('引脚详情含 PC13 连线与通俗解释', s3.pinInfo('PC13').connection.includes('3.3V') && /低电平/.test(s3.pinInfo('PC13').plain));

/* 7. 板卡切换必须重新指定 LED 引脚、有效电平与连接方式 */
const sw = new STM32Sim();
sw.loadProfile('f103-pa5-external');
check('切换板卡后加载该板卡配置与起始代码', sw.profile.id === 'f103-pa5-external' && /GPIO_PIN_5/.test(sw.code));
check('切换板卡后明确外接 LED 连接与有效电平', sw.profile.externalLed.enabled === true && sw.profile.externalLed.activeLevel === 1 && /PA5 →/.test(sw.profile.externalLed.connection));
check('切换板卡不继承旧板电路假设', sw.wiring.externalLed === true && sw.profile.onboardLed.pin === 'PC13');
sw.runTo(30);
check('切换板后 PA5 外接 LED 点亮而板载 PC13 LED 仍灭', sw.hardware().externalLed.on === true && sw.hardware().ledOnboard === false);
const swSvg = LAB.boardSVG(sw.hardware());
const swLesson = LAB.lessonFor(LAB.EXPERIMENTS[0], sw.hardware());
check('切换板后 2D 图显示外接 LED 电路而非“PA5 默认普通 GPIO”', swSvg.includes('PA5 已创建外接 LED 电路') && !swSvg.includes('PA5 默认普通 GPIO') && swSvg.includes('PA5 = 1') && swSvg.includes('外接 LED 亮'));
check('切换板后左侧实验说明同步更新目标/知识/连线/思考题',
  swLesson.goal.includes('教学扩展板') && swLesson.goal.includes('PA5 外接 LED')
  && swLesson.knowledge.some(k => k.includes('GPIOA_ODR bit5 = 1'))
  && swLesson.connection.includes('PA5 → 220Ω')
  && swLesson.question.answer === 2 && swLesson.question.qid.includes('f103-pa5-external'));
const bpLesson = LAB.lessonFor(LAB.EXPERIMENTS[0], s3.hardware());
check('默认 Blue Pill 实验说明仍为 PC13 低电平点亮', bpLesson.goal.includes('PC13 输出 0') && bpLesson.question.answer === 1 && bpLesson.connection.includes('PC13'));
check('未知板卡配置明确报错', (() => { try { sw.loadProfile('unknown'); return false; } catch (e) { return /未知板卡配置/.test(e.message); } })());

/* 8. 错误提示与外设 */
const bad = new STM32Sim('int main(void) {\n  HAL_RCC_GPIOC_CLK_ENABLE();\n  HAL_GPIO_WritePin(GPIOC, GPIO_PIN_13, GPIO_PIN_RESET);\n}');
bad.step(); bad.step();
check('未配置 PC13 输出模式时写引脚明确报错', bad.status === 'error' && /输出模式/.test(bad.error) && /第 3 行/.test(bad.error));
const unknown = new STM32Sim('int main(void) {\n  Some_Unknown_Function();\n}');
unknown.step();
check('未支持语句明确报错并带行号', unknown.status === 'error' && /不支持/.test(unknown.error) && /第 2 行/.test(unknown.error));
const s4 = new STM32Sim();
s4.runTo(30);
s4.setInput('PA0', 1);
check('注入按键输入更新 IDR', ((s4.regs.GPIOA_IDR >> 0) & 1) === 1 && s4.hardware().pins.PA0.level === 1);
const pwm = new STM32Sim('__HAL_RCC_TIM2_CLK_ENABLE();\nhtim2.Instance = TIM2;\nhtim2.Init.Prescaler = 72;\nhtim2.Init.Period = 100;\nHAL_TIM_PWM_Init(&htim2);\nHAL_TIM_PWM_Start(&htim2, TIM_CHANNEL_1);\n__HAL_TIM_SET_COMPARE(&htim2, TIM_CHANNEL_1, 30);');
pwm.runTo(20);
check('TIM2 PWM 占空比由 CCR1/ARR 计算', pwm.hardware().pwmDuty === 30);
const uart = new STM32Sim('HAL_RCC_USART1_CLK_ENABLE();\nHAL_UART_Transmit(&huart1, (uint8_t*)"OK", 2, 100);');
uart.runTo(10);
check('USART1 发送写入 tx 缓冲', uart.hardware().tx.join() === 'OK');

/* 9. 架构隔离 */
const code = fs.readFileSync(path.join(__dirname, '..', 'src', 'stm32-sim.js'), 'utf8');
check('STM32 仿真器不加载 RV32I 指令', !/\b(addi|funct7|lw|sw|auipc)\b/.test(code));
check('STM32 仿真器声明 ARM Thumb-2', /ARM Thumb-2/.test(code));

console.log(`\nSTM32 Blue Pill 板级 LED 验收：${pass} / ${total} 通过`);
process.exit(pass === total ? 0 : 1);
