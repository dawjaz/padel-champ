// What to check on a phone, in the app "PorTres Test" (npm run build:phone): only what a browser cannot show.
import { updateSave } from '../save';
import { rhythm } from '../haptics';
import { old, open, porTres, result, screen, type Group, type Test, yourRun } from './tests';

const ph = (id: string, name: string, look: string, run: Test['run'] = old(id).run): Test => ({ id: `ph-${id}`, name, look, run });
const summary = { finished: { event: 'Regional Open Warsaw', roundsWon: 3, champion: true, prize: { coins: 420, xp: 600, rank: 90 }, matches: { xp: 300, coins: 180 }, cup: { id: 'Warsaw|regional', city: 'Warsaw', division: 'regional', kind: 'gold' } } };

/** The fourth round on the phone (v0.312). */
const p4 = (id: string, name: string, look: string, run: Test['run'] = old(id).run): Test => ({ id: `p4-${id}`, name, look, run });
export const PHONE: Group[] = [
  {
    id: 'p4ball', name: 'Lot piłki przy Por Tres',
    tests: [
      p4('chase', 'Rywal wybiega za Twoją piłką', 'Uderzenie zagra się samo. Piłka odbija się, leci jednym łukiem nad ścianą i spada, ani na chwilę nie staje. Jeśli rywal nie zdąży, zaraz potem jest powtórka: tam też leci płynnie, aż do ziemi. Uruchom 2-3 razy, bo czasem rywal nie wybiega albo ją odegra.', porTres),
      p4('run', 'Ty wybiegasz', 'Rywale zagrywają Por Tres. Gdy wybierasz RUN OUT i LOB albo DOOR, piłka zwalnia, ale cały czas się rusza. Potem spada prosto na rakietę, równo z pierścieniem.', yourRun),
      p4('full', 'Cały szybki mecz', 'Ostatnie spojrzenie na całość: nic się nie zawiesza, punkty idą po kolei.'),
    ],
  },
];

/** The third round on the phone (v0.311). */
const p3 = (id: string, name: string, look: string, run: Test['run'] = old(id).run): Test => ({ id: `p3-${id}`, name, look, run });
const PHONE3: Group[] = [
  {
    id: 'p3fix', name: 'Poprawki',
    tests: [
      p3('scr-win', 'Osiągnięcia', 'Są dwa. Każde ląduje osobno: z uderzeniem w panel, dźwiękiem i wibracją. Potem tylko zmieniają się napisy, już po cichu.'),
      p3('mp', 'MATCH POINT bez wibracji serca', 'Bicie serca tylko słychać. Telefon wibruje dopiero przy Twoim uderzeniu.'),
      p3('full', 'Cały szybki mecz, pomiar płynności', 'Zagraj do końca i wróć zakładką po lewej. Wynik pomiaru dopisze się do raportu.'),
    ],
  },
];

/** The second round on the phone (v0.310): vibration and stutter. */
const p2 = (id: string, name: string, look: string, run: Test['run'] = old(id).run): Test => ({ id: `p2-${id}`, name, look, run });
const PHONE2: Group[] = [
  {
    id: 'p2buzz', name: 'Wibracje', note: 'Wcześniej telefon traktował je jak wibracje klawiatury i mógł je blokować. Teraz gra zgłasza je jako wibracje gry.',
    tests: [
      p2('three', 'Trzy siły wibracji', 'Trzymaj telefon w dłoni. Po otwarciu menu przychodzą po kolei: słaba, średnia i mocna. Powtarza się to trzy razy.', (o) => {
        screen('TitleScene')(o);
        for (let i = 0; i < 3; i++) (['light', 'medium', 'heavy'] as const).forEach((kind, k) => setTimeout(() => rhythm([[0, kind]]), 1200 + i * 3200 + k * 800));
      }),
      p2('perfect', 'Wibracja przy uderzeniu', 'Wybierz uderzenie z dopiskiem (ring). Wibracja przychodzi razem z dźwiękiem i obrazem, a PERFECT czuć wyraźnie mocniej.'),
      p2('mp', 'Bicie serca przy MATCH POINT', 'Czujesz je w dłoni w tym samym rytmie co dźwięk. Nie przeszkadza w celowaniu.'),
      p2('scr-win', 'Osiągnięcia', 'Każda złota tabliczka ląduje z krótkim stuknięciem w dłoni.'),
      p2('off', 'Wyłączone wibracje', 'Wyłącz VIBRATION, wróć strzałką i podotykaj menu i bohatera: telefon milczy. Włącz z powrotem i wibracje wracają.', screen('SettingsScene')),
    ],
  },
  {
    id: 'p2smooth', name: 'Płynność', note: 'Mecz przycinał najbardziej w chwili, gdy wysuwało się menu uderzeń, i podczas rzutu monetą. Oba miejsca są przerobione.',
    tests: [
      p2('full', 'Cały szybki mecz', 'Zagraj do końca. Patrz na rzut monetą i na chwile, gdy wysuwa się menu uderzeń albo celowania: obraz nie staje.'),
      p2('celematch', 'Publiczność po meczu', 'Łatwa piłka: wygraj punkt. Trybuny wstają i wiwatują tak jak wcześniej.'),
      p2('normal', '10 minut zwykłej gry', 'Dotknij „Zagraj normalnie” na górze listy i zagraj turniej. Aplikacja zapisuje, kiedy obraz stanął, więc nie musisz tego zapamiętywać. Potem zakładką po lewej wróć do listy i wyślij raport.', null),
    ],
  },
];

const PHONE1: Group[] = [
  {
    id: 'phstart', name: 'Start i telefon',
    tests: [
      ph('two', 'Dwie aplikacje obok siebie', 'Na telefonie są dwie ikony: PorTres i PorTres Test z pomarańczowym paskiem. Otwórz zwykły PorTres: Twoja kariera jest na miejscu.', null),
      ph('consent', 'Formularz zgody na reklamy', 'Przy pierwszym uruchomieniu PorTres Test pokazał się formularz Google. Dało się wybrać i przejść dalej.', null),
      ph('home1', 'Menu i wycięcie na aparat', 'Obraz sięga od góry do dołu, bez pasów. Aparat ani zegar telefonu nie zasłaniają napisów, dolne przyciski nie wchodzą na pasek gestów.'),
      ph('mp', 'Mecz: wycięcie, pasek gestów i bicie serca', 'Wynik nie chowa się pod aparatem, uderzenia na dole łatwo dotknąć. Przy MATCH POINT czujesz w dłoni bicie serca, w tym samym rytmie co dźwięk.'),
      ph('back', 'Cofanie w meczu', 'Zrób gest cofania. Gra pyta, czy zamknąć. KEEP PLAYING wraca do meczu w to samo miejsce.', old('full').run),
      ph('away', 'Wyjście z gry i powrót', 'W trakcie wymiany wyjdź na ekran główny telefonu, poczekaj 10 sekund, wróć. Potem zablokuj i odblokuj telefon. Poza grą jest cisza, a po powrocie mecz idzie dalej i ma dźwięk.', old('full').run),
      ph('kill', 'Zapis po zamknięciu', 'Dotknij „Zagraj normalnie” na górze listy, wybierz bohatera i zmień coś, na przykład imię. Zamknij aplikację z listy ostatnich i otwórz ją znowu: zmiana została.', null),
    ],
  },
  {
    id: 'phsmooth', name: 'Płynność', note: 'Aplikacja sama mierzy płynność w każdym teście i dopisuje ją do raportu. Ty oceń, czy coś szarpie.',
    tests: [
      ph('full', 'Cały szybki mecz', 'Bieganie, kamera i piłka są płynne od początku do końca, także przy długich wymianach.'),
      ph('trailneon', 'Ślad piłki Neon', 'Ze śladem i iskrami jest tak samo płynnie. Piłkę dobrze widać.'),
      ph('celematch', 'Powtórka, celebracja i konfetti', 'Łatwa piłka: wygraj punkt. Powtórka jest wolna, ale płynna. Konfetti nie przycina gry.'),
      ph('room1', 'Obracanie bohatera w szatni', 'Bohater idzie za palcem od razu, bez opóźnienia. Zmiana stroju nie zatrzymuje obrazu.'),
      ph('camp4', 'Obóz: Smash show', 'Pierścień i piłka idą równo, dotknięcie działa dokładnie wtedy, kiedy dotykasz.'),
      ph('title', 'Finał Club Cup, od drabinki do karty', 'PLAY MATCH, łatwa piłka daje tytuł. Klip pucharu gra płynnie i z dźwiękiem, przejścia są bez czarnych ekranów.'),
      ph('warm', '15 minut zwykłej gry', 'Dotknij „Zagraj normalnie” i zagraj turniej albo dwa. Telefon nie robi się gorący, bateria nie znika w oczach, na końcu jest tak samo płynnie jak na początku.', null),
    ],
  },
  {
    id: 'phfeel', name: 'Wibracje i dźwięk',
    tests: [
      ph('perfect', 'Wibracja przy uderzeniu', 'Wybierz uderzenie z dopiskiem (ring). Wibracja przychodzi razem z dźwiękiem i obrazem. PERFECT czuć wyraźnie mocniej niż zwykłe trafienie.'),
      ph('scr-win', 'Wibracja przy osiągnięciach', 'Każda złota tabliczka ląduje z krótkim stuknięciem w dłoni i dźwiękiem.'),
      ph('celegame', 'Głośność z głośnika telefonu', 'Łatwa piłka: wygraj punkt. Publiczność nie zagłusza rakiety, nic nie trzeszczy, przed serwisem jest cicho.'),
      ph('room3', 'Dźwięk na słuchawkach', 'Załóż słuchawki i wybierz ślady piłki. Uderzenie pasuje do obrazu, nic nie jest za głośne.'),
    ],
  },
  {
    id: 'phshare', name: 'Udostępnianie karty tytułu', note: 'Tego w ogóle nie dało się sprawdzić w przeglądarce.',
    tests: [
      ph('card1', 'Wyślij kartę do kogoś', 'Dotknij SHARE. Otwiera się menu telefonu z obrazkiem. Wyślij kartę na WhatsAppie albo Messengerze, choćby do siebie: dochodzi cała i ostra.'),
      ph('card2', 'Instagram i zapis', 'Dotknij SHARE i wybierz Instagram (relacja) albo zapis zdjęcia. Karta mieści się na całym ekranie relacji. Niczego nie musisz publikować.'),
      ph('card3', 'Zamknięcie menu bez wysyłania', 'Dotknij SHARE, a potem zamknij menu telefonu. Wracasz na kartę i wszystko dalej działa.'),
    ],
  },
  {
    id: 'phads', name: 'Reklamy testowe i sklep', note: 'Reklamy w PorTres Test są testowe (mają napis Test Ad), więc możesz je oglądać i klikać. Pierwsza wczytuje się kilka sekund po starcie. Zakupów tu nie ma: BUY daje rzecz za darmo.',
    tests: [
      ph('adx2', 'Reklama za podwójne monety', 'Dotknij x2: WATCH AD i obejrzyj do końca. Po reklamie monety się podwajają, a dźwięk gry wraca.', screen('ResultScene', result(summary))),
      ph('adskip', 'Reklama zamknięta za wcześnie', 'Dotknij x2: WATCH AD i zamknij reklamę przed końcem. Monety się nie podwajają, gra działa dalej.', screen('ResultScene', result(summary))),
      ph('adfull', 'Reklama po turnieju', 'Dotknij CONTINUE. Pokazuje się reklama na cały ekran, a po jej zamknięciu gra idzie dalej.', (o) => {
        // three tournaments behind him and no ad yet: the forced ad is due (monetization.ts)
        screen('TitleScene')(o);
        updateSave((d) => ({ ...d, adPacing: { tournaments: 5, sinceAd: 5, lastAdAt: 0, lastRewardedAt: 0 } }));
        open('ResultScene', result(summary));
      }),
      ph('privacy', 'Zmiana zgody na reklamy', 'Dotknij PRIVACY OPTIONS. Formularz Google otwiera się i zamyka, gra działa dalej.', screen('SettingsScene')),
      ph('room6', 'Kupno na niby', 'Przycisk pokazuje FREE (TEST). Dotknij go: gwiazdki, okrzyk trybun, IT IS YOURS! i celebracja, wszystko z wibracją i bez zacięć.'),
    ],
  },
];

/** The rounds before, newest first. */
export const PHONE_BEFORE: Group[] = [...PHONE3, ...PHONE2, ...PHONE1];
