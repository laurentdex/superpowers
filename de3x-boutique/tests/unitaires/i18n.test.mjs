import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TEXTES } from '../../site/js/i18n.js';

test('mêmes clés en français et en anglais, aucune valeur vide', () => {
  assert.deepEqual(Object.keys(TEXTES.en).sort(), Object.keys(TEXTES.fr).sort());
  for (const l of ['fr', 'en']) {
    for (const [k, v] of Object.entries(TEXTES[l])) assert.ok(typeof v === 'string' && v.trim(), `${l}.${k}`);
  }
});

test('slogan STREET TALK : jamais traduit, l’ancien LA RUE PARLE a disparu', () => {
  for (const l of ['fr', 'en']) {
    for (const v of Object.values(TEXTES[l])) assert.doesNotMatch(v, /LA RUE PARLE|THE STREET|RUE QUI PARLE/i);
  }
});

test('le texte anglais diffère vraiment du français', () => {
  const pareils = Object.keys(TEXTES.fr).filter(k => TEXTES.fr[k] === TEXTES.en[k] && /[a-z]{4}/i.test(TEXTES.fr[k]));
  assert.ok(pareils.length <= 3, pareils.join());
});
