/* Clubs van de Match Tracker: naam, logo en kleuren per club. Gedeeld door de app (index.html) en de handleiding.
   Nieuwe club: een regel in deze tabel + map clubs/<id>/ met logo.png en manifest.webmanifest (zie README, "Andere clubs").
   name    clubnaam in de app          short  naam onder het icoon op het beginscherm (±12 tekens)
   team    standaard ploegnaam         logo   clublogo (vierkant)
   color   hoofdkleur (donker scherm)  on     tekstkleur op die hoofdkleur
   pdf     accent in het PDF-verslag   pdfDark donkere tekstkleur in het PDF-verslag (op wit) */
var CLUBS = {
  kwsc:      {name:'KWSC Lauwe',   short:'KWSC Lauwe',   team:'KWSC Lauwe',   logo:'logo.png',                    color:'#ffd400', on:'#111111', pdf:'#e0b400', pdfDark:'#7a6400'},
  kfcheist:  {name:'KFC Heist',    short:'KFC Heist',    team:'KFC Heist',    logo:'clubs/kfcheist/logo.png',     color:'#12a150', on:'#ffffff', pdf:'#12a150', pdfDark:'#0b5a2e'},
  voorbeeld: {name:'VV Voorbeeld', short:'VV Voorbeeld', team:'VV Voorbeeld', logo:'clubs/voorbeeld/logo.png',    color:'#4fa3ff', on:'#0b1a2e', pdf:'#1e63d6', pdfDark:'#123c7a'},
  // neutrale fictieve club voor de schermafbeeldingen in de handleiding, de README en de video-uitleg
  neutraal:  {name:'Onze club',    short:'Onze club',    team:'Onze club',    logo:'clubs/neutraal/logo.svg',     color:'#d9dde3', on:'#111111', pdf:'#6b7280', pdfDark:'#374151'},
};
var DEFAULT_CLUB = 'kwsc', CLUB_KEY = 'kwsc.club';
/* Welke club? Uit de link (?club=, hoofdletters maken niet uit), anders de club die deze telefoon onthoudt.
   Een live link (?volg=) gebruikt enkel de link: wie meekijkt, krijgt de clubstijl van die wedstrijd zonder iets te onthouden. */
function clubId(){
  var q = new URLSearchParams(location.search), id = (q.get('club') || '').toLowerCase();
  if (!CLUBS[id] && !q.has('volg')){ try { id = localStorage.getItem(CLUB_KEY) || ''; } catch (e) {} }
  return CLUBS[id] ? id : DEFAULT_CLUB;
}
