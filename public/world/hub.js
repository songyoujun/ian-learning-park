import { loadGrowth, announceAccountChange } from './progress.js';
import { themes, nodes, completed } from './trees.js';

const escape = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[
        c
      ],
  );
function safeReturn(path) {
  if (!path) return '';
  try {
    const u = new URL(path, location.origin);
    if (!u.hash) u.hash = location.hash;
    return u.origin === location.origin &&
      [
        '/alphabet',
        '/alphabet/',
        '/violin',
        '/violin/',
        '/violin/index.html',
        '/kangaroo',
        '/kangaroo/',
        '/kangaroo/index.html',
        '/',
      ].includes(u.pathname)
      ? u.pathname + u.search + u.hash
      : '';
  } catch {
    return '';
  }
}
export async function mount(el) {
  const sheet = document.createElement('link');
  sheet.rel = 'stylesheet';
  sheet.href = '/world/garden.css';
  if (!document.head.querySelector('link[href="/world/garden.css"]'))
    document.head.append(sheet);
  let data,
    mode = 'login',
    error = '',
    busy = false,
    profileError = false;
  const params = new URLSearchParams(location.search),
    topic = params.get('topic'),
    destination = safeReturn(params.get('enter'));
  function layout(body) {
    el.innerHTML = `<nav class="world-nav"><div class="w-wrap"><a href="/" class="world-brand"><span>✦</span> Ian’s Learning Park</a><div>${data ? '<span class="who" translate="no">' + escape(data.profile.avatar) + ' ' + escape(data.profile.username) + '</span><button data-cmd="logout">退出</button>' : ''}</div></div></nav><main class="w-wrap">${body}</main>`;
  }
  function card(id, t) {
    const c = completed(t, data),
      n = nodes(t).length;
    return `<a class="world-card ${t.color}" href="/?topic=${id}"><span class="w-icon">${t.mark}</span><small>${t.en}</small><h2>${t.title}</h2><p>${t.description}</p><div class="tree-meter"><i style="width:${(c / n) * 100}%"></i></div><footer><span>${c} / ${n} 个节点已点亮</span><b>打开技能树</b></footer></a>`;
  }
  function home() {
    const total = Object.values(themes).reduce(
      (sum, t) => sum + completed(t, data),
      0,
    );
    layout(
      `<header class="garden-intro"><small>IAN’S LEARNING PARK</small><h1>我的技能花园</h1><p>选一棵树继续探险。你的花园里已经点亮了 ${total} 个技能节点。</p></header><div class="world-cards">${Object.entries(
        themes,
      )
        .map(([id, t]) => card(id, t))
        .join(
          '',
        )}</div><p class="world-foot"><span class="only-when-zh" lang="zh-CN" translate="no">进度保存在 ${escape(data.profile.username)} 的学习账号中</span><span class="only-when-en" lang="en" translate="no">Progress saved to ${escape(data.profile.username)}’s account.</span></p>`,
    );
  }
  function tree() {
    const t = themes[topic],
      d = data,
      c = completed(t, d);
    const path = (s) => {
      const target = typeof s.url === 'function' ? s.url(d) : s.url;
      return target;
    };
    const available = nodes(t).filter(
      (s) => !s.requires || s.requires <= d.profile?.currentLesson,
    );
    const next =
      available.find((s) => s.count(d) > 0 && s.count(d) < s.max) ||
      available.find((s) => s.count(d) < s.max);
    let newly = [];
    if (data) {
      const key = 'ian-blooms/' + data.profile.id + '/' + topic;
      const current = nodes(t)
        .filter((s) => s.count(d) >= s.max)
        .map((s) => s.name);
      try {
        const seen = JSON.parse(localStorage.getItem(key) || '[]');
        newly = current.filter((n) => !seen.includes(n));
        localStorage.setItem(key, JSON.stringify(current));
      } catch {}
    }
    const blocks = t.tracks
      .map(
        ([name, skills]) =>
          `<section class="limb"><h3>${name}</h3><ol>${skills
            .map((s) => {
              const n = Math.min(s.max, s.count(d)),
                lit = n === s.max;
              const goal =
                data && s.requires > data.profile.currentLesson
                  ? '先完成第 ' +
                    (data.profile.currentLesson + 1) +
                    ' 课，沿主干向前练习'
                  : s.goal;
              return `<li class="${lit ? 'bloom' : n ? 'growing' : 'seed'}"><a href="${escape(path(s))}"><span class="node-glyph">${lit ? '✦' : n ? '◐' : '○'}</span><span><b>${s.name}</b><small>${goal}</small></span><em>${n} / ${s.max}</em></a></li>`;
            })
            .join('')}</ol></section>`,
      )
      .join('');
    layout(`<a class="back" href="/">返回主题花园</a><header class="tree-intro ${t.color}"><span class="w-icon">${t.mark}</span><div><small>${t.en} · 技能树</small><h1>${t.title}</h1><p>${t.description}</p></div><b>${c} / ${nodes(t).length} 已点亮</b></header>
    ${data && newly.length ? '<p class="new-bloom" role="status">✦　点亮了「' + newly.join('」「') + '」！</p>' : ''}
    ${next ? '<div class="next-skill"><b>下一个小目标</b><a href="' + escape(path(next)) + '">' + next.name + ' · ' + next.goal + '</a></div>' : ''}
    ${topic === 'math' ? '<div class="math-home-links"><a href="' + escape(path({ url: '/kangaroo/index.html#map' })) + '">探险地图与错题本</a><a href="' + escape(path({ url: '/kangaroo/index.html#guide' })) + '">家长手册与历年样题</a></div>' : ''}
    <div class="tree-sheet"><div class="root-node">✦　${t.title}的技能树</div><div class="limbs" style="--limbs:${t.tracks.length}">${blocks}</div></div><p class="world-foot">点选节点进入练习。空心是待探索，半圆是正在练，星星是已点亮。</p>`);
  }
  function login() {
    const reg = mode === 'register';
    layout(`<section class="auth-box"><div class="auth-star">✦</div><h1>${reg ? '种下我的技能树' : '欢迎回到 Ian’s Learning Park'}</h1><p>登录后即可开始学习。已有字母账号可以使用原来的昵称和 PIN。</p><div class="auth-tabs"><button data-cmd="login" aria-pressed="${!reg}">登录</button><button data-cmd="register" aria-pressed="${reg}">创建账号</button></div>
      <form><label>学习昵称<input name="username" autocomplete="username" minlength="2" maxlength="16" required placeholder="2 至 16 个字"></label><label>${reg ? '设置 4 位数字 PIN' : 'PIN 或原密码'}<input name="password" type="password" autocomplete="${reg ? 'new' : 'current'}-password" ${reg ? 'inputmode="numeric" pattern="[0-9]{4}" maxlength="4"' : 'maxlength="64"'} required></label>${reg ? '<label>再输入一次 PIN<input name="confirm" type="password" inputmode="numeric" pattern="[0-9]{4}" maxlength="4" autocomplete="new-password" required></label>' : ''}
      <p class="w-error" role="status">${escape(error)}</p><button class="w-cta" type="submit">${reg ? '创建学习档案' : '登录并继续'}</button></form><a class="back" href="/admin">请家长帮忙重置 PIN</a></section>`);
  }
  function show() {
    if (profileError)
      layout(
        '<section class="auth-box"><h1>暂时读不到学习档案</h1><p>请检查连接，然后重新打开。</p><button class="w-cta" data-cmd="retry">重新连接</button></section>',
      );
    else if (!data) login();
    else if (themes[topic] && Object.hasOwn(themes, topic)) tree();
    else home();
  }
  async function restore() {
    try {
      data = await loadGrowth();
      profileError = false;
      if (
        data &&
        destination &&
        destination !== '/' &&
        destination !== location.pathname + location.search
      ) {
        location.replace(destination);
        return;
      }
    } catch {
      profileError = true;
    }
    show();
  }
  el.onclick = async (e) => {
    const b = e.target.closest('[data-cmd]');
    if (!b || busy) return;
    const cmd = b.dataset.cmd;
    if (cmd === 'retry') {
      await restore();
      return;
    }
    if (cmd === 'logout') {
      busy = true;
      try {
        const r = await fetch('/api/profile', { method: 'DELETE' });
        if (!r.ok) throw Error();
        announceAccountChange();
        location.replace('/');
      } catch {
        b.textContent = '重试退出';
        busy = false;
      }
      return;
    }
    mode = cmd;
    error = '';
    show();
  };
  el.onsubmit = async (e) => {
    e.preventDefault();
    if (busy) return;
    busy = true;
    const form = e.target,
      fields = new FormData(form),
      msg = form.querySelector('[role=status]'),
      submit = form.querySelector('[type=submit]');
    try {
      if (
        mode === 'register' &&
        fields.get('password') !== fields.get('confirm')
      )
        throw Error('两次输入的 PIN 不一致。');
      submit.disabled = true;
      const r = await fetch('/api/profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: mode,
          username: fields.get('username'),
          password: fields.get('password'),
        }),
      });
      const result = await r.json();
      if (!r.ok) throw Error(result.error || '登录失败，请重试。');
      announceAccountChange();
      if (destination) {
        location.replace(destination);
        return;
      }
      await restore();
    } catch (err) {
      msg.textContent = err.message || '连接失败，请重试。';
    } finally {
      busy = false;
      submit.disabled = false;
    }
  };
  await restore();
}
