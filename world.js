// One renderer is shared by the title diorama and the actual playfield.
const World=(()=>{
 const K=IsleKit,S=Sculpt,TAU=Math.PI*2
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 let canvas=document.createElement('canvas'),renderer,hardware=false
 try{
  const opts={alpha:true,antialias:true,powerPreference:'low-power'}
  const context=canvas.getContext('webgl2',opts)||canvas.getContext('webgl',opts)
  if(context){
   const gl=new K.WebGLRenderer({canvas,context,...opts})
   renderer={resize:(w,h)=>{if(canvas.width!==w||canvas.height!==h)gl.setSize(w,h,false)},render:(s,c)=>gl.render(s,c)}
   hardware=true
  }
 }catch{canvas=document.createElement('canvas')}
 if(!hardware)renderer=triangleRenderer(canvas,K)
 canvas.className='worldCanvas';canvas.setAttribute('aria-hidden','true')
 const scene=new K.Scene(),sun=new K.DirectionalLight(0xffe1b2,2.57),rim=new K.DirectionalLight(0xadcaff,2.2)
 sun.position.set(-5.2,7.2,4.6);rim.position.set(5,2.4,-8.2)
 scene.add(sun,rim,new K.HemisphereLight(0xfff2ff,0x9288ff,2.05))
 const ortho=new K.OrthographicCamera(-1,1,1,-1,.1,120)
 const lens=new K.PerspectiveCamera(34,1,.1,60)
 const land=S.frame(),gallery=S.frame(),pods=S.frame()
 scene.add(land,gallery,pods)
 const entries=new Map(),miniatures=new Map()
 let hero=false,cam,slot,dragging=false,last=0,spin=.24,elevation=.43,dirty=true
 const view={yaw:.22,pitch:.79}
 const reset=()=>{view.yaw=.22;view.pitch=.79}
 const clamp=(x,a,b)=>Math.min(b,Math.max(a,x))
 function project(k){
  const [x,v]=Trial.point(k),z=v*2/Math.sqrt(3),c=Math.cos(view.yaw),s=Math.sin(view.yaw)
  return [c*x-s*z,(s*x+c*z)*Math.sin(view.pitch)]
 }
 function use(host,w,h,title){
  slot=host
  if(canvas.parentNode!==host)host.prepend(canvas)
  hero=gallery.visible=title
  land.visible=pods.visible=!title
  cam=title?lens:ortho
  const d=Math.min(Math.max(devicePixelRatio,1.24),2,Math.sqrt((hardware?2700000:960000)/(w*h)))
  renderer.resize(Math.max(1,Math.round(w*d)),Math.max(1,Math.round(h*d)))
  dirty=true
 }
 function move(o,t){
  const data=o.userData.motion
  if(!data)return
  const u=t*data.speed
  switch(data.kind){
   case 'spin':o.rotation.z=.55+u;break
   case 'orbit':o.rotation.y=u;break
   case 'bob':o.position.y=data.base+.044*Math.sin(u);break
   case 'wing':o.rotation.y=Math.sign(u||data.speed)*(.38+.54*Math.sin(t*3.5));break
   case 'fluke':o.rotation.z=.27*Math.sin(u);break
   case 'swim':o.position.y=data.base+.081*Math.cos(u);o.rotation.z=.085*Math.sin(u);break
  }
 }
 let lastTick=0
 function paint(now){
  const t=reduced.matches?0:now*.001
  if(hero){
   if(!dragging&&!reduced.matches)spin+=Math.min(60,now-lastTick)*.00011
   const d=cam.userData.distance
   cam.position.set(d*Math.sin(spin)*Math.cos(elevation),d*Math.sin(elevation)+.07,d*Math.cos(spin)*Math.cos(elevation))
   cam.lookAt(0,.07,0)
  }
  lastTick=now
  scene.traverseVisible(o=>move(o,t))
  renderer.render(scene,cam,hero||dirty)
  dirty=false
 }
 function loop(now){
  requestAnimationFrame(loop)
  if(document.hidden||!slot?.isConnected||document.querySelector('dialog[open]'))return
  if(!hero&&dragging)return
  if(dirty||(!reduced.matches&&now-last>(hardware?30:hero?58:86))){
   last=now;paint(now)
  }
 }
 requestAnimationFrame(loop)
 function whale(){
  const o=S.frame(),body=0x517dda
  S.orb(o,body,-.098,0,0,.44,.223,.208)
  S.orb(o,0xc4eeff,-.146,-.061,0,.393,.177,.196)
  S.stick(o,body,[.14,.012,0],[.59,.127,0],.17,.042,12)
  const tail=S.motion(S.part(o,.56,.119,0),'fluke',1.77)
  for(const side of [-1,1]){
   S.orb(tail,body,.074,.029,.093*side,.087,.044,.171).rotation.y=side*.79
   const fin=S.orb(o,0x709ef1,.018,-.119,.227*side,.099,.053,.205)
   fin.rotation.y=side*.75;fin.rotation.x=side*.44
   S.orb(o,0x0d142b,-.33,.014,side*.18,.031,.033,.022)
   S.orb(o,0xfff5b5,-.341,.025,side*.198,.008,.009,.009,true)
   for(let i=0;i<5;i++)S.orb(o,0xffea92,-.25+i*.086,.135,.151*side,.011,.011,.011,true)
  }
  return S.batch(o)
 }
 function exhibit(){
  const tiles=[[5,0,0,.39],[1,0,1,0],[2,1,0,.09],[7,1,-1,.19],[2,0,-1,.04],[0,-1,0,.15],[1,-1,1,.03]]
  for(const [id,u,v,h] of tiles){
   const piece=S.tile({id,kind:id===7?6:id===0?4:0},74+u*10+v,{hero:true,crown:id===5?'city':null,bloom:id===2})
   piece.position.set(u+v*.5,h,v*.866);gallery.add(piece)
  }
  const captain=whale();captain.position.set(-.9,-.64,1.29);captain.rotation.y=-.34
  gallery.add(S.motion(captain,'swim',1.43))
  const rng=Game.random(257),bits=S.frame()
  for(let i=0;i<61;i++){
   const a=rng()*TAU,r=1.48+rng()*.76,h=rng()*2.54-1.19
   const x=Math.sin(a)*r,z=Math.cos(a)*r
   if(i%5===0){
    const b=S.crystal(bits,x,h,z,.035+rng()*.029,.097+rng()*.18,0x8072dd,0x84e9f3)
    b.rotation.z=a
   }else S.star(bits,x,h,z,.008+rng()*.025).rotation.y=a
  }
  S.hoop(bits,0xffde99,0,-.4,0,1.86,.004,1.27,true,100)
  S.hoop(bits,0xb5e5fe,0,-.41,0,1.89,.002,1.27,true,100)
  gallery.add(S.batch(bits))
  for(const [x,y,z,id,size] of [[-1.81,.81,-1.31,2,.42],[1.71,.58,-1.14,3,.37],[1.66,-.56,.95,2,.31]]){
   const a=S.tile({id,kind:0},id*52,{hero:true});a.position.set(x,y,z);a.scale.setScalar(size)
   gallery.add(S.motion(a,'bob',size*3))
  }
 }
 function title(){
  const box=document.getElementById('showcase')
  if(!box)return
  if(!gallery.children.length)exhibit()
  const w=box.clientWidth,h=box.clientHeight
  if(!w||!h)return
  use(box,w,h,true)
  lens.aspect=w/h;lens.userData.distance=Math.max(6.65,7.79/lens.aspect)
  lens.updateProjectionMatrix()
  paint(performance.now())
 }
 function discard(o){
  o.removeFromParent()
  o.traverse(x=>{if(x.isMesh)x.geometry.dispose()})
 }
 function field(host,w,h,unit,mx,my,pieces,sat){
  use(host,w,h,false)
  const a=view.yaw,b=view.pitch
  ortho.left=mx-w/(2*unit);ortho.right=mx+w/(2*unit)
  ortho.top=-my+h/(2*unit);ortho.bottom=-my-h/(2*unit)
  ortho.position.set(50*Math.sin(a)*Math.cos(b),50*Math.sin(b),50*Math.cos(a)*Math.cos(b))
  ortho.lookAt(0,0,0);ortho.updateProjectionMatrix()
  const used=new Set()
  for(const {k,t,seed,flags} of pieces){
   const signature=JSON.stringify([t.id,t.kind,t.up,flags])
   let item=entries.get(k)
   if(!item||item.signature!==signature){
    if(item)discard(item.model)
    const model=S.tile(t,seed,flags)
    const [u,v]=Trial.point(k)
    model.position.set(u,0,v*2/Math.sqrt(3))
    entries.set(k,{signature,model});land.add(model)
   }
   used.add(k)
  }
  for(const [key,item] of entries)if(!used.has(key)){discard(item.model);entries.delete(key)}
  // Voyage islands live in camera space outside the main board.
  pods.quaternion.copy(ortho.quaternion);pods.position.set(0,0,0)
  const visited=new Set()
  for(const [key,x,y,size,id] of sat){
   const code=key+'-'+id
   let model=miniatures.get(code)
   if(!model){
    model=S.tile({kind:id===4||id===6?id:0,id},211)
    pods.add(model);miniatures.set(code,model)
   }
   visited.add(code)
   model.rotation.set(.51,.32,0)
   model.position.set(mx+(x-w/2)/unit,-my+(h/2-y)/unit,14)
   model.scale.setScalar(size/unit*.82)
  }
  for(const [key,m] of miniatures)if(!visited.has(key)){discard(m);miniatures.delete(key)}
  paint(performance.now())
 }
 // Capture only after a real drag, so tapping a tile still activates its own button.
 function handleDrag(host,onChange){
  if(host.dataset.orbit)return
  host.dataset.orbit='1'
  let start=null,skip=false
  host.addEventListener('pointerdown',e=>{
   if(!e.isPrimary||e.button!==0)return
   skip=false;start=[e.clientX,e.clientY,hero?spin:view.yaw,hero?elevation:view.pitch]
  })
  host.addEventListener('pointermove',e=>{
   if(!start||!e.isPrimary)return
   const dx=e.clientX-start[0],dy=e.clientY-start[1]
   if(!dragging&&Math.hypot(dx,dy)<7)return
   if(!dragging){host.setPointerCapture(e.pointerId);dragging=true;skip=true}
   const yaw=start[2]-dx*.008,pitch=start[3]+dy*.005
   if(hero){spin=yaw;elevation=clamp(pitch,.08,1.23);dirty=true}
   else{view.yaw=yaw;view.pitch=clamp(pitch,.56,1.38);onChange()}
  })
  const release=()=>{dragging=false;start=null}
  host.addEventListener('pointerleave',()=>{if(!dragging)start=null})
  host.addEventListener('pointerup',release)
  host.addEventListener('pointercancel',release)
  host.addEventListener('lostpointercapture',release)
  host.addEventListener('click',e=>{if(skip&&e.detail){e.stopPropagation();e.preventDefault();skip=false}},true)
 }
 return {title,field,project,view,reset,handleDrag}
})()
