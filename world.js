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
 const halos=document.createElement('canvas')
 halos.className='worldCanvas halos';halos.setAttribute('aria-hidden','true')
 const light=halos.getContext('2d')
 const scene=new K.Scene()
 const ortho=new K.OrthographicCamera(-1,1,1,-1,.1,120)
 const lens=new K.PerspectiveCamera(34,1,.1,60)
 const land=S.frame(),gallery=S.frame(),pods=S.frame()
 scene.add(land,gallery,pods)
 const entries=new Map(),miniatures=new Map()
 let hero=false,cam,slot,dragging=false,last=0,spin=-.127,elevation=.364,dirty=true
 const view={yaw:.22,pitch:.715}
 const reset=()=>{view.yaw=.22;view.pitch=.715}
 const clamp=(x,a,b)=>Math.min(b,Math.max(a,x))
 function project(k){
  const [x,v]=Trial.point(k),z=v*2/Math.sqrt(3),c=Math.cos(view.yaw),s=Math.sin(view.yaw)
  return [c*x-s*z,(s*x+c*z)*Math.sin(view.pitch)]
 }
 function use(host,w,h,title){
  slot=host
  if(canvas.parentNode!==host){host.prepend(halos);host.prepend(canvas)}
  const scale=Math.min(1.5,devicePixelRatio)
  if(halos.width!==Math.round(w*scale)||halos.height!==Math.round(h*scale)){
   halos.width=Math.round(w*scale);halos.height=Math.round(h*scale)
  }
  hero=gallery.visible=title
  land.visible=pods.visible=!title
  cam=title?lens:ortho
  const d=Math.min(Math.max(devicePixelRatio,1.58),2,Math.sqrt((hardware?2700000:1320000)/(w*h)))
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
   case 'flutter':{
    const drift=t*1.91+data.speed
    o.position.y=data.base+.056*Math.sin(drift)+.014*Math.sin(7*t+data.speed)
    o.position.x=.062*Math.cos(.71*drift)
    o.position.z=.042*Math.sin(drift*.71)
    o.rotation.set(-.58+.16*Math.sin(drift),.21*Math.cos(drift*.63),.113*Math.sin(drift*.88),'YXZ')
    break
   }
   case 'wing':
   case 'train':{
    const lower=data.kind==='train',phase=o.parent.userData.motion.speed
    const beat=8.5*t+phase+1.27*Math.sin(1.76*t)-(lower?.64:0)
    // Rest briefly with wings spread between flurries.
    const flutter=.62+.38*Math.sin(2.15*t+phase)
    o.rotation.y=-data.speed*(.06+flutter*(.25+.84*Math.sin(beat)))
    o.rotation.z=data.speed*(lower?.101:.048)*Math.cos(beat)
    break
   }
   case 'look':{
    const a=t+data.speed
    const glance=(t,d)=>Math.exp(-(((a%d)-t)**2)/.56)
    const gaze=.66*glance(1.9,7.1)-.74*glance(4.9,7.1)
    o.rotation.set(-.45+.33*glance(1.9,7.1)+.041*Math.sin(2*a),.15+gaze,-.19*gaze,'YXZ')
    o.position.y=data.base+.01*Math.sin(a*2)
    break
   }
   case 'blink':o.scale.y=1-.975*Math.max(0,1-Math.abs((t+data.speed)%3.77-2.6)*9);break
   case 'mantle':o.rotation.x=.12+.084*Math.sin(2*t+data.speed);break
   case 'pendulum':o.rotation.z=.12+.174*Math.sin(2.61*t+data.speed);break
   case 'flame':{
    const flicker=1+.21*Math.sin(9.3*t+data.speed)+.14*Math.sin(16.3*t)+.085*Math.sin(24.6*t)
    o.scale.y=flicker
    o.rotation.z=.13*Math.sin(t*10.2)
    o.userData.intensity=flicker
    break
   }
   case 'smoke':{
    const p=(t*.46+data.speed)%1
    o.position.set(.13*p*p+.018*Math.sin(p*8),.232*p,0)
    o.scale.setScalar(.94*Math.sin(Math.PI*p)**.68)
    break
   }
   case 'diadem':
    o.position.y=data.base+.024*Math.sin(2.3*t)
    o.rotation.y=.37*t
    break
  }
 }
 // Soft light bleeds and starbursts follow their anchors in camera space.
 const point=new K.Vector3(),cameraPoint=new K.Vector3(),sprites=new Map()
 function aura(x,y,r,color,size){
  if(r<1)return
  let image=sprites.get(color)
  if(!image){
   image=document.createElement('canvas');image.width=image.height=96
   const c=image.getContext('2d'),g=c.createRadialGradient(48,48,0,48,48,48)
   g.addColorStop(0,color+'c8');g.addColorStop(.15,color+'88')
   g.addColorStop(.44,color+'41');g.addColorStop(1,color+'00')
   c.fillStyle=g;c.fillRect(0,0,96,96);sprites.set(color,image)
  }
  light.drawImage(image,x-r,y-r,2*r,2*r)
  if(size<1.3)return
  light.fillStyle='#fffde5';light.beginPath()
  for(let i=0;i<8;i++){
   const a=TAU*i/8,s=i%2?.145*size:size
   light.lineTo(x+Math.cos(a)*s*.72,y+Math.sin(a)*s)
  }
  light.fill()
 }
 // Use the board's projection and clock. Only the selected tile's direct
 // links are visible. Always travel from the giver to the receiver.
 let streams=[]
 function shineLinks(t){
  if(hero||!streams.length)return
  light.save()
  light.globalCompositeOperation='source-over'
  light.lineCap='round'
  for(const {x,y,dx,dy,bend,size,phase} of streams){
   const X=u=>x+dx*u,Y=u=>y+dy*u-4*u*(1-u)*bend
   const arc=(start,end,width,color)=>{
    light.beginPath();light.moveTo(X(start),Y(start))
    light.quadraticCurveTo(X((start+end)/2),Y(start)+(end-start)*(.5*dy-2*bend*(1-2*start)),X(end),Y(end))
    light.strokeStyle=color;light.lineWidth=width;light.stroke()
   }
   light.globalAlpha=1
   arc(.13,.87,3.9*size,'#102852a1')
   arc(.13,.87,1.55*size,'#8ee7ffdc')
   const f=reduced.matches?.68:(t*.78+phase)%1
   const u=.19+f*.66,angle=Math.atan2(dy-4*bend*(1-2*u),dx)
   const opacity=reduced.matches?1:Math.min(1,f*7,(1-f)*7)
   light.globalAlpha=opacity
   arc(Math.max(.13,u-.21),u,2*size,'#adf7ff')
   aura(X(u),Y(u),12*size,'#38eaff',0)
   for(let j=1;j<=3;j++){
    const v=u-.064*j
    if(v<.13)continue
    light.globalAlpha=opacity*(1-j*.21)
    aura(X(v),Y(v),(6-j)*size,'#70ffff',size*(3-j*.4))
   }
   light.save()
   light.globalAlpha=opacity;light.translate(X(u),Y(u));light.rotate(angle)
   light.beginPath();light.moveTo(5.2*size,0)
   light.lineTo(-4*size,-3.8*size);light.lineTo(-2*size,0);light.lineTo(-4*size,3.8*size)
   light.closePath();light.strokeStyle='#115385';light.lineWidth=1.3*size
   light.stroke();light.fillStyle='#f1ffff';light.fill()
   light.restore()
  }
  light.restore()
 }
 function shine(t){
  const w=halos.width,h=halos.height
  light.clearRect(0,0,w,h)
  light.globalCompositeOperation='lighter'
  const focal=h*.5*cam.projectionMatrix.elements[5]
  scene.traverseVisible(o=>{
   if(!o.userData.lamps)return
   cameraPoint.setFromMatrixPosition(o.matrixWorld).applyMatrix4(cam.matrixWorldInverse)
   const scale=focal*(hero?1/-cameraPoint.z:1)*o.matrixWorld.getMaxScaleOnAxis()
   if(o.userData.fireflies!=null){
    const seed=o.userData.fireflies
    for(let i=0;i<10;i++){
     const a=seed+i*2.4+t*.39,height=.25+.18*Math.sin(a*2+seed+t*.78)
     point.set(.402*Math.sin(a),height,.4*Math.cos(a)).applyMatrix4(o.matrixWorld).project(cam)
     light.globalAlpha=.64*(.55+.45*Math.cos(2.7*t+seed+i))
     aura(w*(.5+point.x*.5),h*(.5-point.y*.5),scale*.074,i%3?'#ffd577':'#92f6ff',scale*.017)
    }
   }
   if(o.userData.water&&o.matrixWorld.elements[10]*cam.matrixWorld.elements[10]+o.matrixWorld.elements[8]*cam.matrixWorld.elements[8]>0){
    const rng=Game.random(321)
    for(let i=0;i<(hero?85:35);i++){
     const a=(rng()-.5)*.72,u=(rng()+t*.61)%1,r=.584+.065*u+rng()*.024
     point.set(r*Math.sin(a),-u*u*.89,r*Math.cos(a)).applyMatrix4(o.matrixWorld).project(cam)
     light.globalAlpha=.74*(1-u*u)
     aura(w*(.5+point.x*.5),h*(.5-point.y*.5),scale*.046,'#8affef',scale*(.011+rng()*.009))
    }
   }
   for(const {x,y,z,r,col,spark} of o.userData.lamps){
    if(scale<82&&r<.107)continue
    point.set(x,y,z).applyMatrix4(o.matrixWorld).applyMatrix4(cam.matrixWorldInverse)
    const depth=(point.z-cameraPoint.z)/scale*(hero?1/-cameraPoint.z:1)*focal
    if(depth<-.11&&!spark)continue
    point.applyMatrix4(cam.projectionMatrix)
    const pulse=o.userData.intensity??(.9+.21*Math.sin(2*t+x*41+y*35+z*26))
    light.globalAlpha=(spark?.63:.34)*clamp(1+depth*4,.18,1)*pulse
    aura(w*(.5+point.x*.5),h*(.5-point.y*.5),scale*r*(o.userData.intensity??1),col,scale*spark*pulse)
   }
  })
  if(hero){
   const rng=Game.random(7013)
   for(let i=0;i<135;i++){
    const a=rng()*TAU,d=1.3+.86*rng(),l=rng(),u=(l+t*.066)%1
    point.set(d*Math.sin(a),2.9*u-1.44,d*Math.cos(a)).project(cam)
    light.globalAlpha=.75*Math.sin(u*Math.PI)**2
    const r=(.002+rng()*.015)*h
    aura(w*(.5+point.x*.5),h*(.5-point.y*.5),r,i%3?'#ffbe6d':'#87efff',r*.43)
   }
  }
 }
 let lastTick=0
 function paint(now){
  const t=reduced.matches?0:now*.001
  if(hero){
   if(!dragging&&!reduced.matches)spin+=Math.min(60,now-lastTick)*.000081
   const d=cam.userData.distance
   cam.position.set(d*Math.sin(spin)*Math.cos(elevation),d*Math.sin(elevation)+.105,d*Math.cos(spin)*Math.cos(elevation))
   cam.lookAt(0,.105,0)
  }
  lastTick=now
  scene.traverseVisible(o=>move(o,t))
  renderer.render(scene,cam,hero||dirty)
  shine(t)
  shineLinks(t)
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
 // Edge 0 faces the lower right neighbor. The six bits rotate clockwise
 // in world space, so the shoreline stays put as the camera rotates.
 function coast(k,occupied){
  const adjacent=Trial.neighbors(k)
  return [1,0,5,4,3,2].reduce((mask,i,j)=>occupied.has(adjacent[i])?mask:mask|(1<<j),0)
 }
 function exhibit(){
  const tiles=[[5,0,0,.271,0],[1,0,1,.01,0],[2,1,0,.09,0],[7,1,-1,.175,0],[2,0,-1,.09,0],[0,-1,0,.15,0],[null,-1,1,.017,4]]
  const occupied=new Set(tiles.map(([,u,v])=>u+","+v))
  for(const [id,u,v,h,kind] of tiles){
   const piece=S.tile({id,kind},74+u*10+v,{coast:coast(u+","+v,occupied),hero:true,crown:id===5?'city':null,bloom:id===2})
   piece.position.set(u+v*.5,h,v*.866);gallery.add(piece)
   if(kind===4)piece.add(S.falls())
  }
  for(const [x,y,z,id,size] of [[-1.96,.69,-1.01,2,.34],[1.81,.33,-1.14,3,.35],[1.83,-.186,.593,1,.24]]){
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
  lens.aspect=w/h;lens.userData.distance=Math.max(6.07,7.82/lens.aspect)
  lens.updateProjectionMatrix()
  paint(performance.now())
 }
 function discard(o){
  o.removeFromParent()
  o.traverse(x=>{
   if(!x.isMesh)return
   x.geometry.dispose()
   if(x.material.userData.private)x.material.dispose()
  })
 }
 function field(host,w,h,unit,mx,my,pieces,sat,flows=[]){
  use(host,w,h,false)
  const d=halos.width/w
  streams=flows.map(([[sx,sy],[ex,ey]],i)=>{
   const dx=(ex-sx)*d,dy=(ey-sy)*d
   const bend=Math.min(Math.abs(dx)*.2,unit*d*.132)
   return {x:sx*d,y:(sy-unit*.159)*d,dx,dy,bend,
    size:d*clamp(unit*.015,.86,1.51),phase:i*.27}
  })
  const a=view.yaw,b=view.pitch
  ortho.left=mx-w/(2*unit);ortho.right=mx+w/(2*unit)
  ortho.top=-my+h/(2*unit);ortho.bottom=-my-h/(2*unit)
  ortho.position.set(50*Math.sin(a)*Math.cos(b),50*Math.sin(b),50*Math.cos(a)*Math.cos(b))
  ortho.lookAt(0,0,0);ortho.updateProjectionMatrix()
  const used=new Set(pieces.map(p=>p.k))
  for(const {k,t,seed,flags:state} of pieces){
   const {edge,...features}=state
   const flags={...features,coast:coast(k,used)}
   const signature=JSON.stringify([t.id,t.kind,t.up,seed,flags])
   let item=entries.get(k)
   if(!item||item.signature!==signature){
    if(item)discard(item.model)
    const model=S.tile(t,seed,flags)
    const [u,v]=Trial.point(k)
    model.position.set(u,0,v*2/Math.sqrt(3))
    if(t.kind===4&&flags.coast){
     const side=[0,5,1,4,2,3].find(i=>flags.coast&(1<<i))
     const water=S.falls()
     water.rotation.y=(side+.5)*Math.PI/3
     model.add(water)
    }
    item={signature,model}
    entries.set(k,item);land.add(model)
   }
   const rim=item.model.userData.rim
   rim.visible=!!edge
   if(edge)rim.material.color.setHex(edge)
  }
  for(const [key,item] of entries)if(!used.has(key)){discard(item.model);entries.delete(key)}
  // Voyage islands live in camera space outside the main board.
  pods.quaternion.copy(ortho.quaternion);pods.position.set(0,0,0)
  const visited=new Set()
  for(const [key,x,y,size,id] of sat){
   const code=key+'-'+id
   let model=miniatures.get(code)
   if(!model){
    model=S.tile({kind:id===4||id===6?id:0,id},211,{pod:true})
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
