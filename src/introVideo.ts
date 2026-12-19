// Rendered videos (Blender): the intro background (public/assets/brand/intro_bg.mp4) and the title ceremony clips
// (public/assets/ceremony/ceremony_<division>.mp4). They are fetched into blob URLs OUTSIDE the Phaser loader (iOS may hold back a video
// element's data until it plays, which would hang the loader), and a scene that wants one waits for it only a moment; without it the
// scene plays its drawn version.

const cache = new Map<string, Promise<string | null>>();
/** Videos already fetched (url -> blob URL), for code that cannot wait. */
const ready = new Map<string, string>();
let canPlay: boolean | null = null;

function playsMp4(): boolean {
  if (canPlay === null) {
    try {
      const probe = document.createElement('video');
      canPlay = !!probe.canPlayType && probe.canPlayType('video/mp4; codecs="avc1.4D401F"') !== '';
    } catch {
      canPlay = false;
    }
  }
  return canPlay;
}

/** Starts fetching `url` once; resolves to a blob URL, or null if it cannot be had (missing file, no H.264, no network). */
export function prefetchVideo(url: string): Promise<string | null> {
  let p = cache.get(url);
  if (!p) {
    p = (async (): Promise<string | null> => {
      try {
        if (typeof fetch !== 'function' || typeof URL.createObjectURL !== 'function' || !playsMp4()) return null;
        const res = await fetch(url);
        if (!res.ok) return null;
        const blob = await res.blob();
        // a dev server answers a missing file with the index page: only a video counts
        if (blob.type && !blob.type.startsWith('video/')) return null;
        const blobUrl = URL.createObjectURL(blob);
        ready.set(url, blobUrl);
        return blobUrl;
      } catch {
        return null;
      }
    })();
    cache.set(url, p);
  }
  return p;
}

/** The blob URL of `url` if it has been fetched already, else null (no waiting). */
export function readyVideo(url: string): string | null {
  return ready.get(url) ?? null;
}

/** The blob URL of `url` if it is ready within `ms` (null if not fetched yet, missing or late). */
export function videoWithin(url: string, ms: number): Promise<string | null> {
  const p = cache.get(url);
  if (!p) return Promise.resolve(null);
  return Promise.race([p, new Promise<null>((r) => setTimeout(() => r(null), ms))]);
}

let introUrl = '';

/** BootScene: start fetching the intro's video. */
export function preloadIntroVideo(url: string): Promise<string | null> {
  introUrl = url;
  return prefetchVideo(url);
}

/** SplashScene: the intro's video if it is ready within `ms`, else null. */
export function introVideoWithin(ms: number): Promise<string | null> {
  return introUrl ? videoWithin(introUrl, ms) : Promise.resolve(null);
}
