# Matchpuls – instructies voor Claude

Mobiele web-app (PWA) om jeugdvoetbalwedstrijden bij te houden, met live delen via Firebase.
Lees eerst `README.md`: daar staan alle bestanden, de werking, het gegevensmodel en de afspraken. `ROADMAP.md` verwijst naar de roadmap-issues.

## Belangrijk

- **Een push naar `main` staat binnen een minuut live** op https://matchpuls.be (GitHub Pages), en clubs gebruiken de app tijdens wedstrijden.
  Werk daarom op een aparte branch en maak een pull request. Push nooit rechtstreeks naar `main`, tenzij ik dat expliciet vraag.
- Verwijder of hernoem nooit `CNAME` of `google52d7d830d9411f84.html`.
- Geen build-stap en geen externe bibliotheken: de app is één `index.html` met HTML, CSS en JS. Hou dat zo.
- De Azure Function, het welkomstmail-script en de administratie staan in de privé-repo `MatchTracker-admin`, niet hier.

## Bij elke wijziging aan de app

1. Verhoog `CACHE` in `sw.js` **én** `APP_VERSION` in `versie.js` naar hetzelfde nummer (bv. `v101` → `v102`). Anders krijgen de telefoons de nieuwe versie niet.
2. Merkt een trainer of ouder het verschil? Zet dan een punt bovenaan `NEWS` in `nieuw.js`, **ook in het Engels** (`h_en`, `p_en`), en zet `NEWS_LATEST` op de nieuwe versie (zie README).
   **Geef elk nieuwtje een gepaste schermafbeelding** (`img:'N-….png'`): voeg de uitsnede toe in `tools/nieuw-shots.mjs`, draai `node tools/nieuw-shots.mjs --nieuw` en daarna `node tools/nieuw-shots.mjs --nieuw --lang en` (alle clubs, enkel de uitsnedes die nog niet bestaan, 4 rondes tegelijk) en commit de nieuwe bestanden in `docs/nieuw/`. Een bestaande uitsnede vervangen: verwijder ze eerst. Kan het echt niet zinvol (bv. iets wat je niet op een scherm ziet, zoals een nieuw adres of een fout met het toetsenbord), zeg dat dan in de PR.
3. Verandert het gebruik? Werk dan ook `handleiding.html` bij.

## Firebase

- `database.rules.json` is enkel ter referentie. Ik plak de regels zelf in de Firebase-console. Zeg het me als een wijziging nieuwe regels nodig heeft.
  Wijzigt `database.rules.json`, geef me dan altijd het pad naar het bestand op de branch (stuur het mee als bestand, en zet de GitHub-link naar de versie op de branch erbij), zodat ik het volledige bestand in één keer kan plakken.
- Licenties per club (Firebase `/clubs`) horen niet in deze openbare repo: geen clubnamen met proef, einddatum of `onbeperkt` in code, README of commits. Firebase is de bron; beheer gebeurt in de beheersite (privé-repo `MatchTracker-admin`).
- Schrijf niets naar de echte Firebase-database tijdens het testen. Gebruik de testclubs (`voorbeeld`, `neutraal`, `matchtracker`); die kunnen niet live delen.

## Lokaal testen

- Webserver: `python -m http.server 5173` (of `python3`), daarna http://localhost:5173. `file://` werkt niet.
- Screenshots, de video en de brand-afbeeldingen maak je met de scripts in `tools/` (Node 22+ en Chrome; in de cloud staat Chrome op `/usr/bin/google-chrome`).
- **In een cloudsessie (Linux) zien screenshots er anders uit dan op Windows** (lettertypes en rendering). Commit vernieuwde afbeeldingen in `docs/`, `brand/` of `tutorial.mp4` dus alleen als ik erom vraag. Uitzondering: **nieuwe** uitsnedes voor *Wat is er nieuw* in `docs/nieuw/` (zie hierboven) horen altijd bij een nieuwtje.

## Stijl

- Teksten in de app en de documentatie zijn in het Nederlands (Vlaams).
- Commitberichten: kort, in het Nederlands, met de versie vooraan bij een app-wijziging (bv. `v102: …`).
