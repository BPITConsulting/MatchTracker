/* Taal van de website (vertaling fase 2, README "Vertaling"): de Nederlandse pagina's staan in de hoofdmap, de Engelse in en/.
   Elke pagina noemt haar andere taal in de head: <link rel="alternate" hreflang="en|nl" href="…"> (ook voor Google).
   Dit script:
   - geeft het taalknopje (a[data-taal]) dezelfde ?club=… en #anker als deze pagina, zodat je op dezelfde plek uitkomt;
   - toont één keer een balkje "This page is also available in English" als de browser in het Engels staat en de pagina
     Nederlands is (en omgekeerd). Wegtikken wordt onthouden (mt.siteTaal). Nooit automatisch doorsturen: Google en
     bezoekers moeten elke taal kunnen openen. */
(function(){
  var taal = (document.documentElement.lang || 'nl').slice(0, 2);
  var ander = taal === 'en' ? 'nl' : 'en';
  function knopjes(){
    var a = document.querySelectorAll('a[data-taal]');
    for (var i = 0; i < a.length; i++){
      try {
        var u = new URL(a[i].getAttribute('href'), location.href);
        if (!u.search && location.search) u.search = location.search;
        if (!u.hash && location.hash) u.hash = location.hash;
        a[i].href = u.href;
      } catch (e) {}
      a[i].addEventListener('click', function(){ try { localStorage.setItem('mt.siteTaal', 'gekozen'); } catch (e) {} });
    }
  }
  function balkje(){
    var alt = document.querySelector('link[rel="alternate"][hreflang="' + ander + '"]');
    var knop = document.querySelector('a[data-taal]');
    if (!alt || !knop) return;
    var l = ((navigator.languages && navigator.languages[0]) || navigator.language || '').toLowerCase();
    if (l.slice(0, 2) !== ander) return;
    try { if (localStorage.getItem('mt.siteTaal')) return; } catch (e) { return; }
    var t = ander === 'en'
      ? {zin: 'This page is also available in English.', ga: 'English', weg: 'Close'}
      : {zin: 'Deze pagina bestaat ook in het Nederlands.', ga: 'Nederlands', weg: 'Sluiten'};
    var b = document.createElement('div');
    b.className = 'taalbalk'; b.lang = ander;
    b.setAttribute('style', 'position:fixed;left:12px;right:12px;bottom:calc(12px + env(safe-area-inset-bottom,0px));z-index:50;max-width:560px;margin:0 auto;display:flex;align-items:center;gap:10px;padding:10px 8px 10px 14px;border-radius:14px;background:#16304f;color:#f6f8fb;border:1px solid #2c4f7a;box-shadow:0 10px 30px rgba(0,0,0,.4);font:600 15px/1.4 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif');
    b.innerHTML = '<span style="flex:1;min-width:0">' + t.zin + '</span>'
      + '<a href="' + knop.href + '" style="background:#4fa3ff;color:#0b1a2e;border-radius:10px;padding:8px 14px;font-weight:800;text-decoration:none;white-space:nowrap">' + t.ga + '</a>'
      + '<button type="button" aria-label="' + t.weg + '" style="background:none;border:0;color:#a9c1e0;font-size:22px;line-height:1;padding:4px 8px;cursor:pointer">×</button>';
    b.querySelector('button').onclick = function(){ try { localStorage.setItem('mt.siteTaal', 'weg'); } catch (e) {} b.remove(); };
    b.querySelector('a').onclick = function(){ try { localStorage.setItem('mt.siteTaal', 'gekozen'); } catch (e) {} };
    document.body.appendChild(b);
  }
  function start(){ knopjes(); balkje(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
