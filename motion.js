(() => {
  'use strict'
  const $ = sel => document.querySelector(sel)
  const all = sel => [...document.querySelectorAll(sel)]
  const root = document.documentElement
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const fine = matchMedia('(hover:hover) and (pointer:fine)')
  const scheme = matchMedia('(prefers-color-scheme: dark)')
  const storageKey = 'sb-portfolio-theme'
  const toggle = $('.light-switch')
  const isDark = () => root.dataset.theme === 'dark'
  function setMode(dark) {
    root.dataset.theme = dark ? 'dark' : 'light'
    toggle.setAttribute('aria-checked', String(dark))
    toggle.title = dark ? 'Switch to light mode' : 'Switch to dark mode'
    dispatchEvent(new Event('portfolio-theme'))
  }
  setMode(isDark())
  toggle.hidden = false
  const thumb=toggle.querySelector('.switch-thumb')
  let wipe, bounce
  function press() {
    if (reduced.matches || !thumb.animate) return
    bounce?.cancel()
    bounce = thumb.animate([
      {scale:'1'}, {scale:'1.19 .79',offset:.23},
      {scale:'.86 1.12',offset:.5}, {scale:'1.045 .97',offset:.76},
      {scale:'1'}
    ], {duration:430,easing:'ease-in-out'})
  }
  toggle.addEventListener('click', () => {
    if(wipe) return
    const next = !isDark()
    try { localStorage.setItem(storageKey, next ? 'dark' : 'light') } catch {}
    const apply = () => {setMode(next); press()}
    if (reduced.matches || !document.startViewTransition) return apply()
    const box=toggle.getBoundingClientRect()
    const x=box.left+box.width/2, y=box.top+box.height/2
    const end=Math.ceil(Math.hypot(Math.max(x, innerWidth-x), Math.max(y, innerHeight-y)))
    root.style.setProperty('--reveal-origin', x+'px '+y+'px')
    root.style.setProperty('--reveal-radius', end+'px')
    root.classList.add('theme-wipe')
    try {
      wipe = document.startViewTransition(()=>setMode(next))
      wipe.ready.catch(()=>{})
      wipe.finished.finally(()=>{root.classList.remove('theme-wipe');wipe=null}).catch(()=>{})
    } catch {
      root.classList.remove('theme-wipe')
      apply()
    }
  })
  function restoreTheme(){
    let mode
    try {mode=localStorage.getItem(storageKey)} catch {}
    const dark = mode ? mode==='dark' : scheme.matches
    if (dark !== isDark()) setMode(dark)
  }
  scheme.addEventListener('change',restoreTheme)
  addEventListener('pageshow',restoreTheme)
  addEventListener('storage',e=>{if(e.key===storageKey)restoreTheme()})
  reduced.addEventListener('change',()=>{if(reduced.matches){wipe?.skipTransition();bounce?.cancel()}})

  // Each tile has a stationary pair of halves and two leaves meeting at the axle.
  const title = $('#saint')
  if(title){
    const name = title.getAttribute('aria-label')
    const board = document.createElement('span')
    board.className='departures'
    board.setAttribute('aria-hidden','true')
    const run = !reduced.matches && (!location.hash || location.hash==='#route')
    let order=0
    for(const part of name.toUpperCase().split(' ')){
      const word=document.createElement('span')
      word.className='flap-word'
      for(const char of part){
        const cell=document.createElement('span')
        cell.className='flap'
        cell.textContent=char
        const prev='\u00a0'
        // A short beat between names keeps the two banks legible on phones.
        const delay = 38 + 42 * order++ + (board.childElementCount ? 55 : 0)
        cell.style.setProperty('--delay',delay+'ms')
        if(run){
          for(const [kind,letter] of [['under',prev],['out',prev],['in',char]]){
            const leaf=document.createElement('b')
            leaf.className='leaf-'+kind
            leaf.textContent=letter
            cell.append(leaf)
          }
        }
        word.append(cell)
      }
      board.append(word)
    }
    if(run){
      board.classList.add('turning')
      const settle=()=>{
        board.classList.remove('turning')
        board.querySelectorAll('b').forEach(el=>el.remove())
      }
      board.querySelector('.flap-word:last-child .flap:last-child .leaf-in')
        .addEventListener('animationend',settle,{once:true})
      setTimeout(settle,1500)
    }
    title.replaceChildren(board)
  }

  // Position one shared pill per group. The existing controls own selection and focus.
  function glide(group, selector, watch){
    if(!group) return
    const pill = document.createElement('span')
    pill.className='glider'
    pill.setAttribute('aria-hidden','true')
    group.append(pill)
    group.classList.add('gliding')
    let frame = 0
    function place(){
      frame=0
      const target=group.querySelector(selector)
      if(!target || !target.offsetWidth){
        group.classList.remove('has-choice')
        return
      }
      const a=target.getBoundingClientRect(), b=group.getBoundingClientRect()
      const pad=group.matches('.itinerary,.section-nav,.section-menu') ? 3 : 0
      pill.style.width=a.width+'px'
      pill.style.height=Math.max(1,a.height-2*pad)+'px'
      pill.style.transform='translate3d('+(a.left-b.left+group.scrollLeft-group.clientLeft)+'px,'+(a.top-b.top+pad+group.scrollTop-group.clientTop)+'px,0)'
      group.classList.add('has-choice')
    }
    function invalidate(){if(!frame) frame=requestAnimationFrame(place)}
    group.addEventListener('change',invalidate)
    new MutationObserver(invalidate).observe(group,{subtree:true,attributes:true,attributeFilter:watch})
    if('ResizeObserver' in window)new ResizeObserver(invalidate).observe(group)
    addEventListener('resize',invalidate)
    addEventListener('pageshow',invalidate)
    group.closest('dialog')?.addEventListener('toggle',invalidate)
    place()
  }
  glide($('.itinerary'),'a[aria-current]', ['aria-current'])
  glide($('.panel-filters'),'button[aria-pressed="true"]',['aria-pressed'])
  glide($('.categories'),'input:checked + label',['checked'])

  // Inner pages use the same moving plate, with a resting section and a
  // temporary pointer or keyboard destination. Links keep native navigation.
  const subnav=$('body:is(.inner,.show)>header nav[aria-label="Main"]')
  if(subnav){
    const more=subnav.querySelector('details')
    const summary=more.querySelector('summary')
    const menu=more.querySelector('div')
    const tabs=[...subnav.querySelectorAll(':scope > a')]
    const onGallery=document.body.classList.contains('show')
    const section=onGallery?subnav.querySelector('a[href$="gallery.html"]'):tabs[0]
    const compact=matchMedia('(max-width:900px)')
    const localLinks=[...menu.querySelectorAll('a')]
    section.setAttribute('aria-current',$('.folio-nav')?'location':'page')
    if(onGallery)localLinks[0].setAttribute('aria-current','page')
    subnav.classList.add('section-nav')
    menu.classList.add('section-menu')
    function follow(group,links,rest) {
      let current
      function set(el){
        if(current===el)return
        current?.removeAttribute('data-indicated')
        current=el
        current?.setAttribute('data-indicated','')
      }
      const reset=()=>set(links.find(a=>a.matches(':focus-visible'))||rest())
      for(const a of links){
        a.addEventListener('pointerenter',e=>{if(e.pointerType!=='touch')set(a)})
        a.addEventListener('pointerdown',()=>set(a))
        a.addEventListener('focus',()=>set(a))
      }
      group.addEventListener('pointerleave',reset)
      group.addEventListener('pointercancel',reset)
      group.addEventListener('focusout',()=>queueMicrotask(reset))
      addEventListener('pageshow',reset)
      more.addEventListener('toggle',reset)
      compact.addEventListener('change',reset)
      reset()
      glide(group,':scope > [data-indicated], :scope > details > summary[data-indicated]',['data-indicated','open'])
    }
    follow(subnav,[...tabs,summary],()=>compact.matches&&(more.open||onGallery)?summary:section)
    follow(menu,localLinks,()=>more.open?(menu.querySelector('[aria-current]')||localLinks[0]):null)
    document.addEventListener('pointerdown',e=>{if(more.open&&!more.contains(e.target))more.open=false})
    more.addEventListener('keydown',e=>{
      if(e.key==='Escape'&&more.open){e.preventDefault();more.open=false;summary.focus()}
    })
    more.addEventListener('focusout',e=>{if(e.relatedTarget&&!more.contains(e.relatedTarget))more.open=false})
    compact.addEventListener('change',()=>{more.open=false})
  }


  // The target stays still. Only the face of the button follows a fine pointer.
  for(const link of all('.desk a.open-desk, .exhibit .project-actions a.read, .entry-action')){
    const face=document.createElement('span')
    face.className='magnet-face'
    face.append(...link.childNodes)
    link.append(face)
    link.classList.add('magnet')
    const reset=()=>face.style.removeProperty('translate')
    link.addEventListener('pointermove',e=>{
      if(!fine.matches||reduced.matches||e.pointerType==='touch')return
      const r=link.getBoundingClientRect()
      const dx=Math.min(7,Math.max(-7,(e.clientX-r.left-r.width/2)*.12))
      const dy=Math.min(4,Math.max(-4,(e.clientY-r.top-r.height/2)*.19))
      face.style.translate=dx.toFixed(1)+'px '+dy.toFixed(1)+'px'
    })
    for (const ev of ['pointerleave','pointercancel','pointerdown','blur'])link.addEventListener(ev,reset)
    reduced.addEventListener('change',reset)
  }

  // Keep the native range input responsible for all values and keyboard behavior.
  const range = $('#pressure')
  if(range){
    const rail=range.parentElement
    let prev=range.valueAsNumber, time=0, timer
    function lean(){
      const now=performance.now(), val=range.valueAsNumber
      const fraction=(val-Number(range.min))/(Number(range.max)-Number(range.min))
      const delta=val-prev, elapsed=Math.max(12,Math.min(90,now-time))
      time=now
      prev=val
      rail.style.setProperty('--position', (fraction*100)+'%')
      rail.style.setProperty('--offset', (9-18*fraction)+'px')
      if(reduced.matches || !delta)return
      const tilt=Math.min(24,Math.max(-24,delta*1820/elapsed))
      rail.style.setProperty('--lean',tilt+'deg')
      rail.classList.add('dragging')
      clearTimeout(timer)
      timer=setTimeout(release,92)
    }
    function release(){
      rail.classList.remove('dragging')
      rail.style.setProperty('--lean','0deg')
    }
    range.addEventListener('input',lean)
    for(const ev of ['pointerup','pointercancel','blur'])range.addEventListener(ev,release)
    reduced.addEventListener('change',release)
    addEventListener('pageshow',()=>{lean();release()})
    lean()
    release()
    rail.classList.add('ready')
  }

  // Delay the placeholder so a cached resource paints without a flash.
  const observed=new WeakMap()
  function track(img){
    if(observed.has(img))return
    const host=img.closest('.model,.stand,.frame') || img
    let token=0, timer
    function pending(){
      if(!img.getAttribute('src')&&!img.getAttribute('srcset'))return
      const n=++token
      clearTimeout(timer)
      host.classList.remove('media-error')
      if(img.complete&&img.naturalWidth){host.classList.remove('media-wait');return}
      timer=setTimeout(()=>{
        if(n===token && img.isConnected && !img.complete)host.classList.add('media-wait')
      },150)
    }
    function ready(){
      clearTimeout(timer)
      const n=++token
      const finish=()=>{
        if(n!==token||!img.isConnected)return
        if(host.classList.contains('media-wait')&&!reduced.matches && img.animate)
          img.animate([{opacity:.24},{opacity:1}],{duration:200,easing:'ease-out'})
        host.classList.remove('media-wait','media-error')
      }
      if(img.decode && host.classList.contains('media-wait'))img.decode().then(finish,finish)
      else finish()
    }
    function error(){
      ++token
      clearTimeout(timer)
      host.classList.remove('media-wait')
      if(img.hasAttribute('src')&&img.isConnected)host.classList.add('media-error')
    }
    img.addEventListener('load',ready)
    img.addEventListener('error',error)
    observed.set(img,pending)
    if(img.complete&&!img.naturalWidth&&img.hasAttribute('src'))error()
    else if(!img.complete)pending()
  }
  // Native lazy images in closed dialogs or distant stops should not animate offscreen.
  const upcoming = 'IntersectionObserver' in window ? new IntersectionObserver(entries=>{
    for(const entry of entries)if(entry.isIntersecting){
      upcoming.unobserve(entry.target)
      track(entry.target)
    }
  },{rootMargin:'300px 0px'}) : null
  const photos='#see-map img,.shelf img,.frame img,.model img,.stand img,.campus-scene,.campus-view,.panel-grid img,.mini,.event-film img,#map-image,.viewer img,.evidence img,.miniature img'
  for(const img of all(photos)){
    if(upcoming && img.loading==='lazy' && !img.complete)upcoming.observe(img)
    else track(img)
  }
  const changes = new MutationObserver(records=>{
    for(const record of records){
      if(record.type==='attributes')observed.get(record.target)?.()
      else for(const node of record.addedNodes)if(node.matches?.(photos))track(node)
    }
  })
  for(const area of all('.viewer .display,.evidence,.project-visuals,.stand,.model')){
    changes.observe(area,{childList:true,subtree:true,attributes:true,attributeFilter:['src']})
  }
  const screen=$('.viewer .display')
  if(screen){
    let handle
    const clear=()=>{clearTimeout(handle);screen.classList.remove('buffering')}
    const busy=e=>{
      clear()
      const media=e.target
      handle=setTimeout(()=>{
        if(media.isConnected&&media.readyState<3) screen.classList.add('buffering')
      },180)
    }
    for(const ev of ['loadstart','waiting','stalled'])screen.addEventListener(ev,busy,true)
    for(const ev of ['playing','canplay','error','ended','emptied'])screen.addEventListener(ev,clear,true)
    screen.closest('dialog').addEventListener('close',clear)
  }
  // Only warm the selected table on a deliberate hover or keyboard focus.
  let anticipator
  for(const target of all('.desk .open-desk,.exhibit .read,.stand,.model')){
    const warm=()=>{
      clearTimeout(anticipator)
      if (reduced.matches||navigator.connection?.saveData)return
      anticipator=setTimeout(()=>{
        const slot=target.closest('[data-key]')||target
        const key=slot.dataset.key||target.getAttribute('href')?.match(/work\/([^/]+)/)?.[1]
        if(typeof lastTableScroll!=='undefined' && performance.now()-lastTableScroll<120)return
        if(key && typeof tableCamera!=='undefined')tableCamera.preload(key)
      },100)
    }
    target.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')warm()})
    target.addEventListener('focus',warm)
    for(const ev of ['blur','pointerleave'])target.addEventListener(ev,()=>clearTimeout(anticipator))
  }
  let pendingPage, watchdog
  function stopHandoff(){
    clearTimeout(pendingPage)
    clearTimeout(watchdog)
    root.classList.remove('loading-page')
  }
  function handoff(){
    stopHandoff()
    pendingPage=setTimeout(()=>root.classList.add('loading-page'),160)
    watchdog=setTimeout(stopHandoff,7500)
  }
  addEventListener('project-navigation',handoff)
  addEventListener('click',e=>{
    const link=e.target.closest('a[href]')
    if(!link||e.defaultPrevented||e.button||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey||link.target==='_blank')return
    if(link.origin===location.origin && link.pathname!==location.pathname && link.pathname.endsWith('.html'))handoff()
  })
  addEventListener('pageshow',stopHandoff)
  addEventListener('pagehide',stopHandoff)
})()
