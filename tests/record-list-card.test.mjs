import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import ts from 'typescript';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadTs } from './load-ts.mjs';

const nativeRequire = createRequire(import.meta.url);
function component(path, modules) {
  const source = readFileSync(new URL('../' + path, import.meta.url),'utf8');
  const code = ts.transpileModule(source,{ fileName:path, compilerOptions:{ module:ts.ModuleKind.CommonJS, target:ts.ScriptTarget.ES2022, jsx:ts.JsxEmit.ReactJSX } }).outputText;
  const exports = {};
  new Function('require','exports',code)(name => name in modules ? modules[name] : nativeRequire(name),exports);
  return exports.default;
}
const materialIcons = loadTs('src/lib/material-icons.ts',{'./material-icon-catalog':loadTs('src/lib/material-icon-catalog.ts',{})});
const Icon = component('src/app/Icon.tsx',{'@/lib/material-icons':materialIcons});
const Card = component('src/app/RecordListCard.tsx',{'@/lib/card-presentation':loadTs('src/lib/card-presentation.ts',{}),'./Icon':{default:Icon}});
const render = props => renderToStaticMarkup(React.createElement(Card,{ entry:{}, title:'Test medicine',icon:'pill',language:'en',onOpen:()=>{},lines:[{icon:'clock',text:'Morning dose'},{icon:'package',text:'12 pills remaining'},{icon:'calendar',text:'Until Friday'}],...props },React.createElement('button',null,'Buy more')));

test('list cards start collapsed, keep management actions hidden, and expose an accessible toggle', () => {
  const html = render({owner:'Mother'});
  assert.match(html,/record-card-expanded[^>]*hidden=""/);
  assert.match(html,/aria-expanded="false"/);
  assert.match(html,/aria-controls="[^"]+"/);
  assert.match(html,/record-card-owner/);
  assert.match(html,/View details Test medicine/);
  assert.match(html,/Buy more/);
  assert.equal((html.match(/class="record-card-line"/g)??[]).length,2);
});

test('the same card honors a chosen image or icon without rendering both at once', () => {
  const image = render({entry:{photos:['data:image/png;base64,AA','data:image/png;base64,BB'],cardPresentation:{mode:'photo',photoIndex:1}}});
  assert.match(image,/<img src="data:image\/png;base64,BB"/);
  const icon = render({entry:{photo:'data:image/png;base64,AA',cardPresentation:{mode:'icon',icon:'heart'}}});
  assert.doesNotMatch(icon,/<img /);
  assert.match(icon,/record-card-visual/);
});
