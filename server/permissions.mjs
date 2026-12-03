const policies={
 owner:{label:'Propriétaire',summary:'Créer, modifier, suspendre, supprimer et restaurer les comptes ; définir leurs types et leurs affectations. Le journal est limité aux opérations sur les comptes.',sections:['accounts','audit'],capabilities:['management.open','accounts.read','accounts.write','accounts.audit']},
 admin:{label:'Administrateur',summary:'Consulter les commerciaux affectés, leurs résultats, leurs campagnes et leur finance. Les autres équipes restent hors de votre périmètre.',sections:['overview','accounts','results','campaigns','finance','content','privacy'],capabilities:['management.open','accounts.read','team.results','campaigns.read','campaigns.write','finance.orders','finance.commissions','courses.publish','privacy.review','access.manage']},
 commercial:{label:'Commercial',summary:'Consulter les noms, prénoms, emails et téléphones de vos élèves affectés, ainsi que vos propres campagnes, résultats et commissions.',sections:['students','results','campaigns','finance'],capabilities:['management.open','students.contacts','team.results','campaigns.read','finance.commissions']},
 student:{label:'Élève',summary:'Accéder à votre préparation, vos cours, QCM, concours, laboratoires, planning et progression personnelle.',sections:[],capabilities:[]}
};
const policy=role=>Object.hasOwn(policies,role)?policies[role]:null;
export const hasCapability=(role,capability)=>policy(role)?.capabilities.includes(capability)===true;
export function permissionsFor(role){const p=policy(role);return {label:p?.label||'Compte',summary:p?.summary||'',home:role==='student'?'/':'/gestion/',sections:[...(p?.sections||[])],capabilities:[...(p?.capabilities||[])]}}
