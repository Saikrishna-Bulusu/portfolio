

(() => {
  'use strict'
  const $ = s => document.querySelector(s)
  const all = s => [...document.querySelectorAll(s)]
  const floor = $('#exhibition'), stage = $('.stage'), space = $('.space')
  const canvas = $('canvas'), ctx = canvas.getContext('2d')
  const posters = all('.stand'), copy = all('.exhibit'), dots = all('.map button')
  const last = copy.length - 1, marker = $('.map i')
  const prev = $('.prev'), next = $('.forward'), walk = $('.walk')
  const portrait = matchMedia('(max-width:720px) and (min-height:561px),(max-aspect-ratio:4/5)')
  const still = matchMedia('(prefers-reduced-motion: reduce)')
  if (!ctx || !last || !window.ResizeObserver) return
  let w, h, tablet, step, active = -1, camera = 0, requested = 0, frame = 0
  let lastPaint=0, settle, geometry, onFloor = true
  const clamp = (x, lo=0, hi=1) => Math.max(lo,Math.min(hi,x))
  const blend = (a,b,x) => a+(b-a)*x
  const budget=frameBudget()
  const room=p=>paintHall(ctx,w,h,geometry,tablet,p,budget(performance.now()))
  function layout(){
    if(!w) return
    const top = tablet ? $('.brand').getBoundingClientRect().bottom + 12 : 0
    const roomHeight = h-top
    const size = tablet ? Math.min(.85*w,roomHeight*.82) : Math.min(.422*w,h*.658)
    const ground = tablet ? h-.069*roomHeight-.36*Math.max(0,roomHeight-1.13*size) : .49*h+size*.465
    const middle = tablet ? .413*w : .604*w
    const eye= tablet ? ground-.451*size : .456*h
    geometry={ground,middle,eye,size}
  }
  function measure(){
    tablet=portrait.matches
    space.style.bottom=tablet ? stage.clientHeight-$('.exhibits').offsetTop+3+'px' : '0'
    w=space.clientWidth
    h=space.clientHeight
    const dpi=Math.min(tablet?1.12:1.4,devicePixelRatio||1,Math.sqrt(1150000/Math.max(1,w*h)))
    if(canvas.width!==Math.round(w*dpi))canvas.width=Math.round(w*dpi)
    if(canvas.height!==Math.round(h*dpi))canvas.height=Math.round(h*dpi)
    ctx.setTransform(dpi,0,0,dpi,0,0)
    layout()
  }
  function draw(p){
    const {ground,middle,eye,size}=geometry
    room(p)
    const bend=.054*Math.sin(.65*p)
    posters.forEach((model,i)=>{
      placeStand(model,i-p,last-i+1,geometry,bend)
    })
    marker.style.left=100*(p+.5)/(last+1)+'%'
    marker.style.transform='translateY('+(-10*Math.abs(Math.sin(p*Math.PI)))+'px)'
  }
  let paused=still.matches
  const toggle=$('.motion')
  const images=posters.map(exhibitionImage)
  const warm=i=>tableCamera.preload(posters[i].dataset.key)
  function sync(){
    const animated=active>=0&&!still.matches&&!posters[active].hasAttribute('data-static')
    const run=animated&&!paused&&onFloor&&!document.hidden&&!document.querySelector('dialog[open]')
    toggle.hidden=!animated
    toggle.title=paused?'Play models':'Pause models'
    toggle.setAttribute('aria-label',toggle.title)
    toggle.querySelector('path').setAttribute('d',paused?'M6 4L20 12 6 20Z':'M6 5h4v14H6zm8 0h4v14h-4z')
    images.forEach((show,i)=>show(i===active&&onFloor&&!document.hidden,run))
  }
  toggle.onclick=()=>{paused=!paused;sync()}
  still.addEventListener('change',()=>{paused=still.matches;sync()})
  document.addEventListener('visibilitychange',sync)
  for(const modal of document.querySelectorAll('dialog')){
    new MutationObserver(sync).observe(modal,{attributes:true,attributeFilter:['open']})
  }
  function select(n){
    if(n===active)return
    const focus=active>=0 && copy[active].contains(document.activeElement)
    active=n
    sync()
    copy.forEach((el,i)=>{
      el.hidden=i!==n
      if(i===n)dots[i].setAttribute('aria-current','step')
      else dots[i].removeAttribute('aria-current')
    })

    walk.querySelector('span').textContent=n===last?'Awards & Volunteering':'Scroll to explore'
    const title=copy[n].querySelector('h2').textContent
    $('.map input').value=n+1
    $('.map input').setAttribute('aria-valuetext',(n+1)+' of '+(last+1)+', '+title)
    $('#announcement').textContent=title
    if(focus) copy[n].querySelector('a').focus({preventScroll:true})
    // ResizeObserver handles changes in placard height.
  }
  let stageWidth=0,stageHeight=0
  function paint(){
    frame=0
    const target=tablePhase(requested,still.matches)
    const delta=target-camera
    const now=performance.now()
    const dt=Math.max(1,now-lastPaint)
    lastPaint=now
    camera=Math.abs(delta)<.003 || still.matches || Math.abs(delta)>1.2 || dt>300 ? target : camera+delta*(1-Math.exp(-dt/67))
    // A button or slider chooses the destination even when frames arrive late.
    select(Math.round(Math.abs(requested-Math.round(requested))<.004 ? requested : camera))
    if(onFloor && (delta!==0||!geometry.drawn)){draw(camera);geometry.drawn=true}
    if(camera!==target)queue()
  }
  function queue(){if(!frame)frame=requestAnimationFrame(paint)}
  function scroll(){
    if(stage.clientWidth!==stageWidth||stage.clientHeight!==stageHeight)return
    const r=floor.getBoundingClientRect()
    requested=clamp(-r.top/step,0,last)
    const inside=r.bottom>=stage.clientHeight-1
    if(inside!==onFloor) {
      document.body.classList.toggle('at-end',!inside)
      onFloor=inside
      geometry.drawn=false
      sync()
    }
    clearTimeout(settle)
    queue()
    const target=location.href,y=scrollY
    settle=setTimeout(()=>{
      if(onFloor&&location.href===target&&scrollY===y&&!tableCamera.busy&&location.hash.startsWith('#show-')){
        const hash='#show-'+posters[Math.round(requested)].dataset.key
        if(location.hash!==hash)history.replaceState(null,'',hash)
      }
    },160)
  }
  function resize(){
    const fraction=requested
    stageWidth=stage.clientWidth
    stageHeight=stage.clientHeight
    step=Math.max(375,Math.min(690,stage.clientHeight*.72))
    floor.style.height=(stage.clientHeight+last*step)+'px'
    measure()
    if(onFloor && fraction>0)window.scrollTo({top:floor.offsetTop+fraction*step,behavior:'instant'})
    scroll()
  }
  function jump(i){
    if(i>last) {$('#honours').scrollIntoView(); return}
    const n=clamp(i,0,last)
    window.scrollTo(0,floor.offsetTop+n*step)
    requested=n
    if(Math.abs(n-camera)>1.2){camera=n;geometry.drawn=false}
    lastPaint=performance.now()
    select(n)
    if(location.hash!=='#show-'+posters[n].dataset.key)history.replaceState(null,'','#show-'+posters[n].dataset.key)
    queue()
  }
  floor.classList.add('tour')
  select(0)
  resize()
  new ResizeObserver(resize).observe(stage)
  new ResizeObserver(()=>{if(tablet){measure();queue()}}).observe($('.exhibits'))
  addEventListener('scroll',scroll,{passive:true})
  addEventListener('pageshow',scroll)
  addEventListener('keydown',e=>{
    if(!onFloor || document.querySelector('dialog[open]') || tableCamera.busy || e.target.tagName==='INPUT' || e.altKey || e.metaKey || e.ctrlKey)return
    if(e.key==='ArrowRight' || e.key==='ArrowLeft'){
      e.preventDefault()
      jump((active+(e.key==='ArrowRight'?1:-1)+copy.length)%copy.length)
    }
  })
  dots.forEach((b,i)=>b.onclick=()=>jump(i))
  const sliderMode=matchMedia('(max-width:535px),(pointer:coarse)')
  const access=()=>dots.forEach(b=>{
    b.tabIndex=sliderMode.matches ? -1 : 0
    b.setAttribute('aria-hidden',String(sliderMode.matches))
  })
  access()
  sliderMode.addEventListener('change',access)
  $('.map input').oninput=e=>jump(Number(e.target.value)-1)
  prev.onclick=()=>jump((active+last)%copy.length)
  next.onclick=()=>jump((active+1)%copy.length)
  walk.onclick=()=>jump(active+1)
  function openTable(i,event){
    const key=posters[i].dataset.key
    tableCamera.open(copy[i].querySelector('.read'),posters[i],key,'#show-'+key,event)
  }
  function restoreTable(){
    if(location.hash.startsWith('#show-')){
      const wanted=copy.findIndex(x=>x.id==='table-'+location.hash.slice(6))
      if(wanted!==-1){camera=wanted;jump(wanted);select(wanted);draw(wanted)}
    }
  }
  window.addEventListener('pageshow',restoreTable)
  window.addEventListener('hashchange',restoreTable)
  posters.forEach((m,i)=>{
    m.onclick=()=>openTable(i)
    m.onpointerdown=e=>{if(e.pointerType!=='touch'&&!still.matches)warm(i)}
    copy[i].querySelector('.read').onclick=e=>openTable(i,e)
  })
  all('header details a').forEach(link=>link.onclick=()=>link.closest('details').open=false)
})()