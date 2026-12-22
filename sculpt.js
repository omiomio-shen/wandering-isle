// Original low-poly miniatures. Dimensions are in units of one plot's width.
// Merge parts by motion group so even a late game needs few draw calls.
const Sculpt=(()=>{
 const K=IsleKit, V=K.Vector3, tau=2*Math.PI, q=Math.PI/2
 const gold=0xffbf57,cream=0xffe5b0,ink=0x322258,azure=0x4a4abc,light=0xfff5af
 const surface=new K.MeshPhongMaterial({vertexColors:true,shininess:18,specular:0x272340,side:K.DoubleSide})
 const radiance=new K.MeshBasicMaterial({vertexColors:true,side:K.DoubleSide})
 const basic=new Map()
 function form(type,n=8){
  const key=type+n
  if(!basic.has(key)){
   let g=type==='gem'?new K.IcosahedronGeometry(1,n):
    type==='ball'?new K.SphereGeometry(1,n,Math.max(5,n/2)):
    type==='box'?new K.BoxGeometry(1,1,1):
    type==='diamond'?new K.OctahedronGeometry(1):
    new K.CylinderGeometry(1,1,1,n)
   basic.set(key,g.index?g.toNonIndexed():g)
  }
  return basic.get(key)
 }
 const vec=(x,y,z)=>new V(x,y,z)
 const frame=()=>new K.Group()
 function part(o,x=0,y=0,z=0,size=1){
  const a=frame();a.position.set(x,y,z);a.scale.setScalar(size);o.add(a);return a
 }
 function add(o,geo,col,x,y,z,sx=1,sy=sx,sz=sx,shine=false){
  const a=new K.Mesh(geo,shine?radiance:surface)
  a.userData.tint=col;a.position.set(x,y,z);a.scale.set(sx,sy,sz);o.add(a);return a
 }
 const gem=(o,col,x,y,z,w,h=w,d=w,n=0,l=false)=>add(o,form('gem',n),col,x,y,z,w,h,d,l)
 const orb=(o,col,x,y,z,r,h=r,d=r,l=false)=>add(o,form('ball',12),col,x,y,z,r,h,d,l)
 const box=(o,col,x,y,z,w,h,d,l=false)=>add(o,form('box'),col,x,y,z,w,h,d,l)
 function cyl(o,col,x,y,z,rt,rb,h,n=12,l=false){
  if(rt===rb)return add(o,form('cyl',n),col,x,y,z,rt,h,rt,l)
  return add(o,new K.CylinderGeometry(rt,rb,h,n).toNonIndexed(),col,x,y,z,1,1,1,l)
 }
 function stick(o,col,a,b,r,r2=r,n=7,l=false){
  const p=vec(...a),t=vec(...b),mid=p.clone().lerp(t,.5)
  const m=cyl(o,col,mid.x,mid.y,mid.z,r2,r,p.distanceTo(t),n,l)
  m.quaternion.setFromUnitVectors(vec(0,1,0),t.sub(p).normalize());return m
 }
 function hoop(o,col,x,y,z,r,w,tilt=q,l=false,n=28){
  const a=add(o,new K.TorusGeometry(r,w,5,n).toNonIndexed(),col,x,y,z,1,1,1,l)
  a.rotation.x=tilt;return a
 }
 function star(o,x,y,z,r,col=light){
  const a=part(o,x,y,z)
  add(a,form('diamond'),col,0,0,0,r*.22,r,r*.2,true)
  add(a,form('diamond'),col,0,0,0,r*.75,r*.18,r*.2,true)
  return a
 }
 function batch(root){
  // Bake local transforms, normals and vertex tint, leaving moving pivots intact.
  root.updateMatrixWorld(true)
  const inverse=root.matrixWorld.clone().invert()
  const children=[],moving=[]
  function walk(node){
   if(node.userData.motion){moving.push(node);return}
   if(node.isMesh)children.push(node)
   else node.children.forEach(walk)
  }
  root.children.forEach(walk)
  const bundles=[]
  for(const mat of [surface,radiance]){
   const group=children.filter(x=>x.material===mat)
   if(!group.length)continue
   const count=group.reduce((a,b)=>a+b.geometry.attributes.position.count,0)
   const xyz=new Float32Array(count*3),normals=new Float32Array(count*3),colors=new Float32Array(count*3)
   const v=vec(0,0,0)
   let j=0
   for(const m of group){
    const transform=inverse.clone().multiply(m.matrixWorld)
    const normal=transform.clone().invert().transpose()
    const {position,normal:ns}=m.geometry.attributes,c=new K.Color(m.userData.tint)
    for(let i=0;i<position.count;i++,j+=3){
     v.fromBufferAttribute(position,i).applyMatrix4(transform).toArray(xyz,j)
     v.fromBufferAttribute(ns,i).transformDirection(normal).toArray(normals,j)
     c.toArray(colors,j)
    }
   }
   const geo=new K.BufferGeometry()
   for(const [key,arr] of [['position',xyz],['normal',normals],['color',colors]])geo.setAttribute(key,new K.Float32BufferAttribute(arr,3))
   bundles.push(new K.Mesh(geo,mat))
  }
  for(const pivot of moving){
   batch(pivot)
   if(pivot.parent!==root)root.attach(pivot)
  }
  root.clear()
  for(const mesh of [...bundles,...moving])root.add(mesh)
  return root
 }
 function motion(group,kind,speed=1){group.userData.motion={kind,speed,base:group.position.y};return group}
 function crystal(o,x,y,z,r,h,col,tip){
  const a=part(o,x,y,z)
  cyl(a,col,0,h*.34,0,r,r*.76,h*.68,5)
  cyl(a,tip,0,h*.84,0,0,r,h*.32,5)
  return a
 }
 function hex(o,t,rng,edge,hero){
  const wet=t.kind===4,hill=t.kind===6
  const turf=wet?0x47e7df:hill?0xf3ac87:hero?0x8e93e7:0xae99ef
  const rock=wet?0x296ba2:hill?0xa96b96:0x6256b6
  const top=edge|| (wet?0x96fff3:hill?0xffdc99:0xdbc6ff)
  const deep=.36+rng()*.23
  cyl(o,0x49408b,0,-.187,0,.562,.482,.26,6)
  cyl(o,rock,0,-.098,0,.572,.551,.078,6)
  cyl(o,top,0,-.054,0,.572,.572,.018,6,!!edge)
  cyl(o,edge||rock,0,-.027,0,.566,.572,.039,6,!!edge)
  cyl(o,turf,0,-.009,0,.537,.547,.019,6)
  cyl(o,0x343268,0,-.306-deep*.5,0,.48,.055,deep,6)
  for(let i=0;i<6;i++){
   const a=(i+.5)*tau/6,x=Math.sin(a),z=Math.cos(a)
   const d=.19+rng()*.37
   const tooth=gem(o,[0x453577,0x7058a3,0x393574,0x5a479a][i%4],x*.316,-.18-d*.75,z*.316,.194,d,.213)
   tooth.rotation.y=a;tooth.rotation.z=(rng()-.5)*.42
   if(i%2===0){
    const shard=crystal(o,x*.462,-.155,z*.462,.034+rng()*.025,.16+rng()*.31,0x8c69db,0x65e8ff)
    shard.rotation.x=Math.PI
   }
   if(wet){
    const wave=box(o,0xb0fff8,x*.36,.008,z*.36,.085,.009,.014,true)
    wave.rotation.y=a
   }else{
    for(let j=0;j<3;j++){
     const p=a+rng()*.48,r=.36+rng()*.1
     const bush=gem(o,[0x5754a4,0x9ee1e6,0x7097c9,0x9575ce][(i+j)%4],r*Math.sin(p),.011,r*Math.cos(p),.043,.03+rng()*.05,.042)
     bush.rotation.z=rng()
     if(j===2)gem(o,i%2?0xffeb8d:0xffefef,bush.position.x,.068,bush.position.z,.022,.029,.022,0,true)
    }
   }
  }
  if(t.id!=null){
   const r=t.id===2?.245:.305
   cyl(o,wet?0x339eb3:hill?0xd08086:0x7964ba,.024,.006,.019,r,r,.011,14)
  }
  if(t.up){
   cyl(o,0x76459d,0,.024,0,.34,.38,.046,12)
   cyl(o,gold,0,.054,0,.329,.35,.018,12)
  }
 }
 function tree(o,rng,bloom,ancient=false){
  const wood=0x955065
  const tones=ancient?[0x23969c,0x37ccaf,0x6ce9c1,0xb3ffbb]:[0xd1438d,0xf76598,0xff91b9,0xffbad3]
  stick(o,wood,[0,0,0],[-.055,.225,.008],.09,.058)
  stick(o,wood,[-.055,.216,.008],[.04,.465,-.018],.06,.036)
  for(let i=0;i<6;i++){
   const a=i*tau/6,x=Math.sin(a),z=Math.cos(a)
   stick(o,wood,[0,.085,0],[x*.155,.012,z*.155],.045,.014)
   const h=.36+rng()*.125
   stick(o,wood,[-.044,.207,0],[x*.20,h,z*.185],.034,.013)
   gem(o,tones[i%2],x*.184,h,z*.174,.208,.124,.186,1).rotation.y=a
   gem(o,tones[1+i%2],x*.173,h+.072,z*.178,.176,.122,.166,1).rotation.y=-a
   gem(o,tones[2+i%2],x*.215,h+.115,z*.174,.113,.091,.113,0).rotation.x=a
   if(bloom||ancient)star(o,x*.318,h+.06,z*.32,.042)
  }
  gem(o,tones[2],0,.585,0,.274,.159,.255,1)
  gem(o,tones[3],-.052,.678,0,.155,.083,.143,1)
  for(let i=0;i<15;i++){
   const a=rng()*tau,r=.17+.19*rng()
   gem(o,tones[i%4],Math.cos(a)*r,.025,Math.sin(a)*r,.025,.012,.019)
  }
 }
 function spire(o,hue,r,h){
  const tiers=[[0,1.05],[.12,.81],[.42,.53],[.66,.28],[1,.028]]
  for(let i=1;i<tiers.length;i++){
   const [v,s]=tiers[i-1],[w,t]=tiers[i]
   cyl(o,hue,0,h*(v+w)/2,0,r*t,r*s,h*(w-v),10)
  }
  cyl(o,gold,0,-.009,0,r*1.06,r*.98,.044,10)
  for(let i=0;i<5;i++){
   const a=i*tau/5
   stick(o,gold,[Math.sin(a)*r*.55,h*.418,Math.cos(a)*r*.55],[Math.sin(a)*r*.29,h*.65,Math.cos(a)*r*.29],.009)
  }
  orb(o,gold,0,h,0,.031)
 }
 function turret(o,x,z,r,h,color,roof){
  const a=part(o,x,0,z)
  cyl(a,cream,0,h*.5,0,r*.91,r,h,12)
  cyl(a,0xbd6850,0,.047,0,r*1.04,r*1.04,.083)
  for(let i=0;i<5;i++){
   const b=part(a);b.rotation.y=i*tau/5
   box(b,ink,0,h*.54,r*.937,r*.495,h*.384,.021)
   box(b,light,0,h*.54,r*.953,r*.337,h*.28,.023,true)
  }
  spire(part(a,0,h,0),color,r*1.34,roof)
  return a
 }
 function home(o){
  turret(o,0,0,.219,.331,0x5243b7,.374)
  cyl(o,0x9a5270,.108,.515,-.12,.041,.052,.281,7)
  cyl(o,cream,.108,.662,-.12,.068,.068,.045,7)
  box(o,0x884158,0,.146,.21,.164,.25,.058)
  orb(o,0xffc450,0,.239,.239,.082,.081,.023,true)
  box(o,0xffdb71,0,.124,.24,.151,.212,.023,true)
  box(o,cream,0,.031,.31,.225,.046,.121)
  for(const x of [-.109,.109])stick(o,gold,[x,0,.25],[x,.25,.25],.012)
 }
 function palace(o,capital){
  turret(o,0,-.04,.178,.494,0x2665ac,.413)
  for(let side of [-1,1]){
   turret(o,.208*side,.075,.097,.338,0x278caa,.265)
   if(capital)turret(o,.182*side,-.214,.082,.516,0x674adb,.307)
  }
  box(o,0xffc988,0,.123,.173,.182,.246,.159)
  box(o,0xfff6b2,0,.106,.259,.09,.206,.016,true)
  for(let j=0;j<3;j++)box(o,cream,0,.03+j*.027,.362-j*.043,.241,.052,.068)
  star(o,0,.987,-.038,.074)
 }
 function mill(o){
  turret(o,0,0,.166,.4,0xd15a4c,.245)
  stick(o,0x5b3145,[0,.456,0],[0,.456,.253],.036)
  const a=motion(part(o,0,.456,.26),'spin',.69)
  for(let i=0;i<4;i++){
   const b=part(a);b.rotation.z=i*q
   box(b,0xb4592c,0,.174,0,.026,.341,.029)
   box(b,0xffdf95,.053,.242,0,.092,.195,.016)
   for(let j=0;j<3;j++)box(b,gold,.056,.167+.08*j,.014,.111,.013,.009)
  }
  orb(a,gold,0,0,.017,.061)
 }
 function observatory(o){
  for(let j=0;j<4;j++)cyl(o,j%2?gold:cream,0,.038+j*.049,0,.321-j*.034,.345-j*.033,.055,16)
  cyl(o,0x7959ab,0,.245,0,.169,.208,.124)
  cyl(o,gold,0,.316,0,.267,.197,.039)
  orb(o,0x61ecfe,0,.554,0,.142,.142,.142,true)
  hoop(o,0xffeb93,0,.54,0,.262,.021,.33)
  const orbit=motion(part(o,0,.54,0),'orbit',.59)
  hoop(orbit,gold,0,0,0,.221,.014,1.06)
  hoop(orbit,cream,0,0,0,.306,.008,2.04)
  orb(orbit,light,.308,0,0,.039,.039,.039,true)
  star(o,0,.913,0,.086)
 }
 function portal(o){
  cyl(o,cream,0,.042,0,.294,.33,.076)
  hoop(o,gold,0,.379,0,.277,.05,0)
  orb(o,0x432b99,0,.375,0,.235,.242,.045)
  for(const side of [-1,1]){
   cyl(o,0x7e71ba,side*.262,.214,0,.05,.066,.367,8)
   gem(o,gold,side*.265,.452,0,.063,.098,.075)
  }
  for(const side of [-1,1])hoop(o,0xbb82ff,0,.38,side*.044,.19,.011,0,true)
  const center=motion(part(o,0,.38,0),'spin',.44)
  star(center,0,0,.065,.145);star(center,0,0,-.065,.145)
  star(o,0,.722,0,.068)
 }
 function keeper(o){
  cyl(o,0xff9042,0,.231,0,.096,.191,.403)
  orb(o,cream,0,.502,0,.163,.168,.142)
  for(const x of [-.057,.057])orb(o,ink,x,.492,.132,.016,.026,.021)
  hoop(o,gold,0,.362,0,.132,.041)
  stick(o,cream,[0,.29,0],[.2,.32,.07],.041)
  stick(o,gold,[.235,.131,.07],[.235,.512,.07],.013)
  cyl(o,light,.235,.289,.07,.074,.074,.137,6,true)
  for(const y of [.207,.373])cyl(o,0x774051,.235,y,.07,.078,.083,.034,6)
 }
 function moth(o){
  const a=motion(part(o,0,.373,0),'bob',1.7)
  orb(a,gold,0,0,0,.048,.167,.057)
  for(const side of [-1,1]){
   const wing=motion(part(a),'wing',side)
   orb(wing,0xffb7cb,side*.17,.083,0,.118,.213,.036).rotation.z=-side*.85
   orb(wing,0xc479ed,side*.126,-.122,0,.09,.128,.03).rotation.z=side*.91
   for(const face of [-1,1])orb(wing,light,side*.226,.147,face*.036,.042,.042,.012,true)
   stick(a,gold,[0,.123,0],[side*.059,.241,.023],.01)
  }
 }
 function tile(t,seed,flags={}){
  const o=frame(),rng=Game.random(seed*341+712)
  hex(o,t,rng,flags.edge,flags.hero)
  const a=part(o,0,t.up?.065:.012,0,(t.up?1.12:1)*(flags.crown?1.18:1)*(flags.hero?1.14:1))
  a.rotation.y=rng()*.42-.21
  switch(t.id){
   case 0:observatory(a);break
   case 1:home(a);if(flags.pair)home(part(a,.216,0,.175,.51));break
   case 2:tree(a,rng,flags.bloom,flags.crown==='tree');if(flags.grove)tree(part(a,.222,0,.156,.42),rng,false);break
   case 3:for(let j=-1;j<=1;j++)crystal(a,j*.152,0,0,j?.104:.142,j?.39:.679,0xb864ef,0xffb4ea).rotation.z=-j*.31;break
   case 4:orb(a,0x59ffff,0,.099,0,.123,.126,.124,true);hoop(a,0xb7ffff,0,.071,0,.242,.022);break
   case 5:palace(a,flags.crown==='city');break
   case 6:gem(a,0xd08887,0,.202,0,.272,.285,.267);gem(a,cream,0,.411,0,.159,.132,.147);break
   case 7:mill(a);break
   case 8:keeper(a);break
   case 10:moth(a);break
   case 11:portal(a);break
  }
  if(flags.crown){
   hoop(o,0xffdc75,0,.14,0,.44,.018,q,true)
   const b=motion(part(o,0,.81,0),'orbit',.69)
   for(let i=0;i<6;i++)star(b,.381*Math.cos(i*tau/6),.09*Math.sin(i*q),.381*Math.sin(i*tau/6),.06)
   if(flags.crown==='moon')hoop(o,light,0,.617,0,.412,.025,.22,true)
  }
  return batch(o)
 }
 return {tile,part,frame,orb,star,gem,hoop,batch,motion,stick,crystal}
})()
