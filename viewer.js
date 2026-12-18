(() => {
  const params=new URLSearchParams(location.search)
  const origin=params.get('from')
  const nav=document.querySelector('.folio-nav')
  const back=nav.querySelector('a')
  const next=nav.querySelector('div a:last-child')
  if(origin==='gallery'){
    back.href='../../gallery.html#show-'+nav.dataset.table
    next.href='../'+nav.dataset.gallery+'/index.html?from=gallery'
    for(const a of document.querySelectorAll('[data-return-table]'))a.href=back.href
  }else if(origin==='directory'){
    back.href='../../projects/index.html'
    back.textContent='← Back to projects'
    next.href='../'+nav.dataset.directory+'/index.html?from=directory'
  }
  const viewer=document.querySelector('.viewer')
  if (!viewer || !viewer.showModal) return
  const views=[...document.querySelectorAll('.project-visuals a[data-kind], .miniature')]
  const pane=viewer.querySelector('.display')
  const label=viewer.querySelector('.viewer-name')
  const adjacent=viewer.querySelector('.browse')
  let index=0
  function release(){
    const video=pane.querySelector('video')
    if(video){video.pause();video.removeAttribute('src');video.load()}
    pane.replaceChildren()
  }
  function show(i){
    index=(i+views.length)%views.length
    const item=views[index]
    const video=item.dataset.kind==='v'
    const title=item.querySelector('img').alt
    label.textContent=title
    release()
    const el=document.createElement(video?'video':'img')
    if(video){
      el.controls=true
      el.muted=true
      el.playsInline=true
      el.poster=item.querySelector('img').src
      el.setAttribute('aria-label',title)
    }else{
      el.alt=title
      if(item.dataset.kind==='i'){
        el.className='inspect'
        el.onload=()=>el.style.setProperty('--detail-size',Math.max(540,el.naturalWidth)+'px')
        el.setAttribute('role','button')
        el.tabIndex=0
        el.setAttribute('aria-pressed','false')
        function zoom(){
          const on=pane.classList.toggle('enlarged')
          el.setAttribute('aria-pressed',String(on))
          pane.scrollTo(on?(pane.scrollWidth-pane.clientWidth)/2:0,on?(pane.scrollHeight-pane.clientHeight)/2:0)
        }
        el.addEventListener('click',zoom)
        el.addEventListener('keydown',e=>{
          if(e.key==='Enter'||e.key===' '){e.preventDefault();zoom()}
        })
      }
    }
    pane.classList.remove('enlarged')
    el.src=item.href
    pane.append(el)
    if(!viewer.open)viewer.showModal()
    document.documentElement.classList.add('inspecting')
    if(video)el.play().catch(()=>{})
    pane.scrollTo(0,0)
  }
  views.forEach((a,i)=>a.onclick=e=>{
    if(e.metaKey||e.ctrlKey||e.altKey||e.shiftKey)return
    e.preventDefault()
    show(i)
  })
  adjacent.hidden=views.length<2
  viewer.querySelector('.before').onclick=()=>show(index-1)
  viewer.querySelector('.after').onclick=()=>show(index+1)
  viewer.querySelector('.close').onclick=()=>viewer.close()
  viewer.onclose=()=>{
    if(viewer.open)return
    release()
    document.documentElement.classList.remove('inspecting')
  }
  viewer.addEventListener('click',e=>{if(e.target===viewer||e.target===pane)viewer.close()})
  viewer.addEventListener('keydown',e=>{
    if(e.target.tagName==='VIDEO'||views.length<2)return
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();show(index+(e.key==='ArrowRight'?1:-1))}
  })
})()