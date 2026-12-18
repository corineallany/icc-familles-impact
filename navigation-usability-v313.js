/* Navigation FI v314 — garder le menu d’origine et afficher Retour uniquement dans les modules. */
(function(){
  function bind(){
    // Le burger d’origine est conservé. Supprimer uniquement le bouton ajouté par les versions précédentes.
    document.getElementById('fiSidebarToggle')?.remove();
    const brand=document.querySelector('.sidebar .brand');
    if(brand){
      brand.style.cursor='pointer';
      brand.title='Accueil';
      brand.onclick=function(){
        if(typeof go==='function')go('Accueil');
        document.body.classList.remove('fi-mobile-nav-open','fi-sidebar-collapsed');
      };
    }
    const actions=document.querySelector('#workspace main header .header-actions');
    if(!actions)return;
    const onHome=(typeof current!=='undefined' && current==='Accueil');
    let back=document.getElementById('fiBackBtn');
    if(onHome){back?.remove();return;}
    if(!back){
      back=document.createElement('button');
      back.id='fiBackBtn';back.type='button';back.className='ghost fi-back';
      back.textContent='←';actions.prepend(back);
    }else if(back.parentElement!==actions){actions.prepend(back);}
    back.title='Page précédente';
    back.setAttribute('aria-label','Retour à la page précédente');
    back.onclick=function(){
      const history=window.fiNavHistory;
      const from=(typeof current!=='undefined'?current:null);
      const previous=Array.isArray(history)&&history.length?history.pop():'Accueil';
      if(typeof go==='function')go(previous);
      if(Array.isArray(history)&&history.length&&history[history.length-1]===from)history.pop();
      document.body.classList.remove('fi-mobile-nav-open');
    };
  }
  const baseRender=window.render;
  if(typeof baseRender==='function')window.render=function(){
    const result=baseRender.apply(this,arguments);
    setTimeout(bind,0);
    return result;
  };
  document.addEventListener('DOMContentLoaded',bind);
  setTimeout(bind,0);
})();
