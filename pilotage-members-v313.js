/* Pilotage des membres v313 — activité individuelle lisible sur une période */
(function(){
  const escP=s=>typeof esc==='function'?esc(s):String(s??'');
  function memberPeriodStats(id,start,end){
    const ms=(db.meetings||[]).filter(m=>m.scheduled_date>=start&&m.scheduled_date<=end&&m.scheduled_date<=dateISO(new Date())&&m.status!=='cancelled');
    const ids=new Set(ms.map(m=>+m.id));
    const attendance=(db.attendance||[]).filter(a=>ids.has(+a.meeting_id)&&+a.member_id===+id);
    const present=attendance.filter(a=>a.present);
    const expected=attendance.length;
    const contacts=(db.people||[]).filter(p=>+p.linked_member_id===+id);
    const visits=(db.visitLog||[]).filter(v=>contacts.some(p=>+p.id===+v.person_id)&&ids.has(+v.meeting_id));
    const reports=(db.reports||[]).filter(r=>ids.has(+r.meeting_id)&&+r.conductor_member_id===+id);
    const moves=(db.movements||[]).filter(x=>+x.member_id===+id&&x.starts_on>=start&&x.starts_on<=end);
    const training=(db.leadershipTraining||[]).filter(t=>+t.member_id===+id&&(t.created_at||t.starts_on||'').slice(0,10)>=start&&(t.created_at||t.starts_on||'').slice(0,10)<=end);
    const currentRoles=(allRoles||[]).filter(r=>+r.member_id===+id&&r.active!==false);
    return {meetings:ms.length,expected,present:present.length,rate:expected?Math.round(present.length/expected*100):0,visits:visits.length,families:new Set(visits.map(v=>+v.family_id)).size,conducted:reports.length,moves,training,currentRoles,visits,attendance};
  }
  window.openMemberPilotV313=function(id){
    const m=db.members.find(x=>+x.id===+id);if(!m)return;
    const [s,e]=typeof pilotRange==='function'?pilotRange():['1900-01-01','2999-12-31'];
    const p=memberPeriodStats(id,s,e);
    const contacts=(db.people||[]).filter(x=>+x.linked_member_id===+id);
    const visits=(db.visitLog||[]).filter(v=>contacts.some(x=>+x.id===+v.person_id)).filter(v=>{const mt=db.meetings.find(x=>+x.id===+v.meeting_id);return mt&&mt.scheduled_date>=s&&mt.scheduled_date<=e}).sort((a,b)=>(db.meetings.find(x=>+x.id===+b.meeting_id)?.scheduled_date||'').localeCompare(db.meetings.find(x=>+x.id===+a.meeting_id)?.scheduled_date||''));
    const led=(db.reports||[]).filter(r=>+r.conductor_member_id===+id).filter(r=>{const mt=db.meetings.find(x=>+x.id===+r.meeting_id);return mt&&mt.scheduled_date>=s&&mt.scheduled_date<=e});
    const roleLabel=r=>({pilote:'Pilote',copilote:'Copilote',equipier:'Équipier',responsable_fi:'Responsable FI',responsable_fij:'Responsable FIJ'}[r.role]||r.role);
    modal.innerHTML='<div class="modal-card wide fi-member-activity-v313"><button class="close" onclick="closeModal()">×</button><p class="eyebrow">ACTIVITÉ DU MEMBRE</p><h2>'+escP(memberName(id))+'</h2><p class="muted">'+s+' → '+e+'</p><div class="grid"><div class="card metric"><span>Présence</span><strong>'+p.present+'/'+p.expected+'</strong><small>'+p.rate+' % sur les présences enregistrées</small></div><div class="card metric"><span>Visites FI/FIJ</span><strong>'+p.visits+'</strong><small>'+p.families+' familles visitées</small></div><div class="card metric"><span>Rencontres conduites</span><strong>'+p.conducted+'</strong></div><div class="card metric"><span>Rencontres attendues</span><strong>'+p.meetings+'</strong></div></div><section class="fi-member-timeline-v313"><h3>Visites dans d’autres FI/FIJ</h3>'+(visits.map(v=>{const mt=db.meetings.find(x=>+x.id===+v.meeting_id);return '<div class="family-row"><div><b>'+escP(familyName(v.family_id))+'</b><small>'+escP(mt?.scheduled_date||'')+' · '+(v.visit_kind==='visitor'?'Visiteur':'Nouveau')+'</small></div></div>'}).join('')||'<p class="muted">Aucune visite enregistrée sur cette période.</p>')+'</section><section class="fi-member-timeline-v313"><h3>Rencontres conduites</h3>'+(led.map(r=>{const mt=db.meetings.find(x=>+x.id===+r.meeting_id);return '<div class="family-row"><div><b>'+escP(mt?.title||'Rencontre')+'</b><small>'+escP(mt?.scheduled_date||'')+' · '+escP(familyName(mt?.family_id))+'</small></div></div>'}).join('')||'<p class="muted">Aucune rencontre conduite sur cette période.</p>')+'</section><section class="fi-member-timeline-v313"><h3>Responsabilités et formation</h3><div class="family-row"><span>Rôle(s) actuel(s)</span><b>'+p.currentRoles.map(roleLabel).join(', ')+'</b></div>'+(p.training.map(t=>'<div class="family-row"><div><b>'+escP(t.target_role||t.training_type||'Formation leadership')+'</b><small>'+escP(t.status||'En formation')+'</small></div></div>').join('')||'<p class="muted">Aucune évolution de formation enregistrée sur la période.</p>')+'</section><section class="fi-member-timeline-v313"><h3>Changements de FI/FIJ</h3>'+(p.moves.map(x=>'<div class="family-row"><div><b>'+escP(familyName(x.from_family_id))+' → '+escP(familyName(x.to_family_id))+'</b><small>'+escP(x.starts_on)+' · '+escP(x.reason_code||'')+'</small></div><span>'+ (x.movement_type==='temporary_transfer'?'Temporaire':'Définitif')+'</span></div>').join('')||'<p class="muted">Aucun changement sur cette période.</p>')+'</section></div>';
    modal.classList.remove('hidden');
  };
  window.renderMemberPilotSectionV313=function(rows){
    const active=rows.filter(x=>x.m.active!==false);
    const visited=active.slice().sort((a,b)=>b.visits-a.visits||b.families-a.families);
    const assiduous=active.filter(x=>x.expected>0).slice().sort((a,b)=>b.rate-a.rate||b.present-a.present);
    const conduct=active.slice().sort((a,b)=>b.conduct-a.conduct);
    const person=(x,detail,value)=>'<button class="fi-pilot-person" onclick="openMemberPilotV313('+x.id+')"><span><b>'+escP(x.name)+'</b><small>'+escP(detail)+'</small></span><strong>'+escP(value)+'</strong></button>';
    return '<section class="fi-pilot-members-v313"><div class="fi-pilot-section-head"><div><p class="eyebrow">ANALYSE INDIVIDUELLE</p><h2>Activité des membres</h2><p class="muted">Classements complets et fiche chronologique par membre, sur la période choisie ci-dessus.</p></div><input id="fiPilotMemberSearchV313" type="search" placeholder="Rechercher un membre…" oninput="filterPilotMembersV313()"></div><div class="fi-pilot-member-grid"><div class="fi-pilot-rank"><h3>Visites dans d’autres FI/FIJ</h3>'+visited.map(x=>person(x,x.families+' FI/FIJ différentes · '+x.visits+' visites',x.visits)).join('')+'</div><div class="fi-pilot-rank"><h3>Assiduité</h3>'+assiduous.map(x=>person(x,x.present+' présence(s) sur '+x.expected+' enregistrées',x.rate+' %')).join('')+'</div><div class="fi-pilot-rank"><h3>Rencontres conduites</h3>'+conduct.map(x=>person(x,'Rencontres déclarées comme conduites',x.conduct)).join('')+'</div><div class="fi-pilot-rank"><h3>Tous les membres</h3><div id="fiPilotMemberListV313">'+active.map(x=>'<button class="fi-pilot-person" data-name="'+escP(x.name.toLowerCase())+'" onclick="openMemberPilotV313('+x.id+')"><span><b>'+escP(x.name)+'</b><small>'+escP(familyName(x.family||memberFamilyId(x.id)))+' · '+x.rate+' % de présence</small></span><span>Voir l’activité →</span></button>').join('')+'</div></div></div></section>';
  };
  window.filterPilotMembersV313=function(){const q=(document.getElementById('fiPilotMemberSearchV313')?.value||'').toLowerCase();document.querySelectorAll('#fiPilotMemberListV313 [data-name]').forEach(x=>x.hidden=!x.dataset.name.includes(q));};
})();
