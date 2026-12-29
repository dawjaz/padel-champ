import { SPECIALS } from '../game/catalog';
// What to check in 1.1, and how to get there in one touch. The page's words are Polish (the owner's); the game keeps its own languages.
import { startVariant, type Variant } from '../scenes/startShow';
import type Phaser from 'phaser';
import { game } from '../main';
import { activeBracket, enterEvent, entryCheck, reportMatch } from '../career/careerFlow';
import { CUPS, recordCup, emptyShelf } from '../career/cups';
import { GEAR, syncUnlocks } from '../career/gear';
import { ceremonyOf } from '../career/honours';
import { heroLook, newProfile, withGender, xpToReach, type Profile } from '../career/profile';
import { eventsOfWeek } from '../career/season';
import { divisionById } from '../career/tournament';
import { newWardrobe, type Wardrobe } from '../career/wardrobe';
import playersData from '../data/players.json';
import { SHOTS } from '../game/catalog';
import type { MatchScore } from '../game/scoring';
import type { Appearance, Gender } from '../game/types';
import type { Lang } from '../i18n';
import { newPurchases } from '../monetization';
import { defaultSave, getSave, updateSave, type SaveData } from '../save';
import type { CutOccasion } from '../art/cutscenes';
import { playCeremony, type CeremonyInfo } from '../scenes/CeremonyScene';
import { MatchScene } from '../scenes/MatchScene';
import { showTitleCard } from '../scenes/TitleCardScene';
import { openLessons } from '../tutorial/tips';
import { HubStage } from './stage';

export interface Options { lang: Lang; gender: Gender }
export interface Test { id: string; name: string; look: string; /** null: something to do by hand, outside the page. */ run: ((o: Options) => void) | null }
export interface Group { id: string; name: string; note?: string; tests: Test[] }

// ---------- getting there ----------

/** What the next match does by itself: its score, and whether every shot of the hero wins the point. */
const aid: { score: Partial<MatchScore> | null; wins: boolean; server: 0 | 1; porTres: boolean } = { score: null, wins: false, server: 0, porTres: false };

type Inside = Phaser.Scene & Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
const inside = MatchScene.prototype as unknown as Record<string, (...a: unknown[]) => unknown>;
const toss = inside.coinToss;
inside.coinToss = function (this: Inside): void {
  if (!aid.score) {
    toss.call(this);
    return;
  }
  this.matchScore = { ...this.matchScore, ...aid.score };
  this.server = aid.server;
  this.started = true;
  this.refreshScore();
  this.beginPoint();
  if (!aid.porTres) return;
  // the hero's Por Tres goes out over the side wall, with an opponent near enough to run after it
  this.time.delayedCall(900, () => {
    this.clearMenu();
    this.point = this.practiceState(0, getSave().profile.heroSide === 'right' ? 1 : 0);
    for (const [id, v] of Object.entries(this.views as Record<string, { side: number }>)) if (v.side === 1) this.pos[id] = { x: Math.sign(this.pos[id].x) * 4, z: 8 };
    this.ballH = 2.4;
    this.ballToHand(this.heroId);
    const chance = Math.random;
    Math.random = () => chance() * 0.5;
    try {
      this.performHit(SHOTS.find((s) => s.id === 'smash_x3'), chance() < 0.5 ? 'parallel' : 'cross', undefined, { force: 'winner', ignoreRequires: true, timing: 0.9 });
    } finally {
      Math.random = chance;
    }
  });
};
const hit = inside.performHit;
inside.performHit = function (this: Inside, ...a: unknown[]): unknown {
  const st = this.point as { holder: number; hitterIdx: number };
  if (aid.wins && !this.practice && st.holder === 0 && st.hitterIdx === (getSave().profile.heroSide === 'right' ? 1 : 0)) a[3] = { ...((a[3] as object) ?? {}), force: 'winner' };
  return hit.apply(this, a);
};

export function stopAll(): void {
  for (const s of game.scene.scenes) if (s.scene.isActive() || s.scene.isPaused() || s.scene.isSleeping()) game.scene.stop(s.scene.key);
}
export function open(key: string, data: object = {}): void {
  stopAll();
  game.scene.start(key, data);
}
/** Runs something over the empty stage; the page says when it is over. */
const onStage = (run: (s: Phaser.Scene) => void): void => open('HubStage', { run });

interface Player { level?: number; week?: number; looks?: boolean; wear?: Partial<Wardrobe>; cups?: boolean; titles?: number; tips?: boolean; change?: (p: Profile) => Profile }
/** A player made for the test. Your own career is kept apart (hub.ts) and comes back with "Zagraj normalnie". */
function player(o: Options, x: Player = {}): Profile {
  aid.score = null;
  aid.wins = false;
  aid.server = 0;
  aid.porTres = false;
  let p: Profile = withGender(newProfile(), o.gender);
  const level = x.level ?? 14;
  const season = p.career.season;
  let shelf = emptyShelf();
  if (x.cups !== false) CUPS.slice(0, 11).forEach((c, i) => { shelf = recordCup(shelf, c.id, i % 3 ? 'gold' : 'silver', season); });
  p = { ...p, xp: xpToReach(level) + 200, coins: 12450, inventory: syncUnlocks(p.inventory, level), cups: shelf, wardrobe: { ...newWardrobe(), ...x.wear }, career: { ...p.career, week: x.week ?? 24, active: null, titles: x.titles ?? 7 } };
  if (x.change) p = x.change(p);
  updateSave((): SaveData => ({
    ...defaultSave(),
    settings: { ...defaultSave().settings, language: o.lang, tutorialSeen: true },
    stats: { played: 41, won: 29, lost: 12 },
    tips: { ...defaultSave().tips, off: !x.tips },
    profile: p,
    purchases: x.looks ? { pro: false, looks: ['portres_starter', 'portres_outfit_marea', 'portres_outfit_solera', 'portres_outfit_nocturno', 'portres_rackets_1', 'portres_celebrations_1', 'portres_trails_1'] } : newPurchases(),
    seasonIntro: 99,
  }));
  return p;
}
const inTournament = (p: Profile): Profile => {
  const e = eventsOfWeek(p.career.week).find((ev) => entryCheck(p, ev) === null);
  return (e && enterEvent(p, e.id, 7)) || p;
};
const match = (o: Options, score: Partial<MatchScore> | null, x: Player & { wins?: boolean; server?: 0 | 1 } = {}): void => {
  player(o, x);
  aid.score = score;
  aid.wins = x.wins ?? false;
  aid.server = x.server ?? 0;
  open('MatchScene', { practice: null, career: null });
};
/** Your Por Tres, and an opponent runs after it. */
export const porTres = (o: Options): void => {
  player(o);
  aid.score = { points: [3, 0] };
  aid.porTres = true;
  open('MatchScene', { practice: null, career: null });
};
/** Theirs: you run. */
export const yourRun = (o: Options): void => {
  player(o);
  open('MatchScene', { practice: 'court', career: null });
  const s = game.scene.getScene('MatchScene') as Inside;
  // (the scene may be up already, or come up with the next frame)
  setTimeout(() => {
    if (!s.scene.isActive() || s.practice !== 'court') return;
    s.court.sit = 'runout';
    s.clearMenu();
    s.courtRunOut();
  }, 900);
};
export const screen = (key: string, data: object = {}, x: Player = {}) => (o: Options): void => {
  player(o, x);
  open(key, data);
};
const person = (p: { name: string; appearance: unknown }): { name: string; appearance: Appearance } => ({ name: p.name, appearance: p.appearance as Appearance });

const cutscene = (occasion: CutOccasion, variant: string) => (o: Options): void => {
  const p = player(o, { looks: true, wear: { outfit: 'marea', racket: 'ola' } });
  const cast = { hero: { name: p.name, appearance: heroLook(p) }, partner: person(playersData.you[1]), opponents: playersData.cpu.map(person), event: 'Regional Open', city: 'Madrid', round: 'FINAL', cup: { division: 'gold', city: 'Madrid', symbol: 'crown', metal: 'gold' } };
  onStage((s) => {
    const go = (): void => {
      s.events.once('cutscene-done', () => HubStage.onEnd());
      s.scene.launch('CutsceneScene', { occasion, variant, short: false, cast, under: 'HubStage' });
      s.scene.pause();
    };
    if (occasion !== 'tourStart' || s.textures.exists('city_madrid')) return go();
    s.load.image('city_madrid', `${import.meta.env.BASE_URL}assets/cities/city_madrid.jpg`);
    s.load.once('complete', go);
    s.load.start();
  });
};
/** A city that really has this tournament. */
const cityOf = (division: string): string => (CUPS.filter((c) => c.division === division)[1] ?? CUPS.find((c) => c.division === division))!.city;
const ceremony = (division: string, first: boolean, card = false) => (o: Options): void => {
  const city = cityOf(division);
  const p = player(o, { cups: false, titles: first ? 1 : 9 });
  const info: CeremonyInfo = {
    kind: ceremonyOf(division)!, division, divisionName: divisionById(division)!.name, city, season: 2, first, short: false,
    hero: { name: p.name, appearance: heroLook(p) }, mate: person(playersData.you[1]), rival: person(playersData.cpu[0]),
    numbers: { won: 412, titles: 86, longestRally: 34, rankPoints: 12480 },
  };
  onStage((s) => playCeremony(s, info, () => (card ? showTitleCard(s, { division, city, season: 2 }, () => HubStage.onEnd()) : HubStage.onEnd())));
};
const card = (division: string, wear: Partial<Wardrobe>) => (o: Options): void => {
  const city = cityOf(division);
  player(o, { looks: true, wear });
  onStage((s) => showTitleCard(s, { division, city, season: 2 }, () => HubStage.onEnd()));
};
/** The real way: the last round of a Club Cup, one point from the title. */
const clubFinal = (o: Options): void => {
  player(o, {
    level: 3, week: 1, cups: false, titles: 0, looks: true, wear: { trail: 'fire', cele: 'maestro' },
    change: (p) => {
      const e = eventsOfWeek(1).find((ev) => ev.division === 'club');
      let q = (e && enterEvent(p, e.id, 7)) || p;
      for (let i = 0; i < 6; i++) {
        const b = activeBracket(q);
        if (!b || q.career.active!.results.length >= b.roundNames.length - 1) break;
        q = reportMatch(q, true, { xp: 60, coins: 30 }).profile;
      }
      return q;
    },
  });
  aid.score = { games: [1, 0], points: [3, 0] };
  aid.wins = true;
  open('BracketScene', { fresh: false });
};
const practice = (wear: Partial<Wardrobe> = {}) => (o: Options): void => {
  const p = player(o, { looks: true, wear });
  open('MatchScene', { practice: 'court', career: null, tryOn: { honours: p.honours, wardrobe: p.wardrobe } });
};
const locker = (slot: string, id: string, looks = false) => screen('WardrobeScene', { from: 'TitleScene', show: { slot, id } }, { looks });

// ---------- the list ----------

const MATCH_POINT: Partial<MatchScore> = { games: [1, 0], points: [3, 0] };
const drops = (): object => ({ drops: [1, 14, 23, 40].map((i, n) => ({ kind: 'gear', item: GEAR.filter((g) => g.slot !== 'bag')[i], duplicate: n === 3, coins: 40 })), packName: 'Premium Pack', packId: 'premium' });
export const result = (x: object) => ({ winner: 0, games: [2, 1], reward: { xp: 120, coins: 60 }, career: true, ...x });

export const GROUPS: Group[] = [
  {
    id: 'match', name: 'W meczu', note: 'Mecz zaczyna się od razu w ważnym momencie. Przy testach z dopiskiem „łatwa piłka” każde Twoje uderzenie wygrywa punkt.',
    tests: [
      { id: 'full', name: 'Cały szybki mecz', look: 'Zwykły mecz od rzutu monetą. Gracze zginają łokcie i kolana naturalnie, obracają się zamiast przeskakiwać, stopy stoją na korcie. Szum hali rośnie z długością wymiany. Gra się nie przycina.', run: (o) => match(o, null) },
      { id: 'mp', name: 'Punkt meczowy dla Ciebie', look: 'Światło skupia się na korcie, hala cichnie, słychać bicie serca, na telefonie z Androidem czuć je w dłoni. Napis MATCH POINT. Zwykła trudność.', run: (o) => match(o, MATCH_POINT) },
      { id: 'mpcpu', name: 'Punkt meczowy przeciwników', look: 'Ten sam nastrój, ale napis w kolorze pomarańczowym. Oni serwują.', run: (o) => match(o, { games: [0, 1], points: [0, 3] }, { server: 1 }) },
      { id: 'star', name: 'Star Point', look: 'Przy trzeciej równowadze jeden punkt decyduje o gemie. Napis STAR POINT i nastrój wielkiego punktu.', run: (o) => match(o, { points: [3, 3], deuce: 3 }) },
      { id: 'perfect', name: 'PERFECT na korcie treningowym', look: 'Wybierz uderzenie z dopiskiem (ring) i dotknij, gdy pierścień zejdzie się na piłce. Przy PERFECT świat staje na moment, jest złoty błysk przy rakiecie i głębszy dźwięk. Bez białego błysku całego ekranu. Pauza prowadzi stąd do szatni.', run: practice() },
      { id: 'replay', name: 'Powtórka po wygranym gemie', look: 'Łatwa piłka: wygraj punkt. Zobaczysz swoje uderzenie jeszcze raz, z bliska i wolno, z prędkością piłki. Dotknięcie pomija powtórkę.', run: (o) => match(o, { points: [3, 0] }, { wins: true }) },
      { id: 'matchwin', name: 'Wygrany mecz bez kupionej celebracji', look: 'Łatwa piłka: wygraj punkt. Powtórka, konfetti, scenka po meczu, ekran wyniku. Nic nie nachodzi na siebie.', run: (o) => match(o, MATCH_POINT, { wins: true }) },
      { id: 'trailfire', name: 'Ślad piłki: Fuego', look: 'Tylko Twoje uderzenia mają ognisty ślad i znak na korcie, piłki innych zostają zwykłe. Piłkę cały czas dobrze widać.', run: (o) => match(o, { points: [1, 0] }, { looks: true, wear: { trail: 'fire' } }) },
      { id: 'trailice', name: 'Ślad piłki: Hielo', look: 'To samo z lodem.', run: (o) => match(o, { points: [1, 0] }, { looks: true, wear: { trail: 'ice' } }) },
      { id: 'trailneon', name: 'Ślad piłki: Neon', look: 'To samo z neonem.', run: (o) => match(o, { points: [1, 0] }, { looks: true, wear: { trail: 'neon' } }) },
      { id: 'celegame', name: 'Celebracja po gemie: Archer', look: 'Łatwa piłka: wygraj punkt. Po powtórce kamera podjeżdża do bohatera i strzela z łuku. Dotknij w trakcie: celebracja się kończy, gra idzie dalej.', run: (o) => match(o, { points: [3, 0] }, { wins: true, looks: true, wear: { cele: 'archer', outfit: 'solera', racket: 'feria' } }) },
      { id: 'celematch', name: 'Celebracja po meczu: Maestro', look: 'Łatwa piłka: wygraj punkt. Bohater dyryguje trybunami i kłania się, napis MATCH WON!, konfetti, potem ekran wyniku.', run: (o) => match(o, MATCH_POINT, { wins: true, looks: true, wear: { cele: 'maestro', outfit: 'debut', racket: 'debut' } }) },
      { id: 'title', name: 'Prawdziwy finał Club Cup, od drabinki do karty', look: 'Najważniejszy test. Dotknij PLAY MATCH, łatwa piłka daje tytuł. Po kolei: celebracja, klip pucharu, karta tytułu, podsumowanie z przyciskiem SHARE.', run: clubFinal },
    ],
  },
  {
    id: 'camp', name: 'Obóz treningowy', note: 'Postacie mają być tak duże jak w meczu. Punktacja i trudność bez zmian.',
    tests: [
      { id: 'camp1', name: 'Target practice', look: 'Wielkość postaci, ta sama kamera co w meczu, nic nie zasłania pól.', run: screen('MinigameScene', { game: 'targets', training: true }) },
      { id: 'camp2', name: 'Serve and return', look: 'Jak wyżej, przy serwisie i returnie.', run: screen('MinigameScene', { game: 'serve', training: true }) },
      { id: 'camp3', name: 'Timing', look: 'Jak wyżej, przy pierścieniu.', run: screen('MinigameScene', { game: 'timing', training: true }) },
      { id: 'camp4', name: 'Smash show ze śladem Fuego', look: 'Jak wyżej. Twoje smecze zostawiają ognisty ślad.', run: screen('MinigameScene', { game: 'smash', training: true }, { looks: true, wear: { trail: 'fire' } }) },
    ],
  },
  {
    id: 'room', name: 'Szatnia', note: 'Przesuwaj rząd kart palcem. Kupno jest tu na niby: przycisk pokazuje FREE (TEST).',
    tests: [
      { id: 'room1', name: 'Stroje', look: 'Dotknij Marea, Solera, Nocturno i Debut. Bohater od razu się przebiera i reaguje. Obróć go palcem, dotknij go. Nagrody za tytuły mają puchar i podpowiedź, jak je zdobyć.', run: locker('outfit', 'marea') },
      { id: 'room2', name: 'Rakiety', look: 'Ola, Feria, Voltio, Debut. Bohater ogląda rakietę.', run: locker('racket', 'ola') },
      { id: 'room3', name: 'Ślady piłki', look: 'Każdy wybór kończy się smeczem z danym śladem: rakieta trafia w piłkę, dźwięk pasuje do obrazu.', run: locker('trail', 'fire') },
      { id: 'room4', name: 'Celebracje', look: 'Archer, Serenade, Torero, Maestro, Sky Salute. Ruchy naturalne, nic się nie łamie.', run: locker('cele', 'archer') },
      { id: 'room5', name: 'Próba na korcie', look: 'Smecz ze śladem Neon, po wygranej piłce celebracja Torero. Pauza wraca do szatni z tym samym zestawem.', run: practice({ outfit: 'nocturno', racket: 'voltio', trail: 'neon', cele: 'torero' }) },
      { id: 'room6', name: 'Kupno na niby', look: 'Dotknij BUY. Gwiazdki, okrzyk trybun, napis IT IS YOURS!. Wróć strzałką: bohater w menu ma to na sobie, a po dotknięciu robi swoją celebrację.', run: locker('cele', 'serenade') },
    ],
  },
  {
    id: 'shop', name: 'Sklep',
    tests: [
      { id: 'shop1', name: 'Zakładka LOOKS', look: 'Debut Pack z żywym bohaterem, 3 stroje i 3 zestawy. Dotknięcie karty prowadzi do szatni. Napis, że statystyki się nie zmieniają.', run: screen('LooksScene', { from: 'TitleScene' }) },
      { id: 'shop2', name: 'Zakładka PACKS', look: 'Paczki za monety i boosty jak dotąd, zmieszczone pod zakładkami.', run: screen('ShopScene', { from: 'TitleScene' }) },
      { id: 'shop3', name: 'PACKS z darmową paczką', look: 'Darmową paczkę otwiera przycisk na jej własnej karcie.', run: screen('ShopScene', { from: 'TitleScene' }, { change: (p) => ({ ...p, inventory: { ...p.inventory, packs: { ...p.inventory.packs, gear: 2, premium: 1 } } }) }) },
      { id: 'shop4', name: 'Sklep w trakcie turnieju', look: 'Na ekranie głównym dotknij SHOP: otwiera się LOOKS. PACKS mówi, żeby najpierw skończyć turniej.', run: screen('TitleScene', {}, { change: inTournament }) },
    ],
  },
  {
    id: 'home', name: 'Ekran główny',
    tests: [
      { id: 'home1', name: 'Żywe menu', look: 'Arena na cały telefon, bohater podbija piłkę i wodzi za nią wzrokiem. Dotknij go trzy razy, za każdym razem świętuje inaczej. Pod CAREER widać następny turniej.', run: screen('TitleScene') },
      { id: 'home2', name: 'Menu z własną celebracją i strojem', look: 'Bohater w Solera, pierwsze dotknięcie to Archer.', run: screen('TitleScene', {}, { looks: true, wear: { outfit: 'solera', racket: 'feria', cele: 'archer' } }) },
      { id: 'home3', name: 'Menu w trakcie turnieju', look: 'HERO jest przygaszony, CAREER prowadzi do drabinki.', run: screen('TitleScene', {}, { change: inTournament }) },
      { id: 'home4', name: 'Ekran startowy TAP TO PLAY', look: 'Obraz sięga od góry do dołu, bez pasów.', run: screen('StartScene') },
    ],
  },
  {
    id: 'card', name: 'Karta tytułu', note: 'Tutaj SHARE pokazuje gotowy obrazek. Menu udostępniania otworzy się dopiero w aplikacji.',
    tests: [
      { id: 'card1', name: 'Club Cup, własny sprzęt', look: 'Karta wlatuje z obrotem, przechyla się pod palcem i błyszczy. Napisy czytelne. Dotknij SHARE i obejrzyj obrazek.', run: card('club', {}) },
      { id: 'card2', name: 'PT Gold w stroju Nocturno', look: 'Inny puchar, inne miasto, bohater w kupionym stroju i z rakietą Voltio.', run: card('gold', { outfit: 'nocturno', racket: 'voltio' }) },
      { id: 'card3', name: 'Season Finals', look: 'Największy puchar mieści się na karcie.', run: card('finals', { outfit: 'debut', racket: 'debut' }) },
      { id: 'card4', name: 'Karta z gabloty', look: 'Dotknij złotego pucharu, potem SHARE. Po CONTINUE wracasz do gabloty.', run: screen('CupsScene', { from: 'TitleScene' }) },
      { id: 'card5', name: 'Karta z podsumowania turnieju', look: 'Przycisk SHARE obok wyniku.', run: screen('ResultScene', result({ finished: { event: 'Regional Open Warsaw', roundsWon: 3, champion: true, prize: { coins: 420, xp: 600, rank: 90 }, matches: { xp: 300, coins: 180 }, cup: { id: 'Warsaw|regional', city: 'Warsaw', division: 'regional', kind: 'gold' } } })) },
    ],
  },
  {
    id: 'cer', name: 'Ceremonie tytułów', note: 'We wszystkich: złoty napis ma od początku właściwą wielkość (wcześniej na moment był dwa razy za duży).',
    tests: [
      { id: 'cer1', name: 'Club Cup, pierwszy tytuł', look: 'Nowy klip: mały puchar pod girlandą żarówek, 5 sekund, potem karta.', run: ceremony('club', true, true) },
      { id: 'cer2', name: 'Club Cup, kolejny tytuł', look: 'Tylko ostatnie 3 sekundy klipu, bez mignięcia ciemnym obrazem na początku.', run: ceremony('club', false) },
      { id: 'cer3', name: 'Regional Open, pierwszy tytuł', look: 'Nowy klip: puchar z uchwytami przy reflektorach, potem karta.', run: ceremony('regional', true, true) },
      { id: 'cer4', name: 'PT Rise', look: 'Klip, gazeta i opaska. Gracze stoją naturalnie.', run: ceremony('rise', true) },
      { id: 'cer5', name: 'PT Gold', look: 'Jak wyżej.', run: ceremony('gold', true) },
      { id: 'cer6', name: 'PT Platinum', look: 'Klip i nowy gest Sky Salute.', run: ceremony('platinum', true) },
      { id: 'cer7', name: 'Grand Slam Cup', look: '4 obrazy, strój mistrza.', run: ceremony('major', true) },
      { id: 'cer8', name: 'Season Finals', look: '5 obrazów, liczby kariery, złoty strój i korona.', run: ceremony('finals', true) },
    ],
  },
  {
    id: 'cut', name: 'Scenki', note: 'We wszystkich: obraz na całą szerokość i wysokość między czarnymi pasami kinowymi (są celowe), naturalne łokcie i kolana, bohater w kupionym stroju Marea.',
    tests: ([
      ['tourStart', 'city', 'Start turnieju: miasto'], ['tourStart', 'broadcast', 'Start turnieju: transmisja'], ['preMatch', 'versus', 'Przed meczem: VS'], ['preMatch', 'walkon', 'Przed meczem: wejście na kort'],
      ['gameWon', 'fist', 'Wygrany gem: pięść'], ['gameWon', 'highfive', 'Wygrany gem: piątka'], ['gameLost', 'headshake', 'Przegrany gem: kręci głową'], ['gameLost', 'encourage', 'Przegrany gem: pocieszenie'],
      ['matchWon', 'jump', 'Wygrany mecz: skok'], ['matchWon', 'handshake', 'Wygrany mecz: uścisk dłoni'], ['matchLost', 'walkoff', 'Przegrany mecz: zejście'], ['matchLost', 'handshake', 'Przegrany mecz: uścisk dłoni'],
      ['champion', 'lift', 'Mistrz: puchar w górę'], ['champion', 'photo', 'Mistrz: zdjęcie'], ['runnerUp', 'applause', 'Finalista: oklaski'], ['runnerUp', 'determined', 'Finalista: determinacja'], ['earlyExit', 'walkoff', 'Odpadnięcie: zejście'], ['earlyExit', 'rain', 'Odpadnięcie: deszcz'],
    ] as Array<[CutOccasion, string, string]>).map(([occ, v, name]) => ({ id: `cut-${occ}-${v}`, name, look: 'Nic nie jest ucięte ani rozciągnięte, dotknięcie pomija scenkę.', run: cutscene(occ, v) })),
  },
  {
    id: 'screens', name: 'Pozostałe ekrany na całą wysokość', note: 'We wszystkich: bez pasów u góry i u dołu, nagłówek do krawędzi, nic na siebie nie nachodzi, dolne przyciski łatwo sięgnąć kciukiem.',
    tests: ([
      ['set', 'Ustawienia', 'SettingsScene'], ['pro', 'PorTres Pro', 'ProScene'], ['hero', 'Bohater', 'CharacterScene'], ['name', 'Zmiana imienia', 'NameEditScene'], ['spec', 'Uderzenia specjalne', 'SpecialScene'], ['gear', 'Sprzęt', 'GearScene'], ['coll', 'Kolekcja', 'CollectionScene'],
      ['cal', 'Kalendarz kariery', 'CalendarScene'], ['map', 'Mapa', 'MapScene'], ['partner', 'Partner', 'PartnerScene'], ['rank', 'Rankingi', 'RankingScene'], ['ach', 'Osiągnięcia', 'AchievementsScene'], ['rew', 'Nagrody za tytuły', 'RewardsScene'],
      ['daily', 'Zadania dnia', 'DailyScene'], ['weekly', 'Wyzwania tygodnia', 'WeeklyScene'], ['campm', 'Obóz: wybór ćwiczenia', 'CampScene'], ['campg', 'Obóz: cele', 'CampGoalsScene'], ['tut', 'Jak grać', 'TutorialScene'],
    ] as Array<[string, string, string]>).map(([id, name, key]): Test => ({ id: `scr-${id}`, name, look: 'Układ, czytelność i powrót strzałką.', run: screen(key) })).concat([
      { id: 'scr-bracket', name: 'Drabinka turnieju', look: 'Układ, potem PLAY MATCH: rozmowa z rywalem na cały ekran.', run: screen('BracketScene', { fresh: false }, { change: inTournament }) },
      { id: 'scr-pack', name: 'Otwieranie paczki', look: 'Klip paczki na cały ekran, karty, błysk przy rzadkich.', run: (o) => { player(o); open('PackScene', drops()); } },
      { id: 'scr-campres', name: 'Wynik obozu', look: 'Układ i przyciski.', run: screen('CampResultScene', { game: 'smash', score: 480 }) },
      { id: 'scr-win', name: 'Wynik: wygrana i nowy level', look: 'Złoty napis, pasek XP, błysk przy nowym levelu.', run: screen('ResultScene', result({ levelUp: 14, packs: 1, trophies: ['First blood +50', 'Wall master +80'] })) },
      { id: 'scr-loss', name: 'Wynik: przegrana', look: 'Chłodny tunel, układ.', run: screen('ResultScene', result({ winner: 1, games: [0, 2], reward: { xp: 40, coins: 20 } })) },
      { id: 'scr-season', name: 'Koniec sezonu', look: 'Układ i liczby.', run: screen('SeasonEndScene', {}, { change: (p) => ({ ...p, career: { ...p.career, recap: { season: 1, place: 12, points: 8450, carried: 4225, log: { events: 14, titles: 4, finals: 7, rankGained: 9120 }, label: 'WORLD TOP 20', coins: 2400, packs: { gear: 2, premium: 1 }, paid: true } } as Profile['career'] }) }) },
      { id: 'scr-globe', name: 'Start sezonu: globus', look: 'Klip na cały ekran, potem kalendarz.', run: (o) => { player(o, { week: 1 }); updateSave((d) => ({ ...d, seasonIntro: 0 })); open('CalendarScene'); } },
      { id: 'scr-tip', name: 'Okno podpowiedzi', look: 'Okno na środku, tło zasłonięte do krawędzi.', run: (o) => { player(o, { tips: true }); onStage((s) => { s.events.once('resume', () => HubStage.onEnd()); openLessons(s, ['basics']); }); } },
      { id: 'scr-confirm', name: 'Okno z pytaniem', look: 'W kalendarzu dotknij turnieju poniżej swojego poziomu albo pauzy w meczu: okno zasłania ekran do krawędzi.', run: (o) => match(o, null) },
    ]),
  },
];

export const old = (id: string): Test => GROUPS.flatMap((g) => g.tests).find((t) => t.id === id)!;
const again = (id: string, look: string, name = old(id).name, run = old(id).run): Test => ({ id: `r2-${id}`, name, look, run });

/** The second round (v0.305): what was reported in the first one and has been changed, what was left unchecked, and what the changes could have touched. */
export const ROUND2: Group[] = [
  {
    id: 'r2match', name: 'Mecz i obóz', note: 'Poprawki do Twoich zgłoszeń z meczu, powtórek i obozu.',
    tests: [
      again('full', 'Zagraj kilka wymian i patrz na graczy, którzy gonią piłkę do szyby. Twoja para biegnie bokiem albo cofa się tyłem do Ciebie, nigdy przodem. Przeciwnicy tak samo: bokiem albo twarzą do siatki.', 'Bieganie do szyby (cały szybki mecz)'),
      again('mp', 'Piłka jest trochę mniejsza niż była. Czy przy obu końcach kortu wygląda naturalnie i nadal łatwo ją śledzić?', 'Wielkość piłki w meczu'),
      again('replay', 'Łatwa piłka: wygraj punkt. W powtórce piłka jest dużo mniejsza: przy rakiecie i przy lądowaniu pasuje do graczy i kortu, a jej lot nadal widać.', 'Wielkość piłki w powtórce'),
      again('celematch', 'Łatwa piłka: wygraj punkt. To samo w powtórce po ostatnim punkcie, potem Maestro.', 'Powtórka po meczu i Maestro'),
      again('camp2', 'Piłka ma teraz taką samą wielkość jak w meczu. Przy serwisie i returnie nadal łatwo ją trafić w tempo.', 'Obóz: Serve and return, wielkość piłki'),
      again('camp1', 'Ta sama mniejsza piłka w drugim ćwiczeniu.', 'Obóz: Target practice, wielkość piłki'),
    ],
  },
  {
    id: 'r2room', name: 'Szatnia i rakiety',
    tests: [
      again('room1', 'Obróć bohatera powoli dookoła. Z prawego boku lewa ręka chowa się za korpusem i spodenkami, z lewego boku prawa ręka razem z rakietą. Po drodze nic nie przeskakuje.', 'Ręce przy obracaniu'),
      again('room2', 'Rakiety mają grubość 38 mm, jak prawdziwe. Obróć bohatera: z boku widać ramę z paskiem na środku, z przodu rakieta wygląda jak wcześniej. Sprawdź Ola, Feria, Voltio i Debut.', 'Grubość rakiet'),
      again('room4', 'Wybierz Serenade: cała ręka gra przed rakietą, nic przez nią nie przechodzi. Potem szybko obejrzyj resztę celebracji.', 'Celebracje: Serenade', locker('cele', 'serenade')),
      again('room3', 'Smecz w szatni: gruba rakieta trafia w piłkę.', 'Ślady piłki w szatni'),
    ],
  },
  {
    id: 'r2menu', name: 'Menu i sklep',
    tests: [
      again('shop4', 'Dotknij SHOP, potem PACKS. Pod zakładką wyskakuje żółty dymek: najpierw skończ turniej. Drugie dotknięcie sprawia, że dymek podskakuje.'),
      again('scr-name', 'Zamiast DEL jest znak backspace. Kasuje po jednej literze także za pierwszym razem (wcześniej pierwsze dotknięcie czyściło całe słowo). Litera wpisana na początku nadal zaczyna nowe imię.'),
      { id: 'r2-partner', name: 'Partner: dwóch nowych', look: 'Druga strona jest pełna. Theo (poziom 26, 7500 monet) i Nora (poziom 30, 12000 monet, najlepsza w grze). Kup Norę i zobacz, że gra z Tobą.', run: screen('PartnerScene', {}, { level: 30, change: (p) => ({ ...p, career: { ...p.career, partners: [...p.career.partners, 'diego'], partnerId: 'diego' } }) }) },
      again('scr-bracket', 'W Twoich polach jest YOU i imię partnera, w każdej rundzie. Napis mieści się w polu.'),
      { id: 'r2-bracketwide', name: 'Drabinka z długim imieniem partnera', look: 'YOU/Claire w drabince na większym turnieju. Napis mieści się w polu.', run: screen('BracketScene', { fresh: false }, { level: 24, change: (p) => {
        const q = { ...p, career: { ...p.career, rankPoints: 20000, partners: [...p.career.partners, 'kasia'], partnerId: 'kasia' } };
        const e = eventsOfWeek(q.career.week).find((ev) => divisionById(ev.division)?.draw === 16 && entryCheck(q, ev) === null);
        return (e && enterEvent(q, e.id, 7)) || inTournament(q);
      } }) },
      again('scr-win', 'Osiągnięcia lądują jako złota tabliczka z pucharem na górnej krawędzi panelu, z dźwiękiem i wibracją. Gdy jest ich kilka, pokazują się po kolei.'),
      { id: 'r2-achfin', name: 'Osiągnięcie po turnieju', look: 'Ta sama tabliczka na podsumowaniu turnieju. Niczego nie zasłania, przycisk SHARE działa.', run: screen('ResultScene', result({ trophies: ['First title +300'], finished: { event: 'Regional Open Warsaw', roundsWon: 3, champion: true, prize: { coins: 420, xp: 600, rank: 90 }, matches: { xp: 300, coins: 180 }, cup: { id: 'Warsaw|regional', city: 'Warsaw', division: 'regional', kind: 'gold' } } })) },
    ],
  },
  {
    id: 'r2open', name: 'Niesprawdzone w pierwszej rundzie',
    tests: ['title', 'shop2', 'scr-campm', 'scr-campg'].map((id) => again(id, old(id).look)),
  },
  {
    id: 'r2side', name: 'Mogło się zmienić przy okazji', note: 'Gruba rakieta i nowa kolejność rąk działają w całej grze. Wystarczy rzut oka.',
    tests: [
      again('home1', 'Bohater podbija piłkę grubą rakietą, ręce wyglądają naturalnie.'),
      again('cut-preMatch-versus', 'Rakiety i ręce graczy wyglądają naturalnie.'),
      again('cer6', 'Gracze z pucharem: ręce, rakiety i puchar we właściwej kolejności.'),
      again('trailfire', 'Ślad Fuego pasuje do mniejszej piłki.'),
    ],
  },
];

/** The third round (v0.306). */
const third = (id: string, look: string, name = old(id).name, run = old(id).run): Test => ({ id: `r3-${id}`, name, look, run });
export const ROUND3: Group[] = [
  {
    id: 'r3fix', name: 'Poprawki',
    tests: [
      third('replay', 'Łatwa piłka: wygraj punkt. Przy odbiciu rakieta zasłania piłkę, wystaje tylko jej górny brzeg. Potem piłka leci za graczami i za siatką, tak jak powinna.', 'Piłka za rakietą w powtórce'),
      third('room4', 'Wybierz Serenade i obracaj bohatera w trakcie. Ręka gra przed rakietą i nie przechodzi przez nią z żadnej strony.', 'Serenade przy obracaniu', locker('cele', 'serenade')),
      third('room3', 'Na zakładce TRAIL bohatera nie da się obrócić. Dotknięcie go powtarza smecz. Na innych zakładkach obraca się jak wcześniej.', 'Ślady piłki: bez obracania'),
      third('shop4', 'Dotknij SHOP, potem PACKS. Dymek gaśnie po 2 sekundach.'),
      third('title', 'Dotknij PLAY MATCH i wygraj łatwą piłkę. Publiczność wiwatuje przez całą powtórkę, konfetti i celebrację, aż do klipu pucharu.', 'Finał Club Cup: publiczność'),
    ],
  },
  {
    id: 'r3side', name: 'Mogło się zmienić przy okazji',
    tests: [
      third('celegame', 'Łatwa piłka: wygraj punkt. Po gemie publiczność też wiwatuje dłużej, ale ciszej niż po meczu. Gdy zaczyna się następny punkt, cichnie.', 'Publiczność po wygranym gemie'),
      third('celematch', 'Łatwa piłka: wygraj punkt. Publiczność nie urywa się i nie zaczyna od nowa w słyszalny sposób.', 'Publiczność po wygranym meczu'),
      third('room6', 'Obejrzyj resztę celebracji z różnych stron, także kobietą.', 'Pozostałe celebracje przy obracaniu', locker('cele', 'archer')),
    ],
  },
];

/** The fourth round (v0.307). */
const fourth = (id: string, look: string, name = old(id).name, run = old(id).run): Test => ({ id: `r4-${id}`, name, look, run });
export const ROUND4: Group[] = [
  {
    id: 'r4run', name: 'Bieganie', note: 'Obrót jest teraz płynny: gracz może być ustawiony pod dowolnym kątem.',
    tests: [
      fourth('full', 'Patrz na gracza, który goni piłkę. Biegnie zwrócony dokładnie tam, dokąd biegnie, za lobem także przodem do Ciebie, a tuż przed uderzeniem obraca się do siatki. Krótkie poprawki robi krokiem w bok lub w tył. Nic nie przeskakuje.', 'Kto goni piłkę (cały szybki mecz)'),
      fourth('mp', 'Patrz tylko na partnerkę. Zawsze widzi piłkę: gdy biegnie, jest do niej otwarta bokiem, a gdy czeka, ustawia lekko ciało i głowę w jej stronę. Nigdy nie odwraca się do niej plecami. Zagraj kilka lobów, żeby musiała się cofać.', 'Partnerka pilnuje piłki'),
      fourth('mpcpu', 'To samo po drugiej stronie siatki: przeciwnicy biegają i pilnują piłki tak samo.', 'Przeciwnicy'),
      fourth('perfect', 'Wybieraj różne sytuacje: bieg, cofanie i ustawienie do uderzenia wyglądają naturalnie, rakieta trafia w piłkę.', 'Kort treningowy'),
      fourth('camp2', 'Bohater i rywal biegają według tych samych zasad.', 'Obóz: Serve and return'),
      fourth('replay', 'Łatwa piłka: wygraj punkt. W powtórce gracze są ustawieni tak samo jak w meczu.', 'Bieganie w powtórce'),
    ],
  },
  {
    id: 'r4crowd', name: 'Publiczność',
    tests: [
      fourth('celegame', 'Łatwa piłka: wygraj punkt. Publiczność wiwatuje przez powtórkę i celebrację, a przed następnym serwisem jest już cicho.', 'Cisza przed serwisem po wygranym gemie'),
      { id: 'r4-silence', name: 'Cisza przed serwisem przeciwników', look: 'Łatwa piłka: wygraj punkt i gema. Teraz serwują przeciwnicy: oklaski cichną, zanim uderzą piłkę.', run: (o) => match(o, { games: [0, 0], points: [3, 0] }, { wins: true }) },
    ],
  },
];

/** The fifth round (v0.308). */
const fifth = (id: string, look: string, name = old(id).name, run = old(id).run): Test => ({ id: `r5-${id}`, name, look, run });
export const ROUND5: Group[] = [
  {
    id: 'r5eyes', name: 'Wzrok na piłce', note: 'Każdy gracz śledzi piłkę głową: na boki, w górę i w dół, także w biegu i przy uderzeniu.',
    tests: [
      fifth('full', 'Patrz na głowę gracza, który goni piłkę. Przy lobie unosi głowę, a gdy piłka jest za nim, patrzy na nią przez ramię. Przy niskiej piłce patrzy w dół. Głowa rusza się płynnie, bez szarpania.', 'Kto goni piłkę (cały szybki mecz)'),
      fifth('mp', 'Zagraj kilka lobów. Partnerka i przeciwnicy patrzą w górę za piłką i opuszczają głowy razem z nią.', 'Partnerka i przeciwnicy przy lobach'),
      fifth('perfect', 'Wybierz smecz i zwykłe uderzenia. Zawodnik patrzy na piłkę przy przygotowaniu i przy samym uderzeniu.', 'Uderzenia na korcie treningowym'),
      fifth('replay', 'Łatwa piłka: wygraj punkt. Z bliska widać, że bohater patrzy na piłkę, a potem odprowadza ją wzrokiem.', 'Wzrok w powtórce'),
      fifth('camp4', 'Przy lobach w smash show bohater patrzy w górę na piłkę.', 'Obóz: Smash show'),
      fifth('camp2', 'Bohater i rywal patrzą na piłkę.', 'Obóz: Serve and return'),
    ],
  },
  {
    id: 'r5side', name: 'Mogło się zmienić przy okazji',
    tests: [
      fifth('room4', 'Głowy w celebracjach wyglądają jak wcześniej, długie włosy z tyłu nie odklejają się od głowy. Sprawdź też kobietą.', 'Głowy w celebracjach', locker('cele', 'archer')),
    ],
  },
];

/** The sixth round (v0.309). */
const sixth = (id: string, look: string, name = old(id).name, run = old(id).run): Test => ({ id: `r6-${id}`, name, look, run });
export const RETEST: Group[] = [
  {
    id: 'r6head', name: 'Spokojne głowy', note: 'Gracz patrzy głównie przed siebie, a za piłką rusza głową tylko trochę.',
    tests: [
      sixth('full', 'Gdy wybierasz uderzenie i piłka jest przy rakiecie, bohater patrzy w stronę siatki. Partnerka też pilnuje siatki i tylko lekko zerka na piłkę. Nikt nie odwraca się twarzą do Ciebie, kiedy stoi i czeka.', 'Głowy w meczu (cały szybki mecz)'),
      sixth('mp', 'Zagraj kilka lobów. Głowy unoszą się za piłką, ale spokojnie i nie do końca.', 'Głowy przy lobach'),
      sixth('replay', 'Łatwa piłka: wygraj punkt. Z bliska głowa bohatera przy uderzeniu wygląda naturalnie.', 'Głowa w powtórce'),
      sixth('camp2', 'Bohater i rywal tak samo spokojni.', 'Obóz: Serve and return'),
    ],
  },
  {
    id: 'r6ball', name: 'Trening', note: 'Kort treningowy: zmieniaj sytuacje przyciskiem CHANGE.',
    tests: [
      sixth('perfect', 'W każdej sytuacji piłka jest przy rakiecie, a bohater jest już ustawiony do uderzenia. Przy lobach piłka jest nad nim, po odbiciu od bocznej szyby od strony szyby (backhand).', 'Piłka przy rakiecie na korcie treningowym'),
      sixth('room5', 'To samo przy próbie z szatni.'),
    ],
  },
];

/** What a browser cannot show. */
export const APP_ONLY: string[] = [
  'Menu udostępniania po dotknięciu SHARE (Instagram, WhatsApp, zapis zdjęcia)',
  'Prawdziwy zakup, ceny ze sklepu i RESTORE PURCHASES (najpierw trzeba założyć 7 produktów)',
  'Reklamy oraz to, że nie pojawiają się w złym momencie',
  'Wibracje na iPhonie (na Androidzie działają też w przeglądarce)',
  'Płynność w samej aplikacji i wycięcie na aparat',
];

const start = (v: Variant | null) => (o: Options): void => {
  player(o);
  startVariant.now = v;
  open('StartScene');
};
/** The practice court, straight to the ball a trick shot needs; `theirs`: the opponents play it at you. */
const trick = (id: string, sit: string, theirs = false) => (o: Options): void => {
  player(o, { level: 24 });
  open('MatchScene', { practice: 'court', career: null });
  type Point = { holder: number; formation: [string, string] };
  const s = game.scene.getScene('MatchScene') as unknown as {
    scene: Phaser.Scenes.ScenePlugin; practice: string; court: { sit: string | null }; point: Point; menu: unknown[];
    views: Record<string, { side: number; player: { id: string } }>; ballToHand: (id: string) => void; clearMenu: () => void; practiceMenu: () => void; rallyTargets: (p: Point) => object; movePlayers: (t: object, ms: number) => void; performHit: (shot: unknown, way: string, prefer?: undefined, o?: object) => void;
  };
  const up = (): boolean => s.scene.isActive() && s.practice === 'court';
  setTimeout(() => {
    if (!up()) return;
    s.court.sit = sit;
    s.clearMenu();
    s.practiceMenu();
    if (!theirs) return;
    // as soon as your own menu is there, the ball is theirs
    const wait = setInterval(() => {
      if (!up()) return clearInterval(wait);
      if (s.menu.length === 0) return;
      clearInterval(wait);
      s.clearMenu();
      s.point = { ...s.point, holder: 1, formation: [s.point.formation[1], s.point.formation[0]] };
      s.movePlayers(s.rallyTargets(s.point), 500);
      setTimeout(() => { if (!up()) return; const p = s.point as unknown as { hitterIdx: number }; const r = Object.values(s.views).filter((v) => v.side === 1)[p.hitterIdx]; if (r) s.ballToHand(r.player.id); s.performHit(SPECIALS.find((x) => x.id === id), ['parallel', 'middle', 'cross'][Math.floor(Math.random() * 3)], undefined, { force: 'winner' }); }, 900);
    }, 100);
  }, 900);
};
/** The two new special shots and the two start screens in turn (v0.315). */
export const START: Group[] = [
  {
    id: 'tricks', name: 'Skorpion i Gran Willy', note: 'Kort treningowy, od razu właściwa piłka. Po uderzeniu ta sama piłka wraca, więc możesz próbować wiele razy. W karierze odblokują się na levelach 18 i 22.',
    tests: [
      { id: 's10-scorpion', name: 'Skorpion: cały ruch', look: 'Najpierw pasek z nazwą, na nim cały ruch z bliska. Potem pierścień i to samo na korcie: obrót na lewej nodze, rakieta schodzi do biodra, zatacza szeroki łuk bokiem i górą, spada za głowę, noga idzie do tyłu, a obrót kończy się twarzą do siatki.', run: trick('sp_scorpion', 'net') },
      { id: 's10-willy', name: 'Gran Willy: szeroki rozkrok i jedno odbicie', look: 'Rakieta idzie w górę, bohater podskakuje, ląduje w szerokim rozkroku i uderza jak wahadłem między nogami. Piłka nie odbija się przed nim drugi raz.', run: trick('sp_granwilly', 'side_wall') },
      { id: 's10-their-s', name: 'Skorpion rywala', look: 'Zagra się sam po kilku sekundach. Ten sam pełny ruch, widziany z drugiej strony.', run: trick('sp_scorpion', 'net', true) },
      { id: 's10-their-w', name: 'Gran Willy rywala', look: 'Piłka jest mniejsza i przechodzi nisko między nogami, nie na wysokości bioder.', run: trick('sp_granwilly', 'side_wall', true) },
      { id: 's10-match', name: 'Cały mecz na 24 levelu', look: 'Zostało z poprzedniej rundy. Masz wszystkie sześć uderzeń. Oceń, czy Skorpion jest wart 6 G i czy nie wygrywa za łatwo. Po wygranym gemie obejrzyj powtórkę.', run: (o) => { player(o, { level: 24 }); open('MatchScene', { practice: null, career: null }); } },
      { id: 's10-screen', name: 'Uderzenia specjalne jako kafelki', look: 'Na każdym kafelku bohater w Twoim stroju, tor piłki, nazwa i koszt. Dotknij kafelka: uderzenie zagra się w kółko, a pod spodem jest opis. Zablokowane są szare, z levelem.', run: screen('SpecialScene', {}, { level: 19 }) },
    ],
  },
  {
    id: 'start4', name: 'Ekran startowy', note: 'W grze oba ekrany pokazują się na zmianę, przy każdym uruchomieniu inny.',
    tests: [
      { id: 's10-turns', name: 'Dwa ekrany na zmianę', look: 'Bez zmian: raz gra przez szybę, raz tunel. Wejście gwiazdy usunięte.', run: start(null) },
      { id: 's10-tunnel', name: 'Tunel w Twojej ulubionej wersji', look: 'Strój Marea i rakieta Ola. Gdy gracz sam wybierze strój albo rakietę w szatni, zobaczy tu swoje.', run: start('tunnel') },
    ],
  },
];
