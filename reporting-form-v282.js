/* FI Reporting form refinement v282 */
(function(){
 const h=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const oldOpen=window.openReporting;
 window.openReporting=async function(id,target=null){
   await oldOpen(id,target);
   const m=(db.meetings||[]).find(x=>+x.id===+id);if(!m)return;
   const sheet=(target||modal).querySelector('.reporting-sheet');if(!sheet)return;
   sheet.querySelectorAll('.report-section').forEach(sec=>{
     const label=sec.querySelector('.eyebrow')?.textContent?.trim().toUpperCase()||'';
     if(label==='TENUE DE LA RENCONTRE'||label==='DÉROULÉ'||label==='FORMATION À LA PRIÈRE'||label==='PRIÈRE')sec.remove();
   });
   const held=document.createElement('input');held.type='checkbox';held.id='repHeldYes';held.checked=true;held.hidden=true;sheet.appendChild(held);
   const breakdown=document.createElement('input');breakdown.type='checkbox';breakdown.id='repBreakdownEnabled';breakdown.checked=false;breakdown.hidden=true;sheet.appendChild(breakdown);
   ['repActualStart','repActualEnd'].forEach(id=>{const x=document.createElement('input');x.type='hidden';x.id=id;sheet.appendChild(x)});
   const previous=await getFIPrayerSegmentsV272(id);
   const memberOptions=()=>{
     let html=typeof prayerMemberOptions==='function'?prayerMemberOptions(m.family_id,null):'<option value="">Choisir une personne</option>';
     return html.replace('— Conducteur —','Choisir une personne');
   };
   const rows=()=>previous.map(x=>'<div class="v282-person"><select class="v282-person-select">'+memberOptions().replace('value="'+x.member_id+'"','value="'+x.member_id+'" selected')+'</select><select class="v282-prayer-kind"><option value="FI_OUVERTURE" '+(x.segment_kind==='FI_OUVERTURE'?'selected':'')+'>Début</option><option value="FI_CLOTURE" '+(x.segment_kind==='FI_CLOTURE'?'selected':'')+'>Fin</option></select><button type="button" class="ghost danger" onclick="this.parentElement.remove()">Retirer</button></div>').join('');
   const prayer=document.createElement('section');prayer.className='report-section v282-prayer';prayer.dataset.familyId=m.family_id;prayer.innerHTML='<p class="eyebrow">PRIÈRE</p><h3>Conducteurs de prière</h3><p class="muted">Ajoutez toutes les personnes ayant conduit un temps de prière. Précisez pour chacune s’il s’agissait du début ou de la fin.</p><div class="v282-people">'+(rows()||'<div class="v282-person"><select class="v282-person-select">'+memberOptions()+'</select><select class="v282-prayer-kind"><option value="FI_OUVERTURE">Début</option><option value="FI_CLOTURE">Fin</option></select><button type="button" class="ghost danger" onclick="this.parentElement.remove()">Retirer</button></div>')+'</div><button type="button" class="ghost" onclick="window.v282AddPrayerPerson(this)">＋ Ajouter une personne</button><label class="v282-global-comment">Commentaire<textarea class="v282-comment" rows="2" placeholder="Commentaire commun à tous les conducteurs de prière.">'+h(previous.find(x=>x.observations)?.observations||'')+'</textarea></label>';

   // Formulaire unifié : contexte modifiable + présences directement cochables.
   const context=sheet.querySelector('.report-section');
   if(context){
     context.classList.add('v282-context');
     context.innerHTML='<div class="v282-context-grid"><label>Thème<input id="v282Theme" value="'+h(m.theme||'')+'" placeholder="Thème de la rencontre"></label><label>Complément / précisions<input id="v282Details" value="'+h(m.theme_description||'')+'" placeholder="Complément au thème (facultatif)"></label><div class="v282-time-grid"><label>Heure de début<input id="v282Start" type="time" value="'+(m.planned_start?new Date(m.planned_start).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'}):'')+'"></label><label>Heure de fin<input id="v282End" type="time" value="'+(m.planned_end?new Date(m.planned_end).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'}):'')+'"></label></div><p class="v282-hint">Vous pouvez ajuster les horaires si nécessaire.</p></div>';
   }
   const oldAttendance=sheet.querySelector('.report-section-head')?.closest('.report-section');if(oldAttendance)oldAttendance.remove();
   const people=(db.assignments||[]).filter(a=>+a.family_id===+m.family_id&&!a.ends_at).map(a=>(db.members||[]).find(x=>+x.id===+a.member_id)).filter(x=>x&&x.active!==false);
   const members=[...new Map(people.map(x=>[+x.id,x])).values()].sort((a,b)=>memberName(a.id).localeCompare(memberName(b.id),'fr'));
   const att=new Map((db.attendance||[]).filter(a=>+a.meeting_id===+id).map(a=>[+a.member_id,a]));
   const attendance=document.createElement('section');attendance.className='report-section v282-attendance';
   attendance.innerHTML='<div class="v282-att-head"><b>Présences</b><span id="v282Count" class="muted"></span></div><div class="v282-member-grid">'+members.map(x=>'<label class="v282-member"><input type="checkbox" class="v282-check" data-member-id="'+x.id+'" '+(att.get(+x.id)?.present?'checked':'')+'><span>'+h(memberName(x.id))+'</span></label>').join('')+'</div>';
   (context||sheet.querySelector('.report-hero'))?.after(attendance);
   const updateCount=()=>{const n=attendance.querySelectorAll('.v282-check:checked').length;attendance.querySelector('#v282Count').textContent=n+' présent'+(n>1?'s':'')};
   attendance.addEventListener('change',updateCount);updateCount();
   const compact=document.createElement('style');compact.textContent='.reporting-sheet .report-section{border:0;border-top:1px solid #e8ebf0;border-radius:0;background:transparent;padding:10px 0;margin:8px 0}.reporting-sheet .report-section label{margin:5px 0}.reporting-sheet .report-section textarea{min-height:64px}.v282-context-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px 14px}.v282-context-grid label{display:block}.v282-time-grid{grid-column:1/-1;display:grid;grid-template-columns:1fr 1fr;gap:8px 14px}.v282-hint{grid-column:1/-1;margin:0;color:#778196;font-size:12px}.v282-att-head{display:flex;justify-content:space-between;align-items:center;margin-bottom:6px}.v282-member-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px 12px}.v282-member{display:flex!important;align-items:center;gap:7px;margin:0!important;padding:4px 0;font-weight:500!important;min-width:0}.v282-member input{width:15px;height:15px;flex:0 0 15px}.v282-member span{font-size:13px;overflow-wrap:anywhere}.reporting-sheet .report-savebar{margin-top:8px;padding:8px 0}@media(max-width:620px){.v282-context-grid{grid-template-columns:1fr}.v282-time-grid{grid-column:auto}.v282-member-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}';
   sheet.appendChild(compact);

   const conductor=sheet.querySelector('#repConductor')?.closest('.report-section');
   if(conductor)conductor.after(prayer);else sheet.querySelector('.report-hero')?.after(prayer);
   const style=document.createElement('style');style.textContent='.v282-prayer-group{padding:14px 0;border-top:1px solid var(--border,#e5e7eb);margin-top:12px}.v282-prayer-head{display:flex;align-items:center;justify-content:space-between;gap:12px}.v282-prayer-head h4{margin:0}.v282-person{display:flex;gap:8px;align-items:center;margin:9px 0}.v282-person select{flex:1;min-width:0}.v282-prayer-group textarea{width:100%;margin-top:6px}.v282-prayer-group label{display:block;margin-top:12px}@media(max-width:600px){.v282-prayer-head{align-items:flex-start;flex-direction:column}.v282-person{align-items:stretch}}';sheet.appendChild(style);
 };
 window.v282AddPrayerPerson=function(btn){
   const section=btn.closest('.v282-prayer'),fid=+section?.dataset.familyId;
   const options=typeof prayerMemberOptions==='function'?prayerMemberOptions(fid,null):'<option value="">Choisir une personne</option>';
   const row=document.createElement('div');row.className='v282-person';row.innerHTML='<select class="v282-person-select">'+options+'</select><select class="v282-prayer-kind"><option value="FI_OUVERTURE">Début</option><option value="FI_CLOTURE">Fin</option></select><button type="button" class="ghost danger" onclick="this.parentElement.remove()">Retirer</button>';section.querySelector('.v282-people').appendChild(row);
 };
 window.collectFIPrayerSegmentsV271=function(){
   const comment=document.querySelector('.v282-comment')?.value.trim()||null;
   return [...document.querySelectorAll('.v282-prayer .v282-person')].map(row=>({segment_kind:row.querySelector('.v282-prayer-kind')?.value||'FI_OUVERTURE',start_time:null,end_time:null,duration_minutes:0,member_id:row.querySelector('.v282-person-select')?.value?+row.querySelector('.v282-person-select').value:null,observed_level:null,appreciation:null,observations:comment})).filter(x=>x.member_id);
 };
 window.saveFIPrayerSegmentsV271=async function(mid,fid,date){
   const segs=window.collectFIPrayerSegmentsV271();
   const del=await sb.from('prayer_leadership_segments').delete().eq('meeting_id',mid).in('segment_kind',['FI_OUVERTURE','FI_CLOTURE']);if(del.error)throw del.error;
   if(!segs.length)return;
   const q=await sb.from('prayer_leadership_segments').insert(segs.map(x=>({...x,meeting_id:mid,family_id:fid,segment_date:date})));
   if(q.error)throw q.error;
 };


 const coreSaveReportingV282=window.saveReporting;
 window.saveReporting=async function(id){
   const theme=document.getElementById('v282Theme')?.value.trim()||null,details=document.getElementById('v282Details')?.value.trim()||null;
   const start=document.getElementById('v282Start')?.value||'',end=document.getElementById('v282End')?.value||'';
   const checks=[...document.querySelectorAll('.v282-check')].map(x=>({member_id:+x.dataset.memberId,present:x.checked}));
   const m=(db.meetings||[]).find(x=>+x.id===+id);
   if(start&&end&&end<start)return alert('L’heure de fin doit être après l’heure de début.');
   await coreSaveReportingV282(id);
   if(!m)return;
   const stamp=t=>t?new Date(m.scheduled_date+'T'+t+':00').toISOString():null;
   const meetingUpdate=await sb.from('meetings').update({theme,theme_description:details,planned_start:stamp(start),planned_end:stamp(end)}).eq('id',id);
   if(meetingUpdate.error){alert('Reporting enregistré, mais le thème ou les horaires n’ont pas pu être mis à jour : '+meetingUpdate.error.message);return}
   try{
     for(const row of checks){
       const existing=await sb.from('attendance').select('id').eq('meeting_id',id).eq('member_id',row.member_id).maybeSingle();
       if(existing.error)throw existing.error;
       const payload={meeting_id:id,family_id:m.family_id,member_id:row.member_id,present:row.present,arrival_time:null,arrival_unknown:false,marked_by:session?.user?.id||null,marked_at:new Date().toISOString(),entry_mode:'manual',is_late:false};
       const q=existing.data?await sb.from('attendance').update(payload).eq('id',existing.data.id):await sb.from('attendance').insert(payload);
       if(q.error)throw q.error;
     }
   }catch(e){alert('Reporting enregistré, mais les présences n’ont pas pu être sauvegardées : '+e.message)}
   await loadData();render();
 };


 const previousReadV282=window.openReportingReadV207;
 window.openReportingReadV207=async function(id){
   const result=await previousReadV282(id);
   const sheet=modal.querySelector('.reporting-sheet');if(!sheet)return result;
   sheet.querySelectorAll('.report-section').forEach(section=>{
     const t=(section.innerText||section.textContent||'').replace(/\\s+/g,' ').toLowerCase();
     if(t.includes('tenue de la rencontre')||t.includes('déroulé')||t.includes('répartition du temps')||t.includes('début réel')||t.includes('fin réelle'))section.remove();
   });
   sheet.querySelectorAll('button').forEach(button=>{if(/gérer les présences/i.test(button.textContent||''))button.remove()});
   return result;
 };

 window.reportingPrayerSummaryV207=function(meetingId,segs=[]){
   if(!Array.isArray(segs)||!segs.length)return '<div class="report-section"><p class="eyebrow">PRIÈRE</p><h3>Conducteurs de prière</h3><p class="muted">Aucune donnée de prière enregistrée pour cette rencontre.</p></div>';
   const group=(kind,label)=>{const rows=segs.filter(x=>x.segment_kind===kind);if(!rows.length)return '';const names=[...new Set(rows.filter(x=>x.member_id).map(x=>memberName(x.member_id)))];return '<div class="family-row"><div><b>'+label+'</b><div class="muted">'+(names.length?names.map(h).join(', '):'Personne non précisée')+'</div></div></div>'};
   const comment=segs.find(x=>x.observations)?.observations;
   return '<div class="report-section"><p class="eyebrow">PRIÈRE</p><h3>Conducteurs de prière</h3>'+group('FI_OUVERTURE','Prière de début')+group('FI_CLOTURE','Prière de fin')+(comment?'<p><b>Commentaire :</b> '+h(comment)+'</p>':'')+'</div>';
 };
 console.log('[FI] Reporting form refinement v282 loaded');
})();