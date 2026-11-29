import { mathTracks } from '../kangaroo/tracks.js';
import { lessons } from '../kangaroo/lessons.js';
const alphabet = '/alphabet';
const violin = '/violin/index.html';
const math = '/kangaroo/index.html';
export const themes = {
  alphabet: {
    title: '字母探险队',
    mark: '⌨',
    en: 'Letter trails',
    color: 'blue',
    description: '从找键位，到独立打出一段话。',
    tracks: [
      [
        '键盘主干',
        [
          [0, 2, '手指归位'],
          [3, 7, '跨行找字母'],
          [8, 9, '大写与符号'],
          [10, 15, '单词与日历'],
          [16, 18, '完整表达'],
        ].map(([a, b, name]) => ({
          name,
          max: b - a + 1,
          requires: a,
          count: (d) =>
            d.alphabet.lessons.filter((n) => n >= a && n <= b).length,
          goal: '完成第 ' + (a + 1) + ' 至 ' + (b + 1) + ' 课',
          url: (d) =>
            alphabet +
            '?lesson=' +
            ([...Array(b - a + 1)]
              .map((_, i) => a + i)
              .find((i) => !d.alphabet.lessons.includes(i)) ?? a),
        })),
      ],
      [
        '词汇支线',
        [
          {
            name: '常用词',
            max: 3,
            count: (d) =>
              new Set([
                ...d.alphabet.words,
                ...d.items
                  .filter((r) => r.branch === 'alphabet.words' && r.solved)
                  .map((r) => r.item),
              ]).size,
            goal: '完成 3 个不同词组',
            url: alphabet + '?activity=words',
          },
          {
            name: '长 O 听写',
            max: 5,
            count: (d) => number(d, 'alphabet.dictation'),
            goal: '拼完 5 个不同的听写组',
            url: alphabet + '?activity=dictation',
          },
        ],
      ],
      [
        '速度支线',
        [
          {
            name: '字母指引',
            max: 1,
            count: (d) =>
              Math.max(
                d.alphabet.races.guided,
                +d.items.some(
                  (r) =>
                    r.branch === 'alphabet.race' &&
                    r.item === 'guided' &&
                    r.solved,
                ),
              ),
            goal: '跟着键盘完成 A–Z 一轮',
            url: alphabet + '?activity=alphabet',
          },
          {
            name: '字母盲打',
            max: 1,
            count: (d) =>
              Math.max(
                d.alphabet.races.blind,
                +d.items.some(
                  (r) =>
                    r.branch === 'alphabet.race' &&
                    r.item === 'blind' &&
                    r.solved,
                ),
              ),
            goal: '完成 1 次 A–Z 盲打',
            url: alphabet + '?activity=alphabet&mode=blind',
          },
          {
            name: '单词雨',
            max: 1,
            count: (d) => Math.max(d.alphabet.rain, number(d, 'alphabet.rain')),
            goal: '全中 1 轮单词雨',
            url: alphabet + '?activity=rain',
          },
        ],
      ],
    ],
  },
  violin: {
    title: '小提琴演奏家',
    mark: '♫',
    en: 'Violin grove',
    color: 'lilac',
    description: '认识四根弦，把谱上的音连到指尖。',
    tracks: [
      [
        '识谱主干',
        [
          v('open', '四根空弦', 4),
          v('staff', '五线谱', 5),
          v('first', '第一把位', 6),
        ],
      ],
      [
        '指板支线',
        [
          {
            name: '四弦指位',
            max: 4,
            count: (d) => number(d, 'violin.fingers'),
            goal: '在指板上探索 4 根不同的弦',
            url: violin + '#finger-lab',
          },
        ],
      ],
    ],
  },
  math: {
    title: '袋鼠数学探险',
    mark: '🦘',
    en: 'Math Kangaroo',
    color: 'mint',
    description: '从有序列举开始。跟着例子学方法，再解三道题，点亮一个技能。',
    tracks: mathTracks.map(({ title, ids }) => [title, ids.map(m)]),
  },
};
function number(d, branch) {
  return d.items.filter((v) => v.branch === branch && v.solved).length;
}
function v(id, name, max) {
  return {
    name,
    max,
    goal: '在这一关答对 ' + max + ' 个不同的音',
    count: (d) => number(d, 'violin.' + id),
    url: violin + '?level=' + id,
  };
}
function m(id) {
  const l = lessons.find((x) => x.id === id);
  return {
    name: l.title,
    max: 3,
    goal: '学方法，再解 3 道题',
    count: (d) =>
      d.items.filter(
        (r) => r.branch === 'math.' + id && Number(r.item) < 3 && r.solved,
      ).length,
    url: math + '#lesson/' + id,
  };
}
export const blank = {
  items: [],
  alphabet: { lessons: [], races: { blind: 0, guided: 0 }, words: [], rain: 0 },
};
export const nodes = (t) => t.tracks.flatMap(([, items]) => items);
export const completed = (t, d) =>
  nodes(t).filter((s) => s.count(d) >= s.max).length;
