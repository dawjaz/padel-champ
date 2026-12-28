import Phaser from 'phaser';
import { HD_SCALE, HEIGHT, WIDTH } from './config';
import { fillScreen, menuFrame, type MenuFrame } from './screen';

/**
 * Call first in every scene's create(): shows the 360 px wide logical screen on the HD_SCALE-times bigger canvas. A menu is laid out on
 * 360x640, which stands in the middle of a taller phone (see `MenuFrame`: its picture has to go on above 0 and below 640); the match and
 * the camp pass their own full height and count from the top. `cover` (a colour) closes the strips above and below the 640 box.
 */
export function applyHd(scene: Phaser.Scene, height = HEIGHT, cover?: number, alpha = 1): MenuFrame {
  fillScreen(scene);
  scene.cameras.main.setZoom(HD_SCALE).centerOn(WIDTH / 2, height / 2);
  const f = menuFrame(scene);
  if (cover === undefined) return f;
  const extra = (scene.scale.gameSize.height / HD_SCALE - height) / 2;
  if (extra <= 0) return f;
  scene.add.rectangle(0, -extra, WIDTH, extra, cover, alpha).setOrigin(0, 0).setDepth(1e6);
  scene.add.rectangle(0, height, WIDTH, extra + 1, cover, alpha).setOrigin(0, 0).setDepth(1e6);
  return f;
}
