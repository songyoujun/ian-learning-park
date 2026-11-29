const key = 'ian-park-language';
const selectors =
  'script, style, noscript, textarea, [contenteditable="true"], [translate="no"], [data-language-host]';
const attributes = [
  'aria-label',
  'aria-description',
  'title',
  'alt',
  'placeholder',
];
const textMemory = new WeakMap();
const attributeMemory = new WeakMap();
let selected, translate, loading;
const preferred = () => {
  try {
    return (
      localStorage.getItem(key) ||
      (document.cookie.includes('park_language=en') ? 'en' : 'zh')
    );
  } catch {
    return document.cookie.includes('park_language=en') ? 'en' : 'zh';
  }
};
function renderValue(current, memory) {
  const source = memory?.rendered === current ? memory.source : current;
  const rendered = selected === 'en' && translate ? translate(source) : source;
  return { source, rendered };
}
function applyText(node) {
  if (!node.parentElement || node.parentElement.closest(selectors)) return;
  const saved = textMemory.get(node);
  if (!saved && !/[\u3400-\u9fff、｜？]/u.test(node.data)) return;
  const pair = renderValue(node.data, saved);
  textMemory.set(node, pair);
  if (node.data !== pair.rendered) node.data = pair.rendered;
}
function applyAttributes(el) {
  let values = attributeMemory.get(el);
  for (const name of attributes) {
    const current = el.getAttribute(name);
    if (current === null) {
      values?.delete(name);
      continue;
    }
    const old = values?.get(name);
    if (!old && !/[\u3400-\u9fff、｜？]/u.test(current)) continue;
    const pair = renderValue(current, old);
    if (!values) attributeMemory.set(el, (values = new Map()));
    values.set(name, pair);
    if (current !== pair.rendered) el.setAttribute(name, pair.rendered);
  }
}
function visit(node) {
  if (node.nodeType === Node.TEXT_NODE) {
    applyText(node);
    return;
  }
  if (node.nodeType !== Node.ELEMENT_NODE || node.closest(selectors)) return;
  applyAttributes(node);
  if (node.matches('time[data-local-date]')) {
    const date = new Date(node.dateTime);
    const value = Number.isNaN(date.getTime())
      ? ''
      : date.toLocaleString(selected === 'en' ? 'en-US' : 'zh-CN');
    if (value && node.textContent !== value) node.textContent = value;
    return;
  }
  for (const child of node.childNodes) visit(child);
}
function drawControls() {
  for (const host of document.querySelectorAll('[data-language-host]')) {
    if (!host.firstElementChild) {
      host.innerHTML =
        '<div class="park-language-inner"><div class="park-language-options" role="group" aria-label="Language / 语言"><button type="button" data-language="zh" lang="zh-CN">中文</button><button type="button" data-language="en" lang="en">English</button></div></div>';
    }
    for (const b of host.querySelectorAll('button')) {
      const val = String(b.dataset.language === selected);
      if (b.getAttribute('aria-pressed') !== val)
        b.setAttribute('aria-pressed', val);
    }
  }
}
let observer;
function paint() {
  observer.disconnect();
  try {
    drawControls();
    document.documentElement.lang = selected === 'en' ? 'en' : 'zh-CN';
    visit(document.documentElement);
  } finally {
    observer.observe(document.documentElement, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: attributes,
    });
  }
}
observer = new MutationObserver((changes) => {
  for (const change of changes) {
    if (change.type === 'attributes') {
      if (!change.target.closest(selectors)) applyAttributes(change.target);
    } else if (change.type === 'characterData') {
      applyText(change.target);
    } else {
      for (const node of change.addedNodes) {
        if (
          node.nodeType === Node.ELEMENT_NODE &&
          (node.matches('[data-language-host]') ||
            node.querySelector('[data-language-host]'))
        )
          drawControls();
        visit(node);
      }
    }
  }
});
async function select(value, persist) {
  selected = value === 'en' ? 'en' : 'zh';
  if (persist) {
    try {
      localStorage.setItem(key, selected);
    } catch {}
    document.cookie =
      'park_language=' + selected + '; Path=/; Max-Age=31536000; SameSite=Lax';
  }
  if (selected === 'en' && !translate) {
    try {
      loading ??= import('./catalog.js');
      translate = (await loading).english;
    } catch {
      loading = undefined;
      selected = 'zh';
      paint();
      for (const host of document.querySelectorAll('[data-language-host]')) {
        let note = host.querySelector('[role=status]');
        if (!note) {
          note = document.createElement('small');
          note.setAttribute('role', 'status');
          host.prepend(note);
        }
        note.textContent = 'English could not load. Select English to retry.';
      }
      return;
    }
  }
  document
    .querySelectorAll('[data-language-host] > [role=status]')
    .forEach((el) => el.remove());
  paint();
}
// Pointer users can switch while typing without moving the caret out of the game.
document.addEventListener('pointerdown', (e) => {
  if (e.target.closest?.('[data-language-host] [data-language]'))
    e.preventDefault();
});
document.addEventListener('click', (e) => {
  const button = e.target.closest?.('[data-language-host] [data-language]');
  if (button) void select(button.dataset.language, true);
});
window.addEventListener('storage', (e) => {
  if (e.key === key) void select(preferred(), false);
});
window.addEventListener('park-language-mount', drawControls);
drawControls();
void select(preferred(), false);
