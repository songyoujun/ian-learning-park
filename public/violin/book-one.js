const catalog =
  'https://search.makemusic.com/p/suzuki-violin-school-vol-1-international-edition-27514/interactive';
const twinklePdf =
  'https://stringschool.duke.edu/sites/stringschool.duke.edu/files/documents/Twinkle%20Variations.pdf';
const songs = [
  [
    '小星星变奏曲',
    'Twinkle, Twinkle, Little Star Variations',
    'pdf',
    twinklePdf,
  ],
  ['轻舟荡漾', 'Lightly Row', 'slice', 'BJ2Dc'],
  ['风之歌', 'Song of the Wind', 'slice', 'bK2Dc'],
  ['告诉罗迪阿姨', 'Go Tell Aunt Rhody', 'slice', 'sK2Dc'],
  ['来吧，小朋友', 'O Come, Little Children', 'slice', 'qh2Dc'],
  ['五月之歌', 'May Song', 'slice', 'xh2Dc'],
  ['很久很久以前', 'Long, Long Ago', 'slice', '5h2Dc'],
  ['快板', 'Allegro', 'slice', '9m2Dc'],
  ['无穷动', 'Perpetual Motion', 'slice', 'YYCDc'],
  ['小快板', 'Allegretto', 'video', 'DWTE0MCqCT8'],
  ['小行板', 'Andantino', 'video', '2kC-d7YkmaY'],
  ['练习曲', 'Etude', 'video', '5TcXu7yfH4U'],
  ['第一小步舞曲', 'Minuet No. 1', 'video', '_Q1ie2EtXtU'],
  ['第二小步舞曲', 'Minuet No. 2', 'video', 'Pqx1UxrP1ZM'],
  ['第三小步舞曲', 'Minuet No. 3', 'video', 'ngO7T2eodtI'],
  ['快乐的农夫', 'The Happy Farmer', 'video', 'WbCxp6Ia1BE'],
  ['加沃特舞曲', 'Gavotte', 'video', 'S3y4Q3y3dhM'],
];

const parts = ['主题', '变奏 A', '变奏 B', '变奏 C', '变奏 D', '变奏 E'];
const pagePositions = [
  [2, 52],
  [1, 0],
  [1, 53],
  [1, 72],
  [2, 0],
  [2, 23],
];
const partsCatalog = [
  'Twinkle Twinkle Theme',
  ...'ABCDE'.split('').map((letter) => 'Twinkle Twinkle Variation ' + letter),
];
const navigation = document.getElementById('book-songs');
const reader = document.getElementById('book-reader');
const english = () => document.documentElement.lang === 'en';
const label = (zh, en) => (english() ? en : zh);
const element = (type, className, value) => {
  const node = document.createElement(type);
  if (className) node.className = className;
  if (value) node.textContent = value;
  return node;
};
function externalLink(title, href) {
  const link = element('a', '', title);
  link.href = href;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  return link;
}

let songIndex = 0;
let partIndex = 0;
let readerVisible = false;
function readLocation() {
  const url = new URL(location.href);
  const requested = Number(url.searchParams.get('song'));
  songIndex =
    Number.isInteger(requested) && requested >= 1 && requested <= songs.length
      ? requested - 1
      : 0;
  const part = url.searchParams.get('part') || '';
  partIndex =
    songIndex === 0 && /^[A-E]$/.test(part) ? part.charCodeAt(0) - 64 : 0;
}
function choose(index, part = 0) {
  const url = new URL(location.href);
  url.hash = 'suzuki-1';
  url.searchParams.set('song', String(index + 1));
  if (index === 0 && part > 0) url.searchParams.set('part', 'ABCDE'[part - 1]);
  else url.searchParams.delete('part');
  if (url.href !== location.href) history.pushState(null, '', url);
  songIndex = index;
  partIndex = part;
  readerVisible = true;
  render();
  if (section.getBoundingClientRect().top < 0)
    section.scrollIntoView({ block: 'start' });
}
function renderLesson() {
  const box = element('details', 'book-reader-lesson');
  box.open = true;
  box.append(
    element(
      'summary',
      '',
      label(
        '读谱示例 · 三个升号在哪里？',
        'Reading the score · Where do the three sharps go?',
      ),
    ),
  );
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 560 132');
  svg.setAttribute('role', 'img');
  svg.setAttribute(
    'aria-label',
    label(
      'A 大调《小星星》前两小节，调号依次为升 Fa、升 Do、升 Sol。',
      'Twinkle in A major, opening two bars. The key signature has F sharp, C sharp and G sharp.',
    ),
  );
  const positions = [44, 62, 38];
  const noteNames = ['La', 'La', 'Mi', 'Mi', '♯Fa', '♯Fa', 'Mi'];
  // E4 is the bottom line, y=92. Adjacent staff steps are six units apart.
  const notes = [74, 74, 50, 50, 44, 44, 50]
    .map((y, i) => {
      const x = [174, 219, 264, 309, 373, 418, 465][i],
        down = y <= 68;
      const stemX = x + (down ? -6.4 : 6.4);
      return (
        '<ellipse cx="' +
        x +
        '" cy="' +
        y +
        '" rx="7" ry="4.8" transform="rotate(-18 ' +
        x +
        ' ' +
        y +
        ')" fill="' +
        (i === 6 ? 'white' : '#39334a') +
        '" stroke="#39334a" stroke-width="1.6"/><path d="M' +
        stemX +
        ' ' +
        y +
        'v' +
        (down ? '29' : '-29') +
        '" stroke="#39334a" stroke-width="1.6"/><text x="' +
        x +
        '" y="119" text-anchor="middle" font-size="13">' +
        noteNames[i] +
        '</text>'
      );
    })
    .join('');
  const staff = [44, 56, 68, 80, 92]
    .map((y) => '<path d="M8 ' + y + 'H548" stroke="#837c90"/>')
    .join('');
  const sharps = positions
    .map((y, i) => {
      const x = 64 + 19 * i;
      return (
        '<g data-sharp="' +
        i +
        '" transform="translate(' +
        x +
        ' ' +
        y +
        ')"><circle r="14" fill="#e7dfff" opacity="0"/><path d="M-3 -10V10 M3 -12V8" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M-7 -2l14 -4v3l-14 4z M-7 4l14 -4v3l-14 4z" fill="currentColor"/></g>'
      );
    })
    .join('');
  svg.innerHTML =
    staff +
    '<text x="12" y="91" font-size="62" font-family="Apple Symbols,Segoe UI Symbol,serif">𝄞</text>' +
    sharps +
    '<g font-family="serif" font-size="23" font-weight="bold"><text x="128" y="68">4</text><text x="128" y="88">4</text></g>' +
    notes +
    '<path d="M341 44v48 M529 44v48" stroke="#39334a"/>';
  const controls = element('div', 'book-parts');
  const text = element('p');
  const descriptions = [
    label(
      '升 fa 在第五条线。第二小节前两个音就在这条线上，所以两个都拉升 fa，用 E 弦一指。',
      'F sharp is on line five. The first two notes of bar two sit on that line. Play both with first finger on the E string.',
    ),
    label(
      '升 do 在第三个间，从下往上数。后面遇到 do，即使音符旁边没有再写升号，也按升 do 拉。',
      'C sharp sits in the third space from the bottom. When C appears later, play it sharp unless an accidental changes it.',
    ),
    label(
      '升 sol 在第五条线正上方的间。开头这两小节没有 sol，调号仍然写出整首曲子默认升的三个音。',
      'G sharp occupies the space above the top line. These two bars contain no G, but the signature still lists all three sharps.',
    ),
  ];
  const buttons = [
    label('升 fa', 'F♯'),
    label('升 do', 'C♯'),
    label('升 sol', 'G♯'),
  ].map((title, i) => {
    const button = element('button', '', title);
    button.type = 'button';
    button.onclick = () => highlight(i);
    controls.append(button);
    return button;
  });
  function highlight(index) {
    svg.querySelectorAll('[data-sharp]').forEach((g, i) => {
      g.querySelector('circle').setAttribute(
        'opacity',
        i === index ? '1' : '0',
      );
      g.setAttribute('color', i === index ? '#6045a9' : '#39334a');
    });
    buttons.forEach((b, i) =>
      b.setAttribute('aria-pressed', String(i === index)),
    );
    text.textContent = descriptions[index];
  }
  highlight(0);
  box.append(svg, controls, text);
  return box;
}
function render() {
  const [zh, en, type, source] = songs[songIndex];
  navigation.querySelectorAll('button').forEach((button, i) => {
    button.textContent = i + 1 + '. ' + label(songs[i][0], songs[i][1]);
    button.setAttribute('aria-current', String(i === songIndex));
  });
  reader.replaceChildren();
  reader.append(element('h3', '', label(zh, en)));
  if (!english()) reader.append(element('p', 'book-english', en));
  let src, full, credit, description;
  if (type === 'pdf') {
    const partsRow = element('div', 'book-parts');
    parts.forEach((name, i) => {
      const button = element(
        'button',
        '',
        label(name, i ? 'Variation ' + 'ABCDE'[i - 1] : 'Theme'),
      );
      button.type = 'button';
      button.setAttribute('aria-pressed', String(partIndex === i));
      button.onclick = () => {
        choose(0, i);
        reader
          .querySelectorAll('.book-parts')[0]
          .children[i].focus({ preventScroll: true });
      };
      partsRow.append(button);
    });
    reader.append(partsRow);
    if (partIndex === 0) reader.append(renderLesson());
    const [page, top] = pagePositions[partIndex];
    // Document page and vertical offset, in PDF points, in the public two-page handout.
    src =
      source +
      '#page=' +
      page +
      '&view=FitH,' +
      Math.round(792 * (1 - top / 100));
    full = src;
    credit = 'Duke University String School';
    description = label(
      '教学谱第 ' +
        page +
        ' 页，找「' +
        (partIndex ? 'ABCDE'[partIndex - 1] : 'Theme') +
        '」段。',
      'Handout page ' +
        page +
        ' · Find the section marked ' +
        (partIndex ? 'ABCDE'[partIndex - 1] : 'Theme') +
        '.',
    );
  } else if (type === 'slice') {
    full = 'https://www.soundslice.com/slices/' + source + '/';
    src = full + 'embed-channelpost/';
    credit = 'NYC Violin Studio · Soundslice';
    description = label(
      '按播放可跟着五线谱练习。点播放器里的「View full version」可放大读谱。',
      'Press play to follow the notation. Choose “View full version” in the player for a larger score.',
    );
  } else {
    src = 'https://www.youtube-nocookie.com/embed/' + source + '?rel=0';
    full = 'https://www.youtube.com/watch?v=' + source;
    credit = 'YouTube';
    description = label(
      '播放后可看同步五线谱。想停下来认音，暂停在要读的那一小节。',
      'Play to see the synchronized notation. Pause on a measure to study its notes.',
    );
  }
  reader.append(element('p', 'book-tip', description));
  const frame = element('iframe', 'book-frame ' + type);
  frame.title = label(zh, en) + ' · ' + label('曲谱', 'Score');
  frame.referrerPolicy = 'strict-origin-when-cross-origin';
  frame.allow = 'fullscreen; encrypted-media; picture-in-picture';
  frame.allowFullscreen = true;
  if (readerVisible) frame.src = src;
  else frame.dataset.pending = src;
  reader.append(frame, element('p', 'book-source', credit));
  const actions = element('div', 'book-actions');
  const catalogTrack = (songIndex === 0 ? partsCatalog[partIndex] : en) + ' -';
  actions.append(
    externalLink(label('在新窗口看谱', 'Open score in a new window'), full),
    externalLink(
      label('出版社曲库 · 正版电子谱', 'Publisher’s digital edition'),
      catalog + '#:~:text=' + encodeURIComponent(catalogTrack),
    ),
  );
  reader.append(actions);
}
songs.forEach((song, i) => {
  const button = element('button');
  button.type = 'button';
  button.onclick = () => choose(i);
  navigation.append(button);
});
function restore() {
  readLocation();
  if (location.hash === '#suzuki-1') readerVisible = true;
  render();
}
window.addEventListener('popstate', restore);
new MutationObserver(render).observe(document.documentElement, {
  attributes: true,
  attributeFilter: ['lang'],
});
const section = document.getElementById('suzuki-1');
new IntersectionObserver((entries, observer) => {
  if (!entries.some((e) => e.isIntersecting)) return;
  readerVisible = true;
  const frame = reader.querySelector('iframe[data-pending]');
  if (frame) {
    frame.src = frame.dataset.pending;
    delete frame.dataset.pending;
  }
  observer.disconnect();
}).observe(section);
restore();
if (
  location.hash === '#suzuki-1' ||
  (!location.hash && new URL(location.href).searchParams.has('song'))
)
  section.scrollIntoView();
