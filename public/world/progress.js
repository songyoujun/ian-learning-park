// Records in transit are scoped to the originating profile, including across tabs.
let model,
  syncing,
  lastTime = 0;
const prefix = (id) => 'ian-growth/v1/' + id + '/';
const memory = new Map();
function pending(id) {
  const all = new Map(memory);
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k?.startsWith(prefix(id)))
        all.set(k, JSON.parse(localStorage.getItem(k)));
    }
  } catch {}
  return [...all]
    .filter(([, v]) => v.owner === id)
    .sort((a, b) => a[1].stamp.localeCompare(b[1].stamp));
}
function status(msg) {
  document.querySelectorAll('[data-save-status]').forEach((el) => {
    el.textContent = msg;
  });
}
function apply(e) {
  let row = model.items.find((r) => r.branch === e.branch && r.item === e.item);
  if (!row) {
    row = {
      branch: e.branch,
      item: e.item,
      solved: 0,
      independent: 0,
      review: 0,
      stamp: '',
    };
    model.items.push(row);
  }
  if (e.outcome !== 'miss') row.solved = 1;
  if (e.outcome === 'solve') row.independent = 1;
  if (row.stamp <= e.stamp) {
    row.stamp = e.stamp;
    row.review = +(e.outcome !== 'solve');
  }
}
export async function flush() {
  if (syncing || !model) return syncing;
  const owner = model.profile.id;
  syncing = (async () => {
    while (true) {
      const next = pending(owner)[0];
      if (!next) break;
      const [key, e] = next;
      try {
        const r = await fetch('/api/growth', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(e),
          keepalive: true,
        });
        if (!r.ok) {
          status(
            r.status === 401 || r.status === 409
              ? '请用原账号登录以同步'
              : '进度待同步',
          );
          return;
        }
        memory.delete(key);
        try {
          localStorage.removeItem(key);
        } catch {}
      } catch {
        status('进度待同步');
        return;
      }
    }
    status('已同步');
  })().finally(() => {
    syncing = null;
  });
  return syncing;
}
export function record(branch, item, outcome) {
  if (!model) return;
  lastTime = Math.max(Date.now(), lastTime + 1);
  const stamp = lastTime + '-' + crypto.randomUUID();
  const e = {
    owner: model.profile.id,
    branch,
    item: String(item),
    outcome,
    stamp,
  };
  const key = prefix(e.owner) + stamp;
  memory.set(key, e);
  try {
    localStorage.setItem(key, JSON.stringify(e));
  } catch {}
  apply(e);
  status('正在保存');
  void flush();
}

export async function loadGrowth() {
  const r = await fetch('/api/growth', { cache: 'no-store' });
  if (r.status === 401) {
    model = null;
    return null;
  }
  if (!r.ok) throw Error('暂时读不到学习记录，请重试。');
  model = await r.json();
  pending(model.profile.id).forEach(([, e]) => apply(e));
  void flush();
  return model;
}
export function signInUrl() {
  return (
    '/?enter=' +
    encodeURIComponent(location.pathname + location.search + location.hash)
  );
}
export async function enterGame() {
  try {
    const data = await loadGrowth();
    if (data) return data;
    location.replace(signInUrl());
  } catch {
    const main = document.createElement('p');
    main.style.cssText = 'padding:2rem;text-align:center;font:18px system-ui';
    main.append('暂时读不到学习记录。 ');
    const retry = document.createElement('button');
    retry.textContent = '重新连接';
    retry.onclick = () => location.reload();
    main.append(retry);
    const controls = document.querySelector('[data-language-host]');
    document.body.replaceChildren(...(controls ? [controls, main] : [main]));
    document.body.hidden = false;
  }
  return null;
}
if (typeof window !== 'undefined')
  window.addEventListener('online', () => void flush());
if (typeof window !== 'undefined')
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) location.reload();
  });
if (typeof window !== 'undefined')
  window.addEventListener('focus', () => void flush());
export function bindProfile(id) {
  model = { profile: { id }, items: [] };
  void flush();
}
export function announceAccountChange() {
  try {
    localStorage.setItem('ian-account-change', crypto.randomUUID());
  } catch {}
}
if (typeof window !== 'undefined')
  window.addEventListener('storage', (e) => {
    if (e.key === 'ian-account-change') location.reload();
  });
