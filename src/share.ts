// Sharing a picture: the phone's own share sheet in the app (@capacitor/share; the picture is first written to the app's cache,
// because the sheet takes files, not data), the browser's sheet on a phone's browser, a plain download elsewhere. No permissions, no
// network, nothing is sent by the game itself.
import { Capacitor } from '@capacitor/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';

export type ShareResult = 'shared' | 'saved' | 'cancelled' | 'failed';

const base64 = (b: Blob): Promise<string> =>
  new Promise((ok, no) => {
    const r = new FileReader();
    r.onload = () => ok(String(r.result).split(',')[1] ?? '');
    r.onerror = () => no(r.error);
    r.readAsDataURL(b);
  });

/** The player closed the sheet (every platform words it in its own way): not an error. */
export const wasCancelled = (e: unknown): boolean => {
  const x = e as { name?: string; message?: string } | null;
  return x?.name === 'AbortError' || /cancel|abort/i.test(x?.message ?? '');
};

/** A file name that every phone takes: "portres-club-cup-warsaw.jpg". */
export const fileNameOf = (...parts: string[]): string =>
  `${['portres', ...parts].join('-').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')}.jpg`;

/** The test page (src/testhub) runs in a frame that may neither share nor download: it shows the picture instead. */
export const shareStandIn: { show: ((image: Blob, text: string) => void) | null } = { show: null };

export async function shareImage(image: Blob, name: string, text: string): Promise<ShareResult> {
  try {
    if (Capacitor.isNativePlatform()) {
      const { uri } = await Filesystem.writeFile({ path: name, data: await base64(image), directory: Directory.Cache });
      await Share.share({ text, files: [uri], dialogTitle: text });
      return 'shared';
    }
    if (shareStandIn.show) {
      shareStandIn.show(image, text);
      return 'shared';
    }
    const file = new File([image], name, { type: image.type });
    if (navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file], text });
      return 'shared';
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(image);
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
    return 'saved';
  } catch (e) {
    return wasCancelled(e) ? 'cancelled' : 'failed';
  }
}
