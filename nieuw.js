/* "Wat is er nieuw": inhoud van nieuw.html, gedeeld met de app (bolletje op het vraagteken).
   Nieuwste dag bovenaan. t: new = Nieuw, imp = Verbeterd, fix = Opgelost.
   img = uitsnede in docs/nieuw/<club>/ (per club in de clubkleuren, gemaakt met tools/nieuw-shots.mjs).
   o:1 = ook relevant voor ouders (live pagina); oh/op = titel/tekst voor ouders als die anders moet.
   Bij een nieuw punt: zet het bovenaan en verhoog NEWS_LATEST naar de nieuwe versie, dan krijgt het vraagteken weer een bolletje.
   Geldt het ook voor ouders (o:1), verhoog dan ook NEWS_LATEST_OUDERS: dan krijgt het nieuws-icoon op de live pagina een bolletje. */
var NEWS_LATEST = 'v137', NEWS_KEY = 'mt.newsSeen';
var NEWS_LATEST_OUDERS = 'v137', NEWS_KEY_OUDERS = 'mt.newsSeenOuders';
var NEWS = [
 {day:'2 december 2026', ver:'v114 – v137', items:[
  {t:'new', o:1, h:'Goal naspelen op het veld', p:'Staat Bekijk op het veld open op de live pagina en scoort je ploeg, dan speelt het veld de goal na: de assistgever geeft een hoge bal naar de scoorder, die hem in één keer in het doel trapt. Zonder assist dribbelt de scoorder zelf. Daarna verschijnt een banner met de scoorder, de assist en de minuut. Bij een tegendoelpunt gebeurt er niets op het veld.', oh:'Goal naspelen op het veld', op:'Staat Bekijk op het veld open en scoort je ploeg, dan speelt het veld de goal na: de bal gaat van de assistgever naar de scoorder en zo in het doel.', img:'N-goal-veld.png', narrow:1},
  {t:'fix', h:'Opstelling na een rode kaart', p:'Kreeg een speler rood (of twee keer geel), dan kan je bij de opstelling voor het volgende kwart nog maar één speler minder kiezen, bv. 7 in plaats van 8.', img:'N-rood.png', narrow:1},
  {t:'fix', o:1, h:'Kwart bovenaan het veld in 3D', p:'Staat Bekijk op het veld open, dan volgt de tekst bovenaan nu het kwart en de rust.', img:'N-veld3d.png', narrow:1},
  {t:'imp', h:'Keeper en kapitein in een keuzelijst', p:'Bij Opstelling kiezen kies je de keeper en de kapitein nu in twee keuzelijsten naast elkaar, in plaats van twee rijen met alle namen. Zo past het venster beter op je scherm.', img:'N-keuzelijst.png'},
  {t:'new', o:1, h:'Posities op het veld', p:'Bij Opstelling kiezen kan je nu ook de posities kiezen: een opstelling met één tik (bv. 3-3-1) of spelers naar hun plaats slepen. De ouders zien ze dan op hun echte plaats bij Bekijk op het veld. De app onthoudt de posities voor je ploeg, en bij een wissel neemt de invaller de plaats over. Helemaal optioneel.', oh:'Spelers op hun echte plaats', op:'Kiest de trainer de posities, dan staan de spelers bij Bekijk op het veld op hun echte plaats.', img:'N-posities.png'},
  {t:'new', o:1, h:'Op het veld in 3D voor de ouders', p:'Op de live pagina tikken ouders bij Op het veld op Bekijk op het veld: het veld kantelt open met de spelers in de clubkleur, de keeper in doel, de kapitein en gele kaarten. De plaatsen kiest de app (ter illustratie); bij een wissel neemt de invaller de plaats over.', oh:'Op het veld in 3D', op:'Tik bij Op het veld op Bekijk op het veld: het veld kantelt open met de spelers in de clubkleur en de keeper in doel. De plaatsen zijn ter illustratie.', img:'N-veld3d.png', narrow:1},
  {t:'new', o:1, h:'Reageren met een rechtsklik', p:'Volg je de wedstrijd op een computer? Klik met de rechtermuisknop op een doelpunt, redding of mooie actie van je ploeg en kies een emoji. Ingedrukt houden werkt ook nog.', oh:'Reageren met een rechtsklik', op:'Volg je op een computer? Klik met de rechtermuisknop op een doelpunt, redding of mooie actie van je ploeg en kies een emoji.', img:'N-rechtsklik.png'},
  {t:'new', o:1, h:'Nieuw logo', p:'Bij de nieuwe naam hoort een nieuw logo: een voetbal boven een hartslaglijn, de puls van de match. Het icoon op je beginscherm verandert mee zodra je telefoon het bijwerkt; op een iPhone zet je het eventueel opnieuw op je beginscherm.', op:'Matchpuls heeft een nieuw logo: een voetbal boven een hartslaglijn.', img:'N-logo.png', narrow:1},
  {t:'fix', h:'Toetsenbord op Android', p:'Bij het invullen van een naam of rugnummer schuift het formulier nu mee omhoog, in plaats van achter het toetsenbord te verdwijnen.'},
  {t:'new', o:1, h:'Match Tracker heet nu Matchpuls', p:'Nieuwe naam, zelfde app: puls is de hartslag, dus Matchpuls is de hartslag van de match. Alles werkt zoals voordien; je gegevens blijven gewoon staan.', op:'De app heet voortaan Matchpuls: de hartslag van de match.', img:'N-naam.png', narrow:1},
  {t:'new', o:1, h:'Nieuw adres: matchpuls.be', p:'De Match Tracker staat voortaan op matchpuls.be. Open je clublink op het nieuwe adres en zet het icoon opnieuw op je beginscherm. Spelers en wedstrijden van het oude adres komen niet mee; neem je spelers mee met Exporteren (oud adres) en Importeren (nieuw adres).', op:'De live wedstrijden staan voortaan op matchpuls.be.'}
 ]},
 {day:'1 december 2026', ver:'v95 – v113', items:[
  {t:'imp', h:'Handleiding en video-uitleg bijgewerkt', p:'Met de nieuwe functies: wie is er vandaag, meerdere ploegen, speelminuten en de uitslag als afbeelding, met nieuwe schermafbeeldingen.'},
  {t:'new', h:'Meerdere ploegen', p:'Volg je meer dan één ploeg (bv. U9 en U11)? Bovenaan het instellingenscherm kies je de ploeg, elk met eigen spelers en speelwijze. Mijn wedstrijden filtert per ploeg.', img:'N-ploegen.png'},
  {t:'new', h:'Wie is er vandaag?', p:'Bij de eerste opstelling duid je aan wie er niet is. Afwezigen verdwijnen uit de opstelling, de bank en de spelerkeuze, en staan niet in het verslag. Komt iemand te laat? Menu → Laatkomer toevoegen.', img:'N-aanwezig.png', narrow:1},
  {t:'new', o:1, h:'Uitslag delen als afbeelding', p:'Na de match maak je in het verslag een afbeelding in de clubkleuren met de eindstand, de score per kwart en de doelpunten, en deel je ze via WhatsApp, Signal, mail of gelijk welke app. Ook de ouders hebben de knop op de live pagina.', op:'Na de match staat onder het scorebord de knop Uitslag delen als afbeelding: een afbeelding in de clubkleuren met de eindstand en de doelpunten, om te delen via WhatsApp of gelijk welke app.', img:'N-uitslag.png'},
  {t:'new', h:'Enkel rugnummers in de live link', p:'Bij Live link voor ouders kies je of ouders de voornamen zien (zoals voorheen) of enkel rugnummers. Met enkel rugnummers gaan de namen niet mee naar de server; op je eigen telefoon, in het verslag en de PDF blijven ze staan.', img:'N-live-namen.png'},
  {t:'new', h:'Speelminuten per speler', p:'In het verslag, de PDF en de tekst zie je hoeveel minuten elke speler speelde, per kwart en in totaal. De app rekent het zelf uit met de opstelling, de wissels en de rode kaarten; je hoeft niets extra in te vullen. Ook tijdens de match, via het menu → Verslag & PDF. Ouders zien de minuten niet.', img:'N-speelminuten.png'},
  {t:'imp', h:'Rugnummer aanpassen', p:'Tik bij Onze spelers op een speler om naast de naam ook het rugnummer aan te passen (bv. 8 wordt 11), ook zonder naam. Met Verwijderen haal je een speler uit de selectie.', img:'N-rugnummer.png'},
  {t:'fix', h:'Spelers zonder naam in de opstelling', p:'Vul je maar een paar namen in, dan kan je de andere rugnummers nu ook kiezen bij de opstelling, een wissel of een doelpunt. De lijst wordt aangevuld tot het aantal spelers in je selectie. Ook de bank onder "Op het veld" toont nu alle spelers.'},
  {t:'new', h:'Idee of probleem melden', p:'Via het vraagteken rechtsboven (of het menu) stuur je ons rechtstreeks een idee of een probleem. Geen account nodig, en niets wordt openbaar.', img:'N-melden.png', narrow:1},
  {t:'imp', h:'Keeper en kapitein in de clubkleur', p:'De keeper heeft nu een badge in de clubkleur, net als de C van de kapitein.', img:'N-kapitein.png'},
  {t:'imp', h:'Veiligere live links', p:'Nieuwe live links krijgen een langere, veilig willekeurige code; een verwijderde wedstrijd neemt nu ook alle reacties mee.'}
 ]},
 {day:'30 november 2026', ver:'v53 – v94', items:[
  {t:'new', h:'Licentie en proefperiode', p:'Bovenaan het eerste scherm zie je hoe lang de proefperiode of licentie van je club nog loopt; de laatste dagen in oranje. Na de vervaldatum stoppen het bijhouden van wedstrijden, live delen en verslagen, tot de licentie verlengd is (knop Licentie verlengen).'},
  {t:'imp', h:'Exportcode met je club', p:'De code bij Exporteren begint nu met je eigen club (bv. KFCHEIST1:…) in plaats van altijd KWSC1. Oudere codes blijven gewoon werken bij Importeren.'},
  {t:'new', o:1, h:'Kapitein', p:'Duid bij de opstelling ook een kapitein aan (dat mag de keeper zijn). Hij krijgt een C bij "Op het veld" en in de tijdlijn, ook bij de ouders.', op:'De kapitein staat met een C bij "Op het veld" en in de tijdlijn.', img:'N-kapitein.png'},
  {t:'imp', o:1, h:'Aftrap in de klok bij de ouders', p:'Voor de aftrap staat in de klok bij de ouders "Aftrap om 15:30" in plaats van enkel het uur.', oh:'Aftrap in de klok', op:'Voor de aftrap staat in de klok "Aftrap om 15:30" in plaats van enkel het uur.'},
  {t:'fix', o:1, h:'Gekleurde balk in Safari', p:'Na een melding kleurde de balk onderaan in Safari (iPhone) mee in de clubkleur tot je de pagina opnieuw laadde.'},
  {t:'imp', o:1, h:'Nieuwste doelpunt bovenaan bij de ouders', p:'In het verloop op de live pagina staat het meest recente doelpunt nu bovenaan. Bij de trainer, in het verslag en de PDF blijft het chronologisch.', oh:'Nieuwste doelpunt bovenaan', op:'In het verloop van de doelpunten staat het meest recente doelpunt nu bovenaan.'},
  {t:'new', o:1, h:'Wat is er nieuw ook voor ouders', p:'Op de live pagina staat nu een eigen nieuws-icoon met enkel wat ouders aanbelangt, in het licht of donker thema dat ze gekozen hebben.', oh:'Wat is er nieuw', op:'Via het ✦-icoon bovenaan de live pagina zie je wat er nieuw is voor wie meekijkt. Een bolletje betekent dat er iets nieuws is.'},
  {t:'new', o:1, h:'Meer emoji', p:'Met de + in de emojibalk kies je uit 24 extra emoji, zoals 🏆 🙌 💯 🧤 of een hartje in je clubkleur. Zijn er veel verschillende reacties, dan zie je de 4 meest gekozen en tik je op +N voor de rest.', img:'N-meer-emoji.png'},
  {t:'imp', h:'Rust ook in de klok van de trainer', p:'Na "Einde K1" staat ook op het scherm van de trainer "Rust na K1" in de klok, net als bij de ouders.'},
  {t:'new', o:1, op:'Houd een doelpunt, redding of mooie actie van je ploeg ingedrukt en kies 👏 🔥 ⚽ 😍 💪 of 😮, zoals bij WhatsApp. Nog eens tikken haalt je reactie weg. Iedereen ziet hoeveel reacties er zijn, geen namen.', h:'Reageren met een emoji', p:'Ouders houden een doelpunt, redding of mooie actie van de eigen ploeg ingedrukt en kiezen 👏 🔥 ⚽ 😍 💪 of 😮. De tellers staan bij de ouders én bij de trainer.', img:'N-reacties.png'},
  {t:'new', h:'Wat is er nieuw', p:'Via het vraagteken rechtsboven zie je voortaan wat er veranderd is. Een bolletje op het vraagteken betekent dat er iets nieuws is.'},
  {t:'new', o:1, op:'Heeft de trainer de live wedstrijd verwijderd, dan zie je enkel deze melding in plaats van een leeg scorebord.', h:'Wedstrijd niet gevonden', p:'Verwijdert de trainer de live wedstrijd, dan zien ouders die de link nog openen enkel deze melding, geen leeg scorebord.', img:'N-niet-gevonden.png'},
  {t:'imp', o:1, oh:'Rust in de klok', op:'Na een kwart staat in de klok "Rust na K1" in plaats van een stilstaande tijd.', h:'Rust in de klok bij de ouders', p:'Na "Einde K1" staat in de klok bij de ouders "Rust na K1" in plaats van een stilstaande tijd.', img:'N-rust.png'},
  {t:'new', o:1, oh:'Elke actie als melding', op:'Schot, redding, kaart, wissel … van je ploeg verschijnt meteen als korte melding onderaan in de clubkleur.', h:'Ouders zien elke actie', p:'Schot, redding, kaart, wissel … van je eigen ploeg verschijnt bij de ouders als korte melding onderaan.', img:'N-ouder-melding.png'},
  {t:'imp', h:'Melding onderaan', p:'Na elke actie verschijnt de melding nu onderaan in de clubkleur, met Ongedaan binnen handbereik.', img:'N-melding.png'},
  {t:'new', o:1, h:'Licht of donker', p:'Met het zon/maan-icoon wissel je naar een licht scherm, beter leesbaar in fel zonlicht.', img:'N-licht.png'},
  {t:'new', h:'Je eigen club', p:'Elke club heeft een eigen link met naam, logo en kleuren, ook als icoon op het beginscherm, in de handleiding en in het PDF-verslag.', img:'N-thema-knop.png', narrow:1},
  {t:'new', h:'Homepagina en Club aanmelden', p:'Op matchtracker.bpitconsulting.be staat nu uitleg met een live voorbeeld, en andere clubs kunnen zich gratis aanmelden.'}
 ]},
 {day:'29 november 2026', ver:'v38 – v52', items:[
  {t:'new', h:'Mijn wedstrijden', p:'Je vorige wedstrijden blijven op je telefoon: verslag en PDF opnieuw openen, of een live link verwijderen.', img:'N-mijn-wedstrijden.png'},
  {t:'new', h:'Tegenstanders onthouden', p:'Eerdere tegenstanders worden voorgesteld terwijl je typt, met hun kleur.', img:'N-tegenstanders.png'},
  {t:'new', h:'Live voorbeeld en video-uitleg', p:'In de handleiding: een live voorbeeld van wat ouders zien, en een video van 1 minuut.'},
  {t:'imp', o:1, h:'Live pagina', p:'Rood knipperend live-bolletje en een sluitknop rechtsboven.', img:'N-live.png'},
  {t:'imp', o:1, op:'Spelers met een gele kaart krijgen een geel kaartje bij "Op het veld", en je eigen ploeg staat altijd eerst bij de doelpunten.', h:'Gele kaart op het veld', p:'Spelers met een gele kaart krijgen een geel kaartje op de kaart "Op het veld"; je eigen ploeg staat altijd eerst bij de doelpunten.', img:'N-geel-veld.png'},
  {t:'imp', h:'Zuiniger live delen', p:'Live delen gebruikt minder data en verbindingen, zonder dat de klok bij de ouders minder juist loopt.'},
  {t:'fix', o:1, h:'Demomelding op echte live links', p:'De melding "Demo" stond soms ook op een echte live wedstrijd.'}
 ]},
 {day:'28 november 2026', ver:'tot v37', items:[
  {t:'new', o:1, oh:'GOAL!', op:'Scoort je ploeg, dan kleurt het scorebord even in de clubkleur met de scorer en de nieuwe stand.', h:'GOAL! bij de ouders', p:'Scoort je ploeg, dan kleurt het scorebord bij de ouders even in de clubkleur met de scorer en de nieuwe stand.', img:'N-goal.png'},
  {t:'new', o:1, h:'Verloop van de doelpunten', p:'Stand, minuut, scorer en assist onder elkaar, bij de trainer, de ouders en in het verslag.', img:'N-verloop.png'},
  {t:'new', h:'Datum en aanvangsuur', p:'Ook in het verslag en de PDF.', img:'N-datum.png'},
  {t:'new', h:'Spelers overzetten', p:'Exporteer spelers en instellingen als code en importeer ze op een andere telefoon.'},
  {t:'fix', h:'Importeren', p:'Een geplakte code met regeleindes, spaties of tekst errond wordt nu ook herkend.'}
 ]},
 {day:'27 november 2026', ver:'eerste versie', items:[
  {t:'new', o:1, oh:'Live volgen', op:'Volg de wedstrijd live in je browser: klok, score, doelpunten, opstelling en tijdlijn, zonder app of account.', h:'Match Tracker', p:'Klok, score, 16 acties voor beide ploegen, opstelling met keeper, wissels, kaarten en een live link voor de ouders.'},
  {t:'fix', o:1, op:'De live pagina werd na de aftrap niet meer bijgewerkt; de klok loopt nu gelijk met die van de trainer.', h:'Live link na de aftrap', p:'De live link werd na de aftrap niet meer bijgewerkt; de klok bij de ouders loopt nu gelijk met de trainer.'}
 ]}
];
function newsUnseen(ouders){ try { return ouders ? localStorage.getItem(NEWS_KEY_OUDERS) !== NEWS_LATEST_OUDERS : localStorage.getItem(NEWS_KEY) !== NEWS_LATEST; } catch (e) { return false; } }
function newsSeen(ouders){ try { ouders ? localStorage.setItem(NEWS_KEY_OUDERS, NEWS_LATEST_OUDERS) : localStorage.setItem(NEWS_KEY, NEWS_LATEST); } catch (e) {} }
