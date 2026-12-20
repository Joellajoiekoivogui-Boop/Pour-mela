// Tests du contenu (config.js) et des petits outils (js/coeur.js).
// Lancer depuis la racine du dépôt : node --test tests/*.test.js
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

global.window = globalThis;
require('../config.js');
const H = require('../js/coeur.js');
const C = window.DECLARATION;

test('son nom est Foulematou Keita', () => {
  assert.equal(C.nom, 'Foulematou Keita');
});

test('la lettre a quinze parties, chacune avec un titre et un texte', () => {
  assert.equal(C.lettre.length, 15);
  for (const p of C.lettre) {
    assert.ok(p.titre && p.titre.trim(), 'titre manquant');
    assert.ok(H.mots(p.texte).length >= 30, 'texte trop court : ' + p.titre);
  }
});

test('la lettre fait au moins deux fois l’ancienne (308 mots)', () => {
  const total = C.lettre.reduce((n, p) => n + H.mots(p.texte).length, 0);
  assert.ok(total >= 616, 'seulement ' + total + ' mots');
});

test('les phrases flottantes reçoivent son nom', () => {
  assert.equal(H.remplacerNom('Je t’aime {nom}', C.nom), 'Je t’aime Foulematou Keita');
  assert.ok(C.phrasesFlottantes.some((p) => p.includes('{nom}')));
});

test('chiffres romains', () => {
  assert.equal(H.romain(1), 'I');
  assert.equal(H.romain(4), 'IV');
  assert.equal(H.romain(9), 'IX');
  assert.equal(H.romain(14), 'XIV');
  assert.equal(H.romain(15), 'XV');
});

test('la courbe du cœur reste dans le cadre', () => {
  for (let i = 0; i <= 100; i++) {
    const p = H.pointCoeur((i / 100) * Math.PI * 2);
    assert.ok(Math.abs(p.x) <= 1 && Math.abs(p.y) <= 1);
  }
});
