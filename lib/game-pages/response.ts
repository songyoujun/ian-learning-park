import { getSessionProfileId } from '@/lib/database';

export async function gamePage(request: Request, name: string, html: string) {
  const url = new URL(request.url);
  const base = '/' + name;
  const headers = { 'Cache-Control': 'private, no-store', Vary: 'Cookie' };
  if (![base, base + '/', base + '/index.html'].includes(url.pathname)) {
    return new Response(null, { status: 404, headers });
  }
  if (!(await getSessionProfileId(request))) {
    const search = new URLSearchParams({ enter: url.pathname + url.search });
    return new Response(null, {
      status: 307,
      headers: { ...headers, Location: '/?' + search },
    });
  }
  return new Response(html, {
    headers: { ...headers, 'Content-Type': 'text/html; charset=utf-8' },
  });
}
