/* FI Reporting cleanup final v289 — remove obsolete visible reporting blocks */
(function(){
 const previous=window.openReporting;
 if(typeof previous!=='function')return;
 window.openReporting=async function(id,target=null){
   const result=await previous(id,target);
   const roots=[document,target,modal].filter(Boolean);
   const sheets=[];
   roots.forEach(root=>{try{root.querySelectorAll('.reporting-sheet').forEach(s=>sheets.push(s))}catch{}});
   [...new Set(sheets)].forEach(sheet=>{
     sheet.querySelectorAll('.report-section').forEach(sec=>{
       const text=(sec.innerText||sec.textContent||'').replace(/\\s+/g,' ').toLowerCase();
       const heading=sec.querySelector('h2,h3,h4');
       const head=(heading?.innerText||heading?.textContent||'').toLowerCase();
       if(text.includes('la rencontre a-t-elle eu lieu')||
          head.includes('répartition du temps')||text.includes('répartition du temps')||
          head.includes('formation à la prière')||
          (text.includes('prière de début')&&text.includes('prière de fin')&&!sec.classList.contains('v282-prayer')))sec.remove();
     });
     ['repHeldYes','repHeldNo','repNotHeldReason','repBreakdownEnabled','repActualStart','repActualEnd','repSlots','repDuration'].forEach(id=>{
       sheet.querySelectorAll('#'+id).forEach(el=>el.remove());
     });
     sheet.querySelectorAll('.report-real-times').forEach(el=>el.remove());
   });
   return result;
 };
 console.log('[FI] Reporting cleanup final v289 loaded');
})();