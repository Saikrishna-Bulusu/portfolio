(() => {
 'use strict'
 const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)]
 const clamp=(x,lo=0,hi=1)=>Math.max(lo,Math.min(hi,x)),blend=(a,b,t)=>a+(b-a)*t
 const still=matchMedia('(prefers-reduced-motion:reduce)')
 const posters=all('.desk')
 const ease=t=>t*t*(3-2*t)
 function openTable(i,event){
    const key=posters[i].dataset.key
    const pic=$('.model[data-key="'+key+'"]')
    tableCamera.open(posters[i].querySelector('.open-desk'),pic,key,'#at-'+key,event)
 }
 posters.forEach((m,i)=>{
   const a=m.querySelector('.open-desk')
   a.onpointerdown=()=>tableCamera.preload(m.dataset.key)
   a.onclick=e=>openTable(i,e)
 })
 all('header details a').forEach(link=>link.onclick=()=>link.closest('details').open=false)
 const map=$('#print')
 $('#see-map').onclick=e=>{
   if(!map.showModal||e.ctrlKey||e.metaKey)return
   e.preventDefault()

   map.showModal()
   $('#map-image').loading='eager'
 }
 $('#print button').onclick=()=>map.close()
 map.onclick=e=>{if(e.target===map)map.close()}
 const mapImage=$('#map-image'),zoom=$('.map-zoom')
 function zoomMap(on){
   mapImage.classList.toggle('actual',on)
   zoom.setAttribute('aria-pressed',String(on))
   zoom.textContent=on?'Fit map':'Zoom in'
   if(!on)mapImage.parentElement.scrollTo(0,0)
 }
 mapImage.onclick=zoom.onclick=()=>zoomMap(!mapImage.classList.contains('actual'))
 map.onclose=()=>zoomMap(false)
 const info=$('#info')
 const panels=all('.popup')
 function details(target){
   if(!target||!info.showModal)return
   info.setAttribute('aria-labelledby',target.id+'-title')
   target.querySelector('h2').id=target.id+'-title'
   if(info.firstElementChild && info.firstElementChild!==target) $('.extras').append(info.firstElementChild)
   info.append(target)
   info.showModal()
   if(target.id==='contact')target.querySelector('textarea').focus({preventScroll:true})
 }
 panels.forEach(panel=>{
    panel.querySelector('.dismiss').onclick=e=>{if(info.open){e.preventDefault();info.close()}}
 })
 all('.meet a[href^="#"]').forEach(a=>a.onclick=e=>{
    if(!info.showModal||e.ctrlKey||e.metaKey)return
    e.preventDefault();details($(a.hash))
 })
 info.onclick=e=>{if(e.target===info)info.close()}
 info.onclose=()=>{if(!info.open && info.firstElementChild)$('.extras').append(info.firstElementChild)}
 function deepLink(){
   if(!['#about','#contact'].includes(location.hash)||info.open)return
   const key=location.hash
   history.replaceState(null,'',location.pathname+location.search+'#route')
   details($(key))
 }
 addEventListener('hashchange',deepLink)
 deepLink()
 const exhibitions=[]
 let paused=false
 const behind=$('body>header')
 const tileLabel=a=>a.querySelector('h3').textContent

 for(const floor of all('.desks')){
    const stage=floor.querySelector('.curved'),canvas=stage.querySelector('canvas')
    const ctx=canvas.getContext('2d',{alpha:false})
    const items=[...floor.querySelectorAll('.desk')],dots=[...floor.querySelectorAll('[data-target]')]
    const last=items.length-1
    const prev=floor.querySelector('.before-desk'),next=floor.querySelector('.after-desk'),toggle=floor.querySelector('.hold')
    const place=floor.closest('.stop')
    let active=-1,start=0,step=0,end=0,visible=false,prevP=-1,geometry,w,h,tablet
    const aisle=document.createElement('div')
    aisle.className='aisle'
    canvas.after(aisle)
    const stands=items.map((item,i)=>{
      const m=item.querySelector('.model')
      m.dataset.key=item.dataset.key
      aisle.append(m)
      m.onclick=()=>i===active?openTable(posters.indexOf(item)):jump(i)
      m.onpointerdown=e=>{if(e.pointerType!=='touch'&&i===active&&!still.matches)tableCamera.preload(item.dataset.key)}
      return m
    })
    const images=stands.map(exhibitionImage)
    let cam=0,lastPaint=0,stageHeight=0,held=null
    function motion(){
      const moving=!items[active].hasAttribute('data-static')&&!still.matches
      toggle.hidden=!moving
      toggle.textContent=paused?'▶':'Ⅱ'
      toggle.setAttribute('aria-label',paused?'Play models':'Pause models')
      const running=visible&&!document.hidden&&!document.querySelector("dialog[open]")
      images.forEach((show,i)=>show(i===active&&running,moving&&!paused))
    }
    function activate(n){
      if(n===active)return
      const focused=active>=0&&items[active].contains(document.activeElement)
      const from=active
      active=n
      items.forEach((item,i)=>{
        item.setAttribute('aria-hidden',String(i!==active))
        item.inert=i!==active
        if(i===active)dots[i].setAttribute('aria-current','step')
        else dots[i].removeAttribute('aria-current')
      })
      stage.dataset.active=items[n].dataset.key
      const index=posters.indexOf(items[n])
      prev.title='Previous table · '+tileLabel(posters.at(index-1))
      next.title='Next table · '+tileLabel(posters[(index+1)%posters.length])
      floor.querySelector('.active-title').textContent=tileLabel(items[n])
      if(visible&&from>=0&&!still.matches&&items[n].animate){
        const dir=n>from?1:-1
        items[n].querySelector('.placard').animate([
          {opacity:.12,transform:'translateY('+(dir*10)+'px)'},{opacity:1,transform:'none'}],
          {duration:220,easing:'ease-out'})
      }
      if(focused)items[n].querySelector('a').focus({preventScroll:true})
      motion()
    }
    function dimensions(){
      w=canvas.clientWidth;h=canvas.clientHeight
      tablet=matchMedia('(max-width:720px) and (orientation:portrait)').matches
      const roomH=stage.querySelector('.station').offsetHeight
      stage.style.removeProperty('--sign')
      const textHeight=Math.max(...items.map(x=>x.querySelector('.placard').scrollHeight))
      const headroom=tablet?Math.min(h,roomH-textHeight-6-(last?0:16)):roomH
      const size=tablet?Math.min(.78*w,.833*headroom):Math.min(w*(h<430?.363:.42),.83*roomH)
      const ground=headroom*.5+size*.448
      geometry={offsetX:aisle.getBoundingClientRect().left,ground,eye:ground-.483*size,middle:w*(tablet?(last?.422:.50):(h<430?.729:last?.641:.694)),size}
      aisle.style.height=headroom+'px'
      if(tablet)stage.style.setProperty('--sign',textHeight+'px')
      const ratio=Math.min(tablet?1.12:1.4,devicePixelRatio||1,Math.sqrt(1150000/Math.max(1,w*h)))
      geometry.ratio=ratio
      step=Math.round(clamp(stage.clientHeight*.64,300,630))
      const lead=last?Math.round(step*.12):0
      stageHeight=stage.offsetHeight
      floor.style.height=(stageHeight+last*step+lead*2)+'px'
      floor.querySelectorAll('.table-anchor').forEach((anchor,i)=>anchor.style.top=(i*step+lead)+'px')
      start=floor.getBoundingClientRect().top+scrollY-behind.offsetHeight+lead
      if(!last)geometry.offsetY=start
      end=start+last*step
      prevP=-1
    }
    function remember(){
      if(document.querySelector('dialog[open]')||scrollY<start-step*.24||scrollY>end+step*.24)return

      const key=items[clamp(Math.round((scrollY-start)/step),0,last)].dataset.key
      const current='#at-'+key
      if(location.hash!==current)history.replaceState(null,'',current)
    }
    function fraction(){
      return held
    }
    function restore(p){scrollTo({top:start+p*step,behavior:'instant'})}
    function paint(force=false){
      const p=clamp((scrollY-start)/step,0,last)
      held=scrollY>=start-step*.24&&scrollY<=end+step*.24 ? p : null
      const shown=scrollY>start-stageHeight*.85&&scrollY<end+stageHeight*.82
      if(shown!==visible){visible=shown;motion()}
      const target=tablePhase(p,still.matches||force)
      const diff=target-cam
      const now=performance.now()
      const dt=Math.max(1,now-lastPaint)
      lastPaint=now
      cam=force||!shown||still.matches||Math.abs(diff)>1.2||Math.abs(diff)<.002||dt>300?target:cam+diff*(1-Math.exp(-dt/55))
      if(!tableCamera.busy)activate(Math.round(Math.abs(p-Math.round(p))<.004?p:cam))
      if(shown&&cam!==prevP){
        if(ctx){
          const ratio=geometry.ratio
          const width=Math.round(w*ratio),height=Math.round(h*ratio)
          if(canvas.width!==width || canvas.height!==height){
            canvas.width=width;canvas.height=height
            ctx.setTransform(ratio,0,0,ratio,0,0)
          }
          paintHall(ctx,w,h,geometry,tablet,cam,lightFrame)
        }
        const bend=.054*Math.sin(.65*cam)
        stands.forEach((m,i)=>placeStand(m,i-cam,last-i+1,geometry,bend))
        prevP=cam
      }
      if(cam!==target)queue()
    }
    function jump(n,instant=false){
      const i=clamp(n,0,last)
      const route='#at-'+items[i].dataset.key
      if(location.hash!==route)history.replaceState(null,'',route)
      scrollTo({top:start+i*step,behavior:'instant'})
      lastPaint=performance.now()
      activate(i)
      paint(instant)
    }
    function adjacent(direction){
      const n=active+direction
      if(n>=0&&n<=last){jump(n);return}
      const index=(posters.indexOf(items[active])+direction+posters.length)%posters.length
      const target=posters[index]
      const dest=exhibitions.find(e=>e.items.includes(target))
      dest.jump(dest.items.indexOf(target),true)
      target.querySelector('.open-desk').focus({preventScroll:true})
    }
    function arrows(e){
      if(e.defaultPrevented||scrollY<start-stageHeight*.36||scrollY>end+stageHeight*.30)return
      if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
        e.preventDefault();adjacent(e.key==='ArrowLeft'?-1:1)
      }
    }
    dots.forEach((b,i)=>b.onclick=()=>jump(i))
    prev.onclick=()=>adjacent(-1)
    next.onclick=()=>adjacent(1)
    toggle.onclick=()=>{paused=!paused;exhibitions.forEach(x=>x.motion())}
    if(!last)floor.querySelector('.points').hidden=true
    floor.classList.add('mounted')
    activate(0)
    exhibitions.push({dimensions,paint,fraction,restore,jump,items,arrows,motion,place,remember})
 }
 function arrange(){exhibitions.forEach(e=>e.dimensions())}
 function focusDesk(){
    if(!location.hash.startsWith('#at-'))return
    const key=location.hash.slice(4)
    for(const e of exhibitions){
        const i=e.items.findIndex(item=>item.dataset.key===key)
        if(i>=0){e.jump(i,true);return}
    }
 }
 addEventListener('keydown',e=>{
    if(document.querySelector('dialog[open]')||tableCamera.busy||e.altKey||e.metaKey||e.ctrlKey)return
    exhibitions.forEach(x=>x.arrows(e))
 })
 addEventListener('popstate',()=>clearTimeout(settled))
 addEventListener('hashchange',focusDesk)
 addEventListener('pageshow',e=>{if(!e.persisted)focusDesk()})
 document.addEventListener('visibilitychange',()=>exhibitions.forEach(e=>e.motion()))
 still.addEventListener('change',()=>exhibitions.forEach(e=>e.motion()))
 const stage=$('.inflight'),svg=$('#window-map'),body=$('body')
 const stops=all('.itinerary a')
 const air=$('#airliner'),car=$('#auto'),cycle=$('#bike'),vehicle=$('#vehicle'),ctx=air.getContext('2d')
 const towns=$('#towns'),art=$('#arrival-art'),ground=$('#ground'),veil=$('#veil'),local=$('#local'),group=$('#route-overlay')
 const path=$('.trail-base'),trail=$('.trail'),title=$('.leg-name'),dotted=$('.dotted')
 const farm=$('#farms'),street=$('.street'),intro=$('.intro-words'),hint=$('.onward')
 const plane=new Image(),bank=new Image()
 const ride=street.querySelector('image[data-ride-src]')
 function prepareMap(){
   if(!ride||ride.hasAttribute('href'))return
   ride.setAttribute('href',ride.dataset.rideSrc)
   // The lightbox uses this same map. Decode it during the approach so the
   // first bicycle frame doesn't have to decode it inside the SVG scene.
   mapImage.loading='eager'
   if(mapImage.decode)mapImage.decode().catch(()=>{})
 }
 if(ride && 'IntersectionObserver' in window){
   const approach=new IntersectionObserver(entries=>{
     if(entries.some(entry=>entry.isIntersecting)){prepareMap();approach.disconnect()}
   },{rootMargin:'120% 0px'})
   approach.observe($('#bits'))
 }else prepareMap()
 let routeLength=0,lastPosition=[],landmark=-1
 // Start decoding before a landmark is needed. Avoid blocking the first
 // animation frame on a large transparent image.
 if('IntersectionObserver' in window && !still.matches){
   const passages=all('.passage')
   const arrival=new IntersectionObserver(entries=>{
     for(const {target,isIntersecting} of entries){
       if(!isIntersecting)continue
       arrival.unobserve(target)
       const img=art.children[passages.indexOf(target)]
       if(img?.decode)img.decode().catch(()=>{})
       if(!navigator.connection?.saveData){
         const next=target.nextElementSibling
         for(const photo of next.querySelectorAll('.campus-view,.campus-scene,.uts-tower')){
           photo.loading='eager'
           if(photo.decode)photo.decode().catch(()=>{})
         }
       }
     }
   },{rootMargin:'40% 0px'})
   passages.forEach(p=>arrival.observe(p))
 }
 const chennai=[80.27,13.08],blr=[77.59,12.97],delhi=[77.1,28.56],campus=[75.59,28.36],syd=[151.2,-33.87]
 const indian=[78.2,20.5],north=[76.35,28.5]
 const fmt=(p)=>p.map(v=>v.toFixed(2)).join(' ')
 const offset=(x,y)=>'translate('+x+' '+y+')'
 const ramp=(u,a,b)=>ease(clamp((u-a)/(b-a)))
 const size=(a,b,t)=>a*Math.pow(b/a,t)
 const text=(el,str)=>{if(el.textContent!==str)el.textContent=str}
 const NS='http://www.w3.org/2000/svg'
 let bounds=[]
 let W,H,small,factor,frame=-1,seed='',mid,india,wide,out,ranges,scheduled=false,ready=false
 function between(a,b,t){
    return [blend(a[0],b[0],t),blend(a[1],b[1],t),size(a[2],b[2],t),blend(a[3],b[3],t)]
 }
 function project([x,y],[cx,cy,k,r]){
    const rad=r*Math.PI/180,co=Math.cos(rad),si=Math.sin(rad)
    return [W*.5+((x-cx)*co-(cy-y)*si)*k,H*.5+((x-cx)*si+(cy-y)*co)*k]
 }
 function camera([x,y,k,r]){
    ground.setAttribute('transform',offset(W*.5,H*.5)+' rotate('+r+') scale('+k+') '+offset(-180-x,y-90))
 }
 function point(name,xy,dx,dy,region=''){
    const g=document.createElementNS(NS,'g')
    const align=dx<0?'end':dx>0?'start':'middle'
    g.setAttribute('transform',offset(...xy)+' scale('+factor+')')
    g.innerHTML='<use href="#pin"/><text x="'+dx+'" y="'+dy+'" text-anchor="'+align+'">'+name+'</text>'+
      (region?'<text class="country" x="'+dx+'" y="'+(dy+20)+'" text-anchor="'+align+'">'+region+'</text>':'')
    towns.append(g)
 }
 // Sample each path once on a route or viewport change. Subsequent frames
 // use interpolation, avoiding forced layout between SVG and HTML writes.
 let routePoints=[]
 const samples=128
 function alongRoute(t){
    const x=t*samples,i=Math.min(samples-1,Math.floor(x)),a=routePoints[i],b=routePoints[i+1]
    return {x:blend(a.x,b.x,x-i),y:blend(a.y,b.y,x-i)}
 }
 function track(d){
    for(const p of [trail,path,dotted])p.setAttribute('d',d)
    const L=routeLength=path.getTotalLength()
    routePoints=Array.from({length:samples+1},(_,i)=>path.getPointAtLength(i*L/samples))
    trail.setAttribute('stroke-dasharray',L+' '+L)
    return L
 }
 function drawJet(x,y,angle,width,index,lift){
    if(index!==frame){
      const side=bank.naturalWidth/5
      ctx.clearRect(0,0,600,600)
      if(ready){ctx.drawImage(bank,index%5*side,Math.floor(index/5)*side,side,side,0,0,600,600);frame=index}
      else if(plane.naturalWidth)ctx.drawImage(plane,0,0)
    }
    if(air.hidden)air.hidden=false
    air.style.transform='translate3d('+(x-300)+'px,'+(y-300-lift)+'px,0) rotate('+angle+'deg) scale('+width/600+')'
    air.style.filter=lightFrame?'none':'drop-shadow(0 25px 14px #163d5360)'
 }
 function move(u,amount,isAir=false,isCycle=false){
    const length=routeLength
    const a=alongRoute(u)
    const s=alongRoute(clamp(u-.009))
    const b=alongRoute(clamp(u+.009))
    const angle=Math.atan2(b.y-s.y,b.x-s.x)*180/Math.PI
    const lift=Math.sin(u*Math.PI)
    if(isAir){
       const frame=Math.round(24*(1-.89*lift))
       drawJet(a.x,a.y,angle-10,factor*(76+148*lift)*amount,frame,lift*25*factor)
    }else{
       vehicle.setAttribute('transform',offset(a.x,a.y)+' rotate('+(isCycle?0:angle)+') scale('+Math.max(.001,amount*.85*factor)+')')
       $('#pedal').setAttribute('transform','rotate('+(u*1900)+' 3 6)')
    }
    trail.setAttribute('stroke-dashoffset',(1-clamp(u))*length)
 }
 function pop(n,x,t){
    const s=1-Math.pow(1-t,3)+.26*Math.sin(t*Math.PI*1.5)*(1-t)
    if(t && art.hidden)art.hidden=false
    if(!t && !art.hidden)art.hidden=true
    if(!t)return
    if(landmark!==n){
      landmark=n
      ;[...art.children].forEach((el,i)=>el.hidden=n!==i)
    }

    const size=Math.min(factor,(H*.51-66)/263,W/(n===2?422:353))
    art.style.transform='translate3d('+x+'px,'+H*.51+'px,0) scale('+Math.max(.001,s*size)+')'
 }
 function leg(name,msg,mode,position,alpha=1){
   const change=seed!==name
   if(change){
     seed=name
     svg.dataset.segment=name
     text(title,msg)
     towns.replaceChildren()
     local.setAttribute('visibility',['car','bike'].includes(mode)?'visible':'hidden')
     farm.style.display=mode==='car'?'':'none'
     if(mode==='bike')prepareMap()
     street.style.display=mode==='bike'?'':'none'
     car.style.display=mode==='car'?'':'none'
     cycle.style.display=mode==='bike'?'':'none'
     vehicle.style.display=['car','bike'].includes(mode)?'':'none'
   }
   if(change && !art.hidden)art.hidden=true
   if(change)air.hidden=mode!=='cover'&&mode!=='air'
   group.setAttribute('visibility','visible')
   group.style.opacity=title.style.opacity=air.style.opacity=String(alpha)
   veil.style.opacity=mode==='cover'?'1':'0'
   // With an opaque local map, the globe underneath cannot be seen.
   if(!(mode==='car'&&alpha===1) && (change || position.some((v,i)=>v!==lastPosition[i]))){
     camera(position)
     lastPosition=position
   }
   return change
 }
 function cover(t,markers=1){
    const fade=1-ramp(t,0,.153)
    if(leg('world','','cover',between(mid,india,ramp(t,.06,.25)),fade*markers)){
       const a=project(campus,mid),b=project(syd,mid)
       point('Pilani',a,0,29,'INDIA');point('Sydney',b,0,29,'AUSTRALIA')
       const cx=small?.93:.907
       track('M'+fmt(a)+' C'+fmt([W*.48,small?H*.12:H*.139])+' '+fmt([cx*W,H*(small?.147:.195)])+' '+fmt([cx*W,H*.50])+' Q'+fmt([cx*W,b[1]*.99])+' '+fmt(b))
    }
    const u=(small?.239:.358)+.16*ramp(t,0,.16),n=routeLength
    const p=alongRoute(u),q=alongRoute(u+.005)
    trail.setAttribute('stroke-dashoffset',n)
    veil.style.opacity=String(fade)
    drawJet(p.x,p.y,Math.atan2(q.y-p.y,q.x-p.x)*180/Math.PI-19,Math.min(W*.43,H*.318,325)*(1+.42*(1-fade)),Math.round(10+12*(1-fade)),5)
 }
 function indiaFlight(t){
    const a=project(chennai,india),b=project(blr,india),d=project(delhi,india)
    const show=ramp(t,.17,.255)*(1-ramp(t,.555,.64))
    if(leg('india','Chennai → Bengaluru → Delhi','air',between(mid,india,ramp(t,.06,.25)),show)){
      point('Chennai',a,15,8);point('Bengaluru',b,-16,8);point('Delhi',d,22,-14)
      track('M'+fmt(a)+' Q'+fmt([W*.51,a[1]-52*factor])+' '+fmt(b)+' Q'+fmt([W*.19,H*.4])+' '+fmt(d))
    }
    const u=clamp((t-.216)/.365)
    const f=u<.32?.202*ramp(u,0,.32):.202+.798*ramp(u,.32,1)
    move(f,show,true)
 }
 function road(t,back){
    const end=back?wide:[...campus,185,0],from=back?[...campus,185,0]:india
    const k=Math.min(W/742,H/540)
    const pos=x=>[W*.5+(x[0]-450)*k,H*.5+(x[1]-315)*k]
    const s=ramp(t,0,.175),done=ramp(t,.76,1),v=s*(1-done)
    const z=t<.2?between(from,[...north,130,0],s):between([...north,130,0],end,done)
    if(leg(back?'return':'car',back?'Pilani → Delhi':'Delhi → Pilani','car',z,v)){
       const a=pos([675,287]),b=pos([230,344])
       point('Delhi',a,0,-55);point('Pilani',b,0,39)
       const pts=[a,pos([601,291]),pos([558,237]),pos([486,324]),pos([420,407]),pos([359,313]),b]
       if(back)pts.reverse()
       track('M'+fmt(pts[0])+' C'+pts.slice(1).map(fmt).join(' '))
    }
    const zoom=k*(1+(!back?done:1-s)*.6)
    local.style.opacity=String(back?1-done:s)
    local.setAttribute('transform',offset(W*.5,H*.5)+' scale('+zoom+') '+offset(-450,-315))
    move(ramp(t,.14,.80),v)
    if(!back)pop(0,W*.50,ramp(t,.745,.98))
 }
 function bike(t){
    const v=ramp(t,0,.12)*(1-ramp(t,.78,.94))
    const changed=leg('cycle','BITS Pilani → CSIR–CEERI','bike',[...campus,91,0],v)
    // Register the cycling route to the landmarks on the illustrated map.
    const k=Math.max(W/1080,H/714,Math.min(W/269,H/286))
    const left=Math.min(0,Math.max(W-1080*k,W*.5-148*k))
    const top=Math.min(0,Math.max(H-714*k,H*.51-360*k))
    const pos=(x,y)=>[left+x*k,top+y*k]
    if(changed){
      const a=pos(204,424),b=pos(71,317)
      point('BITS Pilani',a,0,46);point('CEERI',b,0,-59)
      track('M'+fmt(a)+' C'+[pos(193,394),pos(195,367),pos(187,345)].map(fmt).join(' ')+
        ' S'+fmt(pos(152,337))+' '+fmt(pos(134,344))+' Q'+fmt(pos(104,354))+' '+fmt(b))
    }
    if(changed)local.setAttribute('transform',offset(left,top)+' scale('+k+')')
    local.style.opacity=String(ramp(t,0,.16)*(1-ramp(t,.84,1)))
    move(ramp(t,.1,.78),v,false,true)
    pop(1,W*.5,ramp(t,.79,.99))
 }
 function ocean(t){
    const show=ramp(t,0,.15)*(1-ramp(t,.69,.82))
    if(leg('sydney','Delhi → Sydney','air',between(wide,out,ramp(t,.72,1)),show)){
      const a=project(delhi,wide),b=project(syd,wide)
      point('Delhi',a,0,-54);point('Sydney',b,0,36)
      track('M'+fmt(a)+' Q'+fmt([W*.72,H*.12])+' '+fmt(b))
    }
    move(ramp(t,.09,.75),show*1.21,true)
    pop(2,W*.5,ramp(t,.79,1))
 }
 let measuring=false,mainHeight=0
 const budget=frameBudget()
 let lastScene='',selectedStop,lightFrame=false
 function layout(){
    const width=document.documentElement.clientWidth
    const keep=W && (width!==W||stage.clientHeight!==H) ? exhibitions.map(e=>e.fraction()):[]
    W=width;H=stage.clientHeight
    small=W<730&&W<H
    factor=clamp(Math.min(W/810,H/650),.72,1.18)
    svg.setAttribute('viewBox','0 0 '+W+' '+H)

    const dx=W*(small?.65:.69),dy=H*(small?.567:.494)
    const deg=(Math.atan2(dy,dx)-Math.atan2(62.23,75.61))*180/Math.PI
    mid=[113.395,-2.755,Math.hypot(dx,dy)/Math.hypot(75.61,62.23),deg]
    india=[...indian,Math.min(W/19,H/31),0]
    wide=[114,-3,Math.min(W/109,H/114),0]
    out=[...syd,Math.min(W/11,H/13),0]
    seed=''
    lastScene=''
    arrange()
    keep.forEach((p,i)=>{if(p!=null)exhibitions[i].restore(p)})
    ranges=['south','cross','east'].map(id=>{
       const el=$('#'+id),y=el.getBoundingClientRect().top+scrollY
       return id==='south'?[0,y+el.offsetHeight-H*.65]:[y-H*.29,el.offsetHeight-H*.32]
    })
    bounds=stops.map(a=>$(a.hash).getBoundingClientRect().top+scrollY)
    draw()
 }
 function draw(){
    scheduled=false
    lightFrame=budget(performance.now())
    if(document.documentElement.clientWidth!==W){requestLayout();return}
    const y=Math.max(0,scrollY)
    const current=stops.filter((_,i)=>bounds[i]<y+H*.46).pop()

    const [south,b,c]=ranges.map(([start,len])=>clamp((y-start)/len))
    const roof=(bounds[c>0?2:b>0?1:0]-y)/H
    exhibitions.forEach(e=>e.paint())
    if(current!==selectedStop){
      selectedStop?.removeAttribute('aria-current')
      current?.setAttribute('aria-current','location')
      selectedStop=current
    }
    body.classList.toggle('moved',y>H*.13)
    const composing=false

    const markers=composing?1-ramp(y/H,0,.085):1

    const state=still.matches?'still'+markers:[south,b,c,markers,clamp(roof),ready,plane.naturalWidth].join('|')
    if(lastScene===state)return
    lastScene=state
    if(still.matches){intro.style.visibility=hint.style.visibility='';cover(0,markers);intro.style.opacity=hint.style.opacity='1';return}


    const a=composing?south*ramp(y/H,.26,.48):south
    intro.style.opacity=String(1-ramp(a,0,.16))
    hint.style.opacity=String(1-ramp(a,0,.055))
    if(c>0){if(c<.37)road(c/.37,true);else ocean((c-.37)/.63)}
    else if(b>0)bike(b)
    else if(a<.16)cover(a,markers)
    else if(a<.606)indiaFlight(a)
    else road((a-.606)/.394,false)
    art.style.opacity=String(ramp(roof,.12,.52))
    if(roof<1)title.style.opacity=String(Math.min(+title.style.opacity,ramp(roof,.93,1)))
    hint.style.visibility=a<.055?'':'hidden'
    intro.style.visibility=a<.16?'':'hidden'
 }
 function queue(){
   if(!scheduled){scheduled=true;requestAnimationFrame(draw)}
 }
 function preload(){
   if(still.matches||bank.src||navigator.connection?.saveData)return
   bank.fetchPriority='low'
   bank.decoding='async'
   bank.onload=async()=>{
     if(bank.decode)try{await bank.decode()}catch{return}
     ready=true
     frame=-1
     if(scrollY>0)queue()
   }
   bank.src=(W<=700 || devicePixelRatio<=1)?'art/mobile/bank.webp':'art/bank.webp'
 }

 plane.onload=()=>{lastScene='';queue()}
 plane.src='art/jet.webp'
 body.classList.add('mapped')
 layout()
 focusDesk()
 preload()
 for(const modal of all('dialog')){
   new MutationObserver(()=>exhibitions.forEach(e=>e.motion())).observe(modal,{attributes:true,attributeFilter:['open']})
 }
 let settled
 addEventListener('scroll',()=>{
    queue()
    clearTimeout(settled)
    const target=location.href,y=scrollY
    settled=setTimeout(()=>{
      if(location.href===target&&scrollY===y&&!tableCamera.busy)exhibitions.forEach(e=>e.remember())
    },180)
 },{passive:true})
 // Mobile browser bars resize the visual viewport mid-gesture. Rebuild
 // the scene only when the actual layout dimensions have changed.
 function requestLayout(){
   if(measuring)return
   measuring=true
   requestAnimationFrame(()=>{
     measuring=false
     const next=$('#main').offsetHeight
     if(document.documentElement.clientWidth!==W||stage.clientHeight!==H||next!==mainHeight){
       layout()
       mainHeight=$('#main').offsetHeight
     }
   })
 }
 addEventListener('resize',requestLayout)
 addEventListener('pageshow',requestLayout)
 still.addEventListener('change',()=>{
    clearTimeout(settled)
    layout()
    focusDesk()
    preload()
 })
 if('ResizeObserver' in window)new ResizeObserver(requestLayout).observe($('#main'))
})()
