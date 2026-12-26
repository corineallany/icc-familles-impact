/* Notifications v7 — expérience cloche + centre fluide, calquée sur COM ICC. */
let fiNotifBellOpenV7=false;
let fiNotifCenterOpenV7=false;
let fiNotifFilterV7='all';
function fiNotifRowsV7(){
  return (typeof notificationCenterRowsV5==='function'?notificationCenterRowsV5():[])
    .filter(n=>!n.deleted_at&&!n.archived_at)
    .sort((a,b)=>new Date(b.created_at||0)-new Date(a.created_at||0));
}
function fiNotifUnreadV7(){return fiNotifRowsV7().filter(n=>!n.read_at).length}
function fiNotifDateV7(v){return typeof notificationDateV5==='function'?notificationDateV5(v):''}
function fiNotifCloseBellV7(){fiNotifBellOpenV7=false;document.getElementById('fiNotifBellLayerV7')?.remove()}
function fiNotifBellMarkupV7(){
 const rows=fiNotifRowsV7().slice(0,12),unread=fiNotifUnreadV7();
 return '<div class="fi-notif-backdrop-v7" id="fiNotifBellLayerV7" onclick="fiNotifCloseBellV7()">'+
 '<section class="fi-notif-popover-v7" role="dialog" aria-label="Notifications récentes" onclick="event.stopPropagation()">'+
 '<header><b>Notifications</b><div class="fi-notif-head-actions">'+(unread?'<button onclick="fiNotifMarkAllReadV7(event)">Tout marquer lu</button>':'')+'<button aria-label="Fermer" onclick="fiNotifCloseBellV7()">×</button></div></header>'+
 '<div class="fi-notif-recent-v7">'+(rows.length?rows.map(n=>'<button class="fi-notif-recent-row-v7 '+(!n.read_at?'is-unread':'')+'" onclick="fiNotifOpenRowV7('+Number(n.id)+')"><i></i><span><b>'+esc(n.title||'Notification')+'</b>'+(n.body?'<small>'+esc(n.body)+'</small>':'')+'<time>'+fiNotifDateV7(n.created_at)+'</time></span></button>').join(''):'<div class="fi-notif-empty-v7">Aucune notification récente</div>')+'</div>'+
 '<footer><button onclick="fiNotifOpenCenterV7()">Voir toutes les notifications <span>→</span></button></footer></section></div>';
}
function fiNotifBindBellV7(){
 const h=document.querySelector('.header-actions');if(!h)return;
 let b=h.querySelector('.notification-center-button-v5');
 if(current!=='Accueil'){b?.remove();fiNotifCloseBellV7();return}
 h.querySelectorAll('button').forEach(x=>{if(x!==document.getElementById('fiBackBtn')&&!x.classList.contains('notification-center-button-v5')&&(x.textContent.includes('🔔')||/notif/i.test(x.title||'')))x.remove()});
 if(!b){b=document.createElement('button');b.className='ghost notification-center-button-v5';b.title='Notifications';h.prepend(b)}
 const unread=fiNotifUnreadV7();
 b.innerHTML='<span class="fi-notif-bell-icon-v7"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></svg></span>'+(unread?'<span class="fi-notif-badge-v7">'+(unread>9?'9+':unread)+'</span>':'');
 b.setAttribute('aria-label',unread?unread+' notifications non lues':'Notifications');
 b.onclick=()=>{fiNotifBellOpenV7=!fiNotifBellOpenV7;document.getElementById('fiNotifBellLayerV7')?.remove();if(fiNotifBellOpenV7){document.body.insertAdjacentHTML('beforeend',fiNotifBellMarkupV7())}};
}
async function fiNotifPatchV7(ids,patch){
 if(!ids.length)return;
 const q=await sb.from('notifications').update({...patch,updated_at:new Date().toISOString()}).eq('member_id',profile.member.id).in('id',ids);
 if(q.error){alert('Impossible de mettre à jour cette notification.');return}
 await loadData();render();
 if(fiNotifBellOpenV7){document.getElementById('fiNotifBellLayerV7')?.remove();document.body.insertAdjacentHTML('beforeend',fiNotifBellMarkupV7())}
 if(fiNotifCenterOpenV7)openNotificationCenterV5(fiNotifFilterV7);
}
async function fiNotifMarkAllReadV7(e){
 e?.stopPropagation();const ids=fiNotifRowsV7().filter(n=>!n.read_at).map(n=>n.id);
 await fiNotifPatchV7(ids,{read_at:new Date().toISOString()});
}
async function fiNotifArchiveV7(id,e){e?.stopPropagation();await fiNotifPatchV7([id],{archived_at:new Date().toISOString(),deleted_at:null})}
async function fiNotifTrashV7(id,e){e?.stopPropagation();await fiNotifPatchV7([id],{deleted_at:new Date().toISOString()})}
async function fiNotifOpenRowV7(id){
 fiNotifCloseBellV7();
 const n=(db.notifications||[]).find(x=>+x.id===+id);
 if(n&&!n.read_at){const now=new Date().toISOString();const q=await sb.from('notifications').update({read_at:now}).eq('id',id).eq('member_id',profile.member.id);if(!q.error)n.read_at=now}
 return openNotificationRowV6(id);
}
function fiNotifOpenCenterV7(){fiNotifCloseBellV7();fiNotifCenterOpenV7=true;openNotificationCenterV5('all')}
function openNotificationCenterV5(tab){
 if(tab)fiNotifFilterV7=tab;
 fiNotifCenterOpenV7=true;
 const all=notificationCenterRowsV5();
 const counts={
  all:all.filter(n=>!n.deleted_at&&!n.archived_at).length,
  unread:all.filter(n=>!n.deleted_at&&!n.archived_at&&!n.read_at).length,
  archived:all.filter(n=>!n.deleted_at&&!!n.archived_at).length,
  deleted:all.filter(n=>!!n.deleted_at).length
 };
 const rows=all.filter(n=>{
  if(fiNotifFilterV7==='unread')return !n.deleted_at&&!n.archived_at&&!n.read_at;
  if(fiNotifFilterV7==='archived')return !n.deleted_at&&!!n.archived_at;
  if(fiNotifFilterV7==='deleted')return !!n.deleted_at;
  return !n.deleted_at&&!n.archived_at;
 });
 const tabs=[['all','Toutes'],['unread','Non lues'],['archived','Archivées'],['deleted','Corbeille']];
 modal.innerHTML='<div class="modal-card notification-center-v5 fi-notif-center-v7"><button class="close" onclick="fiNotifCenterOpenV7=false;closeModal()">×</button>'+
 '<p class="eyebrow">VOTRE ACTIVITÉ</p><h2>Centre de notifications</h2>'+
 '<p class="fi-notif-subtitle-v7">Retrouvez ici les informations qui vous concernent.</p>'+
 '<div class="notification-tabs-v5">'+tabs.map(([k,l])=>'<button class="'+(fiNotifFilterV7===k?'active':'')+'" onclick="openNotificationCenterV5(\''+k+'\')">'+l+' <span>'+counts[k]+'</span></button>').join('')+'</div>'+
 (fiNotifFilterV7==='all'&&counts.unread?'<button class="fi-notif-markall-v7" onclick="fiNotifMarkAllReadV7(event)">✓ Tout marquer comme lu</button>':'')+
 '<div class="notification-list-v5">'+(rows.map(n=>'<div class="notification-row-v5 '+(!n.read_at&&!n.deleted_at?'unread':'')+'" onclick="openNotificationRowV6('+Number(n.id)+')"><div class="notification-copy-v5"><b>'+esc(n.title||'Notification')+'</b>'+(n.body?'<p>'+esc(n.body)+'</p>':'')+'<small>'+fiNotifDateV7(n.created_at)+'</small></div><div class="notification-actions-v5">'+(n.deleted_at?'<button title="Restaurer" onclick="notificationRestoreV5('+Number(n.id)+',event)">↶</button><button class="danger" title="Supprimer définitivement" onclick="notificationPermanentDeleteV5('+Number(n.id)+',event)">×</button>':n.archived_at?'<button title="Désarchiver" onclick="notificationRestoreV5('+Number(n.id)+',event)">↶</button>':'<button title="Archiver" onclick="fiNotifArchiveV7('+Number(n.id)+',event)">⌑</button><button class="danger" title="Mettre à la corbeille" onclick="fiNotifTrashV7('+Number(n.id)+',event)">×</button>')+'</div></div>').join('')||'<p class="notification-empty-v5">Aucune notification dans cette rubrique.</p>')+'</div></div>';
 modal.classList.remove('hidden');
}
const fiNotifRenderBaseV7=render;
render=function(){const out=fiNotifRenderBaseV7();setTimeout(fiNotifBindBellV7,0);return out};
const fiNotifCloseBaseV7=closeModal;
closeModal=function(){fiNotifCenterOpenV7=false;return fiNotifCloseBaseV7()};
