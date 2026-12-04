import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadTs } from './load-ts.mjs';

const { cardPhotos, cardVisual, iconChoices } = loadTs('src/lib/card-presentation.ts', {});

test('list photos include every uploaded photo and image attachment without duplicate cover photos', () => {
  const entry = { photo: 'data:first', photos: ['data:first', 'data:second'], attachments: [{ type: 'image/jpeg', data: 'data:third' }, { type: 'application/pdf', data: 'data:pdf' }] };
  assert.deepEqual(cardPhotos(entry), ['data:first', 'data:second', 'data:third']);
  assert.deepEqual(cardVisual({ ...entry, cardPresentation: { mode: 'photo', photoIndex: 2 } }, 'pill'), { icon: 'pill', photo: 'data:third' });
});

test('icon mode hides a photo and remembers the chosen icon', () => {
  assert.deepEqual(cardVisual({ photo: 'data:photo', cardPresentation: { mode: 'icon', icon: 'heart' } }, 'pill'), { icon: 'heart', photo: undefined });
});

test('missing or deleted selected photos fall back safely, including unresolved private storage references', () => {
  assert.deepEqual(cardVisual({ photo: 'data:remaining', cardPresentation: { mode: 'photo', photoIndex: 8 } }, 'home'), { icon: 'home', photo: 'data:remaining' });
  assert.deepEqual(cardVisual({ photo: 'storage:private/cover', cardPresentation: { mode: 'photo', icon: 'car' } }, 'home'), { icon: 'car', photo: undefined });
  assert.deepEqual(cardVisual({ cardPresentation: { mode: 'photo' } }, 'file'), { icon: 'file', photo: undefined });
  assert.equal(new Set(iconChoices.map(([name]) => name)).size, iconChoices.length);
});
