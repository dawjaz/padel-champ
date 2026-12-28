import Phaser from 'phaser';

/**
 * The colour of the page behind the game canvas: it shows in the letterbox bars on screens taller than 9:16 (and under the
 * status and navigation bars of the app). `null` brings back the default of index.html.
 */
let locked = false;
// the last edge colours that were painted (cleared when a scene takes the colour over, so they are painted again afterwards)
let top = '';
let bottom = '';
export function setPageColor(color: string | null): void {
  locked = color !== null;
  top = '';
  bottom = '';
  try {
    document.documentElement.style.background = color ?? '';
    document.body.style.background = color ?? '';
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      const base = meta.getAttribute('data-base') ?? meta.getAttribute('content') ?? '#0a0f2e';
      meta.setAttribute('data-base', base);
      meta.setAttribute('content', color ?? base);
    }
  } catch {
    /* the default page colour stays */
  }
}

/** Share (0..255) steps below which a change of an edge colour is not worth a repaint of the page. */
const EDGE_EPS = 3;
/** The edges are read this long after the screen has changed (the last time when its fade-in is over), and then left alone. */
const SAMPLE_AT = [60, 300, 900];

/**
 * The bars above and below the game (screens taller than 9:16) take the colour of the screen's own top and bottom edge, so they
 * read as part of the picture: shortly after a change of screen two pixels of the finished frame are read (top and bottom row) and the page is
 * painted half in one colour, half in the other. NOT all the time: reading the canvas makes the phone wait for its graphics chip, and
 * three reads a second (v0.243-v0.249) were felt as a stutter in the match. A scene that sets its own colour with `setPageColor` keeps it.
 */
export function followScreenEdges(game: Phaser.Game): void {
  let shown = '';
  let since = 0;
  let taken = SAMPLE_AT.length;
  const render = (): void => {
    if (locked || !top || !bottom) return;
    const css = `linear-gradient(to bottom, ${top} 0, ${top} 50%, ${bottom} 50%, ${bottom} 100%)`;
    document.documentElement.style.background = css;
    document.body.style.background = css;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', top);
  };
  const near = (a: string, b: string): boolean => {
    if (!a || !b) return false;
    const pa = a.match(/\d+/g)?.map(Number) ?? [];
    const pb = b.match(/\d+/g)?.map(Number) ?? [];
    return pa.length === 3 && pb.length === 3 && pa.every((v, i) => Math.abs(v - pb[i]) < EDGE_EPS);
  };
  // The frame is copied (two pixels) right after it is drawn, in the same task, when the canvas still holds it.
  const probe = document.createElement('canvas');
  probe.width = 1;
  probe.height = 2;
  const ctx = probe.getContext('2d', { willReadFrequently: true });
  game.events.on(Phaser.Core.Events.POST_RENDER, () => {
    const now = performance.now();
    let on = '';
    for (const sc of game.scene.scenes) if (sc.sys.settings.visible && sc.sys.settings.status === Phaser.Scenes.RUNNING) on += `${sc.sys.settings.key} `;
    if (on !== shown) {
      shown = on;
      since = now;
      taken = 0;
    }
    if (!ctx || taken >= SAMPLE_AT.length || now - since < SAMPLE_AT[taken]) return;
    taken++;
    const src = game.canvas;
    // the game covers the whole phone: no bars to paint, and reading the canvas makes the phone wait
    if (src.clientHeight >= window.innerHeight - 3) return;
    const w = src.width;
    const h = src.height;
    if (w < 4 || h < 4) return;
    try {
      ctx.clearRect(0, 0, 1, 2);
      ctx.drawImage(src, Math.floor(w / 2), 0, 1, 1, 0, 0, 1, 1);
      ctx.drawImage(src, Math.floor(w / 2), h - 1, 1, 1, 0, 1, 1, 1);
      const d = ctx.getImageData(0, 0, 1, 2).data;
      if (d[3] === 0 || d[7] === 0) return;
      const t = `rgb(${d[0]}, ${d[1]}, ${d[2]})`;
      const b = `rgb(${d[4]}, ${d[5]}, ${d[6]})`;
      if (!near(t, top) || !near(b, bottom)) {
        top = t;
        bottom = b;
        render();
      }
    } catch {
      /* the page keeps its colour */
    }
  });
}
