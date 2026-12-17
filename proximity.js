/* Recherche de proximité FI/FIJ + itinéraires multimodaux. Transit: MOTIS/Transitous (GTFS/GTFS-RT). */
let proximityOrigin=null, proximityMap=null;
let finderSuggestSeq=0, finderSuggestAbort=null, finderSuggestTimer=null, finderSuggestRows=[];
const km=(a,b,c,d)=>{const R=6371,p=Math.PI/180,x=(c-a)*p,y=(d-b)*p,q=Math.sin(x/2)**2+Math.cos(a*p)*Math.cos(c*p)*Math.sin(y/2)**2;return 2*R*Math.asin(Math.sqrt(q))};
const familyPos=f=>f?._mapPos||(f.latitude&&f.longitude?[+f.latitude,+f.longitude]:(SECTOR_COORDS[f.neighborhood]||null));
async function geocodeFamilyAddress(f){if(familyPos(f)||!f?.address)return familyPos(f);try{const r=await fetch('https://data.geopf.fr/geocodage/search/?q='+encodeURIComponent(f.address)+'&limit=1&autocomplete=0');if(!r.ok)return null;const j=await r.json(),x=j.features?.[0];if(!x)return null;f._mapPos=[+x.geometry.coordinates[1],+x.geometry.coordinates[0]];return f._mapPos}catch(e){return null}}
async function ensureAllFamilyPositions(){const physical=db.families.filter(f=>!f.is_online&&!['Fermée','Fermée / Archivée','Fermée-Archivée'].includes(f.status));await Promise.all(physical.map(geocodeFamilyAddress));return physical}
function finderType(){return document.querySelector('input[name="finderType"]:checked')?.value||'ALL'}
function finderFamilies(){const t=finderType();return db.families.filter(f=>(t==='ALL'||f.family_type===t)&&!['Fermée','Fermée / Archivée'].includes(f.status));}
async function geocodeFinder(){
 const input=document.getElementById('finderAddress'),status=document.getElementById('finderStatus');const q=(input?.value||'').trim();
 if(!q)return alert('Saisissez une adresse de départ.');
 if(status)status.textContent='Recherche de l’adresse en Sarthe…';
 try{
  const u='https://data.geopf.fr/geocodage/search/?q='+encodeURIComponent(q)+'&limit=10&autocomplete=0';
  const r=await fetch(u);if(!r.ok)throw Error('Recherche indisponible');
  const features=(await r.json()).features||[],x=features.find(f=>typeof smartAddressInSarthe==='function'?smartAddressInSarthe(f):String(f.properties?.postcode||'').startsWith('72'));
  if(!x)throw Error('Aucune adresse correspondante trouvée en Sarthe. Vérifiez l’adresse renseignée sur votre fiche.');
  const a=compactBanAddress(x),label=[a.main,a.city].filter(Boolean).join(', ');
  proximityOrigin=[+x.geometry.coordinates[1],+x.geometry.coordinates[0]];
  if(input)input.value=label;if(status)status.textContent=label;renderFinderResults();
 }catch(e){if(status)status.textContent='';alert(e.message)}
}
function compactBanAddress(f){const p=f.properties||{},num=p.housenumber||'',street=p.street||p.name||'',city=p.city||p.municipality||'';return {main:[num,street].filter(Boolean).join(' ')||p.label||'',city:city||''}}
async function fetchFinderSuggestions(q){
 const query=String(q||'').trim();if(query.length<3)return;
 const seq=++finderSuggestSeq;if(finderSuggestAbort)finderSuggestAbort.abort();finderSuggestAbort=new AbortController();
 const box=document.getElementById('finderAddressSuggest');if(!box)return;
 box.innerHTML='<span class="address-empty-v181">Recherche en Sarthe…</span>';box.classList.remove('hidden');
 try{
  const u='https://data.geopf.fr/geocodage/search/?q='+encodeURIComponent(query)+'&limit=30&autocomplete=1&lat=48.0061&lon=0.1996&index=address';
  const r=await fetch(u,{signal:finderSuggestAbort.signal});if(!r.ok)throw Error('Recherche indisponible');
  const j=await r.json();if(seq!==finderSuggestSeq)return;
  const features=Array.isArray(j.features)?j.features:[];
  const rows=features.filter(f=>typeof smartAddressInSarthe==='function'?smartAddressInSarthe(f):/^72\\d{3}$/.test(String(f.properties?.postcode||'')));
  finderSuggestRows=rows.sort((a,b)=>(typeof smartAddressScore==='function'?smartAddressScore(a):0)-(typeof smartAddressScore==='function'?smartAddressScore(b):0)).slice(0,8).map(f=>({lat:+f.geometry.coordinates[1],lon:+f.geometry.coordinates[0],...compactBanAddress(f),postcode:String(f.properties?.postcode||'')}));
  if(finderSuggestRows.length)box.innerHTML=finderSuggestRows.map((x,i)=>'<button type="button" onclick="chooseFinderSuggestion('+i+')"><b>'+esc(x.main)+'</b><span class="address-city-v309"> · '+esc(x.city)+(x.postcode?' ('+esc(x.postcode)+')':'')+'</span></button>').join('');
  else box.innerHTML='<span class="address-empty-v181">Aucune adresse trouvée en Sarthe pour cette saisie.</span>';
  box.classList.remove('hidden');
 }catch(e){if(e.name!=='AbortError'&&seq===finderSuggestSeq){box.innerHTML='<span class="address-empty-v181">La recherche d’adresses est momentanément indisponible.</span>';box.classList.remove('hidden')}}
}
function setupFinderAutocomplete(){
 const input=document.getElementById('finderAddress'),box=document.getElementById('finderAddressSuggest');
 if(!input||!box||input.dataset.autocompleteReady)return;
 input.dataset.autocompleteReady='1';
 input.addEventListener('input',()=>{
  clearTimeout(finderSuggestTimer);const q=input.value.trim();
  if(q.length<3){finderSuggestRows=[];finderSuggestSeq++;if(finderSuggestAbort)finderSuggestAbort.abort();box.classList.add('hidden');return}
  finderSuggestTimer=setTimeout(()=>fetchFinderSuggestions(q),180);
 });
 input.addEventListener('focus',()=>{if(input.value.trim().length>=3&&finderSuggestRows.length)box.classList.remove('hidden')});
 document.addEventListener('click',e=>{if(!e.target.closest('.finder-address-wrap'))box.classList.add('hidden')});
}
function chooseFinderSuggestion(i){const x=finderSuggestRows[i];if(!x)return;const label=[x.main,x.city].filter(Boolean).join(', ');finderAddress.value=label;proximityOrigin=[x.lat,x.lon];finderStatus.textContent=label;document.getElementById('finderAddressSuggest')?.classList.add('hidden');renderFinderResults()}
async function useMemberAddress(){const m=(db.members||[]).find(x=>+x.id===+profile?.member?.id),input=document.getElementById('finderAddress');if(!m?.address)return alert('Aucune adresse renseignée sur votre fiche.');if(input)input.value=m.address;await geocodeFinder()}
function renderFinderResults(){if(!proximityOrigin)return;const fs=finderFamilies().map(f=>{const p=familyPos(f);return {...f,_pos:p,_km:p?km(proximityOrigin[0],proximityOrigin[1],p[0],p[1]):999}}).sort((a,b)=>a._km-b._km);finderResults.innerHTML=fs.map(f=>`<div class="finder-result"><div><span class="pill ${f.family_type.toLowerCase()}">${f.family_type}</span> <b>${esc(f.name)}</b><div class="muted">${esc(f.neighborhood_detail||f.neighborhood||'Secteur à préciser')} · ${f._pos?(f._km.toFixed(1)+' km à vol d’oiseau'):'adresse à géolocaliser'}${f.status&&f.status!=='Active'?' · '+esc(f.status):''}</div></div><div class="row-actions"><button class="ghost" onclick="openFamily(${f.id})">Voir la FI</button>${f._pos?`<button class="primary" onclick="openRoutes(${f.id})">Comparer les trajets</button>`:''}</div></div>`).join('')||'<p class="muted">Aucune famille correspondante.</p>';drawFinderMap(fs)}
function baseMap(el,center=[48.006,0.199],zoom=11){if(proximityMap)proximityMap.remove();proximityMap=L.map(el).setView(center,zoom);L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'© OpenStreetMap'}).addTo(proximityMap);return proximityMap}
function drawFinderMap(fs){if(!document.getElementById('finderMap'))return;baseMap('finderMap',proximityOrigin||[48.006,0.199],12);if(proximityOrigin)L.marker(proximityOrigin).addTo(proximityMap).bindPopup('<b>Départ</b>');fs.filter(f=>f._pos||familyPos(f)).forEach(f=>{const p=f._pos||familyPos(f),color=f.family_type==='FI'?'#0369a1':'#be185d';L.circleMarker(p,{radius:9,color,fillColor:color,fillOpacity:.9}).addTo(proximityMap).bindPopup('<b>'+esc(f.name)+'</b><br>'+esc(f.address||f.area||f.neighborhood||'')+'<br><button class="ghost" onclick="openFamilyMapCard('+f.id+')">Voir la FI</button>')});}
function currentFamilyAssignmentV221(memberId,fid){return (db.assignments||[]).some(a=>+a.member_id===+memberId&&+a.family_id===+fid&&!a.ends_at)}
function familyLeaderNames(fid,role){const ids=[...new Set((typeof allRoles!=='undefined'?allRoles:[]).filter(r=>+r.family_id===+fid&&r.active&&String(r.role).toLowerCase()===role&&currentFamilyAssignmentV221(r.member_id,fid)).map(r=>+r.member_id))];return ids.map(id=>memberName(id)).filter(x=>x&&x!=='—').join(', ')}
function familyHostsV221(fid){const f=db.families.find(x=>+x.id===+fid);if(!f)return '';const rel=(db.familyHosts||[]).filter(h=>+h.family_id===+fid&&h.active!==false).map(h=>memberName(h.member_id)).filter(x=>x&&x!=='—');return [...new Set(rel)].join(', ')||f.host_name||''}
function openFamilyMapCard(id){const f=db.families.find(x=>+x.id===+id);if(!f)return;const count=new Set((db.assignments||[]).filter(x=>+x.family_id===+id&&!x.ends_at).map(x=>+x.member_id)).size,pilot=familyLeaderNames(id,'pilote'),copilot=familyLeaderNames(id,'copilote'),host=familyHostsV221(id);modal.innerHTML='<div class="modal-card map-family-card"><button class="close" onclick="closeModal()">×</button><span class="pill '+f.family_type.toLowerCase()+'">'+esc(f.family_type)+'</span><h2>'+esc(f.name)+'</h2><div class="detail-grid"><div><small>Adresse</small><b>'+esc(f.address||'Adresse non renseignée')+'</b></div><div><small>Pilote</small><b>'+esc(pilot||'Non renseigné')+'</b></div><div><small>Copilote'+(copilot.includes(',')?'s':'')+'</small><b>'+esc(copilot||'Non renseigné')+'</b></div><div><small>Hôte</small><b>'+esc(host||'Non renseigné')+'</b></div><div><small>Membres</small><b>'+count+'</b></div></div></div>';modal.classList.remove('hidden')}
function finderPanel(){return `<div class="card finder"><div class="toolbar"><div><h2>📍 Trouver une FI / FIJ proche</h2><p class="muted">Comparez la proximité et les trajets selon la date et l’heure de la rencontre.</p></div><div class="finder-types"><label><input type="radio" name="finderType" value="ALL" checked onchange="renderFinderResults()"> Tout</label><label><input type="radio" name="finderType" value="FI" onchange="renderFinderResults()"> FI</label><label><input type="radio" name="finderType" value="FIJ" onchange="renderFinderResults()"> FIJ</label></div></div><div class="finder-search"><div class="finder-address-wrap"><input id="finderAddress" placeholder="Adresse de départ" autocomplete="off"><div id="finderAddressSuggest" class="address-suggest-v11 hidden"></div></div><input id="finderDate" type="date" value="${dateISO(new Date())}"><input id="finderTime" type="hidden" value=""><button class="primary" onclick="geocodeFinder()">Rechercher</button></div><div class="row-actions"><button class="ghost" onclick="useMemberAddress()">Utiliser mon adresse enregistrée</button><span id="finderStatus" class="muted"></span></div><div id="finderMap" class="finder-map"></div><div id="finderResults"></div><p class="muted finder-credit">Transports publics : données ouvertes GTFS/GTFS-RT, calcul Transitous/MOTIS · Carte © OpenStreetMap.</p></div>`}
mapPage=function(){setTimeout(async()=>{setupFinderAutocomplete();const el=document.getElementById('finderMap');if(!el)return;const all=await ensureAllFamilyPositions();if(proximityOrigin)renderFinderResults();else drawFinderMap(all.map(f=>({...f,_pos:familyPos(f)})))},50);return finderPanel()};
async function motisRoute(dest,modes,transit=true){
 const date=document.getElementById('finderDate')?.value,time=document.getElementById('finderTime')?.value;
 if(!date||!time)throw Error('L’heure de début de cette FI doit être renseignée pour calculer les transports.');
 const dt=new Date(date+'T'+time+':00').toISOString();
 const u=new URL('https://api.transitous.org/api/v6/plan');u.searchParams.set('fromPlace',proximityOrigin.join(','));u.searchParams.set('toPlace',dest.join(','));u.searchParams.set('time',dt);u.searchParams.set('arriveBy','true');u.searchParams.set('numItineraries','6');u.searchParams.set('detailedLegs','true');u.searchParams.set('detailedTransfers','true');u.searchParams.set('language','fr');u.searchParams.set('maxDirectTime','7200');
 if(transit){u.searchParams.set('transitModes','TRANSIT');u.searchParams.set('directModes','');u.searchParams.set('preTransitModes','WALK');u.searchParams.set('postTransitModes','WALK')}else{u.searchParams.set('transitModes','');u.searchParams.set('directModes',modes)}
 const r=await fetch(u);if(!r.ok)throw Error('Calcul indisponible');return r.json()
}
function durationText(sec){if(sec==null)return '—';const m=Math.round(sec/60);return m>=60?`${Math.floor(m/60)} h ${m%60} min`:`${m} min`}
function legName(l){return l.routeShortName||l.route?.shortName||l.route?.short_name||l.mode||''}
function placeName(p){return p?.name||p?.stop?.name||p?.vertexType||''}
function fmtTime(x){if(!x)return '';const d=new Date(x);return isNaN(d)?'':d.toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'})}
function transitModeLabelV220(mode){mode=String(mode||'').toUpperCase();if(mode.includes('TRAM'))return 'Tram';if(mode.includes('BUS'))return 'Bus';if(mode.includes('RAIL')||mode.includes('TRAIN'))return 'Train';return 'Transport'}
function itineraryCard(it){const legs=it.legs||[],dep=fmtTime(it.startTime||legs[0]?.startTime),arr=fmtTime(it.endTime||legs.at(-1)?.endTime),walk=legs.filter(l=>['WALK','FOOT'].includes(String(l.mode||'').toUpperCase())).reduce((s,l)=>s+(l.duration||0),0),transfers=Math.max(0,legs.filter(l=>!['WALK','FOOT'].includes(String(l.mode||'').toUpperCase())).length-1);return '<div class="route-itinerary setram-journey-v220"><div class="journey-head-v220"><div><b>'+dep+' → '+arr+'</b><small>'+durationText(it.duration)+(walk?' · '+durationText(walk)+' à pied':'')+(transfers?' · '+transfers+' correspondance'+(transfers>1?'s':''):' · direct')+'</small></div><span class="pill">'+durationText(it.duration)+'</span></div><div class="journey-steps-v220">'+legs.map((l,idx)=>{const mode=String(l.mode||'').toUpperCase(),walking=['WALK','FOOT'].includes(mode),from=placeName(l.from)||'votre point de départ',to=placeName(l.to)||'destination',line=legName(l),head=l.headsign||l.trip?.headsign||'',stops=l.intermediateStops?.length||0,dur=durationText(l.duration);if(walking)return '<div class="journey-step-v220 walk"><span class="journey-dot-v220">🚶</span><div><b>Marchez '+dur+'</b><p>'+esc(idx===0?'Depuis votre adresse jusqu’à '+to:'De '+from+' jusqu’à '+to)+'</p></div></div>';return '<div class="journey-step-v220 transit"><span class="journey-dot-v220">'+(mode.includes('TRAM')?'🚋':'🚌')+'</span><div><b>'+transitModeLabelV220(mode)+(line?' '+esc(line):'')+'</b>'+(head?'<p>Direction <b>'+esc(head)+'</b></p>':'')+'<p><span class="journey-time-v220">'+fmtTime(l.startTime)+'</span> Montez à <b>'+esc(from)+'</b></p><p><span class="journey-time-v220">'+fmtTime(l.endTime)+'</span> Descendez à <b>'+esc(to)+'</b>'+(stops?' · '+stops+' arrêt'+(stops>1?'s':''):'')+'</p></div></div>'}).join('')+'</div></div>'}
function finderLocalTime(value){if(!value)return '';const s=String(value);if(/^\d{2}:\d{2}/.test(s))return s.slice(0,5);const d=new Date(s);return isNaN(d)?'':d.toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit',hour12:false})}
function familyStartTimeForFinder(fid,date){
 const m=(db.meetings||[]).find(x=>+x.family_id===+fid&&x.scheduled_date===date&&x.status!=='cancelled');
 if(m?.planned_start)return finderLocalTime(m.planned_start);
 const f=(db.families||[]).find(x=>+x.id===+fid);if(!f||!date)return '';
 const template=(db.templates||[]).find(t=>t.active&&t.family_type===f.family_type);if(!template)return '';
 let v=null;
 try{if(typeof activeVersion==='function')v=activeVersion(template,date)}catch(_){}
 if(!v){const weekday=new Date(date+'T12:00:00').getDay();v=(db.versions||[]).filter(x=>+x.template_id===+template.id&&String(x.effective_from||'0000-01-01')<=date&&(!x.effective_to||x.effective_to>=date)&&(+x.weekday%7)===weekday).sort((a,b)=>String(b.effective_from||'').localeCompare(String(a.effective_from||'')))[0]}
 if(!v?.start_time)return '';
 const change=(db.changes||[]).filter(x=>+x.template_version_id===+v.id&&x.old_date===date&&x.action==='modified').sort((a,b)=>String(b.changed_at||'').localeCompare(String(a.changed_at||'')))[0];
 return finderLocalTime(change?.new_start||v.start_time);
}
async function openRoutes(id){
 const f=(db.families||[]).find(x=>+x.id===+id),dest=familyPos(f);if(!proximityOrigin||!dest)return;
 const date=document.getElementById('finderDate')?.value||'',time=familyStartTimeForFinder(id,date),timeInput=document.getElementById('finderTime');
 if(timeInput)timeInput.value=time||'';
 if(!timeInput?.value)return alert('L’heure de début de cette FI n’est pas renseignée dans son modèle. Renseignez-la dans Rencontres & horaires avant de calculer les itinéraires.');
 modal.innerHTML='<div class="modal-card wide"><button class="close" onclick="closeModal()">×</button><h2>Itinéraires — '+esc(f.name)+'</h2><p class="muted">Arrivée souhaitée le '+esc(date)+' à '+esc(timeInput.value)+', selon l’heure de début enregistrée pour cette FI.</p><div class="route-tabs"><button class="ghost" onclick="loadRouteMode('+id+',\'TRANSIT\')">🚌🚋 SETRAM</button><button class="ghost" onclick="loadRouteMode('+id+',\'WALK\')">🚶 À pied</button><button class="ghost" onclick="loadRouteMode('+id+',\'BIKE\')">🚲 Vélo</button><button class="ghost" onclick="loadRouteMode('+id+',\'CAR\')">🚗 Voiture</button></div><div id="routeDetail"><p>Calcul de l’itinéraire…</p></div></div>';
 modal.classList.remove('hidden');loadRouteMode(id,'TRANSIT');
}
function decodePolyline6(s){let i=0,lat=0,lng=0,out=[];while(i<s.length){let b,shift=0,res=0;do{b=s.charCodeAt(i++)-63;res|=(b&31)<<shift;shift+=5}while(b>=32);lat+=(res&1)?~(res>>1):(res>>1);shift=0;res=0;do{b=s.charCodeAt(i++)-63;res|=(b&31)<<shift;shift+=5}while(b>=32);lng+=(res&1)?~(res>>1):(res>>1);out.push([lat/1e6,lng/1e6])}return out}
function legCoords(l){const g=l.legGeometry||l.geometry;if(g?.coordinates)return g.coordinates.map(x=>[x[1],x[0]]);if(typeof g?.points==='string'){try{return decodePolyline6(g.points)}catch(e){}}const a=l.from,b=l.to;if(a?.lat!=null&&a?.lon!=null&&b?.lat!=null&&b?.lon!=null)return [[+a.lat,+a.lon],[+b.lat,+b.lon]];return []}
function drawRouteMapV204(dest,route,transit=false){const el=document.getElementById('routeMapV204');if(!el)return;const m=L.map(el).setView(proximityOrigin,13);L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'© OpenStreetMap'}).addTo(m);L.marker(proximityOrigin).addTo(m).bindPopup('Départ');L.marker(dest).addTo(m).bindPopup('Arrivée');let lines=[];if(transit){for(const l of route.legs||[]){const pts=legCoords(l);if(pts.length>1){L.polyline(pts,{weight:5,opacity:.8,dashArray:(l.mode||'').toUpperCase()==='WALK'?'7 8':null}).addTo(m);lines.push(...pts)}}}else if(route.geometry?.coordinates){const pts=route.geometry.coordinates.map(x=>[x[1],x[0]]);L.polyline(pts,{weight:6,opacity:.85}).addTo(m);lines=pts}if(lines.length)m.fitBounds(L.latLngBounds(lines.concat([proximityOrigin,dest])),{padding:[25,25]});setTimeout(()=>m.invalidateSize(),50)}
async function directRouteV204(dest,mode){const p=mode==='CAR'?'car':mode==='BIKE'?'bike':'foot',coords=proximityOrigin[1]+','+proximityOrigin[0]+';'+dest[1]+','+dest[0],u='https://routing.openstreetmap.de/routed-'+p+'/route/v1/driving/'+coords+'?overview=full&geometries=geojson&steps=true';const r=await fetch(u);if(!r.ok)throw Error('Calcul indisponible');const j=await r.json();if(!j.routes?.length)throw Error('Aucun itinéraire trouvé');return j.routes[0]}
async function loadRouteMode(id,mode){
 const f=(db.families||[]).find(x=>+x.id===+id),dest=familyPos(f),box=document.getElementById('routeDetail');if(!box)return;
 box.innerHTML='<p class="muted">Calcul en cours…</p>';
 try{
  if(mode!=='TRANSIT'){
   const r=await directRouteV204(dest,mode),label=mode==='CAR'?'🚗 Voiture':mode==='BIKE'?'🚲 Vélo':'🚶 À pied';
   box.innerHTML='<div class="route-summary-v204"><b>'+label+'</b><span class="pill">'+durationText(r.duration)+'</span><span>'+((r.distance||0)/1000).toFixed(1)+' km</span></div><div id="routeMapV204" class="route-map-v204"></div>';drawRouteMapV204(dest,r,false);return;
  }
  const j=await motisRoute(dest,mode,true),all=(j.itineraries||j.direct||[]),seen=new Set(),its=[];
  for(const it of all){
   const key=(it.legs||[]).filter(l=>!['WALK','FOOT'].includes(String(l.mode||'').toUpperCase())).map(l=>[String(l.mode||'').toUpperCase(),legName(l),placeName(l.from),placeName(l.to)].join('|')).join('>');
   if(!key||seen.has(key))continue;seen.add(key);its.push(it);if(its.length===2)break;
  }
  if(!its.length)throw Error('Aucun itinéraire SETRAM distinct trouvé pour cette date et cette heure.');
  box.innerHTML='<div id="routeMapV204" class="route-map-v204"></div>'+its.map((it,i)=>'<div class="transit-option-v204"><div class="option-title-v204">Itinéraire '+(i+1)+'</div>'+itineraryCard(it)+'</div>').join('');
  drawRouteMapV204(dest,its[0],true);
 }catch(e){box.innerHTML='<div class="alert"><b>Itinéraire indisponible</b><div class="muted">'+esc(e.message)+'. Aucune durée n’est inventée.</div></div>'}
}
