/**
 * The colour of the page behind the game canvas: it shows in the letterbox bars on screens taller than 9:16 (and under the
 * status and navigation bars of the app). `null` brings back the default of index.html.
 */
export function setPageColor(color: string | null): void {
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
