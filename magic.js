const $=id=>document.getElementById(id),T=Trial,E=typeof Duet==='undefined'?Enchant:Duet,variant=E.variant,app=$('app'),dialog=$('modal')
const storage=variant?'within-play-'+variant+'-1':'within-enchanted-1',num=x=>x.toLocaleString('en-US')
let data={best:{},sound:false},persistent=true
try{data=JSON.parse(localStorage.getItem(storage))||data}catch{persistent=false}
let reclaiming=false
let g=data.game||E.start(),shop=data.game?data.shop:variant?2:10,pick=null,zoom=1,highlight=false,lastCircle=null,msgTimer,audio
if(variant==='relics'){E.resume(g);E.rememberBest(g,data)}
function save(){
 if(!atHome()){data.game=g;data.shop=shop}
 try{localStorage.setItem(storage,JSON.stringify(data))}catch{persistent=false}
}
function chime(full=false){
 if(!data.sound)return
 try{
  audio??=new AudioContext()
  if(audio.state==='suspended')audio.resume()
  for(let [i,f] of (full?[392,493.88,587.33,784]:[493.88,740]).entries()){
   const osc=audio.createOscillator(),v=audio.createGain(),t=audio.currentTime+i*.075
   osc.frequency.value=f;osc.connect(v);v.connect(audio.destination)
   v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(.032,t+.013);v.gain.exponentialRampToValueAtTime(.0001,t+.55);osc.start(t);osc.stop(t+.56)
  }
 }catch{}
}
const paths={
 recenter:'M3 9V5q0-2 2-2h4m6 0h4q2 0 2 2v4m0 6v4q0 2-2 2h-4m-6 0H5q-2 0-2-2v-4 M12 7l4.5 2.5v5L12 17l-4.5-2.5v-5Z',
 back:'M4 8h16M4 16h16',
 close:'M5 5l14 14M5 19 19 5',chart:'M4 20V9m8 11V4m8 16v-8',
 zoom:'M16 16l5 5 M10.5 3a7.5 7.5 0 1 0 .01 0 M7 10.5h7',
 play:'M6 4v16l13-8z',help:'M12 2a10 10 0 1 0 .01 0M9 9a3 3 0 1 1 4 2.8q-1 .4-1 2.2m0 3v.2',
 compass:'M12 2a10 10 0 1 0 .01 0M16.5 7.5l-3 6-6 3 3-6z',house:'M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10',
 score:'M7 3h10v5q0 7-5 7T7 8zM7 5H3q0 7 5 7M17 5h4q0 7-5 7M12 15v5m-5 1h10',
 sound:'M3 9h4l5-5v16l-5-5H3z M16 8q4 4 0 8M19 5q7 7 0 14',silent:'M3 9h4l5-5v16l-5-5H3z M16 9l6 6m0-6-6 6',
 redo:'M4 4v6h6M4 10a8 8 0 1 1 2 8'
}
paths.zoomIn=paths.zoom+' M10.5 7v7'
const ico=k=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+paths[k]+'"/></svg>'
const sprite=id=>'<i class="sprite" style="background-position:'+id%4*100/3+'% '+Math.floor(id/4)*50+'%"></i>'
const btn=(action,body,cl='',k='',off=false)=>'<button class="'+cl+'" data-action="'+action+'" data-key="'+k+'" '+(off?'disabled':'')+'>'+body+'</button>'
const circle=(action,title,ic=action,on=false,off=false)=>'<button data-action="'+action+'" class="round '+(on?'on':'')+'" aria-label="'+title+'" title="'+title+'" '+(off?'disabled':'')+'>'+ico(ic)+'</button>'
const row=(t,v)=>'<div class="row"><span>'+t+'</span><b class="gold">'+v+'</b></div>'
const sound=()=>circle('sound','Sound '+(data.sound?'on':'off'),data.sound?'sound':'silent')
function popup(title,html){
 dialog.innerHTML='<div class="heading"><h2>'+title+'</h2>'+circle('close','Close')+'</div><div class="modalBody">'+html+'</div>'
 if(!dialog.open)dialog.showModal()
 else dialog.querySelector('[data-action="close"]').focus({preventScroll:true})
}
function toast(str,ms=1800){
 clearTimeout(msgTimer);$('message').textContent=str;$('message').classList.add('visible')
 msgTimer=setTimeout(()=>$('message').classList.remove('visible'),ms)
}
const award=(p,s)=>[p?(p>0?'+':'')+p+' pts':'',s?'+'+s+' ✦/turn':''].filter(Boolean).join(' · ')||'No bonus yet'
const best=()=>data.best[g.limit]||0
const missing=()=>T.need(g)+' more cottage'+(T.need(g)===1?'':'s')
const landName=t=>t.kind===4?'Lagoon · Cottage +25 pts':t.kind===6?'Hill · Palace +50 pts':'Meadow'
const fullTurns=variant==='relics'?25:30
const modeName=variant?E.titles[variant]:'Enchanted isle'
const dust=()=>'<div aria-hidden="true" class="stardust">'+Array.from({length:73},(_,i)=>'<i style="width:'+(i%3+1)+'px;height:'+(i%3+1)+'px;left:'+(i*137.3%100)+'%;top:'+(i*1011.82%100)+'%;animation-delay:-'+(i%9)+'.'+i+'s"></i>').join('')+'</div>'
const crest='<svg class="crest" viewBox="0 0 150 88" stroke-width="1"><g stroke-width="1.3"><path d="M84 7a35 35 0 1 0 25 45A31 31 0 0 1 84 7Z" fill="#ffdb8840"/><ellipse transform="rotate(-16 75 43)" cx="75" cy="43" rx="67" ry="12"/><circle cx="26" cy="47" r="3" fill="currentColor"/><circle cx="119" cy="42" r="2" fill="currentColor"/><path fill="#ffe5ae" d="M93 14q1 16 14 17-13 1-14 17-1-16-14-17 13-1 14-17Z"/><path d="M38 10v10m-5-5h10m74 49v8m-4-4h8"/></g></svg>'
const atHome=()=>app.classList.contains('atHome')
function titleScreen(){
 dialog.close()
 $('message').classList.remove('visible')
 app.classList.add('atHome')
 const active=data.game&&!g.done
 const first=btn('begin','Play · '+fullTurns+' turns','primary',fullTurns)+btn('begin','Quick game · 9 turns','sub','9')
 const resume=btn('resume','Continue · Turn '+g.turn+' of '+g.limit,'primary')+btn('choose','New game','sub')
 app.innerHTML='<div class="cover"></div>'+dust()+'<div class="tools">'+sound()+'</div>'+
  '<section class="menu titleMenu" aria-label="Main menu">'+crest+
  '<div class="wordmark"><div class="series">The World Within</div><h1>Wandering <span>Isle</span></h1></div>'+
  '<div class="tag">Sail between worlds. Grow a floating island.</div>'+
  '<div class="stack">'+(active?resume:first)+
  '<div class="center">'+btn('help',ico('help')+'How to play','textbtn')+btn('records',ico('score')+'Records','textbtn')+'</div></div>'+
  (!persistent?'<small>Saving unavailable on this device</small>':'')+'</section>'
 const show=document.createElement('div')
 show.id='showcase'
 show.setAttribute('aria-label','A rotating 3D island with a palace, cottages and flowering trees')
 show.innerHTML='<div class="orbitHint">↔ &nbsp; Drag to rotate</div>'
 app.querySelector('.cover').after(show)
 World.title()
 World.handleDrag(show,()=>{})
}
function enterGame(){
 dialog.close()
 app.classList.remove('atHome')
 render()
 if(g.choice)relicBook()
 if(g.done)results()
}
function recordRows(){
 const current=[fullTurns,9].map(n=>row(n+' turns',data.best[n]?num(data.best[n])+' pts':'—')).join('')
 return current+(variant==='relics'&&data.best[30]?row('30 turns (past record)',num(data.best[30])+' pts'):'')
}
function records(){
 popup('Personal bests',recordRows()+'<p class="note">'+(persistent?'Records are saved in this browser.':'Records last only for this session.')+'</p>'+
  (data.game&&g.done?btn('resume','Last island · '+num(E.value(g).points)+' pts','primary'):''))
}
function chooseJourney(){
 popup('New game','<p>Choose how long you want to build.</p>'+
  btn('new','Full game · '+fullTurns+' turns','primary',fullTurns)+btn('new','Quick game · 9 turns','sub',9))
}
// Legacy 30-turn saves may finish, but every new full game uses today's limit.
function gameLength(k){
 if(k==='length')return g.limit===9?fullTurns:9
 return (k==='same'?g.limit:+k)===9?9:fullTurns
}
function startGame(k){
 const replay=k==='same'||k==='length',limit=gameLength(k)
 if(variant==='relics'){
  World.reset()
  g=E.start(replay?g.seed:undefined,limit,variant,replay?g.deck:undefined)
 }else{
  g=E.start(replay||!data.game?g.seed:Math.floor(Math.random()*999999)+1,limit)
 }
 guide=null;reclaiming=false
 pick=null;shop=variant?2:10;highlight=false;zoom=1;lastCircle=null
 $('message').classList.remove('visible')
 enterGame();save();chime(true)
}
function confirmNew(k){
 const turns=gameLength(k)
 popup('Replace this game?','<p>Your current island is on turn '+g.turn+' of '+g.limit+'. Starting over will replace it. Your personal bests will stay.</p>'+
  btn('begin','Start '+turns+' turns','primary',k))
}
function relicHint(key){
 if(key==='orchard'){
  const size=Math.max(0,...Object.keys(g.land).filter(k=>g.land[k].id===2).map(k=>E.forest(g,k).size))
  return size<5?'Largest forest · '+size+' of 5 trees':'Build a cottage on the forest edge'
 }
 return {twin:'An isolated pair earns +220 pts',tide:'Sail to a lagoon and build on its shore',
  forge:'Save a spot beside your mill',festival:'Leave space around a palace',
  wind:'Try a mill between two trees',circle:'Place a spirit on a central plot',peak:'Sail to a hill and settle its slopes'}[key]
}
function relicCue(id){
 if(!g.relics?.length)return ''
 const hints={orchard:[1,2,'Heartwood · Put a cottage by a forest of 5+'],twin:[1,1,'Twin lanterns · Keep cottages in pairs'],
  tide:[0,0,'Mirror lake · Build near water'],forge:[5,7,'Sun crown · Pair a mill with a palace'],
  festival:[1,5,'Festival · Build cottages by palaces'],wind:[7,2,'Firefly wheel · Group mills with trees'],
  circle:[0,0,'Moon circle · Surround spirits'],peak:[1,2,'Cloud gardens · Settle hills']}
 const hint=g.relics.slice().reverse().map(k=>hints[k]).find(([a,b])=>!a||a===id||b===id)
 return hint?'<small class="cue">✦ '+hint[2]+'</small>':''
}
function relicBook(){
 const choosing=g.choice,keys=choosing||g.relics
 const cards=keys.map(key=>{
  const [title,id,desc]=E.relics[key],points=choosing?E.gain(g,key):E.value(g).points-E.value({...g,relics:g.relics.filter(k=>k!==key)}).points
  const body=sprite(id)+'<span><strong>'+title+'</strong><small>'+desc+'</small><em>'+(points?'+'+points+' pts '+(choosing?'now':'so far'):relicHint(key))+'</em></span>'
  return choosing?btn('bind',body,'relic',key):'<div class="relic">'+body+'</div>'
 }).join('')
 popup(choosing?'A falling star':'Your relics',
  '<p>'+(choosing?'Choose one gift for the rest of this journey. It affects your island now and everything you build later.':'These gifts are always active. '+(E.next(g)?'Your next choice arrives on turn '+E.next(g)+'.':'All stars have fallen.'))+'</p>'+
  cards)
}
let guide=null
function wonderChip(){
 if(!g.wonders)return ''
 const n=Object.keys(g.wonders).length
 return btn('wonders','<span aria-hidden="true">✧</span> Wonders '+n+'/'+Wonders.total,'wonderChip'+(guide?' tracking':'')+(n===Wonders.total?' complete':''))
}
const wonderReward=(points,income,unit='pts')=>'+'+num(points)+' '+unit+(income?' · +'+income+' ✦/turn':'')
function wonderBook(){
 const cards=E.wonders(g).map(w=>{
  const status=w.done?'Awakened on turn '+w.turn:w.count+' / '+w.total+' '+w.unit
  const hint=w.done||g.done?'':w.key==='tree'&&w.missingCenter?'Plant the center tree first.':w.key==='moon'&&w.missingCenter?'Build a cottage, mill or palace in the center.':w.key==='city'?'Six cottages unlock the first three palaces. Each later palace needs three more.':''
  const action=guide===w.key?'Hide guide':w.done?'Show landmark':'Show on map'
  return '<section class="wonderCard '+w.key+(w.done?' earned':'')+'"><div class="wonderName">'+sprite(w.icon)+
   '<div><h3>'+w.title+'</h3><strong>'+wonderReward(w.points,w.income,'points')+'</strong></div></div>'+
   '<p>'+w.rule+'</p><div class="steps" aria-hidden="true">'+Array.from({length:w.total},(_,i)=>'<i class="'+(i<w.count?'filled':'')+'"></i>').join('')+'</div>'+
   '<div class="wonderProgress"><b>'+status+'</b>'+(!g.done||w.done?btn('track',action,'',w.key):'')+'</div>'+
   (hint?'<small>'+hint+'</small>':'')+'</section>'
 }).join('')
 popup('Wonders','<p>Each Wonder awards points once. The World Tree also earns Starlight every turn.</p>'+cards+
  '<p class="wonderNote">Mint outlines mark your progress. Gold outlines show possible next spots. Any matching layout counts.</p>')
}
function tracked(){
 return guide&&E.wonders(g).find(w=>w.key===guide)
}
function guideBar(){
 const w=tracked()
 if(!w)return ''
 const placing=g.pending||reclaiming
 const sites=E.sites(g)
 const landing=w.targets.some(k=>sites.includes(k))
 const open=w.targets.some(k=>g.land[k]?.id===null)
 let task=w.hint
 if(w.done)task=wonderReward(w.points,w.income)
 else if(placing&&landing)task='Add land at a gold outline'
 else if(!open&&landing)task='Sail to extend the pattern'
 else if(open&&w.missingCenter)task=w.key==='tree'?'Plant on the gold outline':'Build on the gold outline'
 return '<div class="guideBar">'+btn('wonders','<b>'+w.title+' · '+w.count+'/'+w.total+'</b> '+task)+circle('untrack','Hide guide','close')+'</div>'
}
function wonderScores(){
 return E.wonders(g).map(w=>row(w.title,w.done?'+'+num(w.points)+' pts':w.count+' / '+w.total+' '+w.unit)).join('')
}
function journeyStatus(){
 if(!variant)return ''
 if(variant==='grove'){
  const trees=Object.keys(g.land).filter(k=>g.land[k].id===2)
  const left=Math.min(...trees.map(k=>g.land[k].born+3-g.turn).filter(n=>n>0))
  return btn('help',left<=g.limit-g.turn?'Bloom in '+left+' turn'+(left===1?'':'s'):'Grove guide','ruleChip')
 }
 return btn('book',g.choice?'✦ Choose a gift':g.relics.length?'✦ Relics · '+g.relics.length:'✦ Gift on turn '+E.next(g),'ruleChip')
}
function explanation(){
 const plans='<p><b>Wake a grove.</b> Connect three trees to give every tree in that forest 45 extra points. Trees bloom for another 40 points each after three turns. A cottage earns 35 points per tree it touches.</p>'+
 '<p><b>Protect the crown.</b> Each palace produces '+E.buildings[5][3]+' ✦ per turn. Keep it apart from other palaces for 110 extra points. Upgrade for '+E.cost(5)+' ✦ to gain '+E.upPoints(5)+' points and 3 more ✦ per turn.</p>'+
 '<p><b>Spend wisely.</b> Sun mills earn '+E.buildings[7][3]+' ✦ per turn, or 4 on or beside a lagoon. Mills, cottages and trees cost '+E.cost(7)+' ✦ to upgrade. They earn 1 extra ✦ per turn whenever they produce Starlight, including from spirits.</p>'
 return (variant==='relics'?'<p><b>Wonders.</b> Tap Wonders to track all three patterns. Complete each one to transform a tile and earn its points once. Gifts and terrain bonuses still apply.</p><p><b>Falling stars.</b> Pick one of two permanent gifts on turns '+E.stages(g).join(', ')+'. Tap the gold star to review your gifts.</p><p><b>Land reclamation.</b> Tap Add land to preview a new meadow. It must share two or more edges. The first meadow costs 20 ✦. Each purchase raises the next price by 5 ✦. There’s no limit on how many you can buy. You keep your voyage and receive no discovery.</p>':'')+plans
}
function help(){
 if(atHome())return popup('How to play',
  '<p>Build the highest-scoring island you can in '+fullTurns+' turns, or try a quick 9-turn game.</p>'+
  '<div class="finder">'+sprite(2)+'<div><b>Start a grove</b><small>Tap the plot worth 160 points to connect three trees. Cottages score more beside trees.</small></div></div>'+
  '<div class="finder">'+sprite(4)+'<div><b>Sail once per turn</b><small>Choose a world around your island and tap a glowing + to place its land. A purple ? costs 4 Starlight and may bring a spirit.</small></div></div>'+
  '<div class="finder">'+sprite(7)+'<div><b>Spend your Starlight</b><small>Build or upgrade as much as you can afford. End your turn to collect more Starlight. Unspent Starlight earns no points.</small></div></div>'+
  '<div class="finder">'+sprite(5)+'<div><b>Plan for Wonders</b><small>Tap Wonders to see which layouts earn big bonuses. Falling stars offer gifts that last all game.</small></div></div>')
 popup('Grow your island',
 (variant?explanation():'')+
 '<p><b>Your score counts once.</b> Aim for a personal best in '+g.limit+' turns. Tap Score for the math. Starlight (✦) pays for building. You collect income between turns. Unspent ✦ earns no points.</p>'+
 '<p><b>Sail once per turn.</b> Choose a world, then tap a glowing + to place its tile. It must share at least two edges with your island. Visible worlds are free. A purple ? costs 4 ✦ to reveal. Cancel before placing to choose another island. The reveal stays free to revisit. Placed tiles and builds are final.</p>'+
 (variant==='relics'?'<p><b>Explore your island.</b> Drag to rotate or use the left and right arrow keys. Tap the magnifier to zoom in, then drag to pan. The frame button resets the view.</p><p><b>Beat your best.</b> After each turn, compare your score with the same turn in your best game. Tap Best for details. Short and long games have separate records.</p>':'<p>Lyra takes the pink ! at the end of every even turn unless you get there first.</p>')+
 '<p><b>Build as often as you can afford.</b> The big number is your total score change. The smaller line shows how bonuses or losses affect the base points. Tap a building to inspect or upgrade it.</p>'+
 '<p><b>Spirits take up a plot.</b> They boost matching neighbors, including ones you add later. Tap a spirit to see light flow toward each neighbor it helps. Bonuses stack. Find your spirits just above the buildings. Tap one to place it for free, or save it for a later turn.</p>'+
 [1,2,7,5].map(id=>'<div class="finder">'+sprite(id)+'<div><b>'+E.name(id)+'</b><small>'+E.buildings[id][4]+'</small></div></div>').join(''))
}
function benchmark(){
 if(variant!=='relics'){
  const r=g.rival,t=r.target?T.finds[g.sky[r.target]][0]:null
  return btn('scores','<b>Lyra · '+r.points+'</b> '+(g.done?'Final':t?t+(g.turn%2?' in 2 turns':' this turn'):'Outsailed'))
 }
 const p=E.pace(g,data)
 const gap=p?(p.delta===0?'Tied':num(Math.abs(p.delta))+(p.delta>0?' ahead':' behind')):''
 const label=p?'Best':'Personal best'
 return btn('scores','<b>'+label+' · '+(best()?num(best()):'—')+'</b>'+(p?'<span>'+gap+' after turn '+p.turn+'</span>':''),'personal')
}
function scoreNote(){
 if(variant!=='relics')return 'Lyra has '+num(g.rival.points)+' pts. Her score grows on a fixed schedule, plus a bonus for each world she claims.'
 if(!persistent)return 'Saving is unavailable. Scores only last for this session.'
 if(!best())return 'Finish this game to set your first '+g.limit+'-turn record. Your next game will show how you compare after each turn.'
 if(!data.bestLogs?.[g.limit])return 'Your earlier record has a final score only. Match or beat it to save a turn-by-turn comparison.'
 if(g.done)return 'Your best '+g.limit+'-turn game is saved on this device.'
 const p=E.pace(g,data)
 if(!p)return 'Finish turn 1 to compare your score with the same turn in your best game.'
 return 'You ended turn '+p.turn+' with '+num(p.score)+' points. In your best game, you had '+num(p.benchmark)+' at that point.'
}
function scores(){
 const v=E.value(g),groups={}
 for(const k in g.land){
  for(const a of E.ledger(g,k)){
   const title=a.source?a.title+' bonus':a.title
   const r=groups[title]??={p:0,s:0,count:0};r.p+=a.p;r.s+=a.s;r.count++
  }
 }
 popup('Your score','<p>Points count once. Starlight is income you can spend next turn. Tap a building to trace its bonuses.</p>'+
 Object.entries(groups).map(([key,r])=>row(key+(r.count>1?' × '+r.count:''),award(r.p,r.s))).join('')+
 (g.extra||g.bank?row('Voyages',award(g.bank,g.extra)):'')+
 row('Total',num(v.points)+' pts · +'+v.income+' ✦/turn')+row('Best in '+g.limit+' turns',best()?num(best()):'First run')+
 '<p class="note">'+scoreNote()+'</p>')
}
function replayOptions(){
 const items=variant==='relics'?'relics':'discoveries'
 return btn('new','Play again<small>Shuffle '+items+'</small>','primary replayOption',gameLength('same'))+
  btn('new','Replay this game<small>Keep the same '+items+'</small>','sub replayOption','same')
}
function menu(){
 popup(modeName,'<p>Turn '+g.turn+' of '+g.limit+(persistent?' · Saved in this browser':' · Saving unavailable')+'</p>'+
 recordRows()+replayOptions()+
 btn('new','Replay with '+gameLength('length')+' turns','sub','length')+
 (variant==='relics'?btn('home','Title screen','textbtn homeLink'):''))
}
function results(){
 const points=E.value(g).points
 popup(data.record?'New personal best':'Journey complete','<div class="big">'+num(points)+'</div><p class="center">Points in '+g.limit+' turns</p>'+
 row('Best score',num(best()))+wonderScores()+(variant==='relics'?row('Meadows purchased',num(g.reclaimed||0)):row('Lyra',num(g.rival.points)))+row('Rare finds',g.rare+' of '+g.fares+' voyages')+
 replayOptions()+btn('scores','Score breakdown','sub')+(variant==='relics'?btn('home','Title screen','textbtn homeLink'):''))
}
function landButton(){
 if(variant!=='relics'||g.done||g.pending||reclaiming)return ''
 const price=E.landPrice(g)
 const icon='<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 2 29 9v14l-13 7-13-7V9Z M16 10v12M10 16h12"/></svg>'
 return btn('expand',icon+'<span>Add land<small>'+price+' ✦</small></span>',
  'spirit expansion'+(g.light>=price?' ready':''),'',!!g.choice)
}
function spirits(){
 if(reclaiming)return ''
 if(g.pending?.spirit&&g.variant==='relics'){
  const id=g.pending.spirit
  return '<div class="spirits">'+btn('shop',sprite(id)+'<span>'+E.name(id)+'<small>Place tile to collect</small></span>','spirit chosen found',id,true)+'</div>'
 }
 const land=landButton()
 if((!g.satchel.length&&!land)||g.done)return ''
 const fresh=g.pending?.spirit||g.sail?.spirit
 const ids=[...new Set([...g.satchel].reverse())]
 return '<div class="spirits" role="group" aria-label="Spirits and land">'+ids.map(id=>{
  const count=g.satchel.filter(x=>x===id).length
  const active=id===shop||id===g.pending?.spirit
  const label=(id===fresh?'New · ':'')+'Free'+(count>1?' × '+count:'')
  return btn('shop',sprite(id)+'<span>'+E.name(id)+'<small>'+label+'</small></span>',
   'spirit'+(active?' chosen':'')+(id===fresh?' found':''),id,!!g.pending)
 }).join('')+land+'</div>'
}
const cancelPlacement=()=>btn('cancelPlacement','Cancel','switch')
function landingTip(){
 const {paid,spirit,kind}=g.pending
 const title=spirit?'You found '+E.name(spirit)+'!':(paid?'You found a ':'')+T.finds[kind][0]
 const detail=spirit?E.describe(spirit):T.finds[kind][2].replace('immediately','on landing')
 return '<div class="arrival"><b>'+title+'</b> · '+detail+'<small>Tap a glowing + to place your tile.</small></div>'+
  (paid&&g.variant!=='relics'?'':cancelPlacement())
}
function tip(){
 if(reclaiming){
  const cost=E.landPrice(g),short=cost-g.light
  return '<div><b>New meadow · '+cost+' ✦</b><small>'+
    (short>0?'Preview only. Save '+short+' more ✦.':'Tap a gold + to buy.')+
    ' Empty land only. Your voyage is unaffected.</small></div>'+cancelPlacement()
 }
 if(g.choice)return '<div><b>A star has fallen.</b> Choose a gift to continue.</div>'+btn('book','Choose gift','switch')
 if(g.pending)return landingTip()
 if(variant==='relics'&&highlight){
  const lens=(key,title)=>'<button data-action="lens" data-key="'+key+'" aria-pressed="'+(highlight===key)+'">'+title+'</button>'
  return '<div class="lenses" role="group" aria-label="Tile values">'+lens('points','Points')+lens('income','✦ / turn')+'</div>'+circle('chart','Hide tile values','close')
 }
 if(shop!=null){
  if(!Object.values(g.land).some(t=>t.id==null))return '<div>Every plot is full.<small>'+(g.traveled?'Next turn, sail to add another plot.':'Sail to add another plot.')+'</small></div>'+btn('cancel','Back','switch')
  if(variant&&shop===2&&g.turn===1&&g.land['1,-1'].id===null&&E.preview(g,'1,-1',2)?.p===160)
   return '<div><b>Wake a grove or build a cottage?</b><small>Connect 3 trees for +45 each. A cottage earns +35 per tree beside it.</small></div>'+circle('cancel','Cancel','close')
  const [name,,p,s,desc]=E.buildings[shop]||E.spirits[shop]
  const spirit=E.magicId(shop)
  return '<div><b>'+name+'</b> · '+(spirit?E.describe(shop):award(p,s)+'<br>'+desc+relicCue(shop))+
   (spirit?'<small>'+(shop===10&&g.turn===1&&g.land['1,-1'].id===null?'Tap +50 to enchant both trees.':g.sail?.spirit===shop?'Tile placed. Tap a plot to place your new spirit for free.':'Tap an open plot. New neighbors count too.')+'</small>':'')+'</div>'+
   (spirit?btn('cancel','Save for later','switch'):circle('cancel','Cancel','close'))
 }
 if(pick){
  const t=g.land[pick],id=t.id
  let info='',upgrade=''
  if(id==null)info=landName(t)+'<small>Pick a piece below to compare spots.</small>'
  else if(E.magicId(id)){
   const links=E.links(g,pick)
   const direct=links.reduce((total,b)=>total+b.p,0),income=links.reduce((total,b)=>total+b.s,0)
   const target=E.spirits[id][4]
   const reach=links.length+' '+target+(links.length===1?'':'s')
   const circleGain=lastCircle?.key===pick?lastCircle.points:0
   const detail=circleGain?award(direct+circleGain,income)+' · Includes '+circleGain+' Moon circle pts':links.length?award(direct,income):E.describe(id)
   info='<b>'+E.name(id)+'</b> · '+(links.length?'Powering '+reach:'No '+target+'s nearby')+'<small>'+detail+'</small>'
  }else{
   const [,cost,p,s]=E.buildings[id],rows=E.ledger(g,pick),outgoing=E.links(g,pick).filter(r=>r.source===pick)
   info='<b>'+E.name(id)+'</b> · '+award(...E.tile(g,pick))+'<small>'+rows.map(r=>(r.source||r.title!==E.name(id)?r.title:'Base')+' '+award(r.p,r.s)).join(' · ')+
    (outgoing.length?' · Gives neighbors '+award(outgoing.reduce((n,r)=>n+r.p,0),outgoing.reduce((n,r)=>n+r.s,0)):'')+'</small>'
   if(variant&&id===2){
    const wait=t.born+3-g.turn
    info+='<small>'+E.forest(g,pick).size+' connected'+(wait>0?(wait+g.turn<=g.limit?' · +40 on turn '+(t.born+3):' · Too late to bloom'):' · Flowering')+'</small>'
   }
   const price=variant?E.cost(id):cost
   if(id&&!t.up&&!g.done)upgrade=btn('upgrade','Upgrade '+price+' ✦<small>'+(variant?award(...E.upgradeBonus(id,rows)):award(p,s))+'</small>','upgrade',pick,g.light<price)
  }
  return '<div>'+info+'</div>'+upgrade+circle('cancel','Clear','close')
 }
 if(g.done)return btn('end','See results','switch')
 if(g.traveled){
  const spirit=g.sail.spirit
  const info=spirit?E.name(spirit)+(g.satchel.includes(spirit)?' · Saved below for later':' · Placed'):T.finds[g.sail.kind][0]+' · '+T.finds[g.sail.kind][2]
  return '<div><b>'+info+'</b><small>Pick a building to compare plots, or end your turn.</small></div>'
 }
 return '<div><b>Choose a world, then place its tile.</b> Visible worlds are free. A ? costs 4 ✦.<small>Choose a building to preview points and income on every plot.</small></div>'
}
let layout,orbitFrame
function orbitDraw(){
 cancelAnimationFrame(orbitFrame)
 orbitFrame=requestAnimationFrame(draw)
}
function draw(){
 if($('field'))layout=Maps.field($('field'),$('hits'),g,false,reclaiming?null:shop,reclaiming?null:pick,zoom,!reclaiming&&highlight,reclaiming,tracked())
 if(variant==='relics'&&zoom===1&&$('sheet')){
  $('sheet').style.touchAction='none'
  World.handleDrag($('sheet'),orbitDraw)
 }
}
function mapControls(placing){
 const zoomButton=circle('zoom',zoom===1?'Zoom in':'Zoom out',zoom===1?'zoomIn':'zoom',zoom!==1)
 const reset=variant==='relics'?circle('recenter','Reset view and fit island'):''
 const chart=placing||g.choice?'':circle('chart',highlight?'Hide tile values':'Show tile values','chart',highlight)
 return '<div class="zoom" role="group" aria-label="Island view">'+reset+zoomButton+chart+'</div>'
}
function render(){
 const placing=!!g.pending||reclaiming
 const v=E.value(g)
 const view=$('view'),left=view?.scrollLeft||0,top=view?.scrollTop||0
 app.innerHTML='<section class="trial C'+(placing?' landing':'')+'"><header>'+
 '<div class="bar">'+circle('menu','Game menu','back')+'<span class="modeName">'+modeName+'</span></div>'+
 '<div class="metrics">'+btn('scores','<small>Starlight</small><span class="gold">✦ '+g.light+'</span> <em>+'+v.income+'/turn</em>')+
 btn('scores','<small>Score</small>'+ico('score')+' '+num(v.points))+
 '<span><small>Turn</small>'+g.turn+' / '+g.limit+'</span></div>'+
 '<div class="bar">'+sound()+circle('help','How to play')+'</div></header>'+
 '<div class="rival">'+benchmark()+journeyStatus()+wonderChip()+
 '</div>'+
 '<div class="space"><div id="view"><div id="sheet"><canvas id="field"></canvas><div id="hits"></div></div></div>'+
 mapControls(placing)+'</div>'+
 '<div class="tipWrap">'+guideBar()+'<div class="tip" aria-live="polite">'+tip()+'</div></div>'+
 '<div class="dock">'+spirits()+'<footer>'+[1,2,7,5].map(id=>{
  let [name,cost,points]=E.buildings[id]; const need=id===5?T.need(g):0
  return btn('shop',sprite(id)+'<span>'+name+'<small><b>✦ '+cost+'</b> <span class="points">'+(need?'Needs '+need+' '+(need===1?'home':'homes'):points+' pts')+'</span></small></span>','buy '+(id===shop?'chosen':'')+(need?' locked':''),id,g.done||placing)
 }).join('')+btn('end',g.done?'Results':g.turn===g.limit?'Finish':'End turn','primary turnBtn','',placing)+'</footer></div></section>'
 draw();$('view').scrollTo(left,top)
}
function select(id){
 if(id===5&&T.need(g))return toast('Build '+missing()+' to unlock the next palace.')
 if(!E.magicId(id)&&g.light<E.buildings[id][1])return toast(E.name(id)+' costs '+E.buildings[id][1]+' ✦. '+E.buildings[id][4])
 pick=null;highlight=false;shop=shop===id?null:id;save();render()
}
function depart(k){
 if(!E.depart(g,k))return
 pick=shop=null;highlight=false;zoom=1
 $('message').classList.remove('visible')
 save();render();chime(!!g.pending.spirit)
}
function record(action,k,id){
 const before=structuredClone(g),v=E.value(g)
 if(action==='reclaim'){
  if(!E.reclaim(g,k))return
  reclaiming=false
 }else if(action==='sail'){
  if(!E.land(g,k))return
 }else if(action==='upgrade'){
  if(E.magicId(g.land[k].id)||!(variant?E:T).upgrade(g,k))return
 }else if(!E.build(g,k,id))return
 const voyage=action==='sail',rare=voyage&&g.sail.spirit
 lastCircle=variant==='relics'&&E.magicId(id)?{key:k,points:IsleFX.circleBonus(E,before,g,k)}:null
 shop=rare||null;pick=voyage?null:k;highlight=false
 const z=E.value(g),gain=z.points-v.points,inc=z.income-v.income
 const delta=voyage?g.light-before.light:0
 const txt=action==='reclaim'?'Meadow added · −'+(before.light-g.light)+' ✦':[voyage?(rare?'Tile placed · '+E.name(rare)+' ready':T.finds[g.sail.kind][0]):action==='upgrade'?'Upgraded':E.name(id),gain||inc?award(gain,inc):'',delta?'+'+delta+' ✦':''].filter(Boolean).join(' · ')
 const won=Object.keys(g.wonders||{}).filter(key=>!before.wonders[key])
 if(won.includes(guide))guide=null
 if(won.length)pick=g.wonders[won[0]].center
 save();render();chime(true)
 if(variant==='relics'){
  const changes=action==='upgrade'?[]:IsleFX.changes(E,before,g,k)
  IsleFX.play($('sheet'),layout,k,changes,gain,inc)
 }
 const woke=variant&&id===2&&E.forest(g,k).size>=3&&gain>=160
 if(won.length){
  const titles=won.map(key=>Wonders.catalog[key].title).join(' & ')
  const prize=won.reduce((sum,key)=>sum+Wonders.catalog[key].points,0)
  const income=won.includes('tree')?E.forest(g,g.wonders.tree.center).size:0
  toast(titles+' awakened · '+wonderReward(prize,income),3500)
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
   for(const key of won)g.wonders[key].tiles.forEach((j,i)=>{
    const el=document.querySelector('[data-action="plot"][data-key="'+j+'"]')
    el?.animate([{boxShadow:'0 0 0 0 #ffd27800'},{boxShadow:'0 0 28px 8px #ffecac, inset 0 0 28px #ffd073aa'},{boxShadow:'0 0 40px 16px #ffd27800'}],{duration:1350,delay:95*i})
   })
  }
  return
 }
 toast(woke?'Grove awakened · '+award(gain,inc):txt)
 if(variant==='relics')return
 if(woke&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
  for(const j of E.forest(g,k))document.querySelector('[data-action="plot"][data-key="'+j+'"]')?.animate([{boxShadow:'0 0 0 #fff0'},{boxShadow:'0 0 35px 10px #f6abedcc'},{boxShadow:'0 0 4px #fff0'}],{duration:910})
 }
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
  const target=document.querySelector('[data-action="plot"][data-key="'+(voyage?g.latest:k)+'"]')
  target?.animate([{boxShadow:'0 0 2px 1px #fff4b8'},{boxShadow:'0 0 23px 12px #ffdf81aa'},{boxShadow:'0 0 52px 16px #fff0'}],{duration:740})
 }
}
document.addEventListener('keydown',ev=>{
 if(ev.defaultPrevented||dialog.open||atHome()||ev.ctrlKey||ev.altKey||ev.metaKey)return
 if(ev.key==='Escape'){
  if(!ev.repeat)app.querySelector('[data-action="cancelPlacement"]')?.click()
  return
 }
 if(variant==='relics'&&zoom===1&&(ev.key==='ArrowLeft'||ev.key==='ArrowRight')){
  ev.preventDefault()
  World.view.yaw+=(ev.key==='ArrowLeft'?-1:1)*Math.PI/6
  orbitDraw()
 }
})
let destination
document.addEventListener('click',ev=>{
 const button=ev.target.closest('button[data-action]')
 if(!button||button.disabled)return
 const {action:a,key:k}=button.dataset
 if(a==='close')return dialog.close()
 if(a==='wonders')return wonderBook()
 if(a==='track'||a==='untrack'){
  guide=a==='untrack'||guide===k?null:k
  dialog.close();return render()
 }
 if(a==='scores')return scores()
 if(a==='sound'){data.sound=!data.sound;save();chime();return atHome()?titleScreen():render()}
 if(a==='home')return titleScreen()
 if(a==='records')return records()
 if(a==='resume')return enterGame()
 if(a==='choose')return chooseJourney()
 if(a==='begin')return startGame(k)
 if(a==='help')return help()
 if(a==='menu')return menu()
 if(a==='new')return data.game&&!g.done?confirmNew(k):startGame(k)
 if(a==='recenter'||a==='zoom'){
  if(a==='recenter')World.reset()
  zoom=a==='zoom'&&zoom===1?1.8:1
  render()
  const v=$('view')
  v.scrollTo((v.scrollWidth-v.clientWidth)/2,(v.scrollHeight-v.clientHeight)/2)
  return app.querySelector('[data-action="'+a+'"]').focus({preventScroll:true})
 }
 if(a==='book')return relicBook()
 if(g.choice){
  if(a!=='bind')return relicBook()
  const gain=E.gain(g,k)
  if(!E.choose(g,k))return
  dialog.close();save();render();chime(true);toast(E.relics[k][0]+(gain?' · +'+gain+' pts':' activated'));return
 }
 if(g.pending){
  if(a==='land')return record('sail',k)
  if(a==='cancelPlacement'&&E.cancel(g)){save();render()}
  return
 }
 if(reclaiming){
  if(a==='reclaim')return record('reclaim',k)
  if(a==='cancelPlacement'){reclaiming=false;render()}
  return
 }
 if(a==='expand'&&!g.done&&variant==='relics'){
  highlight=false;reclaiming=true;zoom=1;$('message').classList.remove('visible');return render()
 }
 if(a==='chart'){
  highlight=highlight?false:variant==='relics'?'points':true
  pick=shop=null;save();return render()
 }
 if(a==='lens'){highlight=k;return render()}
 if(a==='cancel'){pick=shop=null;save();return render()}
 if(a==='plot'){
  if(shop!=null){
   if(g.land[k].id!==null)return toast('Tap an open plot marked with a number.')
   return record('build',k,shop)
  }
  highlight=false;pick=pick===k?null:k;return render()
 }
 if(g.done)return results()
 if(a==='shop'){dialog.close();return select(+k)}
 if(a==='upgrade')return record('upgrade',k)
 if(a==='go'){
  if(g.revealed?.[k]||!g.hidden.includes(k))return depart(k)
  destination=k
  return popup('Beyond the mist','<p>Spend <b>4 Starlight</b> to reveal this island. Place its tile to collect the reward. If you cancel, the fare stays spent and you can revisit for free.</p>'+
  row('A familiar discovery','50%')+row('A rare spirit','50%')+
  '<p class="note">Only mist worlds offer these spirits.</p>'+
  [8,3,11].map(id=>'<div class="finder">'+sprite(id)+'<div><b>'+E.name(id)+'</b><small>'+E.describe(id)+'</small></div></div>').join('')+
  btn('confirm',g.light<4?'Need '+(4-g.light)+' more ✦':'Reveal for 4 ✦','primary','',g.light<4))
 }
 if(a==='confirm'){dialog.close();return depart(destination)}
 if(a==='end'&&!g.traveled)return popup('Sail before leaving?','<p>You still have a free voyage this turn. Sailing adds land and a reward.</p>'+btn('return','Choose a world','primary')+btn('skip','Skip voyage and end turn','sub'))
 if(a==='return'){dialog.close();shop=pick=null;save();return render()}
 if(a==='end'||a==='skip'){
  dialog.close();pick=shop=null;highlight=false;lastCircle=null
  const before=E.value(g).points
  E.finish(g);chime()
  if(g.done){
   const points=E.value(g).points
   data.record=points>best()
   data.best[g.limit]=Math.max(best(),points)
   if(variant==='relics')E.rememberBest(g,data)
  }
  save();render()
  if(g.done)results()
  else if(g.choice)relicBook()
  else if(variant&&E.value(g).points>before)toast('Trees in bloom · +'+(E.value(g).points-before)+' pts')
 }
})
addEventListener('resize',()=>{Art.sky();if(atHome())World.title();else draw()})
Art.atlas.onload=draw
document.fonts.ready.then(draw)
Art.sky()
if(variant==='relics'&&(!data.game||document.body.hasAttribute('data-home')))titleScreen()
else enterGame()
