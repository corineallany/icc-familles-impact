/* FI unified UI, reporting calendar and one-off meetings v284 */
(function(){
 const h=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const today=()=>dateISO(new Date());
 const familyPaused=(fid,date)=>{
   const f=(db.families||[]).find(x=>+x.id===+fid);if(!f)return false;
   return (db.pauses||[]).some(p=>p.active!==false&&p.starts_on<=date&&p.ends_on>=date&&(p.scope==='BOTH'||p.scope===f.family_type));
 };
 const monthNow=()=>today().slice(0,7);
 let reportMonth=monthNow();
 const dateLabel=d=>new Date(d+'T12:00:00').toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
 const dir=()=>typeof isDirection==='function'&&isDirection();
 const mine=()=>[...new Set((roles||[]).filter(r=>r.active!==false&&r.family_id).map(r=>+r.family_id))];

 // Reporting date grouping: all active families for a weekly occurrence; exclude paused dates.
 function reportGroups(){
   const map=new Map(),now=today();
   const add=(date,fid,title,meeting,occ)=>{
     if(!date||date>now||!fid||familyPaused(fid,date))return;
     if(!map.has(date))map.set(date,{date,items:[]});
     const items=map.get(date).items;
     if(items.some(x=>+x.fid===+fid))return;
     const m=meeting||null,report=m&&(db.reports||[]).find(r=>+r.meeting_id===+m.id);
     items.push({fid:+fid,title:title||m?.title||'Rencontre',meeting:m,occ:occ||null,report:report||null});
   };
   (db.meetings||[]).filter(m=>m.family_id&&m.reporting_required!==false&&m.status!=='cancelled').forEach(m=>add(m.scheduled_date,m.family_id,m.title,m,null));
   if(typeof virtualOccurrences==='function'){
     const start=new Date();start.setDate(start.getDate()-730);start.setHours(0,0,0,0);
     const end=new Date();end.setHours(23,59,59,999);
     try{virtualOccurrences(start,end).forEach(o=>{
       if(o.date>now||o.globalStatus==='cancelled'||o.template?.reporting_required===false||o.version?.reporting_required===false)return;
       (occurrenceFamilies(o)||[]).forEach(f=>{
         if(familyPaused(f.id,o.date))return;
         const m=(db.meetings||[]).find(x=>+x.family_id===+f.id&&+x.template_version_id===+(o.version?.id||0)&&x.scheduled_date===o.date);
         const endTime=m?.planned_end||m?.planned_start||(o.date+'T'+(o.endTime||o.time||'23:59')+':00');
         if(new Date(endTime).getTime()>Date.now())return;
         add(o.date,f.id,m?.title||o.title,m,o);
       });
     })}catch(e){console.warn('[FI v284] reporting occurrences',e)}
   }
   return [...map.values()].map(g=>({...g,items:g.items.sort((a,b)=>Number(!!b.report)-Number(!!a.report)||familyName(a.fid).localeCompare(familyName(b.fid),'fr'))})).sort((a,b)=>b.date.localeCompare(a.date));
 }
 function filteredReportGroups(){return reportGroups().filter(g=>g.date.slice(0,7)===reportMonth)}
 function openReportDate(date){
   const g=filteredReportGroups().find(x=>x.date===date);if(!g)return;
   const done=g.items.filter(x=>x.report),pending=g.items.filter(x=>!x.report);
   const item=x=>'<div class="v284-firow"><div><strong>'+h(familyName(x.fid))+'</strong><span>'+(x.report?'Reporting effectué':'En attente de reporting')+'</span></div><div class="v284-actions">'+(x.report?'<button class="ghost" onclick="openReportingReadV207('+x.meeting.id+')">Consulter</button>':(dir()?'<button class="ghost" onclick="window.v284Remind('+x.fid+',\''+date+'\')">Relancer</button>':'<span class="muted">À renseigner</span>'))+'</div></div>';
   modal.innerHTML='<div class="modal-card wide v284-report-modal"><button class="close" onclick="closeModal()">×</button><p class="eyebrow">REPORTING · RENCONTRE</p><h2>'+h(dateLabel(date))+'</h2><p class="muted">'+done.length+' effectué(s) · '+pending.length+' en attente</p><section><h3>Reportings effectués</h3>'+(done.map(item).join('')||'<p class="muted">Aucun reporting enregistré.</p>')+'</section><section><h3>En attente</h3>'+(pending.map(item).join('')||'<p class="muted">Toutes les FI ont renseigné leur reporting.</p>')+'</section></div>';
   modal.classList.remove('hidden');
 }
 window.v284Remind=async function(fid,date){
   if(!dir())return alert('Action réservée à la Direction.');
   const x=reportGroups().find(g=>g.date===date)?.items.find(z=>z.fid===+fid);if(!x)return;
   try{let m=x.meeting;if(!m&&x.occ){m=await ensureMeeting(x.occ,+fid);await loadData()}if(!m)return alert('Rencontre introuvable.');const q=await sb.rpc('remind_reporting',{p_meeting:+m.id});if(q.error)throw q.error;alert(q.data?'Relance envoyée.':'Aucune relance nécessaire.')}catch(e){alert(typeof frenchError==='function'?frenchError(e):'Relance impossible.')}
 };
 window.reportingPage=function(){
   const groups=filteredReportGroups(),count=groups.reduce((n,g)=>n+g.items.length,0);
   const list=groups.map(g=>{const done=g.items.filter(x=>x.report).length,pending=g.items.length-done;return '<button class="v284-date" onclick="window.v284OpenDate(\''+g.date+'\')"><span><strong>'+h(dateLabel(g.date))+'</strong><small>'+g.items.length+' FI/FIJ concernée(s)</small></span><span class="v284-counts"><b>'+done+' fait(s)</b><i>'+pending+' en attente</i><span>›</span></span></button>'}).join('');
   return '<section class="v281-entry"><div><p class="eyebrow">FORMULAIRE</p><h2>Faire mon reporting</h2><p class="muted">Choisissez vous-même la FI et la date de la rencontre.</p></div><button class="primary" onclick="window.v281Start()">＋ Faire mon reporting</button></section><section class="card v281-list"><div class="v284-report-toolbar"><div><h3>Suivi des reportings par date</h3><p class="muted">Ouvrez une date pour consulter les reportings et les FI en attente.</p></div><label>Mois<input type="month" value="'+reportMonth+'" onchange="window.v284Month(this.value)"></label></div><p class="muted">'+groups.length+' date(s) · '+count+' occurrence(s) de rencontre</p>'+(list||'<p class="muted">Aucun reporting à afficher pour ce mois.</p>')+'</section>';
 };
 window.v284OpenDate=openReportDate;
 window.v284Month=v=>{if(/^\d{4}-\d{2}$/.test(v)){reportMonth=v;render()}};
 // Date chosen manually; a pause date is never eligible for reporting.
 const prevContinue=window.v281Continue;
 window.v281Continue=async function(){
   const fid=+document.getElementById('v281Family')?.value,date=document.getElementById('v281Date')?.value;
   if(fid&&date&&familyPaused(fid,date))return alert('Aucun reporting ne peut être renseigné pendant une période de pause.');
   return prevContinue();
 };

 // Inline, compact attendance checkboxes in the report itself.
 const previousOpen=window.openReporting;
 window.openReporting=async function(id,target=null){
   const m=(db.meetings||[]).find(x=>+x.id===+id);
   if(m?.family_id&&familyPaused(m.family_id,m.scheduled_date))return alert('Aucun reporting ne peut être renseigné pendant une période de pause.');
   await previousOpen(id,target);
   const sheet=(target||modal).querySelector('.reporting-sheet');if(!m||!sheet||!m.family_id)return;
   const old=sheet.querySelector('.report-section-head')?.closest('.report-section');
   if(old)old.remove();
   const rows=(db.assignments||[]).filter(a=>+a.family_id===+m.family_id&&!a.ends_at).map(a=>(db.members||[]).find(x=>+x.id===+a.member_id)).filter(x=>x&&x.active!==false);
   const unique=[...new Map(rows.map(x=>[+x.id,x])).values()].sort((a,b)=>memberName(a.id).localeCompare(memberName(b.id),'fr'));
   const attendance=new Map((db.attendance||[]).filter(a=>+a.meeting_id===+id).map(a=>[+a.member_id,a]));
   const section=document.createElement('section');section.className='report-section v284-attendance';section.innerHTML='<div class="v284-att-head"><div><p class="eyebrow">PRÉSENCES</p><h3>Qui était présent ?</h3><p class="muted">Cochez directement les personnes présentes.</p></div><span class="pill" id="v284PresentCount">0 présent</span></div><div class="v284-member-grid">'+unique.map(x=>{const a=attendance.get(+x.id);return '<label class="v284-member"><input type="checkbox" class="v284-att-check" data-member-id="'+x.id+'" '+(a?.present?'checked':'')+'><span>'+h(memberName(x.id))+'</span></label>'}).join('')+'</div>';
   const context=sheet.querySelector('.report-section');if(context)context.after(section);else sheet.appendChild(section);
   const update=()=>{const n=section.querySelectorAll('.v284-att-check:checked').length;section.querySelector('#v284PresentCount').textContent=n+' présent'+(n>1?'s':'')};
   section.addEventListener('change',update);update();
 };
 const oldSave=window.saveReporting;
 window.saveReporting=async function(id){
   const m=(db.meetings||[]).find(x=>+x.id===+id),checks=[...document.querySelectorAll('.v284-att-check')];
   const captured=checks.map(x=>({member_id:+x.dataset.memberId,present:x.checked}));
   await oldSave(id);
   if(!m||!captured.length)return;
   try{
     for(const row of captured){
       const existing=await sb.from('attendance').select('id').eq('meeting_id',id).eq('member_id',row.member_id).maybeSingle();
       if(existing.error)throw existing.error;
       const payload={meeting_id:id,family_id:m.family_id,member_id:row.member_id,present:row.present,arrival_time:null,arrival_unknown:false,marked_by:session?.user?.id||null,marked_at:new Date().toISOString(),entry_mode:'manual',is_late:false};
       const q=existing.data?await sb.from('attendance').update(payload).eq('id',existing.data.id):await sb.from('attendance').insert(payload);
       if(q.error)throw q.error;
     }
     await loadData();render();
   }catch(e){console.error('[FI v284] attendance save',e);alert('Le reporting a été enregistré, mais les présences n’ont pas pu être sauvegardées : '+(e.message||'erreur'))}
 };

 // One-off / other meeting creation, one meeting row per selected FI for reporting.
 window.openExtraMeetingCreate=function(){
   if(!dir())return alert('Cette action est réservée à la Direction.');
   const fam=(db.families||[]).filter(f=>(f.status||'Active')==='Active');
   modal.innerHTML='<div class="modal-card wide v284-extra-modal"><button class="close" onclick="closeModal()">×</button><p class="eyebrow">PLANNING · RENCONTRE PONCTUELLE</p><h2>Ajouter une rencontre</h2><div class="v284-extra-form"><label>Nom de la rencontre<input id="v284ExtraTitle" placeholder="Ex. Rencontre spéciale, temps de prière…"></label><label>Type de rencontre<input id="v284ExtraKind" placeholder="Ex. Rencontre exceptionnelle, formation, réunion…"></label><label>Date<input id="v284ExtraDate" type="date"></label><div class="v284-extra-times"><label>Début<input id="v284ExtraStart" type="time"></label><label>Fin<input id="v284ExtraEnd" type="time"></label></div><label>Thème / objet<input id="v284ExtraTheme" placeholder="Thème ou objet de la rencontre"></label><label>Précisions<textarea id="v284ExtraNotes" rows="2"></textarea></label><div><div class="v284-extra-head"><b>FI concernées</b><span class="muted">Cochez les FI qui auront leur propre reporting.</span></div><div class="v284-family-grid">'+fam.map(f=>'<label><input type="checkbox" name="v284ExtraFamily" value="'+f.id+'" checked> '+h(f.name)+'</label>').join('')+'</div></div><div class="v284-extra-footer"><button class="ghost" onclick="closeModal()">Annuler</button><button class="primary" onclick="window.saveExtraMeeting()">Créer la rencontre</button></div></div></div>';
   modal.classList.remove('hidden');
 };
 window.saveExtraMeeting=async function(){
   const title=document.getElementById('v284ExtraTitle').value.trim(),kind=document.getElementById('v284ExtraKind').value.trim()||'Autre rencontre',date=document.getElementById('v284ExtraDate').value,start=document.getElementById('v284ExtraStart').value,end=document.getElementById('v284ExtraEnd').value,theme=document.getElementById('v284ExtraTheme').value.trim(),notes=document.getElementById('v284ExtraNotes').value.trim(),ids=[...document.querySelectorAll('input[name="v284ExtraFamily"]:checked')].map(x=>+x.value);
   if(!title||!date||!ids.length)return alert('Indiquez un nom, une date et au moins une FI.');
   if(start&&end&&end<start)return alert('L’heure de fin doit être après l’heure de début.');
   const rows=ids.map(fid=>({title,meeting_kind:kind,scheduled_date:date,original_scheduled_date:date,planned_start:start?new Date(date+'T'+start+':00').toISOString():null,planned_end:end?new Date(date+'T'+end+':00').toISOString():null,family_id:fid,status:'scheduled',theme:theme||null,theme_description:notes||null,reporting_required:true,is_online:false,location:null}));
   const q=await sb.from('meetings').insert(rows);if(q.error)return alert(typeof frenchError==='function'?frenchError(q.error):q.error.message);
   closeModal();await loadData();go('Planning');
 };

 // Calendar: hide programme/exceptional legend keys; keep their events and add an extra-meeting action.
 const previousPlanning=window.planning;
 window.planning=function(){
   const html=previousPlanning();
   const wrap=document.createElement('div');wrap.innerHTML=html;
   const legend=wrap.querySelector('.legend');if(legend){legend.innerHTML='<span class="leg fi">FI</span><span class="leg fij">FIJ</span><span class="leg pause">Pause</span>'}
   // Rebuild pause markers only on the usual meeting weekdays, once per date.
   const cells=[...wrap.querySelectorAll('.calendar .cal-cell')];
   const first=new Date(calDate.getFullYear(),calDate.getMonth(),1),gridStart=new Date(first);
   gridStart.setDate(1-((first.getDay()+6)%7));
   cells.forEach((cell,index)=>{
     cell.querySelectorAll('.ev-pause').forEach(x=>x.remove());
     const d=new Date(gridStart);d.setDate(gridStart.getDate()+index);const iso=dateISO(d);
     const scheduledTypes=new Set();
     (db.templates||[]).filter(t=>t.active).forEach(t=>{
       const v=activeVersion(t,iso);if(!v||v.weekday==null||d.getDay()!==(v.weekday%7))return;
       if((db.pauses||[]).some(p=>p.active!==false&&p.starts_on<=iso&&p.ends_on>=iso&&(p.scope==='BOTH'||p.scope===t.family_type)))scheduledTypes.add(t.family_type);
     });
     if(scheduledTypes.size){const marker=document.createElement('div');marker.className='cal-event ev-pause';marker.textContent='Pause';cell.appendChild(marker)}
   });
   const toolbar=wrap.querySelector('.calendar-shell .toolbar');
   if(toolbar){const btn=document.createElement('button');btn.className='primary v284-add-meeting';btn.textContent='＋ Ajouter une rencontre';btn.setAttribute('onclick','openExtraMeetingCreate()');toolbar.appendChild(btn)}
   return wrap.innerHTML;
 };

 // Unified visual system inspired by the Thursday reporting form.
 const style=document.createElement('style');style.textContent=`
 :root{--fi-ui-ink:#172033;--fi-ui-muted:#697386;--fi-ui-line:#e4e8ef;--fi-ui-surface:#fff;--fi-ui-soft:#f7f8fb}
 #workspace #app,#workspace #app *,.modal-card,.modal-card *{font-family:Inter,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}
 #workspace #app h1,#workspace #app h2,#workspace #app h3,.modal-card h1,.modal-card h2,.modal-card h3{font-family:Georgia,"Times New Roman",serif;font-weight:500;letter-spacing:-.02em;color:var(--fi-ui-ink)}
 #workspace #app .card,#workspace #app .page-card,.modal-card{border:1px solid var(--fi-ui-line);border-radius:13px;box-shadow:none;background:var(--fi-ui-surface)}
 #workspace #app .card{padding:16px;margin-bottom:12px}
 #workspace #app label,.modal-card label{font-size:13px;font-weight:650;color:var(--fi-ui-ink);min-width:0}
 #workspace #app input:not([type=checkbox]):not([type=radio]):not([type=range]),#workspace #app select,#workspace #app textarea,.modal-card input:not([type=checkbox]):not([type=radio]):not([type=range]),.modal-card select,.modal-card textarea{font:inherit;font-size:14px;min-height:43px;border:1px solid #dce1e9;border-radius:9px;background:#fbfcfe;padding:10px 12px;color:var(--fi-ui-ink);width:100%;min-width:0}
 #workspace #app textarea,.modal-card textarea{min-height:82px;resize:vertical}
 #workspace #app button,.modal-card button{border-radius:9px;font:inherit;transition:background .15s ease,border-color .15s ease}
 #workspace #app .primary,.modal-card .primary{min-height:42px;padding:10px 16px;font-weight:650}
 #workspace #app .ghost,.modal-card .ghost{min-height:39px;padding:9px 13px}
 #workspace #app .muted,.modal-card .muted{color:var(--fi-ui-muted);line-height:1.5}
 #workspace #app .report-section,.modal-card .report-section{border:0;border-top:1px solid var(--fi-ui-line);border-radius:0;background:transparent;padding:14px 0;margin:12px 0}
 .v284-report-toolbar{display:flex;align-items:end;justify-content:space-between;gap:14px;flex-wrap:wrap}.v284-report-toolbar label{width:min(220px,100%);display:grid;gap:5px}
 .v284-date{width:100%;display:flex;justify-content:space-between;align-items:center;gap:14px;text-align:left;background:#fff;border:0;border-bottom:1px solid var(--fi-ui-line);padding:14px 4px;color:var(--fi-ui-ink)}
 .v284-date>span:first-child{display:grid;gap:4px}.v284-date small{font-size:12px;color:var(--fi-ui-muted)}
 .v284-counts{display:flex;align-items:center;gap:10px;font-size:12px;white-space:nowrap}.v284-counts b{color:#16834b}.v284-counts i{font-style:normal;color:var(--fi-ui-muted)}
 .v284-firow{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 0;border-bottom:1px solid var(--fi-ui-line)}.v284-firow>div:first-child{display:grid;gap:4px}.v284-firow span{font-size:13px;color:var(--fi-ui-muted)}.v284-actions{flex-shrink:0}
 .v284-att-head{display:flex;justify-content:space-between;align-items:center;gap:10px}.v284-att-head h3{margin:0}.v284-member-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px;margin-top:12px}
 .v284-member{display:flex!important;align-items:center;gap:7px;padding:8px 9px;border:1px solid var(--fi-ui-line);border-radius:8px;background:#fbfcfe;font-weight:500!important;min-width:0}.v284-member input{width:16px;height:16px;flex:0 0 16px;margin:0;accent-color:#081d66}.v284-member span{font-size:12px;line-height:1.25;overflow-wrap:anywhere}
 .v284-extra-form{display:grid;gap:13px;margin-top:16px}.v284-extra-form>label,.v284-extra-times label{display:grid;gap:5px}.v284-extra-times{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.v284-extra-head{display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:8px}.v284-family-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px}.v284-family-grid label{display:flex!important;align-items:center;gap:7px;border:1px solid var(--fi-ui-line);border-radius:8px;padding:8px;font-weight:500!important}.v284-family-grid input{margin:0;accent-color:#081d66}.v284-extra-footer{display:flex;justify-content:flex-end;gap:8px;margin-top:8px}
 .v284-add-meeting{margin-left:auto}
 @media(max-width:700px){.v284-member-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.v284-family-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.v284-extra-times{grid-template-columns:1fr}.v284-firow{align-items:flex-start}.v284-actions{align-self:center}.v284-counts{gap:6px;flex-wrap:wrap;justify-content:flex-end}.v284-date{align-items:flex-start}.v284-add-meeting{width:100%;margin-left:0}.v284-report-toolbar{align-items:stretch;flex-direction:column}.v284-report-toolbar label{width:100%}}
 @media(max-width:420px){.v284-member-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}.v284-member{padding:7px}.v284-member span{font-size:11px}.v284-family-grid{grid-template-columns:1fr}.v284-extra-footer>*{flex:1}}
 `;
 document.head.appendChild(style);
 console.log('[FI] Unified UI/reporting/calendar v284 loaded');
})();