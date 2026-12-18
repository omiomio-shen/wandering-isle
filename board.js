// The board uses axial hex coordinates. Project the ground and depth-sort the miniatures.
const Art=(()=>{
const atlas=new Image();atlas.src='pieces.png'
const tau=2*Math.PI
const crops=[[12,0,347,360],[365,15,344,339],[720,15,365,335],[1099,15,346,336],
 [15,373,338,333],[371,353,342,355],[741,364,335,339],[1122,361,317,347],
 [29,730,326,322],[361,722,355,346],[721,723,369,337],[1105,718,320,350]]
function piece(ctx,id,x,y,w,filter='none'){
 const area=crops[Game.sprite(id)];ctx.save();ctx.filter=filter
 if(atlas.naturalWidth)ctx.drawImage(atlas,...area,x-w/2,y-w*area[3]/area[2],w,w*area[3]/area[2]);ctx.restore()
}
function poly(c,pts,fill,stroke,width=1){
 c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath()
 if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke()}
}
function disk(c,x,y,r,color,h=r){
 c.beginPath();c.ellipse(x,y,r,h,0,0,tau);c.fillStyle=color;c.fill()
}
function grad(c,x,y,x2,y2,...colors){
 const a=c.createLinearGradient(x,y,x2,y2);colors.forEach((v,i)=>a.addColorStop(i/(colors.length-1),v));return a
}
function glow(c,x,y,r,col){
 const a=c.createRadialGradient(x,y,0,x,y,r);a.addColorStop(0,col);a.addColorStop(1,'transparent');disk(c,x,y,r,a)
}
function sky(){
 const canvas=document.getElementById('sky'),c=canvas.getContext('2d')
 let w=canvas.width=innerWidth*1.25,h=canvas.height=innerHeight*1.25
 let r=Game.random(700)
 c.fillStyle=grad(c,0,0,w,h,'#090f2c','#191738','#091029');c.fillRect(0,0,w,h)
 c.globalCompositeOperation='screen'
 for(let i=0;i<310;i++){
  let x=r()*w,y=h*(.74-.48*x/w+.23*Math.sin(6*x/w)+(r()-.5)*.42)
  glow(c,x,y,(.03+r()*.22)*w,['#4930991d','#73399719','#2964af18'][i%3])
 }
 for(let i=0;i<w*h/900;i++){
  let x=r()*w,y=r()*h,b=r()
  disk(c,x,y,r()*1.3+.3,'rgba(220,232,255,'+b*.85+')')
  if(b>.97){glow(c,x,y,13,'#8da9ff9b');poly(c,[[x-5,y],[x-.7,y-.7],[x,y-7],[x+.7,y-.7],[x+5,y],[x+.7,y+.7],[x,y+7],[x-.7,y+.7]],'#fffbe8')}
 }
 c.globalCompositeOperation='source-over'
 c.save();c.translate(w*.104,h*.24);c.rotate(-.37)
 const R=Math.min(w,h)*.05
 glow(c,0,0,R*1.8,'#e3b1ff40')
 disk(c,0,0,R,grad(c,-R,-R,R,R,'#211d4d','#454274','#c08ebb','#ffdeb3'))
 c.beginPath();c.ellipse(0,0,1.65*R,.29*R,0,-.55,Math.PI+.55);c.strokeStyle='#d9bcff9a';c.lineWidth=R*.07;c.stroke()
 c.restore()
}
const themes=[['#8bd9b1','#348486','#26516b'],['#b2a1f1','#7766ba','#413d82'],['#ffce9a','#b06c96','#574078']]
function ground(c,x,y,w,t,i,sel,world,outer,active){
 const rand=Game.random(i*1287+91),lake=t.type==='lake',hill=t.type==='hill',locked=t.open===false
 const colors=lake?['#9dfaf8','#36bbc8','#135188']:hill?['#ffce93','#bd8e98','#68517c']:themes[world]
 const pts=Array.from({length:6},(_,j)=>[x+Math.sin(tau*j/6)*w*.565,y-Math.cos(tau*j/6)*w*.411])
 const depth=w*(outer?.24:.45+rand()*.18)
 if(locked){
  c.save();c.setLineDash([4,4]);poly(c,pts,'#9d94de28',sel?'#ffdf88':'#c0bedaa0',2);c.restore()
 }else{
  const tip=[x+w*(rand()-.5)*.4,y+depth+w*.35]
  for(let j=1;j<5;j++){
   let p=pts[j],q=pts[(j+1)%6],a=[p[0],p[1]+depth*.71],b=[q[0],q[1]+depth*.71]
   poly(c,[p,q,b,a],grad(c,p[0],p[1],a[0],a[1],colors[2],j<3?'#332461':'#504180','#292455'))
   poly(c,[p,q,tip],j<3?'#27154476':'#7873ac45')
   poly(c,[a,b,tip],j<3?'#222048':'#3d3266')
   poly(c,[p,[q[0]*.25+p[0]*.75,q[1]*.25+p[1]*.75],a],rand()>.4?'#b39cee47':'#0f133969')
   if(j===2||j===3){
    const u=p[0]+(q[0]-p[0])*.35,v=p[1]+depth*.54
    poly(c,[[u-w*.08,v],[u,v-w*.06],[u+w*.08,v],[u+w*.03,v+w*.26]],grad(c,u-w*.08,v,u+w*.07,v,'#444183','#bca9f3','#5747ad','#7763ae'))
    poly(c,[[u-w*.08,v],[u,v-w*.06],[u+w*.03,v+w*.26]],'#fbdaff5e')
   }
  }
  poly(c,pts.map(([u,v])=>[u,v+w*.075]),colors[2],'#cea776',1)
  poly(c,pts,grad(c,x-w*.15,y-w*.38,x+w*.15,y+w*.45,...colors),'#ede1fc8a',1.25)
  for(let k=0;k<155;k++){
   let a=(rand()-.5)*.94,b=(rand()-.5)*.74
   if(Math.abs(b)+Math.abs(a)*.42>.39)continue
   disk(c,x+a*w,y+b*w,w*(.003+rand()*.009),rand()<.5?'#fff2d943':'#18074226',lake?w*.002:w*.005)
  }
  if(lake){
   glow(c,x-w*.1,y,w*.28,'#4fffe3ac')
   for(let z=0;z<3;z++){
    c.beginPath();c.ellipse(x,y,w*(.13+z*.09),w*(.06+z*.05),0,.1,5);c.strokeStyle='#cefdfa9a';c.lineWidth=1;c.stroke()
   }
  }
 }
 if(active||sel){
  c.save();c.shadowColor=sel?'#ffce5d':'#a8fffd';c.shadowBlur=9
  poly(c,pts,sel?'#ffd88849':'#fefffd12',sel?'#ffe699':'#b2fcff',sel?3:1.6);c.restore()
 }
}
function details(c,t,i,x,y,size,outer,world){
 const r=Game.random(851*i+97)
 if(!t.open||outer)return
 if(t.type==='lake'){
  for(let j=0;j<12;j++){
   let dx=x+(r()-.5)*size*.5,dy=y+(r()-.5)*size*.35
   disk(c,dx,dy,size*.021,'#eeffffc0',size*.004)
  }
  if(Game.land[i][1]===2||Game.land[i][0]+Game.land[i][1]===2&&Game.land[i][1]>=0){
   const side=Game.land[i][1]===2?-1:1
   for(let k=0;k<26;k++){
    const u=x+side*size*(.16+k*.008),v=y+size*(.343-k*.0034),z=v+size*(r()*.38+.18)
    poly(c,[[u,v],[u+size*.014,v],[u+size*.011,z],[u,z]],grad(c,u,v,u,z,'#a9fffbb0','#65d8ec99','#62ace500'))
    disk(c,u,z,size*.006,'#92ffffab')
   }
  }
  return
 }
 // Small banks of luminous flora mark the meadow edges.
 for(const sign of [-1,1]){
  const xx=x+sign*size*(.25+r()*.12),yy=y+size*(.12+r()*.06)
  for(let k=0;k<24;k++){
   let X=xx+size*(r()-.5)*.18,Y=yy+(r()-.5)*size*.067
   disk(c,X,Y,size*(.01+r()*.018),['#2a28596b','#35386491','#eeceff61','#afffe673'][k%4])
   if(k%3===2){
    let high=Y-size*(r()*.095+.009)
    poly(c,[[X,Y],[X+size*.005,Y],[X-size*.009,high]],'#d9f3e98a')
    disk(c,X-size*.009,high,size*.01,k%2?'#f4dda4':'#cdf6ff')
   }
  }
 }
 if(t.id==null&&i%3===0)piece(c,4,x-size*.34,y-size*.055,size*.145)
 if(t.id===0)piece(c,8,x+size*.32,y+size*.24,size*.31)
}
function draw(canvas,g,outer,selection,expanding,placing,display,targets){
 const w=canvas.clientWidth,h=canvas.clientHeight
 if(!w||!h)return
 const c=canvas.getContext('2d'),scale=Math.min(2,devicePixelRatio||1.5)
 canvas.width=w*scale;canvas.height=h*scale;c.scale(scale,scale)
 const large=!outer&&(expanding||g.b.some((t,i)=>Game.distance(Game.land[i])===3&&t.open))
 const unit=Math.min(w/(outer?5.65:large?7.3:5.48),h/(outer?5.18:large?5.88:4.58))
 const size=outer?unit*.68:unit,dh=outer?.91:.624
 const pts=outer?Game.sky:Game.land,rows=[]
 targets.replaceChildren()
 pts.forEach(([q,r],i)=>{
  const t=outer?g.nodes[i]:g.b[i]
  if(!outer&&!t.open&&!expanding)return
  let x=w/2+(q+r/2)*unit,y=h*.5+r*unit*dh-(t.type==='hill'?unit*.105:0)
  const active=outer?Game.steps(g,i)<=g.moves&&i!==g.at:placing!=null&&t.open&&t.type!=='lake'&&t.id==null
  rows.push({x,y,i,t,active})
 })
 if(outer){
  c.lineWidth=1.5;c.setLineDash([3,6])
  for(const a of rows)for(const b of rows)if(b.i>a.i&&Game.distance(pts[b.i],pts[a.i])===1){
   c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.strokeStyle='#c5bcf780';c.stroke()
  }
  c.setLineDash([])
 }else{
  glow(c,w*.52,h*.58,unit*2.6,'#8377f74a')
 }
 const label=(x,y,txt,bg='#151333eb',color='#ffeaac')=>{
  const s=Math.min(16,Math.max(11,unit*.127));c.font='bold '+s+'px Nunito, sans-serif'
  const d=c.measureText(txt).width+13
  c.fillStyle=bg;c.beginPath();c.roundRect(x-d/2,y-s*.76,d,s*1.5,15);c.fill()
  c.textAlign='center';c.fillStyle=color;c.fillText(txt,x,y+s*.34)
 }
 for(const {x,y,i,t,active} of rows){
  const sel=selection===i,me=outer&&g.at===i,rival=outer&&g.rival===i&&!t.taken
  c.save()
  if(outer&&t.taken&&!me&&!sel)c.globalAlpha=.55
  ground(c,x,y,size,t,i,sel,g.world,outer,active)
  if(!outer&&t.type==='lake'&&g.reflect)piece(c,0,x,y+size*.07,size*.32)
  if(t.id!=null){
   let id=outer&&t.taken?(me?8:null):t.id
   if(id!=null){
    const dim=size*(outer?.85:id===0?.96:t.level===2?.93:.78)
    disk(c,x,y+size*.06,size*.29,'#1f11495d',size*.105)
    if(id===0||id===9)glow(c,x,y-size*.19,size*.55,'#ffd98480')
    piece(c,id,x,y+size*.145,dim)
   }
   if(outer){
    if(me&&!t.taken)piece(c,8,x-size*.34,y+size*.29,size*.48)
    if(me||rival||t.taken)label(x,y+size*.26,me?'You':rival?'Rival':t.taken==='rival'?'Taken':t.taken==='you'?'Saved':'Start',me?'#ffdb8c':rival?'#9e4067':'#171433',me?'#382544':'#fff')
    else if(t.visited)label(x,y+size*.23,'✓')
   }else if(t.level===2)label(x+size*.23,y+.1*size,'II')
  }else if(!t.open||active||sel&&t.type!=='lake'){
   c.fillStyle='#ffefbf';c.textAlign='center';c.font='bold '+Math.max(18,size*.23)+'px Nunito';c.fillText('+',x,y+size*.075)
  }else if(t.type==='hill'){
   poly(c,[[x-size*.14,y+5],[x,y-size*.09],[x+size*.14,y+5]],'#fff4db97')
  }
  details(c,t,i,x,y,size,outer,g.world)
  if(!outer&&display&&t.open){
   const v=Game.yields(g).tiles[i]
   if(v.s||v.p)label(x,y+size*.16,v.s?'✦ '+v.s+(v.p?' / '+v.p:''):v.p+' pt')
  }
  c.restore()
  const button=document.createElement('button')
  button.dataset.do='tile';button.dataset.i=i
  button.className='tile'+(sel?' selected':'')
  const name=t.id!=null?Game.items[t.id][0]:!t.open?'Expand':t.type
  button.setAttribute('aria-label',name+' '+(i+1)+(rival?' · Rival target':'')+(me?' · You':''))
  button.title=name+(outer?' · '+Game.steps(g,i)+' steps':'')
  button.style.cssText='left:'+x+'px;top:'+(y-(t.id!=null?.13:0)*size)+'px;width:'+size*.96+'px;height:'+size*(outer?1.12:.72)+'px'
  targets.append(button)
 }
}
return {draw,sky,atlas,ground,glow,piece,disk,grad}
})()
