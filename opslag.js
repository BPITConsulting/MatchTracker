/* Opslag op het toestel (localStorage): alle sleutels beginnen met "mt." (zie README, "Opslag op de telefoon").
   Vroeger was dat "kwsc.", uit de tijd dat de app enkel voor KWSC Lauwe was. Dit script wordt als eerste geladen
   (index.html, handleiding.html, nieuw.html) en kopieert elke oude sleutel naar de nieuwe naam, als die nog niet bestaat.
   Zo blijven de lopende wedstrijd, spelers, Mijn wedstrijden en de anonieme login (eigenaar van de live wedstrijden) behouden.
   De oude sleutels blijven voorlopig staan, voor wie nog even een oudere versie uit de cache opent; ze kunnen later weg. */
(function(){
  try {
    var old = [];
    for (var i = 0; i < localStorage.length; i++){ var k = localStorage.key(i); if (k && k.indexOf('kwsc.') === 0) old.push(k); }
    old.forEach(function(k){
      var n = 'mt.' + k.slice(5);
      if (localStorage.getItem(n) === null) localStorage.setItem(n, localStorage.getItem(k));
    });
    /* Eenmalig: een telefoon met een wedstrijd, spelers of Mijn wedstrijden maar zonder onthouden club komt van vóór
       de clublinks, toen de app enkel voor KWSC Lauwe was. Die onthoudt voortaan KWSC Lauwe, zodat ze daar blijft
       openen nu een telefoon zonder club naar de homepagina gaat (DEFAULT_CLUB is niet langer KWSC Lauwe). */
    if (!localStorage.getItem('mt.clubCheck')){
      if (!localStorage.getItem('mt.club') && (localStorage.getItem('mt.match.v2') || localStorage.getItem('mt.prefs.v2') || localStorage.getItem('mt.history')))
        localStorage.setItem('mt.club', 'kwsclauwe');
      localStorage.setItem('mt.clubCheck', '1');
    }
  } catch (e) {}
})();
