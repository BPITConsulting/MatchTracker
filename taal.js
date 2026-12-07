/* Taal van de app (vertaalplan: Nederlands en Engels; README, "Vertaling").
   Nederlands is de brontaal én de sleutel: tr('Wie scoorde?') geeft in het Nederlands gewoon die tekst terug en zoekt
   in het Engels de vertaling op in taal-en.js (TAAL_EN). Ontbreekt een vertaling, dan blijft het Nederlands staan.

   Keuze van de taal, van sterk naar zwak:
   1. ?lang=en of ?lang=nl in de link (wordt onthouden op dit toestel: mt.lang, behalve in de ingebedde demo met &embed);
      ?lang=auto wist die keuze;
   2. eigen keuze in het venster Taal · Language (mt.lang; hulpmenu van de trainer, onderaan de pagina);
   3. Automatisch: staat de telefoon of computer in het Engels, dan Engels;
   4. anders de taal van de club (lang in clubs.js, standaard Nederlands).
   Zo krijgt elke club haar eigen taal op alle schermen (trainer, ouders, clubdashboard, kantinescherm), behalve op een
   toestel dat in het Engels staat. taal.js laadt daarom na clubs.js.

   De functie heet tr (niet t): in index.html is t al vaak een lokale variabele.

   Gebruik:
   - tr('Tekst') en tr('{n} kijkers', {n: 3}) (plaatshouders {naam});
   - tr.n(n, '1 kijker', '{n} kijkers') voor enkelvoud en meervoud (n vult {n} in);
   - tr.e(2) voor een rangtelwoord: '2e' of '2nd';
   - LOCALE voor datums ('nl-BE' of 'en-GB');
   - vaste tekst in de HTML hoeft niet aangepast: taalDom(document.body) vertaalt bij het opstarten de tekst en de
     attributen title, aria-label, placeholder en alt die exact in TAAL_EN staan. Iets dat niet vertaald mag worden
     (bv. een voorbeeldnaam): data-nt op dat element. */
var TAAL_AUTO = true;   // 3. hierboven; false: de taal van het toestel telt niet mee
var TAAL_TALEN = ['nl', 'en'];
var TAAL_KEY = 'mt.lang';
/* Wat Automatisch nu kiest, en waarom: {lang, door: 'toestel' | 'club'} */
function taalAuto(){
  var l = (navigator.languages && navigator.languages[0]) || navigator.language || '';
  if (TAAL_AUTO && /^en\b/i.test(l)) return {lang: 'en', door: 'toestel'};
  var c = '';
  try { c = (typeof CLUBS !== 'undefined' && CLUBS[clubId()] && CLUBS[clubId()].lang) || ''; } catch (e) {}
  return {lang: TAAL_TALEN.indexOf(c) >= 0 ? c : 'nl', door: 'club'};
}
/* Eigen keuze op dit toestel ('nl', 'en' of '' voor Automatisch) */
function taalKeuze(){ try { var k = localStorage.getItem(TAAL_KEY) || ''; return TAAL_TALEN.indexOf(k) >= 0 ? k : ''; } catch (e) { return ''; } }
var LANG = (function(){
  var q = /[?&]lang=([a-z]{2,4})(?:&|$)/.exec(location.search);
  try {
    if (q && q[1] === 'auto') localStorage.removeItem(TAAL_KEY);
    else if (q && TAAL_TALEN.indexOf(q[1]) >= 0){
      if (!/[?&]embed(=|&|$)/.test(location.search)) localStorage.setItem(TAAL_KEY, q[1]);   // ingebedde demo (homepagina): niet onthouden
      return q[1];
    }
  } catch (e) { if (q && TAAL_TALEN.indexOf(q[1]) >= 0) return q[1]; }
  return taalKeuze() || taalAuto().lang;
})();
var LOCALE = LANG === 'en' ? 'en-GB' : 'nl-BE';
/* De voorbeeldclubs (neutraal, matchtracker) heten 'Onze club': in het Engels 'Our club' (enkel deze vaste naam, geen echte clubnamen) */
if (LANG === 'en' && typeof CLUBS !== 'undefined') Object.keys(CLUBS).forEach(function(k){
  ['name', 'short', 'team'].forEach(function(f){ if (CLUBS[k][f] === 'Onze club') CLUBS[k][f] = 'Our club'; });
});
document.documentElement.lang = LANG;
var TAAL_EN = {};
/* het vertaalbestand enkel laden als het nodig is (synchroon, zoals de andere scripts in de head) */
if (LANG === 'en') document.write('<script src="taal-en.js"><\/script>');

function tr(s, v){
  var r = s;
  if (LANG !== 'nl' && TAAL_EN && Object.prototype.hasOwnProperty.call(TAAL_EN, s)) r = TAAL_EN[s];
  if (v) r = r.replace(/\{(\w+)\}/g, function(m, k){ return v[k] !== undefined ? v[k] : m; });
  return r;
}
tr.n = function(n, een, meer, v){
  var o = {n: n}; if (v) for (var k in v) o[k] = v[k];
  return tr(n === 1 ? een : meer, o);
};
/* rangtelwoord: 1e, 2e … in het Nederlands; 1st, 2nd, 3rd, 4th … in het Engels */
tr.e = function(n){
  if (LANG !== 'en') return n + 'e';
  var m = n % 100; return n + (m >= 11 && m <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
};
/* vaste tekst in de HTML vertalen (enkel exacte treffers; witruimte rond de tekst blijft) */
function taalDom(root){
  if (LANG === 'nl' || !root) return;
  var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {acceptNode: function(n){
    var p = n.parentNode; if (!p || p.closest && p.closest('[data-nt],script,style')) return NodeFilter.FILTER_REJECT;
    return /\S/.test(n.nodeValue) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP; }}), n, todo = [];
  while ((n = w.nextNode())) todo.push(n);
  todo.forEach(function(n){
    var m = /^(\s*)([\s\S]*?)(\s*)$/.exec(n.nodeValue), k = m[2];
    if (Object.prototype.hasOwnProperty.call(TAAL_EN, k)) n.nodeValue = m[1] + TAAL_EN[k] + m[3];
  });
  ['title', 'aria-label', 'placeholder', 'alt'].forEach(function(a){
    root.querySelectorAll('[' + a + ']').forEach(function(el){
      if (el.closest('[data-nt]')) return;
      var v = el.getAttribute(a);
      if (v && Object.prototype.hasOwnProperty.call(TAAL_EN, v)) el.setAttribute(a, TAAL_EN[v]);
    });
  });
}
