/* =========================================================================
 * book-examples.js —— 教材例题精讲
 * 内容改编自 Charles R. Severance《Python for Everybody》(py4e.com)
 * 授权：CC BY-NC-SA 3.0 —— 保留署名、非商业、相同方式共享。
 *
 * 每例包含：原书出处 / 原书代码 / 原书输出 / 零基础讲解 / 硬件变化解释 /
 * 硬件标签 / 可跳转的同类题库练习。代码可在本页直接改、直接跑。
 * ========================================================================= */
(function (root) {
  'use strict';

  const EXAMPLES = [
    {
      id: 'pay',
      chapter: '第 2 章 变量与表达式',
      section: '原书 2.12 节 Choosing mnemonic variable names',
      page: 'p.27',
      tag: '变量命名',
      title: '同一件事，三种名字，为什么第二种最好？',
      code: `hours = 35.0
rate = 12.50
pay = hours * rate
print(pay)`,
      output: '437.5',
      plain: `书里并排放了三段代码，做的是<b>一模一样</b>的事：<br>
        第一段用 <code>a、b、c</code>，第二段用 <code>hours、rate、pay</code>，第三段用 <code>x1q3z9ahd</code> 这种像乱码的名字。<br><br>
        Python 眼里三段完全相同，但人眼一看就知道第二段在算「工时 × 时薪 = 工资」。<br>
        <b>起好名字，就是给便签贴标签。</b>以后回头看，一眼就知道每张便签上装的是什么。`,
      hw: `三个变量最终都要落到硬件上：<code>hours</code>、<code>rate</code>、<code>pay</code> 各占一张「便签」（寄存器或内存格子）。<br>
        35.0 和 12.50 带小数，走的是 FPU 浮点乘法电路；算出的 437.5 写回 pay 那张便签，再由 <code>print</code> 经总线送到屏幕。<br>
        <b>变量名只是给人看的标签，CPU 只认地址编号。</b>`,
      chips: [['便签 / 寄存器', '变量存哪'], ['FPU 浮点乘法', '小数怎么算'], ['总线', '结果送到屏幕']],
      practice: 'circle',
    },
    {
      id: 'comment',
      chapter: '第 2 章 变量与表达式',
      section: '原书 2.11 节 Comments',
      page: 'p.26–27',
      tag: '注释',
      title: '写给未来的自己看的小纸条',
      code: `v = 5  # velocity in meters/second
print(v)`,
      output: '5',
      plain: `书里说：程序变大后，光看代码很难看出「为什么这么写」。<br>
        注释就是补上这层意思的小纸条：<code># velocity in meters/second</code> 告诉你 v 是「每秒多少米」。<br><br>
        好名字能少写注释，但像「为什么选这个近似值」这种事，名字说不清，还是得写下来。`,
      hw: `注释<b>不产生任何硬件动作</b>——解释器直接跳过它，不生成指令、不占寄存器、不耗一个时钟周期。<br>
        这恰好说明：你写的「源代码」和机器真正执行的「指令」是两层东西。<br>
        注释属于给人看的那一层，翻译完就消失了。`,
      chips: [['零指令', '注释不产生硬件动作'], ['预处理', '翻译时被跳过']],
      practice: null,
    },
    {
      id: 'count',
      chapter: '第 5 章 迭代',
      section: '原书 5.6 节 Loop patterns · counting',
      page: 'p.63–64',
      tag: '计数模式',
      title: '循环里没用到 itervar，它却决定了循环次数',
      code: `count = 0
for itervar in [3, 41, 12, 9, 74, 15]:
    count = count + 1
print('Count: ', count)`,
      output: 'Count:  6',
      plain: `书里叫它「计数模式」：先拿一个空盒子 <code>count = 0</code>，再让循环把列表里的东西一个个数过去，每数一个就往盒子里加 1。<br><br>
        注意 <code>itervar</code> 在循环体里<b>根本没用到</b>——它只是「数到哪了」的记号。<br>
        循环一结束，盒子里正好是 6。书里形容得很妙：答案最后「掉进你怀里」。`,
      hw: `<code>count</code> 和 <code>itervar</code> 通常待在寄存器里。每轮循环做三件事：<br>
        ① 从列表取下一个数（一次访存）；② <code>count</code> 加 1（ALU 加法）；③ 拿 <code>itervar</code> 和列表末尾比较（置标志位）+ 条件跳回开头。<br>
        列表在内存里连续摆放，顺序读取特别快——这叫「局部性」。`,
      chips: [['寄存器', 'count / itervar'], ['ALU 加 1', '计数器累加'], ['条件跳转', '控制循环']],
      practice: null,
    },
    {
      id: 'total',
      chapter: '第 5 章 迭代',
      section: '原书 5.6 节 Loop patterns · summing',
      page: 'p.64',
      tag: '求和模式',
      title: '只改一行，就从「数几个」变成「加起来」',
      code: `total = 0
for itervar in [3, 41, 12, 9, 74, 15]:
    total = total + itervar
print('Total: ', total)`,
      output: 'Total:  154',
      plain: `和上一个例子只差一行：把 <code>count + 1</code> 换成 <code>total + itervar</code>，就从「数有几个」变成「加起来多少」。<br><br>
        书里用这组对比告诉你：<b>循环模式是套路</b>——先准备一个变量，循环里不断更新它，结束时它就是你要的答案。`,
      hw: `<code>total</code> 是「累加器」，编译器会尽量把它固定在寄存器里，不用来回跑内存。<br>
        每轮一次 ALU 加法，6 个数就是 6 次加法。<br>
        和计数例子相比，硬件干的活几乎一样，只是加的数从常数 1 换成了刚从内存取来的 <code>itervar</code>。`,
      chips: [['累加器', '寄存器里的 total'], ['ALU 加法', '每轮一次'], ['内存', '取列表元素']],
      practice: 'arrsum',
    },
    {
      id: 'largest',
      chapter: '第 5 章 迭代',
      section: '原书 5.6 节 Loop patterns · maximum',
      page: 'p.65',
      tag: '最大值模式',
      title: '用 None 当「还没见过数」的记号',
      code: `largest = None
for itervar in [3, 41, 12, 9, 74, 15]:
    if largest is None or itervar > largest:
        largest = itervar
print('Maximum: ', largest)`,
      output: 'Maximum:  74',
      plain: `书里用 <code>None</code> 表示「我还没看到任何数」。逻辑是：<br>
        <b>要么我还没见过数（先拿第一个当最大），要么眼前这个比我见过的都大（换它）。</b><br><br>
        跟着输出看：3→41→41→41→74→74，擂主只在 41 和 74 时换人。这叫「擂台法」。`,
      hw: `<code>largest</code> 是「擂主」，存在寄存器里。<code>itervar &gt; largest</code> 在硬件里是做一次减法，看正负标志位决定要不要更新。<br>
        <code>None</code> 在机器里是一个特殊标记值，判断「是不是 None」就是一次比较。<br>
        整个循环只把列表扫一遍——一次遍历就够。`,
      chips: [['寄存器', '擂主 largest'], ['ALU 减法', '比较大小'], ['标志位', '决定更新']],
      practice: 'arrmax',
    },
    {
      id: 'strwhile',
      chapter: '第 6 章 字符串',
      section: '原书 6.3 节 Traversal through a string with a loop',
      page: 'p.70–71',
      tag: '字符串遍历',
      title: '用「手指头」一个字母一个字母指着读',
      code: `fruit = 'banana'
index = 0
while index < len(fruit):
    letter = fruit[index]
    print(letter)
    index = index + 1`,
      output: 'b\na\nn\na\nn\na',
      plain: `字符串就是一串排好队的字母。书里从 0 开始数下标：<code>fruit[0]</code> 是 b，<code>fruit[5]</code> 是 a。<br>
        这个循环用 <code>index</code> 当「手指头」，从第一个字母指到最后一个，每指一个就打印出来。<br><br>
        书里留了个练习：<b>倒着从最后一个字母往回指</b>，你能改出来吗？（提示：起点改成 <code>len(fruit) - 1</code>）`,
      hw: `字符串在内存里是一排连续的字节（英文字母在 UTF-8 下占 1 字节）。<br>
        <code>fruit[index]</code> 的地址 = 首地址 + index，一次加法就能定位。<br>
        <code>index</code> 加 1 和比较都在 ALU 完成。注意：按下标取字符只是「读」，不会改动字符串本身。`,
      chips: [['内存', '连续存放的字符'], ['地址加法', '首地址 + index'], ['ALU', 'index 加 1']],
      practice: null,
    },
    {
      id: 'strfor',
      chapter: '第 6 章 字符串',
      section: '原书 6.3 节 for loop traversal',
      page: 'p.71',
      tag: 'for 版遍历',
      title: '同一件事，更短的写法',
      code: `fruit = 'banana'
for char in fruit:
    print(char)`,
      output: 'b\na\nn\na\nn\na',
      plain: `同样的遍历，书里给了更短的写法：<code>for char in fruit</code>。<br>
        不用自己管 index，Python 每次自动把下一个字母放进 <code>char</code>，直到没有字母为止。<br><br>
        <b>两种写法结果完全一样</b>——while 版让你看清每一步，for 版让你少写容易错的下标。`,
      hw: `硬件上并没有「for」这种电路。for 会被翻译成和 while 版几乎一样的动作：取下一个字符、判断有没有结束、跳回循环。<br>
        区别只在<b>谁来管下标</b>：while 版由你的代码显式维护 index（占一个寄存器）；for 版由运行时隐式维护（同样占寄存器，只是你不用写）。`,
      chips: [['循环变量', 'char 占寄存器'], ['访存', '逐个取字符'], ['条件跳转', '判断是否结束']],
      practice: null,
    },
    {
      id: 'slice',
      chapter: '第 6 章 字符串',
      section: '原书 6.4–6.5 节 Slices / immutable',
      page: 'p.71–72',
      tag: '切片与不可变',
      title: '切蛋糕一样的 [n:m]，以及改不动的字符串',
      code: `s = 'Monty Python'
print(s[0:5])
print(s[6:12])
greeting = 'Hello, world!'
new_greeting = 'J' + greeting[1:]
print(new_greeting)`,
      output: 'Monty\nPython\nJello, world!',
      plain: `<code>[n:m]</code> 像切蛋糕：从 n 切到 m（<b>不含 m</b>）。<code>s[0:5]</code> 拿到 "Monty"，<code>s[6:12]</code> 拿到 "Python"。<br><br>
        书里还强调：字符串<b>不可变</b>。写 <code>greeting[0] = 'J'</code> 会报错；想改只能像最后两行那样，<b>拼一个新字符串</b>——原来的没动。`,
      hw: `切片是「读一段连续内存」：算出起始地址和长度，一次批量拷贝。<br>
        字符串不可变，意味着这段内存可以放心共享，不用担心被谁偷偷改掉。<br>
        <code>'J' + greeting[1:]</code> 会向内存申请一块新空间，把新首字符和剩下的部分拼进去——<b>老字符串还在原处</b>。这就是「不可变」在硬件上的代价：改一个字要复制一整串。`,
      chips: [['内存拷贝', '切片读一段'], ['新分配', '拼接产生新串'], ['不可变', '原串保持不变']],
      practice: null,
    },
    {
      id: 'listmut',
      chapter: '第 8 章 列表',
      section: '原书 8.1–8.2 节 Lists are mutable',
      page: 'p.93–94',
      tag: '列表可变',
      title: '同样是 [1]，列表能改，字符串不能',
      code: `cheeses = ['Cheddar', 'Edam', 'Gouda']
numbers = [17, 123]
numbers[1] = 5
print(numbers)`,
      output: '[17, 5]',
      plain: `书里对比字符串和列表：字符串改一个字母会报错，列表却可以直接改。<br>
        <code>numbers[1] = 5</code> 就把原来的 123 换成了 5。<br><br>
        为什么？因为列表是<b>一排独立的格子</b>，每格能单独重写；字符串更像一整块刻好的牌子。`,
      hw: `列表在内存里是一排连续的格子，<code>numbers[1]</code> 的地址 = 首地址 + 1 × 格子大小。<br>
        写入就是一次普通的存指令（store），把 5 放到那个地址。<br>
        和字符串对比：列表允许原地改写，只需改一格；字符串不可变，改一个字得整串复制——这是「可变 vs 不可变」在内存上的真实差别。`,
      chips: [['内存格子', '列表连续存放'], ['store 指令', '原地改写一格'], ['地址计算', '首地址 + 下标']],
      practice: null,
    },
    {
      id: 'listupd',
      chapter: '第 8 章 列表',
      section: '原书 8.3 节 Traversing and updating a list',
      page: 'p.95',
      tag: '遍历更新',
      title: '想改列表里的值，就得抓住下标',
      code: `numbers = [17, 123]
for i in range(len(numbers)):
    numbers[i] = numbers[i] * 2
print(numbers)`,
      output: '[34, 246]',
      plain: `如果想把列表里每个数都翻倍，光写 <code>for x in numbers</code> 不够——<code>x</code> 只是副本，改它不影响原列表。<br>
        书里教的正解是 <code>for i in range(len(numbers))</code>：让 <code>i</code> 当<b>下标</b>，用 <code>numbers[i]</code> 去读、改真正的格子。<br><br>
        17→34，123→246。`,
      hw: `<code>range(len(...))</code> 生成 0 到 n−1 的下标序列。每轮：算地址（首地址 + i × 格子大小）、从内存读原值（load）、ALU 乘 2、再写回同一地址（store）。<br>
        这四步是经典的「读—改—写」。编译器会把热点变量放寄存器，但列表元素必须老老实实进出内存——这就是数组比普通变量慢的原因。`,
      chips: [['load / store', '读写内存格子'], ['ALU', '乘 2'], ['地址计算', '首地址 + i×4']],
      practice: null,
    },
    {
      id: 'hist',
      chapter: '第 9 章 字典',
      section: '原书 9.1 节 Dictionary as a set of counters',
      page: 'p.113–114',
      tag: '字典直方图',
      title: '四行代码统计每个字母出现几次',
      code: `word = 'brontosaurus'
d = dict()
for c in word:
    d[c] = d.get(c, 0) + 1
print(d)`,
      output: "{'b': 1, 'r': 2, 'o': 2, 'n': 1, 't': 1, 's': 2, 'a': 1, 'u': 2}",
      plain: `书里说这是 Python 里最常用的「套路」之一：统计每个字母出现几次。<br>
        <code>d.get(c, 0)</code> 的意思是「如果 c 还没记过，就当它出现过 0 次」。于是原本要写好几行的判断，压成了一行。<br><br>
        结果里 r、o、s、u 各出现 2 次——一眼就能看出来。`,
      hw: `字典不是按位置存，而是按「键」存：先对键做哈希（一串位运算），算出该去哪个内存桶找。<br>
        所以字典查找平均一步到位，不像列表要挨个比对。<code>d.get(c, 0) + 1</code> 每轮做一次哈希、一次读、一次加、一次写。<br>
        代价是：哈希函数和桶表要占额外内存，还要处理「两个键撞进同一个桶」的冲突。`,
      chips: [['哈希', '键 → 内存地址'], ['内存桶', '额外空间'], ['ALU', '计数加 1']],
      practice: null,
    },
  ];

  const ATTRIBUTION = '例题改编自 Charles R. Severance《Python for Everybody》（py4e.com）· 授权 CC BY-NC-SA 3.0 · 保留署名、非商业、相同方式共享';

  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  /* 轻量 Python 语法染色：先识别字符串和注释，再处理关键字与数字 */
  const KW = /^(?:def|for|in|if|elif|else|while|return|None|True|False|and|or|not|is|print|range|len|dict|str|int|float)$/;
  function highlightPy(code) {
    return String(code).split('\n').map(line => {
      let out = '', i = 0;
      while (i < line.length) {
        const ch = line[i];
        if (ch === '#') { out += '<span class="bk-cm">' + esc(line.slice(i)) + '</span>'; break; }
        if (ch === "'" || ch === '"') {
          let j = i + 1;
          while (j < line.length && line[j] !== ch) { if (line[j] === '\\') j++; j++; }
          out += '<span class="bk-str">' + esc(line.slice(i, j + 1)) + '</span>';
          i = j + 1; continue;
        }
        if (/\d/.test(ch)) {
          let j = i; while (j < line.length && /[\d.]/.test(line[j])) j++;
          out += '<span class="bk-num">' + esc(line.slice(i, j)) + '</span>';
          i = j; continue;
        }
        if (/[A-Za-z_]/.test(ch)) {
          let j = i; while (j < line.length && /\w/.test(line[j])) j++;
          const word = line.slice(i, j);
          out += KW.test(word) ? '<span class="bk-kw">' + esc(word) + '</span>' : esc(word);
          i = j; continue;
        }
        out += esc(ch); i++;
      }
      return out;
    }).join('\n');
  }

  function chapters() {
    return [...new Set(EXAMPLES.map(e => e.chapter))];
  }

  function byIndex(i) { return EXAMPLES[Math.max(0, Math.min(EXAMPLES.length - 1, i))]; }

  function render(state) {
    const bk = state.book;
    const ex = byIndex(bk.step);
    const code = bk.code !== null ? bk.code : ex.code;
    const shown = bk.chapter === 'all' ? EXAMPLES : EXAMPLES.filter(e => e.chapter === bk.chapter);

    const chapterChips = ['all'].concat(chapters()).map(c =>
      `<button data-bkchapter="${esc(c)}" class="${c === bk.chapter ? 'on' : ''}">${c === 'all' ? '全部章节' : esc(c)}</button>`).join('');

    const nav = shown.map(e => {
      const idx = EXAMPLES.indexOf(e);
      return `<button data-bkstep="${idx}" class="bk-dot ${idx === bk.step ? 'on' : ''}" title="${esc(e.title)}">${esc(e.tag)}</button>`;
    }).join('');

    let resultHtml = `<div class="bk-empty">改一改左边的代码，点「运行这段代码」,<br>这里会显示真实输出，并和原书结果对照。</div>`;
    if (bk.result) {
      if (!bk.result.ok) {
        resultHtml = `<div class="bk-out err"><b>✕ 运行出错</b><div>${esc(bk.result.err)}</div></div>`;
      } else {
        const actual = bk.result.printed;
        const ok = bk.result.passed;
        resultHtml = `<div class="bk-out ${ok ? 'ok' : 'no'}">
          <div class="bk-out-head"><b>${ok ? '✓ 与原书结果一致' : '✗ 和原书结果不一样'}</b></div>
          <div class="bk-io"><span>你的输出</span><pre>${esc(actual || '（无输出）')}</pre></div>
          <div class="bk-io"><span>原书输出</span><pre>${esc(ex.output)}</pre></div>
        </div>`;
      }
    }

    const chips = ex.chips.map(c => `<span class="bk-chip"><b>${esc(c[0])}</b><i>${esc(c[1])}</i></span>`).join('');

    return `<div class="book">
      <div class="bk-top">
        <div>
          <span class="guide-kicker">📚 教材例题精讲 · Python for Everybody</span>
          <div class="bk-attr">${ATTRIBUTION}</div>
        </div>
        <span class="bk-count">${bk.step + 1} / ${EXAMPLES.length}</span>
      </div>

      <div class="bk-filters">
        <span class="bkf-label">按章节</span><div class="bkf-chips">${chapterChips}</div>
      </div>
      <div class="bkf-chips bk-nav">
        <button class="btn" id="bkPrev" ${bk.step === 0 ? 'disabled' : ''}>← 上一例</button>
        ${nav}
        <button class="btn" id="bkNext" ${bk.step === EXAMPLES.length - 1 ? 'disabled' : ''}>下一例 →</button>
      </div>

      <div class="bk-main">
        <div class="bk-left">
          <div class="bk-card">
            <div class="bk-meta"><span>${esc(ex.chapter)}</span><span>${esc(ex.page)}</span><span>${esc(ex.section)}</span></div>
            <h1>${esc(ex.title)}</h1>
            <div class="bk-tag">${esc(ex.tag)}</div>
          </div>
          <div class="bk-card">
            <div class="bk-h">📘 原书代码 <span>${esc(ex.page)}</span></div>
            <pre class="bk-code">${highlightPy(ex.code)}</pre>
            <div class="bk-h">🖨️ 原书输出</div>
            <pre class="bk-code out">${esc(ex.output)}</pre>
          </div>
          <div class="bk-card">
            <div class="bk-h">💬 先讲人话</div>
            <div class="bk-text">${ex.plain}</div>
          </div>
          <div class="bk-card">
            <div class="bk-h">⚙️ 这题在硬件里发生了什么</div>
            <div class="bk-text">${ex.hw}</div>
            <div class="bk-chips">${chips}</div>
          </div>
        </div>

        <div class="bk-right">
          <div class="bk-card sticky">
            <div class="bk-h">✏️ 动手改一改 <span>Python · 可直接编辑</span></div>
            <textarea class="bk-editor" id="bkEditor" spellcheck="false">${esc(code)}</textarea>
            <div class="bk-actions">
              <button class="btn p" id="bkRun">▶ 运行这段代码</button>
              <button class="btn" id="bkReset">恢复原书代码</button>
            </div>
            <div class="bk-result">${resultHtml}</div>
            ${ex.practice ? `<button class="bk-practice" data-bkpractice="${ex.practice}">💻 去编程题库练同类题 →</button>` : ''}
            <div class="bk-note">这里用的是浏览器内的 Python 轻量执行器（不是完整 CPython），支持本页例题用到的语法：变量、循环、if、切片、字符串、列表、字典、print。</div>
          </div>
        </div>
      </div>
    </div>`;
  }

  const API = {
    EXAMPLES, ATTRIBUTION, chapters, byIndex, render, highlightPy,
    byId: id => EXAMPLES.find(e => e.id === id),
  };
  root.BOOK_EXAMPLES = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
