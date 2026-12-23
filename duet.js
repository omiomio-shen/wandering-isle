// The two variants share a board, economy and scoring ledger. Only Relics
// offers lasting rule changes. This file is loaded only by the two playtests.
const Duet=(()=>{
 const node=typeof module!=='undefined'&&module.exports
 const T=node?require('./rules.js'):Trial,base=node?require('./enchant.js'):Enchant
 const variant=node?'grove':document.body.dataset.variant
 const W=node?require('./wonders.js'):variant==='relics'?Wonders:null
 function wonders(g){
  const list=W?.list(g)||[]
  const tree=list.find(w=>w.key==='tree'&&w.done)
  if(tree){
   // Show the entire living grove without changing the original seven-tile award.
   tree.tiles=[...forest(g,tree.center)]
   tree.income=tree.tiles.length
  }
  return list
 }
 const titles={grove:'Wildwood',relics:'Wandering Isle'}
 const buildings={
  0:['Observatory',0,0,6,'Generates 6 Starlight each turn.'],
  1:['Cottage',8,35,0,'+35 per adjacent tree. +25 on a lagoon.'],
  2:['Coral tree',7,25,0,'Connect 3 or more trees for +45 each. After 3 turns each tree blooms for +40.'],
  7:['Sun mill',12,45,2,'On or beside a lagoon, earn another 2 ✦ per turn.'],
  5:['Palace',26,155,7,'+110 if no palace touches it. +50 on a hill. '+(variant==='relics'?'First 3 palaces need 2 cottages each, then 3 each.':'Each needs two cottages.')]
 }
 const relics={
  orchard:['Heartwood',2,'Grow a forest of 5+ trees. Each of its trees next to a cottage gains 85 points.'],
  twin:['Twin lanterns',1,'Each cottage with exactly one cottage neighbor gains 110 points.'],
  tide:['Mirror lake',4,'Each building or tree on or beside a lagoon gains 65 points.'],
  forge:['Sun crown',5,'Each palace beside a mill gains 180 points.'],
  festival:['Festival',8,'Each cottage next to a palace gains 85 points.'],
  wind:['Firefly wheel',7,'Each mill gains 50 points per neighboring tree.'],
  circle:['Moon circle',10,'Each tree or building next to a spirit gains 70 points.'],
  peak:['Cloud gardens',6,'Each cottage or tree on or beside a hill gains 70 points.']
 }
 const schedule=limit=>limit===9?[2,6]:[3,12,21]
 const stages=g=>g.starTurns||schedule(g.limit)
 // Count a pending gift as offered so resuming never repeats a pair or drops a choice.
 function resume(g){
  if(g.variant!=='relics')return
  // Older saves credited a spirit at reveal time, while placement was locked.
  if(g.pending?.paid&&!g.revealed?.[g.pending.k]){
   const {k,kind,spirit}=g.pending
   g.revealed??={}
   g.revealed[k]=spirit?{kind,spirit}:{kind}
   const index=g.satchel.lastIndexOf(spirit)
   if(spirit&&index!==-1)g.satchel.splice(index,1)
  }
  // Credit newly eligible patterns on unfinished islands. Keep final scores intact.
  if(!g.done){g.wonders??={};W.check(g)}
  if(!g.starTurns){
   const old=g.limit===9?[2,5,8]:[3,9,16,23]
   const offered=g.relics.length+Number(!!g.choice)
   g.starTurns=old.slice(0,offered).concat(schedule(g.limit).slice(offered))
  }
  if(g.rival){
   // Keep the current six options, including any paid voyage awaiting placement.
   if(!g.done&&!g.traveled)g.savedVoyages=T.options(g)
   delete g.rival
  }
 }
 // A best belongs to one completed run, never a mixture of best turns.
 function rememberBest(g,data){
  if(g.variant!=='relics'||!g.done||g.log.length!==g.limit||g.log.at(-1)!==data.best[g.limit])return
  data.bestLogs??={}
  if(data.bestLogs[g.limit]?.at(-1)!==data.best[g.limit])data.bestLogs[g.limit]=g.log.slice()
 }
 function pace(g,data){
  const turn=g.log.length,history=data.bestLogs?.[g.limit]
  if(g.done||!turn||history?.length!==g.limit||history.at(-1)!==data.best[g.limit])return null
  const score=g.log[turn-1],benchmark=history[turn-1]
  return {turn,score,benchmark,delta:score-benchmark}
 }
 function offer(g){
  const index=stages(g).indexOf(g.turn)
  if(g.variant==='relics'&&index!==-1)g.choice=g.deck.slice(2*index,2*index+2)
 }
 function next(g){return g.variant==='relics'?stages(g).find(n=>n>g.turn):null}
 function start(seed=1140,limit=9,mode=variant,deck){
  const g=base.start(seed,limit,mode!=='relics')
  g.variant=mode;g.light=15;g.relics=[]
  // A fresh deal is independent of the island. Exact replays keep the original deck.
  g.deck=deck?.slice()??T.shuffle(Object.keys(relics),Math.floor(Math.random()*2**32))
  resume(g)
  for(const t of Object.values(g.land))if(t.id===2)t.born=1
  return g
 }
 const all=g=>Object.keys(g.land)
 const near=(g,k)=>T.neighbors(k).filter(j=>g.land[j])
 function forest(g,k){
  const group=new Set([k])
  for(const j of group)for(const h of near(g,j))if(g.land[h].id===2)group.add(h)
  return group
 }
 const upPoints=id=>({1:70,2:60,7:60,5:150})[id]
 // Count the production bonus once, even if several spirits power the tile.
 const upgradeBonus=(id,rows)=>[upPoints(id),id===5?3:rows.some(row=>row.s>0)?1:0]
 const cost=id=>id===5?15:7
 function ledger(g,k){
  const t=g.land[k],id=t?.id
  if(id==null||base.magicId(id))return []
  const [,price,p,s]=buildings[id],rows=[]
  const size=id===2?forest(g,k).size:0
  const add=(title,p,s=0,source=null)=>rows.push({title,p,s,source})
  add(buildings[id][0],p,s)
  if(g.wonders)for(const [key,w] of Object.entries(g.wonders)){
   // Credit the whole connected grove once, on the World Tree itself.
   if(w.center===k)add(W.catalog[key].title,W.catalog[key].points,key==='tree'?size:0)
  }
  if(!id)return rows
  const adj=near(g,k),of=i=>adj.filter(j=>g.land[j].id===i)
  const water=[k,...adj].some(j=>g.land[j].kind===4)
  const trees=of(2),homes=of(1),palaces=of(5)
  if(id===2){
   if(size>=3)add('Grove',45)
   if(g.turn-t.born>=3)add('In bloom',40)
  }
  if(id===1){
   if(t.kind===4)add('Lagoon',25)
   for(const j of trees)add('Coral tree',35,0,j)
  }
  if(id===7&&water)add('Waterwheel',0,2)
  if(id===5){
   if(!palaces.length)add('Lone palace',110)
   if(t.kind===6)add('Hilltop',50)
  }
  for(const j of adj){
   const a=base.spirits[g.land[j].id]
   if(a?.[1]===id)add(a[0],a[2],a[3],j)
  }
  for(const key of g.relics){
   const bonus={
    orchard:size>=5&&homes.length&&85,twin:id===1&&homes.length===1&&110,tide:water&&65,
    forge:id===5&&of(7).length&&180,festival:id===1&&palaces.length&&85,
    wind:id===7&&trees.length*50,circle:adj.some(j=>base.magicId(g.land[j].id))&&70,
    peak:[1,2].includes(id)&&[k,...adj].some(j=>g.land[j].kind===6)&&70
   }[key]
   if(bonus)add(relics[key][0],bonus)
  }
  if(t.up)add('Upgrade',...upgradeBonus(id,rows))
  return rows
 }
 function tile(g,k){return ledger(g,k).reduce(([p,s],r)=>[p+r.p,s+r.s],[0,0])}
 function value(g){
  let points=g.bank,income=g.extra
  for(const k of all(g)){const [p,s]=tile(g,k);points+=p;income+=s}
  return {points,income}
 }
 function links(g,k){
  return [k,...near(g,k)].flatMap(j=>ledger(g,j).filter(r=>r.source&&(j===k||r.source===k)).map(r=>({...r,to:j,other:j===k?r.source:j})))
 }
 function build(g,k,id){
  if(g.choice||g.pending||g.done||g.land[k]?.id!==null)return false
  if(base.magicId(id)){
   if(!base.build(g,k,id))return false
   if(g.wonders)W.check(g)
   return true
  }
  if(!id||!buildings[id]||(id===5&&T.need(g))||g.light<buildings[id][1])return false
  g.light-=buildings[id][1];g.land[k].id=id
  if(id===2)g.land[k].born=g.turn
  if(g.wonders)W.check(g)
  return true
 }
 function upgrade(g,k){
  const t=g.land[k]
  if(g.choice||g.pending||g.done||!t?.id||!buildings[t.id]||t.up||g.light<cost(t.id))return false
  g.light-=cost(t.id);t.up=true;return true
 }
 function preview(g,k,id){
  if(!g.land[k])return null
  const copy={...g,land:{...g.land,[k]:{...g.land[k]}},satchel:[...g.satchel]}
  if(!build(copy,k,id))return null
  const before=value(g),after=value(copy)
  const joins=links(copy,k)
  const crowns=Object.keys(copy.wonders||{}).filter(key=>!g.wonders[key]).map(key=>W.catalog[key].title)
  return {crowns,p:after.points-before.points,s:after.income-before.income,links:joins,bonus:after.points-before.points>(buildings[id]?.[2]||0)}
 }
 function choose(g,key){
  if(!g.choice?.includes(key)||g.done)return false
  g.relics.push(key);delete g.choice;return true
 }
 function gain(g,key){return value({...g,relics:[...g.relics,key]}).points-value(g).points}
 function finish(g){
  if(g.done||g.choice||g.pending)return false
  const old=value(g)
  T.finish(g,old);g.sail=null
  if(g.rival)g.rival.points+=g.limit===9?105:20
  if(!g.done){base.chart(g);offer(g)}
  return true
 }
 // Old Wandering Isle saves have no reclamation counter.
 const landPrice=g=>g.variant==='relics'?20+5*(g.reclaimed??0):null
 function reclaim(g,k){
  const price=landPrice(g)
  if(price===null||g.done||g.choice||g.pending||g.light<price||!base.sites(g).includes(k))return false
  g.land[k]={id:null,kind:0}
  g.light-=price
  g.reclaimed=(g.reclaimed??0)+1
  return true
 }
 const depart=(g,k)=>!g.choice&&base.depart(g,k)
 return {...base,wonders,landPrice,reclaim,variant,titles,buildings,start,resume,rememberBest,pace,forest,ledger,tile,value,links,build,upgrade,cost,upPoints,upgradeBonus,preview,relics,stages,next,choose,gain,finish,depart}
})()
if(typeof module!=='undefined')module.exports=Duet
