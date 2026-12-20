/*
 * Le ciel de mots.
 *
 * Deux toiles (canvas) couvrent l'écran :
 * - en fond : des étoiles et des centaines de mots d'amour qui flottent en
 *   profondeur (les plus proches sont plus grands, plus nets, plus rapides),
 *   qui s'écartent sous le doigt et glissent avec le défilement ;
 * - devant : les éclats (cœurs, mots qui jaillissent) et la poussière
 *   d'étoiles qui forme son nom à l'ouverture.
 *
 * Chaque mot est dessiné une seule fois dans une petite image (sprite), puis
 * recopié : c'est ce qui permet d'en animer autant sur un téléphone. Le
 * nombre de mots s'adapte tout seul à la vitesse de l'appareil.
 */
(function (global) {
  'use strict';

  var Amour = global.Amour = global.Amour || {};
  var doc = global.document;
  var pointCoeur = Amour.coeur.pointCoeur;

  var COULEURS = {
    or: ['#fff6dc', '#f2cf7f', 'rgba(244,205,120,0.9)'],
    rose: ['#ffe6ee', '#f59fba', 'rgba(245,150,180,0.9)'],
    blanc: ['#ffffff', '#ebe4ff', 'rgba(215,200,255,0.85)'],
    lilas: ['#f1e9ff', '#c4adff', 'rgba(190,165,255,0.9)']
  };
  var TEINTES = ['or', 'rose', 'blanc', 'lilas'];
  var TAU = Math.PI * 2;

  var e = {
    fond: null, cf: null, avant: null, ca: null,
    w: 0, h: 0, dpr: 1,
    phrases: [], nom: '', sprites: {}, coeurs: {}, point: null,
    mots: [], cible: 0, max: 300, min: 30, part: 1,
    etoiles: [], eclats: [], poussiere: [], poussiereDefil: 0,
    pointeur: { x: -9999, y: -9999, fin: 0 },
    defil: 0, t: 0, dernier: 0, enMarche: false, reduit: false,
    mesure: { n: 0, debut: 0 }, totalMots: 0
  };

  /* ------------------------------------------------------------------ */
  /* Images prêtes à recopier                                            */
  /* ------------------------------------------------------------------ */

  function spriteTexte(texte, teinte, script) {
    var cle = texte + '|' + teinte;
    if (e.sprites[cle]) return e.sprites[cle];
    var taille = Math.round(34 * Math.min(2, e.dpr));
    var police = script
      ? taille * 1.25 + 'px "Great Vibes", cursive'
      : 'italic 500 ' + taille + 'px "Cormorant Garamond", Georgia, serif';
    var c = doc.createElement('canvas');
    var g = c.getContext('2d');
    g.font = police;
    var marge = Math.ceil(taille * 0.45);
    c.width = Math.ceil(g.measureText(texte).width) + marge * 2;
    c.height = Math.ceil(taille * 1.7) + marge;
    g.font = police;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    var col = COULEURS[teinte];
    var grad = g.createLinearGradient(0, marge, 0, c.height - marge);
    grad.addColorStop(0, col[0]);
    grad.addColorStop(1, col[1]);
    g.fillStyle = grad;
    g.shadowColor = col[2];
    g.shadowBlur = taille * 0.4;
    g.fillText(texte, c.width / 2, c.height / 2);
    g.shadowBlur = 0;
    g.fillText(texte, c.width / 2, c.height / 2);
    var s = { img: c, w: c.width, h: c.height, taille: taille };
    e.sprites[cle] = s;
    return s;
  }

  function spriteCoeur(teinte) {
    if (e.coeurs[teinte]) return e.coeurs[teinte];
    var r = 26, m = 14, c = doc.createElement('canvas');
    c.width = c.height = (r + m) * 2;
    var g = c.getContext('2d');
    var col = COULEURS[teinte];
    g.beginPath();
    for (var i = 0; i <= 60; i++) {
      var p = pointCoeur((i / 60) * TAU);
      var x = c.width / 2 + p.x * r, y = c.height / 2 + p.y * r;
      if (i) g.lineTo(x, y); else g.moveTo(x, y);
    }
    var grad = g.createLinearGradient(0, m, 0, c.height - m);
    grad.addColorStop(0, col[0]);
    grad.addColorStop(1, col[1]);
    g.fillStyle = grad;
    g.shadowColor = col[2];
    g.shadowBlur = 14;
    g.fill();
    e.coeurs[teinte] = { img: c, w: c.width, h: c.height, taille: r * 2 };
    return e.coeurs[teinte];
  }

  function spritePoint() {
    var c = doc.createElement('canvas');
    c.width = c.height = 32;
    var g = c.getContext('2d');
    var grad = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    grad.addColorStop(0, 'rgba(255,250,235,1)');
    grad.addColorStop(0.25, 'rgba(255,225,170,0.9)');
    grad.addColorStop(1, 'rgba(255,180,200,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 32, 32);
    return c;
  }

  /* ------------------------------------------------------------------ */
  /* Taille de l'écran                                                   */
  /* ------------------------------------------------------------------ */

  function redimensionner() {
    e.dpr = Math.min(2, global.devicePixelRatio || 1);
    e.w = global.innerWidth;
    e.h = global.innerHeight;
    [e.fond, e.avant].forEach(function (c) {
      c.width = Math.round(e.w * e.dpr);
      c.height = Math.round(e.h * e.dpr);
      c.style.width = e.w + 'px';
      c.style.height = e.h + 'px';
    });
    e.cf.setTransform(e.dpr, 0, 0, e.dpr, 0, 0);
    e.ca.setTransform(e.dpr, 0, 0, e.dpr, 0, 0);
    e.max = e.reduit ? 45 : Math.round(Math.min(300, Math.max(120, (e.w * e.h) / 1700)));
    if (!e.cible) e.cible = e.reduit ? 35 : Math.round(Math.min(e.max, Math.max(60, (e.w * e.h) / 3400)));
    e.cible = Math.min(e.cible, e.max);
    creerEtoiles();
  }

  function creerEtoiles() {
    var n = Math.round(Math.min(220, (e.w * e.h) / 4500));
    e.etoiles = [];
    for (var i = 0; i < n; i++) {
      e.etoiles.push({
        x: Math.random() * e.w, y: Math.random() * e.h * 1.4,
        r: 0.6 + Math.random() * 1.6, z: 0.05 + Math.random() * 0.25,
        phase: Math.random() * TAU, vitesse: 0.6 + Math.random() * 2
      });
    }
  }

  /* ------------------------------------------------------------------ */
  /* Les mots qui flottent                                               */
  /* ------------------------------------------------------------------ */

  function nouveauMot(partout) {
    var z = Math.pow(Math.random(), 2.2);
    var i = Math.floor(Math.random() * e.phrases.length);
    var p = e.phrases[i];
    var teinte = TEINTES[(i + (Math.random() < 0.5 ? 0 : 1)) % TEINTES.length];
    var s = spriteTexte(p.texte, teinte, p.script);
    var px = 9 + 22 * z;
    e.totalMots++;
    return {
      s: s, z: z, k: px / s.taille,
      x: Math.random() * e.w,
      y: partout ? Math.random() * (e.h + 240) : e.h + 120 + Math.random() * 60,
      vy: -(7 + 30 * z),
      phase: Math.random() * TAU, ampl: 4 + 16 * z,
      alpha: 0.1 + 0.42 * z, vie: 0, sortie: false,
      ox: 0, oy: 0, rot: (Math.random() - 0.5) * 0.16
    };
  }

  function ajusterNombre() {
    var voulu = Math.round(e.cible * e.part);
    var vivants = 0;
    for (var i = 0; i < e.mots.length; i++) if (!e.mots[i].sortie) vivants++;
    var ajout = 0;
    while (vivants < voulu && ajout < 4) {
      inserer(nouveauMot(true));
      vivants++; ajout++;
    }
    for (var j = 0; vivants > voulu && j < e.mots.length; j++) {
      if (!e.mots[j].sortie) { e.mots[j].sortie = true; vivants--; }
    }
  }

  // Les mots restent rangés du plus lointain au plus proche.
  function inserer(m) {
    var i = e.mots.length;
    while (i > 0 && e.mots[i - 1].z > m.z) i--;
    e.mots.splice(i, 0, m);
  }

  function mesurer(maintenant) {
    var me = e.mesure;
    if (!me.debut) { me.debut = maintenant; me.n = 0; return; }
    me.n++;
    var ecoule = maintenant - me.debut;
    if (ecoule < 1500) return;
    var ips = (me.n * 1000) / ecoule;
    if (ips < 46 && e.cible > e.min) e.cible = Math.max(e.min, Math.round(e.cible * 0.82));
    else if (ips > 56 && e.cible < e.max) e.cible = Math.min(e.max, Math.round(e.cible * 1.12) + 4);
    me.debut = maintenant;
    me.n = 0;
  }

  function dessinerFond(dt) {
    var g = e.cf, t = e.t;
    g.clearRect(0, 0, e.w, e.h);

    // Étoiles
    var hEt = e.h * 1.4;
    for (var i = 0; i < e.etoiles.length; i++) {
      var s = e.etoiles[i];
      var y = ((s.y - e.defil * s.z) % hEt + hEt) % hEt;
      if (y > e.h) continue;
      g.globalAlpha = 0.25 + 0.6 * (0.5 + 0.5 * Math.sin(t * s.vitesse + s.phase));
      var d = s.r * 4;
      g.drawImage(e.point, s.x - d / 2, y - d / 2, d, d);
    }

    // Mots
    var px = e.pointeur.x, py = e.pointeur.y;
    var doigt = e.t < e.pointeur.fin;
    var R = Math.min(170, Math.max(110, e.w * 0.3));
    var plage = e.h + 240;
    for (var j = e.mots.length - 1; j >= 0; j--) {
      var m = e.mots[j];
      if (m.sortie) {
        m.vie -= dt * 1.2;
        if (m.vie <= 0) { e.mots.splice(j, 1); continue; }
      } else if (m.vie < 1) {
        m.vie = Math.min(1, m.vie + dt * 0.6);
      }
      m.y += m.vy * dt;
      if (m.y < -2000000) m.y += plage * 1000;
      var bx = m.x + Math.sin(t * 0.5 + m.phase) * m.ampl;
      var by = ((m.y - e.defil * (0.06 + 0.3 * m.z)) % plage + plage) % plage - 120;

      if (doigt) {
        var dx = bx - px, dy = by - py, dist = Math.sqrt(dx * dx + dy * dy) || 1;
        if (dist < R) {
          var pousse = (1 - dist / R) * (40 + 70 * m.z);
          m.ox += ((dx / dist) * pousse - m.ox) * 0.14;
          m.oy += ((dy / dist) * pousse - m.oy) * 0.14;
        } else { m.ox *= 0.93; m.oy *= 0.93; }
      } else { m.ox *= 0.93; m.oy *= 0.93; }
    }
    for (var k = 0; k < e.mots.length; k++) {
      var w = e.mots[k];
      var lx = w.x + Math.sin(t * 0.5 + w.phase) * w.ampl + w.ox;
      var ly = ((w.y - e.defil * (0.06 + 0.3 * w.z)) % plage + plage) % plage - 120 + w.oy;
      var lw = w.s.w * w.k, lh = w.s.h * w.k;
      if (ly < -lh || ly > e.h + lh) continue;
      g.globalAlpha = w.alpha * Math.max(0, w.vie);
      if (w.rot) {
        g.save();
        g.translate(lx, ly);
        g.rotate(w.rot + Math.sin(t * 0.3 + w.phase) * 0.04);
        g.drawImage(w.s.img, -lw / 2, -lh / 2, lw, lh);
        g.restore();
      } else {
        g.drawImage(w.s.img, lx - lw / 2, ly - lh / 2, lw, lh);
      }
    }
    g.globalAlpha = 1;
  }

  /* ------------------------------------------------------------------ */
  /* Les éclats et la poussière d'étoiles                                */
  /* ------------------------------------------------------------------ */

  function ajouterEclat(o) {
    if (e.eclats.length > 900) e.eclats.splice(0, 60);
    e.eclats.push(o);
  }

  function particule(x, y, s, px, angle, vitesse, vie, gravite) {
    return {
      s: s, k: px / s.taille, x: x, y: y,
      vx: Math.cos(angle) * vitesse, vy: Math.sin(angle) * vitesse,
      vie: vie, duree: vie, g: gravite || 0,
      rot: (Math.random() - 0.5) * 0.5, vr: (Math.random() - 0.5) * 1.6
    };
  }

  function teinteAuHasard() { return TEINTES[Math.floor(Math.random() * TEINTES.length)]; }

  // Un petit cœur de noms qui s'ouvre sous le doigt.
  function coeur(x, y) {
    var nb = e.reduit ? 6 : 12;
    var s = spriteTexte(e.nom, 'or', true);
    for (var i = 0; i < nb; i++) {
      var p = pointCoeur((i / nb) * TAU);
      var a = Math.atan2(p.y, p.x), d = Math.sqrt(p.x * p.x + p.y * p.y);
      ajouterEclat(particule(x, y, s, 9 + Math.random() * 3, a, 150 * d + 20, 1.5 + Math.random() * 0.4, 0));
    }
    for (var j = 0; j < (e.reduit ? 4 : 10); j++) {
      ajouterEclat(particule(x, y, spriteCoeur(teinteAuHasard()), 8 + Math.random() * 10,
        Math.random() * TAU, 60 + Math.random() * 140, 1.2 + Math.random() * 0.8, -20));
    }
  }

  // Un feu d'artifice de « je t'aime ».
  function feu(x, y, textes) {
    var nb = e.reduit ? 8 : 18;
    for (var i = 0; i < nb; i++) {
      var t = textes[i % textes.length];
      var s = spriteTexte(t.texte, teinteAuHasard(), t.script);
      var a = (i / nb) * TAU + Math.random() * 0.2;
      ajouterEclat(particule(x, y, s, 11 + Math.random() * 9, a, 120 + Math.random() * 190, 2 + Math.random() * 0.8, 40));
    }
    for (var j = 0; j < (e.reduit ? 6 : 26); j++) {
      ajouterEclat(particule(x, y, spriteCoeur(teinteAuHasard()), 6 + Math.random() * 14,
        Math.random() * TAU, 80 + Math.random() * 260, 1.4 + Math.random() * 1.2, 70));
    }
    var grand = spriteTexte(textes[0].texte, 'or', true);
    var o = particule(x, y, grand, Math.min(40, e.w / 11), -Math.PI / 2, 40, 2.6, 0);
    o.rot = 0; o.vr = 0; o.grandit = true;
    ajouterEclat(o);
  }

  // Une pluie douce de cœurs et de noms depuis le haut de l'écran.
  function pluie(n) {
    for (var i = 0; i < n; i++) {
      var mot = Math.random() < 0.35;
      var s = mot ? spriteTexte(e.nom, teinteAuHasard(), true) : spriteCoeur(teinteAuHasard());
      var o = particule(Math.random() * e.w, -30 - Math.random() * e.h * 0.6, s, mot ? 12 + Math.random() * 6 : 8 + Math.random() * 12,
        Math.PI / 2, 60 + Math.random() * 90, 6 + Math.random() * 2, 0);
      o.vx = (Math.random() - 0.5) * 30;
      ajouterEclat(o);
    }
  }

  function dessinerAvant(dt) {
    var g = e.ca;
    g.clearRect(0, 0, e.w, e.h);

    // Poussière d'étoiles du nom
    if (e.poussiere.length) {
      g.globalCompositeOperation = 'lighter';
      var decal = e.defil - e.poussiereDefil;
      var vivants = 0;
      for (var i = 0; i < e.poussiere.length; i++) {
        var p = e.poussiere[i];
        var x, y, a;
        if (p.mode === 'forme') {
          var u = Math.min(1, Math.max(0, (e.t - p.debut) / p.duree));
          var f = 1 - Math.pow(1 - u, 3);
          x = p.x0 + (p.tx - p.x0) * f + (u >= 1 ? Math.sin(e.t * 3 + p.phase) * 0.6 : Math.sin(u * 7 + p.phase) * (1 - u) * 30);
          y = p.y0 + (p.ty - p.y0) * f - decal;
          a = 0.25 + 0.75 * u;
          p.x = x; p.y = y + decal;
        } else {
          p.vie -= dt;
          if (p.vie <= 0) continue;
          p.vx *= 0.985; p.vy = p.vy * 0.985 - 12 * dt;
          p.x += p.vx * dt; p.y += p.vy * dt;
          x = p.x; y = p.y - decal;
          a = p.vie / p.duree;
        }
        vivants++;
        var d = p.r * 4;
        g.globalAlpha = a * (0.75 + 0.25 * Math.sin(e.t * 5 + p.phase));
        g.drawImage(e.point, x - d / 2, y - d / 2, d, d);
      }
      if (!vivants) e.poussiere = [];
      g.globalCompositeOperation = 'source-over';
    }

    // Éclats
    for (var j = e.eclats.length - 1; j >= 0; j--) {
      var o = e.eclats[j];
      o.vie -= dt;
      if (o.vie <= 0) { e.eclats.splice(j, 1); continue; }
      o.vx *= 0.975; o.vy = o.vy * 0.975 + o.g * dt;
      o.x += o.vx * dt; o.y += o.vy * dt;
      o.rot += o.vr * dt;
      var r = o.vie / o.duree;
      var ech = o.grandit ? 0.6 + (1 - r) * 0.7 : 1;
      var lw = o.s.w * o.k * ech, lh = o.s.h * o.k * ech;
      g.globalAlpha = Math.min(1, r * 2.2) * (o.grandit ? Math.min(1, (1 - r) * 6) : 1);
      g.save();
      g.translate(o.x, o.y);
      g.rotate(o.rot);
      g.drawImage(o.s.img, -lw / 2, -lh / 2, lw, lh);
      g.restore();
    }
    g.globalAlpha = 1;
  }

  // La poussière d'étoiles se rassemble pour écrire le nom à l'endroit
  // exact de l'élément (même police, même taille).
  function formerNom(el) {
    return new Promise(function (fini) {
      var rect = el.getBoundingClientRect();
      var style = global.getComputedStyle(el);
      var w = Math.ceil(rect.width), h = Math.ceil(rect.height);
      if (!w || !h) { fini(); return; }
      var c = doc.createElement('canvas');
      c.width = w; c.height = h;
      var g = c.getContext('2d');
      g.font = style.fontStyle + ' ' + style.fontWeight + ' ' + style.fontSize + ' ' + style.fontFamily;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillStyle = '#fff';
      g.fillText(el.textContent, w / 2, h / 2 + parseFloat(style.fontSize) * 0.06);
      var data = g.getImageData(0, 0, w, h).data;
      var limite = e.reduit ? 500 : (e.w < 600 ? 1500 : 2400);
      var pas = 2, pts;
      do {
        pts = [];
        for (var y = 0; y < h; y += pas) {
          for (var x = 0; x < w; x += pas) {
            if (data[(y * w + x) * 4 + 3] > 140) pts.push([x, y]);
          }
        }
        pas++;
      } while (pts.length > limite && pas < 12);

      e.poussiere = [];
      e.poussiereDefil = e.defil;
      for (var i = 0; i < pts.length; i++) {
        var ang = Math.random() * TAU, ray = Math.max(e.w, e.h) * (0.4 + Math.random() * 0.6);
        e.poussiere.push({
          mode: 'forme',
          x0: e.w / 2 + Math.cos(ang) * ray, y0: e.h / 2 + Math.sin(ang) * ray,
          tx: rect.left + pts[i][0], ty: rect.top + pts[i][1],
          debut: e.t + Math.random() * 0.5 + (pts[i][0] / w) * 0.6,
          duree: e.reduit ? 0.6 : 1.6 + Math.random() * 0.4,
          r: 0.9 + Math.random() * 1.3, phase: Math.random() * TAU,
          x: 0, y: 0, vx: 0, vy: 0, vie: 0, duree2: 0
        });
      }
      setTimeout(fini, e.reduit ? 1200 : 2900);
    });
  }

  function disperserNom() {
    var cx = e.w / 2;
    for (var i = 0; i < e.poussiere.length; i++) {
      var p = e.poussiere[i];
      var a = Math.atan2(p.y - e.h * 0.45, p.x - cx) + (Math.random() - 0.5) * 1.2;
      var v = 40 + Math.random() * 200;
      p.mode = 'vole';
      p.vx = Math.cos(a) * v; p.vy = Math.sin(a) * v - 30;
      p.vie = p.duree = 0.8 + Math.random() * 1.4;
    }
  }

  /* ------------------------------------------------------------------ */
  /* Boucle                                                              */
  /* ------------------------------------------------------------------ */

  function boucle(maintenant) {
    if (!e.enMarche) return;
    global.requestAnimationFrame(boucle);
    var dt = e.dernier ? Math.min(0.05, (maintenant - e.dernier) / 1000) : 0.016;
    e.dernier = maintenant;
    e.t += dt;
    mesurer(maintenant);
    ajusterNombre();
    dessinerFond(dt);
    dessinerAvant(dt);
  }

  function lancer() {
    if (e.enMarche) return;
    e.enMarche = true;
    e.dernier = 0;
    e.mesure.debut = 0;
    global.requestAnimationFrame(boucle);
  }

  function arreter() { e.enMarche = false; }

  function init(o) {
    e.fond = o.fond; e.avant = o.avant;
    e.cf = e.fond.getContext('2d');
    e.ca = e.avant.getContext('2d');
    e.phrases = o.phrases;
    e.nom = o.nom;
    e.reduit = !!o.reduit;
    e.part = o.part == null ? 1 : o.part;
    e.point = spritePoint();
    redimensionner();
    for (var i = 0; i < Math.round(e.cible * e.part); i++) inserer(nouveauMot(true));
    global.addEventListener('resize', redimensionner);
    global.addEventListener('pointermove', function (ev) {
      e.pointeur.x = ev.clientX; e.pointeur.y = ev.clientY; e.pointeur.fin = e.t + (ev.pointerType === 'mouse' ? 0.5 : 0.8);
    }, { passive: true });
    global.addEventListener('pointerdown', function (ev) {
      e.pointeur.x = ev.clientX; e.pointeur.y = ev.clientY; e.pointeur.fin = e.t + 0.9;
    }, { passive: true });
    doc.addEventListener('visibilitychange', function () {
      if (doc.hidden) arreter(); else lancer();
    });
    lancer();
  }

  Amour.ciel = {
    init: init,
    coeur: coeur,
    feu: feu,
    pluie: pluie,
    formerNom: formerNom,
    disperserNom: disperserNom,
    defilement: function (y) { e.defil = y; },
    intensite: function (part) { e.part = part; },
    // Pour les tests et la curiosité : mots à l'écran, et mots créés depuis l'ouverture.
    stats: function () { return { aLEcran: e.mots.length, cible: e.cible, crees: e.totalMots, eclats: e.eclats.length }; }
  };
})(window);
