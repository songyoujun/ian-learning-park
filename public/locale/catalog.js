import * as common from './common-en.js';
import * as math from './math-en.js';
import * as alphabet from './alphabet-en.js';
import * as violin from './violin-admin-en.js';

const context = typeof location === 'undefined' ? '/' : location.pathname;
const subject = context.startsWith('/alphabet')
  ? alphabet
  : context.startsWith('/violin') || context.startsWith('/admin')
    ? violin
    : math;
const catalogs = [...new Set([subject, common, math, alphabet, violin])];
const words = Object.assign(
  Object.create(null),
  ...[...catalogs].reverse().map((c) => c.phrases),
);
const han = /[\u3400-\u9fff、｜？]/u;
const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const fragments = Object.keys(words)
  .filter((key) => key.length > 1 && han.test(key))
  .sort((a, b) => b.length - a.length);
const fragmentPattern = new RegExp(fragments.map(escape).join('|'), 'gu');

// Exact entries take precedence over templates and over fragments from React's split text nodes.
export function english(source) {
  if (!han.test(source)) return source;
  if (Object.hasOwn(subject.phrases, source)) return subject.phrases[source];
  const core = source.trim();
  let value =
    subject.phrases[core] ?? subject.match?.(core, english) ?? words[core];
  if (value === undefined) {
    for (const catalog of catalogs) {
      value = catalog.match?.(core, english);
      if (value !== undefined && value !== core) break;
      value = undefined;
      for (const [pattern, replacement] of catalog.patterns ?? []) {
        if (pattern.test(core)) {
          value = core.replace(pattern, replacement);
          break;
        }
      }
      if (value !== undefined) break;
    }
  }
  value ??= core.replace(fragmentPattern, (phrase) => words[phrase]);
  return core
    ? source.slice(0, source.indexOf(core)) +
        value +
        source.slice(source.indexOf(core) + core.length)
    : source;
}
