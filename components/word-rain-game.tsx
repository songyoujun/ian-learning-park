'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { CloudRain, Heart, RotateCcw, Sparkles, Star } from 'lucide-react';
import { groups, type Word } from '@/components/long-o-dictation';

type Mode = 'practice' | 'challenge';
type Falling = {
  id: number;
  word: Word;
  lane: number;
  y: number;
  exploding: boolean;
};
type Game = {
  phase: 'ready' | 'playing' | 'won' | 'lost';
  mode: Mode;
  falling: Falling[];
  readingId: number | null;
  score: number;
  hits: number;
  lives: number;
  missed: string[];
  used: string[];
  feedback: string;
};
const ALL = groups.flatMap((group) => group.words);
const GOAL = 12;
const INITIAL: Game = {
  phase: 'ready',
  mode: 'practice',
  falling: [],
  readingId: null,
  score: 0,
  hits: 0,
  lives: 3,
  missed: [],
  used: [],
  feedback: '',
};
function randomWord(used: string[], falling: Falling[]) {
  let options = ALL.filter(
    (item) =>
      !used.includes(item.word) &&
      !falling.some((current) => current.word.word === item.word),
  );
  if (!options.length)
    options = ALL.filter(
      (item) => !falling.some((current) => current.word.word === item.word),
    );
  return options[Math.floor(Math.random() * options.length)];
}

export function WordRainGame({ suspended }: { suspended: boolean }) {
  const [game, setGame] = useState<Game>(INITIAL);
  const current = useRef(game);
  const [typed, setTyped] = useState('');
  const typedRef = useRef('');
  const [keyboard, setKeyboard] = useState(false);
  const [audioMessage, setAudioMessage] = useState('');
  const composing = useRef(false);
  const compositionResult = useRef<string | null>(null);
  const sequence = useRef(0);
  const generation = useRef(0);
  const timers = useRef(new Set<number>());
  const field = useRef<HTMLInputElement>(null);

  const commit = useCallback((fn: (state: Game) => Game) => {
    const next = fn(current.current);
    current.current = next;
    setGame(next);
  }, []);
  function clearTimers() {
    for (const timer of timers.current) window.clearTimeout(timer);
    timers.current.clear();
  }
  useEffect(
    () => () => {
      generation.current++;
      clearTimers();
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    },
    [],
  );
  useEffect(() => {
    if (game.phase === 'playing' && !suspended) field.current?.focus();
  }, [game.phase, suspended]);

  useEffect(() => {
    if (game.phase !== 'playing' || suspended) return;
    const interval = window.setInterval(() => {
      if (document.hidden) return;
      commit((state) => {
        if (state.phase !== 'playing' || state.readingId !== null) return state;
        let lives = state.lives;
        let used = state.used;
        let missed = state.missed;
        let feedback = state.feedback;
        let falling = [...state.falling];
        for (let i = 0; i < falling.length; i++) {
          const item = falling[i];
          if (item.exploding) continue;
          const y = item.y + (state.mode === 'practice' ? 0.17 : 0.32);
          if (y < 91) {
            falling[i] = { ...item, y };
            continue;
          }
          if (state.mode === 'challenge') lives--;
          missed = missed.includes(item.word.word)
            ? missed
            : [...missed, item.word.word];
          feedback = `漏掉 ${item.word.word}：${item.word.meaning}，继续加油！`;
          const next = randomWord(
            used,
            falling.filter((_, index) => index !== i),
          );
          used = [...used, next.word];
          falling[i] = {
            id: ++sequence.current,
            word: next,
            lane: item.lane,
            y: 10,
            exploding: false,
          };
        }
        if (lives <= 0)
          return {
            ...state,
            phase: 'lost',
            lives: 0,
            falling,
            used,
            missed,
            feedback,
          };
        return { ...state, falling, lives, used, missed, feedback };
      });
    }, 100);
    return () => window.clearInterval(interval);
  }, [game.phase, suspended, commit]);

  function start(mode: Mode) {
    if (suspended) return;
    generation.current++;
    clearTimers();
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    const falling: Falling[] = [];
    const used: string[] = [];
    for (let lane = 0; lane < 3; lane++) {
      const word = randomWord(used, falling);
      used.push(word.word);
      falling.push({
        id: ++sequence.current,
        word,
        lane,
        y: 10 + lane * 12,
        exploding: false,
      });
    }
    const next: Game = {
      ...INITIAL,
      phase: 'playing',
      mode,
      falling,
      used,
      feedback: '输入任意一个正在下落的单词！',
    };
    current.current = next;
    setGame(next);
    typedRef.current = '';
    setTyped('');
    composing.current = false;
    compositionResult.current = null;
    setAudioMessage('');
  }

  function change(value: string) {
    if (
      suspended ||
      current.current.phase !== 'playing' ||
      current.current.readingId !== null ||
      current.current.hits >= GOAL
    )
      return;
    compositionResult.current = null;
    const next = value.toLowerCase().slice(0, 30);
    typedRef.current = next;
    setTyped(next);
    if (!/^[a-z]*$/.test(next)) {
      commit((state) => ({
        ...state,
        feedback: '请切换 ABC 英文输入法，或使用屏幕英文键盘。',
      }));
      return;
    }
    const item = current.current.falling.find(
      (entry) => !entry.exploding && entry.word.word === next,
    );
    if (!item) return;
    typedRef.current = '';
    setTyped('');
    commit((state) => ({
      ...state,
      readingId: item.id,
      feedback: `听一听 ${item.word.word} 的读音…`,
    }));
    const token = generation.current;
    let completed = false;
    let watchdog: number | undefined;
    const explode = () => {
      if (completed) return;
      completed = true;
      if (watchdog !== undefined) {
        window.clearTimeout(watchdog);
        timers.current.delete(watchdog);
      }
      if (token !== generation.current || current.current.phase !== 'playing')
        return;
      commit((state) => ({
        ...state,
        readingId: null,
        score: state.score + 10,
        hits: state.hits + 1,
        feedback: `打中了！${item.word.word}：${item.word.meaning}，+10 分`,
        falling: state.falling.map((entry) =>
          entry.id === item.id ? { ...entry, exploding: true } : entry,
        ),
      }));
      const timer = window.setTimeout(() => {
        timers.current.delete(timer);
        if (token !== generation.current) return;
        commit((state) => {
          if (state.phase !== 'playing') return state;
          const remaining = state.falling.filter(
            (entry) => entry.id !== item.id,
          );
          if (state.hits >= GOAL)
            return { ...state, falling: remaining, phase: 'won' };
          const word = randomWord(state.used, remaining);
          return {
            ...state,
            used: [...state.used, word.word],
            falling: [
              ...remaining,
              {
                id: ++sequence.current,
                word,
                lane: item.lane,
                y: 10,
                exploding: false,
              },
            ],
          };
        });
      }, 550);
      timers.current.add(timer);
    };
    if (
      !('speechSynthesis' in window) ||
      !('SpeechSynthesisUtterance' in window)
    ) {
      setAudioMessage(
        '当前浏览器不能播放语音，请在支持语音的浏览器中使用，或请家长帮助朗读。',
      );
      explode();
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(item.word.word);
      utterance.lang = 'en-US';
      utterance.rate = 0.82;
      const voices = window.speechSynthesis.getVoices();
      const voice =
        voices.find((entry) => entry.lang.toLowerCase() === 'en-us') ??
        voices.find((entry) => entry.lang.toLowerCase().startsWith('en-'));
      if (voices.length && !voice) {
        setAudioMessage('设备没有可用的英文语音，请在系统设置中添加英文语音。');
        explode();
        return;
      }
      if (voice) utterance.voice = voice;
      setAudioMessage('');
      utterance.onend = explode;
      utterance.onerror = () => {
        if (token === generation.current)
          setAudioMessage('语音播放失败，请检查设备音量和英文语音设置。');
        explode();
      };
      watchdog = window.setTimeout(() => {
        if (token === generation.current)
          setAudioMessage('语音暂未播放，请检查设备音量和英文语音设置。');
        explode();
      }, 8000);
      timers.current.add(watchdog);
      window.speechSynthesis.speak(utterance);
    } catch {
      setAudioMessage('语音播放失败，请检查设备音量和英文语音设置。');
      explode();
    }
  }
  function check() {
    if (
      !typedRef.current ||
      current.current.phase !== 'playing' ||
      current.current.readingId !== null
    )
      return;
    commit((state) => ({
      ...state,
      feedback: '这个词还没拼对，可以删除修改，再试一次。',
    }));
  }

  return (
    <section className="rain-page" aria-labelledby="rain-title">
      <p className="eyebrow">TYPE · POP · SCORE</p>
      <h1 id="rain-title">单词雨大作战</h1>
      <p className="rain-description">
        单词从天空落下，输入完整单词，听完读音后就能打爆并获得 10 分！
      </p>
      {game.phase === 'ready' ? (
        <div className="rain-intro">
          <div className="rain-intro-icon">
            <CloudRain size={45} aria-hidden="true" />
            <Sparkles size={24} aria-hidden="true" />
          </div>
          <h2>准备接住单词雨？</h2>
          <p>
            观察天空里的英文单词，把它完整输入。听完读音后爆炸，每打掉一个词得
            10 分，打掉 {GOAL} 个词就过关。
          </p>
          <div className="rain-actions">
            <button
              className="rain-primary"
              type="button"
              disabled={suspended}
              onClick={() => start('practice')}
            >
              开始悠闲练习
            </button>
            <button
              className="rain-secondary"
              type="button"
              disabled={suspended}
              onClick={() => start('challenge')}
            >
              挑战模式
            </button>
          </div>
          <p className="rain-subtle">
            悠闲练习不会失败；挑战模式有 3 颗心，漏掉单词会减少 1 颗心。
          </p>
        </div>
      ) : (
        <>
          <div className="rain-status">
            <span>
              <Star size={17} fill="currentColor" aria-hidden="true" />{' '}
              {game.score} 分
            </span>
            <span>
              已打掉 {game.hits} / {GOAL}
            </span>
            <span>
              <Heart size={17} fill="currentColor" aria-hidden="true" />{' '}
              {game.mode === 'practice' ? '悠闲练习' : `剩余 ${game.lives} / 3`}
            </span>
          </div>
          <div
            className="rain-board"
            role="img"
            aria-label={`天空中的单词：${game.falling
              .filter((item) => !item.exploding)
              .map((item) => item.word.word)
              .join(
                '、',
              )}。当前 ${game.score} 分，已打掉 ${game.hits} 个单词。`}
          >
            <div className="rain-stars" aria-hidden="true" />
            {game.falling.map((item) => (
              <div
                key={item.id}
                className={`rain-falling ${item.exploding ? 'is-exploding' : ''}`}
                style={{
                  left: `${[18, 50, 82][item.lane]}%`,
                  top: `${item.y}%`,
                }}
              >
                {item.exploding ? (
                  <div className="rain-burst" aria-hidden="true">
                    <span>✦</span>
                    <i>✦</i>
                    <b>✦</b>
                    <em>+10</em>
                  </div>
                ) : (
                  <div className="rain-word" lang="en">
                    {item.word.word}
                  </div>
                )}
              </div>
            ))}
            <div className="rain-ground" aria-hidden="true">
              <span>☁</span>
              <span>☁</span>
              <span>☁</span>
            </div>
            {game.phase !== 'playing' && (
              <div className="rain-overlay">
                <strong>
                  {game.phase === 'won'
                    ? '单词雨通关啦！'
                    : '休息一下，再试一次！'}
                </strong>
                <span>
                  打掉 {game.hits} 个单词，获得 {game.score} 分
                </span>
                {game.missed.length > 0 && (
                  <span>可以再复习：{game.missed.join('、')}</span>
                )}
                <div className="rain-actions">
                  <button
                    className="rain-primary"
                    type="button"
                    disabled={suspended}
                    onClick={() => start(game.mode)}
                  >
                    <RotateCcw size={16} aria-hidden="true" />
                    再玩一次
                  </button>
                  <button
                    className="rain-overlay-link"
                    type="button"
                    onClick={() => {
                      generation.current++;
                      clearTimers();
                      if ('speechSynthesis' in window)
                        window.speechSynthesis.cancel();
                      commit(() => INITIAL);
                    }}
                  >
                    选择模式
                  </button>
                </div>
              </div>
            )}
          </div>
          <div className="rain-controls">
            <label htmlFor="rain-input">输入天空中的单词</label>
            <input
              id="rain-input"
              ref={field}
              value={typed}
              readOnly={game.readingId !== null}
              disabled={
                suspended || game.phase !== 'playing' || game.hits >= GOAL
              }
              type="text"
              lang="en"
              autoComplete="off"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              placeholder="输入看到的英文单词…"
              onChange={(event) => {
                const value = event.currentTarget.value;
                if (composing.current) {
                  typedRef.current = value;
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
              onCompositionStart={() => {
                composing.current = true;
                compositionResult.current = null;
              }}
              onCompositionEnd={(event) => {
                const value = event.currentTarget.value;
                composing.current = false;
                change(value);
                compositionResult.current = value;
              }}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
                  event.preventDefault();
                  check();
                }
              }}
              onPaste={(event) => event.preventDefault()}
              onDrop={(event) => event.preventDefault()}
            />
            <p className="rain-feedback" aria-live="polite">
              {game.feedback}
            </p>
            {game.phase === 'playing' && (
              <>
                <button
                  type="button"
                  className="rain-keyboard-toggle"
                  onClick={() => setKeyboard(!keyboard)}
                >
                  {keyboard ? '隐藏屏幕英文键盘' : '使用屏幕英文键盘'}
                </button>
                {keyboard && (
                  <div
                    className="dict-screen-keyboard"
                    role="group"
                    aria-label="单词雨屏幕英文键盘"
                  >
                    {['qwertyuiop', 'asdfghjkl', 'zxcvbnm'].map((row) => (
                      <div className="dict-screen-row" key={row}>
                        {Array.from(row).map((key) => (
                          <button
                            type="button"
                            key={key}
                            disabled={suspended || game.readingId !== null}
                            aria-label={`输入字母 ${key}`}
                            onClick={() => change(typedRef.current + key)}
                          >
                            {key}
                          </button>
                        ))}
                      </div>
                    ))}
                    <div className="dict-screen-actions">
                      <button
                        type="button"
                        onClick={() => change(typedRef.current.slice(0, -1))}
                      >
                        删除
                      </button>
                      <button type="button" onClick={() => change('')}>
                        清空
                      </button>
                      <button type="button" onClick={check}>
                        检查拼写
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
          <p className="rain-footnote">
            使用英文输入法；拼对后先听读音，再自动打掉单词。离开页面或切换到其他练习会结束本轮，成绩不自动保存。
          </p>
        </>
      )}
      {audioMessage && (
        <p className="rain-audio-error" role="status">
          {audioMessage}
        </p>
      )}
    </section>
  );
}
