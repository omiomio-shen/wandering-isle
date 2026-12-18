// A map keeps its two Wonders on replay. Only the first qualifying pattern
// of each kind is crowned. The board is additive, so a crown never moves.
const Wonders=(()=>{
 const T=typeof module!=='undefined'&&module.exports?require('./rules.js'):Trial
 const catalog={
  tree:{title:'World Tree',points:800,total:7,unit:'trees',icon:2,
   rule:'Surround a coral tree with six more coral trees, one on every side.',hint:'Plant a full ring around one tree.'},
  city:{title:'Celestial Capital',points:1200,total:3,unit:'palaces',icon:5,
   rule:'Link three palaces through one connected group of cottages. Each palace must touch the group.',hint:'Join three palaces with a chain of cottages.'},
  moon:{title:'Moon Sanctuary',points:1500,total:3,unit:'spirit types',icon:0,
   rule:'Place three different spirits beside the same building. The Observatory counts. Find new spirits on mystery voyages.',hint:'Bring three different spirits to one building.'}
 }
 const pair=seed=>[['tree','city'],['moon','tree'],['city','moon']][seed%3]
 const type=(g,k)=>g.land[k]?.id
 const free=(g,k)=>type(g,k)==null
 function capital(g){
  const seen=new Set()
  let best={count:0,tiles:[],targets:[]}
  for(const k of Object.keys(g.land)){
   if(type(g,k)!==1||seen.has(k))continue
   const homes=new Set([k]),palaces=new Set(),edge=new Set()
   for(const h of homes){
    seen.add(h)
    for(const j of T.neighbors(h)){
     if(type(g,j)===1)homes.add(j)
     if(type(g,j)===5)palaces.add(j)
     if(free(g,j))edge.add(j)
    }
   }
   if(palaces.size<best.count||palaces.size===best.count&&homes.size<=best.homes)continue
   const seats=[...palaces].sort((a,b)=>Number(a===g.wonders?.moon?.center)-Number(b===g.wonders?.moon?.center)).slice(0,3)
   best={count:seats.length,homes:homes.size,center:seats[0]||k,tiles:[...homes,...seats],targets:[...edge]}
  }
  return best
 }
 function pattern(g,key){
  if(key==='city')return capital(g)
  const tree=key==='tree',limit=catalog[key].total
  let best={count:0,tiles:[],targets:[]},rank=-1
  const coords=Object.keys(g.land)
  for(const k of [...coords,...T.frontier(g.land)]){
   const id=type(g,k),built=id!=null
   if(built&&!(tree?id===2:[0,1,5,7].includes(id)))continue
   const around=T.neighbors(k),space=around.filter(j=>free(g,j))
   const matches=around.filter(j=>tree?type(g,j)===2:[3,8,10,11].includes(type(g,j)))
   const distinct=tree?matches:matches.filter((j,i)=>matches.findIndex(h=>type(g,h)===type(g,j))===i)
   if(distinct.length+space.length<(tree?6:3))continue
   const count=Math.min(limit,distinct.length+Number(tree&&built))
   // A new building can itself complete a sanctuary surrounded by spirits.
   const score=(built&&count===limit?100:0)+count*10+Number(built)*3+Number(!!g.land[k])+Number(around.filter(h=>g.land[h]).length>=2)
   if(score<=rank)continue
   rank=score
   best={center:k,count,missingCenter:!built,tiles:[...(built?[k]:[]),...distinct.slice(0,limit)],targets:built?space:[k]}
   if(built&&count===limit)break
  }
  return best
 }
 function list(g){
  if(g.variant!=='relics'||!g.wonders)return []
  return pair(g.seed).map(key=>{
   const crown=g.wonders[key]
   return {key,...catalog[key],...(crown||pattern(g,key)),done:!!crown}
  })
 }
 function check(g){
  if(!g.wonders)return
  for(const key of pair(g.seed)){
   if(g.wonders[key])continue
   const p=pattern(g,key)
   if(p.count===catalog[key].total&&!p.missingCenter){
    // A palace can become a sanctuary after the Capital has already formed.
    // Give each landmark its own seat while retaining the same network.
    const city=g.wonders.city
    if(key==='moon'&&p.center===city?.center){
     const center=city.tiles.find(k=>type(g,k)===5&&k!==p.center)
     g.wonders={...g.wonders,city:{...city,center}}
    }
    g.wonders={...g.wonders,[key]:{center:p.center,tiles:p.tiles,count:p.count,turn:g.turn,targets:[]}}
   }
  }
 }
 return {catalog,pair,list,check}
})()
if(typeof module!=='undefined')module.exports=Wonders
