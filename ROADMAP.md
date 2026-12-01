# Roadmap

Mogelijke uitbreidingen van de Match Tracker, zodat interessante ideeën niet verloren gaan. Niets hiervan is al gebouwd of gepland: elk punt is een [issue op GitHub](https://github.com/BPITConsulting/MatchTracker/issues?q=is%3Aissue+label%3Aroadmap) met het label `roadmap`, waar de uitleg, open vragen en discussie staan.

De horizon is een [mijlpaal](https://github.com/BPITConsulting/MatchTracker/milestones):

- **Volgende**: eerstvolgende kandidaten om te bouwen.
- **Later**: interessant, maar eerst de volgende stappen.
- **Ideeën**: nog niet beslist; vooral om niet uit het oog te verliezen.

## Volgende

| # | Wat | Thema |
|---|---|---|
| [#1](https://github.com/BPITConsulting/MatchTracker/issues/1) | **Speelminuten per speler**: berekend uit opstelling, wissels en klok; in verslag en PDF | coach |
| [#2](https://github.com/BPITConsulting/MatchTracker/issues/2) | **Seizoensoverzicht per speler**: minuten, doelpunten, assists, kaarten over alle wedstrijden (na #1) | coach |
| [#4](https://github.com/BPITConsulting/MatchTracker/issues/4) | **Privacy**: privacyverklaring, keuze voornamen of enkel rugnummers in de live link, bewaartermijn | privacy |
| [#24](https://github.com/BPITConsulting/MatchTracker/issues/24) | **Aanwezig vandaag?** Afwezige spelers aanduiden voor de wedstrijd; ze verdwijnen uit opstelling, bank en kiezers, en tellen apart in de speelminuten | coach |

## Later

| # | Wat | Thema |
|---|---|---|
| [#3](https://github.com/BPITConsulting/MatchTracker/issues/3) | **Eerlijke speeltijd**: minuten tot nu toe zien bij het kiezen van de opstelling (na #1) | coach |
| [#5](https://github.com/BPITConsulting/MatchTracker/issues/5) | **Clubpagina** met alle live wedstrijden van een club | ouders |
| [#6](https://github.com/BPITConsulting/MatchTracker/issues/6) | **Wedstrijd overnemen** op een tweede toestel (lege batterij, afgevaardigde) | coach |
| [#7](https://github.com/BPITConsulting/MatchTracker/issues/7) | **Tegenstander zoeken in een clublijst** met logo en kleuren (wacht op antwoord van voetbalinbelgie.be) | coach |
| [#12](https://github.com/BPITConsulting/MatchTracker/issues/12) | **Firebase-gebruik opvolgen** en zo nodig naar het Blaze-plan met budgetalarm | techniek |
| [#14](https://github.com/BPITConsulting/MatchTracker/issues/14) | **Oude live wedstrijden opruimen** na 3 maanden, samen met kijkers en reacties: gebouwd (Azure Function, nu in droogloop); nog: echt wissen aanzetten, Zabbix zuiniger laten opvragen | techniek |
| [#26](https://github.com/BPITConsulting/MatchTracker/issues/26) | **Tornooimodus**: meerdere korte wedstrijden na elkaar, één live link en een overzicht van de hele dag | coach |
| [#27](https://github.com/BPITConsulting/MatchTracker/issues/27) | **Meerdere ploegen op één toestel** (bv. U9 en U11), elk met eigen spelers, speelwijze en *Mijn wedstrijden* | coach |

## Ideeën

| # | Wat | Thema |
|---|---|---|
| [#8](https://github.com/BPITConsulting/MatchTracker/issues/8) | **Wedstrijdkalender automatisch ophalen** (geen publieke bron; eerst toestemming) | club |
| [#10](https://github.com/BPITConsulting/MatchTracker/issues/10) | **Eigen naam** bij een bredere uitrol (matchtracker.be bestaat al) | club |
| [#11](https://github.com/BPITConsulting/MatchTracker/issues/11) | **Melding bij een doelpunt** voor ouders (webpush) | ouders |
| [#13](https://github.com/BPITConsulting/MatchTracker/issues/13) | **Proefperiode per club** (bv. 1 maand gratis): melding in de app en live delen afdwingen via de Firebase-regels; pas als er meer clubs bijkomen | club |
| [#22](https://github.com/BPITConsulting/MatchTracker/issues/22) | **Acties ingeven met een spraakcommando** (bv. "goal nummer 7"): microfoonknop, eerst een proefpagina om langs het veld te testen; open vragen over privacy (opname naar Google/Apple), bereik en lawaai | coach |

## Gebouwd

| # | Wat | Versie |
|---|---|---|
| [#9](https://github.com/BPITConsulting/MatchTracker/issues/9) | **Huisstijl per club** via `?club=<id>` (zie README, *Andere clubs*) | v53 |
| [#25](https://github.com/BPITConsulting/MatchTracker/issues/25) | **Uitslag delen als afbeelding** in de clubkleuren, via het deelmenu (gelijk welk kanaal), voor trainer en ouders | v109 |

## Een idee toevoegen

Maak een issue aan met het label `roadmap`, een `thema:`-label en een mijlpaal (horizon), en zet het in de tabel hierboven. Schuift een punt op of wordt het gebouwd, pas dan de mijlpaal aan of sluit het issue en haal het hier weg.
