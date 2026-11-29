'use client';
import { finishSkill } from '@/lib/skill-client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CloudRain, RotateCcw, Save, Star, Volume2 } from 'lucide-react';
import { groups, type Word } from '@/components/long-o-dictation';
import { readJsonResponse } from '@/lib/client-response';

type Game = {
  phase: 'ready' | 'playing' | 'finished';
  stage: 'falling' | 'reading' | 'exploding';
  words: Word[];
  index: number;
  y: number;
  elapsedMs: number;
  hits: number;
  missed: Word[];
  feedback: string;
  intervalSeconds: number;
  configKey: string;
};
type Records = {
  fastestFullMs: number | null;
  recent: {
    elapsedMs: number;
    hits: number;
    totalWords: number;
    completedAt: string;
  }[];
};
const ALL = groups.flatMap((group) => group.words);
const INITIAL: Game = {
  phase: 'ready',
  stage: 'falling',
  words: [],
  index: 0,
  y: 10,
  elapsedMs: 0,
  hits: 0,
  missed: [],
  feedback: '',
  intervalSeconds: 3,
  configKey: '',
};
const formatTime = (ms: number) =>
  `${String(Math.floor(ms / 60000)).padStart(2, '0')}:${((ms % 60000) / 1000).toFixed(2).padStart(5, '0')}`;
function shuffle<T>(list: T[]) {
  const result = [...list];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function WordRainGame({
  suspended,
  playerId,
  onBack,
}: {
  suspended: boolean;
  playerId: string;
  onBack: () => void;
}) {
  const [game, setGame] = useState<Game>(INITIAL);
  const current = useRef(game);
  const [typed, setTyped] = useState('');
  const typedRef = useRef('');
  const [keyboard, setKeyboard] = useState(false);
  const [audioMessage, setAudioMessage] = useState('');
  const [selected, setSelected] = useState<string[]>(
    ALL.map((item) => item.word),
  );
  const [customText, setCustomText] = useState('');
  const [intervalText, setIntervalText] = useState('3');
  const [settingsReady, setSettingsReady] = useState(false);
  const [fingerprint, setFingerprint] = useState<{
    descriptor: string;
    key: string;
  } | null>(null);
  const [records, setRecords] = useState<Records | null>(null);
  const [recordError, setRecordError] = useState('');
  const [saveState, setSaveState] = useState<
    'idle' | 'saving' | 'saved' | 'error'
  >('idle');
  const [saveError, setSaveError] = useState('');
  const composing = useRef(false);
  const compositionResult = useRef<string | null>(null);
  const generation = useRef(0);
  const loadGeneration = useRef(0);
  const saving = useRef(false);
  const runId = useRef('');
  const savedId = useRef('');
  const lastTick = useRef<number | null>(null);
  const announcedIndex = useRef<number | null>(null);
  const timers = useRef(new Set<number>());
  const field = useRef<HTMLInputElement>(null);
  const activeWord = game.words[game.index];
  const customTokens = useMemo(
    () => customText.split(/[\s,，;；]+/).filter(Boolean),
    [customText],
  );
  const invalidCustom = customTokens.find(
    (word) => !/^[a-zA-Z]{1,20}$/.test(word),
  );
  const plannedWords = useMemo(() => {
    const names = [
      ...new Set([
        ...selected,
        ...customTokens.map((word) => word.toLowerCase()),
      ]),
    ];
    return names.map(
      (name) =>
        ALL.find((item) => item.word === name) ?? {
          word: name,
          meaning: '自定义单词',
          clue: '',
        },
    );
  }, [selected, customTokens]);
  const intervalSeconds = Number(intervalText);
  const validInterval =
    /^\d+$/.test(intervalText) &&
    Number.isInteger(intervalSeconds) &&
    intervalSeconds >= 1 &&
    intervalSeconds <= 30;
  const validSettings =
    settingsReady &&
    validInterval &&
    !invalidCustom &&
    plannedWords.length > 0 &&
    plannedWords.length <= 60;
  const descriptor = validSettings
    ? JSON.stringify({
        words: plannedWords.map((item) => item.word).sort(),
        intervalSeconds,
      })
    : '';
  const configKey =
    fingerprint?.descriptor === descriptor ? fingerprint.key : null;

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(
        `word-rain-settings-v1:${playerId}`,
      );
      if (raw) {
        const saved = JSON.parse(raw);
        if (Array.isArray(saved.selected))
          setSelected(
            saved.selected.filter(
              (name: unknown) =>
                typeof name === 'string' &&
                ALL.some((item) => item.word === name),
            ),
          );
        if (typeof saved.customText === 'string')
          setCustomText(saved.customText.slice(0, 1500));
        if (typeof saved.intervalText === 'string')
          setIntervalText(saved.intervalText.slice(0, 2));
      }
    } catch {
      /* Continue with default settings if storage is unavailable. */
    }
    setSettingsReady(true);
  }, [playerId]);
  useEffect(() => {
    if (!settingsReady) return;
    try {
      window.localStorage.setItem(
        `word-rain-settings-v1:${playerId}`,
        JSON.stringify({ selected, customText, intervalText }),
      );
    } catch {
      /* Settings remain available for this visit. */
    }
  }, [settingsReady, playerId, selected, customText, intervalText]);
  useEffect(() => {
    let cancelled = false;
    if (!descriptor) {
      setFingerprint(null);
      return;
    }
    void (async () => {
      try {
        const digest = await crypto.subtle.digest(
          'SHA-256',
          new TextEncoder().encode(descriptor),
        );
        const key = Array.from(new Uint8Array(digest), (byte) =>
          byte.toString(16).padStart(2, '0'),
        ).join('');
        if (!cancelled) setFingerprint({ descriptor, key });
      } catch {
        if (!cancelled) {
          setFingerprint(null);
          setRecordError('无法准备练习设置，请使用支持安全连接的浏览器。');
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [descriptor]);

  const commit = useCallback((fn: (state: Game) => Game) => {
    const next = fn(current.current);
    current.current = next;
    setGame(next);
  }, []);
  function clearTimers() {
    for (const timer of timers.current) window.clearTimeout(timer);
    timers.current.clear();
  }
  function cancelAudio() {
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  }
  const loadRecords = useCallback(async (key: string, seconds: number) => {
    const token = ++loadGeneration.current;
    setRecords(null);
    setRecordError('');
    try {
      const params = new URLSearchParams({
        configKey: key,
        intervalSeconds: String(seconds),
      });
      const response = await fetch(`/api/word-rain?${params}`, {
        cache: 'no-store',
      });
      const data = await readJsonResponse<Records & { error?: string }>(
        response,
        '暂时无法读取时间记录',
      );
      if (!response.ok) throw new Error(data.error || '暂时无法读取时间记录');
      if (token === loadGeneration.current) setRecords(data);
    } catch {
      if (token === loadGeneration.current)
        setRecordError('暂时无法读取时间记录，仍可以练习。');
    }
  }, []);
  useEffect(() => {
    if (configKey) void loadRecords(configKey, intervalSeconds);
    else {
      loadGeneration.current++;
      setRecords(null);
    }
    return () => {
      loadGeneration.current++;
    };
  }, [configKey, intervalSeconds, loadRecords]);
  useEffect(
    () => () => {
      generation.current++;
      loadGeneration.current++;
      clearTimers();
      cancelAudio();
    },
    [],
  );
  useEffect(() => {
    if (game.phase === 'playing' && !suspended) field.current?.focus();
  }, [game.phase, suspended]);

  function playWord(word: string, done?: () => void) {
    const token = generation.current;
    let finished = false;
    let watchdog: number | undefined;
    const finish = () => {
      if (finished) return;
      finished = true;
      if (watchdog !== undefined) {
        window.clearTimeout(watchdog);
        timers.current.delete(watchdog);
      }
      if (token === generation.current) done?.();
    };
    if (
      !('speechSynthesis' in window) ||
      !('SpeechSynthesisUtterance' in window)
    ) {
      setAudioMessage(
        '当前浏览器无法播放英文语音，请换用支持语音的浏览器，或请家长朗读。',
      );
      finish();
      return;
    }
    try {
      cancelAudio();
      const utterance = new SpeechSynthesisUtterance(word);
      utterance.lang = 'en-US';
      utterance.rate = 0.82;
      const voices = window.speechSynthesis.getVoices();
      const voice =
        voices.find((item) => item.lang.toLowerCase() === 'en-us') ??
        voices.find((item) => item.lang.toLowerCase().startsWith('en-'));
      if (voices.length && !voice) {
        setAudioMessage('设备没有可用的英文语音，请在系统设置中添加英文语音。');
        finish();
        return;
      }
      if (voice) utterance.voice = voice;
      setAudioMessage('');
      utterance.onend = finish;
      utterance.onerror = (event) => {
        if (
          event.error !== 'canceled' &&
          event.error !== 'interrupted' &&
          token === generation.current
        )
          setAudioMessage('语音播放失败，请检查音量和英文语音设置。');
        finish();
      };
      if (done) {
        watchdog = window.setTimeout(() => {
          if (token === generation.current)
            setAudioMessage('语音暂未播放，请检查音量和英文语音设置。');
          finish();
        }, 8000);
        timers.current.add(watchdog);
      }
      window.speechSynthesis.speak(utterance);
    } catch {
      setAudioMessage('语音播放失败，请检查音量和英文语音设置。');
      finish();
    }
  }

  // Start the audio from the start button when possible; subsequent words are announced here.
  useEffect(() => {
    if (
      game.phase !== 'playing' ||
      game.stage !== 'falling' ||
      suspended ||
      !activeWord
    )
      return;
    if (announcedIndex.current !== game.index) {
      announcedIndex.current = game.index;
      playWord(activeWord.word);
    }
    const repeat = window.setInterval(() => {
      if (!document.hidden && !window.speechSynthesis?.speaking)
        playWord(activeWord.word);
    }, game.intervalSeconds * 1000);
    return () => window.clearInterval(repeat);
  }, [game.phase, game.stage, game.index, game.intervalSeconds, suspended]);

  useEffect(() => {
    if (game.phase !== 'playing' || suspended) {
      lastTick.current = null;
      return;
    }
    lastTick.current = performance.now();
    const visibility = () => {
      lastTick.current = document.hidden ? null : performance.now();
    };
    document.addEventListener('visibilitychange', visibility);
    const interval = window.setInterval(() => {
      if (document.hidden) {
        lastTick.current = null;
        return;
      }
      const now = performance.now();
      const delta =
        lastTick.current === null ? 0 : Math.max(0, now - lastTick.current);
      lastTick.current = now;
      commit((state) => {
        if (state.phase !== 'playing') return state;
        const elapsedMs = state.elapsedMs + delta;
        if (state.stage !== 'falling') return { ...state, elapsedMs };
        const y = state.y + delta * 0.0024;
        if (y < 110) return { ...state, y, elapsedMs };
        const missed = [...state.missed, state.words[state.index]];
        const next = state.index + 1;
        typedRef.current = '';
        setTyped('');
        compositionResult.current = null;
        if (next >= state.words.length)
          return {
            ...state,
            index: next,
            y,
            missed,
            elapsedMs,
            phase: 'finished',
            feedback: '所有单词都完成了。',
          };
        return {
          ...state,
          index: next,
          y: 10,
          missed,
          elapsedMs,
          feedback: '这个词飘走了，继续听下一个。',
        };
      });
    }, 100);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', visibility);
      lastTick.current = null;
    };
  }, [game.phase, suspended, commit]);

  function start() {
    if (suspended || saving.current || !validSettings || !configKey) return;
    generation.current++;
    clearTimers();
    cancelAudio();
    const words = shuffle(plannedWords);
    const next: Game = {
      ...INITIAL,
      phase: 'playing',
      words,
      intervalSeconds,
      configKey,
      feedback: '听一听，输入正在下落的单词。',
    };
    current.current = next;
    setGame(next);
    typedRef.current = '';
    setTyped('');
    composing.current = false;
    compositionResult.current = null;
    runId.current = crypto.randomUUID();
    savedId.current = '';
    setSaveState('idle');
    setSaveError('');
    setAudioMessage('');
    announcedIndex.current = 0;
    playWord(words[0].word);
  }

  function hit(item: Word) {
    const token = generation.current;
    typedRef.current = '';
    setTyped('');
    commit((state) => ({
      ...state,
      stage: 'reading',
      feedback: `听一听 ${item.word} 的读音…`,
    }));
    playWord(item.word, () => {
      if (
        token !== generation.current ||
        current.current.phase !== 'playing' ||
        current.current.stage !== 'reading'
      )
        return;
      commit((state) => ({
        ...state,
        stage: 'exploding',
        hits: state.hits + 1,
        feedback: `打中了！${item.word}：${item.meaning}`,
      }));
      const timer = window.setTimeout(() => {
        timers.current.delete(timer);
        if (token !== generation.current) return;
        commit((state) => {
          if (state.phase !== 'playing' || state.stage !== 'exploding')
            return state;
          const index = state.index + 1;
          if (index >= state.words.length)
            return {
              ...state,
              index,
              phase: 'finished',
              feedback: '所有单词都完成了。',
            };
          return {
            ...state,
            index,
            y: 10,
            stage: 'falling',
            feedback: `打中了 ${item.word}，听下一个词。`,
          };
        });
      }, 550);
      timers.current.add(timer);
    });
  }

  function change(value: string) {
    if (
      suspended ||
      current.current.phase !== 'playing' ||
      current.current.stage !== 'falling'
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
    const item = current.current.words[current.current.index];
    if (item && next === item.word) hit(item);
  }
  function check() {
    if (
      typedRef.current &&
      current.current.phase === 'playing' &&
      current.current.stage === 'falling'
    )
      commit((state) => ({
        ...state,
        feedback: '这个词还没拼对，可以重听、删除修改后再试。',
      }));
  }

  useEffect(() => {
    if(game.phase==='finished' && game.hits>0 && !game.missed.length) finishSkill('rain','full');
  },[game.phase,game.hits,game.missed.length]);

  async function save() {
    const result = current.current;
    const id = runId.current;
    if (
      result.phase !== 'finished' ||
      !id ||
      saving.current ||
      savedId.current === id
    )
      return;
    saving.current = true;
    const token = generation.current;
    setSaveState('saving');
    setSaveError('');
    try {
      const response = await fetch('/api/word-rain', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id,
          elapsedMs: Math.max(1, Math.round(result.elapsedMs)),
          hits: result.hits,
          completedWords: result.index,
          totalWords: result.words.length,
          intervalSeconds: result.intervalSeconds,
          configKey: result.configKey,
        }),
      });
      const data = await readJsonResponse<Records & { error?: string }>(
        response,
        '暂时无法保存记录，请重试',
      );
      if (!response.ok)
        throw new Error(data.error || '暂时无法保存记录，请重试');
      if (token === generation.current) {
        loadGeneration.current++;
        setRecords(data);
        setRecordError('');
        savedId.current = id;
        setSaveState('saved');
      }
    } catch (error) {
      if (token === generation.current) {
        setSaveState('error');
        setSaveError(
          error instanceof Error ? error.message : '保存失败，请重试',
        );
      }
    } finally {
      saving.current = false;
    }
  }

  return (
    <section className="rain-page" aria-labelledby="rain-title">
      <p className="eyebrow">LISTEN · TYPE · POP</p>
      <div className="dict-title-row">
        <h1 id="rain-title">单词雨大作战</h1>
        <button
          type="button"
          className="dict-rain-link"
          disabled={suspended || saveState === 'saving'}
          onClick={onBack}
        >
          返回长 O 单词
        </button>
      </div>
      <p className="rain-description">
        每次一个单词慢慢飘下，出现时朗读一次，之后按设置的间隔重读。输入正确后听读音、看爆炸，再进入下一个词。
      </p>
      {game.phase === 'ready' ? (
        <div className="rain-intro">
          <div className="rain-intro-icon">
            <CloudRain size={45} aria-hidden="true" />
          </div>
          <h2>准备接住单词雨？</h2>
          <p>
            一轮 {plannedWords.length}{' '}
            个词。拼对可打爆单词；飘出屏幕也会进入下一个。全部结束后显示用时。
          </p>
          <div className="rain-settings">
            <h3>游戏设置</h3>
            <label htmlFor="rain-interval">朗读间隔（秒）</label>
            <input
              id="rain-interval"
              type="number"
              inputMode="numeric"
              min="1"
              max="30"
              step="1"
              value={intervalText}
              onChange={(event) => setIntervalText(event.currentTarget.value)}
            />
            <small>可设置 1–30 秒；单词出现时先读一次。</small>
            {!validInterval && (
              <p className="rain-settings-error" role="alert">
                请输入 1–30 之间的整数。
              </p>
            )}
            <details className="rain-word-picker">
              <summary>
                选择内置单词（已选 {selected.length} / {ALL.length}）
              </summary>
              <div className="rain-picker-actions">
                <button
                  type="button"
                  onClick={() => setSelected(ALL.map((item) => item.word))}
                >
                  全选
                </button>
                <button type="button" onClick={() => setSelected([])}>
                  清空内置选择
                </button>
              </div>
              {groups.map((group) => (
                <fieldset key={group.title}>
                  <legend>{group.title}</legend>
                  <div className="rain-word-options">
                    {group.words.map((item) => (
                      <label key={item.word}>
                        <input
                          type="checkbox"
                          checked={selected.includes(item.word)}
                          onChange={(event) => {
                            const checked = event.currentTarget.checked;
                            setSelected((previous) =>
                              checked
                                ? [...previous, item.word]
                                : previous.filter((word) => word !== item.word),
                            );
                          }}
                        />
                        <span lang="en">{item.word}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
              ))}
            </details>
            <label htmlFor="rain-custom">添加自定义英文单词</label>
            <textarea
              id="rain-custom"
              rows={3}
              maxLength={1500}
              value={customText}
              placeholder="例如：apple, school, happy"
              onChange={(event) => setCustomText(event.currentTarget.value)}
            />
            <small>
              用空格、逗号或换行分隔；每个词仅含英文字母，最多 20
              个字母。重复单词会自动合并，每轮最多 60 词。
            </small>
            {invalidCustom && (
              <p className="rain-settings-error" role="alert">
                “{invalidCustom}”不是有效的英文单词，请只输入英文字母。
              </p>
            )}
            {plannedWords.length === 0 && (
              <p className="rain-settings-error" role="alert">
                请选择或添加至少一个单词。
              </p>
            )}
            {plannedWords.length > 60 && (
              <p className="rain-settings-error" role="alert">
                每轮最多 60 个单词，请减少一些。
              </p>
            )}
            <p className="rain-settings-count">
              本轮 {plannedWords.length} 个词 · 设置保存在此设备
            </p>
          </div>
          <div className="rain-actions">
            <button
              className="rain-primary"
              type="button"
              disabled={suspended || !validSettings || !configKey}
              onClick={start}
            >
              开始游戏
            </button>
          </div>
          <p className="rain-subtle">
            游戏结束后可手动保存时间；全部打中时可以挑战最快纪录。
          </p>
        </div>
      ) : (
        <>
          <div className="rain-status">
            <span>
              <Star size={17} fill="currentColor" aria-hidden="true" /> 打中{' '}
              {game.hits} / {game.words.length}
            </span>
            <span>
              已完成 {Math.min(game.index, game.words.length)} /{' '}
              {game.words.length}
            </span>
            <span>用时 {formatTime(game.elapsedMs)}</span>
          </div>
          <div
            className="rain-board"
            role="img"
            aria-label={
              activeWord && game.phase === 'playing'
                ? `当前单词 ${activeWord.word}；已完成 ${game.index} 个，打中 ${game.hits} 个。`
                : `本轮完成，用时 ${formatTime(game.elapsedMs)}。`
            }
          >
            <div className="rain-stars" aria-hidden="true" />
            {activeWord && game.phase === 'playing' && (
              <div
                className={`rain-falling ${game.stage === 'exploding' ? 'is-exploding' : ''}`}
                style={{ left: '50%', top: `${game.y}%` }}
              >
                {game.stage === 'exploding' ? (
                  <div className="rain-burst" aria-hidden="true">
                    <span>✦</span>
                    <i>✦</i>
                    <b>✦</b>
                    <em>+1</em>
                  </div>
                ) : (
                  <div className="rain-word" lang="en">
                    {activeWord.word}
                  </div>
                )}
              </div>
            )}
            <div className="rain-ground" aria-hidden="true">
              <span>☁</span>
              <span>☁</span>
              <span>☁</span>
            </div>
            {game.phase === 'finished' && (
              <div className="rain-overlay">
                <strong>单词雨完成啦！</strong>
                <span>
                  总用时 {formatTime(game.elapsedMs)} · 打中 {game.hits} /{' '}
                  {game.words.length}
                </span>
                {game.missed.length > 0 && (
                  <span>有 {game.missed.length} 个词可以在下方复习</span>
                )}
                <div className="rain-actions">
                  <button
                    className="rain-primary"
                    type="button"
                    disabled={saveState === 'saving' || saveState === 'saved'}
                    onClick={() => void save()}
                  >
                    <Save size={16} aria-hidden="true" />
                    {saveState === 'saving'
                      ? '保存中…'
                      : saveState === 'saved'
                        ? '已保存'
                        : saveState === 'error'
                          ? '重试保存'
                          : '保存记录'}
                  </button>
                  <button
                    className="rain-overlay-link"
                    type="button"
                    disabled={saveState === 'saving'}
                    onClick={start}
                  >
                    <RotateCcw size={16} aria-hidden="true" />
                    再玩一次
                  </button>
                  <button
                    className="rain-overlay-link"
                    type="button"
                    disabled={saveState === 'saving'}
                    onClick={() => {
                      generation.current++;
                      clearTimers();
                      cancelAudio();
                      commit(() => INITIAL);
                    }}
                  >
                    更改设置
                  </button>
                </div>
                <span>
                  {saveState === 'saved' ? '本轮记录已保存' : '本轮尚未保存'}
                </span>
                {saveError && <span role="alert">{saveError}</span>}
              </div>
            )}
          </div>
          {game.phase === 'finished' && game.missed.length > 0 && (
            <div className="rain-missed">
              <strong>再复习这些词：</strong>
              {game.missed
                .map((item) => `${item.word}（${item.meaning}）`)
                .join('、')}
            </div>
          )}
          {game.phase === 'playing' && (
            <div className="rain-controls">
              <button
                className="rain-listen"
                type="button"
                disabled={suspended || game.stage !== 'falling'}
                onClick={() => {
                  playWord(current.current.words[current.current.index].word);
                  field.current?.focus();
                }}
              >
                <Volume2 size={18} aria-hidden="true" />
                播放 / 重听
              </button>
              <label htmlFor="rain-input">输入听到的单词</label>
              <input
                id="rain-input"
                ref={field}
                value={typed}
                readOnly={game.stage !== 'falling'}
                disabled={suspended}
                type="text"
                lang="en"
                autoComplete="off"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                placeholder="听一听，输入英文…"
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
                          disabled={suspended || game.stage !== 'falling'}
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
            </div>
          )}
          <p className="rain-footnote">
            本轮计时包含听读和爆炸时间；离开页面或打开其他练习会结束本轮。切到后台或打开头像窗口时计时暂停。
          </p>
        </>
      )}
      {audioMessage && (
        <p className="rain-audio-error" role="status">
          {audioMessage}
        </p>
      )}
      <section className="rain-records" aria-labelledby="rain-record-title">
        <h2 id="rain-record-title">我的时间记录</h2>
        <p>
          最快完整通关：
          {records?.fastestFullMs != null
            ? formatTime(records.fastestFullMs)
            : '暂无纪录'}
          （当前词表全部打中才计入；不同词表或朗读间隔分开记录）
        </p>
        {recordError && (
          <p role="status">
            {recordError}{' '}
            <button
              type="button"
              onClick={() => {
                if (configKey) void loadRecords(configKey, intervalSeconds);
              }}
            >
              重试
            </button>
          </p>
        )}
        {records?.recent.length ? (
          <ol>
            {records.recent.map((item, index) => (
              <li key={`${item.completedAt}-${index}`}>
                <span>
                  <time dateTime={item.completedAt} data-local-date="">{new Date(item.completedAt).toLocaleString('zh-CN')}</time>
                </span>
                <strong>{formatTime(item.elapsedMs)}</strong>
                <span>
                  打中 {item.hits} / {item.totalWords}
                </span>
              </li>
            ))}
          </ol>
        ) : (
          <p>完成后点击“保存记录”，下次登录还可以查看。</p>
        )}
      </section>
    </section>
  );
}
