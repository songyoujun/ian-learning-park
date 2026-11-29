'use client';
import { finishSkill } from '@/lib/skill-client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ALPHABET, advanceRace, newRace } from '@/lib/alphabet-race';
import { readJsonResponse } from '@/lib/client-response';
import { MacKeyboard } from '@/components/mac-keyboard';

type Bests = {
  fastest: { elapsedMs: number; mistakes: number } | null;
  flawlessMs: number | null;
};
const seconds = (ms: number) => (ms / 1000).toFixed(2);

export function AlphabetRace({ suspended }: { suspended: boolean }) {
  const [mode, setMode] = useState<'guided' | 'blind'>(() => typeof window !== 'undefined' && new URLSearchParams(location.search).get('mode') === 'blind' ? 'blind' : 'guided');
  return (
    <>
      <div className="race-mode-picker">
        <div
          className="race-mode-buttons"
          role="group"
          aria-label="选择 a–z 游戏版本"
        >
          <button
            type="button"
            aria-pressed={mode === 'guided'}
            onClick={() => setMode('guided')}
          >
            ① 键盘提示练习
          </button>
          <button
            type="button"
            aria-pressed={mode === 'blind'}
            onClick={() => setMode('blind')}
          >
            ② 盲打挑战
          </button>
        </div>
        <p>先跟着键盘提示练习，熟悉后再挑战盲打。切换版本会重新开始本轮。</p>
      </div>
      <RaceRound key={mode} mode={mode} suspended={suspended} />
    </>
  );
}

function RaceRound({
  suspended,
  mode,
}: {
  suspended: boolean;
  mode: 'guided' | 'blind';
}) {
  const guided = mode === 'guided';
  const [race, setRace] = useState(() => newRace());
  const current = useRef(race);
  const [clock, setClock] = useState(0);
  const [bests, setBests] = useState<Bests | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [saveState, setSaveState] = useState<
    'idle' | 'saving' | 'saved' | 'error'
  >('idle');
  const [saveError, setSaveError] = useState('');
  const [newBest, setNewBest] = useState(false);
  const [focused, setFocused] = useState(true);
  const runId = useRef('');
  const saving = useRef(false);
  const savedRunId = useRef<string | null>(null);
  const arena = useRef<HTMLDivElement>(null);
  const generation = useRef(0);

  const loadBests = useCallback(async () => {
    const token = generation.current;
    setLoadError(false);
    try {
      const response = await fetch(`/api/alphabet-race?mode=${mode}`, {
        cache: 'no-store',
      });
      const data = await readJsonResponse<Bests>(response, '暂时无法读取纪录');
      if (!response.ok) throw new Error();
      if (token === generation.current) setBests(data);
    } catch {
      if (token === generation.current) setLoadError(true);
    }
  }, [mode]);

  useEffect(() => {
    if (guided) return;
    void loadBests();
    return () => {
      generation.current += 1;
    };
  }, [guided, loadBests]);

  const save = useCallback(async () => {
    const result = current.current;
    const id = runId.current;
    if (
      guided ||
      result.phase !== 'finished' ||
      !id ||
      saving.current ||
      savedRunId.current === id
    )
      return;
    saving.current = true;
    const token = generation.current;
    setSaveState('saving');
    setSaveError('');
    try {
      const response = await fetch('/api/alphabet-race', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode,
          id,
          elapsedMs: Math.max(1, Math.round(result.elapsedMs)),
          mistakes: result.mistakes,
          completedLetters: result.index,
        }),
      });
      const data = await readJsonResponse<Bests & { error?: string }>(
        response,
        '成绩暂时无法保存',
      );
      if (!response.ok) throw new Error(data.error ?? '成绩暂时无法保存');
      savedRunId.current = id;
      if (token !== generation.current) return;
      setBests(data);
      setLoadError(false);
      setSaveState('saved');
    } catch (error) {
      if (token !== generation.current) return;
      setSaveState('error');
      setSaveError(error instanceof Error ? error.message : '成绩暂时无法保存');
    } finally {
      saving.current = false;
    }
  }, [guided, mode]);

  const start = () => {
    if (saving.current) return;
    generation.current += 1;
    current.current = newRace('ready');
    setRace(current.current);
    setClock(0);
    setSaveState('idle');
    setSaveError('');
    savedRunId.current = null;
    setNewBest(false);
    runId.current = crypto.randomUUID();
    arena.current?.focus();
    setFocused(true);
  };

  useEffect(() => {
    if (guided || race.phase !== 'running') return;
    const interval = window.setInterval(() => {
      if (
        current.current.phase === 'running' &&
        current.current.startedAt !== null
      )
        setClock(performance.now() - current.current.startedAt);
    }, 30);
    return () => window.clearInterval(interval);
  }, [guided, race.phase]);

  useEffect(() => {
    const keydown = (event: KeyboardEvent) => {
      if (
        suspended ||
        event.repeat ||
        event.isComposing ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey
      )
        return;
      const element = event.target as HTMLElement | null;
      if (
        element?.isContentEditable ||
        element?.closest('input, textarea, select, button, a')
      )
        return;
      if (
        !['ready', 'running'].includes(current.current.phase) ||
        event.key.length !== 1
      )
        return;
      event.preventDefault();
      const next = advanceRace(current.current, event.key, performance.now());
      current.current = next; // Synchronous state prevents losing rapid keystrokes.
      setRace(next);
      if (next.phase === 'finished') {
        finishSkill('race', mode);
        if (!guided) {
          setClock(next.elapsedMs);
          setNewBest(
            Boolean(
              bests &&
              (!bests.fastest ||
                Math.round(next.elapsedMs) < bests.fastest.elapsedMs),
            ),
          );
        }
      }
    };
    const blur = () => setFocused(false);
    const focus = () => setFocused(true);
    window.addEventListener('keydown', keydown);
    window.addEventListener('blur', blur);
    window.addEventListener('focus', focus);
    return () => {
      window.removeEventListener('keydown', keydown);
      window.removeEventListener('blur', blur);
      window.removeEventListener('focus', focus);
    };
  }, [bests, guided, mode, suspended]);

  const finished = race.phase === 'finished';
  const active = race.phase === 'ready' || race.phase === 'running';
  const accuracy =
    race.index + race.mistakes
      ? Math.round((100 * race.index) / (race.index + race.mistakes))
      : 100;
  return (
    <section
      className={`race-shell ${guided ? 'race-guided' : ''}`}
      aria-labelledby="race-title"
    >
      <div className="race-heading">
        <div>
          <p className="eyebrow">
            {guided ? '26 个小写字母 · 键位练习' : '26 个小写字母 · 速度小游戏'}
          </p>
          <h1 id="race-title">
            {guided ? 'a–z 键盘提示练习' : 'a–z 盲打挑战'}
          </h1>
        </div>
        <span className="race-tag">
          {guided ? '跟着亮起的键，慢慢练熟' : '看屏幕，不看键盘'}
        </span>
      </div>
      <div className="race-grid">
        <div
          className={`race-arena ${race.feedback ? 'has-error' : ''}`}
          ref={arena}
          tabIndex={0}
          aria-label="小写字母挑战输入区"
          onClick={() => arena.current?.focus()}
        >
          <div className={`race-stats ${guided ? 'is-guided' : ''}`}>
            {!guided && (
              <div>
                <span>本次用时</span>
                <strong aria-label="本次用时">
                  {seconds(clock)}
                  <small> 秒</small>
                </strong>
              </div>
            )}
            <div>
              <span>已完成</span>
              <strong>
                {race.index}
                <small> / 26</small>
              </strong>
            </div>
            <div>
              <span>错误次数</span>
              <strong>{race.mistakes}</strong>
            </div>
          </div>
          <div className="race-target">
            <p>
              {finished
                ? '26 个字母，全部完成！'
                : race.phase === 'idle'
                  ? guided
                    ? '小手准备，跟着提示认识键位'
                    : '小手准备，挑战你的速度'
                  : race.phase === 'ready'
                    ? guided
                      ? '按下小写 a，开始练习'
                      : '按下小写 a，开始计时'
                    : '下一个小写字母'}
            </p>
            <div className="race-letter">
              {finished
                ? '🏆'
                : race.phase === 'idle'
                  ? 'a → z'
                  : ALPHABET[race.index]}
            </div>
            <p className="race-feedback" role="status">
              {race.feedback ||
                (finished
                  ? guided
                    ? `练习完成，做得真棒！正确率 ${accuracy}%`
                    : `${newBest && saveState === 'saved' ? '刷新个人速度纪录！' : '完成得真棒！'} 正确率 ${accuracy}%`
                  : guided
                    ? '看下方发亮的小写字母，在实体键盘上按同一个键。'
                    : '只用实体键盘，按顺序输入小写 a 到 z。')}
            </p>
          </div>
          <ol className="alphabet-track" aria-label="字母完成进度">
            {ALPHABET.split('').map((letter, index) => (
              <li
                key={letter}
                className={
                  index < race.index
                    ? 'done'
                    : index === race.index && active
                      ? 'current'
                      : ''
                }
                aria-current={
                  index === race.index && active ? 'step' : undefined
                }
              >
                {letter}
                <span className="sr-only">
                  {index < race.index ? '已完成' : '待输入'}
                </span>
              </li>
            ))}
          </ol>
          <div className="race-actions">
            <div className="race-action-buttons">
              {finished && !guided && (
                <button
                  type="button"
                  className="race-store"
                  disabled={saveState === 'saving' || saveState === 'saved'}
                  onClick={() => void save()}
                >
                  {saveState === 'saving'
                    ? '保存中…'
                    : saveState === 'saved'
                      ? '已保存'
                      : saveState === 'error'
                        ? '重试保存'
                        : '保存记录'}
                </button>
              )}
              <button
                type="button"
                className="race-start"
                onClick={start}
                disabled={saveState === 'saving'}
              >
                {finished
                  ? guided
                    ? '再练一次'
                    : '再挑战一次'
                  : active
                    ? '重新开始'
                    : guided
                      ? '开始练习'
                      : '开始挑战'}
              </button>
            </div>
            <span>
              {guided
                ? active
                  ? '按错不前进；按对后自动进入下一字母。'
                  : '按顺序练习 a 到 z，不计时。'
                : active
                  ? '按错不前进，计时继续；按对后自动进入下一字母。'
                  : finished
                    ? '记录由你选择保存，也可以直接再挑战一次。'
                    : '从按对 a 到按对 z 计时，精确到 0.01 秒。'}
            </span>
          </div>
          {guided && (
            <div className="race-keyboard-guide">
              <MacKeyboard
                target={finished ? '' : ALPHABET[race.index]}
                pressed={null}
                canDelete={false}
                displayOnly
                lowercase
                onInput={() => {}}
                onDelete={() => {}}
              />
              <p className="race-keyboard-note">
                绿色键是下一个字母的位置。请按实体键盘，屏幕键盘只作提示。
              </p>
            </div>
          )}
          {!focused && active && (
            <p className="race-notice">
              {guided
                ? '点击练习区域继续输入。'
                : '点击挑战区域继续输入，计时仍在继续。'}
            </p>
          )}
          {finished && !guided && (
            <div className="race-save" role="status">
              {saveState === 'saving'
                ? '正在保存到你的队员档案…'
                : saveState === 'saved'
                  ? '本轮记录已保存，盲打挑战纪录已更新。'
                  : saveState === 'error'
                    ? `${saveError}，请点击“重试保存”。`
                    : '本轮记录尚未保存。点击“保存记录”才会存入档案；重新开始、切换模式或离开页面将放弃本轮记录。'}
            </div>
          )}
        </div>
        <aside className="race-side">
          {guided ? (
            <div className="race-records">
              <p className="eyebrow">慢慢练，先记住键位</p>
              <h2>提示练习不计时</h2>
              <small>跟着屏幕键盘完成 26 个字母，不用着急。</small>
              <p>
                本轮目标
                <strong>准确输入 a–z</strong>
                <small>熟悉后再切换到盲打挑战，测试速度。</small>
              </p>
            </div>
          ) : (
            <div className="race-records">
              <p className="eyebrow">和昨天的自己比赛</p>
              <h2>盲打挑战纪录</h2>
              <small>这里只记录你点击“保存记录”后保存的盲打成绩。</small>
              <p>
                最快完成
                <strong>
                  {bests?.fastest
                    ? `${seconds(bests.fastest.elapsedMs)} 秒`
                    : '—'}
                </strong>
                <small>
                  {bests?.fastest
                    ? `该次错误 ${bests.fastest.mistakes} 次`
                    : '完成挑战后点击“保存记录”，留下第一份纪录'}
                </small>
              </p>
              <p>
                零失误最快
                <strong>
                  {bests?.flawlessMs != null
                    ? `${seconds(bests.flawlessMs)} 秒`
                    : '—'}
                </strong>
                <small>26 个字母全部一次按对</small>
              </p>
              {loadError && (
                <button type="button" onClick={() => void loadBests()}>
                  纪录读取失败，点此重试
                </button>
              )}
            </div>
          )}
          <div className="race-rules">
            <span aria-hidden="true">🦊</span>
            <h2>狐狸老师的小提示</h2>
            <ol>
              <li>食指先找到 F 和 J 的小凸纹。</li>
              <li>
                {guided
                  ? '看屏幕键盘中发亮的位置，按同一个小写字母。'
                  : '看屏幕上的小写字母，凭记忆找键。'}
              </li>
              <li>先追求零失误，再挑战更快的速度。</li>
            </ol>
            <p>
              请切换英文输入法，并关闭 Caps Lock。
              {guided
                ? '熟悉 a 到 z 后，试试上方的「盲打挑战」。'
                : '挑战中不显示键盘位置提示。'}
            </p>
          </div>
        </aside>
      </div>
    </section>
  );
}
