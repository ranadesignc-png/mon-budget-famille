'use strict';
const KEY='family_guard_v1';
const empty=()=>({free:0,env:[],debts:[],claims:[],save:[],bills:[],stock:[],acts:[],sess:[],goals:[],log:[],timer:null});
let root={},S,locked=false,undo=[],page=0,per=30;
(function load(){const raw=localStorage.getItem(KEY);
 if(raw){try{root=JSON.parse(raw);if(!root||typeof root!='object'||Array.isArray(root))throw 0;
   if(!root.life31&&!localStorage.getItem(KEY+'_backup'))localStorage.setItem(KEY+'_backup',raw)}catch(e){locked=true;root={}}}
 S=Object.assign(empty(),root.life31)})();
function persist(){if(locked)return;root.life31=S;try{localStorage.setItem(KEY,JSON.stringify(root))}catch(e){alert('Enregistrement impossible : stockage plein ou bloqué.')}}
const $=q=>document.querySelector(q),id=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const today=()=>{const d=new Date;return new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10)};
const mil=v=>Math.round(parseFloat(String(v).replace(',','.'))*1000);
const dt=m=>(m/1000).toFixed(3)+' DT',sum=(a,f)=>a.reduce((t,x)=>t+f(x),0),find=(k,i)=>S[k].find(x=>x.id==i);
function op(fn){const before=JSON.stringify(S);try{fn()}catch(e){S=JSON.parse(before);alert(e.message||e);return}undo.push(before);if(undo.length>20)undo.shift();persist();draw()}
const need=(ok,m)=>{if(!ok)throw Error(m)};
const amt=v=>{const m=mil(v);need(m>0,'Montant invalide.');return m};
const spend=m=>{need(S.free>=m,'Fonds non affectés insuffisants ('+dt(S.free)+').')};
const log=(type,amount,label,date=today(),extra={})=>S.log.unshift({id:id(),type,amount,label,date,...extra});
function form(title,fields,ok){const d=$('#d');d.innerHTML=`<form method="dialog"><h2>${title}</h2>${fields.map(([n,l,t='text',v='',opt])=>`<label>${l}${Array.isArray(t)?`<select name="${n}">${t.map(o=>`<option value="${esc(o[0])}">${esc(o[1])}</option>`).join('')}</select>`:`<input name="${n}" type="${t=='money'?'text':t}" ${t=='money'?'inputmode="decimal"':''} ${t=='number'?'step="any" min="0"':''} value="${esc(v)}" ${opt?'':'required'}>`}</label>`).join('')}<button class="y">Valider</button><button value="x" formnovalidate>Annuler</button></form>`;
 d.querySelector('form').onsubmit=e=>{e.preventDefault();d.close();if(e.submitter&&e.submitter.value=='x')return;op(()=>ok(Object.fromEntries(new FormData(e.target))))};d.showModal()}
const desc=['label','Description'],money=['amount','Montant (DT)','money'],date=(l='Date')=>['date',l,'date',today()];
function migrate(o){const d=o.data,M=v=>Math.round((+v||0)*1000),n=empty();
 need(d&&Array.isArray(d.envelopes)&&Array.isArray(d.expenses),'Sauvegarde non reconnue.');
 n.free=M(d.available);
 n.env=d.envelopes.map(e=>{let bal=+e.budget||0;const spent=sum(d.expenses.filter(x=>x.envelope==e.id),x=>+x.amount);
  if(spent){const r=prompt(`Solde actuel de « ${e.name} » (DT) ? Montant enregistré : ${bal} ; après dépenses déduites : ${(bal-spent).toFixed(3)}`,bal);need(r!==null,'Import annulé.');bal=parseFloat(r.replace(',','.'));need(bal>=0,'Solde invalide.')}
  return{id:e.id,name:e.name,budget:M(e.budget),bal:M(bal),color:e.color,prio:1}});
 if(+d.savings)n.save.push({id:id(),name:'Épargne',kind:'Épargne générale',bal:M(d.savings)});
 (d.reserves||[]).forEach(r=>n.save.push({id:r.id,name:r.name,kind:'Réserve protégée',bal:M(r.amount),note:r.note}));
 const F={monthly:1,quarterly:3,semiannual:6,yearly:12,once:0};
 n.bills=(d.bills||[]).map(b=>({id:String(b.id),name:b.name,amount:M(b.amount),months:F[b.freq]??0,date:b.due,prov:M(b.reserveBalance),paid:b.active===false||(!F[b.freq]&&!!b.lastPaid)}));
 (d.debts||[]).forEach(x=>n[x.type=='receive'?'claims':'debts'].push({id:String(x.id),name:x.person,total:M(x.amount),left:M(x.amount)-M(x.paid),date:x.due||''}));
 (d.receivables||[]).forEach(x=>n.claims.push({id:String(x.id||id()),name:x.person||x.name,total:M(x.amount),left:M(x.amount)-M(x.paid||x.received),date:x.due||x.date||''}));
 n.stock=(d.stock||[]).map(p=>({id:String(p.id),name:p.name,cat:p.zone,unit:p.unit,qty:+p.qty,min:+p.min,price:p.price}));
 n.goals=(d.projects||[]).map(p=>({id:String(p.id),name:p.name,start:0,cur:0,target:+p.amount,date:'',hist:[]}));
 const L=(type,x,label,extra)=>n.log.push({id:String(x.id),type,amount:M(x.amount),label,date:x.date,...extra});
 d.expenses.forEach(x=>L('dépense',x,x.name,{env:x.envelope,cat:x.cat,note:x.note,person:x.person}));
 (d.incomes||[]).forEach(x=>L('revenu',x,x.label||x.name||x.source||'Revenu'));
 (d.transfers||[]).forEach(x=>L('transfert',x,x.label));
 (d.ledger||[]).filter(x=>x.kind=='paiement_charge'&&!d.expenses.some(e=>e.billId==x.ref&&e.date==x.date)).forEach(x=>L('dépense',x,x.label));
 n.log.sort((x,y)=>String(y.date).localeCompare(String(x.date)));return n}
const A={
revenu:()=>form('Revenu',[money,date(),['label','Source'],['kind','Type',[['Salaire','Salaire'],['Autre','Autre']]],['note','Note','text','',1]],f=>{const m=amt(f.amount);S.free+=m;log('revenu',m,f.label,f.date,{kind:f.kind,note:f.note})}),
env:i=>{const e=find('env',i)||{};form('Enveloppe',[['name','Nom','text',e.name],['budget','Budget (DT)','money',e.budget?e.budget/1000:''],['color','Couleur','color',e.color||'#ffc934'],['prio','Priorité (1 = haute)','number',e.prio||1]],f=>{const x=find('env',i);const v={name:f.name,budget:amt(f.budget),color:f.color,prio:+f.prio};x?Object.assign(x,v):S.env.push({id:id(),bal:0,...v})})},
fund:i=>form('Alimenter',[money],f=>{const m=amt(f.amount),e=find('env',i);spend(m);S.free-=m;e.bal+=m;log('alimentation',m,e.name)}),
move:i=>{const to=[['','Fonds non affectés'],...S.env.filter(e=>e.id!=i).map(e=>[e.id,e.name])];form('Transférer',[money,['to','Vers',to]],f=>{const m=amt(f.amount),e=find('env',i);need(e.bal>=m,'Solde insuffisant.');e.bal-=m;f.to?find('env',f.to).bal+=m:S.free+=m;log('transfert',m,e.name)})},
exp:i=>form('Dépense',[desc,money,['date','Date et heure','datetime-local',today()+'T'+new Date().toTimeString().slice(0,5)],['cat','Catégorie','text','',1],['kind','Type',[['Courante','Courante'],['Équipement','Équipement'],['Exceptionnelle','Exceptionnelle']]],['note','Note','text','',1],['prod','Ajouter au stock : produit','text','',1],['qty','Quantité','number','',1]],f=>{const m=amt(f.amount),e=find('env',i);need(e.bal>=m,'Solde de l’enveloppe insuffisant.');e.bal-=m;log('dépense',m,f.label,f.date.slice(0,10),{env:i,time:f.date.slice(11),cat:f.cat,kind:f.kind,note:f.note});
 if(f.prod&&f.kind!='Équipement'){const p=S.stock.find(x=>x.name.toLowerCase()==f.prod.toLowerCase()),q=+f.qty||1;p?p.qty+=q:S.stock.push({id:id(),name:f.prod,qty:q,unit:'',min:1})}}),
delenv:i=>confirm('Supprimer ? Le solde retourne aux fonds non affectés.')&&op(()=>{S.free+=find('env',i).bal;S.env=S.env.filter(e=>e.id!=i)}),
debt:k=>form(k=='debts'?'Dette à payer':'Créance à recevoir',[['name','Personne ou organisme'],money,date('Échéance')],f=>{const m=amt(f.amount);S[k].push({id:id(),name:f.name,total:m,left:m,date:f.date})}),
pay:v=>{const[k,i]=v.split(':');form(k=='debts'?'Paiement':'Montant reçu',[money],f=>{const m=amt(f.amount),x=find(k,i);need(m<=x.left,'Supérieur au reste.');if(k=='debts'){spend(m);S.free-=m}else S.free+=m;x.left-=m;log(k=='debts'?'remboursement':'encaissement',m,x.name)})},
res:()=>form('Nouvel espace d’épargne',[['name','Nom'],['note','Description','text','',1],['kind','Type',['Épargne générale','Objectif d’épargne','Réserve d’urgence','Réserve protégée'].map(x=>[x,x])]],f=>S.save.push({id:id(),bal:0,...f})),
dep:i=>form('Ajouter à la réserve',[money],f=>{const m=amt(f.amount),x=find('save',i);spend(m);S.free-=m;x.bal+=m;log('épargne',m,x.name)}),
ret:i=>form('Retrait',[money],f=>{const m=amt(f.amount),x=find('save',i);need(m<=x.bal,'Solde insuffisant.');x.bal-=m;S.free+=m;log('retrait',m,x.name)}),
bill:()=>form('Charge',[['name','Nom'],money,['months','Fréquence',[[1,'Mensuelle'],[3,'Trimestrielle'],[6,'Semestrielle'],[12,'Annuelle'],[0,'Ponctuelle']]],date('Échéance')],f=>S.bills.push({id:id(),name:f.name,amount:amt(f.amount),months:+f.months,date:f.date,prov:0,paid:false})),
prov:i=>form('Provisionner',[money],f=>{const m=amt(f.amount),b=find('bills',i);spend(m);need(b.prov+m<=b.amount,'Dépasse le montant de la charge.');S.free-=m;b.prov+=m}),
paybill:i=>confirm('Confirmer le paiement ?')&&op(()=>{const b=find('bills',i),rest=b.amount-b.prov;spend(rest);S.free-=rest;b.prov=0;log('dépense',b.amount,b.name);if(!b.months){b.paid=true;return}const[y,m,d]=b.date.split('-').map(Number);b.day=b.day||d;const n=new Date(Date.UTC(y,m-1+b.months+1,0));n.setUTCDate(Math.min(b.day,n.getUTCDate()));b.date=n.toISOString().slice(0,10)}),
prod:()=>form('Produit',[['name','Nom'],['cat','Catégorie','text','',1],['qty','Quantité','number',1],['unit','Unité','text','',1],['min','Seuil minimum','number',1],['exp','Péremption','date','',1]],f=>S.stock.push({id:id(),...f,qty:+f.qty,min:+f.min})),
q:v=>{const[i,n]=v.split(':');op(()=>{const p=find('stock',i);p.qty=Math.max(0,p.qty+ +n)})},
act:()=>form('Activité',[['name','Nom'],['target','Durée cible (min)','number',30]],f=>S.acts.push({id:id(),name:f.name,target:+f.target})),
start:i=>op(()=>{need(!S.timer,'Un chronomètre est déjà en cours.');S.timer={act:i,at:Date.now()}}),
stop:()=>{const t=S.timer,a=find('acts',t.act),min=Math.round((Date.now()-t.at)/6e4);form('Valider la séance',[['min','Durée (min)','number',min]],f=>{S.sess.unshift({id:id(),name:a.name,min:+f.min,date:today()});S.timer=null})},
run:()=>form('Course',[date(),['km','Distance (km)','number'],['min','Durée (min)','number'],['note','Ressenti et notes','text','',1]],f=>{need(+f.km>0&&+f.min>0,'Distance et durée requises.');S.sess.unshift({id:id(),name:'Course',km:+f.km,min:+f.min,date:f.date,note:f.note})}),
goal:()=>form('Objectif',[['name','Nom'],['note','Description','text','',1],['start','Valeur initiale','number',0],['target','Valeur cible','number'],date('Date limite')],f=>S.goals.push({id:id(),...f,start:+f.start,target:+f.target,cur:+f.start,hist:[]})),
upd:i=>form('Progression',[['v','Valeur actuelle','number',find('goals',i).cur]],f=>{const g=find('goals',i);g.cur=+f.v;g.hist.push([today(),g.cur])}),
del:v=>{const[k,i]=v.split(':');confirm('Supprimer ?')&&op(()=>{const x=find(k,i);S.free+=x.bal||x.prov||0;S[k]=S[k].filter(y=>y.id!=i)})},
undo:()=>{if(!undo.length)return alert('Rien à annuler.');if(confirm('Annuler la dernière action ?')){S=JSON.parse(undo.pop());persist();draw()}},
export:()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(locked?localStorage.getItem(KEY):{...root,life31:S})],{type:'application/json'}));a.download='family-guard-'+today()+'.json';a.click()},
import:()=>{const i=document.createElement('input');i.type='file';i.accept='.json';i.onchange=async()=>{try{let o=JSON.parse(await i.files[0].text());if(o&&o.app=='FAMILY_GUARD'&&o.data)o={import21:o,life31:migrate(o)};need(o&&o.life31&&Number.isInteger(o.life31.free)&&Object.entries(empty()).every(([k,v])=>!Array.isArray(v)||Array.isArray(o.life31[k])),'Fichier non reconnu.');if(!confirm('Remplacer les données actuelles ?'))return;localStorage.setItem(KEY+'_avant_import',localStorage.getItem(KEY)||'');root=o;S=o.life31;locked=false;undo=[];persist();draw()}catch(e){alert(e.message)}};i.click()},
per:v=>{per=+v;draw()},go:v=>{page=+v;draw();scrollTo(0,0)}
};
const b=(a,v,l,c='')=>`<button class="${c}" data-a="${a}" data-v="${v}">${l}</button>`;
const card=(t,s,x='')=>`<div class="c"><b>${esc(t)}</b><small>${esc(s)}</small>${x}</div>`;
const list=(a,f,none='Rien d’enregistré.')=>a.length?a.map(f).join(''):`<small>${none}</small>`;
const since=n=>{const d=new Date(Date.now()-(n-1)*864e5);return d.toISOString().slice(0,10)};
const total=(t,f)=>sum(S.log.filter(x=>x.type==t&&f(x)),x=>x.amount);
const goal=g=>{const p=g.target==g.start?0:Math.max(0,Math.min(100,Math.round((g.cur-g.start)/(g.target-g.start)*100)));return card(g.name,`${g.cur} / ${g.target} · ${p} % · limite ${g.date||'non fixée'}${p<100&&g.date&&g.date<today()?' · en retard':''}`,`<progress max="100" value="${p}"></progress>${b('upd',g.id,'Mettre à jour')}${b('del','goals:'+g.id,'Supprimer')}`)};
const hist=a=>list(a.slice(0,15),x=>card(x.label,`${x.date} · ${x.type} · ${dt(x.amount)}`));
const pages=[
()=>{const month=x=>x.date.startsWith(today().slice(0,7)),prot=x=>x.kind=='Réserve protégée';
 const rows=[['Solde disponible',S.free+sum(S.env,e=>e.bal)],['Fonds non affectés',S.free],['Revenus du mois',total('revenu',month)],['Dépenses du mois',total('dépense',month)],['Épargne',sum(S.save.filter(x=>!prot(x)),x=>x.bal)],['Réserves protégées',sum(S.save.filter(prot),x=>x.bal)],['Dettes à payer',sum(S.debts,x=>x.left)],['Créances à recevoir',sum(S.claims,x=>x.left)]];
 const limit=new Date(Date.now()+14*864e5).toISOString().slice(0,10),low=S.stock.filter(p=>p.qty<=p.min);
 const ic=[['📥','#26378a'],['💵','#16a34a'],['🧾','#e11d63'],['🏦','#7c3aed'],['🛡️','#0891b2'],['💰','#ea580c'],['🤝','#2563eb']];
 return `<div class="row" style="margin-top:-55px;position:relative"><img src="${I.me}" alt="" width="62" height="62" style="border-radius:50%"><div>Bonjour Walid 👋<small>Ensemble vers une vie équilibrée</small></div></div><div class="row"><span class="ico">👛</span><div>Solde disponible<b class="big">${dt(rows[0][1])}</b></div></div><div class="g2">${rows.slice(1).map(([l,v],i)=>`<div class="row"><span class="sq" style="background:${ic[i][1]}">${ic[i][0]}</span><div>${dt(v)}<small>${l}</small></div></div>`).join('')}</div>`+(S.goals.length?'<h2>🏆 Objectifs</h2>'+S.goals.slice(0,2).map(goal).join(''):'')+'<h2>Alertes et factures proches</h2>'+list([...S.bills.filter(x=>!x.paid&&x.date<=limit).map(x=>[x.name,(x.date<today()?'En retard : ':'Échéance : ')+x.date]),...low.map(p=>[p.name,'Stock bas : '+p.qty])],x=>card(...x),'Aucune alerte.')+'<h2>Dernières opérations</h2>'+hist(S.log.slice(0,5))+'<h2>Sauvegarde</h2>'+b('export','','Exporter JSON')+b('import','','Importer JSON')},
()=>b('revenu','','+ Revenu','y')+b('env','','+ Enveloppe')+b('undo','','↶ Annuler')+card(dt(S.free),'Fonds non affectés')+'<h2>Enveloppes</h2>'+list([...S.env].sort((a,c)=>a.prio-c.prio),e=>`<div class="c" style="border-left:6px solid ${/^#[0-9a-f]{6}$/i.test(e.color)?e.color:'#ffc934'}"><div class="head"><span class="ring" style="--p:${Math.min(100,Math.round(e.bal/e.budget*100))}%;--k:#6ee76e">${Math.round(e.bal/e.budget*100)}%</span><div><b>${esc(e.name)} : ${dt(e.bal)}</b><small>Budget ${dt(e.budget)} · dépensé ${dt(total('dépense',x=>x.env==e.id))}</small></div></div>${b('exp',e.id,'Dépense','y')}${b('fund',e.id,'Alimenter')}${b('move',e.id,'Transférer')}${b('env',e.id,'Modifier')}${b('delenv',e.id,'Supprimer')}<details><summary>Historique</summary>${hist(S.log.filter(x=>x.env==e.id))}</details></div>`)
 +'<h2>Charges</h2>'+b('bill','','+ Charge')+list(S.bills,x=>card(x.name,`${dt(x.amount)} · ${x.paid?'payée':'échéance '+x.date} · provisionné ${dt(x.prov)} · à financer ${dt(x.paid?0:x.amount-x.prov)} · provision mensuelle ${dt(Math.round(x.amount/(x.months||1)))}`,(x.paid?'':b('prov',x.id,'Provisionner')+b('paybill',x.id,'Payer'))+b('del','bills:'+x.id,'Supprimer')))
 +[['debts','Dettes à payer'],['claims','Créances']].map(([k,t])=>`<h2>${t}</h2>${b('debt',k,'+ Ajouter')}${list(S[k],x=>card(x.name,`Reste ${dt(x.left)} sur ${dt(x.total)} · ${x.date}`,x.left?b('pay',k+':'+x.id,k=='debts'?'Payer':'Encaisser'):'')+'')}`).join('')
 +'<h2>Épargne et réserves</h2>'+b('res','','+ Ajouter')+list(S.save,x=>card(x.name+' : '+dt(x.bal),x.kind+' '+(x.note||''),b('dep',x.id,'Ajouter')+b('ret',x.id,'Retirer')+b('del','save:'+x.id,'Supprimer')))+'<h2>Historique</h2>'+hist(S.log),
()=>b('act','','+ Activité','y')+b('run','','+ Course')+list(S.acts,a=>card(a.name,a.target+' min',(S.timer&&S.timer.act==a.id?b('stop','','Terminer','y'):b('start',a.id,'Démarrer'))))+'<h2>Séances validées</h2>'+list(S.sess.slice(0,20),s=>card(s.name,`${s.date} · ${s.min} min`+(s.km?` · ${s.km} km · ${(s.min/s.km).toFixed(2)} min/km · ${(s.km/s.min*60).toFixed(1)} km/h`:''))),
()=>{const f=x=>x.date>=since(per),s=S.sess.filter(f),rev=total('revenu',f),dep=total('dépense',f),max=Math.max(rev,dep,1);return b('per',7,'7 jours')+b('per',30,'30 jours')+b('per',365,'365 jours')+`<h2>${per} derniers jours</h2>`+[['Revenus',rev],['Dépenses',dep]].map(([l,v])=>card(dt(v),l,`<progress max="${max}" value="${v}"></progress>`)).join('')+card(s.length+' séances',`${sum(s,x=>x.min)} min · ${sum(s,x=>x.km||0).toFixed(1)} km`)+card(S.goals.filter(g=>g.cur==g.target).length+' / '+S.goals.length,'Objectifs atteints')},
()=>b('prod','','+ Produit','y')+'<div class="g2">'+list(S.stock,p=>card(p.name,`${p.qty} ${p.unit||''}${p.qty<=p.min?' · bientôt épuisé':''}${p.exp?' · périme le '+p.exp:''}`,b('q',p.id+':1','+1')+b('q',p.id+':-1','−1')+b('del','stock:'+p.id,'Supprimer')))+'</div>',
()=>b('goal','','+ Objectif','y')+list(S.goals,goal)];
const names=['Accueil','Finances','Activités','Progrès','Stock','Objectifs'];
function draw(){const ico=['🏠','👛','🏃','📊','🛒','🎯'];
const top=page==0?`<div class="hero" style="height:215px;background-image:linear-gradient(90deg,#0a1238 8%,transparent 55%),url(${I.house})"><header><span style="font-size:42px">🛡️</span><div>FAMILY GUARD<div style="color:var(--y)">LIFE OS</div></div></header></div>`
:page==2?`<div class="hero" style="background-image:linear-gradient(transparent 70%,#141b52),url(${I.run})"><header>🏃 Activités</header></div>`
:`<header><span>${ico[page]}</span>${names[page]}</header>`+(page==5?`<img src="${I.peak}" alt="" style="width:100%;height:130px;object-fit:cover;border-radius:16px;margin-bottom:10px">`:'');
$('#app').innerHTML=top+(locked?'<div class="c">Données existantes illisibles : rien ne sera écrit. Exportez-les depuis l’accueil.</div>':'')+pages[page]();$('#nav').innerHTML=names.map((n,i)=>b('go',i,`<span>${ico[i]}</span>${n}`,i==page?'on':'')).join('')}
document.addEventListener('click',e=>{const t=e.target.closest('[data-a]');if(t)A[t.dataset.a](t.dataset.v)});
draw();
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js');
