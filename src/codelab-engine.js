/* =========================================================================
 * codelab-engine.js —— 浏览器内多语言「编译 + 运行」执行器
 * 支持 Python / C / C++ / Java 的基础语法子集：
 *   编译 = 预处理 → 语法转译 → new Function 生成可调用函数（含循环保护）
 *   运行 = 逐个测试用例调用函数，比对返回值或打印输出
 * 说明：这是教学用轻量执行器（转译到 JS 执行），不是 gcc/javac/CPython。
 * ========================================================================= */
(function (root) {
  'use strict';

  /* ---------- 运行时（注入到每个编译产物里） ---------- */
  const RUNTIME = `
    var __lines = [], __ticks = 0, __ENDL = { __endl: true };
    function __tick(){ if (++__ticks > 300000) throw new Error('执行步数过多，可能存在死循环'); }
    function fmt(v){
      if (v === null) return 'null';
      if (v === undefined) return 'undefined';
      if (typeof v === 'number' && Math.abs(v - Math.round(v)) < 1e-9) return String(Math.round(v));
      if (v && v.__isdict) return '{' + Object.keys(v).map(function(k){ return "'" + k + "': " + fmt(v[k]); }).join(', ') + '}';
      if (Array.isArray(v)) return '[' + v.map(fmt).join(', ') + ']';
      return String(v);
    }
    function __out(){
      __lines.push(Array.prototype.slice.call(arguments).map(fmt).join(' '));
    }
    function __printRaw(){
      var a = Array.prototype.slice.call(arguments).map(fmt).join(' ');
      if (__lines.length) __lines[__lines.length - 1] += a; else __lines.push(a);
    }
    function __cout(){
      var a = Array.prototype.slice.call(arguments);
      var endl = a.indexOf(__ENDL) >= 0;
      a = a.filter(function(x){ return x !== __ENDL; });
      __lines.push(a.map(fmt).join(''));
      void endl;
    }
    function __printf(f){
      var a = Array.prototype.slice.call(arguments, 1), i = 0;
      var s = String(f).replace(/%[-+]?[0-9.]*[dfsc]/g, function(){ return fmt(a[i++]); });
      __lines.push(s.replace(/%%/g, '%'));
    }
    function range(a, b, c){
      c = c === undefined ? 1 : c;
      if (b === undefined){ b = a; a = 0; }
      var out = [], i = a;
      if (c > 0) for (; i < b; i += c) out.push(i);
      else for (; i > b; i += c) out.push(i);
      return out;
    }
    function fdiv(a, b){ return Math.floor(a / b); }
    function len(x){ if (x == null) return 0; if (typeof x === 'object' && !Array.isArray(x)) return Object.keys(x).length; return x.length; }
    function sum(a){ var s = 0; for (var i = 0; i < a.length; i++) s += a[i]; return s; }
    function max(){ return Math.max.apply(null, arguments); }
    function min(){ return Math.min.apply(null, arguments); }
    function abs(x){ return Math.abs(x); }
    function str(x){ return String(x); }
    function int(x){ var n = parseInt(x, 10); return isNaN(n) ? 0 : n; }
    function float(x){ var n = parseFloat(x); return isNaN(n) ? 0 : n; }
    function dict(){
      var o = {};
      Object.defineProperty(o, '__isdict', { value: true });
      Object.defineProperty(o, 'get', { value: function(k, d){ return Object.prototype.hasOwnProperty.call(this, k) ? this[k] : d; } });
      return o;
    }
    function __keys(x){ return (x && typeof x === 'object' && !Array.isArray(x)) ? Object.keys(x) : x; }
  `;

  const TYPES = 'int|long|short|float|double|char|bool|boolean|String|string|auto|void';

  /* ---------- 去掉行注释与整行无关内容 ---------- */
  function stripComment(line, lang) {
    let inStr = null, out = '';
    for (let i = 0; i < line.length; i++) {
      const c = line[i];
      if (inStr) {
        out += c;
        if (c === inStr && line[i - 1] !== '\\') inStr = null;
        continue;
      }
      if (c === '"' || c === "'") { inStr = c; out += c; continue; }
      if (lang === 'python') { if (c === '#') break; }
      else { if (c === '/' && line[i + 1] === '/') break; }
      out += c;
    }
    return out.trimEnd();
  }

  function preprocess(code) {
    return code.replace(/\/\*[\s\S]*?\*\//g, '')
      .split(/\r?\n/).filter(l => {
        const t = l.trim();
        if (!t) return false;
        if (/^#include\b/.test(t) || /^using namespace\b/.test(t)) return false;
        if (/^import\s/.test(t) || /^package\s/.test(t) || /^from\s+\w+\s+import\b/.test(t)) return false;
        if (/^(public\s+)?class\s+\w+/.test(t)) return false;
        return true;
      });
  }

  /* ---------- 表达式转换 ---------- */
  function convExpr(s, lang) {
    if (lang === 'python') {
      // f-string → 模板字符串
      s = s.replace(/\bf(["'])(.*?)\1/g, (m, q, inner) => '`' + inner.replace(/\{([^}]+)\}/g, '${$1}') + '`');
      // Python 字符串重复 'x' * n → 'x'.repeat(n)（JS 里 * 会把字符串转成数字）
      s = s.replace(/(['"])((?:\\.|(?!\1)[^\\])*)\1\s*\*\s*(\((?:[^()]|\([^()]*\))*\)|[\w.]+)/g,
        (m, q, inner, n) => q + inner + q + '.repeat(' + n + ')');
      // 先保护字符串字面量，避免把 'and' 这类文本里的单词当关键字替换
      const strs = [];
      s = s.replace(/(['"`])(?:\\.|(?!\1)[^\\])*\1/g, m => {
        strs.push(m);
        return '\u0001' + (strs.length - 1) + '\u0001';
      });
      s = s.replace(/\band\b/g, '&&').replace(/\bor\b/g, '||').replace(/\bnot\b/g, '!');
      s = s.replace(/\bis not\b/g, '!==').replace(/\bis\b/g, '===');
      s = s.replace(/\bTrue\b/g, 'true').replace(/\bFalse\b/g, 'false').replace(/\bNone\b/g, 'null');
      s = s.replace(/([\w\)\]]+)\s*\/\/\s*([\w\(\[]+)/g, 'fdiv($1, $2)');
      // 切片 s[a:b] → s.slice(a, b)，a/b 可省略
      s = s.replace(/([A-Za-z_]\w*)\[([^\[\]]*):([^\[\]]*)\]/g, (m, obj, a, b) => {
        a = a.trim(); b = b.trim();
        return obj + '.slice(' + (a || '0') + (b ? ', ' + b : '') + ')';
      });
      s = s.replace(/\bmax\(([^()]*)\)/g, 'Math.max($1)');
      s = s.replace(/\bmin\(([^()]*)\)/g, 'Math.min($1)');
      s = s.replace(/\babs\(([^()]*)\)/g, 'Math.abs($1)');
      s = s.replace(/\bstr\(/g, 'String(').replace(/\bint\(/g, 'parseInt(').replace(/\bfloat\(/g, 'parseFloat(');
      s = s.replace(/\.append\(/g, '.push(');
      s = s.replace(/\bprint\((.*)\)\s*$/, '__out($1)');
      // 还原被保护的字符串
      s = s.replace(/\u0001(\d+)\u0001/g, (m, i) => strs[Number(i)]);
    } else {
      s = s.replace(/\bprintf\s*\(/, '__printf(');
      s = s.replace(/\btrue\b/g, 'true').replace(/\bfalse\b/g, 'false');
    }
    return s;
  }

  /* ---------- Python 行转换 ---------- */
  function convPyLine(content) {
    let m;
    if ((m = content.match(/^def\s+(\w+)\s*\(([^)]*)\)\s*:\s*$/))) {
      const params = m[2].split(',').map(p => p.split('=')[0].split(':')[0].trim()).filter(Boolean).join(', ');
      return `function ${m[1]}(${params}) {`;
    }
    if ((m = content.match(/^for\s+(\w+)\s+in\s+range\(([^)]*)\)\s*:\s*$/))) {
      const parts = m[2].split(',').map(x => x.trim());
      const a = parts[0], b = parts[1] === undefined ? parts[0] : parts[1], step = parts[2] || '1';
      const init = parts[1] === undefined ? '0' : a;
      const lim = parts[1] === undefined ? a : b;
      return `for (var ${m[1]} = ${convExpr(init, 'python')}; ${m[1]} < ${convExpr(lim, 'python')}; ${m[1]} += ${convExpr(step, 'python')}) {`;
    }
    if ((m = content.match(/^for\s+(\w+)\s+in\s+(.+?)\s*:\s*$/))) {
      const expr = convExpr(m[2], 'python');
      // 遍历字典时 Python 遍历的是键，JS 的 for...of 不能直接遍历普通对象
      const iter = /^\w+$/.test(m[2]) ? `__keys(${expr})` : expr;
      return `for (var ${m[1]} of ${iter}) {`;
    }
    if ((m = content.match(/^if\s+(.+?)\s*:\s*$/))) return `if (${convExpr(m[1], 'python')}) {`;
    if ((m = content.match(/^elif\s+(.+?)\s*:\s*$/))) return `} else if (${convExpr(m[1], 'python')}) {`;
    if (/^else\s*:\s*$/.test(content)) return '} else {';
    if ((m = content.match(/^while\s+(.+?)\s*:\s*$/))) return `while (${convExpr(m[1], 'python')}) {`;
    // 裸赋值 → var 声明
    if ((m = content.match(/^([A-Za-z_]\w*)(\s*=\s*)(?!=)/))) {
      return 'var ' + convExpr(m[1] + m[2] + content.slice(m[0].length), 'python');
    }
    return convExpr(content, 'python');
  }

  /* ---------- C / C++ / Java 行转换 ---------- */
  function convCLine(content, lang) {
    let m;
    if (/^cout\b/.test(content)) {
      let parts = content.replace(/;\s*$/, '').replace(/^cout\s*<<\s*/, '').split(/<<\s*/).map(x => x.trim());
      const endl = parts[parts.length - 1] === 'endl';
      if (endl) parts.pop();
      return `__cout(${parts.map(p => convExpr(p, lang)).join(', ')}${endl ? ', __ENDL' : ''});`;
    }
    if ((m = content.match(/^System\.out\.println\((.*)\)\s*;\s*$/))) return `__out(${convExpr(m[1], lang)});`;
    if ((m = content.match(/^System\.out\.print\((.*)\)\s*;\s*$/))) return `__printRaw(${convExpr(m[1], lang)});`;
    const fnSig = new RegExp('^\\s*(?:public\\s+|static\\s+|final\\s+)*(?:' + TYPES + ')\\s+(\\w+)\\s*\\(([^)]*)\\)\\s*\\{?\\s*$');
    if ((m = content.match(fnSig))) {
      const params = m[2].split(',').map(p => p.replace(/\[[^\]]*\]/g, '').replace(/[*&]/g, '').trim().split(/\s+/).pop()).filter(Boolean).join(', ');
      return `function ${m[1]}(${params}) {`;
    }
    // for 循环头里的类型声明：for (int i = 0; ...) → for (var i = 0; ...)
    const forTyped = new RegExp('^(for\\s*\\(\\s*)(?:const\\s+)?(?:unsigned\\s+)?(?:' + TYPES + ')\\s+(?:\\[\\s*\\]\\s+)?(\\w+)');
    content = content.replace(forTyped, '$1var $2');

    const declSig = new RegExp('^(\\s*)(?:const\\s+)?(?:unsigned\\s+)?(?:' + TYPES + ')\\s*(?:\\[\\s*\\])?\\s+(\\w+)(\\s*=\\s*)?');
    if ((m = content.match(declSig))) {
      const rest = content.slice(m[0].length);
      return m[3] ? `${m[1]}var ${m[2]} =${rest}` : `${m[1]}var ${m[2]} = 0;${rest}`;
    }
    content = content.replace(/\bNULL\b/g, 'null').replace(/\bTRUE\b/g, 'true').replace(/\bFALSE\b/g, 'false');
    // C/C++/Java 整数除法：n = n / 10 → n = Math.floor(n / 10)
    // 只匹配「赋值 = 单变量 / 数字 ;」这种典型整数除法，避免误伤 (f-32)*5/9 之类的浮点式
    content = content.replace(/([=]\s*)([\w)\]]+)\s*\/\s*(\d+)(?=\s*;)/g, '$1Math.floor($2 / $3)');
    return convExpr(content, lang);
  }

  /* ---------- 生成带循环保护的 JS ---------- */
  function guardLoops(js) {
    return js
      .replace(/\bwhile\s*\(/g, 'while (__tick(), ')
      .replace(/\bfor\s*\(([^;]*);([^;]*);/g, 'for ($1; (__tick(), $2);');
  }

  /* ---------- 编译 ---------- */
  function compile(code, lang, fnName) {
    const errors = [];
    const warnings = [];
    const lines = preprocess(code);
    let jsLines = [];

    if (lang === 'python') {
      const stack = [0];
      for (const raw of lines) {
        const clean = stripComment(raw, 'python');
        if (!clean) continue;
        const ind = (clean.match(/^\s*/)[0].replace(/\t/g, '    ')).length;
        const content = clean.trim();
        const isElse = /^(elif|else)\b/.test(content);
        let firstPop = true;
        while (ind < stack[stack.length - 1]) {
          stack.pop();
          if (!(isElse && firstPop)) jsLines.push('}');
          firstPop = false;
        }
        if (ind > stack[stack.length - 1]) stack.push(ind);
        jsLines.push(convPyLine(content));
      }
      while (stack.length > 1) { stack.pop(); jsLines.push('}'); }
    } else {
      for (const raw of lines) {
        const clean = stripComment(raw, lang);
        if (!clean) continue;
        jsLines.push(convCLine(clean.trim(), lang));
      }
    }

    const transpiled = jsLines.join('\n');
    const body = RUNTIME + '\n' + guardLoops(transpiled) +
      '\nreturn { fn: typeof ' + fnName + ' === "function" ? ' + fnName + ' : null,' +
      ' lines: __lines, reset: function(){ __lines.length = 0; __ticks = 0; } };';

    let artifact = null;
    try {
      artifact = new Function(body)();
    } catch (e) {
      errors.push('编译错误：' + e.message);
      return { ok: false, errors, warnings, js: transpiled };
    }
    if (!artifact.fn) {
      errors.push(`找不到函数 ${fnName}()。请检查函数是否定义正确（注意语言对应的写法）。`);
      return { ok: false, errors, warnings, js: transpiled };
    }
    return { ok: true, artifact, errors, warnings, js: transpiled };
  }

  function deepEqual(a, b) {
    if (typeof a === 'number' && typeof b === 'number') return Math.abs(a - b) < 1e-6;
    if (a === b) return true;
    try { return JSON.stringify(a) === JSON.stringify(b); } catch (e) { return false; }
  }

  /* ---------- 运行全部测试用例 ---------- */
  function run(artifact, cases) {
    return cases.map((c, idx) => {
      artifact.reset();
      const t0 = (root.performance && root.performance.now) ? root.performance.now() : Date.now();
      let ret, err = null;
      try { ret = artifact.fn.apply(null, c.in || []); }
      catch (e) { err = e.message; }
      const t1 = (root.performance && root.performance.now) ? root.performance.now() : Date.now();
      const printed = artifact.lines.join('\n');
      const usePrint = c.expectPrint !== undefined;
      const expect = usePrint ? c.expectPrint : c.expect;
      const actual = usePrint ? printed : ret;
      const normOut = s => String(s).replace(/\r/g, '').replace(/\n+$/, '');
      const pass = !err && (usePrint ? normOut(printed) === normOut(expect) : deepEqual(ret, expect));
      return { idx, input: c.in || [], expect, actual, printed, pass, err, ms: Math.max(0, t1 - t0) };
    });
  }

  root.CODELAB_ENGINE = { compile, run, convExpr, preprocess };
})(typeof window !== 'undefined' ? window : globalThis);
