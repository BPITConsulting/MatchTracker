/* Clubs van Matchpuls: naam, logo en kleuren per club. Gedeeld door de app (index.html) en de handleiding.
   Nieuwe club: een regel in deze tabel + map clubs/<id>/ met logo.png en manifest.webmanifest (zie README, "Andere clubs").
   name    clubnaam in de app          short  naam onder het icoon op het beginscherm (±12 tekens)
   team    standaard ploegnaam         logo   clublogo (vierkant)
   color   hoofdkleur (donker scherm)  on     tekstkleur op die hoofdkleur
   pdf     accent in het PDF-verslag   pdfDark donkere tekstkleur in het PDF-verslag (op wit)
   color2  optioneel: tweede clubkleur, voor een club met twee kleuren (bv. geel en groen). Enkel waar de club herkenbaar
           moet zijn: streep op het scorebord, bolletje van de ploeg, GOAL-animatie, uitslag-afbeelding, PDF-kop en
           clubdashboard. Knoppen en tekst houden color. Zwart, wit of grijs: niet invullen (valt weg tegen de achtergrond).
   lang    taal van de club: 'nl' (standaard, mag weg) of 'en'. Geldt voor alle schermen van de club (trainer, ouders,
           clubdashboard, kantinescherm), behalve op een toestel dat in het Engels staat of waar iemand zelf koos (taal.js). */
var CLUBS = {
  kwsclauwe: {name:'KWSC Lauwe',   short:'KWSC Lauwe',   team:'KWSC Lauwe',   logo:'clubs/kwsclauwe/logo.png',    color:'#ffd400', on:'#111111', pdf:'#e0b400', pdfDark:'#7a6400'},
  kfcheist:  {name:'KFC Heist',    short:'KFC Heist',    team:'KFC Heist',    logo:'clubs/kfcheist/logo.png',     color:'#12a150', on:'#ffffff', pdf:'#12a150', pdfDark:'#0b5a2e'},
  kskvlierzele: {name:'KSK Vlierzele', short:'KSK Vlierzele', team:'KSK Vlierzele', logo:'clubs/kskvlierzele/logo.png', color:'#e0222a', on:'#ffffff', pdf:'#d61f27', pdfDark:'#8f1218'},
  voorbeeld: {name:'VV Voorbeeld', short:'VV Voorbeeld', team:'VV Voorbeeld', logo:'clubs/voorbeeld/logo.png',    color:'#4fa3ff', on:'#0b1a2e', pdf:'#1e63d6', pdfDark:'#123c7a'},
  // Matchpuls-stijl (blauw, generiek logo): schermen en live voorbeeld op de homepagina
  matchtracker: {name:'Onze club', short:'Matchpuls', team:'Onze club', logo:'brand/icon-512.png',        color:'#4fa3ff', on:'#0b1a2e', pdf:'#1e63d6', pdfDark:'#123c7a'},
  // neutrale fictieve club voor de schermafbeeldingen in de handleiding, de README en de video-uitleg
  neutraal:  {name:'Onze club',    short:'Onze club',    team:'Onze club',    logo:'clubs/neutraal/logo.svg',     color:'#d9dde3', on:'#111111', pdf:'#6b7280', pdfDark:'#374151'},
};
// Oude clubcodes die nog in links, op telefoons of in live wedstrijden kunnen staan
var CLUB_ALIASES = { kwsc: 'kwsclauwe' };
// Voorbeeld- en testclubs: geen live delen (de app weigert het, en database.rules.json ook), zodat ze geen gratis
// achterdeur zijn als er later een proefperiode of betaling per club komt. Pas je deze lijst aan, pas dan ook de regels aan.
var NO_LIVE_CLUBS = ['neutraal', 'matchtracker', 'voorbeeld'];
// Standaardclub, enkel waar toch een club nodig is zonder ?club= en zonder onthouden club (de app zelf gaat dan naar de
// homepagina): de generieke Matchpuls-stijl. Tot v107 was dit KWSC Lauwe.
var DEFAULT_CLUB = 'matchtracker', CLUB_KEY = 'mt.club';
/* Clubcode opzoeken: hoofdletters maken niet uit (?club=KWSCLauwe), oude codes worden omgezet. Onbekend: ''. */
function clubKey(id){
  id = String(id || '').toLowerCase();
  id = CLUB_ALIASES[id] || id;
  return CLUBS[id] ? id : '';
}
/* Welke club? Uit de link (?club=), anders de club die deze telefoon onthoudt.
   Een live link (?volg=) gebruikt enkel de link: wie meekijkt, krijgt de clubstijl van die wedstrijd zonder iets te onthouden. */
function clubId(){
  var q = new URLSearchParams(location.search), id = clubKey(q.get('club'));
  if (!id && !q.has('volg')){
    try {
      var saved = localStorage.getItem(CLUB_KEY) || '';
      id = clubKey(saved);
      if (id && id !== saved) localStorage.setItem(CLUB_KEY, id);   // oude code op deze telefoon bijwerken
    } catch (e) {}
  }
  return id || DEFAULT_CLUB;
}
