// Experimental rules sit on top of the Wandering Isle map. All awards and
// the in-game explanations come from the same per-tile ledger.
const Enchant=(()=>{
 const T=typeof require==='function'?require('./rules.js'):Trial
 const fare=4
 const spirits={
  10:['Moon Moth',2,25,2,'tree'],
  8:['Lantern Keeper',1,45,1,'cottage'],
  3:['Sunstone',7,60,3,'mill'],
  11:['Dream Gate',5,110,0,'palace']
 }
 const buildings={
  0:['Observatory',0,0,5,'Your first source of Starlight.'],
  1:['Cottage',5,30,0,'+15 points per neighboring tree. +25 on water.'],
  2:['Coral tree',6,10,2,'+15 points to each nearby cottage. Loves Moon Moths.'],
  7:['Sun mill',10,50,4,'+1 Starlight per turn per neighboring cottage.'],
  5:['Palace',20,150,0,'+50 points on a hill. Requires two cottages per palace.']
 }
 const name=id=>spirits[id]?.[0]||buildings[id]?.[0]
 const describe=id=>{
  let [n,target,p,s,kind]=spirits[id]
  return 'Each adjacent '+kind+' gains +'+p+' pts'+(s?' and +'+s+' Starlight per turn':'')+'.'
 }
 const magicId=id=>!!spirits[id]
 function hash(g,k,tag){
  let n=g.seed>>>0
  for(const ch of k+tag){n=Math.imul(n^ch.charCodeAt(0),0x01000193)}
  n=Math.imul(n^(n>>>16),0x7feb352d)
  n=Math.imul(n^(n>>>15),0x846ca68b)
  return (n^(n>>>16))>>>0
 }
 function chart(g){
  const opts=T.options(g)
  const keys=opts.filter(k=>k!==g.rival?.target).sort((a,b)=>hash(g,a,'mist')-hash(g,b,'mist'))
  g.hidden=keys.slice(0,2)
 }
 function outcome(g,k){
  const draw=hash(g,k,'voyage')
  if(draw%2===0)return {kind:[2,3,4,6][(draw>>>3)%4]}
  return {kind:0,spirit:[8,3,11][(draw>>>4)%3]}
 }
 function start(seed=1140,limit=9,withRival=true){
  const g=T.start('C',seed,limit,withRival)
  // The old moth and whale were global. A spirit now needs a home.
  for(let k in g.sky)if(g.sky[k]===9||g.sky[k]===10)g.sky[k]=11
  g.magic=true;g.land['0,-1'].id=2
  g.satchel=[10];g.log=[];g.fares=0;g.rare=0;g.sail=null
  chart(g);return g
 }
 function ledger(g,k){
  const t=g.land[k],id=t?.id
  if(id==null)return []
  const near=T.neighbors(k).filter(j=>g.land[j]?.id!=null)
  const rows=[],add=(title,p,s=0,source=null)=>rows.push({title,p,s,source})
  if(spirits[id])return rows
  const [,cost,p,s]=buildings[id]
  add(name(id),p,s)
  if(t.up)add('Level II',p,s)
  if(id===1&&t.kind===4)add('Lagoon',25)
  if(id===5&&t.kind===6)add('Hilltop',50)
  for(let j of near){
   let a=g.land[j].id
   if(id===1&&a===2)add('Coral tree',15,0,j)
   if(id===7&&a===1)add('Cottage',0,1,j)
   if(spirits[a]?.[1]===id)add(name(a),spirits[a][2],spirits[a][3],j)
  }
  return rows
 }
 function tile(g,k){
  return ledger(g,k).reduce(([p,s],row)=>[p+row.p,s+row.s],[0,0])
 }
 function value(g){
  let points=g.bank,income=g.extra
  for(const k in g.land){
   const [p,s]=tile(g,k);points+=p;income+=s
  }
  return {points,income}
 }
 function links(g,k){
  return Object.keys(g.land).flatMap(j=>ledger(g,j).filter(r=>r.source&&(j===k||r.source===k)).map(r=>({...r,to:j,other:j===k?r.source:j})))
 }
 function build(g,k,id){
  if(g.pending)return false
  if(!spirits[id])return T.build(g,k,id)
  const i=g.satchel.indexOf(id)
  if(i<0||g.done||!g.land[k]||g.land[k].id!=null)return false
  g.land[k].id=id;g.satchel.splice(i,1);return true
 }
 function preview(g,k,id){
  const copy={...g,land:{...g.land,[k]:{...g.land[k]}},satchel:[...g.satchel]}
  if(!build(copy,k,id))return null
  const impact=[k,...T.neighbors(k)].map(j=>{
   let [p,s]=tile(copy,j),[old,inc]=tile(g,j)
   return {k:j,p:p-old,s:s-inc}
  })
  return {p:impact.reduce((n,t)=>n+t.p,0),s:impact.reduce((n,t)=>n+t.s,0),links:links(copy,k)}
 }
 // In Wandering Isle, the fare buys a reveal. The tile and its reward
 // belong together until the player picks a landing site.
 function sites(g){
  return T.frontier(g.land).filter(k=>T.neighbors(k).filter(j=>g.land[j]).length>=2)
 }
 function depart(g,k){
  if(g.done||g.pending||g.traveled||!T.options(g).includes(k)||!sites(g).length)return false
  const known=g.revealed?.[k]
  const paid=!!known||g.hidden.includes(k)
  if(paid&&!known&&g.light<fare)return false
  const result=known||(paid?outcome(g,k):{kind:g.sky[k]})
  if(paid&&!known){
   g.light-=fare;g.fares++
   if(result.spirit)g.rare++
   if(g.variant==='relics'){
    g.revealed??={}
    g.revealed[k]=result
   }else if(result.spirit)g.satchel.push(result.spirit)
  }
  g.pending={k,...result,paid}
  return true
 }
 function cancel(g){
  if(!g.pending||(g.pending.paid&&!g.revealed?.[g.pending.k]))return false
  delete g.pending
  return true
 }
 function land(g,spot){
  if(!g.pending||!sites(g).includes(spot))return false
  const {k,...reward}=g.pending
  if(!T.claim(g,k,null,{spot,kind:reward.kind}))return false
  if(g.revealed?.[k]){
   if(reward.spirit)g.satchel.push(reward.spirit)
   delete g.revealed[k]
  }
  g.sail=reward
  delete g.pending
  return true
 }
 function finish(g){
  if(g.done||g.pending)return false
  const total=value(g)
  // Leave the original games' accounting unchanged.
  T.finish(g,total)
  g.sail=null
  if(!g.done)chart(g)
  return true
 }
 return {fare,spirits,buildings,name,describe,magicId,chart,outcome,start,ledger,tile,value,links,build,preview,sites,depart,cancel,land,finish}
})()
if(typeof module!=='undefined')module.exports=Enchant
