/* =========================================================================
 * embed-lab.js —— 嵌入式互动实验台
 * 亲手点灯、闪烁、PWM 调光、温度控制风扇，理解"算法调控硬件"
 * ========================================================================= */
(function (root) {
  'use strict';

  /* 状态：由 app.js 传入并持久化 */
  function defaultState() {
    return { ledOn: true, mode: 'on', pwm: 75, temp: 30, threshold: 28,
             fanOn: true, blinkOn: true };
  }

  function render(st) {
    const codeLine = st.mode === 'on'
      ? `HAL_GPIO_WritePin(GPIOA, GPIO_PIN_5, GPIO_PIN_${st.ledOn ? 'SET' : 'RESET'});`
      : st.mode === 'blink'
        ? 'while(1){ LED_ON; delay(500); LED_OFF; delay(500); }'
        : `PWM_SetDuty(TIM2, CH1, ${st.pwm});   // 占空比 ${st.pwm}%`;

    const ledBrightness = st.mode === 'pwm' ? (0.35 + st.pwm / 100 * 0.65) : (st.ledOn ? 1 : 0.12);
    const ledColor = st.mode === 'pwm'
      ? `rgba(255,214,92,${ledBrightness})` : (st.ledOn ? '#ffd65c' : '#e8ece8');

    const fanSpeed = st.fanOn ? Math.min(100, Math.max(1, Math.round((st.temp - st.threshold + 4) * 12))) : 0;
    const fanReason = st.temp > st.threshold
      ? `温度 ${st.temp}℃ > 阈值 ${st.threshold}℃ → 开风扇`
      : `温度 ${st.temp}℃ ≤ 阈值 ${st.threshold}℃ → 关风扇`;

    return `
      <div class="guide" style="max-width:1100px">
        <div class="guide-head">
          <span class="guide-kicker">🔌 嵌入式实验台 · STM32（ARM Cortex-M）外设模拟</span>
          <button class="guide-skip" id="elBack">← 返回引导</button>
        </div>
        <div class="e-lab-grid">
          <!-- 左：LED 实验 -->
          <div class="card">
            <h2>实验 1：点亮 / 调光 LED <span class="tag">GPIO + PWM</span></h2>
            <div class="body">
              <div class="e-lab-visual">
                <svg viewBox="0 0 340 180" class="e-svg">
                  <rect x="20" y="55" width="100" height="70" rx="10" fill="#1f6f5c"/>
                  <text x="70" y="92" text-anchor="middle" class="e-chip-t sm">STM32</text>
                  <text x="70" y="112" text-anchor="middle" class="e-chip-s">PA5 引脚</text>
                  <line x1="120" y1="90" x2="180" y2="90" class="e-arrow" stroke="${st.mode==='on'&&!st.ledOn?'#c9d2cb':'#1f6f5c'}"/>
                  <circle cx="215" cy="90" r="30" fill="${ledColor}" stroke="#d8a93c" stroke-width="2"
                    style="filter:${st.mode==='pwm'?`drop-shadow(0 0 ${st.pwm/12}px #ffd65c)`:st.ledOn?'drop-shadow(0 0 12px #ffd65c)':'none'}"/>
                  <text x="215" y="102" text-anchor="middle" style="font-size:24px">💡</text>
                  <text x="270" y="96" class="e-cap">${st.mode==='pwm'?`亮度 ${st.pwm}%`:st.ledOn?'亮':'灭'}</text>
                </svg>
              </div>
              <div class="e-seg">
                ${[['on','常亮'],['blink','闪烁'],['pwm','调光(PWM)']].map(([k,t])=>
                  `<button data-mode="${k}" class="${st.mode===k?'on':''}">${t}</button>`).join('')}
              </div>
              ${st.mode==='pwm'?`
                <div class="e-ctrl"><label>占空比（亮的时间占比）</label>
                  <input type="range" id="elPwm" min="0" max="100" value="${st.pwm}">
                  <b>${st.pwm}%</b></div>`:''}
              ${st.mode==='blink'?`
                <div class="e-ctrl"><label>闪烁状态</label>
                  <button class="btn" id="elBlink">${st.blinkOn?'点亮中…':'熄灭中…'}</button></div>`:''}
              ${st.mode==='on'?`
                <div class="e-ctrl"><button class="btn p" id="elToggle">${st.ledOn?'熄灭 LED':'点亮 LED'}</button></div>`:''}
              <div class="e-code-line">${esc(codeLine)}</div>
            </div>
          </div>

          <!-- 右：温控风扇 -->
          <div class="card">
            <h2>实验 2：温度调控风扇 <span class="tag o">传感器 + 闭环</span></h2>
            <div class="body">
              <div class="e-lab-visual">
                <svg viewBox="0 0 340 180" class="e-svg">
                  <g transform="translate(30,55)">
                    <rect x="0" y="0" width="96" height="72" rx="10" fill="#fff" stroke="#d9e3dc"/>
                    <text x="48" y="34" text-anchor="middle" style="font-size:24px">🌡️</text>
                    <text x="48" y="60" text-anchor="middle" class="e-t sm">${st.temp}℃</text>
                  </g>
                  <text x="145" y="100" class="e-arrow-txt">→</text>
                  <g transform="translate(175,55)">
                    <rect x="0" y="0" width="96" height="72" rx="10" fill="#e7f0ec" stroke="#1f6f5c"/>
                    <text x="48" y="42" text-anchor="middle" class="e-t sm">算法判断</text>
                    <text x="48" y="62" text-anchor="middle" class="e-s">&gt;${st.threshold}℃ ?</text>
                  </g>
                  <g transform="translate(295,90)">
                    <text x="0" y="0" text-anchor="middle" class="${fanSpeed>0?'e-fan':''}"
                      id="eFanIcon" style="font-size:44px;${fanSpeed>0?`animation-duration:${Math.max(0.25, 3-fanSpeed/100*2.5).toFixed(2)}s`:''}">🌀</text>
                  </g>
                  <text x="170" y="160" text-anchor="middle" class="e-cap">${fanReason}</text>
                </svg>
              </div>
              <div class="e-ctrl"><label>环境温度</label>
                <input type="range" id="elTemp" min="15" max="40" value="${st.temp}">
                <b>${st.temp}℃</b></div>
              <div class="e-ctrl"><label>启动阈值</label>
                <input type="range" id="elTh" min="20" max="35" value="${st.threshold}">
                <b>${st.threshold}℃</b></div>
              <div class="e-result ${st.fanOn?'warn':''}">
                ${st.fanOn?`风扇运转中 · 转速约 ${fanSpeed}%`:'风扇已关闭'}
              </div>
              <div class="e-code-line">if (temp &gt; ${st.threshold}) fan_on(); else fan_off();</div>
            </div>
          </div>
        </div>
        <div class="card" style="margin-top:14px">
          <h2>你刚才做的事，就是嵌入式的全部</h2>
          <div class="body" style="font-size:14px;line-height:1.95;color:#37423d">
            ✅ 用<b>代码</b>改变了引脚的高低电平 → 灯亮/灭<br>
            ✅ 用<b>PWM</b>（快速开关）调出了中间的亮度<br>
            ✅ 让芯片<b>读温度</b>、<b>做判断</b>、再<b>控制风扇</b>——这就是"算法调控硬件"<br>
            <span style="color:var(--orange)">真实项目只是把这几步重复很多次、加上中断和更复杂的算法。</span><br>
            <span style="color:var(--sub);font-size:12.5px">架构边界：这里模拟的是 STM32（ARM Cortex-M 内核）的 GPIO / TIM / ADC 外设层与 HAL 风格 C 代码，<b>不加载也不执行 RV32I 指令</b>；RV32I 请走独立的「RISC-V 路线」。</span>
          </div>
        </div>
      </div>`;
  }

  function esc(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');}

  const API = { defaultState, render };
  root.EMBED_LAB = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
