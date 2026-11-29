'use client';

import { useEffect } from 'react';

export function SiteLanguage() {
  useEffect(() => {
    if (!document.getElementById('park-language-module')) {
      const script = document.createElement('script');
      script.id = 'park-language-module';
      script.type = 'module';
      script.src = '/locale/site.js';
      document.head.appendChild(script);
    } else {
      window.dispatchEvent(new Event('park-language-mount'));
    }
  }, []);
  return <div data-language-host="" translate="no" />;
}
