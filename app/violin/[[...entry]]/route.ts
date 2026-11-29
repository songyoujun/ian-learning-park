import html from '@/lib/game-pages/violin.html?raw';
import { gamePage } from '@/lib/game-pages/response';

export function GET(request: Request) {
  return gamePage(request, 'violin', html);
}
