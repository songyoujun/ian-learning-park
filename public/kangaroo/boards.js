const icons = {
  pattern:
    '<circle cx="8" cy="11" r="4"/><path d="m21 7 5 8H16zM5 22h8v8H5z"/><circle cx="22" cy="26" r="4"/>',
  reverse:
    '<path d="m12 10-7 6 7 6M6 16h13a6 6 0 0 0 0-12M24 24l4 4-4 4m-9-4h12"/>',
  logic:
    '<rect x="4" y="5" width="11" height="11" rx="2"/><rect x="17" y="18" width="11" height="11" rx="2"/><path d="m6 10 2 2 4-4m7 15 2 2 4-4M20 9h6m-18 14h5"/>',
  paths:
    '<path d="M5 27h8V17h7V8h7"/><circle cx="5" cy="27" r="2"/><path d="M25 5v7m0-7h5l-2 2 2 2h-5"/>',
  count:
    '<path d="m5 6 9 9m0 0 10-9m-10 9 10 10M14 15v12"/><circle cx="5" cy="6" r="2"/><circle cx="25" cy="5" r="2"/><circle cx="25" cy="26" r="2"/><circle cx="14" cy="28" r="2"/>',
  turns: '<path d="M4 14a12 12 0 0 1 21-6l2 3m0-7v8h-8M8 22l5-6 5 10z"/>',
  blocks: '<path d="m4 11 11-6 12 6v13l-12 7-11-7zm0 0 11 7 12-7m-12 7v13"/>',
  shapes: '<path d="M5 6h12v11h11v11H5zM6 17h11m0 0v10" />',
  measure: '<path d="m4 24 20-20 6 6-20 20zM19 9l3 3m-8 2 2 2m-7 3 3 3"/>',
};
export function icon(key) {
  return (
    '<svg aria-hidden="true" viewBox="0 0 34 34" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">' +
    icons[key] +
    '</svg>'
  );
}
function svg(label, view, body) {
  return (
    '<svg class="drawing" role="img" aria-label="' +
    label +
    '" viewBox="' +
    view +
    '" xmlns="http://www.w3.org/2000/svg">' +
    body +
    '</svg>'
  );
}
function routeDiagram(b, trail) {
  const point = ([x, y]) => [45 + x * 60, 26 + (b.h - y) * 56];
  const line = (a, z) => {
    const [x, y] = point(a),
      [u, v] = point(z);
    return `<path d="M${x} ${y}L${u} ${v}"/>`;
  };
  let lines = '',
    nodes = '';
  for (let x = 0; x <= b.w; x++)
    for (let y = 0; y <= b.h; y++) {
      const [px, py] = point([x, y]);
      if (x < b.w) lines += line([x, y], [x + 1, y]);
      if (y < b.h) lines += line([x, y], [x, y + 1]);
      const blocked = b.blocked.some(([a, c]) => a === x && c === y);
      nodes += blocked
        ? `<circle cx="${px}" cy="${py}" r="10" fill="#ffdfc4"/><path d="m${px - 5} ${py - 5} 10 10m0 -10 -10 10" stroke="#9a442d" stroke-width="3"/>`
        : `<circle cx="${px}" cy="${py}" r="4.6" fill="#357666"/>`;
    }
  const track = trail.map((p) => point(p).join(',')).join(' ');
  const [ex, ey] = point([b.w, b.h]);
  const [sx, sy] = point([0, 0]);
  return svg(
    '起点在左下，营地在右上。' +
      b.w +
      ' 列、' +
      b.h +
      ' 行方格。' +
      (b.blocked.length ? '中心路口封闭。' : ''),
    '0 0 ' + (b.w * 60 + 95) + ' ' + (b.h * 56 + 58),
    `<g stroke="#a5c6b5" stroke-width="5">${lines}</g><polyline points="${track}" fill="none" stroke="#e59437" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>${nodes}<g font-size="16" font-weight="700" fill="#184c3e"><text x="${sx - 28}" y="${sy + 6}">起</text><text x="${ex + 13}" y="${ey + 6}">营</text></g>`,
  );
}
export function drawBoard(b, state) {
  if (b.type === 'table') {
    const cells = (values, tag) =>
      values.map((v) => '<' + tag + '>' + v + '</' + tag + '>').join('');
    return (
      '<table class="clue-table"><thead><tr>' +
      cells(b.head, 'th') +
      '</tr></thead><tbody>' +
      b.rows.map((r) => '<tr>' + cells(r, 'td') + '</tr>').join('') +
      '</tbody></table>'
    );
  }
  if (b.type === 'tiles')
    return (
      '<div class="tiles">' +
      b.items.map((t) => '<span>' + t + '</span>').join('') +
      '</div>'
    );
  if (b.type === 'route') {
    const trail = state.trail,
      [x, y] = trail.at(-1);
    const noStep = (a, c) =>
      a > b.w || c > b.h || b.blocked.some((p) => p[0] === a && p[1] === c);
    return (
      routeDiagram(b, trail) +
      '<div class="tools"><button data-tool="right" ' +
      (noStep(x + 1, y) ? 'disabled' : '') +
      '>向右走</button><button data-tool="up" ' +
      (noStep(x, y + 1) ? 'disabled' : '') +
      '>向上走</button><button data-tool="undo" ' +
      (trail.length === 1 ? 'disabled' : '') +
      '>退一步</button></div>'
    );
  }
  if (b.type === 'grid') {
    const cells = b.rows
      .flatMap((row, r) =>
        [...row].map((c, i) =>
          c === '1'
            ? '<button type="button" class="cell on" data-tool="mark" data-cell="' +
              r +
              '-' +
              i +
              '" aria-label="第 ' +
              (r + 1) +
              ' 排第 ' +
              (i + 1) +
              ' 格" aria-pressed="' +
              state.marks.includes(r + '-' + i) +
              '">' +
              (state.marks.includes(r + '-' + i) ? '✓' : '•') +
              '</button>'
            : '<span class="cell"></span>',
        ),
      )
      .join('');
    return (
      '<div class="squaregrid" style="--cols:' +
      b.rows[0].length +
      '" role="group" aria-label="' +
      b.description +
      '">' +
      cells +
      '</div><small>点绿格做记号，再点一次可擦掉</small>'
    );
  }
  if (b.type === 'blocks') {
    const active = state.layer;
    const choices = [
      0,
      ...Array.from({ length: Math.max(...b.rows.flat()) }, (_, i) => i + 1),
    ];
    const cells = b.rows
      .flat()
      .map(
        (n) =>
          '<span class="cell ' +
          ((active ? n >= active : n > 0) ? 'on' : '') +
          '">' +
          (active ? (n >= active ? '■' : '·') : n) +
          '</span>',
      )
      .join('');
    return (
      '<div class="squaregrid" style="--cols:' +
      b.rows[0].length +
      '">' +
      cells +
      '</div><small>鸟瞰图 · 图的下边是正面</small><div class="tools">' +
      choices
        .map(
          (n) =>
            '<button data-tool="layer" data-layer="' +
            n +
            '" aria-pressed="' +
            (n === active) +
            '">' +
            (n ? '第 ' + n + ' 层' : '看高度') +
            '</button>',
        )
        .join('') +
      '</div>'
    );
  }
  if (b.type === 'mirror') {
    return (
      '<div class="mirror-grid" role="img" aria-label="两排四列格子，左上角有星，折线在中间">' +
      ['★', '', '', '', '', '', '', '']
        .map((t) => '<span>' + t + '</span>')
        .join('') +
      '</div>'
    );
  }
  if (b.type === 'ruler') {
    const marks = Array.from(
      { length: 11 },
      (_, i) =>
        `<path d="M${26 + i * 24} 44v11" stroke="#395747" stroke-width="2"/><text x="${26 + i * 24}" y="75" text-anchor="middle" fill="#254437" font-size="15">${i}</text>`,
    ).join('');
    return svg(
      '尺子从 0 到 10，线段从 ' + b.a + ' 到 ' + b.b,
      '0 0 292 94',
      `<rect x="7" y="43" width="277" height="41" rx="6" fill="#f2d995"/>${marks}<path d="M${26 + b.a * 24} 24H${26 + b.b * 24}" stroke="#297b61" stroke-width="6"/><g fill="#214a39"><circle cx="${26 + b.a * 24}" cy="24" r="5"/><circle cx="${26 + b.b * 24}" cy="24" r="5"/></g>`,
    );
  }
  if (b.type === 'clock') {
    const point = (deg, len) => {
      const a = ((deg - 90) * Math.PI) / 180;
      return [72 + Math.cos(a) * len, 72 + Math.sin(a) * len];
    };
    const nums = Array.from({ length: 12 }, (_, i) => {
      const [x, y] = point((i + 1) * 30, 46);
      return `<text x="${x}" y="${y + 5}" text-anchor="middle" font-size="13" fill="#285446">${i + 1}</text>`;
    }).join('');
    const hand = (deg, len, width, color) => {
      const [x, y] = point(deg, len);
      return `<path d="M72 72L${x} ${y}" stroke="${color}" stroke-width="${width}" stroke-linecap="round"/>`;
    };
    return svg(
      b.h + ' 点 ' + b.m + ' 分',
      '0 0 144 144',
      '<circle cx="72" cy="72" r="61" fill="#fff9e7" stroke="#5b8976" stroke-width="3"/>' +
        nums +
        hand(b.h * 30 + b.m / 2, 26, 5, '#234d41') +
        hand(b.m * 6, 38, 3, '#a95531') +
        '<circle cx="72" cy="72" r="4" fill="#234d41"/>',
    );
  }
  return svg(
    '两条彩带在中间有 3 厘米重叠',
    '0 0 280 112',
    '<rect x="20" y="29" width="160" height="18" rx="4" fill="#79bba4"/><rect x="120" y="48" width="140" height="18" rx="4" fill="#e5ae55"/><path d="M120 21v58m60-58v58" stroke="#555" stroke-dasharray="3 3"/><g fill="#203e34" font-size="14" text-anchor="middle"><text x="65" y="22">8 cm</text><text x="222" y="85">7 cm</text><text x="150" y="96">3 cm</text></g>',
  );
}
