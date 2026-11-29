import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import ts from 'typescript';
import { loadTs } from './load-ts.mjs';

const errors = loadTs('src/lib/app-errors.ts', {});
const { clipboardFeedback } = loadTs('src/lib/clipboard-feedback.ts', {});
const read = path => readFileSync(new URL('../'+path, import.meta.url), 'utf8');

function handler(path, name, bindings) {
  const text=read(path), source=ts.createSourceFile(path,text,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
  let initializer;
  function visit(node) {
    if (ts.isVariableDeclaration(node) && node.name.getText(source) === name) initializer=node.initializer?.getText(source);
    ts.forEachChild(node,visit);
  }
  visit(source); assert.ok(initializer, 'Missing action handler: '+name);
  const code=ts.transpileModule('const '+name+' = '+initializer+';', { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  return new Function(...Object.keys(bindings), code+';return '+name+';')(...Object.values(bindings));
}

function auth(mode, { recovery=false, failure=null, session=null }={}) {
  const calls=[], toasts=[];
  const api = method => async args => { calls.push([method,args]); return { error:failure, data:{session} }; };
  const bindings={
    cloud:{ auth:{ signInWithPassword:api('login'),signInWithOtp:api('magic'),resetPasswordForEmail:api('reset'),signUp:api('signup'),updateUser:api('password') } },
    busy:false,mode,recoveryMode:recovery,email:' person@example.test ',password:'example-password',confirmPassword:'example-password',en:false,language:'th',signupOpen:true,signupMethods:'both',
    ...errors,window:{location:{origin:'https://example.test'}},
    notify:(...args)=>toasts.push(args),setBusy:()=>{},setPassword:()=>{},setConfirmPassword:()=>{},onRecoveryComplete:()=>calls.push(['recovery-complete']),
  };
  return { calls,toasts,run:()=>handler('src/app/CloudAuth.tsx','submit',bindings)({preventDefault(){}}) };
}

test('email link and password-reset success use a success toast without an inline-message setter', async () => {
  for (const [mode,method] of [['magic','magic'],['forgot','reset']]) {
    const action=auth(mode); await action.run();
    assert.equal(action.calls[0][0],method);
    assert.equal(typeof action.calls[0][1]==='string'?action.calls[0][1]:action.calls[0][1].email,'person@example.test');
    assert.equal(action.toasts.length,1); assert.equal(action.toasts[0][1],'success');
    assert.match(action.toasts[0][0],/อีเมล/);
  }
});

test('changing a recovered account password reports success before leaving the form', async () => {
  const action=auth('login',{recovery:true}); await action.run();
  assert.equal(action.calls[0][0],'password');
  assert.equal(action.calls[1][0],'recovery-complete');
  assert.equal(action.toasts.length,1);
  assert.deepEqual(action.toasts[0],['เปลี่ยนรหัสผ่านสำเร็จ','success']);
});

test('registration with confirmation or an immediate session has one success toast', async () => {
  for (const session of [null,{user:{id:'test-user'}}]) {
    const action=auth('signup',{session}); await action.run();
    assert.equal(action.calls[0][0],'signup'); assert.equal(action.toasts.length,1);
    assert.equal(action.toasts[0][1],'success');
    assert.match(action.toasts[0][0],session?/สร้างบัญชี/:/ยืนยันบัญชี/);
  }
});

test('failed email/password actions never report success', async () => {
  const failure={code:'over_email_send_rate_limit',message:'Rate limited'};
  for (const mode of ['forgot','magic','signup']) {
    const action=auth(mode,{failure}); await action.run();
    assert.deepEqual(action.toasts,[[failure,'error']]);
  }
});

test('settings password saves report only a toast, reset inputs after success, and release busy state on failure', async () => {
  for (const failure of [null,{code:'same_password',message:'same password'}]) {
    const notices=[], fields=[],busy=[];
    const save=handler('src/app/SettingsPage.tsx','changePassword',{
      passwordBusy:false,newPassword:'example-password',confirmPassword:'example-password',en:false,
      cloud:{auth:{updateUser:async()=>({error:failure})}},
      notify:(...args)=>notices.push(args),setNewPassword:value=>fields.push(value),setConfirmPassword:value=>fields.push(value),setPasswordBusy:value=>busy.push(value),
    });
    await save({preventDefault(){}});
    assert.equal(notices.length,1); assert.equal(notices[0][1],failure?'error':'success');
    assert.deepEqual(fields,failure?[]:['','']); assert.deepEqual(busy,[true,false]);
  }
});

test('clipboard copy, clearing and failures all produce localized toast feedback with the correct action', () => {
  assert.equal(clipboardFeedback({status:'idle',expiresAt:0},'th'),null);
  for (const language of ['th','en']) for(const status of ['copied','cleared','changed','error','blocked']) {
    const feedback=clipboardFeedback({status,expiresAt:0},language);
    assert.ok(feedback.message);
    assert.equal(feedback.canClear,['copied','blocked'].includes(status));
    assert.equal(feedback.kind,['error','blocked'].includes(status)?'error':status==='changed'?'info':'success');
    assert.equal(/[\u0e00-\u0e7f]/.test(feedback.message),language==='th');
  }
});

function appFiles(directory='src/app') {
  return readdirSync(new URL('../'+directory,import.meta.url),{withFileTypes:true}).flatMap(item=>item.isDirectory()?appFiles(directory+'/'+item.name):item.name.endsWith('.tsx')?[directory+'/'+item.name]:[]);
}

test('every app screen is audited: result messages and alerts cannot remain embedded below forms', () => {
  const violations=[];
  const persistentStatusFiles=new Set(['src/app/AccountAccessGate.tsx','src/app/AdminPanel.tsx','src/app/CloudAuth.tsx','src/app/layout.tsx','src/app/page.tsx','src/app/PasswordVault.tsx','src/app/PinPad.tsx','src/app/PinSettings.tsx','src/app/StartupSplash.tsx','src/app/PushPermissionBanner.tsx','src/app/MemberNoticeBanner.tsx']);
  for(const path of appFiles()) {
    const text=read(path), source=ts.createSourceFile(path,text,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
    if(/cloud-auth-success|admin-success|vault-clipboard-status|app-update-tab|setPhotoMessage|setPasswordMessage|setProfileNameMessage|setCopied/.test(text)) violations.push(path+': legacy inline feedback');
    function visit(node) {
      if(ts.isJsxExpression(node)&&node.expression&&ts.isJsxElement(node.parent)&&path!=='src/app/ToastProvider.tsx') {
        const expression=node.expression;
        const scalar=ts.isIdentifier(expression)?expression:ts.isBinaryExpression(expression)&&ts.isIdentifier(expression.left)&&!ts.isJsxElement(expression.right)&&!ts.isJsxSelfClosingElement(expression.right)?expression.left:null;
        if(scalar&&/^(error|formError|peopleError|memberError|notice|profileNameMessage|passwordMessage|photoMessage)$/.test(scalar.text))violations.push(path+': visible action result');
      }
      if(ts.isCallExpression(node)) {
        const name=node.expression.getText(source);
        if(name==='alert'||name==='window.alert') violations.push(path+': browser alert');
        if((name==='notify'||name==='setNotice')&&node.arguments.length<2)violations.push(path+': toast missing an explicit kind');
        if((name==='notify'||name==='setNotice')&&ts.isStringLiteral(node.arguments[0])&&/[\u0e00-\u0e7f]/.test(node.arguments[0].text))violations.push(path+': untranslated toast literal');
      }
      if((ts.isJsxElement(node)||ts.isJsxSelfClosingElement(node))&&path!=='src/app/ToastProvider.tsx') {
        const opening=ts.isJsxElement(node)?node.openingElement:node;
        const role=opening.attributes.properties.find(a=>ts.isJsxAttribute(a)&&a.name.getText(source)==='role');
        const value=role?.initializer&&ts.isStringLiteral(role.initializer)?role.initializer.text:'';
        if(value==='alert')violations.push(path+': inline alert');
        if(value==='status') {
          const markup=node.getText(source);
          const scalarMessage=ts.isJsxElement(node)&&node.children.some(child=>ts.isJsxExpression(child)&&child.expression&&ts.isIdentifier(child.expression)&&/^(message|notice|profileNameMessage|passwordMessage|photoMessage)$/.test(child.expression.text));
          if(!persistentStatusFiles.has(path)||scalarMessage)violations.push(path+': inline action status');
        }
      }
      ts.forEachChild(node,visit);
    }
    visit(source);
  }
  assert.deepEqual(violations,[]);
});

