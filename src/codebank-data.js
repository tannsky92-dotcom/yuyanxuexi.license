/* =========================================================================
 * codebank-data.js —— 编程题库（写代码 → 编译 → 运行测试用例）
 * 每题提供 Python / C / C++ / Java 四种起始模板与参考答案，
 * 测试用例与语言无关（同样的输入、同样的期望输出）。
 * level: 1 入门 / 2 进阶 / 3 挑战
 * 硬件解释为本平台原创，沿用「便签 / 仓库 / 计算器」比喻体系。
 * ========================================================================= */
(function (root) {
  'use strict';

  /* 生成同构的四语言函数模板：用占位体 body 套不同语言的签名风格 */
  function tmpl(style, body, n) {
    const sig = {
      python: () => `def ${n.fn}(${n.params.join(', ')}):`,
      c: () => `${n.ret} ${n.fn}(${n.params.map(p => (n.dbl ? 'double ' : 'int ') + p).join(', ')}) {`,
      cpp: () => `${n.ret} ${n.fn}(${n.params.map(p => (n.dbl ? 'double ' : 'int ') + p).join(', ')}) {`,
      java: () => `public static ${n.ret} ${n.fn}(${n.params.map(p => (n.dbl ? 'double ' : 'int ') + p).join(', ')}) {`,
    }[style]();
    const close = style === 'python' ? '' : '}';
    return sig + body + (close ? '\n' + close : '');
  }

  const P = [
    /* ---------------- 变量与表达式 ---------------- */
    {
      id: 'add2', topic: '变量与表达式', level: 1,
      title: '两数相加', fn: 'add2', params: ['a', 'b'], ret: 'int',
      desc: '写一个函数，接收两个整数 a、b，返回它们的和。',
      body: {
        python: '\n    # 在这里写你的代码\n    return 0',
        c: '\n    // 在这里写你的代码\n    return 0;',
        cpp: '\n    // 在这里写你的代码\n    return 0;',
        java: '\n    // 在这里写你的代码\n    return 0;',
      },
      solBody: {
        python: '\n    return a + b', c: '\n    return a + b;',
        cpp: '\n    return a + b;', java: '\n    return a + b;',
      },
      cases: [{ in: [3, 5], expect: 8 }, { in: [-2, 2], expect: 0 }, { in: [100, 200], expect: 300 }],
      hint: '直接用加号把两个参数加起来返回。四种语言这一步几乎一模一样。',
      hw: 'a + b 由 CPU 里的 ALU（算数小盒子）完成：两个操作数先被放进寄存器，ALU 算出结果，再由 return 把结果放到约定的位置交回调用者。',
    },
    {
      id: 'circle', topic: '变量与表达式', level: 2,
      title: '圆的面积', fn: 'circleArea', params: ['r'], ret: 'double', dbl: true,
      desc: '给定半径 r，用 3.14 作为 π，返回圆的面积 3.14 × r × r。',
      body: {
        python: '\n    # 提示：3.14 * r * r\n    return 0',
        c: '\n    // 提示：3.14 * r * r\n    return 0;',
        cpp: '\n    // 提示：3.14 * r * r\n    return 0;',
        java: '\n    // 提示：3.14 * r * r\n    return 0;',
      },
      solBody: {
        python: '\n    return 3.14 * r * r', c: '\n    return 3.14 * r * r;',
        cpp: '\n    return 3.14 * r * r;', java: '\n    return 3.14 * r * r;',
      },
      cases: [{ in: [2], expect: 12.56 }, { in: [1], expect: 3.14 }, { in: [5], expect: 78.5 }],
      hint: '3.14 是小数，要用双精度浮点类型；这里参数已经是 double。',
      hw: '带小数的运算走 CPU 的浮点单元 FPU，它用「科学计数法」的二进制格式表示 3.14，和整数加法用的不是同一套电路。double 比 float 精度高，占的内存也翻倍。',
    },
    {
      id: 'celsius', topic: '变量与表达式', level: 3,
      title: '华氏转摄氏', fn: 'toCelsius', params: ['f'], ret: 'double', dbl: true,
      desc: '给定华氏温度 f，返回摄氏温度 (f − 32) × 5 ÷ 9，保留小数。',
      body: {
        python: '\n    return 0', c: '\n    return 0;', cpp: '\n    return 0;', java: '\n    return 0;',
      },
      solBody: {
        python: '\n    return (f - 32) * 5 / 9', c: '\n    return (f - 32) * 5 / 9;',
        cpp: '\n    return (f - 32) * 5 / 9;', java: '\n    return (f - 32) * 5 / 9;',
      },
      cases: [{ in: [32], expect: 0 }, { in: [212], expect: 100 }, { in: [98.6], expect: 37 }],
      hint: '先算括号里的减法；因为参数是 double，除法会自动按浮点算，不会丢小数。',
      hw: '整数除法只取商会丢掉小数（5/2 得 2），所以这里用 double 让浮点除法生效。浮点除法由 FPU 完成，比整数除法慢不少——早期游戏里宁可用近似值避开它。',
    },

    /* ---------------- 条件判断 ---------------- */
    {
      id: 'even', topic: '条件判断', level: 1,
      title: '判断奇偶', fn: 'isEven', params: ['n'], ret: 'int',
      desc: '若 n 是偶数返回 1，否则返回 0。',
      body: {
        python: '\n    # 偶数：n 除以 2 余 0\n    return 0',
        c: '\n    return 0;', cpp: '\n    return 0;', java: '\n    return 0;',
      },
      solBody: {
        python: '\n    if n % 2 == 0:\n        return 1\n    return 0',
        c: '\n    if (n % 2 == 0) return 1;\n    return 0;',
        cpp: '\n    if (n % 2 == 0) return 1;\n    return 0;',
        java: '\n    if (n % 2 == 0) return 1;\n    return 0;',
      },
      cases: [{ in: [4], expect: 1 }, { in: [7], expect: 0 }, { in: [0], expect: 1 }],
      hint: '用取余运算符 %，偶数除以 2 余 0。',
      hw: '% 由 ALU 做除法时顺带算出余数。接着拿余数和 0 比较，CPU 用比较指令置好标志位，再由条件跳转决定往下走还是绕开——这就是 if 的硬件真相。',
    },
    {
      id: 'max2', topic: '条件判断', level: 2,
      title: '两个数取较大', fn: 'max2', params: ['a', 'b'], ret: 'int',
      desc: '返回 a 和 b 中较大的那个。要求自己用 if 判断，不调用现成的 max。',
      body: {
        python: '\n    return 0', c: '\n    return 0;', cpp: '\n    return 0;', java: '\n    return 0;',
      },
      solBody: {
        python: '\n    if a > b:\n        return a\n    return b',
        c: '\n    if (a > b) return a;\n    return b;',
        cpp: '\n    if (a > b) return a;\n    return b;',
        java: '\n    if (a > b) return a;\n    return b;',
      },
      cases: [{ in: [3, 7], expect: 7 }, { in: [9, 2], expect: 9 }, { in: [-1, -5], expect: -1 }],
      hint: '先假设 a 大，若 b 更大就返回 b。',
      hw: 'a > b 的比较在硬件里是做减法 a−b：结果为正说明 a 大，为负说明 b 大。CPU 看结果的正负标志位决定跳到哪个分支，两个分支各自把不同值放进返回位置。',
    },
    {
      id: 'grade', topic: '条件判断', level: 3,
      title: '成绩分档', fn: 'grade', params: ['s'], ret: 'int',
      desc: '按分数返回档位编号：≥90 返回 4，≥80 返回 3，≥60 返回 2，否则返回 1。',
      body: {
        python: '\n    return 0', c: '\n    return 0;', cpp: '\n    return 0;', java: '\n    return 0;',
      },
      solBody: {
        python: '\n    if s >= 90:\n        return 4\n    elif s >= 80:\n        return 3\n    elif s >= 60:\n        return 2\n    return 1',
        c: '\n    if (s >= 90) return 4;\n    if (s >= 80) return 3;\n    if (s >= 60) return 2;\n    return 1;',
        cpp: '\n    if (s >= 90) return 4;\n    if (s >= 80) return 3;\n    if (s >= 60) return 2;\n    return 1;',
        java: '\n    if (s >= 90) return 4;\n    if (s >= 80) return 3;\n    if (s >= 60) return 2;\n    return 1;',
      },
      cases: [{ in: [95], expect: 4 }, { in: [85], expect: 3 }, { in: [66], expect: 2 }, { in: [40], expect: 1 }],
      hint: '从最高的档位往下依次判断，命中就立刻返回。Python 用 elif，C 系可以用多个并列的 if 加提前返回。',
      hw: '多个 if 从上往下试，本质是多次「比较+条件跳转」。一旦命中就 return，CPU 直接跳回调用者，后面的比较指令根本不会执行——这叫提前返回，能少做无用功。',
    },

    /* ---------------- 循环 ---------------- */
    {
      id: 'sumto', topic: '循环', level: 1,
      title: '累加求和', fn: 'sumTo', params: ['n'], ret: 'int',
      desc: '返回 1 + 2 + … + n 的和。n 为 0 时返回 0。',
      body: {
        python: '\n    s = 0\n    # 用 for i in range(1, n + 1) 循环累加\n    return s',
        c: '\n    int s = 0;\n    // 用 for 循环累加\n    return s;',
        cpp: '\n    int s = 0;\n    // 用 for 循环累加\n    return s;',
        java: '\n    int s = 0;\n    // 用 for 循环累加\n    return s;',
      },
      solBody: {
        python: '\n    s = 0\n    for i in range(1, n + 1):\n        s = s + i\n    return s',
        c: '\n    int s = 0;\n    for (int i = 1; i <= n; i++) {\n        s = s + i;\n    }\n    return s;',
        cpp: '\n    int s = 0;\n    for (int i = 1; i <= n; i++) {\n        s = s + i;\n    }\n    return s;',
        java: '\n    int s = 0;\n    for (int i = 1; i <= n; i++) {\n        s = s + i;\n    }\n    return s;',
      },
      cases: [{ in: [5], expect: 15 }, { in: [10], expect: 55 }, { in: [0], expect: 0 }],
      hint: '循环变量 i 从 1 数到 n，每轮把它加到 s 上。注意 range 不含终点，要写 n+1。',
      hw: '每轮循环做三件事：给 i 加 1（一次加法）、拿 i 和 n 比较（置标志位）、条件跳回循环开头。累加器 s 通常被优化进寄存器，避免每轮都跑一趟内存仓库。',
    },
    {
      id: 'fact', topic: '循环', level: 2,
      title: '阶乘', fn: 'factorial', params: ['n'], ret: 'int',
      desc: '返回 n 的阶乘 n!（0! = 1）。',
      body: {
        python: '\n    r = 1\n    return r',
        c: '\n    int r = 1;\n    return r;', cpp: '\n    int r = 1;\n    return r;', java: '\n    int r = 1;\n    return r;',
      },
      solBody: {
        python: '\n    r = 1\n    for i in range(1, n + 1):\n        r = r * i\n    return r',
        c: '\n    int r = 1;\n    for (int i = 1; i <= n; i++) {\n        r = r * i;\n    }\n    return r;',
        cpp: '\n    int r = 1;\n    for (int i = 1; i <= n; i++) {\n        r = r * i;\n    }\n    return r;',
        java: '\n    int r = 1;\n    for (int i = 1; i <= n; i++) {\n        r = r * i;\n    }\n    return r;',
      },
      cases: [{ in: [5], expect: 120 }, { in: [0], expect: 1 }, { in: [6], expect: 720 }],
      hint: '把 r 初始化为 1，循环里每次乘以 i。0! 规定等于 1，循环不会进入，正好返回 1。',
      hw: '乘法同样由 ALU 完成，但比加法慢（硬件里要做多次部分积相加）。r 作为累乘器一直待在寄存器里，只有循环结束才写回内存——这就是编译器把热点变量放寄存器的原因。',
    },
    {
      id: 'digits', topic: '循环', level: 3,
      title: '数一数有几位', fn: 'countDigits', params: ['n'], ret: 'int',
      desc: '返回正整数 n 的位数（如 1234 返回 4）。Python 用 n // 10 整除。',
      body: {
        python: '\n    c = 0\n    return c',
        c: '\n    int c = 0;\n    return c;', cpp: '\n    int c = 0;\n    return c;', java: '\n    int c = 0;\n    return c;',
      },
      solBody: {
        python: '\n    c = 0\n    while n > 0:\n        c = c + 1\n        n = n // 10\n    return c',
        c: '\n    int c = 0;\n    while (n > 0) {\n        c = c + 1;\n        n = n / 10;\n    }\n    return c;',
        cpp: '\n    int c = 0;\n    while (n > 0) {\n        c = c + 1;\n        n = n / 10;\n    }\n    return c;',
        java: '\n    int c = 0;\n    while (n > 0) {\n        c = c + 1;\n        n = n / 10;\n    }\n    return c;',
      },
      cases: [{ in: [1234], expect: 4 }, { in: [7], expect: 1 }, { in: [100000], expect: 6 }],
      hint: '每轮数一位，然后用整除 10 把最后一位去掉（1234 → 123 → 12 → 1 → 0）。',
      hw: '整数除法 n/10 只保留商、丢掉余数，正好相当于「砍掉最后一位」。除法由 ALU 的除法电路完成，是这个循环里最慢的一步；C 系整数除法天然整除，Python 要用 // 才不会得到小数。',
    },

    /* ---------------- 数组 ---------------- */
    {
      id: 'arrsum', topic: '数组', level: 2,
      title: '数组求和', fn: 'arraySum', params: ['a', 'n'], ret: 'int', arr: true,
      desc: '给定整数数组 a 和元素个数 n，返回所有元素之和。测试时 a 是一个数组。',
      body: {
        python: '\n    s = 0\n    return s',
        c: '\n    int s = 0;\n    return s;', cpp: '\n    int s = 0;\n    return s;', java: '\n    int s = 0;\n    return s;',
      },
      solBody: {
        python: '\n    s = 0\n    for i in range(n):\n        s = s + a[i]\n    return s',
        c: '\n    int s = 0;\n    for (int i = 0; i < n; i++) {\n        s = s + a[i];\n    }\n    return s;',
        cpp: '\n    int s = 0;\n    for (int i = 0; i < n; i++) {\n        s = s + a[i];\n    }\n    return s;',
        java: '\n    int s = 0;\n    for (int i = 0; i < n; i++) {\n        s = s + a[i];\n    }\n    return s;',
      },
      cases: [{ in: [[1, 2, 3], 3], expect: 6 }, { in: [[5, -5, 10], 3], expect: 10 }, { in: [[4], 1], expect: 4 }],
      hint: '用下标 i 从 0 遍历到 n-1，把 a[i] 累加。',
      hw: '数组在内存里是一排连续的格子。a[i] 的地址 = 首地址 + i × 每格字节数，CPU 用一次加法算出地址再去访存。整块连续存放，让顺序遍历特别快——这叫局部性。',
    },
    {
      id: 'arrmax', topic: '数组', level: 3,
      title: '数组最大值', fn: 'arrayMax', params: ['a', 'n'], ret: 'int', arr: true,
      desc: '返回数组 a 前 n 个元素中的最大值。',
      body: {
        python: '\n    m = a[0]\n    return m',
        c: '\n    int m = a[0];\n    return m;', cpp: '\n    int m = a[0];\n    return m;', java: '\n    int m = a[0];\n    return m;',
      },
      solBody: {
        python: '\n    m = a[0]\n    for i in range(1, n):\n        if a[i] > m:\n            m = a[i]\n    return m',
        c: '\n    int m = a[0];\n    for (int i = 1; i < n; i++) {\n        if (a[i] > m) m = a[i];\n    }\n    return m;',
        cpp: '\n    int m = a[0];\n    for (int i = 1; i < n; i++) {\n        if (a[i] > m) m = a[i];\n    }\n    return m;',
        java: '\n    int m = a[0];\n    for (int i = 1; i < n; i++) {\n        if (a[i] > m) m = a[i];\n    }\n    return m;',
      },
      cases: [{ in: [[3, 1, 7, 2], 4], expect: 7 }, { in: [[-5, -2, -9], 3], expect: -2 }],
      hint: '先假设第一个元素最大，再从第二个开始逐个比较，遇到更大的就更新。',
      hw: '「擂台法」：m 是擂主，存在寄存器里。每来一个 a[i] 就和擂主比较（减法看正负），更大就换擂主。整趟只访问数组一遍，寄存器里比对内存里快得多。',
    },

    /* ---------------- 函数与递归 ---------------- */
    {
      id: 'power', topic: '函数与递归', level: 2,
      title: '整数幂', fn: 'power', params: ['a', 'b'], ret: 'int',
      desc: '返回 a 的 b 次方（b 为非负整数）。例如 power(2,5)=32。',
      body: {
        python: '\n    r = 1\n    return r',
        c: '\n    int r = 1;\n    return r;', cpp: '\n    int r = 1;\n    return r;', java: '\n    int r = 1;\n    return r;',
      },
      solBody: {
        python: '\n    r = 1\n    for i in range(b):\n        r = r * a\n    return r',
        c: '\n    int r = 1;\n    for (int i = 0; i < b; i++) {\n        r = r * a;\n    }\n    return r;',
        cpp: '\n    int r = 1;\n    for (int i = 0; i < b; i++) {\n        r = r * a;\n    }\n    return r;',
        java: '\n    int r = 1;\n    for (int i = 0; i < b; i++) {\n        r = r * a;\n    }\n    return r;',
      },
      cases: [{ in: [2, 5], expect: 32 }, { in: [3, 3], expect: 27 }, { in: [7, 0], expect: 1 }],
      hint: 'b 次方就是把 a 连乘 b 次。b=0 时循环不进入，返回 1。',
      hw: '连乘看着简单，b 大时 ALU 要做很多次乘法。更快的写法是「快速幂」：每次把指数折半，把 b 次乘法降到约 log₂b 次——算法直接决定了 CPU 要干多少活。',
    },
    {
      id: 'gcd', topic: '函数与递归', level: 3,
      title: '最大公约数', fn: 'gcd', params: ['a', 'b'], ret: 'int',
      desc: '用辗转相除法返回 a、b 的最大公约数。例如 gcd(12,8)=4。',
      body: {
        python: '\n    return a',
        c: '\n    return a;', cpp: '\n    return a;', java: '\n    return a;',
      },
      solBody: {
        python: '\n    while b != 0:\n        t = a % b\n        a = b\n        b = t\n    return a',
        c: '\n    while (b != 0) {\n        int t = a % b;\n        a = b;\n        b = t;\n    }\n    return a;',
        cpp: '\n    while (b != 0) {\n        int t = a % b;\n        a = b;\n        b = t;\n    }\n    return a;',
        java: '\n    while (b != 0) {\n        int t = a % b;\n        a = b;\n        b = t;\n    }\n    return a;',
      },
      cases: [{ in: [12, 8], expect: 4 }, { in: [100, 75], expect: 25 }, { in: [7, 3], expect: 1 }],
      hint: '反复做「a 除以 b 取余」，然后把 b 当成新的 a、余数当成新的 b，直到 b 变成 0。',
      hw: '辗转相除法每轮一次取余（除法电路），但数字缩得极快，几十轮就能处理很大的数。a、b、临时变量 t 都放在寄存器里，整段循环几乎不碰内存。',
    },
    {
      id: 'fib', topic: '函数与递归', level: 3,
      title: '斐波那契数列', fn: 'fib', params: ['n'], ret: 'int',
      desc: '返回斐波那契数列第 n 项：fib(0)=0，fib(1)=1，fib(n)=fib(n-1)+fib(n-2)。',
      body: {
        python: '\n    if n <= 1:\n        return n\n    # 提示：递归调用自己\n    return 0',
        c: '\n    if (n <= 1) return n;\n    // 提示：递归调用自己\n    return 0;',
        cpp: '\n    if (n <= 1) return n;\n    // 提示：递归调用自己\n    return 0;',
        java: '\n    if (n <= 1) return n;\n    // 提示：递归调用自己\n    return 0;',
      },
      solBody: {
        python: '\n    if n <= 1:\n        return n\n    return fib(n - 1) + fib(n - 2)',
        c: '\n    if (n <= 1) return n;\n    return fib(n - 1) + fib(n - 2);',
        cpp: '\n    if (n <= 1) return n;\n    return fib(n - 1) + fib(n - 2);',
        java: '\n    if (n <= 1) return n;\n    return fib(n - 1) + fib(n - 2);',
      },
      cases: [{ in: [6], expect: 8 }, { in: [10], expect: 55 }, { in: [1], expect: 1 }],
      hint: '终止条件 n<=1 直接返回 n；否则返回两次递归调用相加。',
      hw: '每次函数调用都会在内存「一摞盘子」（栈）上压一个新栈帧，存参数和返回地址。递归层层压栈，fib 这种双分支递归会压出一棵巨大的调用树——改成从下往上的循环只需一个栈帧，快得多。',
    },
    {
      id: 'printsum', topic: '函数与递归', level: 1,
      title: '把结果打印出来', fn: 'printSum', params: ['a', 'b'], ret: 'void',
      desc: '不返回数值，而是打印一行 sum=结果（如 sum=8），末尾换行。',
      body: {
        python: '\n    # 用 print 打印\n    pass',
        c: '\n    // 用 printf 打印\n',
        cpp: '\n    // 用 cout 打印\n',
        java: '\n    // 用 System.out.println 打印\n',
      },
      solBody: {
        python: '\n    print("sum=" + str(a + b))',
        c: '\n    printf("sum=%d\\n", a + b);',
        cpp: '\n    cout << "sum=" << a + b << endl;',
        java: '\n    System.out.println("sum=" + (a + b));',
      },
      cases: [{ in: [3, 5], expectPrint: 'sum=8\n' }, { in: [10, 20], expectPrint: 'sum=30\n' }],
      hint: '四种语言打印方式不同：Python print、C printf、C++ cout、Java System.out.println。',
      hw: '打印是把内存里的数据经总线搬到显示设备（或终端缓冲）。四种语言只是写法的壳不同，最终都落到一次「输出」操作；printf 的 %d 决定按整数格式解读那串二进制位。',
    },
  ];

  /* 补全 starter / solution 的完整代码 */
  P.forEach(p => {
    p.starter = {};
    p.solution = {};
    ['python', 'c', 'cpp', 'java'].forEach(s => {
      p.starter[s] = tmpl(s, p.body[s], p);
      p.solution[s] = tmpl(s, p.solBody[s], p);
    });
    delete p.body; delete p.solBody;
  });

  root.CODEBANK = P;
})(typeof window !== 'undefined' ? window : globalThis);
