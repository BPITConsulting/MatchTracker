/* Taal van de app (vertaalplan: Nederlands en Engels; README, "Vertaling").
   Nederlands is de brontaal én de sleutel: tr('Wie scoorde?') geeft in het Nederlands gewoon die tekst terug en zoekt
   in het Engels de vertaling op in taal-en.js (TAAL_EN). Ontbreekt een vertaling, dan blijft het Nederlands staan.

   Keuze van de taal, van sterk naar zwak:
   1. ?lang=en of ?lang=nl in de link (wordt onthouden op dit toestel: mt.lang);
   2. eerder onthouden keuze (mt.lang), later ook via de instellingen;
   3. standaardtaal van de club (lang in clubs.js) — fase 1;
   4. taal van het toestel (navigator.languages) — enkel als TAAL_AUTO aan staat.
   TAAL_AUTO staat uit tot de app volledig vertaald is (fase 1): anders krijgt een Engelstalige telefoon een half
   vertaalde app. Tot dan kan Engels enkel met ?lang=en (om te testen).

   De functie heet tr (niet t): in index.html is t al vaak een lokale variabele.

   Gebruik:
   - tr('Tekst') en tr('{n} kijkers', {n: 3}) (plaatshouders {naam});
   - tr.n(n, '1 kijker', '{n} kijkers') voor enkelvoud en meervoud (n vult {n} in);
   - tr.e(2) voor een rangtelwoord: '2e' of '2nd';
   - LOCALE voor datums ('nl-BE' of 'en-GB');
   - vaste tekst in de HTML hoeft niet aangepast: taalDom(document.body) vertaalt bij het opstarten de tekst en de
     attributen title, aria-label, placeholder en alt die exact in TAAL_EN staan. Iets dat niet vertaald mag worden
     (bv. een voorbeeldnaam): data-nt op dat element. */
var TAAL_AUTO = false;
var TAAL_TALEN = ['nl', 'en'];
var LANG = (function(){
  var q = /[?&]lang=([a-z]{2})(?:&|$)/.exec(location.search), keuze = '';
  try {
    if (q && TAAL_TALEN.indexOf(q[1]) >= 0){ if (q[1] === 'nl') localStorage.removeItem('mt.lang'); else localStorage.setItem('mt.lang', q[1]); return q[1]; }
    keuze = localStorage.getItem('mt.lang') || '';
  } catch (e) {}
  if (TAAL_TALEN.indexOf(keuze) >= 0) return keuze;
  if (TAAL_AUTO){
    var l = (navigator.languages && navigator.languages[0]) || navigator.language || '';
    if (/^en\b/i.test(l)) return 'en';
  }
  return 'nl';
})();
var LOCALE = LANG === 'en' ? 'en-GB' : 'nl-BE';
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
