import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import * as jsx from 'react/jsx-runtime';
function component(name) {
 const source=readFileSync(new URL('../src/app/'+name+'.tsx',import.meta.url),'utf8');
 const compiled=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText;
 const exports={}; const modules={'react/jsx-runtime':jsx,'./Icon':{default:()=>null}};
 new Function('require','exports',compiled)(name=>modules[name],exports);
 return exports.default;
}
const Permission=component('PushPermissionBanner'), Notice=component('MemberNoticeBanner');
const render=(Component,props)=>renderToStaticMarkup(React.createElement(Component,props));
test('permission prompt is hidden once OS consent is granted, even during registration',()=>{
 const props={language:'en',enabled:false,permission:'granted',hint:'',busy:false,onEnable:()=>{}};
 assert.equal(render(Permission,props),'');
 assert.match(render(Permission,{...props,permission:'default'}),/Allow notifications/);
 assert.equal(render(Permission,{...props,enabled:true}),'');
 const denied=render(Permission,{...props,permission:'denied'});
 assert.match(denied,/site settings/); assert.match(denied,/Check permission/); assert.doesNotMatch(denied,/Dismiss|Close/);
 const ios=render(Permission,{...props,permission:'unsupported',hint:'ios-install'}); assert.match(ios,/Add to Home Screen/);
});
test('unread announcements stay present without dismiss control and update acceptance has an explicit action',()=>{
 const items=[{id:'notice',title:'New version',body:'Please update',kind:'update',read_at:null}];
 const markup=render(Notice,{language:'en',items,onRead:()=>{}});
 assert.match(markup,/Accept update/); assert.doesNotMatch(markup,/Dismiss|Close/);
 assert.equal(render(Notice,{language:'en',items:[{...items[0],read_at:'now'}],onRead:()=>{}}),'');
});
