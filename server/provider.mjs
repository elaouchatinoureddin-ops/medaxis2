import {randomBytes} from 'node:crypto';
export class Provider{
 constructor(config,fetcher=fetch){this.c=config;this.fetch=fetcher}
 async request(path,{method='GET',token,body}={}){const response=await this.fetch(this.c.url+path,{method,headers:{apikey:this.c.pub,...(token?{Authorization:'Bearer '+token}:{}),...(body===undefined?{}:{'Content-Type':'application/json'}),Prefer:'return=representation'},...(body===undefined?{}:{body:JSON.stringify(body)}),signal:AbortSignal.timeout(12000)});let data=null;try{data=await response.json()}catch{}if(!response.ok){if(data?.code==='23505')throw Object.assign(Error('Cette adresse possède déjà un compte.'),{status:409});const conflict=data?.code==='40001'||String(data?.message||'').includes('revision_conflict');const e=Object.assign(Error(conflict?'Modifications simultanées détectées.':'Opération refusée ou momentanément indisponible.'),{status:conflict?409:response.status===401?401:response.status===403?403:response.status===429?429:response.status===400?400:502,code:data?.error_code||data?.code});throw e}return data}
 auth(path,options){return this.request('/auth/v1'+path,options)}
 rest(path,options){return this.request('/rest/v1/'+path,options)}
 async user(token){return this.auth('/user',{token})}
 async profile(user,token){const rows=await this.rest('profiles?select=id,email,display_name,first_name,last_name,phone,status,marketing_consent,policy_version&id=eq.'+user.id,{token});if(!rows?.[0]||rows[0].status!=='active')throw Object.assign(Error('Ce compte est indisponible.'),{status:403});return rows[0]}
 async createManagedAccount(b,token){
  const user=await this.user(token);await this.profile(user,token);
  if(await this.role(user,token)!=='owner')throw Object.assign(Error('Droits propriétaire requis.'),{status:403});
  const invitation=await this.rest('rpc/owner_prepare_account',{method:'POST',token,body:{p_email:b.email,p_first:b.first,p_last:b.last,p_phone:b.phone,p_role:b.role,p_status:b.status,p_admin:b.admin,p_commercial:b.commercial}});
  try{await this.auth('/signup?redirect_to='+encodeURIComponent(this.c.origin+'/auth/confirm'),{method:'POST',body:{email:b.email,password:randomBytes(48).toString('base64url'),data:{display_name:[b.first,b.last].join(' ').trim(),first_name:b.first,last_name:b.last}}});}catch(error){return {ok:true,invitation,confirmation_requested:false,activation:'pending',activation_reason:['email_address_not_authorized','over_email_send_rate_limit','email_address_invalid','unexpected_failure'].includes(error.code)?error.code:'email_delivery_unconfirmed',message:'La préparation du compte et son rôle sont enregistrés, mais l’activation par email n’est pas confirmée. Consultez la liste des comptes et les créations à finaliser avant de réessayer. Aucun accès actif n’est confirmé.'};}
  return {ok:true,confirmation_requested:true,message:'Compte créé avec le rôle choisi. La confirmation par email a été demandée. Le destinataire doit confirmer son adresse puis choisir son mot de passe.'};
 }
 async role(user,token){const rows=await this.rest('account_roles?select=role&user_id=eq.'+user.id,{token});return rows?.[0]?.role||'student'}
}
