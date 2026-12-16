/* =========================================================================
 * lang.js —— Python / C / C++ / Java 格式对照 + 单独学习
 * 两种模式：
 *   ① 四语对照：同一件事，四种写法并排看，格式差异一眼可见
 *   ② 单独学习：选一门语言，按零基础引导逐页讲它的格式规矩
 * 原则：先讲人话，再给专业名字；一次只讲一件事。
 * ========================================================================= */
(function (root) {
  'use strict';

  /* ---------- 四门语言的元信息 ---------- */
  const LANGS = {
    python: { key: 'python', name: 'Python', emoji: '🐍', color: '#3776ab', tag: '写得最少' },
    c:      { key: 'c',      name: 'C',      emoji: '🔧', color: '#5b7fa6', tag: '规矩最原始' },
    cpp:    { key: 'cpp',    name: 'C++',    emoji: '⚙️', color: '#c05a86', tag: 'C 的升级版' },
    java:   { key: 'java',   name: 'Java',   emoji: '☕', color: '#d97706', tag: '全都装在类里' },
  };
  const ORDER = ['python', 'c', 'cpp', 'java'];

  /* ---------- 对照任务：同一件事，四种写法 ---------- */
  const TASKS = [
    {
      id: 'hello', name: '打个招呼', emoji: '👋',
      life: '让电脑在屏幕上说一句话',
      focus: '同样一句“你好”，四门语言各要写多少东西？',
      code: {
        python: ['print("你好，世界")'],
        c: ['#include <stdio.h>', '', 'int main() {', '    printf("你好，世界\\n");', '    return 0;', '}'],
        cpp: ['#include <iostream>', 'using namespace std;', '', 'int main() {', '    cout << "你好，世界" << endl;', '    return 0;', '}'],
        java: ['public class Hello {', '    public static void main(String[] args) {', '        System.out.println("你好，世界");', '    }', '}'],
      },
      note: {
        python: '一行搞定，没有入口、没有分号。',
        c: '要有 main 当入口，每句话结尾打分号。',
        cpp: '骨架跟 C 一样，只是打印换成 cout。',
        java: '代码必须装进“类”里，入口最长。',
      },
      rows: [
        ['开头要写什么', '什么都不用', '#include + main()', '#include + main()', 'class + main()'],
        ['一句话结尾', '换行就行', '分号 ;', '分号 ;', '分号 ;'],
        ['一组代码怎么框', '冒号 + 缩进', '{ }', '{ }', '{ }'],
        ['怎么打印', 'print(...)', 'printf(...)', 'cout << ...', 'System.out.println(...)'],
      ],
    },
    {
      id: 'var', name: '放个数字', emoji: '🔢',
      life: '记下 age = 18，再把它打印出来',
      focus: '变量要不要提前说“它是什么类型”？',
      code: {
        python: ['age = 18', 'print(age)'],
        c: ['#include <stdio.h>', 'int main() {', '    int age = 18;', '    printf("%d\\n", age);', '    return 0;', '}'],
        cpp: ['#include <iostream>', 'using namespace std;', 'int main() {', '    int age = 18;', '    cout << age << endl;', '    return 0;', '}'],
        java: ['public class Var {', '    public static void main(String[] args) {', '        int age = 18;', '        System.out.println(age);', '    }', '}'],
      },
      note: {
        python: '直接 age = 18，电脑自己记住类型。',
        c: '先写 int 报类型，再给值，末尾分号。',
        cpp: '和 C 一模一样的写法。',
        java: '和 C 一样，但整段还得包在类里。',
      },
      rows: [
        ['定义变量', 'age = 18', 'int age = 18;', 'int age = 18;', 'int age = 18;'],
        ['要不要写类型', '不用', '要写 int', '要写 int', '要写 int'],
        ['一句话结尾', '换行', '分号 ;', '分号 ;', '分号 ;'],
      ],
    },
    {
      id: 'if', name: '判断成绩', emoji: '🧭',
      life: '分数 ≥ 60 就打印“及格”，否则“不及格”',
      focus: '“如果…否则…”这组代码，用什么框起来？',
      code: {
        python: ['score = 85', 'if score >= 60:', '    print("及格")', 'else:', '    print("不及格")'],
        c: ['int score = 85;', 'if (score >= 60) {', '    printf("及格\\n");', '} else {', '    printf("不及格\\n");', '}'],
        cpp: ['int score = 85;', 'if (score >= 60) {', '    cout << "及格" << endl;', '} else {', '    cout << "不及格" << endl;', '}'],
        java: ['int score = 85;', 'if (score >= 60) {', '    System.out.println("及格");', '} else {', '    System.out.println("不及格");', '}'],
      },
      note: {
        python: 'if 后面加冒号，下面缩进就是“归它管”。',
        c: '条件用小括号，一组话用大括号。',
        cpp: '和 C 完全一样的括号规矩。',
        java: '括号规矩同 C，打印句更长。',
      },
      rows: [
        ['条件怎么写', 'if score >= 60:', 'if (score >= 60)', 'if (score >= 60)', 'if (score >= 60)'],
        ['一组代码怎么框', '冒号 + 缩进', '{ }', '{ }', '{ }'],
        ['否则', 'else:', 'else { }', 'else { }', 'else { }'],
      ],
    },
    {
      id: 'loop', name: '循环求和', emoji: '🔁',
      life: '把 1+2+3+4 加起来',
      focus: '同样是循环，为什么 C 系三个分号，Python 只有一个冒号？',
      code: {
        python: ['total = 0', 'for i in range(1, 5):', '    total += i', 'print(total)'],
        c: ['int total = 0;', 'for (int i = 1; i < 5; i++) {', '    total += i;', '}', 'printf("%d\\n", total);'],
        cpp: ['int total = 0;', 'for (int i = 1; i < 5; i++) {', '    total += i;', '}', 'cout << total << endl;'],
        java: ['int total = 0;', 'for (int i = 1; i < 5; i++) {', '    total += i;', '}', 'System.out.println(total);'],
      },
      note: {
        python: 'for i in range(1,5) 念出来就是“i 从 1 数到 4”。',
        c: '三个分号：起点、终点、怎么走。',
        cpp: '和 C 的 for 一模一样。',
        java: 'for 写法同 C，打印句更长。',
      },
      rows: [
        ['循环一行', 'for i in range(1, 5):', 'for (int i=1; i<5; i++)', 'for (int i=1; i<5; i++)', 'for (int i=1; i<5; i++)'],
        ['里面几个分号', '0 个', '2 个', '2 个', '2 个'],
        ['循环体怎么框', '缩进', '{ }', '{ }', '{ }'],
      ],
    },
    {
      id: 'func', name: '写个函数', emoji: '🧩',
      life: '写个 add(a,b)，传 3 和 5 进去得到 8',
      focus: '函数要不要说“返回什么类型”？Java 为什么多一层？',
      code: {
        python: ['def add(a, b):', '    return a + b', '', 'print(add(3, 5))'],
        c: ['#include <stdio.h>', 'int add(int a, int b) {', '    return a + b;', '}', 'int main() {', '    printf("%d\\n", add(3, 5));', '    return 0;', '}'],
        cpp: ['#include <iostream>', 'using namespace std;', 'int add(int a, int b) {', '    return a + b;', '}', 'int main() {', '    cout << add(3, 5) << endl;', '}'],
        java: ['public class Calc {', '    public static int add(int a, int b) {', '        return a + b;', '    }', '    public static void main(String[] args) {', '        System.out.println(add(3, 5));', '    }', '}'],
      },
      note: {
        python: 'def 开头，不用写返回类型。',
        c: '函数名前写 int，说明返回整数。',
        cpp: '和 C 一样，还要写参数类型。',
        java: '函数必须待在类里，前面一串修饰词。',
      },
      rows: [
        ['定义函数', 'def add(a, b):', 'int add(int a, int b)', 'int add(int a, int b)', 'public static int add(...)'],
        ['要不要写返回类型', '不用', '要写 int', '要写 int', '要写 int'],
        ['放在哪里', '随便写', '随便写', '随便写', '必须放在 class 里'],
      ],
    },
    {
      id: 'comment', name: '加个注释', emoji: '📝',
      life: '给代码写点“给人看的话”，电脑会跳过它',
      focus: '四种语言各用什么符号表示“这是给人看的字”？',
      code: {
        python: ['# 这是一行注释', 'print("你好")  # 行尾也能加'],
        c: ['// 这是一行注释', '/* 这是多行注释 */', 'printf("你好");'],
        cpp: ['// 这是一行注释', '/* 这是多行注释 */', 'cout << "你好";'],
        java: ['// 这是一行注释', '/* 这是多行注释 */', 'System.out.println("你好");'],
      },
      note: {
        python: '一个 # 就够，从 # 到行尾都不执行。',
        c: '单行用 //，多行用 /* ... */。',
        cpp: '跟 C 完全一样。',
        java: '跟 C 一样，也支持 /** 文档注释 */。',
      },
      rows: [
        ['单行注释', '# ...', '// ...', '// ...', '// ...'],
        ['多行注释', '三引号或每行 #', '/* ... */', '/* ... */', '/* ... */'],
      ],
    },
  ];

  /* ---------- 单独学习：每门语言 5 页零基础引导 ---------- */
  const SOLO = {
    python: [
      {
        kicker: 'Python · 第 1 页', title: '它最像在跟电脑说话', sub: '四门语言里，它写得最少',
        visual: cv('python', ['age = 18', 'print(age)', 'if age >= 18:', '    print("成年")']),
        body: '你只要把想做的事写下来，<b>换行</b>就算一句话说完。<br><br>没有分号、没有大括号、也不用提前说变量是什么类型。<code>age = 18</code> 这一行，电脑自己就记住 18 是个整数。<br><br>专业说法：Python 是<b>动态类型</b>语言，类型在运行时自动确定。',
        cta: '看看“缩进”是怎么回事 →',
      },
      {
        kicker: 'Python · 第 2 页', title: '缩进，就是“这一组话归我管”', sub: '冒号 + 缩进，代替大括号',
        visual: `<div class="lc-vis"><div class="lc-vis-top">同一件事：两种语言怎么框住"一组话"</div>
          <pre class="lc-vis-code">Python          C / Java
<b style="color:#3776ab">if</b> score &gt;= 60:      <span class="lp colon">:</span>       <span class="lp brace">{</span>
<span class="lind">    </span>print("及格")     <span class="lind">    </span><span class="lp brace">{</span> ... <span class="lp brace">}</span></pre>
          <div class="lc-vis-foot">红框只是示意：Python 靠对齐，C 系靠大括号</div></div>`,
        body: '写 <code>if score &gt;= 60:</code> 时，结尾那个<b>冒号</b>意思是：“接下来的一组话，只有条件成立才做”。<br><br>怎么表示“一组”？<b>往里缩进一格</b>就行。C 和 Java 用 <code>{ }</code> 框住，Python 用整齐的空格排列框住。<br><br>专业说法：这叫<b>用缩进表示代码块</b>，缩进乱了程序就跑不起来。',
        cta: '看变量为什么不用写类型 →',
      },
      {
        kicker: 'Python · 第 3 页', title: '变量不用先报类型', sub: '直接给名字赋值就行',
        visual: cv('python', ['# Python', 'age = 18', '', '// C 要写成：', '# int age = 18;']),
        body: 'C 里要写 <code>int age = 18;</code>，Python 只要 <code>age = 18</code>。<br><br>少写了 <code>int</code>，也少了分号。代价是：同一个名字一会儿装数字、一会儿装文字，Python 都允许——但你自己最好别这么干。<br><br>专业说法：变量<b>不需要显式声明类型</b>，类型跟着值走。',
        cta: '看它为什么没有分号 →',
      },
      {
        kicker: 'Python · 第 4 页', title: '一句话写完，换行就行', sub: '没有分号这件事',
        visual: cv('python', ['print("第一行")   <span class="lc-ok">← 不用分号</span>', 'print("第二行")   <span class="lc-ok">← 换行就是结束</span>']),
        body: 'Python 里每句话末尾<b>不加分号</b>，一行就是一句。<br><br>非要在同一行写两句，才用分号隔开——但初学者基本用不到。<br><br>这也是为什么 Python 代码看起来最“干净”：它把分号、大括号这些“标点符号”能省的全省了。',
        cta: '把前面几条串起来 →',
      },
      {
        kicker: 'Python · 第 5 页', title: '完整读一遍', sub: '四条规定，一个小小程序',
        visual: cv('python', ['def add(a, b):', '    return a + b', '', 'score = add(30, 28)', 'if score >= 60:', '    print("及格", score)', 'else:', '    print("不及格", score)']),
        body: '把前面的规矩合起来读：<br>① <code>def</code> 定义函数，不用写返回类型；<br>② 变量 <code>score = ...</code> 直接赋值；<br>③ <code>if</code> 后加冒号，下面缩进；<br>④ 每句话结尾没有分号。<br><br>能读懂这 8 行，Python 的“格式”你就过关了。',
        cta: '回到四语对照 →',
      },
    ],
    c: [
      {
        kicker: 'C · 第 1 页', title: '最老牌，规矩也最原始', sub: '后面三门语言都跟它有关系',
        visual: cv('c', ['#include <stdio.h>', '', 'int main() {', '    printf("你好\\n");', '    return 0;', '}']),
        body: 'C 语言 1970 年代就诞生了。今天的 C++、Java，连 Python 的很多概念，都是从它这里长出来的。<br><br>它的格式规矩最“原始”：<b>分号</b>、<b>大括号</b>、<b>先写类型</b>。学会了 C 的格式，看另外两门会特别快。<br><br>专业说法：C 是<b>过程式</b>语言，代码按步骤一步步写。',
        cta: '看最显眼的规矩：分号 →',
      },
      {
        kicker: 'C · 第 2 页', title: '每句话末尾要打分号', sub: '; 就是话的句号',
        visual: cv('c', ['int age = 18<span class="lp semi">;</span>', 'printf("年龄 %d\\n", age)<span class="lp semi">;</span>', 'return 0<span class="lp semi">;</span>']),
        body: '在 C 里，一句话说完必须加<b>分号</b> <code>;</code>，就像写完一句要打个句号。<br><br>忘了写，电脑立刻报错——这是新手最常踩的坑。<br><br>专业说法：分号是<b>语句结束符</b>，编译器靠它判断一句话到哪儿为止。',
        cta: '看一组代码怎么框 →',
      },
      {
        kicker: 'C · 第 3 页', title: '一组话用大括号包起来', sub: '{ } 像一个透明盒子',
        visual: cv('c', ['if (score >= 60) <span class="lp brace">{</span>', '    <span class="lind">    </span>printf("及格\\n");', '<span class="lp brace">}</span> else <span class="lp brace">{</span>', '    <span class="lind">    </span>printf("不及格\\n");', '<span class="lp brace">}</span>']),
        body: '函数体、if、for 里面的“一组话”，都要用<b>大括号</b> <code>{ }</code> 框住。<br><br>可以想象成一个透明盒子：盒子里的话要么全做，要么全不做。缩进只是让人看着舒服，电脑其实只看大括号。<br><br>专业说法：这叫<b>复合语句（代码块）</b>。',
        cta: '看变量为什么先写 int →',
      },
      {
        kicker: 'C · 第 4 页', title: '变量要先说是什么类型', sub: '先报类型，再给值',
        visual: cv('c', ['<span class="lk">int</span> age = 18;      <span class="lc-ok">← 整数</span>', '<span class="lk">float</span> price = 9.9; <span class="lc-ok">← 小数</span>', '<span class="lk">char</span> ch = \'A\';    <span class="lc-ok">← 字符</span>']),
        body: 'C 里用变量前，必须先说它是什么：<code>int</code>（整数）、<code>float</code>（小数）、<code>char</code>（字符）。<br><br>好处是电脑能提前帮你检查：把文字塞进整数变量，它马上提醒你。<br><br>专业说法：这叫<b>静态类型</b>——类型在写代码时就定死，不能随便改。',
        cta: '看程序从哪里开始跑 →',
      },
      {
        kicker: 'C · 第 5 页', title: '程序从 main 开始跑', sub: '不管写多少代码，入口只有一个',
        visual: cv('c', ['int main() {', '    // 电脑从这里开始', '    int age = 18;', '    printf("%d\\n", age);', '    return 0;   // 结束，返回 0', '}']),
        body: 'C 程序不管写了多少函数，<b>一定从 <code>main()</code> 的第一行开始执行</b>。<br><br>末尾的 <code>return 0;</code> 意思是“正常结束”，像交作业时报“我做完了”。<br><br>把这四条合起来——分号、大括号、先写类型、main 入口——C 的格式就齐了。',
        cta: '回到四语对照 →',
      },
    ],
    cpp: [
      {
        kicker: 'C++ · 第 1 页', title: '它是 C 的升级版', sub: '名字里的 ++，就是“加一点”',
        visual: `<div class="lc-vis"><div class="lc-vis-top">C → C++ 加了什么</div>
          <div class="lc-evo"><span class="lc-evo-n">C</span><span class="lc-evo-a">＋ 类 ＋ cout ＋ 命名空间</span><span class="lc-evo-n hot">C++</span></div>
          <div class="lc-vis-foot">格式骨架照搬 C，只是多了几样新工具</div></div>`,
        body: 'C++ 是在 C 的基础上“加了一点点”东西，所以名字叫 C++。<br><br>它把 C 的格式规矩几乎原封不动继承下来：<b>分号</b>、<b>大括号</b>、<b>先写类型</b>、<b>main 入口</b>，一个都不少。<br><br>专业说法：C++ 是<b>兼容 C 的多范式语言</b>，既能像 C 那样按步骤写，也能用“类”组织代码。',
        cta: '看骨架哪里一样 →',
      },
      {
        kicker: 'C++ · 第 2 页', title: '骨架跟 C 几乎一模一样', sub: '分号、大括号、类型，全都要',
        visual: cv('cpp', ['int add(int a, int b) <span class="lp brace">{</span>', '    return a + b<span class="lp semi">;</span>', '<span class="lp brace">}</span>', '', '// 和 C 的区别只有打印那一行']),
        body: '写函数、定义变量、if、for——C++ 的写法跟 C <b>几乎逐字一样</b>。<br><br>所以学了 C 再学 C++，格式这块基本不用重学，只要记住下面几样新东西就行。<br><br>这也是为什么本模块把 C 和 C++ 放在一起看：它们的“骨架”是同一副。',
        cta: '看新工具：cout →',
      },
      {
        kicker: 'C++ · 第 3 页', title: '打印换成 cout <<', sub: '像把东西放上传送带',
        visual: cv('cpp', ['<span class="lk">cout</span> &lt;&lt; "你好" &lt;&lt; endl;', '<span class="lk">cout</span> &lt;&lt; age &lt;&lt; endl;']),
        body: 'C 用 <code>printf("%d", age)</code>，C++ 更常用 <code>cout &lt;&lt; age</code>。<br><br>把 <code>&lt;&lt;</code> 想成一条传送带：右边的东西一个接一个被送到屏幕上，<code>endl</code> 表示“换行”。<br><br>专业说法：<code>cout</code> 是<b>标准输出流</b>对象，<code>&lt;&lt;</code> 是流插入运算符。',
        cta: '看 using namespace 是啥 →',
      },
      {
        kicker: 'C++ · 第 4 页', title: 'using namespace std 是啥', sub: '打开一个叫 std 的大抽屉',
        visual: cv('cpp', ['<span class="lk">#include</span> &lt;iostream&gt;', '<span class="lk">using namespace</span> std;   <span class="lc-ok">← 打开抽屉</span>', '', 'cout &lt;&lt; "你好";   <span class="lc-ok">← 直接拿</span>', '// 不打开就要写 std::cout']),
        body: 'C++ 把很多常用东西放在一个叫 <code>std</code> 的“抽屉”里。<br><br><code>using namespace std;</code> 的意思就是“把抽屉打开”，之后写 <code>cout</code> 就行，不用每次都写全名 <code>std::cout</code>。<br><br>专业说法：<code>std</code> 是<b>标准命名空间</b>，<code>using namespace</code> 让里面的名字可以直接使用。',
        cta: '看它多出来的“类” →',
      },
      {
        kicker: 'C++ · 第 5 页', title: '它还能用 class 装东西', sub: '这一步，为 Java 铺了路',
        visual: cv('cpp', ['<span class="lk">class</span> Student {', 'public:', '    <span class="lk">int</span> age;', '    <span class="lk">void</span> hello() {', '        cout &lt;&lt; "你好";', '    }', '};']),
        body: 'C++ 比 C 多了一个大工具：<b>类（class）</b>。可以把“数据”和“操作数据的函数”装进同一个盒子里。<br><br>Java 后来把这个思路用得更彻底——在 Java 里，<b>所有代码都必须待在类中</b>。<br><br>格式上多记一条：类里的成员要标 <code>public</code> 或 <code>private</code>，类结尾的大括号后面有个分号。',
        cta: '回到四语对照 →',
      },
    ],
    java: [
      {
        kicker: 'Java · 第 1 页', title: '一切都要装在“类”里', sub: '没有“散着写”的全局变量和函数',
        visual: cv('java', ['<span class="lk">public class</span> Hello {', '    <span class="lk">public static void</span> main(String[] args) {', '        System.out.println("你好");', '    }', '}']),
        body: 'Java 最显眼的不同：<b>代码不能散着写</b>，必须放进一个“类”里。<br><br>哪怕只是打印一句话，也要套上 <code>class Hello { ... }</code> 这层壳。<br><br>专业说法：Java 是<b>纯面向对象</b>语言，类是组织代码的基本单位。',
        cta: '看文件名为什么要一样 →',
      },
      {
        kicker: 'Java · 第 2 页', title: '类名要和文件名一样', sub: 'Hello.java 里就得写 class Hello',
        visual: `<div class="lc-vis"><div class="lc-vis-top">文件与类，一一对应</div>
          <div class="lc-file"><span class="lc-file-n">📄 Hello.java</span><span class="lc-file-a">→</span><span class="lc-file-c">public class Hello { ... }</span></div>
          <div class="lc-file bad"><span class="lc-file-n">📄 Hello.java</span><span class="lc-file-a">→</span><span class="lc-file-c">public class Test { ... } ❌</span></div>
          <div class="lc-vis-foot">名字对不上，编译器直接报错</div></div>`,
        body: '如果文件叫 <code>Hello.java</code>，里面那个 <code>public class</code> 就必须叫 <code>Hello</code>。<br><br>大小写也要一模一样，写错了编译器会报错。这是 Java 特有的硬性规矩。<br><br>专业说法：<b>公共类名必须与源文件名一致</b>，一个文件只能有一个 public 类。',
        cta: '看为什么 main 特别长 →',
      },
      {
        kicker: 'Java · 第 3 页', title: 'main 写起来最长', sub: '先记住它是“程序入口”就行',
        visual: cv('java', ['<span class="lk">public static void</span> main(String[] args) {', '    <span class="lind">    </span>// 程序从这里开始', '}']),
        body: 'C 的入口是 <code>int main()</code>，Java 的入口是一长串：<code>public static void main(String[] args)</code>。<br><br>初学时不用深究每个词，只要认出它是“<b>程序入口</b>”——开头那行固定的写法就行。<br><br>专业说法：<code>public</code> 表示外部可调用，<code>static</code> 表示属于类而非对象，<code>void</code> 表示不返回值，<code>String[] args</code> 是命令行参数。',
        cta: '看分号和大括号 →',
      },
      {
        kicker: 'Java · 第 4 页', title: '分号和大括号一个都不少', sub: '比 C 还严格一点',
        visual: cv('java', ['if (score &gt;= 60) <span class="lp brace">{</span>', '    <span class="lind">    </span>System.out.println("及格")<span class="lp semi">;</span>', '<span class="lp brace">}</span> else <span class="lp brace">{</span>', '    <span class="lind">    </span>System.out.println("不及格")<span class="lp semi">;</span>', '<span class="lp brace">}</span>']),
        body: 'Java 完全继承了 C 的格式：一句话结尾打<b>分号</b>，一组话用<b>大括号</b>框住。<br><br>而且 Java 更严格——比如变量必须先赋值才能用，不写类型直接报错。<br><br>专业说法：Java 是<b>强类型</b>语言，类型检查在编译期完成，规则比 C 更严。',
        cta: '看最长的那句打印 →',
      },
      {
        kicker: 'Java · 第 5 页', title: '打印用 System.out.println', sub: '很长，但念出来很好懂',
        visual: cv('java', ['System.out.println("你好");', '// 把它们连起来念：', '// 系统 . 输出 . 打印一行']),
        body: '<code>System.out.println(...)</code> 看着长，拆开念就是“<b>系统 . 输出 . 打印一行</b>”：<code>System</code> 是系统，<code>out</code> 是输出，<code>println</code> 是打印并换行。<br><br>把前面几条合起来——类、类名=文件名、长 main、分号大括号、这句打印——Java 的格式你就认全了。',
        cta: '回到四语对照 →',
      },
    ],
  };

  /* ---------- 小工具 ---------- */
  function cv(langKey, lines) {
    const L = LANGS[langKey];
    return `<div class="lc-vis"><div class="lc-vis-top"><span class="lc-vis-dot" style="background:${L.color}"></span>${L.name} · 看格式</div>
      <pre class="lc-vis-code">${highlight(lines.join('\n'), langKey)}</pre></div>`;
  }

  function modeBar(mode) {
    return `<div class="lang-modebar">
      <button data-langmode="compare" class="${mode === 'compare' ? 'on' : ''}">📊 四语对照</button>
      <button data-langmode="solo" class="${mode === 'solo' ? 'on' : ''}">📖 单独学习</button>
    </div>`;
  }

  /* ---------- 代码格式高亮：把“格式符号”染成不同颜色 ---------- */
  /* 用控制字符做占位，避免“先转义再染色”时把 &gt; 里的分号当成语句结束符 */
  function enc(s) { return String(s == null ? '' : s).replace(/&/g, '\u0007').replace(/</g, '\u0008').replace(/>/g, '\u0009'); }
  function dec(s) { return s.replace(/\u0007/g, '&amp;').replace(/\u0008/g, '&lt;').replace(/\u0009/g, '&gt;'); }

  function highlight(code) {
    const KW_RE = /\b(def|return|in|range|if|elif|else|for|while|int|float|double|char|void|include|printf|using|namespace|cout|cin|endl|class|public|private|static|final|String|boolean|import|System|new|main|sizeof|const|auto|bool|std)\b/g;
    let s = code;
    /* 教学图里手工写的 <span> 是可信标记，先保护起来 */
    const trusted = [];
    s = s.replace(/<\/?span\b[^>]*>/g, m => {
      trusted.push(m); return '\u000e' + (trusted.length - 1) + '\u000f';
    });
    /* 字符串字面量整体保护 */
    const strings = [];
    s = s.replace(/"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'/g, m => {
      strings.push(m); return '\u0001' + (strings.length - 1) + '\u0002';
    });
    s = enc(s);
    s = s.replace(KW_RE, m => '\u0003' + m + '\u0004');
    s = s.replace(/([;{}:])/g, m => '\u0005' + m + '\u0006');
    s = s.replace(/\u0001(\d+)\u0002/g, (_, i) => '<span class="ls">' + enc(strings[+i]) + '</span>');
    s = s.replace(/\u0003(.*?)\u0004/g, '<span class="lk">$1</span>');
    s = s.replace(/\u0005(;)\u0006/g, '<span class="lp semi">;</span>')
      .replace(/\u0005([{}])\u0006/g, '<span class="lp brace">$1</span>')
      .replace(/\u0005(:)\u0006/g, '<span class="lp colon">:</span>');
    s = s.replace(/^( +)/gm, '<span class="lind">$1</span>');
    s = dec(s);
    return s.replace(/\u000e(\d+)\u000f/g, (_, i) => trusted[+i]);
  }

  /* ---------- 视图①：四语对照 ---------- */
  function renderCompare(state) {
    const t = TASKS[state.langTask] || TASKS[0];
    const tabs = TASKS.map((x, i) =>
      `<button data-ltask="${i}" class="${i === state.langTask ? 'on' : ''}">${x.emoji} ${x.name}</button>`).join('');
    const cards = ORDER.map(k => {
      const L = LANGS[k];
      return `<div class="lang-card" style="--lc:${L.color}">
        <div class="lang-card-h">
          <span class="lang-emoji">${L.emoji}</span>
          <b>${L.name}</b>
          <i>${L.tag}</i>
        </div>
        <pre class="lang-code">${highlight(t.code[k].join('\n'))}</pre>
        <div class="lang-note">${t.note[k]}</div>
      </div>`;
    }).join('');
    const rows = t.rows.map(r =>
      `<tr><th>${r[0]}</th>${r.slice(1).map((c, i) =>
        `<td class="${i === 0 ? 'py' : ''}">${c}</td>`).join('')}</tr>`).join('');
    return `<div class="lang">
      ${modeBar('compare')}
      <div class="lang-head">
        <span class="guide-kicker">格式对照 · 同一件事，四种写法</span>
        <h1>${t.emoji} ${t.name}</h1>
        <div class="lang-sub">${t.life}</div>
        <div class="lang-task-tabs">${tabs}</div>
      </div>
      <div class="lang-focus"><b>本页看什么：</b>${t.focus}</div>
      <div class="lang-legend">
        <span><i class="lg semi">;</i> 一句话结束</span>
        <span><i class="lg brace">{ }</i> 一组代码</span>
        <span><i class="lg colon">:</i> 接下来的一组（Python）</span>
        <span><i class="lg ind"></i> 靠对齐表示结构</span>
      </div>
      <div class="lang-grid">${cards}</div>
      <div class="lang-table-wrap">
        <div class="lang-table-t">逐条对比 · 一眼看出哪里不一样</div>
        <table class="lang-table">
          <thead><tr><th>看哪里</th>${ORDER.map(k =>
            `<th style="color:${LANGS[k].color}">${LANGS[k].emoji} ${LANGS[k].name}</th>`).join('')}</tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
      <div class="lang-cta"><button class="btn p" data-gosolo="${ORDER[state.langTask % 4]}">想单独学一门？从这里开始 →</button></div>
    </div>`;
  }

  /* ---------- 视图②：单独学习 ---------- */
  function renderSolo(state) {
    const k = state.langKey;
    const L = LANGS[k];
    const pages = SOLO[k];
    const i = Math.min(state.langStep, pages.length - 1);
    const p = pages[i];
    const last = i === pages.length - 1;
    const picker = ORDER.map(key => {
      const x = LANGS[key];
      return `<button data-lkey="${key}" class="${key === k ? 'on' : ''}" style="--lc:${x.color}">
        <span>${x.emoji}</span><b>${x.name}</b><small>${x.tag}</small></button>`;
    }).join('');
    return `<div class="lang">
      ${modeBar('solo')}
      <div class="lang-pick"><span>选一门语言：</span>${picker}</div>
      <div class="guide">
        <div class="guide-head">
          <span class="guide-kicker">${p.kicker}</span>
          <button class="guide-skip" id="langBackCompare">← 返回四语对照</button>
        </div>
        <div class="guide-dots">${pages.map((_, j) => `<i class="${j <= i ? 'on' : ''}"></i>`).join('')}</div>
        <div class="guide-card">
          <div class="visual">${p.visual}</div>
          <div class="text">
            <h1>${p.title}</h1>
            <div class="sub">${p.sub}</div>
            <div class="body">${p.body}</div>
            <div class="guide-actions">
              ${i > 0 ? '<button class="guide-prev" id="langPrev">← 上一页</button>' : ''}
              <button class="guide-next" id="langNext">${p.cta}</button>
              <span class="guide-hint">${i + 1} / ${pages.length}</span>
            </div>
          </div>
        </div>
        <div class="guide-foot">${L.name} 格式入门 · 先讲人话，再给专业名字</div>
      </div>
      <div class="lang-solo-last">${last ? '<span>这一门学完了。也可以切到另一门，或回对照页横向比较。</span>' : ''}</div>
    </div>`;
  }

  root.LANG = {
    LANGS, ORDER, TASKS, SOLO,
    highlight, renderCompare, renderSolo,
  };
})(window);
