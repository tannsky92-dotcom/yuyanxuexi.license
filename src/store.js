/* =========================================================================
 * store.js —— 统一学习数据持久化（localStorage，失败时降级内存）
 * 保存：访问进度、课程完成、答题记录、错题、实验完成、用户代码、设置、活跃日
 * 掌握度完全由真实记录计算，不写死任何百分比
 * ========================================================================= */
(function (root) {
  'use strict';

  const KEY = 'mlp_learning_v1';
  let memory = null;

  function blank() {
    return {
      version: 1,
      visited: [],          // 已访问视图
      courses: {},          // courseId -> { stages:[int], completed:bool, updatedAt }
      answers: [],          // { qid, category, correct, choice, at }
      wrong: [],            // 错题 qid（去重）
      experiments: {},      // expId -> { runs, steps, completed, lastCode, lastAt }
      codes: {},            // 任意编辑键 -> 用户代码
      settings: { termHints: true },
      activity: {},         // 'YYYY-MM-DD' -> { steps, answers, runs }
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
  }

  function canUseStorage() {
    try {
      const k = '__mlp_probe__';
      root.localStorage.setItem(k, '1');
      root.localStorage.removeItem(k);
      return true;
    } catch (e) { return false; }
  }

  function load() {
    if (memory) return memory;
    if (canUseStorage()) {
      try {
        const raw = root.localStorage.getItem(KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && parsed.version === 1) {
            memory = Object.assign(blank(), parsed);
            memory.settings = Object.assign(blank().settings, parsed.settings || {});
            return memory;
          }
        }
      } catch (e) { /* 损坏数据按空白档案处理 */ }
    }
    memory = blank();
    return memory;
  }

  function save(d) {
    memory = d;
    d.updatedAt = Date.now();
    if (canUseStorage()) {
      try { root.localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) { /* 配额满时保留内存态 */ }
    }
    return d;
  }

  function update(fn) {
    const d = load();
    fn(d);
    return save(d);
  }

  function today() {
    const t = new Date();
    const p = n => String(n).padStart(2, '0');
    return `${t.getFullYear()}-${p(t.getMonth() + 1)}-${p(t.getDate())}`;
  }

  function bumpActivity(d, kind, n) {
    const day = today();
    if (!d.activity[day]) d.activity[day] = { steps: 0, answers: 0, runs: 0 };
    d.activity[day][kind] = (d.activity[day][kind] || 0) + (n || 1);
  }

  function visit(view) {
    update(d => {
      if (!d.visited.includes(view)) d.visited.push(view);
    });
  }

  function completeStage(courseId, stageIndex) {
    update(d => {
      const c = d.courses[courseId] || { stages: [], completed: false };
      if (!c.stages.includes(stageIndex)) c.stages.push(stageIndex);
      c.updatedAt = Date.now();
      d.courses[courseId] = c;
    });
  }

  function completeCourse(courseId) {
    update(d => {
      const c = d.courses[courseId] || { stages: [], completed: false };
      c.completed = true;
      c.stages = [0, 1, 2, 3, 4, 5];
      c.updatedAt = Date.now();
      d.courses[courseId] = c;
    });
  }

  function recordAnswer(qid, category, correct, choice) {
    update(d => {
      d.answers.push({ qid, category, correct: !!correct, choice: choice == null ? '' : String(choice), at: Date.now() });
      const idx = d.wrong.indexOf(qid);
      if (correct) { if (idx >= 0) d.wrong.splice(idx, 1); }
      else if (idx < 0) d.wrong.push(qid);
      bumpActivity(d, 'answers', 1);
    });
  }

  function recordCode(key, code) {
    update(d => { d.codes[key] = String(code); });
  }

  function recordExperiment(expId, patch) {
    update(d => {
      const e = d.experiments[expId] || { runs: 0, steps: 0, completed: false, lastCode: '', lastAt: 0 };
      Object.assign(e, patch || {});
      e.lastAt = Date.now();
      d.experiments[expId] = e;
      bumpActivity(d, 'runs', 1);
    });
  }

  function recordActivity(kind, n) {
    update(d => bumpActivity(d, kind, n));
  }

  function setSetting(key, value) {
    update(d => { d.settings[key] = value; });
  }

  /* 掌握度：课程 40% + 答题正确率 35% + 实验完成 25%，无记录即为 0 */
  function masteryDetail(totalCourses, totalExperiments) {
    const d = load();
    const tc = Math.max(1, totalCourses || 1);
    const te = Math.max(1, totalExperiments || 1);
    const doneCourses = Object.values(d.courses).filter(c => c.completed).length;
    const stagesDone = Object.values(d.courses).reduce((s, c) => s + (c.stages ? c.stages.length : 0), 0);
    const courseScore = Math.min(1, (doneCourses + Math.min(1, stagesDone / 6) * 0.15) / tc);
    const totalAns = d.answers.length;
    const rightAns = d.answers.filter(a => a.correct).length;
    const answerScore = totalAns ? rightAns / totalAns : 0;
    const doneExp = Object.values(d.experiments).filter(e => e.completed).length;
    const expScore = Math.min(1, doneExp / te);
    const overall = Math.round((courseScore * 40 + answerScore * 35 + expScore * 25));
    return {
      overall: Math.max(0, Math.min(100, overall)),
      courseScore: Math.round(courseScore * 100),
      answerScore: Math.round(answerScore * 100),
      expScore: Math.round(expScore * 100),
      doneCourses, totalCourses: tc,
      totalAns, rightAns, wrongCount: d.wrong.length,
      doneExp, totalExperiments: te,
      visited: d.visited.length,
      days: Object.keys(d.activity).length,
    };
  }

  function mastery(totalCourses, totalExperiments) {
    return masteryDetail(totalCourses, totalExperiments).overall;
  }

  function streak() {
    const d = load();
    const days = Object.keys(d.activity).sort();
    if (!days.length) return 0;
    let n = 0;
    const cur = new Date();
    for (;;) {
      const p = x => String(x).padStart(2, '0');
      const key = `${cur.getFullYear()}-${p(cur.getMonth() + 1)}-${p(cur.getDate())}`;
      if (days.includes(key)) { n++; cur.setDate(cur.getDate() - 1); }
      else break;
    }
    return n;
  }

  function reset() {
    memory = blank();
    if (canUseStorage()) {
      try { root.localStorage.removeItem(KEY); } catch (e) { /* ignore */ }
    }
    return memory;
  }

  const API = {
    KEY, blank, load, save, update, visit, completeStage, completeCourse,
    recordAnswer, recordCode, recordExperiment, recordActivity, setSetting,
    mastery, masteryDetail, streak, today, reset,
  };
  root.MLP_STORE = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
