// Same sky and scoring rules, three different ways of reaching and settling land.
const Trial=(()=>{
const modes={
 A:['Twin maps','Send a scout across the sky. Bring each discovery back to a separate island.','Explore'],
 B:['One frontier','Expand from any edge. Build right where you discover new land.','Claim'],
 C:['Wandering isle','Steer the whole kingdom. Each stop adds land on the side you sail toward.','Sail']
}
const pieces={
 1:['Cottage',5,30,0,'+15 per adjacent tree. +25 on water.'],
 2:['Coral tree',6,10,2,'+2 Starlight each turn. Helps every adjacent cottage.'],
 7:['Sun mill',10,50,4,'+4 Starlight a turn, plus 1 per adjacent cottage.'],
 5:['Palace',20,150,0,'+50 on a hill. Each palace needs two cottages.']
}
const finds={
 3:['Prism','+2 / turn','Earn 2 extra Starlight every turn.'],
 4:['Lagoon','+3 light','Gain 3 Starlight. A cottage here scores 25 extra.'],
 6:['Hill','+40 pts','Bank 40 points. A palace here scores 50 extra.'],
 2:['Grove','+7 light','Gain 7 Starlight immediately.'],
 9:['Sky whale','+30 / home','Every cottage is worth 30 more, including future ones.'],
 10:['Moon moth','+25 / tree','Every tree is worth 25 more, including future ones.'],
 11:['Lost gate','+100 pts','Bank 100 points immediately.']
}
const xy=k=>k.split(',').map(Number)
const dist=(k,h='0,0')=>{let [a,b]=xy(k),[c,d]=xy(h);return Math.max(Math.abs(a-c),Math.abs(b-d),Math.abs(a+b-c-d))}
const neighbors=k=>{let [x,y]=xy(k);return [[x+1,y],[x,y+1],[x-1,y+1],[x-1,y],[x,y-1],[x+1,y-1]].map(String)}
const point=k=>{let [x,y]=xy(k);return [x+y/2,y*.75]}
function shuffle(a,seed){
 let z=seed>>>0
 const rand=()=>((z=Math.imul(z,1664525)+1013904223>>>0)/4294967296)
 for(let i=a.length-1;i>0;i--){let n=Math.floor(rand()*(i+1));[a[i],a[n]]=[a[n],a[i]]}
 return a
}
function ring(n){let k='0,'+(-n),a=[];for(let d=0;d<6;d++)for(let i=0;i<n;i++){a.push(k);k=neighbors(k)[d]}return a}
function start(mode,seed,limit,withRival=true){
 const sky={},land={},seen={}
 for(const k of ['0,0',...ring(1)]){
  land[k]={id:({'0,0':0,'-1,0':1,'1,0':2})[k]??null,kind:0};seen[k]=true
 }
 // Seed each ring separately, ensuring the same discoveries at the same coordinates.
 for(let n=2;n<=7;n++){
  let keys=shuffle(ring(n),seed+31*n),bag=Array.from(keys,(_,i)=>[2,4,6,3,4,6,2,3,11,4,2,6][i%12])
  if(n===3)bag[0]=10
  if(n===4)bag[0]=9
  if(n===2)bag[8]=4
  for(let i=0;i<keys.length;i++)sky[keys[i]]=bag[i]
 }
 const g={mode,seed,limit,sky,land,seen,turn:1,light:10,loc:'0,0',traveled:false,done:false,bank:0,extra:0,trophies:[],log:[]}
 if(withRival){g.rival={points:40,taken:[],target:null};target(g)}
 return g
}
function frontier(table){
 return [...new Set(Object.keys(table).flatMap(neighbors))].filter(k=>!table[k])
}
function options(g){
 if(g.savedVoyages)return g.savedVoyages
 const all=frontier(g.seen).filter(k=>g.sky[k]&&!g.rival?.taken.includes(k))
 // The scout and traveling kingdom both offer the closest six reachable coastlines.
 const tie=shuffle(all,g.seed+(Object.keys(g.seen).length-6)*937)
 tie.sort((a,b)=>dist(a,g.loc)-dist(b,g.loc))
 if(g.mode==='B')return tie
 const focus=tie.slice(0,6)
 if(g.rival&&tie.includes(g.rival.target)&&!focus.includes(g.rival.target))focus[5]=g.rival.target
 return focus
}
function target(g){
 const list=options(g),favorite=[9,10,11,3,6,2,4]
 g.rival.target=list.sort((a,b)=>favorite.indexOf(g.sky[a])-favorite.indexOf(g.sky[b]))[0]||null
}
function tile(g,k){
 const t=g.land[k]
 if(!t||t.id===null)return [0,0]
 if(t.id===0)return [0,5]
 const id=t.id,base=pieces[id],adj=neighbors(k).map(j=>g.land[j]?.id)
 let p=base[2]*(t.up?2:1),s=base[3]*(t.up?2:1)
 if(id===1)p+=15*adj.filter(x=>x===2).length+(t.kind===4?25:0)+(g.trophies.includes(9)?30:0)
 if(id===2&&g.trophies.includes(10))p+=25
 if(id===5&&t.kind===6)p+=50
 if(id===7)s+=adj.filter(x=>x===1).length
 return [p,s]
}
function value(g){
 let points=g.bank,income=g.extra
 for(const k in g.land){const [p,s]=tile(g,k);points+=p;income+=s}
 return {points,income}
}
function placement(g,to,direction){
 if(g.mode==='B')return to
 let edge=frontier(g.land)
 if(g.mode==='A')return edge.sort((a,b)=>dist(a)-dist(b)||neighbors(b).filter(k=>g.land[k]).length-neighbors(a).filter(k=>g.land[k]).length)[0]
 const [u,v]=point(g.loc),[x,y]=point(to),angle=direction??Math.atan2(y-v,x-u)
 const cost=k=>{
  let [r,s]=point(k)
  return dist(k)*.41+1.4*(1-Math.cos(Math.atan2(s,r)-angle))-.05*neighbors(k).filter(j=>g.land[j]).length
 }
 return edge.sort((a,b)=>cost(a)-cost(b))[0]
}
function claim(g,k,direction,landing){
 if(g.done||g.traveled||!options(g).includes(k))return false
 const find=landing?.kind??g.sky[k],spot=landing?.spot??placement(g,k,direction)
 g.land[spot]={id:null,kind:find}
 g.seen[k]=true;g.loc=k;g.latest=spot;g.traveled=true
 g.bank+=({6:40,11:100})[find]||0;g.light+=({2:7,4:3})[find]||0
 if(find===3)g.extra+=2
 if(find===9||find===10)g.trophies.push(find)
 if(k===g.rival?.target)g.rival.target=null
 return true
}
function need(g){
 const count=id=>Object.values(g.land).filter(t=>t.id===id).length
 const next=count(5)+1
 // In Wandering Isle, palaces four and up each need one additional cottage.
 const required=2*next+(g.variant==='relics'?Math.max(0,next-3):0)
 return Math.max(0,required-count(1))
}
function build(g,k,id){
 const t=g.land[k],p=pieces[id]
 if(g.done||(id===5&&need(g))||!t||t.id!==null||!p||g.light<p[1])return false
 g.light-=p[1];t.id=id;return true
}
function upgrade(g,k){
 const t=g.land[k]
 if(g.done||!t?.id||t.up||g.light<pieces[t.id][1])return false
 g.light-=pieces[t.id][1];t.up=true;return true
}
function finish(g,harvest){
 if(g.done)return false
 let v=harvest||value(g);g.log.push(v.points)
 delete g.savedVoyages
 if(g.rival)g.rival.points+=78+7*g.turn
 if(g.turn%2===0&&g.rival?.target){
  const k=g.rival.target;g.rival.taken.push(k)
  g.rival.points+=({9:160,10:140,11:100,3:40,6:40,2:25,4:25})[g.sky[k]]
  g.rival.target=null
 }
 if(g.turn===g.limit){g.done=true;return true}
 g.light+=v.income;g.turn++;g.traveled=false;g.latest=null
 if(g.rival&&g.turn%2===1)target(g)
 return true
}
return {shuffle,need,modes,finds,pieces,xy,point,dist,neighbors,ring,start,frontier,options,placement,claim,tile,value,build,upgrade,finish}
})()
if(typeof module!=='undefined')module.exports=Trial
