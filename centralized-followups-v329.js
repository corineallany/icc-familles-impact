/* Suivi centralisé — Pilotage Direction */
(function(){
 const escV=s=>typeof esc==='function'?esc(s):String(s??'');
 const dateV=v=>{if(!v)return '—';const x=String(v).slice(0,10).split('-');return x.length===3?x[2]+'/'+x[1]+'/'+x[0]:String(v)};
 const statusV=['À suivre','En cours','Traité'];
 window.centralFollowupsFilterV329='active';
 window.renderCentralFollowupsV329=function(){
  const rows=(db.followups||[]).slice().sort((a,b)=>String(b.created_at||'').localeCompare(String(a.created_at||'')));
  const active=rows.filter(x=>!['Traité','Terminé','Clos','Clôturé'].includes(String(x.status||'').trim()));
  const done=rows.length-active.length;
  const filter=window.centralFollowupsFilterV329||'active';
  const visible=rows.filter(x=>filter==='all'||(filter==='active'?!['Traité','Terminé','Clos','Clôturé'].includes(String(x.status||'').trim()):filter==='done'?['Traité','Terminé','Clos','Clôturé'].includes(String(x.status||'').trim()):String(x.status||'')===filter));
  const content=visible.length?visible.map(x=>{
   const m=(db.members||[]).find(y=>+y.id===+x.member_id),f=(db.families||[]).find(y=>+y.id===+x.family_id),meeting=(db.meetings||[]).find(y=>+y.id===+x.meeting_id);
   const name=m?memberName(x.member_id):'Membre non retrouvé';
   const family=f?f.name:'FI/FIJ non renseignée';
   const when=meeting?dateV(meeting.scheduled_date):'Date non renseignée';
   const current=String(x.status||'À suivre');
   const options=[...new Set([current,...statusV])].map(v=>'<option value="'+escV(v)+'" '+(current===v?'selected':'')+'>'+escV(v)+'</option>').join('');
   return '<article class="central-followup-row-v329"><div class="central-followup-main-v329"><div><b>'+escV(name)+'</b><small>'+escV(family)+' · Rencontre du '+when+'</small></div><label class="central-followup-status-v329"><span>État</span><select onchange="updateCentralFollowupV329('+x.id+',this.value)">'+options+'</select></label></div><p>'+escV(x.details||'Aucun motif précisé')+'</p><small class="central-followup-meta-v329">'+(x.category?escV(x.category)+' · ':'')+'Signalé le '+dateV(x.created_at)+'</small></article>';
  }).join(''):'<p class="central-followup-empty-v329">'+(rows.length?'Aucun suivi dans ce filtre.':'Aucun suivi centralisé n’a encore été signalé dans les reportings.')+'</p>';
  return '<section id="centralFollowupsSectionV329" class="central-followups-v329"><div class="central-followups-head-v329"><div><p class="eyebrow">PILOTAGE DIRECTION</p><h3>Suivi centralisé</h3><p class="muted">Retrouvez les besoins signalés dans les reportings FI/FIJ et faites évoluer leur état ici.</p></div><div class="central-followup-counts-v329"><span><b>'+active.length+'</b> à suivre</span><span><b>'+done+'</b> traités</span></div></div><div class="central-followups-tools-v329"><label>Afficher <select onchange="centralFollowupsFilterV329=this.value;refreshCentralFollowupsV329()"><option value="active" '+(filter==='active'?'selected':'')+'>À suivre</option><option value="all" '+(filter==='all'?'selected':'')+'>Tous</option><option value="done" '+(filter==='done'?'selected':'')+'>Traités</option></select></label><span class="muted">'+visible.length+' résultat(s)</span></div><div id="centralFollowupsListV329" class="central-followups-list-v329">'+content+'</div></section>';
 };
 window.refreshCentralFollowupsV329=function(){const el=document.getElementById('centralFollowupsSectionV329');if(el)el.outerHTML=window.renderCentralFollowupsV329()};
 window.updateCentralFollowupV329=async function(id,status){
  if(!statusV.includes(status))return alert('État non reconnu.');
  const closed=status==='Traité'?new Date().toISOString():null;
  const q=await sb.from('followups').update({status,closed_at:closed,updated_at:new Date().toISOString()}).eq('id',id).select('id').maybeSingle();
  if(q.error){alert(frenchError(q.error));await loadData();render();return}
  if(!q.data){alert('Ce suivi n’a pas pu être modifié. Vérifiez vos droits.');await loadData();render();return}
  await loadData();render();
 };
 const previous=window.pilotage;
 if(typeof previous==='function'){
  window.pilotage=function(){
   const html=previous.apply(this,arguments);
   if(typeof isDirection!=='function'||!isDirection())return html;
   const section=window.renderCentralFollowupsV329();
   const pos=html.lastIndexOf('</div>');
   return pos>=0?html.slice(0,pos)+section+html.slice(pos):html+section;
  };
 }
})();