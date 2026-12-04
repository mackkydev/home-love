import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTs } from './load-ts.mjs';
const catalog = loadTs('src/lib/material-icon-catalog.ts',{});
const {parseMaterialIcon,materialIconGlyph,searchMaterialIcons} = loadTs('src/lib/material-icons.ts',{'./material-icon-catalog':catalog});
test('Google names, copied snippets and codepoints resolve to supported icons without rendering HTML',()=>{
  assert.equal(parseMaterialIcon('pets'),'pets');
  assert.equal(parseMaterialIcon('material:pets'),'pets');
  assert.equal(parseMaterialIcon('<span class="material-symbols-outlined"> pets </span>'),'pets');
  assert.equal(parseMaterialIcon('&#xe91d;'),'pets');
  assert.equal(parseMaterialIcon('<script>alert(1)</script>'),undefined);
  assert.equal(parseMaterialIcon('<img src=x onerror=alert(1)>'),undefined);
  assert.equal(parseMaterialIcon('not_an_icon'),undefined);
  assert.equal(materialIconGlyph('material:pets'),'\ue91d');
  assert.equal(materialIconGlyph('material:constructor'),undefined);
});
test('Google catalog searches support everyday Thai words and English names',()=>{
  assert.ok(searchMaterialIcons('สัตว์').includes('pets'));
  assert.ok(searchMaterialIcons('บ้าน').includes('home'));
  assert.ok(searchMaterialIcons('car').includes('directions_car'));
  assert.equal(new Set(searchMaterialIcons('')).size,2195);
});
