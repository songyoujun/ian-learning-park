'use client';
import { finishSkill } from '@/lib/skill-client';

import { useEffect, useRef, useState } from 'react';
import { Check, RotateCcw, Volume2 } from 'lucide-react';

export type Word = { word: string; meaning: string; clue: string };
type Group = { title: string; guide: string; words: Word[] };
export const groups: Group[] = [
  {
    title: 'o_e 字母组合',
    guide: '注意 o 和末尾不发音的 e，像 cone。',
    words: [
      { word: 'globe', meaning: '地球仪', clue: 'gl + o + b + e，注意 o_e' },
      { word: 'cone', meaning: '圆锥；甜筒', clue: 'c + o + n + e，注意 o_e' },
      {
        word: 'rode',
        meaning: '骑（ride 的过去式）',
        clue: 'r + o + d + e，注意 o_e',
      },
      { word: 'those', meaning: '那些', clue: 'th + o + s + e，注意 o_e' },
      { word: 'throne', meaning: '王座', clue: 'thr + o + n + e，注意 o_e' },
    ],
  },
  {
    title: 'oa 字母组合',
    guide: '听到 /oʊ/ 时，看看这些词中间的 oa。',
    words: [
      { word: 'boat', meaning: '小船', clue: 'b + oa + t' },
      { word: 'coast', meaning: '海岸', clue: 'c + oa + st' },
      { word: 'groan', meaning: '呻吟', clue: 'gr + oa + n' },
      { word: 'road', meaning: '道路', clue: 'r + oa + d' },
      { word: 'loan', meaning: '借款', clue: 'l + oa + n' },
    ],
  },
  {
    title: 'ow 字母组合',
    guide: '这些词中的 ow 发 /oʊ/；know 的 k 不发音。',
    words: [
      { word: 'crow', meaning: '乌鸦', clue: 'cr + ow' },
      { word: 'know', meaning: '知道', clue: 'kn + ow，k 不发音' },
      { word: 'throw', meaning: '扔', clue: 'thr + ow' },
      { word: 'glow', meaning: '发光', clue: 'gl + ow' },
      { word: 'slow', meaning: '慢的', clue: 'sl + ow' },
      {
        word: 'blown',
        meaning: '被吹动的；blow 的过去分词',
        clue: 'bl + ow + n',
      },
    ],
  },
  {
    title: 'o 和辅音',
    guide: '这些词里的 o 也发 /oʊ/。ghost 的 h 不发音。',
    words: [
      { word: 'bold', meaning: '大胆的', clue: 'b + old' },
      { word: 'cold', meaning: '冷的', clue: 'c + old' },
      { word: 'told', meaning: '告诉（tell 的过去式）', clue: 't + old' },
      { word: 'poll', meaning: '投票；调查', clue: 'p + oll，结尾有两个 l' },
      { word: 'ghost', meaning: '鬼', clue: 'gh + ost，h 不发音' },
      { word: 'both', meaning: '两者都', clue: 'b + o + th' },
    ],
  },
  {
    title: '特别拼法',
    guide: 'toe 和 owe 都有 /oʊ/ 的声音，但拼法需要特别记住。',
    words: [
      { word: 'toe', meaning: '脚趾', clue: 't + oe' },
      { word: 'owe', meaning: '欠', clue: 'o + w + e' },
    ],
  },
];

export function speak(word: string, setMessage: (message: string) => void) {
  if (
    !('speechSynthesis' in window) ||
    !('SpeechSynthesisUtterance' in window)
  ) {
    setMessage(
      '当前浏览器不能播放语音，请家长帮助朗读，或换用支持语音的浏览器。',
    );
    return;
  }
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(word);
  utterance.lang = 'en-US';
  utterance.rate = 0.82;
  const voices = window.speechSynthesis.getVoices();
  const voice =
    voices.find((item) => item.lang.toLowerCase() === 'en-us') ??
    voices.find((item) => item.lang.toLowerCase().startsWith('en-'));
  if (voices.length && !voice) {
    setMessage(
      '设备没有可用的英文语音，请在系统设置中添加英文语音，或请家长帮助朗读。',
    );
    return;
  }
  if (voice) utterance.voice = voice;
  utterance.onerror = (event) => {
    if (event.error !== 'canceled' && event.error !== 'interrupted')
      setMessage('语音播放失败，请检查设备音量和英文语音设置，或请家长朗读。');
  };
  setMessage('');
  window.speechSynthesis.speak(utterance);
}

export function LongODictation({
  suspended,
  onOpenRain,
}: {
  suspended: boolean;
  onOpenRain: () => void;
}) {
  const [groupIndex, setGroupIndex] = useState(0);
  const [phase, setPhase] = useState<'learn' | 'typing' | 'finished'>('learn');
  const [words, setWords] = useState<Word[]>(groups[0].words);
  const [index, setIndex] = useState(0);
  const [typed, setTyped] = useState('');
  const [hint, setHint] = useState(false);
  const [mistakes, setMistakes] = useState<string[]>([]);
  const [review, setReview] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [showEnglishKeys, setShowEnglishKeys] = useState(false);
  const [audioMessage, setAudioMessage] = useState('');
  const current = useRef({ index: 0, typed: '' });
  const input = useRef<HTMLInputElement>(null);
  const composing = useRef(false);
  const compositionResult = useRef<string | null>(null);
  const group = groups[groupIndex];
  const target = words[index];

  useEffect(() => {
    if (phase === 'typing' && !suspended) input.current?.focus();
  }, [phase, index, suspended]);
  useEffect(
    () => () => {
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    },
    [],
  );

  function chooseGroup(next: number) {
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    setGroupIndex(next);
    setWords(groups[next].words);
    setPhase('learn');
    setIndex(0);
    setTyped('');
    current.current = { index: 0, typed: '' };
    setMistakes([]);
    setReview(false);
    setHint(false);
    setFeedback('');
    composing.current = false;
    compositionResult.current = null;
    setAudioMessage('');
  }
  function start(list: Word[], isReview = false) {
    setWords(list);
    setPhase('typing');
    setIndex(0);
    setTyped('');
    current.current = { index: 0, typed: '' };
    setMistakes([]);
    setReview(isReview);
    setHint(false);
    setFeedback('');
    composing.current = false;
    compositionResult.current = null;
    speak(list[0].word, setAudioMessage);
  }
  function change(value: string) {
    if (suspended || phase !== 'typing') return;
    compositionResult.current = null;
    const state = current.current;
    const item = words[state.index];
    if (!item) return;
    const next = value.toLowerCase();
    current.current = { ...state, typed: next };
    setTyped(next);
    if (!/^[a-z]*$/.test(next)) {
      setFeedback(
        '这里需要英文字母：请切换到 ABC 英文输入法，或使用下方屏幕英文键盘。',
      );
      return;
    }
    if (next && !item.word.startsWith(next)) {
      setMistakes((previous) =>
        previous.includes(item.word) ? previous : [...previous, item.word],
      );
      setFeedback('有字母不太对，可以删除修改、重听或看提示。');
      return;
    }
    setFeedback('');
    if (next === item.word) {
      const nextIndex = state.index + 1;
      current.current = { index: nextIndex, typed: '' };
      setIndex(nextIndex);
      setTyped('');
      setHint(false);
      if (nextIndex === words.length) {
        if (!review) finishSkill('dictation', String(groupIndex));
        setPhase('finished');
        if ('speechSynthesis' in window) window.speechSynthesis.cancel();
      } else speak(words[nextIndex].word, setAudioMessage);
    }
  }

  return (
    <section className="dict-page" aria-labelledby="dict-title">
      <p className="eyebrow">LONG O · 听音打字</p>
      <div className="dict-title-row">
        <h1 id="dict-title">长 O 单词</h1>
        <button
          type="button"
          className="dict-rain-link"
          disabled={suspended}
          onClick={onOpenRain}
        >
          ☁ 单词雨游戏
        </button>
      </div>
      <p className="dict-intro">
        先听读词卡，再听发音拼写。每组 2–6 个词，不计时，拼对自动进入下一个词。
      </p>
      <p className="dict-note">
        打开设备声音；系统会优先选择美式英语语音。建议分几次完成，1–2
        小时可用于初次练习，熟练程度因人而异。
      </p>
      <div className="dict-tabs" role="group" aria-label="选择单词组">
        {groups.map((item, i) => (
          <button
            key={item.title}
            type="button"
            aria-pressed={i === groupIndex}
            onClick={() => chooseGroup(i)}
          >
            {i + 1}. {item.title}
            <small>{item.words.length} 词</small>
          </button>
        ))}
      </div>
      <section className="dict-card">
        <div className="dict-head">
          <div>
            <h2>{group.title}</h2>
            <p>{group.guide}</p>
          </div>
          <span>
            {phase === 'learn'
              ? '先听读'
              : `${Math.min(index, words.length)} / ${words.length}`}
          </span>
        </div>
        {phase === 'learn' ? (
          <>
            <p className="dict-instruction">
              ① 点击每个单词的喇叭，听一听，跟读两遍。② 看看拼写提示。③
              准备好后开始听写。
            </p>
            <div className="dict-word-list">
              {group.words.map((item) => (
                <div className="dict-word" key={item.word}>
                  <button
                    type="button"
                    onClick={() => speak(item.word, setAudioMessage)}
                    aria-label={`播放 ${item.word} 的发音`}
                  >
                    <Volume2 size={20} aria-hidden="true" />
                  </button>
                  <div>
                    <strong lang="en">{item.word}</strong>
                    <span>{item.meaning}</span>
                    <small>{item.clue}</small>
                  </div>
                </div>
              ))}
            </div>
            <button
              className="dict-primary"
              type="button"
              onClick={() => start(group.words)}
            >
              开始听音打字
            </button>
          </>
        ) : phase === 'typing' ? (
          <div className="dict-practice">
            <p>第 {index + 1} 个词 · 听一听，再输入英文</p>
            <button
              className="dict-listen"
              type="button"
              onClick={() => {
                speak(target.word, setAudioMessage);
                input.current?.focus();
              }}
            >
              <Volume2 size={27} aria-hidden="true" />
              播放 / 重听
            </button>
            <label htmlFor="dict-input">输入听到的单词</label>
            <input
              id="dict-input"
              ref={input}
              type="text"
              value={typed}
              disabled={suspended}
              lang="en"
              inputMode="text"
              autoComplete="off"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              placeholder="听一听，输入英文…"
              onChange={(event) => {
                const value = event.currentTarget.value;
                if (composing.current) {
                  setTyped(value);
                  return;
                }
                if (compositionResult.current === value) {
                  compositionResult.current = null;
                  return;
                }
                compositionResult.current = null;
                change(value);
              }}
              onPaste={(event) => {
                event.preventDefault();
                setFeedback('请自己逐个输入字母。');
              }}
              onDrop={(event) => event.preventDefault()}
              onCompositionStart={() => {
                composing.current = true;
                compositionResult.current = null;
                setFeedback(
                  '正在输入。如果出现汉字，请切换 ABC 英文输入法，或使用下方屏幕键盘。',
                );
              }}
              onCompositionEnd={(event) => {
                const value = event.currentTarget.value;
                composing.current = false;
                change(value);
                compositionResult.current = value;
              }}
            />
            <p className="dict-feedback" aria-live="polite">
              {feedback || '拼对后会自动进入下一个词。'}
            </p>
            <button
              className="dict-secondary"
              type="button"
              onClick={() => setShowEnglishKeys(!showEnglishKeys)}
            >
              {showEnglishKeys ? '隐藏屏幕英文键盘' : '使用屏幕英文键盘'}
            </button>
            {showEnglishKeys && (
              <div
                className="dict-screen-keyboard"
                role="group"
                aria-label="屏幕英文键盘"
              >
                {['qwertyuiop', 'asdfghjkl', 'zxcvbnm'].map((row) => (
                  <div className="dict-screen-row" key={row}>
                    {Array.from(row).map((key) => (
                      <button
                        key={key}
                        type="button"
                        disabled={suspended}
                        aria-label={`输入字母 ${key}`}
                        onClick={() => change(current.current.typed + key)}
                      >
                        {key}
                      </button>
                    ))}
                  </div>
                ))}
                <div className="dict-screen-actions">
                  <button
                    type="button"
                    disabled={suspended}
                    onClick={() => change(current.current.typed.slice(0, -1))}
                  >
                    删除一个字母
                  </button>
                  <button
                    type="button"
                    disabled={suspended}
                    onClick={() => change('')}
                  >
                    清空输入
                  </button>
                </div>
              </div>
            )}
            <button
              className="dict-secondary"
              type="button"
              onClick={() => setHint(!hint)}
            >
              {hint ? '隐藏提示' : '看提示'}
            </button>
            {hint && (
              <p className="dict-hint">
                意思：{target.meaning} · 拼写提示：{target.clue}
              </p>
            )}
          </div>
        ) : (
          <div className="dict-done">
            <Check size={36} aria-hidden="true" />
            <h3>{review ? '错词复习完成！' : '这组听写完成啦！'}</h3>
            <p>
              完成 {words.length} 个词。
              {mistakes.length
                ? `有 ${mistakes.length} 个词需要再练一练。`
                : '这轮没有输错，继续保持！'}
            </p>
            <div className="dict-actions">
              {mistakes.length > 0 && (
                <button
                  className="dict-primary"
                  type="button"
                  onClick={() =>
                    start(
                      words.filter((item) => mistakes.includes(item.word)),
                      true,
                    )
                  }
                >
                  <RotateCcw size={17} aria-hidden="true" />
                  复习错词
                </button>
              )}
              <button
                className="dict-secondary"
                type="button"
                onClick={() => chooseGroup(groupIndex)}
              >
                返回听读
              </button>
              {groupIndex < groups.length - 1 && (
                <button
                  className="dict-secondary"
                  type="button"
                  onClick={() => chooseGroup(groupIndex + 1)}
                >
                  学习下一组
                </button>
              )}
            </div>
          </div>
        )}
        {audioMessage && (
          <p className="dict-audio-error" role="status">
            {audioMessage}
          </p>
        )}
      </section>
      <p className="dict-footnote">
        本节单词来自练习单。先反复听、跟读，再试着自己听写；明天再练一次更容易记住。本轮练习不会自动保存。
      </p>
    </section>
  );
}
