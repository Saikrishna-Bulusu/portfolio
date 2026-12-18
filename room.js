

let lastTableScroll=-Infinity
addEventListener('scroll',()=>{lastTableScroll=performance.now()},{passive:true})
// Use the same continuous camera path in both galleries. The flat portions
// keep a table centered without changing the scroll position after a pause.
function tablePhase(p,reduce) {
  if(reduce)return Math.round(p)
  const base=Math.floor(p)
  const t=Math.min(1,Math.max(0,(p-base-.22)/.56))
  return base+t*t*(3-2*t)
}

// Measure consecutive frames only. A pause between gestures isn't a slow frame.
function frameBudget(){
  let previous=0, debt=0, economical=false
  return now=>{
    const dt=now-previous
    previous=now
    if(dt>0&&dt<140){
      debt=Math.min(16,Math.max(0,debt+(dt>1000/24?4:-.35)))
      const previousMode=economical
      if(debt>=7)economical=true
      if(!debt)economical=false
      if(previousMode!==economical)document.documentElement.classList.toggle('light-scene',economical)
    }
    return economical
  }
}
function exhibitionImage(model) {
  const card=model.querySelector('img')
  const path='art/'+model.dataset.key+'-'
  let displayed=card, still=card, desired='', generation=0
  let sharpen, animate, pending, loadingStill
  const swap=next=>{
    if(next===displayed||!next.naturalWidth)return
    model.classList.remove('media-wait','media-error')
    displayed.replaceWith(next)
    displayed=next
  }


  function load(kind){
    const image=new Image()
    image.alt=''
    image.draggable=false
    image.width=1600
    image.height=1840
    image.decoding='async'
    image.fetchPriority=kind==='loop'?'low':'auto'
    const ready=new Promise(resolve=>{
      image.onerror=()=>resolve(null)
      image.onload=async()=>{
        try {
          if(image.decode)await image.decode()
          resolve(image.naturalWidth?image:null)
        } catch {resolve(null)}
      }
    })
    const compact=kind==='loop' && (matchMedia('(max-width: 700px)').matches || navigator.connection?.saveData)
    image.src=(compact?'art/mobile/'+model.dataset.key+'-':path)+kind+'.webp'+(kind==='loop'?'?v=30':'')
    return {image,ready}
  }
  function sharpenStill(){
    if(loadingStill||still!==card)return
    const request=loadingStill=load('stand')
    request.ready.then(img=>{
      if(loadingStill!==request)return
      loadingStill=null
      if(!img)return
      if(desired==='away'&&card.naturalWidth)return
      still=img
      if(displayed===card)swap(img)
    })
  }
  card.addEventListener('error',sharpenStill,{once:true})
  if(card.complete&&!card.naturalWidth)sharpenStill()
  return function display(front,moving){
    const state=!front?'away':moving?'animate':'pause'
    if(state===desired)return
    desired=state
    const id=++generation
    clearTimeout(sharpen)
    clearTimeout(animate)
    if(pending){
      pending.image.removeAttribute('src')
      pending=null
    }
    if(!front){
      if(card.naturalWidth)still=card
      swap(still)
      return
    }
    swap(still)

    // Avoid transferring a full-size still and a loop together on phones.
    if(!moving || !matchMedia('(max-width: 700px)').matches)sharpen=setTimeout(function sharpenAfterScroll(){
      if(performance.now()-lastTableScroll<95)sharpen=setTimeout(sharpenAfterScroll,120)
      else sharpenStill()
    },110)
    if(!moving)return
    animate=setTimeout(function startLoop(){
      if(document.hidden||generation!==id)return
      const wait=150-(performance.now()-lastTableScroll)
      if(wait>0){
        animate=setTimeout(startLoop,Math.ceil(wait))
        return
      }
      const request=pending=load('loop')
      request.ready.then(img=>{
        if(generation!==id||pending!==request)return
        pending=null
        if(img&&!document.hidden)swap(img)
        else if(!img)sharpenStill()
      })
    },310)
  }
}

function paintHall(ctx,w,h,geometry,tablet,p,economical=false){
  // A missed budget should cost decoration, never the next table. Keep
  // the last full hall texture and use a small compositor-only parallax
  // while frames are late. A new layout always gets a fresh texture.
  if(economical && geometry.paintedAt!=null){
    const shift=Math.sin((p-geometry.paintedAt)*.65)*.012
    ctx.canvas.style.transform='translate3d('+(shift*w)+'px,0,0) scale('+(1+2.05*Math.abs(shift))+')'
    return
  }
  if(ctx.canvas.style.transform)ctx.canvas.style.transform=''
  geometry.paintedAt=p
  const blend=(a,b,x)=>a+(b-a)*x
  const gradient = (x,y,xx,yy,stops) => {
    const g=ctx.createLinearGradient(x,y,xx,yy)
    stops.forEach(([p,c])=>g.addColorStop(p,c))
    return g
  }
  const stroke = (width,color) => {
    ctx.strokeStyle=color
    ctx.lineWidth=width
    ctx.stroke()
  }

  function room(p) {
    const {ground,eye,middle,size}=geometry
    const swing = Math.sin(p*.65)
    const vx = middle+size*(1.11+.054*swing)
    const vy = eye-.058*h
    const ridge=(x,side)=>vy-h*(.03+side*x+.047*x*x)
    const roof=(x,side)=>[vx-(.475+side*.52)*size*x-size*.063*x*x,ridge(x,side)]
    const curve=(fn,start,end,begin=true)=>{
      // Roof, wall and floor edges are quadratic. Draw the exact curves
      // instead of calculating dozens of line segments on every repaint.
      const a=fn(start),m=fn((start+end)/2),b=fn(end)
      if(begin)ctx.moveTo(...a)
      else ctx.lineTo(...a)
      ctx.quadraticCurveTo(2*m[0]-(a[0]+b[0])/2,2*m[1]-(a[1]+b[1])/2,...b)
    }
    const spaceLight=gradient(0,0,w,0,[[0,'#f6f8fa'],[.42,'#e9edf1'],[.72,'#cdd6df'],[1,'#f1f6fb']])
    ctx.fillStyle=spaceLight
    ctx.fillRect(0,0,w,h)

    const bottom=x=>[vx-size*(.72*x+.053*x*x),eye+(ground-eye)*(.47*x-.054*x*x)]
    ctx.beginPath()
    curve(x=>roof(x,.22),4,0)
    curve(bottom,0,4,false)
    ctx.closePath()
    ctx.fillStyle=gradient(w*.36,0,w,0,[[0,'#eff2f5'],[.41,'#d4dce3'],[.7,'#f5f8fa'],[1,'#c3cfdb']])
    ctx.fill()
    for(let i=Math.floor(p*3)+20;i>=Math.floor(p*3)-2;i--) {
      const t=i-p*3
      if(t< -1.4) continue
      const r=1.45/(1+.37*t)
      const [x,y]=bottom(r)
      const [bx,by]=roof(r,.22)
      ctx.beginPath()
      ctx.moveTo(x,y)
      ctx.lineTo(bx,by)
      stroke(Math.max(.35,r*.75),'rgba(112,130,150,.18)')
      if (i%3===0) {
        ctx.beginPath()
        ctx.moveTo(x+r*2,y)
        ctx.lineTo(bx+r*2,by)
        stroke(Math.max(1,r*3),'#ffffff9c')
      }
    }

    ctx.beginPath()
    curve(x=>roof(x,.22),4,0)
    curve(x=>roof(x,.95),0,4,false)
    ctx.closePath()
    ctx.fillStyle=gradient(0,0,0,h*.481,[[0,'#f5fbff'],[.76,'#fefefe'],[1,'#dce5ed']])
    ctx.fill()
    for(let i=Math.floor(p*4)+(economical?20:40);i>=Math.floor(p*4)-2;i--) {
      const t=i-4*p
      if(t< -2.2)continue
      const r=1.41/(1+.32*t)
      const [x,y]=roof(r,.22),[xx,yy]=roof(r,.95)
      ctx.beginPath()
      ctx.moveTo(x,y)
      ctx.lineTo(xx,yy)
      stroke(Math.max(.32,r*w*.009),'#d4dde6')
      stroke(Math.max(.22,r*w*.005),'#e8eef3')
    }
    for (const side of [.22,.95]) {
      ctx.beginPath()
      curve(x=>roof(x,side),4,0)
      stroke(w*.012,'#cdd6de')
      stroke(w*.006,'#f4f6f9')
    }

    ctx.beginPath()
    curve(bottom,4,0)
    ctx.lineTo(w,eye)
    ctx.lineTo(w,h)
    ctx.lineTo(0,h)
    ctx.closePath()
    ctx.fillStyle=gradient(0,eye,0,h,[[0,'#c4cfd9'],[.55,'#dfe5eb'],[1,'#f1f4f8']])
    ctx.fill()
    ctx.save()
    ctx.clip()
    const path=(r,side)=>[vx+size*((side-1.27)*r+.145*r*r+.042*swing*r),eye+(ground-eye)*r]
    for(let j=-4;j<=6;j+=economical?2:1){
      ctx.beginPath()
      curve(r=>path(r,j*.66),0,3)
      stroke(.85,'#798a9b32')
    }
    for(let i=Math.floor(p*3)+21;i>=Math.floor(p*3)-2;i--) {
      const t=i-p*3
      if(t< -1.6)continue
      const r=1/(1+.465*t)
      const [x,y]=path(r,0)
      ctx.beginPath()
      ctx.moveTo(x-w,y+h*.15*r)
      ctx.lineTo(x+w,y-h*.15*r)
      stroke(.8,'#70859938')
      if (!economical && i%2===0) stroke(r*h*.063,'#ffffff38')
    }

    const tape=r=>[vx+size*(-.31*r-.035*r*r-.32*r*r*r+.036*swing*r),eye+(ground-eye)*r]

    ctx.beginPath()
    for(const side of [1,-1]){
      for(let i=0;i<=64;i++){
        const r=side>0?i/32:2-i/32
        const [x,y]=tape(r)
        const dx=-size*(.31+.07*r+.96*r*r-.036*swing),dy=ground-eye
        const k=side*(.5+r*size*.006)/Math.hypot(dx,dy)
        ctx.lineTo(x+dy*k,y-dx*k)
      }
    }
    ctx.closePath()
    ctx.fillStyle='#fa5827'
    ctx.fill()
    ctx.restore()

    ctx.fillStyle=gradient(0,0,w,0,tablet?[[0,'#f8fafc45'],[.28,'#ffffff00'],[1,'#ffffff00']]:
      [[0,'#f6f8fa'],[.27,'#f6f8faf5'],[.41,'#f6f8faba'],[.60,'#f6f8fa00']])
    ctx.fillRect(0,0,w,h)
    ctx.fillStyle=gradient(0,0,0,h,[[0,'#f6f8fae6'],[.24,'#f6f8fa00'],[.81,'#f6f8fa00'],[.915,tablet?'#edf1f545':'#f1f4f8fb'],[1,tablet?'#edf1f5':'#f6f8fa']])
    ctx.fillRect(0,0,w,h)
  }
  room(p)
}

/* Floor and tables are projected from the same camera position. */
function placeStand(model,d,depth,geometry,bend){
  const {ground,middle,eye,size}=geometry
  const hide=d<=-.385||d>5
  if(model.hidden!==hide)model.hidden=hide
  if(hide)return
  const s=1/(1+1.46*d),extent=size*s
  const x=middle+size*(1-s)*(1.12+.13*s+bend)
  const y=eye+(ground-eye)*s
  if(model.style.zIndex!==String(depth))model.style.zIndex=String(depth)
  model.style.opacity=String(Math.max(0,Math.min(1,1+d*2.62))*Math.min(1,(5-d)/2)*(1-.125*Math.min(4,Math.max(0,d))))


  const dpr=window.devicePixelRatio||1
  const snap=(n,origin=0)=>Math.round((n+origin)*dpr)/dpr-origin
  const parked=d===0
  const width=Math.max(1,snap(size))
  if(model._displayWidth!==width){
    model.style.width=width+'px'
    model._displayWidth=width
  }
  const left=x-.5*extent,top=y-extent*1.01
  model.style.transform=parked
    ? 'translate3d('+snap(left,geometry.offsetX)+'px,'+snap(top,geometry.offsetY)+'px,0)'
    : 'translate3d('+left+'px,'+top+'px,0) scale('+extent/width+')'
}


const tableCamera=(()=>{
  const still=matchMedia('(prefers-reduced-motion: reduce)')
  const clamp=n=>Math.min(1,Math.max(0,n))
  const ease=t=>t*t*(3-2*t)
  const blend=(a,b,t)=>a+(b-a)*t
  let warm,active
  function preload(key){
    if(still.matches)return
    if(warm?.key===key)return warm
    const image=new Image()
    image.decoding='async'
    image.fetchPriority='high'
    image.src=(matchMedia('(max-width: 700px)').matches?'art/mobile/':'art/')+key+'-orbit.webp'
    const ready=image.decode?image.decode().then(()=>true,()=>false):Promise.resolve(false)
    const entry=warm={key,image,ready}
    ready.then(ok=>{if(!ok&&warm===entry)warm=null})
    return entry
  }
  function cancel(){
    if(!active)return
    const {frame,timer,overlay,pic}=active
    active.link.classList.remove("approaching")
    active=null
    cancelAnimationFrame(frame)
    clearTimeout(timer)
    overlay?.remove()
    pic.style.visibility=''
    document.documentElement.classList.remove('entering')
  }
  function open(link,pic,key,hash,event){
    if(event&&(event.defaultPrevented||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey))return
    try{if(location.hash!==hash)history.replaceState(null,'',hash)}catch{}
    if(still.matches||!pic||!pic.clientWidth||active){
      cancel()
      if(!event){ dispatchEvent(new Event("project-navigation")); location.assign(link.href) }
      return
    }
    const atlas=preload(key)
    // Start fetching the destination in parallel with the table animation.
    if (!navigator.connection?.saveData && link.origin===location.origin && !link.dataset.primed) {
      const hint=document.createElement('link')
      hint.rel='prefetch'
      hint.as='document'
      hint.href=link.href
      document.head.append(hint)
      link.dataset.primed='yes'
    }
    event?.preventDefault()
    const job=active={pic,link}
    link.classList.add('approaching')
    function finish(){
      if(active!==job || job.departing)return
      job.departing=true
      clearTimeout(job.timer)
      cancelAnimationFrame(job.frame)
      job.overlay?.classList.add('departing')
      if(job.overlay)job.overlay.setAttribute('aria-label','Opening project')
      job.timer=setTimeout(cancel,7500)
      dispatchEvent(new Event('project-navigation'))
      location.assign(link.href)
    }

    job.timer=setTimeout(finish,185)
    atlas.ready.then(ready=>{
      if(active!==job||job.departing)return
      if(!ready||still.matches||document.hidden)return finish()
      const r=pic.getBoundingClientRect()
      const orbit=document.createElement('canvas')
      const c=orbit.getContext('2d')
      if(!c||!r.width||!r.height)return finish()
      const sw=atlas.image.naturalWidth/6,sh=atlas.image.naturalHeight/5
      orbit.width=600
      orbit.height=690
      const overlay=job.overlay=document.createElement('a')
      overlay.className='focus-frame'
      overlay.href=link.href
      overlay.setAttribute('aria-label','Skip animation and open project')
      overlay.onclick=e=>{e.preventDefault();finish()}
      const mat=document.createElement('div')
      mat.className='scrim'
      overlay.append(mat,orbit)
      document.body.append(overlay)
      document.documentElement.classList.add('entering')
      pic.style.visibility='hidden'
      const W=overlay.clientWidth,H=overlay.clientHeight
      const fromX=r.left+r.width*.5,fromY=r.top+r.height*.5
      const middle=Math.min(W*1.18,H*1.46)
      const large=Math.max(W/.7745,H/.3818)*1.04
      const started=performance.now()
      let previous=-1
      clearTimeout(job.timer)
      job.timer=setTimeout(finish,800)
      function update(now){
        if(active!==job)return
        const elapsed=Math.max(0,now-started)
        if(elapsed>=680||still.matches)return finish()
        const p=clamp(elapsed/505)
        const n=Math.round(29*p)
        const move=ease(clamp(p*1.26))
        const dive=ease(clamp((elapsed-376)/288))
        const size=blend(r.width,middle,move)*Math.pow(large/middle,dive)
        const x=blend(fromX,W*.5,move),y=blend(fromY,H*.5,move)
        if(n!==previous){
          c.clearRect(0,0,600,690)
          c.drawImage(atlas.image,n%6*sw,Math.floor(n/6)*sh,sw,sh,0,0,600,690)
          previous=n
          orbit.dataset.frame=String(n)
        }
        mat.style.opacity=String(ease(clamp(elapsed/240)))
        orbit.style.transform='translate3d('+(x-size/2)+'px,'+(y-size*.575)+'px,0) scale('+size/600+')'
        job.frame=requestAnimationFrame(update)
      }
      update(started)
    }).catch(finish)
  }
  addEventListener('keydown',e=>{
    if(!active)return
    if(e.key==='Escape'||e.key==='Tab')cancel()
    else if(e.key==='Enter'&&active.overlay){e.preventDefault();active.overlay.click()}
  })
  addEventListener('pagehide',cancel)
  addEventListener('pageshow',cancel)
  addEventListener('hashchange',cancel)
  return {preload,open,get busy(){return !!active}}
})()
