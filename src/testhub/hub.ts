// The private test page: the whole game under a list of what to check (tests.ts). The list lies over the game; a bar above the game
// leads back and takes the verdict. The tester's own career is kept apart from the players the tests make up.
import { GAME_VERSION } from '../config';
import { hapticsInfo } from '../haptics';
import { Capacitor } from '@capacitor/core';
import { Share } from '@capacitor/share';
import '@fontsource/baloo-2/latin-ext-800.css';
import '@fontsource/nunito/latin-ext-600.css';
import '@fontsource/nunito/latin-ext-700.css';
const KEY = 'padel-champ-26:save';
const MINE = 'portres-test:my-save';
/** Inside the app "PorTres Test" (or with ?phone in a browser): its own list, and the game on the whole screen. */
const PHONE_APP = Capacitor.isNativePlatform() || /[?&]phone\b/.test(location.search);
/** Every round has its own verdicts. */
const STATE = PHONE_APP ? 'portres-test:1.1-phone3' : 'portres-test:1.1-r6';
const FIRST = 'portres-test:1.1';
const read = (k: string): string | null => { try { return localStorage.getItem(k); } catch { return null; } };
const write = (k: string, v: string | null): void => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch { /* kept in memory only */ } };

// before the game reads its save: if the page was closed in the middle of a test, the tester's own career comes back first
const left = read(MINE);
if (left !== null) {
  write(KEY, left === '' ? null : left);
  write(MINE, null);
}

type Verdict = 'ok' | 'bad';
interface State { done: Record<string, Verdict>; notes: Record<string, string>; speed?: Record<string, string>; /** Where the picture stood still: how often, the longest (ms). */ slow?: Record<string, [number, number]>; lang: 'en' | 'es'; gender: 'male' | 'female' }
const state: State = { done: {}, notes: {}, lang: 'en', gender: 'male' };
try { const o = JSON.parse(read(FIRST) ?? '{}'); state.lang = o.lang ?? 'en'; state.gender = o.gender ?? 'male'; } catch { /* the defaults */ }
try { Object.assign(state, JSON.parse(read(STATE) ?? '{}')); } catch { /* a fresh list */ }
const keep = (): void => write(STATE, JSON.stringify(state));
const $ = <T extends HTMLElement = HTMLElement>(id: string): T => document.getElementById(id) as T;

async function start(): Promise<void> {
  const [{ game }, { GROUPS: ROUND1, ROUND2, ROUND3, ROUND4, ROUND5, RETEST: ROUND6, APP_ONLY, stopAll }, { PHONE, PHONE_BEFORE }, { HubStage }, { shareStandIn }, saves, { parseSave }] = await Promise.all([
    import('../main'), import('./tests'), import('./phone'), import('./stage'), import('../share'), import('../save'), import('../save'),
  ]);
  const RETEST = PHONE_APP ? PHONE : ROUND6;
  const GROUPS = [...(PHONE_APP ? [...PHONE_BEFORE, ...ROUND6] : []), ...ROUND5, ...ROUND4, ...ROUND3, ...ROUND2, ...ROUND1];
  type Test = (typeof GROUPS)[number]['tests'][number];
  const all = RETEST.flatMap((g) => g.tests);
  const first = GROUPS.flatMap((g) => g.tests);
  Object.assign(window, { __game: game }); // for automated checks
  if (PHONE_APP) {
    document.body.classList.add('app');
    $('title').textContent = 'PorTres Test: telefon, runda 3';
    $('intro').textContent = 'Dotknij Uruchom. Gra zajmuje cały ekran, a wąska zakładka przy lewej krawędzi wysuwa pasek z ocenami i powrotem do listy.';
    $('h-app').hidden = true;
    $('app').hidden = true;
    $('send').hidden = false;
    $('tab').onclick = () => { $('tab').textContent = document.body.classList.toggle('bar') ? '‹' : '›'; };
  }
  const tuck = (): void => { document.body.classList.remove('bar'); $('tab').textContent = '›'; };
  let now: Test | null = null;
  let own = false;

  // ---------- the list ----------
  const row = (t: Test): HTMLElement => {
    const el = document.createElement('article');
    el.id = `t-${t.id}`;
    const h = document.createElement('h3');
    h.textContent = t.name;
    const p = document.createElement('p');
    p.textContent = t.look;
    const run = document.createElement('button');
    run.className = 'run';
    run.textContent = 'Uruchom';
    run.setAttribute('aria-label', `Uruchom: ${t.name}`);
    run.onclick = () => play(t);
    const ok = mark(t, 'ok', 'Działa');
    const bad = mark(t, 'bad', 'Problem');
    const note = document.createElement('textarea');
    note.id = `n-${t.id}`;
    note.rows = 2;
    note.placeholder = 'Co jest nie tak?';
    note.setAttribute('aria-label', `Uwagi: ${t.name}`);
    note.value = state.notes[t.id] ?? '';
    note.oninput = () => { state.notes[t.id] = note.value; keep(); };
    const acts = document.createElement('div');
    acts.className = 'acts';
    if (t.run) acts.append(run);
    acts.append(ok, bad);
    el.append(h, p, acts, note);
    return el;
  };
  const mark = (t: Test, v: Verdict, text: string): HTMLButtonElement => {
    const b = document.createElement('button');
    b.className = `mark ${v}`;
    b.textContent = text;
    b.onclick = () => {
      if (state.done[t.id] === v) delete state.done[t.id];
      else state.done[t.id] = v;
      keep();
      paint();
    };
    return b;
  };
  for (const g of [...RETEST, ...GROUPS]) {
    const s = document.createElement('section');
    s.id = g.id;
    const h = document.createElement('h2');
    h.textContent = g.name;
    const n = document.createElement('span');
    n.className = 'n';
    h.append(n);
    s.append(h);
    if (g.note) {
      const p = document.createElement('p');
      p.className = 'note';
      p.textContent = g.note;
      s.append(p);
    }
    const box = document.createElement('div');
    box.className = 'rows';
    box.append(...g.tests.map(row));
    s.append(box);
    if (GROUPS.includes(g)) { $('list1').append(s); continue; }
    $('list').append(s);
    const a = document.createElement('a');
    a.textContent = g.name;
    a.href = `#${g.id}`;
    a.onclick = (e) => { e.preventDefault(); s.scrollIntoView({ behavior: 'smooth' }); };
    $('jump').append(a);
  }
  $('app').append(...APP_ONLY.map((x) => { const li = document.createElement('li'); li.textContent = x; return li; }));

  function paint(): void {
    for (const t of [...all, ...first]) {
      const el = $(`t-${t.id}`);
      const v = state.done[t.id];
      el.className = v ?? '';
      el.querySelector('.ok')!.setAttribute('aria-pressed', String(v === 'ok'));
      el.querySelector('.bad')!.setAttribute('aria-pressed', String(v === 'bad'));
    }
    for (const g of [...RETEST, ...GROUPS]) $(g.id).querySelector('.n')!.textContent = `${g.tests.filter((t) => state.done[t.id]).length} z ${g.tests.length}`;
    const n = all.filter((t) => state.done[t.id]).length;
    const bad = all.filter((t) => state.done[t.id] === 'bad').length;
    $('count').textContent = `${PHONE_APP ? 'S' : 'Retest: s'}prawdzone ${n} z ${all.length}${bad ? `, problemy: ${bad}` : ''}`;
    $('fill').style.width = `${(n / all.length) * 100}%`;
    for (const b of document.querySelectorAll<HTMLButtonElement>('[data-lang]')) b.setAttribute('aria-pressed', String(b.dataset.lang === state.lang));
    for (const b of document.querySelectorAll<HTMLButtonElement>('[data-gender]')) b.setAttribute('aria-pressed', String(b.dataset.gender === state.gender));
    if (now) {
      $('b-ok').setAttribute('aria-pressed', String(state.done[now.id] === 'ok'));
      $('b-bad').setAttribute('aria-pressed', String(state.done[now.id] === 'bad'));
    }
  }
  for (const b of document.querySelectorAll<HTMLButtonElement>('[data-lang]')) b.onclick = () => { state.lang = b.dataset.lang as State['lang']; keep(); paint(); };
  for (const b of document.querySelectorAll<HTMLButtonElement>('[data-gender]')) b.onclick = () => { state.gender = b.dataset.gender as State['gender']; keep(); paint(); };

  // ---------- the game ----------
  const cover = (on: boolean): void => {
    $('hub').hidden = !on;
    $('end').hidden = true;
    $('what').hidden = true;
    $('picture').hidden = true;
  };
  const mine = (): void => {
    // the tester's own save goes back, if a test had put another one in its place
    const m = read(MINE);
    if (m === null) return;
    saves.updateSave(() => parseSave(m === '' ? null : m));
    write(MINE, null);
  };
  // how smooth a test was: frames as the phone really showed them (the first moments, breaks and ads do not count)
  let speed: { t: string; from: number; last: number; n: number; ms: number; slow: number; worst: number } | null = null;
  let menuAt = 0;
  let menuWas = 0;
  let seen = '';
  let seenAt = 0;
  /** What the game was doing, in words for the report. */
  const moment = (now: number): string => {
    const m = game.scene.getScene('MatchScene') as unknown as { menu?: unknown[]; replay?: { playing: boolean }; started?: boolean; big?: unknown; pointLive?: boolean } | null;
    let what = seen;
    if (seen.startsWith('Match') && m) what += m.replay?.playing ? ', powtórka' : now - menuAt < 300 ? ', menu się otwiera' : m.menu?.length ? ', wybór' : m.started === false ? ', początek' : m.pointLive ? ', wymiana' : ', między punktami';
    return now - seenAt < 1500 ? `${what}, zaraz po zmianie ekranu` : what;
  };
  const watch = (now: number): void => {
    const on = game.scene.getScenes(true).map((x) => x.scene.key.replace('Scene', '')).join('+');
    if (on !== seen) { seen = on; seenAt = now; }
    const n = (game.scene.getScene('MatchScene') as unknown as { menu?: unknown[] } | null)?.menu?.length ?? 0;
    if (n > 0 && menuWas === 0) menuAt = now;
    menuWas = n;
  };
  // (the clock of the page, not the one the frame brings: in the app the report stayed empty with that)
  const measure = (): void => {
    const now = performance.now();
    const s = speed;
    if (!s) return;
    const d = now - s.last;
    s.last = now;
    if (now - s.from > 2000 && d > 0 && d < 1000) {
      s.n++;
      s.ms += d;
      if (d > 34) {
        s.slow++;
        const w = moment(now);
        const was = (state.slow ??= {})[w] ?? [0, 0];
        state.slow[w] = [was[0] + 1, Math.max(was[1], Math.round(d))];
      }
      s.worst = Math.max(s.worst, d);
    }
    watch(now);
    requestAnimationFrame(measure);
  };
  const clock = (id: string): void => {
    const at = performance.now();
    const idle = !speed;
    speed = { t: id, from: at, last: at, n: 0, ms: 0, slow: 0, worst: 0 };
    if (idle) requestAnimationFrame(measure);
  };
  const clockOff = (): void => {
    const s = speed;
    speed = null;
    if (!s) return;
    if (s.ms < 3000) {
      if (performance.now() - s.from > 8000) { (state.speed ??= {})[s.t] = `pomiar nie wyszedł (${s.n} klatek, ${Math.round(s.ms)} ms)`; keep(); }
      return;
    }
    (state.speed ??= {})[s.t] = `${Math.round((s.n * 1000) / s.ms)} kl./s, przycięcia ${((s.slow * 100) / s.n).toFixed(1)}%, najdłuższe ${Math.round(s.worst)} ms`;
    keep();
  };
  function play(t: Test): void {
    if (!t.run) return;
    if (read(MINE) === null) write(MINE, read(KEY) ?? '');
    now = t;
    own = false;
    $('b-name').textContent = t.name;
    for (const id of ['b-ok', 'b-bad', 'b-what']) $(id).hidden = false;
    cover(false);
    tuck();
    paint();
    game.loop.wake();
    if (PHONE_APP) clock(t.id);
    t.run({ lang: state.lang, gender: state.gender });
  }
  function back(): void {
    clockOff();
    tuck();
    stopAll();
    game.loop.sleep();
    if (!own) mine();
    cover(true);
    paint();
    if (now) $(`t-${now.id}`).scrollIntoView({ block: 'center' });
  }
  $('b-back').onclick = back;
  $('b-what').onclick = () => { $('w-text').textContent = now?.look ?? ''; $('what').hidden = !$('what').hidden; };
  $('w-close').onclick = () => { $('what').hidden = true; };
  $('b-ok').onclick = () => { if (now) { state.done[now.id] = 'ok'; keep(); back(); } };
  $('b-bad').onclick = () => {
    if (!now) return;
    state.done[now.id] = 'bad';
    keep();
    const id = now.id;
    back();
    $(`n-${id}`).focus();
  };
  HubStage.onEnd = () => { $('end').hidden = false; };
  $('e-again').onclick = () => { if (now) play(now); };
  $('e-list').onclick = back;
  shareStandIn.show = (image) => {
    ($('p-img') as HTMLImageElement).src = URL.createObjectURL(image);
    $('picture').hidden = false;
  };
  $('p-close').onclick = () => { $('picture').hidden = true; };
  $('normal').onclick = () => {
    mine();
    now = null;
    own = true;
    tuck();
    $('b-name').textContent = 'Twoja gra';
    for (const id of ['b-ok', 'b-bad', 'b-what']) $(id).hidden = true;
    cover(false);
    stopAll();
    game.loop.wake();
    if (PHONE_APP) clock('own');
    game.scene.start('StudioScene');
  };

  // ---------- the report ----------
  let motor = '';
  if (PHONE_APP) void hapticsInfo().then((x) => { motor = x; });
  const report = (): string => {
    const line = (t: Test): string => `- ${t.name}${state.notes[t.id] ? `: ${state.notes[t.id].trim()}` : ''}`;
    const bad = [...all, ...first].filter((t) => state.done[t.id] === 'bad');
    const noted = [...all, ...first].filter((t) => state.done[t.id] !== 'bad' && state.notes[t.id]?.trim());
    const open = all.filter((t) => !state.done[t.id]);
    const speeds = Object.entries(state.speed ?? {}).map(([id, v]) => `- ${[...all, ...first].find((t) => t.id === id)?.name ?? 'Zwykła gra'}: ${v}`);
    const slow = Object.entries(state.slow ?? {}).sort((a, b) => b[1][0] - a[1][0]).slice(0, 14).map(([k, v]) => `- ${k}: ${v[0]} razy, najdłużej ${v[1]} ms`);
    return [`${PHONE_APP ? 'Test na telefonie' : 'Retest'} PorTres 1.1 (v${GAME_VERSION}): sprawdzone ${all.length - open.length} z ${all.length}`, `Problemy (${bad.length}):`, ...bad.map(line), ...(noted.length ? ['Uwagi:', ...noted.map(line)] : []), ...(speeds.length ? ['Płynność:', ...speeds] : []), ...(slow.length ? ['Kiedy obraz stanął:', ...slow] : []), ...(motor ? [`Wibracje: ${motor}`] : []), `Niesprawdzone (${open.length}): ${open.map((t) => t.name).join('; ')}`, `Ekran ${screen.width}x${screen.height}, x${devicePixelRatio}`, navigator.userAgent].join('\n');
  };
  $('send').onclick = () => void Share.share({ text: report() }).catch(() => undefined);
  $('copy').onclick = () => {
    const text = report();
    const say = (m: string): void => { $('copied').textContent = m; };
    const area = $<HTMLTextAreaElement>('report');
    area.value = text;
    area.hidden = false;
    navigator.clipboard.writeText(text).then(() => say('Skopiowane. Wklej mi to na czacie.'), () => { area.select(); say('Zaznacz tekst poniżej i skopiuj.'); });
  };

  // the game loads under the list; it is ready when its first scene has done its work
  paint();
  game.events.once('ready', () => { if (!game.scene.getScene('HubStage')) game.scene.add('HubStage', HubStage, false); });
  if (game.isBooted && !game.scene.getScene('HubStage')) game.scene.add('HubStage', HubStage, false);
  const wait = window.setInterval(() => {
    const boot = game.scene.getScene('BootScene');
    if (!game.isRunning || !boot || game.scene.isActive('BootScene') || !game.scene.getScenes(true).length) return;
    window.clearInterval(wait);
    stopAll();
    game.loop.sleep();
    document.body.classList.add('ready');
    $('load').textContent = '';
  }, 120);
}
void start();
