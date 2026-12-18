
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
    if(history.state?.direct){
       history.replaceState(null,'',location.pathname+location.search)
       panel.close()
    }else if(history.state?.projects)history.back()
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
 if(location.hash==='#projects'&&!history.state?.projects){
    history.replaceState({projects:true,direct:true,position:scrollY,category:'all'},'')
 }
 addEventListener('popstate',restore)
 addEventListener('pageshow',restore)
 restore()
 const viewer=document.querySelector('.evidence')
 if(!viewer)return
 const img=viewer.querySelector('img'),video=viewer.querySelector('video'),box=img.parentElement
 const photos=[...document.querySelectorAll('[data-photo]')]
 const [dismiss,zoom,back,next]=viewer.querySelectorAll('button')
 let index=-1
 function reset(){
    video.oncanplay=null
    video.pause()
    if(video.hasAttribute('src')){
      video.removeAttribute('src')
      video.removeAttribute('poster')
      video.load()
    }
    video.hidden=true
    img.hidden=false
    img.classList.remove('zoom')
    zoom.textContent='Zoom in'
    zoom.setAttribute('aria-pressed','false')
 }
 function toggle(){
    // Use the full-resolution lossless still at both zoom levels.
    video.pause()
    video.hidden=true
    img.hidden=false
    const on=img.classList.toggle('zoom')
    zoom.textContent=on?'Fit to screen':'Zoom in'
    zoom.setAttribute('aria-pressed',String(on))
    box.scrollTo(0,0)
 }
 function showMedia(a){
    reset()
    index=photos.indexOf(a)
    img.alt=index<0?a.textContent.trim()+' certificate':a.querySelector('img').alt
    img.src=a.href
    viewer.setAttribute('aria-label',img.alt)
    back.hidden=next.hidden=index<0
    if(index<0){
      video.setAttribute('aria-label',img.alt)
      if(video.canPlayType('video/webm; codecs="vp9"')){
        video.poster=a.href
        video.src=a.dataset.webm
        video.oncanplay=()=>{
          if(!viewer.open||img.classList.contains('zoom'))return
          video.oncanplay=null
          video.hidden=false
          img.hidden=true
          video.play().catch(()=>{video.hidden=true;img.hidden=false})
        }
        video.load()
      }
    }
    if(!viewer.open)viewer.showModal()
    box.scrollTo(0,0)
 }
 for(const a of document.querySelectorAll('[data-photo],[data-webm]')){
    a.addEventListener('click',e=>{
       if(e.shiftKey||e.ctrlKey||e.metaKey||e.altKey)return
       e.preventDefault()
       showMedia(a)
    })
 }
 function change(di){if(index>=0)showMedia(photos[(index+di+photos.length)%photos.length])}
 back.onclick=()=>change(-1)
 next.onclick=()=>change(1)
 dismiss.onclick=()=>viewer.close()
 img.onclick=video.onclick=zoom.onclick=toggle
 video.onerror=()=>{video.hidden=true;img.hidden=false}
 viewer.onclick=e=>{if(e.target===viewer)viewer.close()}
 viewer.onclose=()=>{if(!viewer.open){reset();img.removeAttribute('src')}}
 viewer.onkeydown=e=>{
   if(index<0||!['ArrowLeft','ArrowRight'].includes(e.key)||img.classList.contains('zoom'))return
   e.preventDefault()
   change(e.key==='ArrowLeft'?-1:1)
 }

})()
