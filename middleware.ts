import { NextResponse, type NextRequest } from 'next/server';
import { getSessionProfileId } from '@/lib/database';

export async function middleware(request: NextRequest) {
  if (await getSessionProfileId(request)) return NextResponse.next();
  const url = new URL(request.url);
  const next = new URL('/', url);
  next.searchParams.set('enter', url.pathname + url.search);
  const response = NextResponse.redirect(next);
  response.headers.set('Cache-Control', 'private, no-store');
  response.headers.set('Vary', 'Cookie');
  return response;
}

export const config = { matcher: ['/alphabet'] };
