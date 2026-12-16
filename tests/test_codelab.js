require('../src/codelab-engine.js');
const E = globalThis.CODELAB_ENGINE;

function T(lang, fn, code, cases) {
  const c = E.compile(code, lang, fn);
  if (!c.ok) {
    console.log('FAIL compile', lang, fn, c.errors.join('|'));
    console.log('JS:\n' + c.js);
    return false;
  }
  const rs = E.run(c.artifact, cases);
  const ok = rs.every(r => r.pass);
  console.log((ok ? 'PASS ' : 'FAIL ') + lang + ' ' + fn + '  ' +
    rs.map(r => `${JSON.stringify(r.input)}→${JSON.stringify(r.actual)}${r.pass ? '✓' : '✗'}${r.err ? ' ERR:' + r.err : ''}`).join('  '));
  if (!ok) console.log('JS:\n' + c.js);
  return ok;
}

let all = true;
all &= T('python', 'add2', 'def add2(a, b):\n    s = a + b\n    return s', [{ in: [3, 5], expect: 8 }, { in: [-2, 2], expect: 0 }]);
all &= T('python', 'factorial', 'def factorial(n):\n    r = 1\n    for i in range(1, n + 1):\n        r = r * i\n    return r', [{ in: [5], expect: 120 }, { in: [0], expect: 1 }]);
all &= T('python', 'fib', 'def fib(n):\n    if n <= 1:\n        return n\n    return fib(n - 1) + fib(n - 2)', [{ in: [6], expect: 8 }, { in: [10], expect: 55 }]);
all &= T('python', 'sign', 'def sign(x):\n    if x > 0:\n        return 1\n    elif x == 0:\n        return 0\n    else:\n        return -1', [{ in: [5], expect: 1 }, { in: [0], expect: 0 }, { in: [-3], expect: -1 }]);
all &= T('python', 'cnt', 'def cnt(n):\n    c = 0\n    while n > 0:\n        c = c + 1\n        n = n // 10\n    return c', [{ in: [1234], expect: 4 }]);
all &= T('c', 'sumTo', 'int sumTo(int n) {\n    int s = 0;\n    for (int i = 1; i <= n; i++) {\n        s += i;\n    }\n    return s;\n}', [{ in: [5], expect: 15 }, { in: [10], expect: 55 }]);
all &= T('c', 'fib', 'int fib(int n) {\n    if (n <= 1) return n;\n    return fib(n-1) + fib(n-2);\n}', [{ in: [8], expect: 21 }]);
all &= T('c', 'greet', 'void greet(int n) {\n    printf("n=%d end\\n", n);\n}', [{ in: [7], expectPrint: 'n=7 end\n' }]);
all &= T('cpp', 'isEven', 'int isEven(int n) {\n    if (n % 2 == 0) {\n        cout << "even" << endl;\n        return 1;\n    }\n    return 0;\n}', [{ in: [4], expect: 1 }, { in: [5], expect: 0 }]);
all &= T('java', 'max3', 'public static int max3(int a, int b, int c) {\n    int m = a;\n    if (b > m) { m = b; }\n    if (c > m) { m = c; }\n    return m;\n}', [{ in: [1, 7, 3], expect: 7 }]);
all &= T('java', 'isEven', 'public static int isEven(int n) {\n    if (n % 2 == 0) {\n        System.out.println("even");\n        return 1;\n    } else {\n        System.out.println("odd");\n        return 0;\n    }\n}', [{ in: [4], expect: 1 }, { in: [3], expect: 0 }]);
// 死循环保护：应被步数上限拦截并抛错
(() => {
  const c = E.compile('def loop(n):\n    while n > 0:\n        n = n + 1\n    return n', 'python', 'loop');
  const r = E.run(c.artifact, [{ in: [1], expect: 1 }])[0];
  const ok = c.ok && !!r.err && r.err.indexOf('死循环') >= 0;
  console.log((ok ? 'PASS ' : 'FAIL ') + 'python 死循环保护  已拦截:' + r.err);
  if (!ok) all = false;
})();

console.log(all ? '\n全部引擎测试通过' : '\n存在失败项');
process.exit(all ? 0 : 1);
