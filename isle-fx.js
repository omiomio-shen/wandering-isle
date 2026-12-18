// The scoring ledger is the source of truth. Connected pieces can both gain
// and lose bonuses in the same move, even outside the immediate neighborhood.
const IsleFX=(()=>{
 function changes(rules,previous,current,origin){
  const out=[]
  for(const key of Object.keys(current.land)){
   if(key===origin)continue
   const [oldP,oldS]=rules.tile(previous,key),[p,s]=rules.tile(current,key)
   if(p!==oldP||s!==oldS)out.push({key,points:p-oldP,light:s-oldS})
  }
  // An existing spirit or tree may only affect the newly placed building.
  for(const link of rules.links(current,origin)){
   if(link.to===origin&&!out.some(t=>t.key===link.source))
    out.push({key:link.source,incoming:true})
  }
  return out
 }
 // Moon Circle pays once per neighbor, even when multiple spirits touch it.
 function circleBonus(rules,previous,current,key){
  if(!current.relics.includes('circle')||!previous||previous.land[key]?.id!==null)return 0
  const title=rules.relics.circle[0]
  const bonus=(state,j)=>rules.ledger(state,j).find(row=>row.title===title)?.p||0
  return Object.keys(current.land).reduce((sum,j)=>sum+bonus(current,j)-bonus(previous,j),0)
 }
 function play(sheet,layout,origin,changes,gain,income){
  if(!layout||matchMedia('(prefers-reduced-motion: reduce)').matches)return
  const {unit,pos}=layout
  const score=document.querySelector('.metrics button:nth-child(2)')
  if(gain&&score){
   const badge=document.createElement('span')
   badge.className='rewardFloat'
   badge.setAttribute('aria-hidden','true')
   badge.textContent=(gain>0?'+':'')+gain.toLocaleString('en-US')
   score.append(badge)
   badge.addEventListener('animationend',()=>badge.remove(),{once:true})
  }
  if(income)document.querySelector('.metrics em')?.animate(
   [{color:'#fff',textShadow:'0 0 12px #69ffe7'},{}],{duration:950})
  const fx=document.createElement('canvas')
  fx.className='isleBurst'
  fx.setAttribute('aria-hidden','true')
  const ratio=Math.min(2,devicePixelRatio||1,1800/Math.max(sheet.clientWidth,sheet.clientHeight))
  fx.width=Math.round(sheet.clientWidth*ratio);fx.height=Math.round(sheet.clientHeight*ratio)
  const c=fx.getContext('2d')
  c.scale(ratio,ratio)
  sheet.append(fx)
  const anchor=key=>{const [x,y]=pos(key);return [x,y-unit*.22]}
  const here=anchor(origin)
  const arcs=changes.map(({key,incoming,points,light},i)=>{
   const end=anchor(key),[x,y]=incoming?end:here,[u,v]=incoming?here:end
   const lift=Math.min(unit*.52,Math.hypot(x-u,y-v)*.5)
   const color=points<0||light<0?'#ffa0b4':light>0||incoming?'#83ffea':'#ffda83'
   return {x,y,u,v,lift,color,delay:Math.min(220,i*50)}
  })
  const size=Math.min(104,Math.max(40,unit))
  function star(x,y,r,color){
   Art.glow(c,x,y,r*2.3,color)
   c.beginPath()
   for(let i=0;i<8;i++){
    const t=i*Math.PI/4,s=i%2?r*.29:r
    c.lineTo(x+Math.cos(t)*s,y+Math.sin(t)*s*1.25)
   }
   c.fillStyle='#fffce2';c.fill()
  }
  function bloom(x,y,t,color){
   if(t<0||t>=1)return
   c.globalAlpha=(1-t)**2
   Art.glow(c,x,y,size*(.38+t*.32),color)
   c.strokeStyle=color;c.lineWidth=1.6
   c.beginPath();c.ellipse(x,y+size*.2,size*(.25+t*.31),size*(.12+t*.19),0,0,Math.PI*2);c.stroke()
   for(let i=0;i<8;i++){
    const d=size*(.09+(.36+i%3*.09)*Math.sqrt(t))
    star(x+Math.cos(i*2.4)*d,y+Math.sin(i*2.4)*d*.75-size*t*.2,size*(.028+i%3*.012),color)
   }
  }
  function trail({x,y,u,v,lift,color,delay},time){
   const t=(time-delay-65)/460
   if(t<0)return
   if(t>=1)bloom(u,v,(t-1)*.8,color)
   if(t>1.65)return
   // A tapered comet follows a shallow arc between tile centers.
   let a=x,b=y
   for(let i=0;i<=16;i++){
    const f=Math.max(0,Math.min(1,t-(16-i)*.04))
    const px=x+(u-x)*f,py=y+(v-y)*f-4*lift*f*(1-f)
    if(i){
     c.globalAlpha=i/16
     c.strokeStyle=i>12?'#fffbe3':color
     c.lineWidth=size*(.01+i*.002)
     c.beginPath();c.moveTo(a,b);c.lineTo(px,py);c.stroke()
    }
    a=px;b=py
   }
   if(t<=1)star(a,b,size*.082,color)
  }
  const start=performance.now()
  function frame(now){
   const time=now-start
   if(!fx.isConnected)return
   if(time>(arcs.length?1340:650)){fx.remove();return}
   c.clearRect(0,0,fx.width/ratio,fx.height/ratio)
   bloom(...here,time/650,'#ffdc91')
   for(const arc of arcs)trail(arc,time)
   requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
 }
 return {changes,circleBonus,play}
})()
if(typeof module!=='undefined')module.exports=IsleFX
