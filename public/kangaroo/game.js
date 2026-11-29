import { lessons, sourceUrl } from './lessons.js';
import { examples } from './examples.js';
import { mathTracks } from './tracks.js';
import { icon, drawBoard } from './boards.js';
import { enterGame, record } from '../world/progress.js';

const root = document.getElementById('game');
const model = await enterGame();
const sync = '<small data-save-status aria-live="polite"></small>';
const link = (to, text, cls = '') =>
  '<a class="' + cls + '" href="' + to + '">' + text + '</a>';
const lookup = (id) => lessons.find((l) => l.id === id);
const row = (id, n) =>
  model.items.find((r) => r.branch === 'math.' + id && r.item === String(n));
const done = (id) => [0, 1, 2].filter((n) => row(id, n)?.solved).length;
const nextIndex = (id) =>
  Math.max(0, [0, 1, 2].find((n) => !row(id, n)?.solved) ?? 0);
const lessonUrl = (id) => '#lesson/' + id;
const taught = (id) => Boolean(row(id, 'lesson')?.solved);
const practiced = (id) => taught(id) || done(id) > 0;
const doubts = () =>
  model.items
    .filter((r) => r.branch.startsWith('math.') && r.review)
    .map((r) => [r.branch.slice(5), Number(r.item)])
    .filter(([id, n]) => lookup(id)?.questions[n]);
const badge = (l) =>
  '<span class="pict ' + l.color + '">' + icon(l.icon) + '</span>';
let state, round, teaching;
function fresh() {
  return {
    trail: [[0, 0]],
    marks: [],
    layer: 0,
    wrong: [],
    hint: false,
    explain: false,
    english: false,
    won: false,
  };
}
function setRoute(hash) {
  if (location.hash === hash) render();
  else location.hash = hash;
}
function map() {
  const current =
    lessons.find((l) => practiced(l.id) && done(l.id) < 3) ||
    lessons.find((l) => done(l.id) < 3);
  const n = lessons.filter((l) => done(l.id) === 3).length;
  root.innerHTML = `<section class="hero"><div><p class="kicker">MATH KANGAROO · 三、四年级</p><h1>袋鼠数学探险</h1><p>跟袋鼠一起拆解一道例题，<br>再用学到的方法解三道题。</p>
    ${current ? link(lessonUrl(current.id), (practiced(current.id) ? '继续' : '开始') + ' · ' + current.title, 'primary') : '<button class="primary" data-act="mix">开始混合挑战</button>'}</div></section>
    <div class="shelf"><b>我的探险章 <strong>${n} / ${lessons.length}</strong></b><span class="dots">${lessons.map((l) => '<i class="' + (done(l.id) === 3 ? 'lit' : '') + '"></i>').join('')}</span>${link('/?topic=math', '看我的技能树')}</div>
    ${mathTracks
      .map(
        ({ title, ids }) =>
          '<section class="trail-group"><div class="section-title"><h2>' +
          title +
          '</h2></div><div class="cards">' +
          ids
            .map((id) => {
              const l = lookup(id);
              return link(
                lessonUrl(id),
                badge(l) +
                  '<div><small>' +
                  l.en +
                  '</small><h3>' +
                  l.title +
                  '</h3><p>' +
                  l.action +
                  '</p><b>' +
                  (done(id) === 3 ? '✦ 已获探险章' : done(id) + ' / 3 题') +
                  '</b></div>',
                'card',
              );
            })
            .join('') +
          '</div></section>',
      )
      .join('')}
    <div class="practice"><button data-act="mix" ${n ? '' : 'disabled'}><b>混合挑战</b><small>${n ? '从点亮的技能中各抽一道新题，最多三道' : '点亮一个技能后开启'}</small></button><button data-act="review"><b>我的错题本 · ${doubts().length}</b><small>独立答对一次，就从本子里收起</small></button></div>`;
}
function guide() {
  root.innerHTML = `<div class="crumb">${link('#map', '返回关卡')}</div><section class="paper"><p class="kicker">FAMILY FIELD GUIDE</p><h1>家长手册</h1>
  <p>技能树参考美国 Math Kangaroo 三、四年级两套官方教案的公开主题目录。同名主题合并，从有序列举开始。几何分成面积与周长、旋转与对称、立体与积木，另有网格路线等拓展。中文讲解和闯关题由 Ian’s Learning Park 原创。</p>
  <h2>陪孩子练一关</h2><p>先一起走完一道分步例题，让孩子说说为什么这样做。接下来三道题可以分几次完成，进度跟着学习账号走。遇到困难时可以回看例题或点提示。隔天再用混合挑战练一次。</p>
  <p class="src-links"><a href="https://mathkangaroo.oasis-lms.com/Listing/Lesson-Plans-SET-A-for-Grades-3-4-14213" target="_blank" rel="noopener">官方教案 A · 主题目录</a><a href="https://mathkangaroo.oasis-lms.com/Listing/Lesson-Plans-SET-B-for-Grades-3-4-19599" target="_blank" rel="noopener">官方教案 B · 主题目录</a></p>
  <h2>从往年样题看解法</h2><div class="refs">${lessons
    .filter((l) => l.source)
    .map(
      (l) =>
        '<article>' +
        badge(l) +
        '<div><h3>' +
        l.title +
        '</h3><p>' +
        l.source[2] +
        '</p><a target="_blank" rel="noopener" href="' +
        sourceUrl(l.source[0]) +
        '">' +
        l.source[0] +
        ' 美国官方样题 · ' +
        l.source[1] +
        '</a></div></article>',
    )
    .join('')}</div>
  <p>近期样题也会把几种方法放在一起。2025 年的瓢虫照片题要记录出现次数，2026 年的动物出门题要合并几张照片里的先后线索。</p>
  <p class="src-links">${link(sourceUrl(2025), '2025 官方样题')} ${link(sourceUrl(2026), '2026 官方样题')} ${link('https://mathkangaroo.org/mks/practice/free-question-samples/', '各年样题入口')}</p></section>`;
}
function readRound() {
  try {
    return JSON.parse(
      sessionStorage.getItem('ian-math-round/' + model.profile.id),
    );
  } catch {
    return null;
  }
}
function saveRound() {
  try {
    sessionStorage.setItem(
      'ian-math-round/' + model.profile.id,
      JSON.stringify(round),
    );
  } catch {}
}
function shuffle(list) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}
function begin(mode) {
  round = {
    mode,
    queue:
      mode === 'review'
        ? doubts()
        : shuffle(
            lessons.filter((l) => done(l.id) === 3).map((l) => [l.id, 3]),
          ).slice(0, 3),
    at: 0,
    clean: 0,
  };
  saveRound();
  setRoute('#round');
}
function showExample() {
  const { lesson, at } = teaching;
  const demo = examples[lesson.id];
  const step = demo.steps[at];
  const last = at === demo.steps.length - 1;
  root.innerHTML = `<div class="crumb">${link('/?topic=math', '返回技能树')}<span>方法小课</span></div>
    <section class="paper workshop"><header class="problem-title">${badge(lesson)}<div><p class="kicker">${lesson.en}</p><h1>${lesson.title}</h1></div></header>
    <p class="takeaway">${lesson.method}</p><h2 class="example-prompt">${demo.prompt}</h2>
    <div class="example-layout"><div class="notebook example-board"><div class="mini-label">袋鼠的草稿纸</div>
      <div class="sketch-rows">${step.rows
        .map(
          (r) =>
            '<div class="sketch-row">' +
            r
              .split('｜')
              .map((cell) => '<span>' + cell + '</span>')
              .join('') +
            '</div>',
        )
        .join('')}</div></div>
    <section class="step-note" aria-live="polite"><p class="step-meter">第 ${at + 1} 步 / 共 ${demo.steps.length} 步</p><h3 tabindex="-1">${step.title}</h3><p>${step.text}</p>
    <div class="controls">${at ? '<button class="secondary" data-act="previous-step">上一步</button>' : ''}
    <button class="primary" data-act="${last ? 'start-practice' : 'next-step'}">${last ? (done(lesson.id) === 3 ? '再练一次' : '开始闯关') : '看下一步'}</button></div></section></div></section>`;
}
let current;
function canCollect() {
  return (
    current.mode === 'lesson' &&
    done(current.lesson.id) === 3 &&
    (!current.replay || current.index === 2)
  );
}
function question() {
  const { lesson: l, index, mode } = current,
    p = l.questions[index];
  const subtitle =
    mode === 'lesson'
      ? ['试用新方法', '换个情境', '独立挑战'][index]
      : mode === 'mix'
        ? '混合挑战'
        : '错题复习';
  const heading =
    mode === 'mix' && !state.won && !state.explain ? '选择你的解法' : l.title;
  const progress =
    mode === 'lesson'
      ? index + 1 + ' / 3'
      : round.at + 1 + ' / ' + round.queue.length;
  root.innerHTML = `<div class="crumb">${link('#map', '返回关卡')} ${mode === 'lesson' ? link('#learn/' + l.id + '/' + index, '回看例题') : ''}<span>${progress} 题</span>${sync}</div>
  <section class="paper problem"><header class="problem-title">${badge(l)}<div><p class="kicker">${subtitle}</p><h1>${heading}</h1></div></header>
    <div class="problem-grid"><div class="notebook"><div class="mini-label">探险草稿纸</div><div id="board">${drawBoard(p.board, state)}</div></div>
    <div><h2>${p.zh}</h2><button class="textbtn" data-act="english" aria-expanded="${state.english}"><span class="only-when-zh" lang="zh-CN" translate="no">${state.english ? '收起英文题干' : '看英文题干'}</span><span class="only-when-en" lang="en">${state.english ? 'Hide Chinese wording' : 'Show Chinese wording'}</span></button>${state.english ? '<p class="english only-when-zh" lang="en" translate="no">' + p.en + '</p><p class="english only-when-en" lang="zh-CN" translate="no">' + p.zh + '</p>' : ''}
    <div class="answers">${p.options.map((v, i) => `<button data-choice="${i}" ${state.won || state.wrong.includes(i) ? 'disabled' : ''} class="${state.won && v === p.answer ? 'good' : state.wrong.includes(i) ? 'bad' : ''}"><small>${'ABCDE'[i]}</small>${v}</button>`).join('')}</div>
    <div class="feedback" aria-live="polite">${state.won ? '✦ 答对了！' : state.wrong.length ? '再试一次。' + p.hint : ''}</div>
    ${state.won || state.explain ? '<div class="explain"><b>袋鼠的解法</b><p>' + p.reasoning + '</p><small>' + l.method + '</small></div>' : state.hint ? '<div class="explain"><b>一点提示</b><p>' + p.hint + '</p></div>' : ''}
    <div class="controls">${state.won ? '<button class="primary" data-act="next">' + (canCollect() ? '领取探险章' : '继续') + '</button>' : (!state.hint ? '<button class="secondary" data-act="hint">一点提示</button>' : '') + (!state.explain ? '<button class="textbtn" data-act="explain">跟袋鼠学解法</button>' : '')}</div></div></div></section>`;
}
function finish(title, body, action) {
  root.innerHTML =
    '<div class="crumb">' +
    link('#map', '返回关卡') +
    '</div><section class="paper result"><span class="stamp">✦</span><h1>' +
    title +
    '</h1><p>' +
    body +
    '</p><div class="controls">' +
    action +
    link('/?topic=math', '看我的技能树', 'secondary') +
    '</div></section>';
}
function render() {
  if (!model) return;
  const [page, id, raw] = location.hash.slice(1).split('/');
  current = null;
  teaching = null;
  state = fresh();
  if (page === 'guide') guide();
  else if (page === 'stamp' && lookup(id) && done(id) === 3) {
    const l = lookup(id),
      next = lessons.find((item) => done(item.id) < 3);
    finish(
      l.title + '探险章',
      l.method,
      next
        ? link(lessonUrl(next.id), '试试' + next.title, 'primary')
        : '<button class="primary" data-act="mix">混合挑战</button>',
    );
  } else if ((page === 'lesson' || page === 'learn') && lookup(id)) {
    const index = /^[0-2]$/.test(raw ?? '') ? Number(raw) : nextIndex(id);
    const lesson = lookup(id);
    if (
      page === 'learn' ||
      !practiced(id) ||
      (raw === undefined && (!taught(id) || done(id) === 3))
    ) {
      teaching = { lesson, at: 0, index: practiced(id) ? index : 0 };
      showExample();
    } else {
      current = { lesson, index, mode: 'lesson', replay: done(id) === 3 };
      question();
    }
  } else if (page === 'round' && (round ||= readRound())) {
    if (round.at >= round.queue.length)
      finish(
        round.queue.length ? '这次探险完成了' : '错题本是空的',
        round.queue.length
          ? '共练了 ' +
              round.queue.length +
              ' 题，其中 ' +
              round.clean +
              ' 题独立答对。'
          : '以后答错或看过提示的题，可以在这里再练。',
        link('#map', '选择关卡', 'primary'),
      );
    else {
      const [key, i] = round.queue[round.at];
      current = { lesson: lookup(key), index: i, mode: round.mode };
      question();
    }
  } else map();
  window.scrollTo(0, 0);
  root.focus({ preventScroll: true });
}
root.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  const a = b.dataset.act;
  if (a === 'mix' || a === 'review') {
    begin(a);
    return;
  }
  if (teaching) {
    if (a === 'start-practice') {
      const { lesson, index } = teaching;
      if (!taught(lesson.id)) record('math.' + lesson.id, 'lesson', 'solve');
      setRoute('#lesson/' + lesson.id + '/' + index);
    } else if (a === 'next-step' || a === 'previous-step') {
      teaching.at += a === 'next-step' ? 1 : -1;
      showExample();
      root.querySelector('.step-note h3').focus({ preventScroll: true });
    }
    return;
  }
  if (!current) return;
  const { lesson: l, index, mode } = current,
    p = l.questions[index];
  if (b.dataset.tool) {
    const t = b.dataset.tool;
    const [x, y] = state.trail.at(-1);
    if (t === 'right') state.trail.push([x + 1, y]);
    if (t === 'up') state.trail.push([x, y + 1]);
    if (t === 'undo' && state.trail.length > 1) state.trail.pop();
    if (t === 'layer') state.layer = Number(b.dataset.layer);
    if (t === 'mark') {
      const key = b.dataset.cell;
      state.marks = state.marks.includes(key)
        ? state.marks.filter((k) => k !== key)
        : [...state.marks, key];
    }
    document.getElementById('board').innerHTML = drawBoard(p.board, state);
    return;
  }
  if (a === 'next') {
    if (mode === 'lesson') {
      if (canCollect()) setRoute('#stamp/' + l.id);
      else
        setRoute(
          '#lesson/' + l.id + '/' + (index === 2 ? nextIndex(l.id) : index + 1),
        );
    } else {
      round.at++;
      if (!state.hint && !state.explain && !state.wrong.length) round.clean++;
      saveRound();
      render();
    }
    return;
  }
  if (a === 'english') state.english = !state.english;
  if (a === 'hint' || a === 'explain') {
    state[a] = true;
    record('math.' + l.id, index, 'miss');
  }
  if (b.dataset.choice !== undefined && !state.won) {
    const i = Number(b.dataset.choice);
    state.won = p.options[i] === p.answer;
    if (!state.won) state.wrong.push(i);
    record(
      'math.' + l.id,
      index,
      state.won
        ? state.hint || state.explain || state.wrong.length
          ? 'assist'
          : 'solve'
        : 'miss',
    );
  }
  question();
});
if (model) {
  window.addEventListener('hashchange', render);
  render();
}
