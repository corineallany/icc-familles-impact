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

 window.reportingPrayerSummaryV207=function(meetingId,segs=[]){
   if(!Array.isArray(segs)||!segs.length)return '<div class="report-section"><p class="eyebrow">PRIÈRE</p><h3>Conducteurs de prière</h3><p class="muted">Aucune donnée de prière enregistrée pour cette rencontre.</p></div>';
   const group=(kind,label)=>{const rows=segs.filter(x=>x.segment_kind===kind);if(!rows.length)return '';const names=[...new Set(rows.filter(x=>x.member_id).map(x=>memberName(x.member_id)))];return '<div class="family-row"><div><b>'+label+'</b><div class="muted">'+(names.length?names.map(h).join(', '):'Personne non précisée')+'</div></div></div>'};
   const comment=segs.find(x=>x.observations)?.observations;
   return '<div class="report-section"><p class="eyebrow">PRIÈRE</p><h3>Conducteurs de prière</h3>'+group('FI_OUVERTURE','Prière de début')+group('FI_CLOTURE','Prière de fin')+(comment?'<p><b>Commentaire :</b> '+h(comment)+'</p>':'')+'</div>';
 };
 console.log('[FI] Reporting form refinement v282 loaded');
})();