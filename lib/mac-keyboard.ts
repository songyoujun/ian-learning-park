export type MacKey = {
  base: string;
  shift?: string;
  label?: string;
  units?: number;
  guide?: boolean;
};

// Quarter-key units; every row occupies 15 standard keys (60 units).
export const macKeyboardRows: MacKey[][] = [
  [
    { base: '`', shift: '~' },
    ...'1234567890'
      .split('')
      .map((base, i) => ({ base, shift: '!@#$%^&*()'[i] })),
    { base: '-', shift: '_' },
    { base: '=', shift: '+' },
    { base: 'Backspace', label: 'delete ⌫', units: 8 },
  ],
  [
    { base: 'Tab', label: 'tab ⇥', units: 6, guide: true },
    ...'qwertyuiop'.split('').map((base) => ({ base })),
    { base: '[', shift: '{' },
    { base: ']', shift: '}' },
    { base: '\\', shift: '|', units: 6 },
  ],
  [
    { base: 'CapsLock', label: 'caps lock ⇪', units: 7, guide: true },
    ...'asdfghjkl'.split('').map((base) => ({ base })),
    { base: ';', shift: ':' },
    { base: "'", shift: '"' },
    { base: 'Enter', label: 'return ↵', units: 9, guide: true },
  ],
  [
    { base: 'ShiftLeft', label: 'shift ⇧', units: 9, guide: true },
    ...'zxcvbnm'.split('').map((base) => ({ base })),
    { base: ',', shift: '<' },
    { base: '.', shift: '>' },
    { base: '/', shift: '?' },
    { base: 'ShiftRight', label: 'shift ⇧', units: 11, guide: true },
  ],
  [
    { base: 'Fn', label: 'fn', guide: true },
    { base: 'Control', label: '⌃', guide: true },
    { base: 'AltLeft', label: '⌥', guide: true },
    { base: 'MetaLeft', label: '⌘', units: 5, guide: true },
    { base: ' ', label: 'space', units: 22 },
    { base: 'MetaRight', label: '⌘', units: 5, guide: true },
    { base: 'AltRight', label: '⌥', guide: true },
    { base: 'ArrowLeft', label: '←', guide: true },
    { base: 'ArrowVertical', label: '↑ ↓', guide: true },
    { base: 'ArrowRight', label: '→', guide: true },
  ],
];

export const shiftedKeys: Record<string, string> = Object.fromEntries(
  macKeyboardRows
    .flat()
    .filter((key) => key.shift)
    .map((key) => [key.shift!, key.base]),
);
