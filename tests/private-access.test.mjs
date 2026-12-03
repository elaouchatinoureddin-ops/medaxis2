import {test} from 'node:test';import assert from 'node:assert/strict';import {resolve} from 'node:path';import {config,seal} from '../server/security.mjs';import {createApp} from '../server/app.mjs';
const email='owner@example.com',uid='00000000-0000-4000-8000-000000000001';
const base={NODE_ENV:'development',APP_ORIGIN:'http://127.0.0.1:8791',BIND_HOST:'127.0.0.1',SESSION_KEY:'11'.repeat(32),SUPABASE_URL:'https://database.example',SUPABASE_PUBLISHABLE_KEY:'public-key',PRIVATE_ACCESS_EMAIL:email};
test('Accès privé : réservé à la boucle locale et incapable d’ouvrir la production',()=>{
 const c=config(base);assert.equal(c.enabled,true);assert.equal(c.policy,'acces-prive-v1');assert.equal(c.privateAccessEmail,email);
 for(const changes of [{NODE_ENV:'production',APP_ORIGIN:'https://medaxis.example'},{APP_ORIGIN:'http://192.168.1.5:8791'},{BIND_HOST:'0.0.0.0'},{SUPABASE_PUBLISHABLE_KEY:''}])assert.equal(config({...base,...changes}).enabled,false);
 assert.throws(()=>config({...base,LIVE_DATA_APPROVED:'true'}),/Activation refusée/);
});
test('Accès privé : autres adresses refusées avant envoi email, mot de passe réel et MFA toujours requis',async()=>{
 const c=config(base);let userEmail=email,called=0;const access='verified.'+Buffer.from(JSON.stringify({exp:Math.floor(Date.now()/1000)+3600,aal:'aal1'})).toString('base64url')+'.signed';
 const provider={async auth(){called++;return {access_token:access,refresh_token:'refresh'}},async user(){return {id:uid,email:userEmail,email_confirmed_at:'2026-01-01'}},async profile(){return {status:'active',policy_version:c.policy}},async role(){return 'owner'}};
 const app=createApp(c,{publicDir:resolve('public'),provider});await new Promise(r=>app.listen(0,'127.0.0.1',r));c.origin='http://127.0.0.1:'+app.address().port;
 const write=(path,data)=>fetch(c.origin+path,{method:'POST',headers:{Origin:c.origin,'Content-Type':'application/json'},body:JSON.stringify(data)});
 const cookie=()=>c.cookie+'='+seal({access,refresh:'refresh',exp:Date.now()+100000},c.key);
 try{
  for(const path of ['/api/auth/signup','/api/auth/login','/api/auth/recover'])assert.equal((await write(path,{email:'other@example.com',password:'An-Actual-Password-31!',accept_terms:true})).status,403);
  assert.equal(called,0);
  assert.equal((await write('/api/auth/signup',{email,password:'short',accept_terms:true})).status,400);
  assert.equal((await write('/api/auth/signup',{email,password:'An-Actual-Password-31!',accept_terms:false})).status,400);
  assert.equal((await write('/api/auth/login',{email,password:'An-Actual-Password-31!'})).status,200);
  assert.equal((await fetch(c.origin+'/api/admin/accounts',{headers:{Cookie:cookie()}})).status,403);
  userEmail='other@example.com';assert.equal((await fetch(c.origin+'/api/me',{headers:{Cookie:cookie()}})).status,403);
 }finally{await new Promise(r=>app.close(r))}
});

test('Accès privé : administrateur désigné autorisé à se connecter, sans inscription publique ni attribution automatique',async()=>{
 const managed='admin@example.com',c=config({...base,PRIVATE_MANAGED_EMAILS:managed});assert.deepEqual(c.privateManagedEmails,[managed]);assert.deepEqual(config({...base,NODE_ENV:'production',APP_ORIGIN:'https://medaxis.example',PRIVATE_MANAGED_EMAILS:managed}).privateManagedEmails,[]);
 const token='verified.'+Buffer.from(JSON.stringify({exp:Math.floor(Date.now()/1000)+3600,aal:'aal1'})).toString('base64url')+'.signed';let calls=0;
 const provider={async auth(){calls++;return {access_token:token,refresh_token:'refresh'}},async user(){return {id:uid,email:managed,email_confirmed_at:'2026-01-01'}},async profile(){return {status:'active',policy_version:c.policy}},async role(){return 'admin'}};
 const app=createApp(c,{publicDir:resolve('public'),provider});await new Promise(r=>app.listen(0,'127.0.0.1',r));c.origin='http://127.0.0.1:'+app.address().port;
 const write=(path,email)=>fetch(c.origin+path,{method:'POST',headers:{Origin:c.origin,'Content-Type':'application/json'},body:JSON.stringify({email,password:'An-Actual-Password-31!',accept_terms:true})});
 try{assert.equal((await write('/api/auth/signup',managed)).status,403);assert.equal(calls,0);const login=await write('/api/auth/login',managed);assert.equal(login.status,200);assert.equal((await login.json()).redirect,'/gestion/');assert.equal((await write('/api/auth/login','outsider@example.com')).status,403);const cookie=c.cookie+'='+seal({access:token,refresh:'refresh',exp:Date.now()+100000},c.key);const me=await (await fetch(c.origin+'/api/me',{headers:{Cookie:cookie}})).json();assert.equal(me.role,'admin');assert.equal((await fetch(c.origin+'/api/owner/options',{headers:{Cookie:cookie}})).status,403)}finally{await new Promise(r=>app.close(r))}
});
