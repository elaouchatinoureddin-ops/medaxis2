import {test} from 'node:test';import assert from 'node:assert/strict';import {resolve} from 'node:path';import {createApp} from '../server/app.mjs';import {seal} from '../server/security.mjs';import {permissionsFor} from '../server/permissions.mjs';import {readFile} from 'node:fs/promises';
const uid='00000000-0000-4000-8000-000000000001';
test('Contrat des rôles : menus, données et actions autorisés pour chaque compte',async()=>{
 let role='student',aal='aal2',calls=0,policy='v1';const key='11'.repeat(32),c={origin:'http://127.0.0.1',production:false,key,url:'https://provider.example.com',pub:'public',ready:true,enabled:true,privateAccessEmail:'owner@example.com',policy:'v1',cookie:'session',flowCookie:'flow'};
 const token=()=>'verified.'+Buffer.from(JSON.stringify({exp:Math.floor(Date.now()/1000)+3600,aal})).toString('base64url')+'.signed';
 const provider={async user(){return {id:uid,email:'owner@example.com',email_confirmed_at:'2026-01-01'}},async profile(){return {status:'active',policy_version:policy}},async role(){return role},async rest(){calls++;return []},async createManagedAccount(){calls++;return {ok:true}}};
 const app=createApp(c,{publicDir:resolve('public'),provider});await new Promise(r=>app.listen(0,'127.0.0.1',r));c.origin='http://127.0.0.1:'+app.address().port;
 const request=async(path,method='GET',body)=>fetch(c.origin+path,{method,redirect:'manual',headers:{Origin:c.origin,'Content-Type':'application/json','X-MedAxis-User':uid,Cookie:c.cookie+'='+seal({access:token(),refresh:'unused',exp:Date.now()+100000},key)},...(body===undefined?{}:{body:JSON.stringify(body)})});
 const reads=[['/api/admin/accounts',['owner','admin']],['/api/owner/options',['owner']],['/api/owner/invitations',['owner']],['/api/admin/audit',['owner']],['/api/management/summary',['admin']],['/api/management/orders',['admin']],['/api/team/results',['admin','commercial']],['/api/campaigns',['admin','commercial']],['/api/commissions',['admin','commercial']],['/api/commercial/students',['commercial']],['/api/admin/privacy',['admin']]];
 const sections={owner:['accounts','audit'],admin:['overview','accounts','results','campaigns','finance','content','privacy'],commercial:['students','results','campaigns','finance'],student:[]};
 try{
  for(role of ['owner','admin','commercial','student']){
   assert.deepEqual(permissionsFor(role).sections,sections[role]);
   for(const[path,allowed]of reads){const before=calls,r=await request(path);assert.equal(r.status,allowed.includes(role)?200:403,role+' '+path);if(!allowed.includes(role))assert.equal(calls,before,'Aucune lecture au fournisseur si refusé');}
   const me=await (await request('/api/me')).json();assert.deepEqual(me.permissions.sections,sections[role]);
   if(role!=='owner')for(const method of ['POST','PUT','DELETE']){const before=calls;assert.equal((await request('/api/owner/accounts',method,{id:uid})).status,403);assert.equal(calls,before);}
   if(role==='owner')assert.equal((await request('/api/owner/accounts','POST',{email:'new@example.com',first:'Prénom',last:'Nom',phone:'',role:'commercial',status:'active',admin:uid})).status,201);
   if(role==='admin')assert.equal((await request('/api/campaigns','POST',{name:'Campagne autorisée',code:'AUTORISE',commercial_id:uid})).status,201);
   if(role!=='admin')assert.equal((await request('/api/campaigns','POST',{})).status,403);
   if(role!=='student'){policy='pending';assert.equal((await request('/gestion/')).status,200,'La gestion ne dépend pas du consentement élève');assert.equal((await request('/api/terms','POST',{accept:true})).status,403);assert.equal((await request('/api/progress')).status,403);assert.equal((await request('/api/progress','PUT',{})).status,403);}const root=await request('/');assert.equal(root.status,role==='student'?200:303);if(role!=='student')assert.equal(root.headers.get('location'),'/gestion/');
   aal='aal1';assert.equal((await request('/api/owner/accounts','POST',{email:'new@example.com',first:'Prénom',last:'Nom',role:'commercial',status:'active'})).status,403);for(const[path]of reads)assert.equal((await request(path)).status,403,'MFA requis : '+role+' '+path);if(role!=='student')assert.equal((await request('/')).headers.get('location'),'/gestion/');assert.equal((await request('/gestion/')).status,role==='student'?403:200);aal='aal2';policy='v1';
  }
  assert.equal((await request('/api/auth/signup','POST',{email:'outsider@example.com',password:'MotDePasseLong123',accept_terms:true})).status,403,'Les inscriptions publiques restent fermées');
  const html=await readFile('public/gestion/index.html','utf8');for(const roleName of Object.keys(sections)){const declared=[...html.matchAll(/data-section="([^"]+)" data-roles="([^"]+)"/g)].filter(m=>m[2].split(' ').includes(roleName)).map(m=>m[1]).sort();assert.deepEqual(declared,[...sections[roleName]].sort());}
 }finally{await new Promise(r=>app.close(r))}
});
