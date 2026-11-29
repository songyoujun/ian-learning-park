import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: '字母探险队 · Ian’s Learning Park',
};

export default function AlphabetLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <nav aria-label="学习导航" style={{ display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap', padding: '10px 16px', background: '#1d2445', color: 'white', minHeight: 58 }}>
        <a href="/?topic=alphabet" style={{ padding: '10px 14px', border: '1px solid #a7b0d677', borderRadius: 12, color: 'white', textDecoration: 'none', fontSize: 14, fontWeight: 700 }}>字母技能树</a>
        <strong style={{ fontSize: 16 }}>⌨️ 字母探险队</strong><small data-save-status="" aria-live="polite" />
      </nav>
      {children}
    </>
  );
}
