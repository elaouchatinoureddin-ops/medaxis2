import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import {permissionsFor} from '../server/permissions.mjs';
import {Provider} from '../server/provider.mjs';

const source=await readFile(new URL('../public/gestion/management.js',import.meta.url),'utf8');
const html=await readFile(new URL('../public/gestion/index.html',import.meta.url),'utf8');
const uid='10000000-0000-4000-8000-000000000001';
async function fixture({aal='aal1',refuseCode=false,refuseSave=false,pending=false}={}){
 const nodes=new Map(),calls=[];
 function node(selector){
  if(!nodes.has(selector))nodes.set(selector,{id:selector.slice(1),value:'',hidden:false,disabled:false,textContent:'',innerHTML:'',dataset:{},isConnected:true,
   classList:{toggle(){},add(){},remove(){},contains(){return false}},setAttribute(){},hasAttribute(name){return name==='data-section'&&!!this.dataset.section},removeAttribute(){},focus(){},scrollIntoView(){},closest(){return node('#label')},
   querySelectorAll(){return this.id==='accountFilters'?['#accountSearch','#accountRole','#accountStatus'].map(node):[]}});
  return nodes.get(selector);
 }
 for(const m of html.matchAll(/<[^>]*\bid="([^"]+)"[^>]*>/g))node('#'+m[1]).hidden=/\shidden(?:\s|>)/.test(m[0]);
 const tabs=[...html.matchAll(/data-section="([^"]+)" data-roles="([^"]+)"/g)].map(m=>{const el=node('#tab-'+m[1]);el.dataset={section:m[1],roles:m[2]};return el});
 const panels=['accounts','overview','students','results','campaigns','finance','content','privacy','audit'].map(x=>node('#'+x));
 const document={body:{classList:{add(){},remove(){}}},querySelector(selector){if(selector.startsWith('[data-section')){const name=/data-section=["']?([^\]"']+)/.exec(selector)?.[1];return tabs.find(t=>t.dataset.section===name)||null}return node(selector)},
  querySelectorAll(selector){return selector==='[data-section]'?tabs:selector==='[data-roles]'?tabs:selector==='.panel'?panels:[]}};
 const me=()=>({id:uid,email:'owner@example.invalid',role:'owner',aal,permissions:permissionsFor('owner')});
 async function fetch(path,options={}){
  calls.push({path,method:options.method,body:options.body?JSON.parse(options.body):null});let status=200,data={};
  if(path==='/health')data={accounts_enabled:true};
  else if(path==='/api/me')data=me();
  else if(path==='/api/mfa')data={totp:[{id:uid,status:'verified'}]};
  else if(path==='/api/mfa/verify'){if(refuseCode){status=400;data={error:'Code incorrect.'}}else aal='aal2'}
  else if(path==='/api/owner/options')data=[];else if(path==='/api/owner/invitations')data=pending?[{id:uid,email:'prepared@example.invalid',first_name:'Prénom',last_name:'Nom',role:'admin',account_status:'active',expires_at:'2099-01-01'}]:[];
  else if(path.startsWith('/api/admin/accounts'))data={items:[],total:0};
  else if(path==='/api/owner/accounts'){if(aal!=='aal2'||refuseSave){status=400;data={error:'Enregistrement refusé.'}}else data={confirmation_requested:false,message:'Activation en attente, préparation enregistrée.'}}
  return {ok:status===200,json:async()=>data};
 }
 await vm.runInNewContext(source,{document,fetch,URLSearchParams,CSS:{escape:x=>x},location:{hash:''},history:{replaceState(){}},sessionStorage:{removeItem(){}},BroadcastChannel:class{postMessage(){}},confirm:()=>false});
 assert.doesNotMatch(node('#managementNotice').textContent,/not a function|undefined/);return {node,calls};
}
const submit=id=>({type:'submit',target:{id},preventDefault(){}});
async function draft(f){await f.node('#newAccount').onclick();for(const [id,value]of Object.entries({editFirst:'Prénom',editLast:'Nom',editEmail:'recipient@example.invalid',editRole:'admin',editStatus:'active'}))f.node('#'+id).value=value;}

test('Propriétaire : Ajouter ouvre le formulaire avant MFA, sans lire les données protégées',async()=>{
 const f=await fixture();assert.equal(f.node('#newAccount').disabled,false);await draft(f);assert.equal(f.node('#editAccount').hidden,false);
 assert.equal(f.calls.some(c=>c.path==='/api/owner/options'),false);
 await f.node('#editAccount').onsubmit(submit('editAccount'));assert.equal(f.calls.some(c=>c.path==='/api/owner/accounts'),false);assert.equal(f.node('#securityGate').hidden,false);assert.equal(f.node('#editEmail').value,'recipient@example.invalid');
 f.node('#staffMfaCode').value='123456';await f.node('#staffMfaForm').onsubmit(submit('staffMfaForm'));
 const writes=f.calls.filter(c=>c.path==='/api/owner/accounts');assert.equal(writes.length,1);assert.equal(writes[0].body.email,'recipient@example.invalid');assert.equal(writes[0].body.role,'admin');assert.match(f.node('#managementNotice').textContent,/Activation en attente/);
});
test('Code refusé ou formulaire annulé : aucun compte enregistré, saisies conservées',async()=>{
 const f=await fixture({refuseCode:true});await draft(f);await f.node('#editAccount').onsubmit(submit('editAccount'));await f.node('#staffMfaForm').onsubmit(submit('staffMfaForm'));assert.equal(f.calls.some(c=>c.path==='/api/owner/accounts'),false);assert.equal(f.node('#editEmail').value,'recipient@example.invalid');assert.equal(f.node('#editAccount').hidden,false);
 const cancelled=await fixture();await draft(cancelled);await cancelled.node('#editAccount').onsubmit(submit('editAccount'));cancelled.node('#cancelEdit').onclick();await cancelled.node('#staffMfaForm').onsubmit(submit('staffMfaForm'));assert.equal(cancelled.calls.some(c=>c.path==='/api/owner/accounts'),false);
});
test('Session propriétaire sécurisée : ajout direct ; échec expliqué dans le formulaire sans effacer les saisies',async()=>{
 const f=await fixture({aal:'aal2',refuseSave:true});await draft(f);await f.node('#editAccount').onsubmit(submit('editAccount'));assert.equal(f.node('#editNotice').hidden,false);assert.match(f.node('#editNotice').textContent,/refusé/);assert.equal(f.node('#editEmail').value,'recipient@example.invalid');assert.equal(f.node('#saveAccount').disabled,false);
});
test('Email indisponible : préparation persistée et état en attente explicite, aucun secret exposé',async()=>{
 const p=new Provider({origin:'http://127.0.0.1'});p.user=async()=>({id:uid});p.profile=async()=>({});p.role=async()=>'owner';let saved=false;p.rest=async()=>{saved=true;return uid};p.auth=async()=>{throw Error('SMTP indisponible')};
 const result=await p.createManagedAccount({email:'recipient@example.invalid',first:'Prénom',last:'Nom',role:'admin',status:'active'},'session');assert.equal(saved,true);assert.equal(result.activation,'pending');assert.equal(result.confirmation_requested,false);assert.equal(result.invitation,uid);assert.equal(result.password,undefined);assert.equal(result.access_token,undefined);
});

test('Invitation non activée : visible dans la liste principale avec son rôle et son état réel',async()=>{const f=await fixture({aal:'aal2',pending:true});assert.match(f.node('#accountRows').innerHTML,/prepared@example.invalid/,JSON.stringify({notice:f.node('#managementNotice').textContent,calls:f.calls}));assert.match(f.node('#accountRows').innerHTML,/Administrateur/);assert.match(f.node('#accountRows').innerHTML,/Activation en attente/);assert.equal(f.node('#pendingAccounts').hidden,false)});
