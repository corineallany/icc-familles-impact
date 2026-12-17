/* FI Reporting cleanup v290 — hard remove legacy visible reporting sections */
(function(){
 const previous=window.openReporting;
 if(typeof previous!=='function')return;
 window.openReporting=async function(id,target=null){
   const result=await previous(id,target);
   const roots=[target,modal,document].filter(Boolean);
   const sheets=[];
   roots.forEach(root=>{try{root.querySelectorAll('.reporting-sheet').forEach(s=>sheets.push(s))}catch{}});
   [...new Set(sheets)].forEach(sheet=>{
     const obsolete=['la rencontre a-t-elle eu lieu','répartition du temps','prière de début et prière de fin','formation à la prière'];
     sheet.querySelectorAll('.report-section').forEach(sec=>{
       const text=(sec.innerText||sec.textContent||'').replace(/\s+/g,' ').toLowerCase();
       const heading=(sec.querySelector('h2,h3,h4')?.textContent||'').replace(/\s+/g,' ').toLowerCase();
       if(obsolete.some(term=>text.includes(term)||heading.includes(term)))sec.remove();
     });
     ['repHeldYes','repHeldNo','repNotHeldReason','repBreakdownEnabled','repActualStart','repActualEnd','repSlots','repDuration'].forEach(id=>{
       sheet.querySelectorAll('#'+id).forEach(el=>el.remove());
     });
     sheet.querySelectorAll('.report-real-times,.report-slot,.report-duration').forEach(el=>el.remove());
     // Retire également tout contrôle orphelin dont le libellé ancien est resté hors section.
     sheet.querySelectorAll('label').forEach(label=>{
       const t=(label.innerText||label.textContent||'').replace(/\s+/g,' ').toLowerCase();
       if(t.includes('début réel')||t.includes('fin réelle')||t.includes('renseigner la répartition du temps'))label.remove();
     });
   });
   return result;
 };
 console.log('[FI] Reporting cleanup v290 loaded');
})();