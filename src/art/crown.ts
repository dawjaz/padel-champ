// The Season Finals champion's crown (ceremony and main menu). Drawn around (0, 0), about 34 px wide at scale 1.
import Phaser from 'phaser';

export function drawCrown(g: Phaser.GameObjects.Graphics): void {
  const pts = [[-15, 8], [-17, -9], [-7.5, -1], [0, -14], [7.5, -1], [17, -9], [15, 8]].map(([x, y]) => new Phaser.Geom.Point(x, y));
  g.fillStyle(0xf5c542, 1).fillPoints(pts, true).lineStyle(1.5, 0x8a5f00, 1).strokePoints(pts, true);
  g.fillStyle(0xff5a7a, 1).fillCircle(0, 3, 2).fillStyle(0x5db4ff, 1).fillCircle(-8, 3.5, 1.5).fillCircle(8, 3.5, 1.5);
}
