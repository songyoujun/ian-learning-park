import html from '@/lib/game-pages/kangaroo.html?raw';
import { gamePage } from '@/lib/game-pages/response';

export function GET(request: Request) {
  return gamePage(request, 'kangaroo', html);
}
