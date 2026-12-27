import Phaser from 'phaser';
import { WIDTH } from '../config';
import { applyHd } from '../hd';
import { fillScreen } from '../screen';

/** An empty stage under a scene that is looked at on its own: such scenes go back to whoever opened them. */
export class HubStage extends Phaser.Scene {
  static onEnd: () => void = () => undefined;
  constructor() {
    super('HubStage');
  }
  create(data: { run?: (s: Phaser.Scene) => void }): void {
    // (it was added last: what is shown over it must be over it)
    this.scene.sendToBack();
    const h = fillScreen(this);
    applyHd(this, h);
    this.add.rectangle(0, 0, WIDTH, h, 0x0a1f2c).setOrigin(0, 0);
    for (const e of ['cutscene-done', 'title-card-done', 'hub-closed']) this.events.off(e);
    this.time.delayedCall(60, () => data.run?.(this));
  }
}
