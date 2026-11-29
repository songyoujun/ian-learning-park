'use client';

import { macKeyboardRows, shiftedKeys } from '@/lib/mac-keyboard';

export function MacKeyboard({
  target,
  pressed,
  canDelete,
  onInput,
  onDelete,
  displayOnly = false,
  lowercase = false,
}: {
  target: string;
  pressed: string | null;
  canDelete: boolean;
  onInput: (key: string) => void;
  onDelete: () => void;
  displayOnly?: boolean;
  lowercase?: boolean;
}) {
  const targetBase = shiftedKeys[target] ?? target.toLowerCase();
  const pressedBase = pressed
    ? (shiftedKeys[pressed] ?? pressed.toLowerCase())
    : null;
  const needsShift = /^[A-Z]$/.test(target) || Boolean(shiftedKeys[target]);
  return (
    <div className="keyboard-wrap" aria-label="Mac 美式键盘打字区">
      {macKeyboardRows.map((row, index) => (
        <div className="keyboard-row" key={index}>
          {row.map((key) => {
            const isTarget = key.base === targetBase;
            const shiftHint = needsShift && key.base.startsWith('Shift');
            const label =
              key.base === ' '
                ? '空格键'
                : key.base === 'Backspace'
                  ? 'Delete 退格键'
                  : `按键 ${key.label ?? (lowercase ? key.base : key.base.toUpperCase())}`;
            const classes = `keycap ${key.label ? 'keycap-special' : ''} ${key.base.startsWith('Arrow') ? 'keycap-arrow' : ''} ${isTarget || shiftHint ? 'is-target' : ''} ${key.base === pressedBase ? 'is-pressed' : ''}`;
            const content = (
              <>
                {key.shift && (
                  <span className="key-shift" aria-hidden="true">
                    {key.shift}
                  </span>
                )}
                <span className="key-main">
                  {key.label ?? (lowercase ? key.base : key.base.toUpperCase())}
                </span>
                {(key.base === 'f' || key.base === 'j') && (
                  <span className="key-bump" aria-hidden="true" />
                )}
              </>
            );
            const style = { gridColumn: `span ${key.units ?? 4}` };
            if (key.base === 'ArrowVertical')
              return (
                <span
                  className="keycap-arrow-pair"
                  key={key.base}
                  style={style}
                  aria-label="上、下方向键，键位参考"
                >
                  <span className="keycap keycap-guide">↑</span>
                  <span className="keycap keycap-guide">↓</span>
                </span>
              );
            if (key.guide || displayOnly)
              return (
                <span
                  key={key.base}
                  className={`${classes} keycap-guide`}
                  style={style}
                  title="键位参考，请使用实体键盘"
                  aria-label={`${label}，键位参考${isTarget ? '，当前目标' : ''}`}
                >
                  {content}
                </span>
              );
            return (
              <button
                type="button"
                key={key.base}
                tabIndex={-1}
                className={classes}
                style={style}
                aria-label={`${label}${key.shift ? `，Shift 符号 ${key.shift}` : ''}${isTarget ? '，当前目标' : ''}`}
                disabled={key.base === 'Backspace' && !canDelete}
                onClick={() =>
                  key.base === 'Backspace'
                    ? onDelete()
                    : onInput(isTarget ? target : key.base)
                }
              >
                {content}
              </button>
            );
          })}
        </div>
      ))}
      <p className="keyboard-layout-note">Mac 美式键盘 · 打字区</p>
    </div>
  );
}
