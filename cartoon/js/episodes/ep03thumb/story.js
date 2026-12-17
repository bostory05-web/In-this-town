// Ep3 cover (vertical): the dust blow-back frame from shot 1, with two big words and a hook line.
import { SHOTS as EP } from '../ep03/story.js';

export const FPS = 30;
export const GRAIN = 0.0;
function words(ctx) {
  ctx.save(); ctx.setTransform(ctx.__base); ctx.lineJoin = 'round'; ctx.textAlign = 'center';
  const big = (txt, x, y, size, col) => { ctx.font = `${size}px Lucky`; ctx.lineWidth = size * 0.2; ctx.strokeStyle = '#1b1418'; ctx.strokeText(txt, x, y); ctx.fillStyle = col; ctx.fillText(txt, x, y); };
  ctx.save(); ctx.translate(540, 0); ctx.rotate(-0.04);
  big('WE ALL', 0, 250, 190, '#FFE600'); big('DID THIS', 0, 440, 190, '#FFE600');
  ctx.restore();
  big('90s KIDS KNOW', 540, 1820, 110, '#ffffff');
  ctx.restore();
}
export const SHOTS = [{ name: 'T cover', dur: 1, cues: [], draw(ctx) { EP[0].draw(ctx, 1.28); words(ctx); } }];
