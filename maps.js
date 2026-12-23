// Project a shared hex chart into three distinct play spaces.
const Maps=(()=>{
 const T=Trial,{ground,piece,glow,disk}=Art
 const terrain=t=>({type:t.kind===4?'lake':t.kind===6?'hill':'field',open:true})
 const keynum=k=>{const [a,b]=T.xy(k);return (a+30)*201+b+30}
 function setup(canvas,w,h){
  const d=Math.min(devicePixelRatio||1,2)
  canvas.width=Math.round(w*d);canvas.height=Math.round(h*d)
  const ctx=canvas.getContext('2d');ctx.scale(d,d);return ctx
 }
 function path(c,a,b,color='#bfcafa9b',thick=1.5){
  c.save();c.beginPath();c.moveTo(...a);c.lineTo(...b);c.strokeStyle=color;c.lineWidth=thick;c.setLineDash([3,5]);c.stroke();c.restore()
 }
 function tile(c,x,y,s,t,k,sel=false,active=false,loose=false){
  let {id}=t
  ground(c,x,y,s,terrain(t),keynum(k),sel,t.kind===2?0:1,loose,active)
  if(id!==null){
   disk(c,x,y+s*.07,s*.26,'#160a484d',s*.09)
   if(id===0||id===9)glow(c,x,y-s*.18,s*.57,'#ffdc8c77')
   piece(c,id,x,y+s*.145,(t.up?.93:id===0?.94:.74)*s)
  }
  if(!loose){
   let r=Game.random(keynum(k))
   for(const side of [-1,1])for(let j=0;j<10;j++){
    let xx=x+s*(.30+r()*.09)*side,yy=y+s*(.08+r()*.1)
    disk(c,xx,yy,s*(.009+r()*.018),['#9affec9f','#f3d3ee6e','#4b41849d'][j%3])
   }
   if(t.up)label(c,x+s*.28,y+s*.09,'II',10,'#ffdf8b','#322641')
  }
 }
 function label(c,x,y,str,px,fg='#fff6d8',bg='#171534ed'){
  c.font='bold '+px+'px Nunito,sans-serif'
  const w=c.measureText(str).width+10
  c.beginPath();c.roundRect(x-w/2,y-px*.78,w,px*1.56,px*.7);c.fillStyle=bg;c.fill()
  c.textAlign='center';c.fillStyle=fg;c.fillText(str,x,y+px*.34)
 }
 function mini(canvas,mode){
  let w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return
  let c=setup(canvas,w,h),s=Math.min(w/4.55,h/3.14)
  c.translate(w/2,h*.48)
  glow(c,0,0,s*2.2,'#9b8df678')
  if(mode==='A'){
   path(c,[-s*.98,0],[s*1.13,-s*.31],'#ffe5af')
   tile(c,-s*.92,s*.2,s*1.5,{id:0},'1,2',false,false,true)
   tile(c,s*.98,-s*.22,s*1.08,{id:3},'1,1',false,false,true)
   piece(c,8,s*.15,s*.06,s*.62)
  }else{
   if(mode==='C'){
    c.translate(0,-s*.14)
    for(let i=0;i<3;i++)path(c,[-2.5*s,s*(i*.22)],[-s*.72,s*(i*.22)],'#a6fff5ba')
   }
   let ids=mode==='B'?[4,2,1,0,3,7,1]:[3,4,1,0,2,1,4]
   let pts=['0,-1','1,-1','-1,0','0,0','1,0','-1,1','0,1']
   for(let i=0;i<pts.length;i++){
    let [x,y]=T.point(pts[i]),sz=mode==='C'?.83*s:s
    tile(c,x*sz,y*.86*sz,sz,{id:ids[i],kind:i===4?6:i===5?4:0},pts[i],false,false,true)
   }
   if(mode==='C')piece(c,9,s*.74,s*1.8,s*1.78)
  }
 }
 function landmark(c,x,y,s,key,original){
  const tree=key==='tree',city=key==='city',tint=tree?'#65ffd7':city?'#ffca6c':'#d9a2ff'
  c.save();c.translate(x,y);c.scale(s,s)
  glow(c,0,-.22,.86,tint+'b0')
  function ellipse(rx,ry,h,color,width=.012){
   c.beginPath();c.ellipse(0,h,rx,ry,0,0,Math.PI*2);c.lineWidth=width;c.strokeStyle=color;c.stroke()
  }
  ellipse(.43,.197,.043,tint,.024)
  ellipse(.40,.17,.043,'#fff5c6')
  ellipse(.405,.405,-.31,tint+'cc')
  for(let i=0;i<18;i++){
   const a=i*Math.PI/9
   disk(c,.406*Math.sin(a),-.31+.406*Math.cos(a),i%3?.009:.018,'#fff9d0')
  }
  if(tree){
   for(const side of [-1,1])piece(c,2,.21*side,.055,.59,'hue-rotate(155deg) saturate(1.45)')
   piece(c,2,0,.153,1.05,'hue-rotate(155deg) saturate(1.35) brightness(1.22)')
   for(let j=0;j<23;j++){
    let a=2.4*j,r=.32*Math.sqrt(j/23)
    disk(c,r*Math.sin(a),-.47+r*.72*Math.cos(a),j%3?.011:.019,'#fff8a5')
   }
  }else if(city){
   for(const side of [-1,1]){
    piece(c,5,.24*side,.15,.52)
    c.fillStyle='#ee6874';c.beginPath();c.moveTo(side*.24,-.32);c.lineTo(side*.42,-.29);c.lineTo(side*.24,-.245);c.fill()
   }
   piece(c,5,0,.13,.96,'saturate(1.45) brightness(1.18)')
  }else{
   piece(c,original,0,.125,.78,'hue-rotate(24deg) brightness(1.16)')
   c.save();c.translate(0,-.52);c.rotate(-.64)
   c.beginPath();c.arc(0,0,.213,.88,Math.PI*2-.88);c.arc(.095,0,.17,-1.32,1.32,true)
   c.fillStyle='#fff5bd';c.fill();c.restore()
   for(const side of [-1,1]){
    glow(c,side*.32,-.28,.18,'#e17aff')
    disk(c,side*.32,-.28,.04,'#fff6ff')
   }
  }
  c.translate(0,.193)
  disk(c,0,0,.105,'#322554')
  ellipse(.10,.10,0,'#ffdfa2',.014)
  c.fillStyle='#fff2bd';c.beginPath()
  for(let i=0;i<8;i++){
   const a=i*Math.PI/4,r=i%2?.03:.076
   c.lineTo(Math.sin(a)*r,Math.cos(a)*r)
  }
  c.fill();c.restore()
 }
 function trace(c,x,y,s,filled,focus){
  c.save();c.translate(x,y);c.lineJoin='round'
  c.strokeStyle=filled?'#7fffea':'#ffdc85'
  c.shadowColor=c.strokeStyle;c.shadowBlur=6
  c.lineWidth=Math.max(1.8,s*(focus?.042:.026))
  if(!filled)c.setLineDash([5,3])
  c.beginPath()
  for(let n=0;n<6;n++)c.lineTo(Math.sin(n*Math.PI/3)*s*.464,-Math.cos(n*Math.PI/3)*s*.34)
  c.closePath();c.stroke();c.restore()
 }
 // The large number is the net change across the island, including the
 // effect on pieces already in play. Never add the breakdown to it again.
 function reward(c,x,y,unit,p,s,base=0){
  const points=p||!s,change=base?p-base:0
  const px=Math.max(10,Math.min(16,unit*.164)),sub=Math.max(9,Math.round(px*.76))
  const cap=Math.min(unit*.85,128),pad=unit<65?3:5
  const rows=[]
  const line=(str,font,color)=>{c.font=font;rows.push({str,font,color,w:c.measureText(str).width})}
  const headline='800 '+px+'px Nunito,sans-serif',small='700 '+sub+'px Nunito,sans-serif'
  c.save()
  const income=s?(s<0?'−':'+')+Math.abs(s)+(unit<64?'✦':' ✦/t'):''
  const compact=change&&income&&unit<54
  if(points)line((p<0?'−':'+')+Math.abs(p)+(unit>=75?' pts':'')+(compact?' '+income:''),headline,'#0d2141')
  if(change){
   c.font=small
   const sign=change<0?'−':'+'
   const math=base+(unit<65?sign:' '+sign+' ')+Math.abs(change)
   const desc=math+(change>0?' bonus':'')
   line(c.measureText(desc).width+2*pad<=cap?desc:math,small,'#20466a')
  }
  if(s&&!compact)line(income,points?small:headline,'#10385a')
  const width=Math.min(cap,Math.max(...rows.map(r=>r.w))+pad*2)
  const step=Math.min(px*1.04,unit*.49/Math.max(1,rows.length-1))
  const height=Math.max(rows.length*9,Math.min(px*1.48+(rows.length-1)*step,unit*.54))
  const gap=rows.length>1?Math.min(step,(height-px*.97)/(rows.length-1)):0
  c.beginPath()
  c.roundRect(x-width/2,y-height/2,width,height,Math.min(height*.5,px*.81))
  c.fillStyle='#b8ebff';c.strokeStyle='#264a70';c.lineWidth=1.25;c.stroke();c.fill()
  c.textAlign='center';c.textBaseline='middle'
  rows.forEach((r,i)=>{
   c.font=r.font;c.fillStyle=r.color
   c.fillText(r.str,x,y+(i-(rows.length-1)/2)*gap+.65,width-2*pad)
  })
  c.restore()
 }
 function field(canvas,buttons,g,sky,id,selected,zoom,highlight,reclaiming=false,guide=null){
  const rules=g.magic?(g.variant?Duet:Enchant):null
  const box=canvas.parentElement.parentElement
  let w=box.clientWidth,h=box.clientHeight
  if(!w||!h)return
  let cw=w*zoom,ch=h*zoom
  canvas.parentElement.style.cssText='width:'+cw+'px;height:'+ch+'px'
  const c=setup(canvas,cw,ch)
  buttons.replaceChildren()
  const twin=g.mode==='A',both=g.mode==='B',ship=g.mode==='C'
  const outward=twin&&sky
  const landing=g.magic&&(g.pending||reclaiming)
  const sites=landing?rules.sites(g):[]
  const isle=g.variant==='relics'
  const chart=isle&&highlight&&!landing
  const targets=T.options(g),flying=ship&&!landing&&!g.traveled&&id===null&&!(isle&&(chart||g.done))
  const visible=outward||both
  const shown=visible?targets:[]
  const owned=Object.keys(outward?g.seen:g.land)
  const rows=[...owned,...shown,...sites].map(k=>{
   if(isle){const [u,v]=World.project(k);return {k,u,v,node:false}}
   let [u,v]=T.point(k)
   return {k,u,v:v*(outward?1.15:both?.96:.855),node:shown.includes(k)}
  })
  const left=Math.min(...rows.map(p=>p.u)),right=Math.max(...rows.map(p=>p.u))
  const top=Math.min(...rows.map(p=>p.v)),bottom=Math.max(...rows.map(p=>p.v))
  const tall=cw<ch*1.13
  // Keep a narrow row for voyages when a growing island needs the room.
  const span=tall?ch:cw
  const rim=isle&&owned.length>=13?Math.min(zoom*94,Math.max(zoom*45,span*.16),span*.23):Math.min(tall?ch*.205:cw*.195,144*zoom)
  const margin=flying?rim:0
  const width=cw-(!tall?2*margin:0),height=ch-(tall?2*margin:0)
  const unit=Math.min(width/(right-left+1.27),height/(bottom-top+(isle?2.18:1.97)),zoom*(isle?202:155))
  const project=(u,v)=>[cw*.5+(u-(right+left)/2)*unit,ch*.5+(v-(top+bottom)/2)*unit]
  const pos=k=>{if(isle)return project(...World.project(k));let [u,v]=T.point(k);return project(u,v*(outward?1.15:both?.96:.855))}
  const center=pos('0,0')
  const pieces3D=[],voyages3D=[]
  const corners=isle?Array.from({length:6},(_,i)=>{
   const a=i*Math.PI/3-World.view.yaw
   return [Math.sin(a),Math.cos(a)*Math.sin(World.view.pitch)]
  }):[]
  function button(x,y,d,what,key,title){
   const b=document.createElement('button')
   if(ship&&what==='go')b.dataset.angle=Math.atan2(y-center[1],x-center[0]);b.className='hit';b.dataset.action=what;b.dataset.key=key;b.title=title;b.setAttribute('aria-label',title)
   b.style.cssText='left:'+x+'px;top:'+y+'px;width:'+d+'px;height:'+d*(what==='go'?1:.78)+'px'
   if(isle&&what!=='go'){
    b.style.width=b.style.height=unit*1.16+'px'
    b.style.clipPath='polygon('+corners.map(([u,v])=>(50+u*50)+'% '+(50+v*50)+'%').join(',')+')'
   }
   buttons.appendChild(b)
  }
  const visit=(k,x,y,s,big)=>{
   const revealed=g.revealed?.[k]
   if(g.magic&&(revealed?revealed.spirit:g.hidden.includes(k))){
    glow(c,x,y,s*.75,'#b980ffbd')
    disk(c,x,y-s*.08,s*.39,'#281957')
    glow(c,x,y-s*.09,s*.38,'#9654dbb0')
    c.save();c.translate(x,y-s*.08);c.rotate(-.42)
    for(let j=0;j<2;j++){
     c.beginPath();c.ellipse(0,0,s*(.49-j*.1),s*(.21+j*.18),0,0,Math.PI*2)
     c.lineWidth=1.4;c.strokeStyle=j?'#ddbaff':'#f5dc9eac';c.stroke()
    }
    for(let j=0;j<12;j++)disk(c,Math.sin(j*2)*s*.42,Math.cos(j*2)*s*.34,j%3?1.1:2.1,'#ffebbf')
    c.restore()
    if(revealed){
     piece(c,revealed.spirit,x,y+s*.19,s*.72)
     label(c,x,y+s*.34,'Free',Math.max(12,s*.155),'#bbfff1','#26204a')
     button(x,y-s*.075,s*1.03,'go',k,'Sail for '+rules.name(revealed.spirit)+' · Free')
     return
    }
    c.textAlign='center';c.fillStyle='#fff9e1';c.font=s*.56+'px Title,serif';c.fillText('?',x,y+s*.07)
    label(c,x,y+s*.34,rules.fare+' ✦',Math.max(12,s*.155),'#fff0b3','#432469')
    button(x,y-s*.075,s*1.03,'go',k,'Mystery voyage · '+rules.fare+' Starlight')
    return
   }
   const item=revealed?.kind??g.sky[k],r=k===g.rival?.target
   let kind=item===4||item===6?item:0
   if(isle)voyages3D.push([k,x,y,s,item])
   else tile(c,x,y,s,{id:item,kind},k,r,false,true)
   const tx=T.finds[item],px=big?Math.min(14*zoom,Math.max(11,s*.195)):Math.min(14*zoom,Math.max(10,s*.18))
   const desc={2:'+7 ✦',3:'+2 ✦/t',4:'+3 ✦',6:'+40',9:'Whale',10:'Moth',11:'+100'}[item]
   label(c,x,y+s*.32,g.magic&&[6,11].includes(item)?desc+' pts':desc,px,r?'#fff':'#fff3be',r?'#a62c62':'#241b45')
   if(r){glow(c,x+s*.37,y-s*.44,17,'#fd6a9da6');label(c,x+s*.33,y-s*.44,'!',px,'white','#b83368')}
   const notice=r?' Lyra’s target.':''
   button(x,y-s*.075,s*1.03,'go',k,T.modes[g.mode][2]+' '+tx[0]+' · '+tx[2]+notice)
  }
  if(!isle)glow(c,cw/2,ch*.51,Math.min(width,height)*.52,'#7664e958')
  if(visible){
   // Beyond the frontier only the mist is visible.
   for(const k of T.frontier(g.seen).flatMap(T.neighbors).filter((k,i,a)=>i===a.indexOf(k)&&!g.seen[k]&&!shown.includes(k)&&g.sky[k])){
    const [x,y]=pos(k)
    glow(c,x,y,unit*.76,'#dfcbff29')
    c.fillStyle='#e6e4ff40';c.font='16px Title';c.textAlign='center';c.fillText('?',x,y)
   }
   for(let k of shown){
    const near=T.neighbors(k).find(j=>g.seen[j])
    if(near)path(c,pos(near),pos(k))
   }
   for(let k of g.rival?.taken||[]){
    let [x,y]=pos(k);if(x>0&&y>0&&x<cw&&y<ch)label(c,x,y,'L',12,'#ffc3dc','#642950')
   }
  }
  let sat=[]
  if(flying){
   const [ox,oy]=T.point(g.loc)
   const order=targets.map(k=>{let [x,y]=T.point(k);return {k,a:Math.atan2(y-oy,x-ox)}}).sort((p,q)=>p.a-q.a)
   let slots=[]
   for(let j of [-1,1])for(let f of [.17,.5,.83]){
    const x=tall?cw*f:j<0?margin*.49:cw-margin*.49,y=tall?j<0?margin*.52:ch-margin*.49:ch*f
    slots.push({x,y,a:Math.atan2(y-ch/2,x-cw/2)})
   }
   slots.sort((a,b)=>a.a-b.a)
   for(let i=0;i<order.length;i++){
    let {x,y}=slots[i],k=order[i].k
    if(!isle)path(c,center,[x,y],g.rival?.target===k?'#ec89aea6':'#9ee6f899',1.6)
    sat.push([k,x,y,Math.min(margin*.72,(tall?cw:ch)*.235),true])
   }
  }
  if(ship&&!landing&&!isle){
   const minY=project(left,bottom)[1]+unit*.74
   const wake=Math.min(unit*.93,90)
   const xx=project(left,0)[0],yy=Math.min(minY,ch-margin*(tall?1:0)-wake*.04)
   for(let j=-1;j<=1;j++)path(c,[xx-wake*1.35,yy+j*7],[xx+wake*.45,yy+j*4-10],'#8df3ef9c',1.5)
   piece(c,9,xx+wake*.09,yy+wake*.07,wake)
  }
  const v=g.magic?rules.value(g):T.value(g)
  const bonds=g.magic&&selected?rules.links(g,selected):[]
  const crowns=Object.entries(g.wonders||{})
  const badges=[],traces=[]
  const summary=(p,s)=>[p?(p>0?'+':'')+p+' pts':'',s?'+'+s+' ✦/turn':''].filter(Boolean).join(' · ')||'No bonus yet'
  const badge=(x,y,p,s,color)=>{
   const size=Math.min(16,Math.max(9,unit*.16))
   const lines=[p||!s?(p>=0?'+':'')+p+(unit>72?' pts':''):'',s?'+'+s+' ✦/t':''].filter(Boolean)
   lines.forEach((l,i)=>label(c,x,y+size*1.52*(i-(lines.length-1)*.5),l,size,'#1a1940',color))
  }
  for(let {k,u,v:dy,node} of rows.sort((a,b)=>a.v-b.v)){
   const [x,y]=project(u,dy)
   if(landing&&sites.includes(k)){
    if(guide?.targets.includes(k))traces.push(()=>trace(c,x,y,unit*1.13,false,true))
    const count=T.neighbors(k).filter(j=>g.land[j]).length
    const title=reclaiming?'Buy meadow for '+rules.landPrice(g)+' Starlight':'Place tile'
    button(x,y,unit*.91,reclaiming?'reclaim':'land',k,title+' · '+count+' shared edges'+(guide?.targets.includes(k)?' · '+guide.title+' guide':''))
    if(reclaiming&&g.light<rules.landPrice(g))buttons.lastElementChild.disabled=true
    // Draw above the hanging cliffs and keep the center clear for a finger.
    badges.push(()=>{
     c.save()
     c.translate(x,y)
     glow(c,0,0,unit*.57,reclaiming?'#ffd27696':'#67fff172')
     c.beginPath()
     if(isle)for(const [u,v] of corners)c.lineTo(u*unit*.485,v*unit*.485)
     else for(let n=0;n<6;n++)c.lineTo(Math.sin(n*Math.PI/3)*unit*.487,-Math.cos(n*Math.PI/3)*unit*.356)
     c.closePath()
     c.fillStyle=reclaiming?'#57344ce8':'#124363c9';c.fill()
     c.strokeStyle=reclaiming?'#ffdb8e':'#99fff0';c.lineWidth=Math.max(1.4,unit*.018);c.setLineDash([5,3]);c.stroke()
     c.setLineDash([])
     const r=Math.max(8,Math.min(22,unit*.19))
     disk(c,0,0,r,reclaiming||guide?.targets.includes(k)?'#ffe2a0':'#acfff1')
     c.beginPath();c.moveTo(-r*.48,0);c.lineTo(r*.48,0);c.moveTo(0,-r*.48);c.lineTo(0,r*.48)
     c.strokeStyle='#143858';c.lineWidth=Math.max(2,r*.16);c.lineCap='round';c.stroke()
     c.restore()
    })
    continue
   }
   if(node){
    if(both&&(g.traveled||id!=null)){
     c.save();c.globalAlpha=.36
     tile(c,x,y,unit*.71,{id:g.sky[k],kind:g.sky[k]},k,false,false,true);c.restore()
    }else visit(k,x,y,unit*(outward?.83:.82),false)
    continue
   }
   if(outward){
    if(k===g.loc)tile(c,x,y,unit*.74,{id:8},k,true,false,true)
    else{disk(c,x,y,unit*.08,'#9e99d596');glow(c,x,y,unit*.38,'#fffbc739')}
    continue
   }
   const t=g.land[k],empty=t.id===null,preview=empty&&id!=null
   const lit=g.magic&&!empty&&(rules.spirits[id]?.[1]===t.id||bonds.some(b=>b.other===k))
   const crown=crowns.find(([,w])=>w.center===k)
   if(isle){
    pieces3D.push({k,t,seed:keynum(k),flags:{
     edge:k===selected||k===g.latest||lit?0xffdc86:preview?0x85fff5:0,
     pair:t.id===1&&T.neighbors(k).some(j=>g.land[j]?.id===1),
     bloom:t.id===2&&g.turn-t.born>=3,grove:t.id===2&&rules.forest(g,k).size>=3,
     crown:crown?.[0]
    }})
    if(t.up&&!chart)badges.push(()=>label(c,x,y+.18*unit,'II',Math.max(10,unit*.116),'#ffea99','#362155'))
   }else{
    if(lit)glow(c,x,y-unit*.1,unit*.78,'#ffe490b0')
    tile(c,x,y,unit,t,k,k===selected||k===g.latest||lit,preview)
    if(g.variant&&t.id===2){
     const group=rules.forest(g,k),bloom=g.turn-t.born>=3
     if(group.size>=3){
      // Little saplings and fireflies appear when a grove awakens.
      for(const side of [-1,1])piece(c,2,x+side*unit*.265,y+unit*.188,unit*.35)
      glow(c,x,y-.2*unit,unit*.56,'#ffa0d84d')
     }
     if(bloom){
      glow(c,x,y-.4*unit,unit*.42,'#ffea9c77')
      for(let i=0;i<12;i++){
       const a=i*2.4
       disk(c,x+unit*.34*Math.sin(a),y+unit*(.215*Math.cos(a)-.37),unit*(i%3?.012:.022),'#fff4a8')
      }
     }
    }
    if(g.variant&&t.id===1&&T.neighbors(k).some(j=>g.land[j]?.id===1)){
     piece(c,1,x+unit*.24,y+.17*unit,unit*.36)
    }
    if(g.variant&&t.id===5&&!T.neighbors(k).some(j=>g.land[j]?.id===5)){
     glow(c,x,y-.53*unit,.35*unit,'#ffdb6c99')
     c.font=Math.max(11,unit*.21)+'px serif';c.fillStyle='#fff5bc';c.textAlign='center';c.fillText('✦',x,y-.54*unit)
    }
    if(crown)landmark(c,x,y,unit,crown[0],t.id)
   }
   const included=guide?.tiles.includes(k)
   if(included||guide?.targets.includes(k))traces.push(()=>trace(c,x,y,unit,included,guide.center===k))
   let detail=crown?' · '+Wonders.catalog[crown[0]].title:''
   if(isle&&bonds.length){
    for(const link of bonds)if(link.other===k||selected===k){
     const from=rules.name(g.land[link.source].id),to=rules.name(g.land[link.to].id)
     if(selected===k&&link.source===k)continue
     detail+=' · '+(link.source===k?'Gives '+to+' ':'From '+from+' ')+summary(link.p,link.s)
    }
    if(selected===k){
     const gifts=bonds.filter(b=>b.source===k)
     if(gifts.length)detail+=' · Gives '+gifts.length+' neighbor'+(gifts.length===1?' ':'s ')+
      summary(gifts.reduce((a,b)=>a+b.p,0),gifts.reduce((a,b)=>a+b.s,0))
    }
   }
   if(g.magic&&preview){
    const pred=rules.preview(g,k,id)
    if(pred){
     const base=rules.buildings[id]?.[2]||0
     const diff=pred.p-base
     detail=' · '+summary(pred.p,pred.s)
     if(base&&diff)detail+=' · '+base+' base '+(diff>0?'plus '+diff+' bonus':'minus '+Math.abs(diff)+' lost')
     if(pred.crowns?.length){
      detail+=' · Awaken '+pred.crowns.join(' & ')
      badges.push(()=>label(c,x,y-unit*.348,'✦',Math.max(11,unit*.16),'#fff6ba','#48277c'))
     }
     badges.push(()=>reward(c,x,y,unit,pred.p,pred.s,base))
    }
   }else if(preview){
    const test={...g,light:1e4,land:{...g.land,[k]:{...t}}}
    T.build(test,k,id)
    const z=T.value(test),p=z.points-v.points
    label(c,x,y,'+'+p,Math.max(11,Math.min(17,unit*.215)),'#261a3e','#a4f1e6')
   }else if(empty&&!landing){
    c.font='bold '+Math.min(22,unit*.28)+'px Nunito';c.fillStyle='#ffffffbf';c.textAlign='center';c.fillText('+',x,y+unit*.08)
   }
   if(g.magic&&!empty&&rules.magicId(t.id)){
    glow(c,x,y-unit*.27,unit*.47,'#ffce8055')
    for(let i=0;i<8;i++)disk(c,x+Math.sin(i*2.4)*.37*unit,y+unit*(Math.cos(i*2.4)*.32-.24),unit*(i%2?.009:.017),'#fff0a8')
   }
   if(g.magic&&highlight&&!empty&&id==null&&!selected){
    const [p,s]=rules.tile(g,k)
    if(chart){
     const light=highlight==='income',amount=light?s:p
     if(amount){
      detail+=' · '+amount+(light?' Starlight per turn':' points')
      badges.push(()=>{
       const px=Math.min(15,Math.max(11,unit*.23))
       c.font='bold '+px+'px Nunito,sans-serif'
       const text=String(amount),w=Math.min(unit*.97,c.measureText(text).width+9)
       const cy=y+unit*.14,h=Math.min(unit*.52,px*1.4)
       c.fillStyle=light?'#07363e':'#261a3e'
       c.strokeStyle=light?'#73e8db':'#f6cf88'
       c.lineWidth=1
       c.beginPath();c.roundRect(x-w/2,cy-h/2,w,h,h/2);c.fill();c.stroke()
       c.textAlign='center';c.fillStyle=light?'#a2ffef':'#ffedba'
       c.fillText(text,x,cy+Math.min(px*.35,h*.3),w-3)
      })
     }
    }else if(p||s)badges.push(()=>badge(x,y+.12*unit,p,s,'#fce6bd'))
   }else if(!g.magic&&highlight&&t.id!=null){
    let [p,s]=T.tile(g,k)
    label(c,x,y+.14*unit,p?String(p):'+'+s+' ✦',Math.max(10,Math.min(14,unit*.185)))
   }
   if(landing)continue
   const name=empty?(t.kind===4?'Lake':t.kind===6?'Hill':'Meadow'):g.magic?rules.name(t.id):t.id===0?'Observatory':T.pieces[t.id][0]
   button(x,y-(empty||isle?0:.105*unit),unit*.96,'plot',k,name+detail)
   if(isle&&!chart&&!empty&&unit>=31){
    const el=buttons.lastElementChild
    const effect=({1:'hearth',2:'petal',5:'hearth',7:'hearth',0:'glint',3:'glint',8:'glint',10:'glint',11:'glint'})[t.id]
    if(effect){
     el.classList.add(effect)
     el.style.setProperty('--phase',-((keynum(k)*137+performance.now())%6800)+'ms')
    }
   }
  }
  const flows=[]
  for(const b of bonds){
   const [x,y]=pos(b.other)
   if(isle)flows.push([pos(b.source),pos(b.to)])
   else path(c,pos(b.source),pos(b.to),'#99e9ff',2.5)
   // Keep the middle of a vertical link clear whichever end is selected.
   const above=y<pos(selected)[1]-.3*unit
   const by=above?Math.max(.245*unit,y-.523*unit):y+.155*unit
   badges.push(()=>reward(c,x,by,unit,b.p,b.s))
  }
  for(const fn of traces)fn()
  for(const fn of badges)fn()
  for(let args of sat)visit(...args)
  if(isle)World.field(canvas.parentElement,cw,ch,unit,(right+left)/2,(top+bottom)/2,pieces3D,voyages3D,flows)
  return {unit,pos}
 }
 return {mini,field}
})()
