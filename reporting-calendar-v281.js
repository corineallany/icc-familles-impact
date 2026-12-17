/* FI Reporting & calendar correction v281 */
(function(){
 const h=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const dir=()=>typeof isDirection==='function'&&isDirection();
 const familyPaused=(fid,date)=>{const f=(db.families||[]).find(x=>+x.id===+fid);return !!f&&(db.pauses||[]).some(p=>p.active!==false&&p.starts_on<=date&&p.ends_on>=date&&(p.scope==='BOTH'||p.scope===f.family_type));};
 const rolesMine=()=>[...new Set((roles||[]).filter(r=>r.active!==false&&r.family_id).map(r=>+r.family_id))];
 const dateLabel=d=>new Date(d+'T12:00:00').toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
 const periods={week:7,month:31,quarter:92,semester:184,year:366,all:99999};
 let period='month', expandedDate='';
 function dateRows(){
   const map=new Map(), today=dateISO(new Date());
   const add=(date,fid,title,meeting,occ)=>{if(!date||date>today||!fid||familyPaused(fid,date))return;const k=date;if(!map.has(k))map.set(k,{date:k,items:[]});const a=map.get(k).items;if(!a.some(x=>+x.fid===+fid)){const m=meeting||null;const report=m&&(db.reports||[]).find(r=>+r.meeting_id===+m.id);a.push({fid:+fid,title:title||m?.title||'Rencontre',meeting:m,occ:occ||null,report:report||null});}};
   (db.meetings||[]).filter(m=>m.reporting_required!==false&&m.status!=='cancelled').forEach(m=>add(m.scheduled_date,m.family_id,m.title,m,null));
   if(typeof virtualOccurrences==='function'){
     const start=new Date();start.setDate(start.getDate()-730);start.setHours(0,0,0,0);const end=new Date();end.setHours(23,59,59,999);
     try{virtualOccurrences(start,end).forEach(o=>{if(o.date>today||o.globalStatus==='cancelled'||o.template?.reporting_required===false||o.version?.reporting_required===false)return;(occurrenceFamilies(o)||[]).forEach(f=>{const m=(db.meetings||[]).find(x=>+x.family_id===+f.id&&+x.template_version_id===+(o.version?.id||0)&&x.scheduled_date===o.date);const actual=m?{...o,title:m.title||o.title}:o;const endTime=m?.planned_end||m?.planned_start||(o.date+'T'+(o.endTime||o.time||'23:59')+':00');if(new Date(endTime).getTime()>Date.now())return;add(o.date,f.id,actual.title,m,o)});});}catch(e){console.warn('[FI v281] occurrences',e)}
   }
   return [...map.values()].map(g=>({...g,items:g.items.sort((a,b)=>Number(!!b.report)-Number(!!a.report)||familyName(a.fid).localeCompare(familyName(b.fid),'fr'))})).sort((a,b)=>b.date.localeCompare(a.date));
 }
 function filteredGroups(){
   const all=dateRows(),now=new Date(),days=periods[period]||31,cut=new Date(now);if(days<99999)cut.setDate(cut.getDate()-days+1);
   return all.filter(g=>period==='all'||new Date(g.date+'T12:00:00')>=new Date(cut.getFullYear(),cut.getMonth(),cut.getDate()));
 }
 function fiReportingPresenceSummaryV307(mid){
 const members=(db.attendance||[]).filter(a=>+a.meeting_id===+mid&&a.present).length;
 const children=(db.childAttendance||[]).filter(a=>+a.meeting_id===+mid&&a.present).length;
 const visits=(db.visitLog||[]).filter(v=>+v.meeting_id===+mid);
 const visitors=visits.filter(v=>v.visit_kind==='visitor').length,newcomers=visits.filter(v=>v.visit_kind==='newcomer').length;
 const total=members+children+visitors+newcomers;
 const parts=[total+' présent'+(total>1?'s':'')];
 if(children)parts.push(children+' enfant'+(children>1?'s':''));
 if(visitors)parts.push(visitors+' visiteur'+(visitors>1?'s':''));
 if(newcomers)parts.push(newcomers+' nouveau'+(newcomers>1?'x':''));
 return parts.join(' · ');
}
 function openDate(date){
   expandedDate=date;const g=filteredGroups().find(x=>x.date===date);if(!g)return;
   const done=g.items.filter(x=>x.report),pending=g.items.filter(x=>!x.report);
   const item=x=>'<div class="v281-firow"><div><strong>'+h(familyName(x.fid))+'</strong><span>'+(x.report?'Reporting effectué':'En attente de reporting')+'</span>'+(x.report&&x.meeting?.id?'<small class="v281-presence-summary">'+h(fiReportingPresenceSummaryV307(x.meeting.id))+'</small>':'')+'</div><div class="v281-actions">'+(x.report?'<button class="ghost" onclick="openReportingReadV207('+x.meeting.id+')">Consulter</button>':(dir()?'<button class="ghost" onclick="window.v281Remind('+x.fid+',\''+date+'\')">Relancer</button>':'<span class="muted">À renseigner</span>'))+'</div></div>';
   modal.innerHTML='<div class="modal-card wide v281-modal"><button class="close" onclick="closeModal()">×</button><p class="eyebrow">REPORTING · RENCONTRE</p><h2>'+h(dateLabel(date))+'</h2><p class="muted">'+done.length+' effectué(s) · '+pending.length+' en attente</p><section><h3>Reportings effectués</h3>'+(done.map(item).join('')||'<p class="muted">Aucun reporting enregistré.</p>')+'</section><section><h3>En attente</h3>'+(pending.map(item).join('')||'<p class="muted">Toutes les FI ont renseigné leur reporting.</p>')+'</section></div>';
   modal.classList.remove('hidden');
 }
 window.v281Remind=async function(fid,date){
   if(!dir())return alert('Action réservée à la Direction.');
   let x=dateRows().find(g=>g.date===date)?.items.find(z=>z.fid===+fid);if(!x)return;
   try{let m=x.meeting;if(!m&&x.occ){m=await ensureMeeting(x.occ,+fid);await loadData()}if(!m)return alert('Rencontre introuvable.');const q=await sb.rpc('remind_reporting',{p_meeting:+m.id});if(q.error)throw q.error;alert(q.data?'Relance envoyée.':'Aucune relance nécessaire.');}catch(e){alert(typeof frenchError==='function'?frenchError(e):'Relance impossible.')}
 };
 window.reportingPage=function(){
   const groups=filteredGroups(),count=groups.reduce((n,g)=>n+g.items.length,0);
   const list=groups.map(g=>{const done=g.items.filter(x=>x.report).length,pending=g.items.length-done;return '<button class="v281-date" onclick="window.v281OpenDate(\''+g.date+'\')"><span><strong>'+h(dateLabel(g.date))+'</strong><small>'+g.items.length+' FI/FIJ concernée(s)</small></span><span class="v281-counts"><b>'+done+' fait(s)</b><i>'+pending+' en attente</i><span>›</span></span></button>'}).join('');
   return '<section class="v281-entry"><div><p class="eyebrow">FORMULAIRE</p><h2>Faire mon reporting</h2><p class="muted">Choisissez vous-même la FI et la date de la rencontre.</p></div><button class="primary" onclick="window.v281Start()">＋ Faire mon reporting</button></section><section class="card v281-list"><div class="toolbar"><div><h3>Suivi des reportings par date</h3><p class="muted">Ouvrez une date pour voir les FI qui ont renseigné leur fiche et celles qui restent en attente.</p></div><label class="v281-period">Période<select onchange="window.v281Period(this.value)"><option value="week" '+(period==='week'?'selected':'')+'>7 derniers jours</option><option value="month" '+(period==='month'?'selected':'')+'>Mois</option><option value="quarter" '+(period==='quarter'?'selected':'')+'>Trimestre</option><option value="semester" '+(period==='semester'?'selected':'')+'>Semestre</option><option value="year" '+(period==='year'?'selected':'')+'>Année</option><option value="all" '+(period==='all'?'selected':'')+'>Toute la période</option></select></label></div><p class="muted v281-total">'+groups.length+' date(s) · '+count+' occurrence(s) de rencontre</p>'+(list||'<p class="muted">Aucune rencontre passée sur cette période.</p>')+'</section>';
 };
 window.v281OpenDate=openDate;
 window.v281Period=v=>{period=v;render()};
 window.v281Start=function(){
   const allowed=dir()?(db.families||[]).filter(f=>(f.status||'Active').toLowerCase()==='active'):(db.families||[]).filter(f=>rolesMine().includes(+f.id));
   if(!allowed.length)return alert('Aucune FI/FIJ rattachée à votre compte.');
   const family=allowed[0];
   modal.innerHTML='<div class="modal-card v281-start"><button class="close" onclick="closeModal()">×</button><p class="eyebrow">FORMULAIRE</p><h2>Faire mon reporting</h2><p class="muted">Sélectionnez la rencontre à renseigner.</p>'+(dir()?'<label>FI / FIJ<select id="v281Family">'+allowed.map(f=>'<option value="'+f.id+'">'+h(f.name)+'</option>').join('')+'</select></label>':'<div class="report-family-lock"><span class="muted">FI concernée</span><strong>'+h(family.name)+'</strong><input type="hidden" id="v281Family" value="'+family.id+'"></div>')+'<label>Date de la rencontre<input id="v281Date" type="date" required onchange="window.v281Continue()"></label><p class="muted">Le formulaire s’ouvrira automatiquement après la sélection de la date.</p></div>';
   modal.classList.remove('hidden');
 };
 window.v281Continue=async function(){
   const fid=+document.getElementById('v281Family')?.value,date=document.getElementById('v281Date')?.value;
   if(!fid||!date)return alert('Choisissez une FI et une date.');
   if(!dir()&&!rolesMine().includes(fid))return alert('Vous ne pouvez renseigner que votre FI.');
   let m=(db.meetings||[]).find(x=>+x.family_id===fid&&x.scheduled_date===date&&x.status!=='cancelled'&&x.reporting_required!==false);
   if(!m&&typeof virtualOccurrences==='function'){
     const d=new Date(date+'T12:00:00');try{const occ=virtualOccurrences(new Date(d.getFullYear(),d.getMonth(),d.getDate()),new Date(d.getFullYear(),d.getMonth(),d.getDate(),23,59,59)).find(o=>o.date===date&&occurrenceFamilies(o).some(f=>+f.id===fid));if(occ)m=await ensureMeeting(occ,fid)}catch(e){console.error(e)}
   }
   if(!m)return alert('Aucune rencontre planifiée pour cette FI à cette date.');
   if(new Date((m.planned_end||m.planned_start||m.scheduled_date+'T23:59:59')).getTime()>Date.now())return alert('Le reporting sera disponible après la rencontre.');
   const exists=(db.reports||[]).find(r=>+r.meeting_id===+m.id);if(exists)return openReportingReadV207(m.id);
   closeModal();return openReporting(+m.id);
 };
 const oldOpenOccurrence=window.openOccurrence;
 window.openOccurrence=function(o){
   if(typeof oldOpenOccurrence==='function')oldOpenOccurrence(o);
   if(dir()&&o?.template&&modal){
     const card=modal.querySelector('.modal-card');
     if(card&&!card.querySelector('.v281-occurrence-edit')){
       const box=document.createElement('div');box.className='row-actions v281-occurrence-edit';
       const b=document.createElement('button');b.type='button';b.className='primary';b.textContent='Modifier la rencontre';
       b.onclick=()=>editGlobalOccurrenceV199(o.template.id,o.originalDate||o.date);box.appendChild(b);card.appendChild(box);
     }
   }
 };
 const oldOpenMeeting=window.openMeeting;
 window.openMeeting=function(id){
   const m=(db.meetings||[]).find(x=>+x.id===+id);if(!m)return;
   const actions='<div class="row-actions"><button class="primary" onclick="openAttendance(\'meeting\','+id+')">✓ Gérer les présences</button>'+(dir()&&!m.template_version_id?'<button class="ghost" onclick="scheduleChange(\'meeting\','+id+',\'postponed\')">Reporter</button><button class="ghost danger" onclick="scheduleChange(\'meeting\','+id+',\'cancelled\')">Annuler</button>':'')+(dir()?'<button class="ghost" onclick="window.v281EditMeeting('+id+')">Modifier la fiche</button>':'')+(dir()&&m.template_version_id?'<button class="ghost" onclick="editGlobalOccurrenceV199('+m.template_version_id+',\''+(m.original_scheduled_date||m.scheduled_date)+'\')">Modifier la rencontre globale</button>':'')+'</div>';
   if(!dir())return oldOpenMeeting(id);
   modal.innerHTML='<div class="modal-card wide v281-modal"><button class="close" onclick="closeModal()">×</button><p class="eyebrow">FICHE RENCONTRE</p><h2>'+h(m.title)+'</h2><p>'+h(dateLabel(m.scheduled_date))+' · '+h(familyName(m.family_id))+'</p><p class="muted">'+h(m.theme||'Thème non renseigné')+'</p>'+actions+'</div>';
   modal.classList.remove('hidden');
 };
 window.v281EditMeeting=function(id){
   if(!dir())return alert('Action réservée à la Direction.');
   const m=(db.meetings||[]).find(x=>+x.id===+id);if(!m)return;
   modalForm('Modifier la fiche de rencontre','<label>Titre<input id="v281Title" value="'+h(m.title)+'"></label><label>Date<input id="v281EditDate" type="date" value="'+m.scheduled_date+'"></label><label>Thème<input id="v281Theme" value="'+h(m.theme||'')+'"></label><label>Précisions<textarea id="v281Details" rows="3">'+h(m.theme_description||'')+'</textarea></label><div class="form-row"><label>Début<input id="v281Start" type="time" value="'+(m.planned_start?new Date(m.planned_start).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'}):'')+'"></label><label>Fin<input id="v281End" type="time" value="'+(m.planned_end?new Date(m.planned_end).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'}):'')+'"></label></div><label><input id="v281Online" type="checkbox" '+(m.is_online?'checked':'')+'> Rencontre en ligne</label>',async()=>{
     const date=v281EditDate.value;if(!date||!v281Title.value.trim())throw Error('Le titre et la date sont obligatoires.');
     const stamp=t=>t?new Date(date+'T'+t+':00').toISOString():null;
     const patch={title:v281Title.value.trim(),scheduled_date:date,theme:v281Theme.value.trim()||null,theme_description:v281Details.value.trim()||null,planned_start:stamp(v281Start.value),planned_end:stamp(v281End.value),is_online:v281Online.checked};
     const q=await sb.from('meetings').update(patch).eq('id',id);if(q.error)throw q.error;await loadData();render();
   });
 };
 const style=document.createElement('style');style.textContent='.v281-entry{display:flex;align-items:center;justify-content:space-between;gap:18px;padding:20px 22px;margin-bottom:16px;border:1px solid var(--border,#e5e7eb);border-radius:16px;background:var(--surface,#fff)}.v281-entry h2{margin:2px 0 5px}.v281-list{padding:18px 20px}.v281-period{min-width:170px}.v281-total{margin:0 0 8px}.v281-date{width:100%;display:flex;align-items:center;justify-content:space-between;gap:14px;padding:13px 4px;border:0;border-top:1px solid var(--border,#e5e7eb);background:transparent;text-align:left;color:inherit;cursor:pointer}.v281-date>span:first-child{display:flex;flex-direction:column;gap:3px}.v281-date small,.v281-firow span{color:var(--muted,#687080)}.v281-counts{display:flex;align-items:center;gap:12px;white-space:nowrap}.v281-counts b{color:#16824c}.v281-counts i{font-style:normal;color:#b56b16}.v281-firow{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:12px 0;border-top:1px solid var(--border,#e5e7eb)}.v281-firow>div:first-child{display:flex;flex-direction:column;gap:3px}.v281-actions{display:flex;gap:8px;align-items:center}.v281-modal section{margin-top:22px}.v281-start{max-width:560px}.v281-start label{display:block;margin:14px 0}.v281-start input[type=date]{width:100%;min-height:48px}.v281-start .primary{width:100%;margin-top:12px}@media(max-width:640px){.v281-entry{align-items:stretch;flex-direction:column;padding:16px}.v281-entry>.primary{width:100%}.v281-list{padding:14px}.v281-date{align-items:flex-start}.v281-counts{gap:7px;font-size:.84rem}.v281-firow{align-items:flex-start}.v281-actions{flex-wrap:wrap;justify-content:flex-end}.v281-period{width:100%}}';
 document.head.appendChild(style);console.log('[FI] Reporting & calendar correction v281 loaded');
})();