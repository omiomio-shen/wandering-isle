// Deterministic game rules. The UI previews moves on a clone of the current run.
const Game=(()=>{
const worlds=[
 ['Verdant Expanse','Gardens, moths and flowering trees',2,[2,4,10]],
 ['Celestial Sea','Mirror lakes, crystals and sky whales',9,[3,9,9]],
 ['Forgotten Empire','Palaces, ancient relics and gates',5,[5,11,14]]
]
const items=[
 ['Moon observatory',0,'Your home. Earns 5 Starlight and 2 points each turn.'],
 ['Star cottage',5,'+4 points a turn. Each nearby tree or mushroom adds 3.'],
 ['Coral tree',6,'+2 Starlight a turn. An adjacent moth doubles it.'],
 ['Prism cluster',5,'+3 Starlight a turn. Adds 2 more on a hill.'],
 ['Glow garden',4,'+5 points a turn, plus 5 beside a lake.'],
 ['Sky palace',19,'+90 on placement. +9 points a turn, or 14 on a hill.'],
 ['Star lens',6,'+4 points a turn and 5 for each adjacent crystal. +60 on placement.'],
 ['Sun mill',9,'+3 Starlight and 1 more per neighboring cottage.'],
 ['Traveler',0,'Explore the outer reaches.'],
 ['Sky whale',10,'+6 points a turn and 6 per neighboring lake. +70 on arrival.'],
 ['Lunar moth',5,'+5 points a turn. Doubles production of every adjacent tree.'],
 ['Astral gate',12,'+100 on placement. +3 points a turn for each different adjacent structure or species.'],
 ['Reflection',9,'Each lake copies its best neighbor’s point yield every turn. Permanent this run.'],
 ['Star charts',7,'Permanently gain 1 extra step per turn, starting now.'],
 ['Sun relic',6,'Bank 95 points immediately. No land needed.']
]
const awards=[
 ['Moonlit orchard','Grow 3 trees with a lunar moth beside each.',240],
 ['Twin horizons','Reflect a palace in a lake.',220],
 ['Stargazer','Surround a star lens with at least 2 prism clusters.',210],
 ['Grand migration','Settle a sky whale between two lakes.',260],
 ['Full circle','Give an astral gate 6 different neighbors.',320],
 ['City of light','Earn 30 Starlight in a single turn.',200],
 ['Far from home','Visit 45 outer islands in a run.',250],
 ['Close company','Build 5 cottages, each beside a tree or garden.',260]
]
const costOnce={5:90,6:60,9:70,11:100,12:50,13:40,14:95}
const sprite=id=>[null,null,null,null,null,null,null,null,null,null,null,null,0,6,3][id]??id
const hex=(r)=>{let a=[];for(let y=-r;y<=r;y++)for(let x=-r;x<=r;x++)if(Math.abs(x+y)<=r)a.push([x,y]);return a}
const land=hex(3),sky=hex(2),distance=([x,y],[u,v]=[0,0])=>Math.max(Math.abs(x-u),Math.abs(y-v),Math.abs(x-u+y-v))
const near=land.map(p=>land.map((q,i)=>distance(p,q)==1?i:-1).filter(i=>i>=0))
function random(n){return ()=>((n=Math.imul(1664525,n)+1013904223>>>0)/4294967296)}
function shuffle(a,r){for(let i=a.length-1;i>0;i--){let j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function chart(g){
 const r=random(g.seed+g.world*1000003+g.turn*541)
 let bag=shuffle([2,3,4,5,6,7,9,10,11,14,...worlds[g.world][3],3,4,10,g.reflect?14:12,g.steps>3?11:13],r)
 g.nodes=sky.map((p,i)=>({id:i===9?8:bag.pop(),visited:i===9,taken:i===9?'start':''}))
 g.at=9;g.rival=shuffle([0,2,7,11,16,18],r)[0];g.order=shuffle(sky.map((_,i)=>i),r)
}
function start(world,seed){
 const r=random(seed+world*10009),b=land.map(p=>({type:'field',id:null,open:distance(p)<=2,level:1}))
 const spots=shuffle(land.map((_,i)=>i).filter(i=>distance(land[i])===1),r)
 b[18].id=0;b[spots[0]].id=1;b[spots[1]].id=2;b[spots[2]].type='lake';b[spots[3]].type='hill'
 const ring=shuffle(land.map((_,i)=>i).filter(i=>distance(land[i])===2),r)
 ring.slice(0,world===1?2:1).forEach(i=>b[i].type='lake')
 ring.slice(3,6).forEach(i=>b[i].type='hill')
 const g={world,seed,b,turn:1,stars:12,steps:3,moves:3,reflect:false,bag:[],found:[],visits:0,history:[],earned:[],done:false,
 score:{growth:0,exploration:0,discoveries:0,achievements:0}}
 chart(g);return g
}
const score=g=>Object.values(g.score).reduce((a,b)=>a+b,0)
const around=(g,i)=>near[i].map(j=>g.b[j].id).filter(v=>v!=null)
function yields(g){
 const tiles=g.b.map(({id,type,level},i)=>{
  const a=around(g,i),count=(...ids)=>a.filter(x=>ids.includes(x)).length
  let s=0,p=0,l=near[i].filter(j=>g.b[j].type==='lake').length
  switch(id){
   case 0:s=5;p=2;break
   case 1:p=4+3*count(2,4);break
   case 2:s=count(10)?4:2;break
   case 3:s=type==='hill'?5:3;break
   case 4:p=l?10:5;break
   case 5:p=type==='hill'?14:9;break
   case 6:p=4+5*count(3);break
   case 7:s=3+count(1);break
   case 9:p=6+6*l;break
   case 10:p=5;break
   case 11:p=new Set(a).size*3;break
  }
  return {s:s&&s+(level-1)*2,p:p&&p*level}
 })
 if(g.reflect)g.b.forEach((t,i)=>{if(t.type==='lake')tiles[i].p=Math.max(0,...near[i].map(j=>g.b[j].type==='lake'?0:tiles[j].p))})
 return {tiles,s:tiles.reduce((n,t)=>n+t.s,0),p:tiles.reduce((n,t)=>n+t.p,0)}
}
function achievements(g,y){
 let count=(id,cond)=>g.b.filter((t,i)=>t.id===id&&cond(around(g,i),i)).length
 return [count(2,a=>a.includes(10))>=3,g.reflect&&count(5,(_,i)=>near[i].some(j=>g.b[j].type==='lake'&&y.tiles[j].p===y.tiles[i].p))>0,
 count(6,a=>a.filter(id=>id===3).length>=2)>0,count(9,(_,i)=>near[i].filter(j=>g.b[j].type==='lake').length>=2)>0,
 count(11,a=>new Set(a).size===6)>0,y.s>=30,g.visits>=45,count(1,a=>a.some(id=>[2,4].includes(id)))>=5]
}
const expand=g=>8+g.b.filter(t=>t.open).length-19
const improve=id=>id===5?25:id===11?21:14
const steps=(g,i)=>distance(sky[g.at],sky[i])
const buy=(g,id)=>g.bag.includes(id)?0:items[id][1]
function act(g,action,i,id){
 if(g.done)return false
 const t=g.b[i],node=g.nodes[i]
 function spend(n){if(n>g.stars)return false;g.stars-=n;return true}
 switch(action){
 case 'build':{
  if(!t?.open||t.type==='lake'||t.id!=null||![1,2,5,7].includes(id)&&!g.bag.includes(id)||!spend(buy(g,id)))return false
  t.id=id;g.score.discoveries+=costOnce[id]||0
  if(g.bag.includes(id))g.bag.splice(g.bag.indexOf(id),1)
  break}
 case 'expand':
  if(!t||t.open||!spend(expand(g)))return false
  t.open=true;break
 case 'improve':
  if(!t?.id||t.level>1||!spend(improve(t.id)))return false
  t.level++;break
 case 'move':{
  if(!node||i===g.at||steps(g,i)>g.moves)return false
  g.moves-=steps(g,i);g.at=i
  if(!node.visited){node.visited=true;g.score.exploration+=15;g.visits++}
  break}
 case 'collect':{
  if(!node||i!==g.at||node.taken||!spend(items[node.id][1]))return false
  node.taken='you';id=node.id
  if(!g.found.includes(id))g.found.push(id)
  if(id<12)g.bag.push(id)
  else {g.score.discoveries+=costOnce[id];if(id===12)g.reflect=true;if(id===13){g.steps++;g.moves++}}
  break}
 case 'end':{
  const y=yields(g);g.stars+=y.s;g.score.growth+=y.p
  achievements(g,y).forEach((v,k)=>{if(v&&!g.earned.includes(k))g.earned.push(k)})
  if(g.turn===30){g.done=true;g.score.achievements=g.earned.reduce((s,k)=>s+awards[k][2],0)}
  g.history.push(score(g))
  if(g.done)break
  const rival=g.nodes[g.rival];g.last=rival&&!rival.taken?rival.id:null
  if(g.last!=null)rival.taken='rival'
  g.turn++;g.moves=g.steps
  if(g.turn%6===1){chart(g);g.last=null}
  else g.rival=g.order.find(j=>!g.nodes[j].taken&&j!==g.at)??-1
  break}
 default:return false
 }
 return true
}
return {items,worlds,awards,sprite,land,sky,near,distance,random,score,yields,expand,improve,buy,steps,start,act,costOnce}
})()
if(typeof module!=='undefined')module.exports=Game
