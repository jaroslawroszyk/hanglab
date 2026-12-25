# HangLab 🧗

Offline'owa aplikacja PWA dla wspinaczy: timer na chwytotablicę z protokołami treningowymi oraz baza wiedzy (badania, książki, regeneracja). React + Vite + TypeScript + Tailwind CSS. Nie ma backendu, wszystkie dane zostają w `localStorage` na urządzeniu.

## Funkcje

- **Timer**: konfigurowalne protokoły (przygotowanie, zwis, przerwa, powtórzenia, serie, przerwa między seriami, nazwy chwytów, bloki mobilizacji na koniec). Wbudowane presety: Abrahamsson Daily No-Hangs, Trening regeneracyjny, Repeaters 7/3, Max Hangs 10/180.
- Sygnały 3-2-1, START i STOP generowane przez Web Audio API, blokada wygaszania ekranu (Screen Wake Lock API) i wibracje.
- **Historia** sesji: data, protokół, czas trwania, liczba zwisów, status.
- **Wiedza**: karty z `src/data/knowledge.json` z filtrowaniem po kategorii. W przerwach trwających co najmniej 60 s timer pokazuje losową wskazówkę z tej bazy.
- **Offline-first**: Service Worker (Workbox) zapisuje całą aplikację w cache przy pierwszym wczytaniu.

## Uruchomienie lokalne

Wymagany Node.js 20+.

```bash
npm install
npm run dev        # serwer deweloperski: http://localhost:5173
npm run build      # build produkcyjny do dist/
npm run preview    # podgląd builda (tu działa też Service Worker)
```

Żeby przetestować na telefonie w tej samej sieci Wi-Fi, uruchom `npm run dev -- --host`. Wake Lock i Service Worker działają tylko przez HTTPS albo na `localhost`, więc pełny test PWA najlepiej zrobić już po deployu.

## Deploy

### GitHub Pages (automatycznie)

1. Wypchnij repozytorium na GitHub (gałąź `main`).
2. W repo wejdź w **Settings → Pages → Build and deployment → Source** i wybierz **GitHub Actions**.
3. Każdy push na `main` uruchamia `.github/workflows/deploy.yml`, który buduje aplikację z `BASE_PATH=/<nazwa-repo>/` i publikuje ją pod `https://<user>.github.io/<nazwa-repo>/`.

Jeśli używasz własnej domeny albo repozytorium `<user>.github.io`, ustaw w workflow `BASE_PATH: /`.

### Cloudflare Pages

- Build command: `npm run build`
- Build output directory: `dist`
- Zmienna `BASE_PATH` nie jest potrzebna (domyślnie `/`).

## Dodawanie wpisów do bazy wiedzy

Edytuj `src/data/knowledge.json` i dodaj obiekt do tablicy:

```json
{
  "id": "unikalny-identyfikator",
  "category": "Badania",
  "title": "Krótki tytuł",
  "source": "Autor A. i in. (2024). Tytuł pracy. Czasopismo, 1(2), 3–4.",
  "url": "https://doi.org/...",
  "tldr": "2–3 zdania streszczenia.",
  "tip": "Jedna konkretna wskazówka do zastosowania na ścianie."
}
```

- `category` musi mieć jedną z wartości: `Badania`, `Książki`, `Regeneracja`, `Trening`.
- `id` musi być unikalne, bo na nim opiera się lista „Ostatnio przeglądane”.
- `url` jest opcjonalne.
- Pole `tip` wyświetla się też w timerze podczas długich przerw, więc warto, żeby było krótkie.

Po zapisaniu zrób commit i push. Nowa wersja zostanie zbudowana, a Service Worker zaktualizuje aplikację przy następnym uruchomieniu z dostępem do sieci.

## Instalacja na ekranie głównym

### iPhone / iPad (Safari)

1. Otwórz adres aplikacji w **Safari** (na iOS instalować PWA można tylko z Safari).
2. Stuknij **Udostępnij** (kwadrat ze strzałką).
3. Wybierz **Do ekranu początkowego** i potwierdź **Dodaj**.
4. Uruchom HangLab z ikony. Przy pierwszym starcie sesji stuknij **🔊 Odblokuj dźwięk**, bo iOS blokuje audio do pierwszego dotknięcia.

Uwaga: iOS nie obsługuje `navigator.vibrate`, więc na iPhonie nie ma wibracji. Wake Lock działa od iOS 16.4 (najpewniej w trybie zainstalowanej aplikacji). Jeśli dźwięk nie gra mimo odblokowania, sprawdź, czy telefon nie jest w trybie cichym (przełącznik boczny albo przycisk czynności).

### Android (Chrome)

1. Otwórz adres aplikacji w Chrome.
2. Stuknij baner **Zainstaluj aplikację** albo menu **⋮ → Zainstaluj aplikację / Dodaj do ekranu głównego**.
3. Uruchom HangLab z ikony. Aplikacja działa w trybie pełnoekranowym i offline.

Po pierwszym uruchomieniu z internetem aplikacja działa bez zasięgu, na przykład w skałach.

## Struktura

```
src/
  App.tsx                 # zakładki + stan aplikacji
  components/
    SessionRunner.tsx     # ekran sesji: timer, dźwięki, wake lock, wskazówki
    TimerTab.tsx          # lista protokołów
    ProtocolEditor.tsx    # dodawanie i edycja protokołów
    HistoryTab.tsx        # historia sesji
    KnowledgeTab.tsx      # baza wiedzy
  data/
    presets.ts            # wbudowane protokoły (nieusuwalne)
    knowledge.json        # karty wiedzy
  lib/
    audio.ts              # Web Audio API
    device.ts             # Wake Lock + wibracje
    phases.ts             # rozpisanie protokołu na fazy + formatowanie
    storage.ts            # localStorage
public/
  manifest.json, icons/   # manifest PWA i ikony
```

> Treści w bazie wiedzy mają charakter edukacyjny i nie zastępują konsultacji z fizjoterapeutą ani trenerem.
# hanglab
