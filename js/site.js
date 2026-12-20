/*
 * Le déroulé du site : l'entrée, son nom en poussière d'étoiles, le cœur
 * de noms, les quinze parties de la lettre, la signature et le final.
 * Les textes viennent de config.js.
 */
(function (global) {
  'use strict';

  var doc = global.document;
  var Amour = global.Amour;
  var H = Amour.coeur, ciel = Amour.ciel, M = Amour.musique;
  var C = global.DECLARATION || {};
  var nom = C.nom || 'Mon amour';
  var lettre = Array.isArray(C.lettre) ? C.lettre : [];
  var reduit = global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function $(id) { return doc.getElementById(id); }
  function creer(balise, classe, texte) {
    var el = doc.createElement(balise);
    if (classe) el.className = classe;
    if (texte != null) el.textContent = texte;
    return el;
  }

  // Les phrases du ciel : celles qui portent son nom, et les plus courtes,
  // sont écrites à la main.
  var phrases = (C.phrasesFlottantes || ['Je t’aime {nom}']).map(function (p) {
    var texte = H.remplacerNom(p, nom);
    var latin = /[A-Za-zÀ-ÿ]/.test(texte);
    return { texte: texte, script: latin && (p.indexOf('{nom}') >= 0 || texte.length < 16) };
  });
  var eclatsFinal = ((C.final && C.final.eclats) || ['Je t’aime {nom}', '{nom}']).map(function (p) {
    var texte = H.remplacerNom(p, nom);
    return { texte: texte, script: /[A-Za-zÀ-ÿ]/.test(texte) };
  });

  /* ------------------------------------------------------------------ */
  /* Construction de la page                                             */
  /* ------------------------------------------------------------------ */

  var el = {
    porte: $('porte'), entrer: $('entrer'), son: $('son'),
    nom: $('nom'), sousTitre: $('sous-titre'), defiler: $('defiler'),
    rangs: $('rangs'), parties: $('parties'), constellation: $('constellation'),
    formule: $('formule'), signature: $('signature'),
    finalTitre: $('final-titre'), finalInvitation: $('final-invitation'),
    revivre: $('revivre'), finalSection: $('final'), dedicace: $('dedicace')
  };

  doc.title = 'Pour ' + nom + ' ❤️';
  el.nom.textContent = nom;
  el.sousTitre.textContent = C.sousTitre || '';
  el.formule.textContent = C.formule || '';
  el.signature.textContent = C.signature || '';
  if (C.final) {
    el.finalTitre.textContent = C.final.titre || '';
    el.finalInvitation.textContent = C.final.invitation || '';
  }
  el.dedicace.textContent = 'Pour ' + nom + (C.signature ? ', de ' + C.signature : '') + ' ❤';

  // Le cœur de noms : des rangées de son nom qui glissent, découpées en cœur.
  (function () {
    var nbRangs = 30;
    for (var i = 0; i < nbRangs; i++) {
      var rang = creer('div', 'rang');
      var bande = creer('div', 'rang__bande');
      var morceau = '';
      for (var k = 0; k < 8; k++) morceau += nom + '  ❤  ';
      bande.appendChild(creer('span', null, morceau));
      bande.appendChild(creer('span', null, morceau));
      bande.style.animationDuration = (16 + (i % 5) * 4) + 's';
      if (i % 2) bande.classList.add('rang__bande--inverse');
      rang.appendChild(bande);
      el.rangs.appendChild(rang);
    }
  })();

  // Les quinze parties de la lettre.
  var total = lettre.length;
  var sections = [];
  var points = [];
  lettre.forEach(function (partie, i) {
    var n = i + 1;
    var section = creer('section', 'partie partie--' + (n % 2 ? 'gauche' : 'droite'));
    section.id = 'partie-' + n;
    section.setAttribute('aria-labelledby', 'titre-' + n);

    section.appendChild(creer('div', 'partie__fond', H.romain(n)));

    var carte = creer('article', 'carte');
    var numero = creer('p', 'carte__numero', 'Partie ' + H.romain(n) + ' · ' + H.romain(total));
    var titre = creer('h2', 'carte__titre', partie.titre || '');
    titre.id = 'titre-' + n;
    var orn = creer('div', 'carte__ornement');
    orn.innerHTML = '<span></span><svg viewBox="0 0 24 22" aria-hidden="true"><path d="M12 21C6 16.4 1 12.6 1 7.3 1 3.8 3.7 1 7 1c2.1 0 3.9 1.1 5 2.8C13.1 2.1 14.9 1 17 1c3.3 0 6 2.8 6 6.3 0 5.3-5 9.1-11 13.7z"/></svg><span></span>';
    var texte = creer('p', 'carte__texte');
    H.mots(partie.texte).forEach(function (mot, k) {
      var s = creer('span', 'mot', mot);
      s.style.setProperty('--i', k);
      texte.appendChild(s);
      texte.appendChild(doc.createTextNode(' '));
    });
    carte.appendChild(numero);
    carte.appendChild(titre);
    carte.appendChild(orn);
    carte.appendChild(texte);
    section.appendChild(carte);
    el.parties.appendChild(section);
    sections.push(section);

    var point = creer('button', 'constellation__point');
    point.type = 'button';
    point.setAttribute('aria-label', 'Partie ' + n + ' : ' + (partie.titre || ''));
    point.addEventListener('click', function (ev) {
      ev.stopPropagation();
      section.scrollIntoView({ behavior: reduit ? 'auto' : 'smooth', block: 'center' });
    });
    el.constellation.appendChild(point);
    points.push(point);
  });

  /* ------------------------------------------------------------------ */
  /* Le nom tient sur une ligne                                          */
  /* ------------------------------------------------------------------ */

  function ajusterNom() {
    el.nom.style.fontSize = '';
    var max = Math.min(global.innerWidth * 0.9, 1100);
    var taille = parseFloat(global.getComputedStyle(el.nom).fontSize);
    while (el.nom.scrollWidth > max && taille > 18) {
      taille -= 2;
      el.nom.style.fontSize = taille + 'px';
    }
  }

  /* ------------------------------------------------------------------ */
  /* Le ciel                                                             */
  /* ------------------------------------------------------------------ */

  // Le ciel attend les polices : chaque mot est dessiné une seule fois.
  function lancerCiel() {
    ciel.init({
      fond: $('ciel-fond'), avant: $('ciel-avant'),
      phrases: phrases, nom: nom, reduit: reduit, part: 0.3
    });
  }

  var defilPrevu = false;
  global.addEventListener('scroll', function () {
    if (defilPrevu) return;
    defilPrevu = true;
    global.requestAnimationFrame(function () {
      defilPrevu = false;
      ciel.defilement(global.scrollY);
    });
  }, { passive: true });

  /* ------------------------------------------------------------------ */
  /* Apparitions au défilement                                           */
  /* ------------------------------------------------------------------ */

  var ouvert = false;

  function centre(element) {
    var r = element.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, r: r };
  }

  var vues = new global.IntersectionObserver(function (entrees) {
    entrees.forEach(function (en) {
      if (!en.isIntersecting || !ouvert) return;
      var cible = en.target;
      if (cible.classList.contains('visible')) return;
      cible.classList.add('visible');
      if (cible.classList.contains('partie')) {
        var c = centre(cible.querySelector('.carte'));
        ciel.coeur(c.r.left + 10, c.r.top + 10);
        ciel.coeur(c.r.right - 10, c.r.bottom - 10);
        M.effet('pop');
      } else if (cible.classList.contains('signature-bloc')) {
        setTimeout(function () {
          ciel.pluie(reduit ? 10 : 40);
          M.effet('final');
        }, reduit ? 0 : 2200);
      }
    });
  }, { threshold: 0.3 });

  function observerApparitions() {
    sections.forEach(function (s) { vues.observe(s); });
    doc.querySelectorAll('.apparait').forEach(function (a) { vues.observe(a); });
  }

  // La constellation suit la partie au milieu de l'écran.
  var actuelle = -1;
  var suivi = new global.IntersectionObserver(function (entrees) {
    entrees.forEach(function (en) {
      if (!en.isIntersecting) return;
      var i = sections.indexOf(en.target);
      if (i < 0) return;
      actuelle = i;
      points.forEach(function (p, k) {
        p.classList.toggle('actif', k === i);
        if (k < i) p.classList.add('vu');
        p.setAttribute('aria-current', k === i ? 'step' : 'false');
      });
    });
  }, { rootMargin: '-45% 0px -45% 0px' });
  sections.forEach(function (s) { suivi.observe(s); });

  new global.IntersectionObserver(function (entrees) {
    entrees.forEach(function (en) { el.constellation.classList.toggle('montree', en.isIntersecting); });
  }, { rootMargin: '-30% 0px -30% 0px' }).observe(el.parties);

  // Le final lance des feux d'artifice tout seul tant qu'on le regarde.
  var finalVisible = false, minuterieFinal = 0;
  new global.IntersectionObserver(function (entrees) {
    entrees.forEach(function (en) {
      finalVisible = en.isIntersecting;
      clearInterval(minuterieFinal);
      if (finalVisible && ouvert && !reduit) {
        minuterieFinal = setInterval(function () {
          if (doc.hidden) return;
          // En haut ou en bas de l'écran, jamais sur le titre.
          var haut = Math.random() < 0.6;
          ciel.feu(global.innerWidth * (0.15 + Math.random() * 0.7),
            global.innerHeight * (haut ? 0.1 + Math.random() * 0.12 : 0.8 + Math.random() * 0.08), eclatsFinal);
        }, 2200);
      }
    });
  }, { threshold: 0.35 }).observe(el.finalSection);

  /* ------------------------------------------------------------------ */
  /* Toucher l'écran                                                     */
  /* ------------------------------------------------------------------ */

  doc.addEventListener('click', function (ev) {
    if (!ouvert || ev.target.closest('button, a')) return;
    if (finalVisible) {
      ciel.feu(ev.clientX, ev.clientY, eclatsFinal);
      M.effet('eclat');
    } else {
      ciel.coeur(ev.clientX, ev.clientY);
      M.effet('pop');
    }
  });

  /* ------------------------------------------------------------------ */
  /* L'ouverture                                                         */
  /* ------------------------------------------------------------------ */

  function revelerNom() {
    el.nom.classList.remove('visible');
    doc.body.classList.remove('nom-visible');
    ajusterNom();
    doc.body.classList.add('formation');
    return ciel.formerNom(el.nom).then(function () {
      setTimeout(function () { doc.body.classList.remove('formation'); }, 1800);
      el.nom.classList.add('visible');
      doc.body.classList.add('nom-visible');
      ciel.disperserNom();
      ciel.pluie(reduit ? 8 : 34);
      M.effet('prenom');
    });
  }

  function ouvrir() {
    if (ouvert) return;
    ouvert = true;
    M.demarrer();               // pendant le geste : obligatoire pour le son
    el.porte.classList.add('ouverte');
    el.porte.setAttribute('aria-hidden', 'true');
    doc.body.classList.add('ouvert');
    global.scrollTo(0, 0);
    M.effet('eclat');
    pretP.then(function () {
      ciel.intensite(1);
      observerApparitions();
      setTimeout(function () {
        el.porte.hidden = true;
        revelerNom();
      }, reduit ? 0 : 500);
    });
  }

  el.entrer.addEventListener('click', function (ev) {
    ev.stopPropagation();
    ouvrir();
  });

  el.revivre.addEventListener('click', function (ev) {
    ev.stopPropagation();
    global.scrollTo({ top: 0, behavior: reduit ? 'auto' : 'smooth' });
    setTimeout(revelerNom, reduit ? 0 : 1100);
  });

  /* ------------------------------------------------------------------ */
  /* La musique                                                          */
  /* ------------------------------------------------------------------ */

  M.init(C.musique || {});
  function etatSon() {
    var actif = M.estActif();
    el.son.classList.toggle('coupe', !actif);
    el.son.setAttribute('aria-pressed', actif ? 'true' : 'false');
    el.son.setAttribute('aria-label', actif ? 'Couper la musique' : 'Remettre la musique');
  }
  if (!M.disponible()) el.son.hidden = true;
  el.son.addEventListener('click', function (ev) {
    ev.stopPropagation();
    M.basculer();
    etatSon();
  });
  M.surChangement(etatSon);
  etatSon();
  doc.addEventListener('visibilitychange', function () { if (!doc.hidden) M.reveiller(); });

  /* ------------------------------------------------------------------ */
  /* Polices prêtes : on ajuste le nom                                   */
  /* ------------------------------------------------------------------ */

  var pretP = (doc.fonts && doc.fonts.ready ? doc.fonts.ready : Promise.resolve()).then(function () {
    // Great Vibes n'est chargée qu'une fois utilisée : on la demande avant de dessiner.
    return doc.fonts && doc.fonts.load
      ? Promise.all([doc.fonts.load('40px "Great Vibes"'), doc.fonts.load('italic 500 40px "Cormorant Garamond"')]).catch(function () {})
      : null;
  }).then(function () {
    ajusterNom();
    lancerCiel();
    doc.body.classList.add('pret');
  });
  global.addEventListener('resize', ajusterNom);

  // Accès pour les tests.
  Amour.site = { ouvrir: ouvrir, stats: ciel.stats, actuelle: function () { return actuelle; } };
})(window);
