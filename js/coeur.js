/*
 * Petits outils sans affichage, partagés par le site et les tests :
 * le nom dans les phrases, les chiffres romains, la courbe du cœur.
 */
(function (global) {
  'use strict';

  function remplacerNom(phrase, nom) {
    return String(phrase == null ? '' : phrase).split('{nom}').join(nom);
  }

  var ROMAINS = [
    [1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'],
    [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']
  ];

  function romain(n) {
    n = Math.floor(n);
    if (!(n > 0 && n < 4000)) return String(n);
    var s = '';
    for (var i = 0; i < ROMAINS.length; i++) {
      while (n >= ROMAINS[i][0]) { s += ROMAINS[i][1]; n -= ROMAINS[i][0]; }
    }
    return s;
  }

  // Courbe du cœur, ramenée à peu près dans [-1, 1] (y vers le bas, pointe en bas).
  function pointCoeur(t) {
    var s = Math.sin(t);
    return {
      x: (16 * s * s * s) / 17,
      y: -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 17
    };
  }

  function mots(texte) {
    return String(texte || '').trim().split(/\s+/).filter(Boolean);
  }

  var Coeur = { remplacerNom: remplacerNom, romain: romain, pointCoeur: pointCoeur, mots: mots };

  if (typeof module !== 'undefined' && module.exports) module.exports = Coeur;
  if (global) {
    global.Amour = global.Amour || {};
    global.Amour.coeur = Coeur;
  }
})(typeof window !== 'undefined' ? window : null);
