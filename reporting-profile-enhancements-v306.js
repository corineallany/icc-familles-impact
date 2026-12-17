/* FI Le Mans — suivis inline, rappels individuels et édition des fiches */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const e=v=>esc(v??'');
const famMembers=fid=>[...new Map((db.assignments||[]).filter(a=>+a.family_id===+fid&&!a.ends_at).map(a=>(db.members||[]).find(m=>+m.id===+a.member_id)).filter(m=>m&&m.active!==false).map(m=>[+m.id,m])).values()].sort((a,b)=>memberName(a.id).localeCompare(memberName(b.id),'fr'));
function followupHtml(id){
 const m=db.meetings.find(x=>+x.id===+id);if(!m)return '';
 const old=(db.followups||[]).filter(x=>+x.meeting_id===+id&&x.category==='Reporting'&&x.reported_by);
 const chosen=new Set(old.map(x=>+x.member_id)),due=old.find(x=>x.next_action_at)?.next_action_at;
 return '<div id="fiFollowupDetailsV306" class="fi-followup-inline" '+(old.length?'':'hidden')+'><label>Personne(s) concernée(s)</label><div class="fi-followup-members">'+
 famMembers(m.family_id).map(x=>'<label><input type="checkbox" class="fi-followup-member" value="'+x.id+'" '+(chosen.has(+x.id)?'checked':'')+'><span>'+e(memberName(x.id))+'</span></label>').join('')+
 '</div><label>Objet du suivi / action à effectuer<textarea id="repFollowupDetailsV306" rows="3" placeholder="Décrivez le point à suivre et l’action attendue…">'+e(old[0]?.details||'')+'</textarea></label><label>Échéance souhaitée <span class="muted">(facultatif)</span><input id="repFollowupDueV306" type="date" value="'+(due?new Date(due).toLocaleDateString('en-CA'):'')+'"></label></div>';
}
window.toggleReportingFollowupV306=function(){const b=$('fiFollowupDetailsV306');if(b)b.hidden=!$('repFollowup')?.checked};
const openReportBase=window.openReporting;
if(typeof openReportBase==='function')window.openReporting=async function(id,target=null){
 await openReportBase.call(this,id,target);
 const inp=$('fiThemeDetails');
 if(inp&&inp.tagName==='INPUT'){const ta=document.createElement('textarea');ta.id=inp.id;ta.rows=3;ta.value=inp.value;ta.placeholder='Précisions, contexte, points à aborder…';inp.replaceWith(ta)}
 const check=$('repFollowup');
 if(check){check.onchange=window.toggleReportingFollowupV306;const label=check.closest('label');if(label&&!$('fiFollowupDetailsV306'))label.insertAdjacentHTML('afterend',followupHtml(id));window.toggleReportingFollowupV306()}
 const st=$('fi-form-v306-style')||document.createElement('style');st.id='fi-form-v306-style';
 st.textContent='.modal-card textarea{width:100%;min-height:84px;resize:vertical;line-height:1.45;box-sizing:border-box}.fi-report-new .fi-form-section textarea{width:100%;min-height:76px;resize:vertical;line-height:1.45;box-sizing:border-box}.fi-report-new #fiThemeDetails{min-height:100px}.fi-followup-inline{margin:8px 0 0;padding:10px 0 2px;border-top:1px solid #e8ebf0}.fi-followup-inline[hidden]{display:none}.fi-followup-inline>label{display:block;margin:9px 0 5px!important;font-weight:600}.fi-followup-members{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px 12px}.fi-followup-members label{display:flex!important;align-items:center;gap:7px;margin:0!important;padding:5px 7px;background:#f7f8fa;border-radius:8px;font-weight:400!important}.fi-followup-members span{font-size:13px}.fi-followup-inline textarea{width:100%;min-height:76px}.fi-followup-inline input[type=date]{max-width:220px}.fi-edit-form-v306{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px 14px}.fi-edit-form-v306 label{display:block;margin:3px 0;font-weight:600}.fi-edit-form-v306 input,.fi-edit-form-v306 select,.fi-edit-form-v306 textarea{width:100%;box-sizing:border-box;margin-top:4px}.fi-edit-form-v306 .wide{grid-column:1/-1}.fi-edit-form-v306 textarea{min-height:88px;resize:vertical;line-height:1.45}.fi-edit-form-v306 .inline{display:flex;align-items:center;gap:8px}.fi-edit-form-v306 .inline input{width:auto}.fi-edit-actions-v306{display:flex;justify-content:flex-end;gap:8px;margin-top:14px;padding-top:12px;border-top:1px solid #e8ebf0}.fi-days-v306 .day{display:grid;grid-template-columns:1.2fr 1fr 1fr auto;gap:8px;align-items:end;padding:7px 0;border-bottom:1px solid #edf0f4}.fi-family-grid-v306{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px 10px}.fi-family-grid-v306 label{display:flex;align-items:center;gap:6px;font-weight:400}.fi-family-grid-v306 input{width:auto;margin:0}@media(max-width:620px){.fi-followup-members,.fi-family-grid-v306{grid-template-columns:repeat(2,minmax(0,1fr))}.fi-edit-form-v306{grid-template-columns:1fr}.fi-edit-form-v306 .wide{grid-column:auto}.fi-days-v306 .day{grid-template-columns:1fr 1fr}}';
 if(!st.parentNode)document.head.appendChild(st);
};
const saveReportBase=window.saveReporting;
if(typeof saveReportBase==='function')window.saveReporting=async function(id){
 const on=!!$('repFollowup')?.checked,ids=[...document.querySelectorAll('.fi-followup-member:checked')].map(x=>+x.value),details=$('repFollowupDetailsV306')?.value.trim()||'',due=$('repFollowupDueV306')?.value||'';
 if(on&&(!ids.length||!details)){alert('Pour créer un suivi, sélectionnez au moins une personne et précisez l’action à effectuer.');return}
 const before=db.reports.find(x=>+x.meeting_id===+id);
 await saveReportBase.call(this,id);
 const after=db.reports.find(x=>+x.meeting_id===+id);
 if(!after||(before&&after.updated_at===before.updated_at))return;
 const next=due?new Date(due+'T09:00:00').toISOString():null;
 const rows=on?ids.map(member_id=>({member_id,details,next_action_at:next})):[];
 const q=await sb.rpc('create_reporting_followups',{p_meeting_id:+id,p_rows:rows});
 if(q.error){alert('Reporting enregistré, mais le suivi n’a pas pu être enregistré : '+q.error.message);return}
 await loadData();render();
};
const readBase=window.openReportingReadV207;
if(typeof readBase==='function')window.openReportingReadV207=async function(id){
 await readBase.call(this,id);
 const rows=(db.followups||[]).filter(x=>+x.meeting_id===+id&&x.category==='Reporting');if(!rows.length)return;
 const p=[...modal.querySelectorAll('.report-section p')].find(x=>x.textContent.includes('Suivi particulier'));
 if(p)p.closest('.report-section')?.insertAdjacentHTML('afterend','<div class="report-section"><h3>Suivi particulier</h3>'+rows.map(x=>'<div class="family-row"><div><b>'+e(memberName(x.member_id))+'</b><div class="muted">'+e(x.details||'')+'</div></div>'+(x.next_action_at?'<small>Échéance : '+new Date(x.next_action_at).toLocaleDateString('fr-FR')+'</small>':'')+'</div>').join('')+'</div>');
};

/* Édition directe des fiches Rencontre et Programme, avec une présentation compacte. */
function addEdit(kind,id){
 if(!isDirection())return;
 const actions=modal.querySelector('.row-actions');if(!actions||actions.querySelector('.fi-edit-v306'))return;
 const b=document.createElement('button');b.type='button';b.className='ghost fi-edit-v306';b.textContent='Modifier';
 b.onclick=()=>kind==='meeting'?window.editMeetingV306(id):window.editProgramV306(id);actions.insertBefore(b,actions.firstChild);
}
const meetingBase=window.openMeeting;
if(typeof meetingBase==='function')window.openMeeting=function(id){const r=meetingBase.call(this,id);addEdit('meeting',id);return r};
const programBase=window.openProgram;
if(typeof programBase==='function')window.openProgram=function(id){const r=programBase.call(this,id);addEdit('program',id);return r};
const tm=v=>v?new Date(v).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'}):'';
const dv=v=>String(v||'').slice(0,10);
window.editMeetingV306=function(id){
 if(!isDirection())return alert('Modification réservée à la Direction.');
 const m=db.meetings.find(x=>+x.id===+id);if(!m)return;
 modal.innerHTML='<div class="modal-card wide"><button class="close" onclick="closeModal()">×</button><p class="eyebrow">MODIFIER LA RENCONTRE</p><h2>'+e(m.title)+'</h2><div class="fi-edit-form-v306">'+
 '<label>Titre<input id="emTitleV306" value="'+e(m.title)+'"></label><label>FI / FIJ<select id="emFamilyV306">'+db.families.filter(f=>f.status!=='Fermée').map(f=>'<option value="'+f.id+'" '+(+f.id===+m.family_id?'selected':'')+'>'+e(f.name)+'</option>').join('')+'</select></label>'+
 '<label>Date<input id="emDateV306" type="date" value="'+dv(m.scheduled_date)+'"></label><div class="form-row"><label>Début<input id="emStartV306" type="time" value="'+tm(m.planned_start)+'"></label><label>Fin<input id="emEndV306" type="time" value="'+tm(m.planned_end)+'"></label></div>'+
 '<label>Thème<input id="emThemeV306" value="'+e(m.theme||'')+'"></label><label class="wide">Précisions / contenu<textarea id="emDetailsV306" rows="4">'+e(m.theme_description||'')+'</textarea></label>'+
 '<label class="inline"><input id="emOnlineV306" type="checkbox" '+(m.is_online?'checked':'')+'> Rencontre en ligne</label><label id="emLocLabelV306">Lieu<input id="emLocV306" value="'+e(m.location||'')+'"></label><label id="emUrlLabelV306" class="wide">Lien<input id="emUrlV306" type="url" value="'+e(m.online_url||'')+'"></label>'+
 '<label class="inline wide"><input id="emReportV306" type="checkbox" '+(m.reporting_required!==false?'checked':'')+'> Reporting requis</label></div><div class="fi-edit-actions-v306"><button class="ghost" onclick="openMeeting('+id+')">Annuler</button><button class="primary" onclick="saveMeetingV306('+id+')">Enregistrer</button></div></div>';
 const sync=()=>{$('emLocLabelV306').hidden=$('emOnlineV306').checked;$('emUrlLabelV306').hidden=!$('emOnlineV306').checked};$('emOnlineV306').onchange=sync;sync();modal.classList.remove('hidden');
};
window.saveMeetingV306=async function(id){
 const date=$('emDateV306').value,start=$('emStartV306').value,end=$('emEndV306').value,online=$('emOnlineV306').checked;
 if(!$('emTitleV306').value.trim()||!date)return alert('Le titre et la date sont obligatoires.');
 if(start&&end&&end<start)return alert('L’heure de fin doit être après l’heure de début.');
 const stamp=t=>t?new Date(date+'T'+t+':00').toISOString():null;
 const q=await sb.from('meetings').update({title:$('emTitleV306').value.trim(),family_id:+$('emFamilyV306').value,scheduled_date:date,planned_start:stamp(start),planned_end:stamp(end),theme:$('emThemeV306').value.trim()||null,theme_description:$('emDetailsV306').value.trim()||null,is_online:online,location:online?null:$('emLocV306').value.trim()||null,online_url:online?$('emUrlV306').value.trim()||null:null,reporting_required:$('emReportV306').checked}).eq('id',id);
 if(q.error)return alert(q.error.message);await loadData();openMeeting(id);
};

function daysFor(p){return (db.programDays||[]).filter(x=>+x.program_id===+p.id).sort((a,b)=>String(a.program_date).localeCompare(String(b.program_date)))}
window.addProgramDayEditV306=function(date='',start='',end='',id=''){
 const box=$('epDaysV306');if(!box)return;const row=document.createElement('div');row.className='day';row.dataset.id=id;
 row.innerHTML='<label>Date<input type="date" class="epDateV306" value="'+e(date)+'"></label><label>Début<input type="time" class="epStartV306" value="'+e(start)+'"></label><label>Fin<input type="time" class="epEndV306" value="'+e(end)+'"></label><button type="button" class="ghost danger" onclick="this.parentNode.remove()">×</button>';box.appendChild(row);
};
window.editProgramV306=function(id){
 if(!isDirection())return alert('Modification réservée à la Direction.');
 const p=db.programs.find(x=>+x.id===+id);if(!p)return;
 const days=daysFor(p),targets=new Set((db.targets||[]).filter(x=>+x.program_id===+id).map(x=>+x.family_id)),selected=['SELECTED','SELECTED_FAMILIES'].includes(p.target_scope);
 modal.innerHTML='<div class="modal-card wide"><button class="close" onclick="closeModal()">×</button><p class="eyebrow">MODIFIER LE PROGRAMME</p><h2>'+e(p.title)+'</h2><div class="fi-edit-form-v306">'+
 '<label>Titre<input id="epTitleV306" value="'+e(p.title)+'"></label><label>Type<select id="epKindV306">'+[...new Set([p.kind,'Programme','Programme de prière','Événement','Formation','Réunion'])].filter(Boolean).map(x=>'<option '+(x===p.kind?'selected':'')+'>'+e(x)+'</option>').join('')+'</select></label>'+
 '<label>Thème<input id="epThemeV306" value="'+e(p.theme||'')+'"></label><label>Public<input id="epAudienceV306" value="'+e(p.audience||'Tous')+'"></label>'+
 '<label class="wide">Précisions / contenu<textarea id="epDetailsV306" rows="4">'+e(p.theme_description||p.notes||'')+'</textarea></label>'+
 '<label class="inline"><input id="epOnlineV306" type="checkbox" '+(p.is_online?'checked':'')+'> Programme en ligne</label><label id="epLocLabelV306">Lieu<input id="epLocV306" value="'+e(p.location||'')+'"></label><label id="epUrlLabelV306" class="wide">Lien<input id="epUrlV306" type="url" value="'+e(p.online_url||'')+'"></label>'+
 '<label class="inline"><input id="epDirectionV306" type="checkbox" '+(p.direction_only?'checked':'')+'> Direction uniquement</label><label class="inline"><input id="epLeadersV306" type="checkbox" '+(p.leaders_only?'checked':'')+'> Pilotes + Copilotes uniquement</label>'+
 '<div id="epScopeV306" class="wide" '+(p.direction_only||p.leaders_only?'hidden':'')+'><b>Familles participantes</b><div class="fi-family-grid-v306">'+db.families.filter(f=>f.status!=='Fermée').map(f=>'<label><input type="checkbox" class="epFamilyV306" value="'+f.id+'" '+((selected?targets.has(+f.id):((f.family_type==='FI'&&p.include_fi)||(f.family_type==='FIJ'&&p.include_fij)))?'checked':'')+'>'+e(f.name)+'</label>').join('')+'</div></div>'+
 '<div class="wide"><b>Dates & horaires</b><div id="epDaysV306" class="fi-days-v306"></div><button type="button" class="ghost" onclick="addProgramDayEditV306()">＋ Ajouter une date</button></div></div>'+
 '<div class="fi-edit-actions-v306"><button class="ghost" onclick="openProgram('+id+')">Annuler</button><button class="primary" onclick="saveProgramV306('+id+')">Enregistrer</button></div></div>';
 (days.length?days:[{program_date:p.scheduled_date}]).forEach(d=>addProgramDayEditV306(d.program_date,d.starts_at?.slice(0,5)||'',d.ends_at?.slice(0,5)||'',d.id||''));
 const sync=()=>{$('epLocLabelV306').hidden=$('epOnlineV306').checked;$('epUrlLabelV306').hidden=!$('epOnlineV306').checked;$('epScopeV306').hidden=$('epDirectionV306').checked||$('epLeadersV306').checked};
 $('epOnlineV306').onchange=sync;$('epDirectionV306').onchange=sync;$('epLeadersV306').onchange=sync;sync();modal.classList.remove('hidden');
};
window.saveProgramV306=async function(id){
 const p=db.programs.find(x=>+x.id===+id);if(!p)return;
 const rows=[...document.querySelectorAll('#epDaysV306 .day')].map(row=>({id:row.dataset.id?+row.dataset.id:null,date:row.querySelector('.epDateV306').value,start:row.querySelector('.epStartV306').value||null,end:row.querySelector('.epEndV306').value||null}));
 if(!$('epTitleV306').value.trim()||!rows.length||rows.some(x=>!x.date))return alert('Le titre et au moins une date valide sont obligatoires.');
 rows.sort((a,b)=>a.date.localeCompare(b.date));
 const direction=$('epDirectionV306').checked,leaders=$('epLeadersV306').checked,ids=[...document.querySelectorAll('.epFamilyV306:checked')].map(x=>+x.value);
 if(!direction&&!leaders&&!ids.length)return alert('Sélectionnez au moins une FI/FIJ.');
 const chosen=db.families.filter(f=>ids.includes(+f.id)),online=$('epOnlineV306').checked;
 const payload={title:$('epTitleV306').value.trim(),kind:$('epKindV306').value,theme:$('epThemeV306').value.trim()||null,theme_description:$('epDetailsV306').value.trim()||null,notes:$('epDetailsV306').value.trim()||null,audience:$('epAudienceV306').value.trim()||'Tous',scheduled_date:rows[0].date,end_date:rows[rows.length-1].date,is_online:online,location:online?null:$('epLocV306').value.trim()||null,online_url:online?$('epUrlV306').value.trim()||null:null,direction_only:direction,leaders_only:!direction&&leaders,target_scope:!direction&&!leaders?'SELECTED':'ALL_FAMILIES',include_fi:direction||leaders||chosen.some(f=>f.family_type==='FI'),include_fij:direction||leaders||chosen.some(f=>f.family_type==='FIJ')};
 const up=await sb.from('programs').update(payload).eq('id',id);if(up.error)return alert(up.error.message);
 const old=daysFor(p),keep=new Set(rows.filter(x=>x.id).map(x=>x.id));
 for(const d of old.filter(x=>!keep.has(+x.id))){if((db.attendance||[]).some(a=>+a.program_day_id===+d.id))return alert('Cette journée contient déjà des présences et ne peut pas être supprimée.');const del=await sb.from('program_days').delete().eq('id',d.id);if(del.error)return alert(del.error.message)}
 for(const d of rows){const data={program_id:id,program_date:d.date,starts_at:d.start,ends_at:d.end},q=d.id?await sb.from('program_days').update(data).eq('id',d.id):await sb.from('program_days').insert(data);if(q.error)return alert(q.error.message)}
 const del=await sb.from('program_family_targets').delete().eq('program_id',id);if(del.error)return alert(del.error.message);
 if(!direction&&!leaders){const add=await sb.from('program_family_targets').insert(ids.map(family_id=>({program_id:id,family_id})));if(add.error)return alert(add.error.message)}
 await loadData();openProgram(id);
};

/* Une occurrence passée ne doit jamais être présentée comme « À venir ». */
const occurrenceBase=window.openOccurrenceBy;
if(typeof occurrenceBase==='function')window.openOccurrenceBy=function(templateId,date){
 const r=occurrenceBase.call(this,templateId,date),pill=modal.querySelector('.report-hero .pill');
 if(pill){const today=dateISO(new Date());pill.textContent=date<today?'Passée':date===today?'Aujourd’hui':'À venir'}
 if(isDirection()&&typeof editGlobalOccurrenceV199==='function'){
  const actions=modal.querySelector('.row-actions');
  if(actions&&!actions.querySelector('.fi-edit-occurrence-v306')){const b=document.createElement('button');b.type='button';b.className='ghost fi-edit-occurrence-v306';b.textContent='Modifier';b.onclick=()=>editGlobalOccurrenceV199(templateId,date);actions.insertBefore(b,actions.firstChild)}
 }
 return r;
};

/* Délai de rappel propre à chaque compte, stocké dans notification_preferences. */
window.notifAllowed=function(key){const c=(notificationCatalogV4||[]).find(x=>x.key===key);return !c?.direction_only||isDirection()};
const choices=[[15,'15 minutes avant'],[30,'30 minutes avant'],[60,'1 heure avant'],[120,'2 heures avant'],[180,'3 heures avant'],[720,'12 heures avant'],[1440,'1 jour avant'],[2880,'2 jours avant'],[10080,'1 semaine avant']];
window.saveNotifTimingV306=async function(category,minutes){
 const id=profile?.member?.id;if(!id)return alert('Profil membre introuvable.');
 const old=(notificationPrefsV4||[]).find(x=>x.category===category)||{};
 const q=await sb.from('notification_preferences').upsert({member_id:id,category,push_enabled:old.push_enabled??true,in_app_enabled:old.in_app_enabled??true,email_enabled:old.email_enabled??false,scope:old.scope||'my_perimeter',meeting_reminder_minutes:category==='meeting.reminder_1d'?+minutes:(old.meeting_reminder_minutes??1440),program_reminder_minutes:category==='program.reminder'?+minutes:(old.program_reminder_minutes??1440),updated_at:new Date().toISOString()},{onConflict:'member_id,category'});
 if(q.error)return alert(q.error.message);await loadData();openMyProfileV4('notifications');
};
window.notificationPreferencesV4=function(){
 const groups={'Rencontres':[['meeting.reminder_1d','Rappel avant une rencontre']],'Programmes':[['program.reminder','Rappel avant un programme ou événement'],['program.changed','Programme ou événement modifié']],'Reporting':[['reporting.expected','Reporting attendu'],['reporting.reminder','Relance de Reporting reçue']],'Suivis':[['reporting.followup_required','Reporting avec nécessité de suivi'],['followup.changed','Suivi attribué, modifié ou clôturé']],'Prière':[['prayer.changed','Programme / Reporting de prière']],'Membres':[['member.changed','Mouvement ou changement important d’un membre']],'Administration':[['admin.access','Rôle, permission ou accès modifié']]};
 return '<div class="card"><h3>Mes notifications</h3><p class="muted">Choisissez les alertes et le délai auquel vous souhaitez être prévenu avant une rencontre ou un programme.</p>'+Object.entries(groups).map(([group,items])=>{
 const allowed=items.filter(([key])=>notifAllowed(key));if(!allowed.length)return '';
 return '<details class="notif-module" open><summary><b>'+group+'</b><span>'+allowed.length+' alerte(s)</span></summary>'+allowed.map(([key,label])=>{
 const p=(notificationPrefsV4||[]).find(x=>x.category===key)||{push_enabled:true,in_app_enabled:true},timing=key==='meeting.reminder_1d'||key==='program.reminder',mins=key==='meeting.reminder_1d'?(p.meeting_reminder_minutes??1440):(p.program_reminder_minutes??1440);
 return '<div class="notif-pref-row"><div><b>'+label+'</b>'+(timing?'<small>Le délai est personnel et s’applique aux rappels futurs.</small>':'')+'</div><label><input type="checkbox" '+(p.in_app_enabled?'checked':'')+' onchange="saveNotifPref(\''+key+'\',\'inapp\',this.checked)"> Dans l’app</label><label><input type="checkbox" '+(p.push_enabled?'checked':'')+' onchange="saveNotifPref(\''+key+'\',\'push\',this.checked)"> Push</label>'+(timing?'<label class="notif-timing-v306">Me prévenir <select onchange="saveNotifTimingV306(\''+key+'\',this.value)">'+choices.map(([v,l])=>'<option value="'+v+'" '+(+mins===v?'selected':'')+'>'+l+'</option>').join('')+'</select></label>':'')+'</div>';
 }).join('')+'</details>';
 }).join('')+'</div>';
};
const notifTargetBase=window.openNotificationTarget;
window.openNotificationTarget=function(n){if(n?.action_key==='open_program'&&n.target_id)return openProgram(+n.target_id);if(typeof notifTargetBase==='function')return notifTargetBase.call(this,n)};
const css=$('fi-notif-v306')||document.createElement('style');css.id='fi-notif-v306';css.textContent='.notif-timing-v306{display:flex!important;align-items:center;gap:7px;margin-left:auto}.notif-timing-v306 select{max-width:190px}@media(max-width:620px){.notif-timing-v306{width:100%;margin-left:0}.notif-timing-v306 select{flex:1;max-width:none}}';if(!css.parentNode)document.head.appendChild(css);
console.info('[FI] couche formulaire, suivi, rappels individuels et fiches modifiables v306.');
})();