import type { Metadata } from 'next';
import { SiteLanguage } from '@/components/site-language';
import './globals.css';
import './dictation.css';
import './word-rain.css';

export const metadata: Metadata = {
  metadataBase: new URL('https://zimu-tanxiandui.songyoujun.chatgpt.site'),
  title: 'Ian’s Learning Park',
  description:
    '练习字母打字、小提琴识谱和三年级袋鼠数学。',
  openGraph: {
    siteName: 'Ian’s Learning Park',
    title: 'Ian’s Learning Park',
    description: '每天开启一个小小的探险，练习打字、识谱和数学解谜。',
    images: [{ url: '/og.png', width: 1200, height: 630 }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Ian’s Learning Park',
    description: '每天开启一个小小的探险，练习打字、识谱和数学解谜。',
    images: ['/og.png'],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <head><link rel="stylesheet" href="/locale/site.css" /></head>
      <body><SiteLanguage />{children}</body>
    </html>
  );
}
