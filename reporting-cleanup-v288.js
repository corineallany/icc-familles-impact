/* FI Reporting cleanup final v288 — remove legacy sections after every wrapper */
(function(){
 const previous=window.openReporting;
 window.openReporting=async function(id,target=null){
   const result=await previous(id,target);
   const roots=[target,modal].filter(Boolean);
   roots.forEach(root=>{
     const sheet=root.querySelector('.reporting-sheet');if(!sheet)return;
     sheet.querySelectorAll('.report-section').forEach(sec=>{
       const text=(sec.innerText||sec.textContent||'').replace(/\s+/g,' ').toLowerCase();
       if(text.includes('la rencontre a-t-elle eu lieu')||
          text.includes('répartition du temps')||
          text.includes('formation à la prière')||
          text.includes('prière de début et prière de fin')||
          (text.includes('prière de début')&&text.includes('prière de fin')&&!sec.classList.contains('v282-prayer')))sec.remove();
     });
     ['repHeldYes','repHeldNo','repNotHeldReason','repBreakdownEnabled','repActualStart','repActualEnd','repSlots','repDuration'].forEach(id=>{
       sheet.querySelectorAll('#'+id).forEach(el=>el.remove());
     });
   });
   return result;
 };
 console.log('[FI] Reporting cleanup final v288 loaded');
})();