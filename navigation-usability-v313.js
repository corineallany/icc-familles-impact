/* Navigation FI v313 — conserver l’interface d’origine, réparer seulement les commandes. */
(function(){
  function sidebar(){return document.querySelector('.sidebar')}
  function bind(){
    const brand=document.querySelector('.sidebar .brand');
    if(brand){brand.style.cursor='pointer';brand.title='Accueil';brand.onclick=function(){if(typeof go==='function')go('Accueil');document.body.classList.remove('fi-mobile-nav-open','fi-sidebar-collapsed')}}
    const header=document.querySelector('#workspace main header');
    if(header){
      let b=document.getElementById('fiSidebarToggle');
      if(!b){b=document.createElement('button');b.id='fiSidebarToggle';b.type='button';b.className='ghost';b.textContent='☰'}
      b.setAttribute('aria-label','Ouvrir le menu');b.title='Ouvrir le menu';
      b.onclick=function(){const open=document.body.classList.toggle('fi-mobile-nav-open');document.body.classList.remove('fi-sidebar-collapsed');b.setAttribute('aria-label',open?'Fermer le menu':'Ouvrir le menu');b.title=open?'Fermer le menu':'Ouvrir le menu'};
      const heading=header.firstElementChild;if(heading&&b!==heading)header.insertBefore(b,heading);else if(!b.parentElement)header.prepend(b);
    }
    const actions=document.querySelector('#workspace main header .header-actions');
    if(actions&&window.current!=='Accueil'){
      let b=document.getElementById('fiBackBtn');
      if(!b){b=document.createElement('button');b.id='fiBackBtn';b.type='button';b.className='ghost';b.textContent='←';actions.prepend(b)}
      b.title='Retour';b.setAttribute('aria-label','Retour à la page précédente');
      b.onclick=function(){const h=window.fiNavHistory;if(Array.isArray(h)&&h.length){const prev=h.pop();if(typeof go==='function')go(prev);if(Array.isArray(h)&&h.length&&h[h.length-1]===window.current)h.pop()}else if(typeof go==='function')go('Accueil')};
    }else if(actions&&window.current==='Accueil')document.getElementById('fiBackBtn')?.remove();
  }
  const brandGo=window.go;
  if(typeof brandGo==='function'){
    // Ne pas remplacer go : la navigation racine conserve son historique existant.
  }
  const baseRender=window.render;
  if(typeof baseRender==='function')window.render=function(){const r=baseRender.apply(this,arguments);setTimeout(bind,0);return r};
  document.addEventListener('DOMContentLoaded',bind);
  window.addEventListener('resize',()=>{if(window.innerWidth>900)document.body.classList.remove('fi-mobile-nav-open')});
  setTimeout(bind,0);
})();
