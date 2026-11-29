'use client';
import { finishSkill } from '@/lib/skill-client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Check,
  ChevronRight,
  Keyboard,
  RotateCcw,
  Save,
} from 'lucide-react';
import { MacKeyboard } from '@/components/mac-keyboard';
import { readJsonResponse } from '@/lib/client-response';
import {
  WORD_GRADES,
  newWordRound,
  updateWordInput,
  wordAccuracy,
  type WordUnit,
} from '@/lib/common-words';

type WordProgress = {
  units: { unitId: string; bestAccuracy: number; attempts: number }[];
};

export function CommonWords({ suspended }: { suspended: boolean }) {
  const [gradeIndex, setGradeIndex] = useState(0);
  const [unitIndex, setUnitIndex] = useState(0);
  const [progress, setProgress] = useState<WordProgress>({ units: [] });
  const [loadState, setLoadState] = useState<'loading' | 'ready' | 'error'>(
    'loading',
  );
  const [busy, setBusy] = useState(false);
  const generation = useRef(0);
  const grade = WORD_GRADES[gradeIndex];
  const unit = grade.units[unitIndex];
  const completed = grade.units.filter((item) =>
    progress.units.some((saved) => saved.unitId === item.id),
  ).length;

  const loadProgress = useCallback(async () => {
    const token = ++generation.current;
    setLoadState('loading');
    try {
      const response = await fetch('/api/word-practice', { cache: 'no-store' });
      const data = await readJsonResponse<WordProgress & { error?: string }>(
        response,
        '暂时无法读取进度',
      );
      if (!response.ok) throw new Error(data.error);
      if (token === generation.current) {
        setProgress(data);
        setLoadState('ready');
      }
    } catch {
      if (token === generation.current) setLoadState('error');
    }
  }, []);

  useEffect(() => {
    void loadProgress();
    return () => {
      generation.current += 1;
    };
  }, [loadProgress]);

  function onSaved(data: WordProgress) {
    generation.current += 1;
    setProgress(data);
    setLoadState('ready');
  }

  return (
    <section className="words-page" aria-labelledby="words-title">
      <header className="words-header">
        <div>
          <p className="eyebrow">WORD EXPLORER · 从字母走向单词</p>
          <h1 id="words-title">英语常用词</h1>
          <p>选一个年级，每次练习 10 个词。看懂意思，再把它打出来。</p>
        </div>
        <div className="words-total">
          <BookOpen aria-hidden="true" />
          <span>
            <strong>360</strong> 个精选词
            <br />
            K–5 · 6 个年级
          </span>
        </div>
      </header>

      <div className="words-grades" role="group" aria-label="选择美国小学年级">
        {WORD_GRADES.map((item, index) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={index === gradeIndex}
            disabled={busy}
            onClick={() => {
              setGradeIndex(index);
              setUnitIndex(0);
            }}
          >
            <span>{index === 0 ? 'K' : `G${index}`}</span>
            <strong>{item.label}</strong>
            <small>{item.english}</small>
          </button>
        ))}
      </div>

      <div className="words-grade-heading">
        <div>
          <h2>
            {grade.label} · {grade.english}
          </h2>
          <p>{grade.description}</p>
        </div>
        <span>
          {loadState === 'loading'
            ? '读取进度中…'
            : loadState === 'error'
              ? '进度暂不可用'
              : `已保存 ${completed} / ${grade.units.length} 组`}{' '}
          · 60 词
        </span>
      </div>
      {loadState === 'error' && (
        <p className="words-notice" role="status">
          暂时无法读取已保存进度，仍可练习。
          <button type="button" onClick={() => void loadProgress()}>
            重新读取
          </button>
        </p>
      )}
      <div
        className="words-units"
        role="group"
        aria-label={`${grade.label}练习分组`}
      >
        {grade.units.map((item, index) => {
          const record = progress.units.find(
            (saved) => saved.unitId === item.id,
          );
          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={index === unitIndex}
              disabled={busy}
              onClick={() => setUnitIndex(index)}
            >
              <span className="words-unit-number">
                {record ? (
                  <Check size={18} aria-label="已保存" />
                ) : (
                  String(index + 1).padStart(2, '0')
                )}
              </span>
              <span>
                <strong>{item.title}</strong>
                <small>
                  {record
                    ? `最佳正确率 ${record.bestAccuracy}%`
                    : `${item.words.length} 个词 · 自由练习`}
                </small>
              </span>
            </button>
          );
        })}
      </div>
      <p className="words-switch-note">
        不计时，慢慢练。完成后点击“保存记录”才会记入进度；切换年级、分组或离开页面会放弃未保存的本轮练习。
      </p>

      <WordPractice
        key={unit.id}
        unit={unit}
        suspended={suspended}
        onBusy={setBusy}
        onSaved={onSaved}
        onNextUnit={
          unitIndex < grade.units.length - 1
            ? () => setUnitIndex(unitIndex + 1)
            : undefined
        }
      />

      <footer className="words-sources">
        <strong>词表说明</strong>
        <p>
          每个年级精选 60
          个高频阅读词、日常词与课堂常见词，按由易到难的练习路线编排；年级是建议，不是美国全国统一或完整的必学词表，可按孩子的水平自由选择。中文仅列常见释义。
        </p>
        <p>
          编排参考：
          <a
            href="https://www.uen.org/earlylearning/word_lists.shtml"
            target="_blank"
            rel="noreferrer"
          >
            Utah Education Network · Fry / Dolch 高频词
          </a>
          、
          <a
            href="https://www.uen.org/core/languagearts/ccr/k5language"
            target="_blank"
            rel="noreferrer"
          >
            K–5 语言与词汇学习要求
          </a>
          。
        </p>
      </footer>
    </section>
  );
}

function WordPractice({
  unit,
  suspended,
  onBusy,
  onSaved,
  onNextUnit,
}: {
  unit: WordUnit;
  suspended: boolean;
  onBusy: (busy: boolean) => void;
  onSaved: (data: WordProgress) => void;
  onNextUnit?: () => void;
}) {
  const [round, setRound] = useState(newWordRound);
  const current = useRef(round);
  const [started, setStarted] = useState(false);
  const [showKeyboard, setShowKeyboard] = useState(true);
  const [notice, setNotice] = useState('');
  const [saveState, setSaveState] = useState<
    'idle' | 'saving' | 'saved' | 'error'
  >('idle');
  const [saveError, setSaveError] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const composing = useRef(false);
  const runId = useRef('');
  const saving = useRef(false);
  const savedId = useRef('');
  const mounted = useRef(true);
  const finished = round.index === unit.words.length;
  const entry = unit.words[round.index];
  const target = entry?.word[round.typed.length] ?? '';

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  useEffect(() => {
    if (started && !finished && !suspended) input.current?.focus();
  }, [started, finished, suspended, round.index]);

  function start() {
    if (saving.current) return;
    const next = newWordRound();
    current.current = next;
    setRound(next);
    runId.current = crypto.randomUUID();
    savedId.current = '';
    setStarted(true);
    setSaveState('idle');
    setSaveError('');
    setNotice('');
  }

  function change(value: string) {
    if (suspended || composing.current || finished || !started) return;
    const next = updateWordInput(current.current, value, unit.words);
    if(next.index === unit.words.length && current.current.index < next.index) finishSkill("words", unit.id);
    current.current = next;
    setRound(next);
    setNotice('');
  }

  async function save() {
    const result = current.current;
    const id = runId.current;
    if (
      result.index !== unit.words.length ||
      !id ||
      saving.current ||
      savedId.current === id
    )
      return;
    saving.current = true;
    onBusy(true);
    setSaveState('saving');
    setSaveError('');
    try {
      const response = await fetch('/api/word-practice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id,
          unitId: unit.id,
          completedWords: result.index,
          mistakes: result.mistakes,
        }),
      });
      const data = await readJsonResponse<WordProgress & { error?: string }>(
        response,
        '暂时无法保存，请重试',
      );
      if (!response.ok) throw new Error(data.error || '暂时无法保存，请重试');
      if (mounted.current) {
        savedId.current = id;
        setSaveState('saved');
        onSaved(data);
      }
    } catch (error) {
      if (mounted.current) {
        setSaveState('error');
        setSaveError(
          error instanceof Error ? error.message : '保存失败，请重试',
        );
      }
    } finally {
      saving.current = false;
      if (mounted.current) onBusy(false);
    }
  }

  return (
    <>
      <div className="words-workspace">
        <section className="words-arena" aria-label={`${unit.title}打字练习`}>
          <div className="words-arena-heading">
            <span>{unit.title}</span>
            <strong>
              {round.index} / {unit.words.length} 词
            </strong>
          </div>
          <progress
            className="words-progress"
            max={unit.words.length}
            value={round.index}
            aria-label="本组完成进度"
          />
          {!started ? (
            <div className="words-start">
              <span className="words-book-icon">
                <BookOpen size={34} aria-hidden="true" />
              </span>
              <h3>认识单词，也练好打字</h3>
              <p>
                先看右侧词卡，再逐个输入英文。
                <br />
                每个词打对后自动进入下一个，不用按 Enter 或点击。
              </p>
              <button className="words-primary" type="button" onClick={start}>
                开始本组练习 <ChevronRight size={18} aria-hidden="true" />
              </button>
              <small>使用英文输入法 · 注意大小写 · 没有时间限制</small>
            </div>
          ) : finished ? (
            <div className="words-finished">
              <span className="words-book-icon">
                <Check size={34} aria-hidden="true" />
              </span>
              <h3>这组单词练完啦！</h3>
              <p>又认识了 {unit.words.length} 个词，继续保持。</p>
              <div className="words-results">
                <div>
                  <strong>{wordAccuracy(unit, round.mistakes)}%</strong>
                  <span>正确率</span>
                </div>
                <div>
                  <strong>{round.mistakes}</strong>
                  <span>输错次数</span>
                </div>
              </div>
              <p className="words-save-status" role="status">
                {saveState === 'saved'
                  ? '本轮记录已保存，换设备登录也能看到进度。'
                  : '本轮记录尚未保存，满意后再保存。'}
              </p>
              {saveError && (
                <p className="words-error" role="alert">
                  {saveError}
                </p>
              )}
              <div className="words-actions">
                <button
                  className="words-primary"
                  type="button"
                  disabled={saveState === 'saving' || saveState === 'saved'}
                  onClick={() => void save()}
                >
                  <Save size={17} aria-hidden="true" />
                  {saveState === 'saving'
                    ? '保存中…'
                    : saveState === 'saved'
                      ? '已保存'
                      : saveState === 'error'
                        ? '重试保存'
                        : '保存记录'}
                </button>
                <button
                  className="words-secondary"
                  type="button"
                  disabled={saveState === 'saving'}
                  onClick={start}
                >
                  <RotateCcw size={16} aria-hidden="true" />
                  再练一次
                </button>
                {onNextUnit && (
                  <button
                    className="words-secondary"
                    type="button"
                    disabled={saveState === 'saving'}
                    onClick={onNextUnit}
                  >
                    下一组 <ChevronRight size={16} aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="words-typing">
              <p
                className="words-counter"
                aria-live="polite"
                aria-atomic="true"
              >
                第 {round.index + 1} 个词 · 先看意思，再打字
                <span className="sr-only">
                  ：{entry.word}，{entry.meaning}
                </span>
              </p>
              <div className="words-target" lang="en" aria-label={entry.word}>
                {Array.from(entry.word).map((letter, index) => (
                  <span
                    key={index}
                    aria-hidden="true"
                    className={
                      index < round.typed.length
                        ? 'is-done'
                        : index === round.typed.length
                          ? 'is-current'
                          : ''
                    }
                  >
                    {letter}
                  </span>
                ))}
              </div>
              <p className="words-meaning">{entry.meaning}</p>
              <label htmlFor={`word-input-${unit.id}`}>
                在这里输入上面的英文单词
              </label>
              <input
                ref={input}
                id={`word-input-${unit.id}`}
                type="text"
                value={round.typed}
                disabled={suspended}
                lang="en"
                inputMode="text"
                autoComplete="off"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                placeholder="用英文键盘输入…"
                aria-describedby="word-feedback"
                data-state={round.feedback}
                onChange={(event) => change(event.currentTarget.value)}
                onPaste={(event) => {
                  event.preventDefault();
                  setNotice('请一个字母一个字母地输入，练习更有效。');
                }}
                onDrop={(event) => event.preventDefault()}
                onCompositionStart={() => {
                  composing.current = true;
                  setNotice('请切换到英文输入法，再逐个输入字母。');
                }}
                onCompositionEnd={(event) => {
                  composing.current = false;
                  event.currentTarget.value = current.current.typed;
                }}
              />
              <p
                id="word-feedback"
                className={`words-feedback ${round.feedback === 'mistake' ? 'is-error' : ''}`}
                aria-live="polite"
              >
                {notice ||
                  (round.feedback === 'mistake'
                    ? `再试试，下一个是 ${target}。请注意大小写。`
                    : target !== target.toLowerCase()
                      ? `首字母 ${target} 要大写：按住 Shift，再按字母键。`
                      : '跟着字母慢慢打，不用着急。')}
              </p>
              <div className="words-actions">
                <span className="words-mistakes">打对后自动进入下一个词</span>
                <span className="words-mistakes">输错 {round.mistakes} 次</span>
              </div>
            </div>
          )}
        </section>
        <aside className="words-cards" aria-label="本组单词和中文释义">
          <h3>
            <BookOpen size={18} aria-hidden="true" />
            本组词卡 <span>{unit.words.length} 词</span>
          </h3>
          <ol>
            {unit.words.map((item, index) => (
              <li
                key={item.word}
                className={
                  index < round.index
                    ? 'is-done'
                    : started && index === round.index
                      ? 'is-active'
                      : ''
                }
              >
                <span className="words-card-number">
                  {index < round.index ? (
                    <Check size={14} aria-label="已完成" />
                  ) : (
                    index + 1
                  )}
                </span>
                <div>
                  <strong lang="en">{item.word}</strong>
                  <span>{item.meaning}</span>
                </div>
              </li>
            ))}
          </ol>
        </aside>
      </div>
      {started && !finished && (
        <section className="words-keyboard" aria-label="单词键盘提示">
          <div>
            <h3>
              <Keyboard size={18} aria-hidden="true" />
              键盘小帮手
            </h3>
            <button
              type="button"
              aria-pressed={showKeyboard}
              onClick={() => setShowKeyboard(!showKeyboard)}
            >
              {showKeyboard ? '隐藏键盘提示' : '显示键盘提示'}
            </button>
          </div>
          {showKeyboard && (
            <MacKeyboard
              target={target}
              pressed={null}
              canDelete={false}
              displayOnly
              lowercase
              onInput={() => {}}
              onDelete={() => {}}
            />
          )}
        </section>
      )}
    </>
  );
}
