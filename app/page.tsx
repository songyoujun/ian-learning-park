'use client';

import { mount } from '../public/world/hub.js';
import { useEffect, useRef } from 'react';

export default function LearningHome() {
  const container = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (container.current) void mount(container.current);
  }, []);
  return (
    <div ref={container} className="world-shell">
      <link rel="stylesheet" href="/world/garden.css" />
      <main className="w-wrap">
        <h1>Ian’s Learning Park</h1>
        <p>正在检查登录状态…</p>
      </main>
    </div>
  );
}
