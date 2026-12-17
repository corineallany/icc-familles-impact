/* FI Reporting Experience v280 — interface épurée, dates suggérées et droits par FI. */
(function(){
  const escHtml = v => String(v ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const todayISO = () => typeof dateISO==='function' ? dateISO(new Date()) : new Date().toISOString().slice(0,10);
  const isDir = () => typeof isDirection==='function' && isDirection();
  const activeRoles = () => (typeof roles!=='undefined' && Array.isArray(roles) ? roles : []).filter(r=>r.active!==false && (!r.starts_at || r.starts_at<=todayISO()) && (!r.ends_at || r.ends_at>=todayISO()));
  const ownFamilyIds = () => [...new Set(activeRoles().map(r=>+r.family_id).filter(Boolean))];
  const canEditFamily = fid => isDir() || ownFamilyIds().includes(+fid);
  const familyLabel = fid => typeof familyName==='function' ? familyName(fid) : (db.families.find(f=>+f.id===+fid)?.name||'FI');
  const meetingFor = (fid,date) => (db.meetings||[]).find(m=>+m.family_id===+fid && m.scheduled_date===date && m.status!=='cancelled' && m.reporting_required!==false);
  const hasReportForDate = (fid,date) => (db.reports||[]).some(r=>{
    const m=(db.meetings||[]).find(x=>+x.id===+r.meeting_id);
    return m && +m.family_id===+fid && m.scheduled_date===date;
  });
  const isPastMeeting = m => {
    const end=m.planned_end||m.planned_start||m.scheduled_date+'T23:59:59';
    return new Date(end).getTime()<=Date.now();
  };
  function eligibleReportingDates(fid){
    const today=todayISO(), out=[], seen=new Set();
    const add=(date,meeting,occurrence)=>{
      if(!date || date>today || hasReportForDate(fid,date))return;
      const fam=(db.families||[]).find(f=>+f.id===+fid);const paused=(db.pauses||[]).some(p=>p.active!==false&&p.starts_on<=date&&p.ends_on>=date&&(p.scope==='BOTH'||p.scope===fam?.family_type));if(paused&&!meeting)return;
      const key=+fid+':'+date;
      if(seen.has(key))return;
      if(meeting && !isPastMeeting(meeting))return;
      if(occurrence && typeof isOccurrencePast==='function' && !isOccurrencePast(occurrence))return;
      seen.add(key);out.push({family_id:+fid,date,meeting:meeting||null,occurrence:occurrence||null});
    };
    (db.meetings||[]).filter(m=>+m.family_id===+fid && m.reporting_required!==false && m.status!=='cancelled').forEach(m=>add(m.scheduled_date,m,null));
    if(typeof virtualOccurrences==='function' && typeof occurrenceFamilies==='function'){
      const start=new Date();start.setDate(start.getDate()-730);start.setHours(0,0,0,0);
      const end=new Date();end.setHours(23,59,59,999);
      try{
        virtualOccurrences(start,end).forEach(o=>{
          if(o.type!==db.families.find(f=>+f.id===+fid)?.family_type)return;
          if(o.template?.reporting_required===false || o.version?.reporting_required===false)return;
          const family=occurrenceFamilies(o).find(f=>+f.id===+fid);
          if(!family)return;
          const materialized=(db.meetings||[]).find(m=>+m.family_id===+fid && +m.template_version_id===+(o.version?.id||0) && m.scheduled_date===o.date);
          add(o.date,materialized,o);
        });
      }catch(e){console.warn('[FI reporting] occurrences virtuelles indisponibles',e)}
    }
    return out.sort((a,b)=>b.date.localeCompare(a.date));
  }
  function candidatesForUser(){
    const ids=isDir()?(db.families||[]).filter(f=>(f.status||'Active')==='Active').map(f=>+f.id):ownFamilyIds();
    return ids.flatMap(fid=>eligibleReportingDates(fid));
  }
  function reportDateLabel(date){return new Date(date+'T12:00:00').toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long',year:'numeric'})}
  function refreshDateSuggestions(){
    const familyEl=document.getElementById('reportStartFamilyV280');
    const dateEl=document.getElementById('reportStartDateV280');
    const suggestionEl=document.getElementById('reportStartSuggestionV280');
    const info=document.getElementById('reportStartInfoV280');
    if(!dateEl||!suggestionEl)return;
    const fid=+(familyEl?.value || ownFamilyIds()[0] || 0);
    const candidates=eligibleReportingDates(fid);
    suggestionEl.innerHTML='<option value="">Choisir une date proposée…</option>'+candidates.map(x=>'<option value="'+x.date+'">'+escHtml(reportDateLabel(x.date))+'</option>').join('');
    dateEl.setAttribute('list','reportStartDateListV280');
    const list=document.getElementById('reportStartDateListV280');
    if(list)list.innerHTML=candidates.map(x=>'<option value="'+x.date+'"></option>').join('');
    if(info)info.textContent=candidates.length ? candidates.length+' date(s) de rencontre sans reporting sont proposées. Vous pouvez aussi saisir directement une date.' : 'Aucune rencontre passée ou du jour sans reporting pour cette FI.';
    if(dateEl.value && !candidates.some(x=>x.date===dateEl.value))dateEl.value='';
  }
  window.selectReportingSuggestedDateV280=function(){const s=document.getElementById('reportStartSuggestionV280'),d=document.getElementById('reportStartDateV280');if(s&&d&&s.value)d.value=s.value};
  window.updateReportingStartFamilyV280=refreshDateSuggestions;
  window.openReportingStartV280=function(prefillFamily=null,prefillDate=''){
    const allowed=isDir()?(db.families||[]).filter(f=>(f.status||'Active')==='Active'):(db.families||[]).filter(f=>ownFamilyIds().includes(+f.id));
    if(!allowed.length)return alert('Aucune FI/FIJ ne vous est rattachée pour le Reporting.');
    const chosen=allowed.find(f=>+f.id===+(prefillFamily||allowed[0].id))||allowed[0];
    const familyField=isDir()
      ? '<label>FI / FIJ<select id="reportStartFamilyV280" onchange="updateReportingStartFamilyV280()">'+allowed.map(f=>'<option value="'+f.id+'" '+(+f.id===+chosen.id?'selected':'')+'>'+escHtml(f.name)+'</option>').join('')+'</select></label>'
      : '<div class="report-family-lock"><span class="muted">FI concernée</span><strong>'+escHtml(chosen.name)+'</strong><input type="hidden" id="reportStartFamilyV280" value="'+chosen.id+'"></div>';
    modal.innerHTML='<div class="modal-card report-start-modal v290-start"><button class="close" onclick="closeModal()">×</button><div class="report-hero"><div><p class="eyebrow">ESPACE REPORTING</p><h2>Faire mon reporting</h2><p class="muted">Choisissez la date de la rencontre. Le formulaire se déploiera juste en dessous.</p></div></div><div class="form-stack">'+familyField+'<label class="report-start-date-field">Date de la rencontre<input id="reportStartDateV280" type="date" value="'+escHtml(prefillDate)+'" onchange="startReportingV280()"></label><p class="muted" id="reportStartInfoV280">Le formulaire apparaîtra ici dès que la date sera choisie.</p><div id="reportInlineFormV280"></div></div></div>';
    modal.classList.remove('hidden');
    if(prefillDate)setTimeout(()=>window.startReportingV280(),0);
  };
  window.updateReportingStartFamilyV280=function(){
    const dateEl=document.getElementById('reportStartDateV280'),container=document.getElementById('reportInlineFormV280'),info=document.getElementById('reportStartInfoV280');
    if(dateEl)dateEl.value='';
    if(container)container.innerHTML='';
    reportingInlineKeyV290='';
    if(info)info.textContent='Choisissez la date de la rencontre. Le formulaire apparaîtra ici.';
  };
  let reportingInlineLoadingV285=false,reportingInlineKeyV290='';
  window.startReportingV280=async function(){
    if(reportingInlineLoadingV285)return;
    const fid=+(document.getElementById('reportStartFamilyV280')?.value||0),date=document.getElementById('reportStartDateV280')?.value,container=document.getElementById('reportInlineFormV280'),info=document.getElementById('reportStartInfoV280');
    if(!date){if(container)container.innerHTML='';reportingInlineKeyV290='';if(info)info.textContent='Choisissez la date de la rencontre. Le formulaire apparaîtra ici.';return}
    if(!fid || !canEditFamily(fid)){if(info)info.textContent='Vous ne pouvez pas créer de reporting pour cette FI/FIJ.';return}
    const key=fid+':'+date;
    if(reportingInlineKeyV290===key&&container?.querySelector('.fi-report-new'))return;
    const candidate=eligibleReportingDates(fid).find(x=>x.date===date);
    if(!candidate){if(container)container.innerHTML='';reportingInlineKeyV290='';if(info)info.textContent='Cette date ne correspond pas à une rencontre passée ou du jour sans reporting, ou se trouve dans une période de pause. Choisissez une date de rencontre éligible.';return}
    if(container)container.innerHTML='<div class="v285-loading">Préparation du formulaire…</div>';
    if(info)info.textContent='Chargement du formulaire…';
    reportingInlineLoadingV285=true;
    try{
      let meeting=candidate.meeting;
      if(!meeting && candidate.occurrence){
        if(typeof ensureMeeting!=='function')throw new Error('La rencontre ne peut pas être préparée actuellement.');
        meeting=await ensureMeeting(candidate.occurrence,fid);
        await loadData();
        meeting=(db.meetings||[]).find(m=>+m.id===+meeting.id)||meeting;
      }
      if(!meeting)meeting=meetingFor(fid,date);
      if(!meeting)throw new Error('Rencontre introuvable pour cette date.');
      if(hasReportForDate(fid,date))throw new Error('Un reporting existe déjà pour cette FI à cette date.');
      if(typeof window.openReporting!=='function')throw new Error('Le formulaire de reporting est indisponible.');
      await window.openReporting(+meeting.id,container);
      reportingInlineKeyV290=key;
      if(info)info.textContent='';
    }catch(err){
      reportingInlineKeyV290='';
      console.error('[FI reporting] inline selected date',err);
      if(container)container.innerHTML='<p class="v285-error">'+(typeof escHtml==='function'?escHtml(err.message):'Impossible de charger le formulaire.')+'</p>';
    }finally{
      reportingInlineLoadingV285=false;
      const currentDate=document.getElementById('reportStartDateV280')?.value;
      if(currentDate&&currentDate!==date)window.startReportingV280();
    }
  };

  const previousPermission=window.permissionAllowsV207;
  window.permissionAllowsV207=function(key,fid){
    if(String(key||'').endsWith('.view'))return true;
    if(String(key||'').endsWith('.create'))return canEditFamily(fid);
    return typeof previousPermission==='function'?previousPermission(key,fid):false;
  };
  const previousOpen=window.openReporting;
  if(typeof previousOpen==='function'){
    window.openReporting=async function(id,target=null){
      const m=(db.meetings||[]).find(x=>+x.id===+id);
      if(!m)return;
      if(!canEditFamily(m.family_id))return alert('Vous pouvez uniquement renseigner le reporting de votre FI. La Direction peut intervenir pour toutes les FI.');
      const duplicate=(db.reports||[]).find(r=>{
        if(+r.meeting_id===+id)return false;
        const other=(db.meetings||[]).find(x=>+x.id===+r.meeting_id);
        return other && +other.family_id===+m.family_id && other.scheduled_date===m.scheduled_date;
      });
      if(duplicate)return alert('Un reporting existe déjà pour cette FI à cette date. Ouvrez la fiche existante pour la consulter ou la modifier.');
      return previousOpen(+id,target);
    };
  }
  window.canRemindReportingV223=function(){return isDir()};
  window.remindReportingV223=async function(id){
    if(!isDir())return alert('Seule la Direction peut relancer une FI.');
    try{const q=await sb.rpc('remind_reporting',{p_meeting:+id});if(q.error)throw q.error;alert(q.data?'Relance envoyée aux responsables concernés.':'Aucune relance nécessaire.')}
    catch(e){alert(typeof frenchError==='function'?frenchError(e):'Relance impossible.')}
  };
  window.remindSelectedReportingV223=async function(){
    if(!isDir())return alert('Seule la Direction peut relancer les FI.');
    const ids=[...(typeof reportingSelectionV223!=='undefined'?reportingSelectionV223:[])];if(!ids.length)return;
    if(!confirm('Envoyer une relance pour les Reporting sélectionnés ?'))return;
    let ok=0;for(const id of ids){const q=await sb.rpc('remind_reporting',{p_meeting:+id});if(!q.error)ok++}
    if(typeof reportingSelectionV223!=='undefined')reportingSelectionV223.clear();alert(ok+' relance(s) traitée(s).');render();
  };

  const previousReportingPage=window.reportingPage;
  window.reportingPage=function(){
    const candidates=candidatesForUser();
    const pending=candidates.slice(0,8).map(x=>'<div class="report-date-row"><div><strong>'+escHtml(familyLabel(x.family_id))+'</strong><span>'+escHtml(reportDateLabel(x.date))+'</span></div><button class="ghost" onclick="openReportingStartV280('+x.family_id+',\''+x.date+'\')">Renseigner</button></div>').join('');
    let base='';
    try{base=typeof previousReportingPage==='function'?previousReportingPage():''}catch(e){console.error('[FI reporting] legacy list render',e)}
    const action='<section class="card report-entry-card"><div class="report-entry-copy"><p class="eyebrow">FORMULAIRE</p><h2>Faire mon reporting</h2><p class="muted">'+(isDir()?'Choisissez une FI et une date pour créer ou compléter son reporting.':'Votre FI est identifiée automatiquement. Vous ne pouvez renseigner que ses reportings.')+'</p></div><button class="primary" onclick="openReportingStartV280()">＋ Faire mon reporting</button></section>';
    const suggested='<section class="card report-suggestions"><div class="toolbar"><div><h3>Rencontres à reporter</h3><p class="muted">Les dates du jour et passées sans reporting sont proposées automatiquement.</p></div><span class="pill">'+candidates.length+'</span></div>'+(pending||'<p class="muted">Aucune rencontre à reporter pour le moment.</p>')+'</section>';
    return action+suggested+base;
  };

  const previousFamilyBody=window.familySpaceBody;
  window.familySpaceBody=function(f,tab,x){
    if(tab==='overview')return typeof previousFamilyBody==='function'?previousFamilyBody(f,tab,x):'';
    if(tab==='reporting'){
      const rows=(db.reports||[]).map(r=>({r,m:(db.meetings||[]).find(z=>+z.id===+r.meeting_id)})).filter(x=>x.m&&+x.m.family_id===+f.id).sort((a,b)=>String(b.m.scheduled_date).localeCompare(String(a.m.scheduled_date)));
      return '<div class="card"><div class="toolbar"><div><h3>Reporting de '+escHtml(f.name)+'</h3><p class="muted">Consultation des fiches enregistrées pour cette FI/FIJ.</p></div></div>'+(rows.map(x=>'<div class="family-row clickable" onclick="openReportingReadV207('+x.m.id+')"><div><b>'+escHtml(x.m.title||'Rencontre')+'</b><div class="muted">'+escHtml(reportDateLabel(x.m.scheduled_date))+'</div></div><span class="pill">'+escHtml(x.r.status||'Validé')+'</span></div>').join('')||'<p class="muted">Aucun reporting enregistré.</p>')+'</div>';
    }
    return typeof previousFamilyBody==='function'?previousFamilyBody(f,tab,x):'';
  };
  const previousFamilySpace=window.familySpace;
  if(typeof previousFamilySpace==='function'){
    window.familySpace=function(id,tab='overview'){
      if(['meetings','programs','prayer','history'].includes(tab))tab='overview';
      previousFamilySpace(+id,tab);
      const family=(db.families||[]).find(f=>+f.id===+id);if(!family)return;
      const tabs=modal.querySelector('.profile-tabs');
      if(tabs)tabs.innerHTML=[['overview','Vue d’ensemble'],['members','Membres & rôles'],['reporting','Reporting']].map(([k,l])=>'<button class="'+(tab===k?'active':'')+'" onclick="familySpace('+id+',\''+k+'\')">'+l+'</button>').join('');
      modal.querySelector('.family-space')?.classList.add('family-space-v280');
    };
  }
  const style=document.createElement('style');
  style.textContent='.report-entry-card{display:flex;align-items:center;justify-content:space-between;gap:20px;margin-bottom:16px}.report-entry-copy h2{margin:2px 0 6px}.report-suggestions{margin-bottom:18px}.report-date-row{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 0;border-top:1px solid var(--border,#e5e7eb)}.report-date-row>div{display:flex;flex-direction:column;gap:3px;min-width:0}.report-date-row span{color:var(--muted,#6b7280);font-size:.92rem}.report-start-modal{max-width:900px;width:min(900px,calc(100vw - 24px));max-height:calc(100dvh - 24px);overflow-y:auto;overscroll-behavior:contain;display:block}.report-start-date-field{display:grid!important;grid-template-columns:1fr;gap:7px!important;align-items:start!important}.report-start-date-field input[type=date]{width:220px!important;max-width:100%;height:40px!important;min-height:40px!important;padding:7px 10px!important}.report-family-lock{display:flex;flex-direction:column;gap:5px;padding:12px 14px;border:1px solid var(--border,#e5e7eb);border-radius:12px;background:var(--surface,#fff)}.report-family-lock strong{font-size:1.05rem}.family-space-v280 .profile-tabs{display:flex;flex-wrap:wrap;gap:8px}.family-space-v280 .profile-tabs button{min-width:0}@media(max-width:640px){.report-entry-card{align-items:stretch;flex-direction:column}.report-entry-card>.primary{width:100%}.report-date-row{align-items:flex-start}.report-date-row>.ghost{flex-shrink:0}.report-start-modal{width:calc(100vw - 24px);max-width:none}}';
  document.head.appendChild(style);
  console.log('[FI] Reporting Experience v280 loaded');
})();