
(()=>{
 'use strict'
 const panel=document.querySelector('#project-panel')
 if(!panel?.showModal)return
 const items=[...panel.querySelectorAll('[data-topics]')]
 const chips=[...panel.querySelectorAll('[data-category]')]
 let previous=scrollY
 function filter(category){
    for(const b of chips)b.setAttribute('aria-pressed',String(b.dataset.category===category))
    for(const a of items)a.hidden=category!=='all'&&!a.dataset.topics.split(' ').includes(category)
 }
 chips.forEach(b=>b.onclick=()=>{
   filter(b.dataset.category)
   if(history.state?.projects)history.replaceState({...history.state,category:b.dataset.category},'')
 })
 function show(){
    previous=history.state?.position??scrollY
    if(!panel.open)panel.showModal()
    panel.scrollTop=0
    filter(history.state?.category||'all')
 }
 function restore(){
    if(location.hash==='#projects'&&history.state?.projects)show()
    else if(panel.open){
      panel.close()
      const y=previous
      requestAnimationFrame(()=>scrollTo({top:y,behavior:'instant'}))
    }
 }
 function close(){
    if(history.state?.projects)history.back()
    else panel.close()
 }
 panel.oncancel=e=>{e.preventDefault();close()}
 panel.querySelector('.panel-x').onclick=close
 panel.onclick=e=>{
    if(e.target!==panel)return
    const r=panel.getBoundingClientRect()
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()
 }
 document.addEventListener('click',e=>{
    const a=e.target.closest('a')
    if(!a||e.defaultPrevented||e.shiftKey||e.ctrlKey||e.metaKey||e.altKey)return
    if(!a.hasAttribute('data-panel')&&!a.getAttribute('href')?.endsWith('projects/index.html'))return
    if(a.closest('.folio-nav'))return
    e.preventDefault()
    if(a.closest('#info'))a.closest('#info').close()
    history.pushState({projects:true,position:scrollY,category:'all'},'','#projects')
    show()
 })
 addEventListener('popstate',restore)
 addEventListener('pageshow',restore)
 restore()
})()