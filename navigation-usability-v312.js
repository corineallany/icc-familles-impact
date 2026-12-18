/* Navigation ergonomique globale FI — retour fiable et menu burger explicite. */
(function(){
  const originalGo=window.go;
  window.go=function(page){
    const from=window.current;
    if(from&&page!==from&&Array.isArray(window.fiNavHistory)){
      window.fiNavHistory.push(from);
      if(window.fiNavHistory.length>40)window.fiNavHistory.shift();
    }
    if(typeof window.setPageHash==='function'){
      const hash=page==='Accueil'?'':'#'+encodeURIComponent(page);
      history.pushState({fiPage:page},'',location.pathname+location.search+hash);
    }
    if(typeof originalGo==='function')originalGo(page);
    document.body.classList.remove('fi-mobile-nav-open');
  };
  window.goBackFI=function(){
    const prev=Array.isArray(window.fiNavHistory)&&window.fiNavHistory.length?window.fiNavHistory.pop():'Accueil';
    if(typeof window.go==='function')window.go(prev);
    else{window.current=prev;render();navMenu();}
  };
  window.renderBackControl=function(){
    const h=document.querySelector('#workspace main header .header-actions');if(!h)return;
    let b=document.getElementById('fiBackBtn');
    if(window.current==='Accueil'){b?.remove();return}
    if(!b){b=document.createElement('button');b.id='fiBackBtn';b.type='button';b.className='ghost fi-back';b.setAttribute('aria-label','Revenir à la page précédente');b.title='Revenir à la page précédente';b.onclick=window.goBackFI;h.prepend(b)}
    b.textContent='← Retour';
  };
  window.bindHomeBrand=function(){
    const brand=document.querySelector('.sidebar .brand');
    if(brand){brand.classList.add('clickable');brand.title='Accueil et fermer le menu';brand.onclick=()=>{window.go('Accueil');document.body.classList.add('fi-sidebar-collapsed');document.body.classList.remove('fi-mobile-nav-open')}}
    const actions=document.querySelector('#workspace main header .header-actions');
    if(actions&&!document.getElementById('fiSidebarToggle')){
      const t=document.createElement('button');t.id='fiSidebarToggle';t.type='button';t.className='ghost fi-menu-toggle';t.title='Afficher ou masquer le menu';t.setAttribute('aria-label','Afficher ou masquer le menu');t.innerHTML='<span aria-hidden="true">☰</span><span class="fi-menu-label">Menu</span>';
      t.onclick=()=>{const closed=document.body.classList.contains('fi-sidebar-collapsed');document.body.classList.toggle('fi-sidebar-collapsed',!closed);document.body.classList.toggle('fi-mobile-nav-open',closed)};
      actions.appendChild(t);
    }
  };
  window.addEventListener('popstate',()=>{
    const page=typeof window.pageFromHash==='function'?window.pageFromHash():'Accueil';
    window.current=page;
    if(typeof render==='function')render();
    if(typeof navMenu==='function')navMenu();
    document.body.classList.remove('fi-mobile-nav-open');
  });
  const baseRender=window.render;
  window.render=function(){if(typeof baseRender==='function')baseRender();setTimeout(()=>{window.renderBackControl();window.bindHomeBrand()},0)};
  document.addEventListener('DOMContentLoaded',()=>{window.renderBackControl();window.bindHomeBrand()});
})();
