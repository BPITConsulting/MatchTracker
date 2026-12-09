# Roadmap

Mogelijke uitbreidingen van Matchpuls, zodat interessante ideeën niet verloren gaan. Niets hiervan is al gebouwd of gepland: elk punt is een [issue op GitHub](https://github.com/BPITConsulting/MatchTracker/issues?q=is%3Aissue+label%3Aroadmap) met het label `roadmap`, waar de uitleg, open vragen en discussie staan.

De horizon is een [mijlpaal](https://github.com/BPITConsulting/MatchTracker/milestones):

- **Volgende**: eerstvolgende kandidaten om te bouwen.
- **Later**: interessant, maar eerst de volgende stappen.
- **Ideeën**: nog niet beslist; vooral om niet uit het oog te verliezen.

## Volgende

| # | Wat | Thema |
|---|---|---|
| [#2](https://github.com/BPITConsulting/MatchTracker/issues/2) | **Seizoensoverzicht en klassement per ploeg**: topscorers, assists, minuten over alle wedstrijden, ook als verschillende mensen ze bijhouden (nachtelijke telling per club en ploeg, ook voor de ouders) | coach, ouders, privacy |

## Later

| # | Wat | Thema |
|---|---|---|
| [#3](https://github.com/BPITConsulting/MatchTracker/issues/3) | **Gelijke speeltijd**: minuten tot nu toe bij de opstelling, een eerlijk voorstel voor het volgende kwart, een doel per ploeg, eventueel over het seizoen | coach |
| [#109](https://github.com/BPITConsulting/MatchTracker/issues/109) | **Wisselvoorstellen** tijdens de wedstrijd: wie eruit en wie erin, herinnering als iemand lang op de bank zit, eventueel een wisselschema (na #3) | coach |
| [#6](https://github.com/BPITConsulting/MatchTracker/issues/6) | **Wedstrijd overnemen** op een tweede toestel (lege batterij, afgevaardigde) | coach |
| [#7](https://github.com/BPITConsulting/MatchTracker/issues/7) | **Tegenstander zoeken in een clublijst** met logo en kleuren (wacht op antwoord van voetbalinbelgie.be) | coach |

## Ideeën

| # | Wat | Thema |
|---|---|---|
| [#8](https://github.com/BPITConsulting/MatchTracker/issues/8) | **Wedstrijdkalender automatisch ophalen** (geen publieke bron; eerst toestemming) | club |
| [#11](https://github.com/BPITConsulting/MatchTracker/issues/11) | **Melding bij een doelpunt** voor ouders (webpush) | ouders |
| [#22](https://github.com/BPITConsulting/MatchTracker/issues/22) | **Acties ingeven met een spraakcommando** (bv. "goal nummer 7"): microfoonknop, eerst een proefpagina om langs het veld te testen; open vragen over privacy (opname naar Google/Apple), bereik en lawaai | coach |

## Gebouwd

| # | Wat | Versie |
|---|---|---|
| [#9](https://github.com/BPITConsulting/MatchTracker/issues/9) | **Huisstijl per club** via `?club=<id>` (zie README, *Andere clubs*) | v53 |
| [#13](https://github.com/BPITConsulting/MatchTracker/issues/13) | **Proefperiode per club**: meldingen, live delen en verslagen geblokkeerd na de vervaldatum, `onbeperkt` als uitzondering | v94 |
| [#1](https://github.com/BPITConsulting/MatchTracker/issues/1) | **Speelminuten per speler** in verslag, PDF en tekst (per periode en totaal), enkel voor de trainer | v105 |
| [#4](https://github.com/BPITConsulting/MatchTracker/issues/4) | **Privacy**: privacyverklaring, keuze *Enkel rugnummers* in de live link (v106), bewaartermijn 3 maanden (wissen: #14) | v106 |
| [#25](https://github.com/BPITConsulting/MatchTracker/issues/25) | **Uitslag delen als afbeelding** in de clubkleuren, via het deelmenu (gelijk welk kanaal), voor trainer en ouders | v109 |
| [#24](https://github.com/BPITConsulting/MatchTracker/issues/24) | **Wie is er vandaag?** Afwezigen aanduiden bij de aftrap; ze staan nergens tijdens of na de wedstrijd, behalve bij *Laatkomer toevoegen* | v111 |
| [#27](https://github.com/BPITConsulting/MatchTracker/issues/27) | **Meerdere ploegen op één toestel**: ploeg kiezen en beheren, eigen spelers en speelwijze, filter in *Mijn wedstrijden* | v112 |
| [#10](https://github.com/BPITConsulting/MatchTracker/issues/10) | **Eigen naam en domein**: Matchpuls op matchpuls.be (nieuw domein v114, naam v115, logo v121) | v114 |
| [#14](https://github.com/BPITConsulting/MatchTracker/issues/14) | **Oude live wedstrijden opruimen** na 90 dagen, samen met kijkers en reacties: elke nacht via de Azure Function `opkuis` (echt wissen sinds 2/12/2026) | admin |
| [#72](https://github.com/BPITConsulting/MatchTracker/issues/72) | **Competitie of beker, verlengingen en strafschoppen**: bekericoon, verlengingen (aantal en duur te kiezen), strafschoppen 3 of 5 per ploeg, "3–3 n.v. (4–2 na strafschoppen)" | v142 |
| [#5](https://github.com/BPITConsulting/MatchTracker/issues/5) | **Clubdashboard**: `?club=<id>&live` met alle live wedstrijden van de club, straks en vandaag gespeeld; doorklikken naar de wedstrijd met een terugknop; `&tv` voor de kantine | v146 |
| [#26](https://github.com/BPITConsulting/MatchTracker/issues/26) | **Tornooimodus**: meerdere korte wedstrijden na elkaar met een eigen speelwijze, *Volgende wedstrijd*, één live link voor de hele dag, overzicht (PDF, afbeelding, tekst) en één kaart in *Mijn wedstrijden* | v167 |
| [#114](https://github.com/BPITConsulting/MatchTracker/issues/114) | **Melding vanuit de beheersite**: banner bij een storing of gepland onderhoud (info, onderhoud, storing) voor trainers, ouders en het clubdashboard; per club mogelijk, standaard alle clubs; met logboek ([mockup](mockups/melding.html)) | v170 |
| [#12](https://github.com/BPITConsulting/MatchTracker/issues/12) | **Firebase-gebruik opvolgen**: Firebase staat sinds december 2026 op het Blaze-plan (nodig voor de monitoring); Zabbix en de tab *Monitoring* van de beheersite volgen verbindingen en download op | dec 2026 |
| [#119](https://github.com/BPITConsulting/MatchTracker/issues/119) | **Andere live wedstrijden van de club**: op de live pagina staat onder *Alle wedstrijden* bv. *Nog 2 live wedstrijden* (elke 60 s bijgewerkt, enkel als er andere wedstrijden live zijn), naar het clubdashboard | v189 |
| [#128](https://github.com/BPITConsulting/MatchTracker/issues/128) | **Laatste goals op het kantinescherm**: de recentste doelpunten van alle wedstrijden van vandaag (ook van de tegenstanders), zonder namen, enkel op `&tv`; op drukke dagen een band onderaan ([mockup](mockups/dashboard-goals.html)) | v179 |
| [#150](https://github.com/BPITConsulting/MatchTracker/issues/150) | **Locatie van de wedstrijd**: thuis het terrein van de club (beheersite), uit het terrein van de vorige keer of zoeken op de naam; ouders krijgen een knop *Route* naar Google Maps; ook in het gedeelde bericht en bij *Overzetten* ([mockup](mockups/locatie.html)) | v192 |

## Een idee toevoegen

Maak een issue aan met het label `roadmap`, een `thema:`-label en een mijlpaal (horizon), en zet het in de tabel hierboven. Schuift een punt op of wordt het gebouwd, pas dan de mijlpaal aan of sluit het issue en haal het hier weg.
