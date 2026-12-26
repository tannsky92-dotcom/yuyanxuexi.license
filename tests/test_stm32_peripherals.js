/* STM32 按键 / 定时器 / PWM / UART / EXTI0 教学仿真验收 */
require('../src/stm32-sim.js');
require('../src/lab-framework.js');
const { STM32Sim } = globalThis.STM32_SIM;
const LAB = globalThis.MLP_LAB;
let total = 0, pass = 0;
function check(name, cond, detail) {
  total++;
  if (cond) pass++;
  else console.log('FAIL ' + name + (detail ? ': ' + detail : ''));
}

/* 1. PA0 按键输入 → if/else 代码 → PC13 板载 LED（低电平点亮） */
const btnCode = [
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
].join('\n');
const btn = new STM32Sim(btnCode);
btn.runTo(15);
check('按键代码初始化完成且仅循环 while(1) 体', btn.steps >= 11 && btn.steps <= 16 && btn.status === 'paused', String(btn.steps));
check('PA0 默认低电平 → PC13 = 1 → 板载 LED 灭', btn.hardware().pins.PA0.level === 0 && btn.hardware().pins.PC13.level === 1 && btn.hardware().ledOnboard === false);
btn.setInput('PA0', 1);
btn.pollLoop(60);
check('注入 PA0=1 后代码读 IDR 并写 PC13=0 → 板载 LED 亮', btn.hardware().pins.PC13.level === 0 && btn.hardware().ledOnboard === true && btn.vars.btn === 1);
btn.setInput('PA0', 0);
btn.pollLoop(60);
check('松开 PA0 后代码写 PC13=1 → 板载 LED 灭', btn.hardware().pins.PC13.level === 1 && btn.hardware().ledOnboard === false);

/* 2. TIM2 定时计数 + HAL_Delay */
const tim = new STM32Sim([
  '__HAL_RCC_TIM2_CLK_ENABLE();',
  'htim2.Instance = TIM2;',
  'htim2.Init.Prescaler = 72;',
  'htim2.Init.Period = 999;',
  'HAL_TIM_Base_Init(&htim2);',
  'HAL_TIM_Base_Start(&htim2);',
  'HAL_Delay(250);',
  'HAL_Delay(300);',
].join('\n'));
tim.runTo(20);
check('TIM2 启动后 PSC/ARR/CR1 正确', tim.regs.TIM2_PSC === 72 && tim.regs.TIM2_ARR === 999 && (tim.regs.TIM2_CR1 & 1) === 1);
check('HAL_Delay 同步推进 TIM2_CNT', tim.regs.TIM2_CNT === 550 && tim.hardware().timeMs === 550, String(tim.regs.TIM2_CNT));

/* 3. PWM 占空比 */
const pwm = new STM32Sim([
  '__HAL_RCC_TIM2_CLK_ENABLE();',
  'htim2.Instance = TIM2;',
  'htim2.Init.Prescaler = 72;',
  'htim2.Init.Period = 100;',
  'HAL_TIM_PWM_Init(&htim2);',
  'HAL_TIM_PWM_Start(&htim2, TIM_CHANNEL_1);',
  '__HAL_TIM_SET_COMPARE(&htim2, TIM_CHANNEL_1, 65);',
].join('\n'));
pwm.runTo(10);
check('PWM 占空比由 CCR1/ARR 计算为 65%', pwm.hardware().pwmDuty === 65 && pwm.regs.TIM2_CCR1 === 65);

/* 4. USART1 发送与接收 */
const uart = new STM32Sim([
  'HAL_RCC_USART1_CLK_ENABLE();',
  'HAL_UART_Transmit(&huart1, (uint8_t*)"READY", 5, 100);',
  'HAL_UART_Receive(&huart1, (uint8_t*)rxBuf, 1, 100);',
  'if (rxBuf == 65) {',
  '  HAL_UART_Transmit(&huart1, (uint8_t*)"OK", 2, 100);',
  '}',
].join('\n'));
uart.setRx('A');
uart.runTo(20);
check('USART1 发送 READY 与接收 A(65) 并回 OK', uart.hardware().tx.join('|') === 'READY|OK' && uart.vars.rxBuf === 65 && uart.log.some(l => /USART1_DR = 0x00000041/.test(l.text)));

/* 5. EXTI0 外部中断：PA0 上升沿触发 ISR 翻转 PC13 */
const extiCode = [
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
].join('\n');
const exti = new STM32Sim(extiCode);
exti.runTo(40);
check('EXTI0 配置写入 IMR/RTSR 且 NVIC 使能', exti.hardware().exti.enabled && exti.hardware().exti.rising && exti.hardware().exti.nvic && exti.hardware().exti.hasIsr);
check('未按键时板载 LED 灭', exti.hardware().ledOnboard === false && exti.hardware().pins.PC13.level === 1);
exti.setInput('PA0', 1);
exti.runIsr();
check('PA0 上升沿进入 ISR 翻转 PC13=0 → 板载 LED 亮', exti.hardware().pins.PC13.level === 0 && exti.hardware().ledOnboard === true);
check('ISR 执行后自动清除 EXTI_PR bit0', exti.hardware().exti.pending === false && !exti.inIsr);
exti.setInput('PA0', 1); // 无新边沿
check('无新边沿不重复触发中断', exti.hardware().pins.PC13.level === 0 && !exti.pendingIrq);
exti.setInput('PA0', 0);
exti.setInput('PA0', 1);
exti.runIsr();
check('再次上升沿翻转 PC13=1 → 板载 LED 灭', exti.hardware().pins.PC13.level === 1 && exti.hardware().ledOnboard === false);

/* 6. 明确错误提示 */
const badCond = new STM32Sim('int main(void) {\n  if (unknown_expr) {\n  }\n}');
badCond.step();
check('不支持的条件明确报错并带行号', badCond.status === 'error' && /第 2 行错误/.test(badCond.error) && /暂不支持条件/.test(badCond.error));
const badExti = new STM32Sim('HAL_GPIO_EXTI_IT_Config(GPIOB, GPIO_PIN_1, EXTI_TRIGGER_RISING);');
badExti.step();
check('非 PA0 的 EXTI 配置明确报错', badExti.status === 'error' && /仅支持 PA0/.test(badExti.error));

/* 7. 统一实验框架：6 个 STM32 实验起始代码真实运行、检查通过、渲染含控件 */
LAB.EXPERIMENTS.filter(e => e.sim === 'stm32').forEach(e => {
  const sim = new STM32Sim(e.starterCode);
  sim.runTo(e.runSteps || 40);
  const w = sim.checkExperiment(e.id);
  const html = LAB.render({ labExp: e.id, labs: { [e.id]: { code: e.starterCode, stm: sim, selectedPin: '' } } }, { experiments: {} });
  check(`实验 ${e.id} 起始代码真实运行且接线检查通过`, w.ok && !sim.error && sim.steps > 0,
    sim.error || w.errors.join('；'));
  check(`实验 ${e.id} 渲染含代码编辑、寄存器表与接线检查`, html.includes('id="labEditor"') && html.includes('外设寄存器') && html.includes('id="labCheckWire"'));
});
const pwmSim = new STM32Sim(LAB.EXPERIMENTS.find(e => e.id === 'stm32-pwm').starterCode);
pwmSim.runTo(20);
pwmSim.setPwmDuty(30);
check('占空比快捷按钮对应真实 TIM2_CCR1 写入', pwmSim.regs.TIM2_CCR1 === 30 && pwmSim.hardware().pwmDuty === 30);
check('按键实验渲染含 PA0 控件', LAB.render({ labExp: 'stm32-button', labs: { 'stm32-button': { code: '', stm: new STM32Sim(LAB.EXPERIMENTS.find(e => e.id === 'stm32-button').starterCode), selectedPin: '' } } }, {}).includes('id="labPa0Toggle"'));
check('EXTI 实验渲染含上升沿控件', LAB.render({ labExp: 'stm32-exti', labs: { 'stm32-exti': { code: '', stm: new STM32Sim(LAB.EXPERIMENTS.find(e => e.id === 'stm32-exti').starterCode), selectedPin: '' } } }, {}).includes('id="labExtiEdge"'));
check('UART 实验渲染含串口输入控件', LAB.render({ labExp: 'stm32-uart', labs: { 'stm32-uart': { code: '', stm: new STM32Sim(LAB.EXPERIMENTS.find(e => e.id === 'stm32-uart').starterCode), selectedPin: '' } } }, {}).includes('id="labUartSend"'));

console.log(`\nSTM32 外设联动验收：${pass} / ${total} 通过`);
process.exit(pass === total ? 0 : 1);
