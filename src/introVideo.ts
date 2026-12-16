// The rendered background of the intro (public/assets/brand/intro_bg.mp4, made in Blender, see docs/ASSETS.md). It is fetched in the
// background while the game loads (BootScene) and handed to the intro as a blob URL, so the loader never waits on a video element
// (iOS may hold back a video's data until it plays). When the file is not there in time the intro plays its classic version.

let pending: Promise<string | null> | null = null;

/** Starts fetching the video once; resolves to a blob URL, or null if it cannot be had. */
export function preloadIntroVideo(url: string): Promise<string | null> {
  pending ??= (async (): Promise<string | null> => {
    try {
      if (typeof fetch !== 'function' || typeof URL.createObjectURL !== 'function') return null;
      const probe = document.createElement('video');
      if (!probe.canPlayType || !probe.canPlayType('video/mp4; codecs="avc1.4D401F"')) return null;
      const res = await fetch(url);
      if (!res.ok) return null;
      return URL.createObjectURL(await res.blob());
    } catch {
      return null;
    }
  })();
  return pending;
}

/** The blob URL if it is ready within `ms`, else null. */
export function introVideoWithin(ms: number): Promise<string | null> {
  if (!pending) return Promise.resolve(null);
  return Promise.race([pending, new Promise<null>((r) => setTimeout(() => r(null), ms))]);
}
