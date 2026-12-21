/* =========================================================================
 * auto-bank-runnable.js —— 从《Automate the Boring Stuff》项目改编的可运行练习
 * 用浏览器内轻量执行器跑 Python 子集；不依赖第三方库。
 * 每题保留原书项目编号与思路，函数签名/测试用例由本平台改编。
 * ========================================================================= */
(function (root) {
  'use strict';

  function ex(o) {
    o.starter = o.solution.replace(/\n[^\n]*$/, '\n    # TODO: 在这里写你的代码\n    return 0');
    return o;
  }

  const RUNNABLE = [
    ex({
      id: 'collatz', chapter: 4, source: 'Project 1: The Collatz Sequence',
      title: '考拉兹序列步数', fn: 'collatzSteps', params: ['n'],
      desc: '从 n 开始：偶数除以 2，奇数乘 3 加 1，直到变成 1。返回一共走了几步（n=1 时返回 0）。',
      hint: '用 while n != 1 循环，内部用 n % 2 判断奇偶；Python 整除用 //。',
      hw: '每轮一次取余（除法电路）+ 一次条件跳转；n 在寄存器里被反复改写，几乎不碰内存。',
      solution: `def collatzSteps(n):
    steps = 0
    while n != 1:
        if n % 2 == 0:
            n = n // 2
        else:
            n = 3 * n + 1
        steps = steps + 1
    return steps`,
      cases: [{ in: [1], expect: 0 }, { in: [3], expect: 7 }, { in: [6], expect: 8 }, { in: [16], expect: 4 }],
    }),
    ex({
      id: 'comma', chapter: 6, source: 'Project 1: Comma Code',
      title: '逗号分隔列表', fn: 'commaCode', params: ['a'],
      desc: '给定字符串列表，返回用逗号连接的句子，最后两项之间用 and。空列表返回空串，单项直接返回该项。',
      hint: '先处理长度 0 和 1；再用 for i in range(len(a) - 1) 拼前 n-1 项，最后拼 and 和最后一项。',
      hw: '列表是连续内存格子；下标 a[i] 用一次加法算出地址。字符串拼接要新申请内存，所以这项练习主要考内存拷贝。',
      solution: `def commaCode(a):
    if len(a) == 0:
        return ''
    if len(a) == 1:
        return a[0]
    s = ''
    for i in range(len(a) - 1):
        s = s + a[i] + ', '
    return s + 'and ' + a[len(a) - 1]`,
      cases: [
        { in: [['apples', 'bananas', 'tofu', 'cats']], expect: 'apples, bananas, tofu, and cats' },
        { in: [['only']], expect: 'only' },
        { in: [[]], expect: '' },
      ],
    }),
    ex({
      id: 'chess', chapter: 7, source: 'Project 1: Chess Dictionary Validator',
      title: '国际象棋字典校验', fn: 'chessValid', params: ['d'],
      desc: '给定棋盘字典（键如 1a、2b … 8h，值为棋子）。若有 8 个键且每个值都是 wp 或 bp，返回 1，否则返回 0。',
      hint: '先看 len(d) 是否为 8；再用 for k in d 遍历键，检查每个 d[k]。',
      hw: '字典按哈希定位内存桶；len(d) 直接读桶表计数，遍历键则依次访问各桶，比列表顺序读略慢。',
      solution: `def chessValid(d):
    if len(d) != 8:
        return 0
    for k in d:
        if d[k] != 'wp' and d[k] != 'bp':
            return 0
    return 1`,
      cases: [
        { in: [{ '1a': 'wp', '2b': 'bp', '3c': 'wp', '4d': 'bp', '5e': 'wp', '6f': 'bp', '7g': 'wp', '8h': 'bp' }], expect: 1 },
        { in: [{ '1a': 'wp', '2b': 'bp' }], expect: 0 },
        { in: [{ '1a': 'wp', '2b': 'bp', '3c': 'wp', '4d': 'bp', '5e': 'wp', '6f': 'bp', '7g': 'wp', '8h': 'xx' }], expect: 0 },
      ],
    }),
    ex({
      id: 'inventory', chapter: 7, source: 'Project 2: Fantasy Game Inventory',
      title: '奇幻游戏物品清单', fn: 'addGold', params: ['inv'],
      desc: '给定物品字典，往里加上 50 个金币（键 gold），返回更新后的字典。',
      hint: '直接 inv["gold"] = 50 即可；Python 字典可原地增改。',
      hw: '写入字典 = 哈希键 → 找桶 → 写值。原地修改只动一个桶，不需要复制整张表。',
      solution: `def addGold(inv):
    inv['gold'] = 50
    return inv`,
      cases: [
        { in: [{}], expect: { gold: 50 } },
        { in: [{ rope: 1, torch: 6 }], expect: { rope: 1, torch: 6, gold: 50 } },
      ],
    }),
    ex({
      id: 'loot', chapter: 7, source: 'Project 3: List-to-Dictionary Loot Conversion',
      title: '列表转字典战利品', fn: 'countLoot', params: ['loot'],
      desc: '给定战利品名称列表，返回字典，键是名称，值是出现次数。',
      hint: '用 d.get(item, 0) + 1 这个经典套路， book 里也用过它统计字母。',
      hw: '每轮：哈希键 → 读旧值 → ALU 加 1 → 写回。这就是书里「字典当计数器」的硬件真相。',
      solution: `def countLoot(loot):
    d = dict()
    for item in loot:
        d[item] = d.get(item, 0) + 1
    return d`,
      cases: [
        { in: [['gold', 'gold', 'rope']], expect: { gold: 2, rope: 1 } },
        { in: [['a', 'b', 'a', 'c', 'b', 'a']], expect: { a: 3, b: 2, c: 1 } },
      ],
    }),
    ex({
      id: 'table', chapter: 8, source: 'Project: Table Printer',
      title: '表格打印', fn: 'tablePrinter', params: ['rows'],
      desc: '给定二维字符串列表（每行是一行单元格），返回对齐后的表格文本：每列按该列最长字符串右对齐，列间一个空格，行末换行。',
      hint: '先对每一列求最大宽度，再对每行每列用 len() 算需要补的空格数。',
      hw: '求最大值是「擂台法」，在寄存器里比较；补空格是字符串拼接，会申请新内存。',
      solution: `def tablePrinter(rows):
    widths = []
    for col in range(len(rows[0])):
        w = 0
        for row in rows:
            if len(row[col]) > w:
                w = len(row[col])
        widths.append(w)
    out = ''
    for row in rows:
        line = ''
        for col in range(len(row)):
            line = line + ' ' * (widths[col] - len(row[col])) + row[col] + ' '
        out = out + line + '\\n'
    return out`,
      cases: [
        { in: [[['apples', 'Alice', 'cats'], ['oranges', 'Bob', 'dogs']]], expect: ' apples Alice cats \noranges   Bob dogs \n' },
        { in: [[['a', 'bb'], ['ccc', 'd']]], expect: '  a bb \nccc  d \n' },
      ],
    }),
    ex({
      id: 'password', chapter: 9, source: 'Practice Program: Strong Password Detection',
      title: '强密码检测', fn: 'strongPassword', params: ['s'],
      desc: '密码至少 8 位，且同时含大写字母、小写字母和数字时返回 1，否则返回 0。（本平台改用逐字符判断，不需要正则库。）',
      hint: '用 len(s) 查长度；用 c >= "A" and c <= "Z" 这类字符区间判断类别。',
      hw: '字符串比较本质是字符编码的数值比较，由 ALU 完成；逐字符扫描没有分支预测收益，但足够直观。',
      solution: `def strongPassword(s):
    if len(s) < 8:
        return 0
    hasUpper = 0
    hasLower = 0
    hasDigit = 0
    for c in s:
        if c >= 'A' and c <= 'Z':
            hasUpper = 1
        if c >= 'a' and c <= 'z':
            hasLower = 1
        if c >= '0' and c <= '9':
            hasDigit = 1
    if hasUpper == 1 and hasLower == 1 and hasDigit == 1:
        return 1
    return 0`,
      cases: [
        { in: ['Abcdefg1'], expect: 1 },
        { in: ['abcdefg1'], expect: 0 },
        { in: ['Abcdefgh'], expect: 0 },
        { in: ['Ab1'], expect: 0 },
      ],
    }),
    ex({
      id: 'vowels', chapter: 8, source: 'Practice Program: Looping and Counting',
      title: '数元音字母', fn: 'countVowels', params: ['s'],
      desc: '返回字符串 s 中元音字母 a/e/i/o/u 的总个数（不区分大小写可先统一，本例只统计小写）。',
      hint: 'for c in s 逐个取字符，再用多个 or 判断是不是元音。',
      hw: '逐字符读内存，比较由 ALU 完成；计数器常驻寄存器，循环里不需要反复访存。',
      solution: `def countVowels(s):
    n = 0
    for c in s:
        if c == 'a' or c == 'e' or c == 'i' or c == 'o' or c == 'u':
            n = n + 1
    return n`,
      cases: [{ in: ['banana'], expect: 3 }, { in: ['Python'], expect: 1 }, { in: [''], expect: 0 }],
    }),
    ex({
      id: 'pig', chapter: 8, source: 'Practice Program: Pig Latin',
      title: 'Pig Latin 变体', fn: 'pigLatin', params: ['w'],
      desc: '若单词以元音开头，返回原词加 way；否则把首字母移到末尾再加 ay。空串返回空串。',
      hint: '用 w[0] 取首字母，用 w[1:] 取剩下的部分（切片）。',
      hw: '切片是读一段连续内存；拼接新串要申请新空间，原字符串保持不变。',
      solution: `def pigLatin(w):
    if w == '':
        return w
    first = w[0]
    if first == 'a' or first == 'e' or first == 'i' or first == 'o' or first == 'u':
        return w + 'way'
    return w[1:] + first + 'ay'`,
      cases: [{ in: ['python'], expect: 'ythonpay' }, { in: ['apple'], expect: 'appleway' }, { in: [''], expect: '' }],
    }),
    ex({
      id: 'prime', chapter: 4, source: 'Practice Program: Prime Check',
      title: '判断质数', fn: 'isPrime', params: ['n'],
      desc: 'n 是质数返回 1，否则返回 0。质数大于 1，且除了 1 和自身外没有别的因子。',
      hint: '只需试除到 d*d <= n；一旦发现能整除就返回 0。',
      hw: '取余由除法电路完成；d*d <= n 用一次乘法和一次比较，比试除到 n 少很多轮。',
      solution: `def isPrime(n):
    if n < 2:
        return 0
    d = 2
    while d * d <= n:
        if n % d == 0:
            return 0
        d = d + 1
    return 1`,
      cases: [{ in: [2], expect: 1 }, { in: [1], expect: 0 }, { in: [9], expect: 0 }, { in: [17], expect: 1 }],
    }),
    ex({
      id: 'streak', chapter: 6, source: 'Project 2: Coin Flip Streaks',
      title: '最长连续相同', fn: 'longestStreak', params: ['a'],
      desc: '给定由 0/1 组成的列表，返回最长的一段连续相同数字的长度。空列表返回 0。',
      hint: '用 cur 记当前连续长度，best 记历史最大；遇到和前一个不同就把 cur 重置为 1。',
      hw: '两个计数器都在寄存器；每轮一次比较 + 一次条件跳转，是典型的寄存器热点循环。',
      solution: `def longestStreak(a):
    best = 0
    cur = 0
    prev = -1
    for x in a:
        if x == prev:
            cur = cur + 1
        else:
            cur = 1
            prev = x
        if cur > best:
            best = cur
    return best`,
      cases: [
        { in: [[1, 1, 0, 1, 1, 1, 0]], expect: 3 },
        { in: [[]], expect: 0 },
        { in: [[1, 0, 1]], expect: 1 },
      ],
    }),
    ex({
      id: 'anagram', chapter: 8, source: 'Practice Program: Anagram Check',
      title: '变位词判断', fn: 'isAnagram', params: ['a', 'b'],
      desc: '若两个字符串由相同字符以不同顺序组成，返回 1，否则返回 0。',
      hint: '先用 dict 统计 a 的每个字符次数，再遍历 b 逐次减 1，出现负数就不是变位词。',
      hw: '哈希表按字符定位桶；两趟遍历各做一次哈希读写，字符计数全在寄存器完成。',
      solution: `def isAnagram(a, b):
    if len(a) != len(b):
        return 0
    d = dict()
    for c in a:
        d[c] = d.get(c, 0) + 1
    for c in b:
        if d.get(c, 0) == 0:
            return 0
        d[c] = d[c] - 1
    return 1`,
      cases: [
        { in: ['listen', 'silent'], expect: 1 },
        { in: ['abc', 'def'], expect: 0 },
        { in: ['a', 'a'], expect: 1 },
      ],
    }),
  ];

  const API = { RUNNABLE };
  root.AUTO_BANK_RUNNABLE = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
