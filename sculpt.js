// The sky garden. Geometry is built in plot units. Shade with a painted palette
// in linear light so software and WebGL have the same gold, pearl and indigo.
const Sculpt=(()=>{
 const K=IsleKit,pi=Math.PI,tau=pi*2,q=pi/2,{sin,cos,pow,abs,sqrt,max,min}=Math
 const surface=new K.MeshBasicMaterial({vertexColors:true,side:K.DoubleSide})
 const frame=()=>new K.Group()
 const colors=new Map()
 function rgb(hex){
  if(!colors.has(hex))colors.set(hex,new K.Color(hex).toArray())
  return colors.get(hex)
 }
 function mix(a,b,t){
  if(typeof a==='number')a=rgb(a)
  if(typeof b==='number')b=rgb(b)
  t=min(1,max(0,t));return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]
 }
 const gold=0xf1b353,cream=0xffdfac,blue=0x454aa0,pearl=0xffefa4
 const scale=(col,t)=>[col[0]*t,col[1]*t,col[2]*t]
 function lit(col,x,y,z,b=1){
  const key=max(0,-.56*x+.75*y+.35*z),rim=max(0,.78*x+.42*y-.46*z)
  if(col===gold){
   const a=.45+.3*y+.19*key+.23*sin(x*6+y*8+z*2)
   return scale(mix(mix(0x572344,0xd1803e,a*1.6),0xffffca,pow(max(0,a),3)),b)
  }
  if(col===pearl)return rgb(pearl)
  const c=typeof col==='number'?rgb(col):col
  const p=pow(rim,6)*.22+pow(max(0,-x*.34+y*.43+z*.835),16)*.16
  return [(c[0]*(.21+key*.98+rim*.38)+p*.84)*b,(c[1]*(.22+key*.81+rim*.52)+p*.65)*b,(c[2]*(.49+key*.57+rim*.81)+p)*b]
 }
 function make(parent,x=0,y=0,z=0,s=1,angle=0){
  const node=frame()
  node.position.set(x,y,z);node.scale.setScalar(s);node.rotation.y=angle
  if(parent)parent.node.add(node)
  const pos=[],colors=[],lamps=[]
  function tri(a,b,c){
   for(const v of [a,b,c]){
    pos.push(v[0],v[1],v[2])
    const col=typeof v[3]==='number'?rgb(v[3]):v[3]
    colors.push(col[0],col[1],col[2])
   }
  }
  function grid(n,m,fn){
   let row=[]
   for(let j=0;j<=m;j++){
    const next=[]
    for(let i=0;i<=n;i++){
     const v=fn(i/n,j/m,i,j)
     next.push(v)
     if(i&&j){tri(row[i-1],row[i],v);tri(row[i-1],v,next[i-1])}
    }
    row=next
   }
  }
  function lamp(x,y,z,r,col='#ffab42',spark=0){
   lamps.push({x,y,z,r,col,spark})
  }
  function finish(){
   const geo=new K.BufferGeometry()
   geo.setAttribute('position',new K.Float32BufferAttribute(pos,3))
   geo.setAttribute('color',new K.Float32BufferAttribute(colors,3))
   node.userData.lamps=lamps
   if(pos.length)node.add(new K.Mesh(geo,surface))
   return node
  }
  return {node,tri,grid,lamp,finish}
 }
 function motion(o,kind,speed){o.userData.motion={kind,speed,base:o.position.y};return o}
 function ell(o,x,y,z,r,h,d,col,n=10,m=6,ruffle=0){
  o.grid(n,m,(u,v)=>{
   const a=u*tau,t=(v-.5)*pi,X=sin(a)*cos(t),Y=sin(t),Z=cos(a)*cos(t)
   const b=1+ruffle*sin(a*5+t*3)*cos(7*t+a)*cos(t)
   return [x+r*X*b,y+h*Y*b,z+d*Z*b,typeof col==='function'?col(X,Y,Z,u,v):lit(col,X,Y,Z)]
  })
 }
 // Profiles run bottom to top, with per-ring material and occlusion.
 function lathe(o,x,y,z,profile,n=24,warp){
  o.grid(n,profile.length-1,(u,v,i,j)=>{
   const [r,h,col,k=1]=profile[j],a=tau*u,X=sin(a),Z=cos(a)
   const before=profile[max(0,j-1)],after=profile[min(profile.length-1,j+1)]
   const dr=before[0]-after[0],dh=after[1]-before[1],d=Math.hypot(dh,dr)||1
   const c=typeof col==='function'?col(u,v,j):lit(col,X*dh/d,dr/d,Z*dh/d,k)
   return warp?warp(r,h,c,a,j):[x+r*X,y+h,z+r*Z,c]
  })
 }
 function tube(o,points,col,n=7){
  const P=points.map(p=>new K.Vector3(...p)),rings=[]
  let right=new K.Vector3(0,0,1)
  for(let j=0;j<P.length;j++){
   const f=P[min(P.length-1,j+1)].clone().sub(P[max(j-1,0)]).normalize()
   if(abs(f.dot(right))>.99)right=new K.Vector3(1,0,0)
   const up=f.clone().cross(right).normalize()
   right=up.clone().cross(f).normalize()
   rings.push([right,up])
  }
  o.grid(n,P.length-1,(u,v,i,j)=>{
   const [a,b]=rings[j],p=points[j],r=p[3],t=u*tau
   const x=a.x*cos(t)+b.x*sin(t),y=a.y*cos(t)+b.y*sin(t),z=a.z*cos(t)+b.z*sin(t)
   return [p[0]+r*x,p[1]+r*y,p[2]+r*z,lit(p[4]||col,x,y,z,p[5]||1)]
  })
 }
 function ring(o,x,y,z,r,w,col=gold,slope=q,n=34){
  o.grid(n,5,(u,v)=>{
   const a=u*tau,t=v*tau,R=r+w*cos(t),nx=sin(a)*cos(t),ny=cos(a)*cos(t),nz=sin(t)
   return [x+R*sin(a),y+R*cos(a)*cos(slope)-w*sin(t)*sin(slope),z+R*cos(a)*sin(slope)+w*sin(t)*cos(slope),lit(col,nx,ny*cos(slope)-nz*sin(slope),ny*sin(slope)+nz*cos(slope))]
  })
 }
 function jewel(o,x,y,z,r,h,col=0xb68dff,tilt=0){
  const foot=[x,y,z,0x51366c],tip=[x+h*tilt,y+h,z,0xffefff]
  for(let j=0;j<6;j++){
   const make=(k,t,s,c)=>[x+r*sin(k*pi/3)*s+h*t*tilt,y+h*t,z+r*cos(k*pi/3)*s,c]
   const a=make(j,.19,.86,mix(col,0x543683,.68)),b=make(j+1,.19,.86,col)
   const c=make(j,.73,1,mix(col,0xffd1f5,j%3===1?.77:.22)),d=make(j+1,.73,1,mix(col,0x4d3688,j%2?.28:.65))
   o.tri(a,b,c);o.tri(c,b,d);o.tri(c,d,tip);o.tri(foot,b,a)
  }
 }
 function foundation(o,t,rng,F){
  const wet=t.kind===4,hill=t.kind===6,empty=t.id==null
  const soil=wet?0x32c7c1:hill?0xd89772:0x7664ac
  const bright=wet?0x99ffff:hill?0xffda95:0xc798e9
  const deep=wet?0x135579:hill?0x6b365c:0x342765
  const edge=F.edge||0xdaa269
  // Each hex is a fan of finely tessellated, soft-edged meadow or tidal pools.
  const pt=(u,r)=>{
   const a=u*6,j=Math.floor(a),s=a-j
   return [(sin(j*pi/3)*(1-s)+sin((j+1)*pi/3)*s)*r,(cos(j*pi/3)*(1-s)+cos((j+1)*pi/3)*s)*r]
  }
  const phases=[rng()*6,rng()*6]
  o.grid(60,16,(u,v,i,j)=>{
   const [x,z]=pt(u,.553*v),ripples=sin(34*x+cos(24*z)+phases[0])+sin(44*z+phases[1]+sin(15*x))
   const d=wet?.16*ripples:.07*ripples
   const a=.58+.25*v-.23*x-.16*z+d+rng()*.28
   const color=scale(mix(mix(deep,soil,a),bright,(a-.87)*1.45),.74+.27*rng())
   const shade=empty?.82+.18*v:(.15+.85*min(1,((x-.068)**2+(z+.029)**2)*5.4))
   return [x,(wet?-.005:.002)+.006*d+.005*rng(),z,scale(color,shade*(j===16?.73:1))]
  })
  const rings=[[.05,-.69,0x261e46],[.35,-.34,0x30254f],[.52,-.26,0x282142],[.562,-.105,0x52407c],[.569,-.057,0x31254f],[.57,-.045,edge],[.57,-.032,edge],[.57,-.027,deep],[.565,-.009,soil],[.557,.002,F.edge||bright],[.549,.003,soil]]
  o.grid(42,rings.length-1,(u,v,i,j)=>{
   const [r,y,c]=rings[j],[x,z]=pt(u,r+(j<4?rng()*.029:0))
   return [x,y+(j<3?rng()*.065:0),z,scale(rgb(c),.65+rng()*.44)]
  })
  // Craggy basalt spires with gold seams and pendent amethyst.
  for(let i=0;i<18;i++){
   const u=(i+.53)/18,[x,z]=pt(u,.485),r=.089+rng()*.045,h=.24+rng()*.28
   const b=.37+rng()*.59
   o.grid(6,4,(s,v,k,j)=>{
    const a=s*tau,S=[.05,.67,1,.98,.84][j],R=S*r*(.81+rng()*.2)
    return [x*(.71+.29*v)+sin(a)*R,-.062-h*(1-v)*(1+rng()*.15),z*(.71+.29*v)+cos(a)*R,
      scale(rgb([0x654594,0x3a2b64,0x433465,0x5f5182,0x38315a][j]),b*(.5+rng()))]
   })
   if(i%2===0){
    const y=-.18-rng()*.19
    jewel(o,x*.95,y,z*.95,.055,-.095-rng()*.2,0xac7af8,.05)
    if(i%4===0)o.lamp(x,y-.08,z,.16,'#ae6fff',.018)
   }
  }
  for(let i=0;i<78;i++){
   const [x,z]=pt(rng(),.402+rng()*.141),s=.007+rng()*.018
   const flower=i%4===0
   const color=flower?(i%8?0xffc5de:0xf9e399):wet?0x93ffff:hill?0xeeb28e:i%3?0xba95d7:0x6978b0
   const h=wet?.006:.015+rng()*.042
   for(let j=0;j<3;j++){
    const a=j*tau/3
    o.tri([x+s*sin(a),.004,z+s*cos(a),deep],[x+s*sin(a+2.1),.004,z+s*cos(a+2.1),soil],[x+.011,h,z,color])
   }
   if(flower&&!wet)ell(o,x+.01,h,z,s*.56,s*.63,s*.57,color,4,2)
  }
  // Fairy lanterns grow beside the path.
  if(!wet)for(let j=0;j<3;j++){
   const [x,z]=pt(rng(),.436)
   for(let k=0;k<3;k++){
    const X=x+.032*k-.032,h=.026+rng()*.061,Z=z+.028*rng()
    tube(o,[[X,.009,Z,.006],[X+.01,h,Z,.003]],0xeeb48a,4)
    ell(o,X+.01,h,Z,.014,.018,.014,k?0xff9dc8:pearl,5,3)
    if(!k)o.lamp(X,h,Z,.089,'#ffb982',.019)
   }
  }
  if(t.up)lathe(o,0,0,0,[[.35,.007,deep],[.34,.048,gold],[.34,.059,cream],[.3,.063,deep],[0,.063,deep]])
 }
 // Curved trunks, tapering branches and billows of tiny flowers.
 function tree(o,rng,bloom,ancient,small=false){
  const bark=0xc38c65
  const low=ancient?0x144976:0x602157,mid=ancient?0x28c5bb:0xd43b80,high=ancient?0xbeffd6:0xffa1bc
  tube(o,[[.025,0,0,.113],[-.052,.098,0,.081],[-.082,.16,0,.069],[-.046,.218,.01,.065],[.046,.269,0,.058],[.066,.31,0,.049],[.043,.387,0,.04],[-.044,.454,0,.029],[-.035,.548,0,.012]],bark,12)
  for(let j=0;j<7;j++){
   const a=j*tau/7,x=cos(a),z=sin(a)
   tube(o,[[.202*x,.008,.176*z,.004],[.092*x,.042,.094*z,.037],[-.04,.12,0,.052],[-.054,.18,0,.042],[.045,.26,0,.024]],bark,6)
  }
  for(let j=0;j<8;j++){
   const a=j*2.4+.33,x=j===7?-.056:cos(a)*(.25-.014*j),z=j===7?0:sin(a)*(.205-.011*j)
   const h=.342+.039*j+.034*rng(),W=j===7?.208:.145+rng()*.05
   const y=j<3?.22:.34
   tube(o,[[0,y,0,.036],[x*.46,y+.037,z*.56,.026],[x*.85,h-.079,z*.84,.022],[x,h, z,.012]],bark)
   for(let k of [-1,1])tube(o,[[x*.74,h-.098,z*.76,.015],[x+k*.077,h-.061,z,.01],[x+k*.1,h-.009,z,.004]],bark,5)
   const violet=j%3===2
   const pigment=(X,Y,Z)=>mix(mix(low,mid,.42+.52*Y-.38*X),high,-.06+.73*Y-.26*X+(violet?-.23:0)+rng()*.22)
   ell(o,x,h,z,W,.101,W*.81,pigment,13,7,.14)
   const count=small?7:32
   for(let i=0;i<count;i++){
    const t=i*2.4,d=sqrt(i/count),k=.015+rng()*.031
    const u=x+cos(t)*W*d,v=h+.076*sqrt(1-d*d)+.035*rng(),w=z+sin(t)*W*.8*d
    const center=scale(pigment(cos(t)*d,.8-d,sin(t)*d),.5+rng()*.54)
    ell(o,u,v,w,k,k*.89,k,(X,Y,Z)=>mix(scale(center,.27),mix(center,high,.51),.47+.51*Y-.36*X),5,3)
    if(i%3===0){
     ell(o,u,v+k*.84,w,k*.29,k*.21,k*.28,i%6?high:0xffdae1,4,2)
     if(i%15===0&&!small)o.lamp(u,v+k,w,.053,'#ffcea3',.013)
    }
   }
   if(bloom&&j%2===0)o.lamp(x,h+.066,z,.165,'#ffab6b',.039)
  }
  for(let i=0;i<34;i++){
   const a=rng()*tau,d=.125+rng()*.27
   ell(o,d*sin(a),.014,d*cos(a),.015,.008,.009,i%3?mid:high,4,2)
  }
 }
 function windowLight(o,a,r,y,w,h,ox=0,oz=0){
  const X=sin(a),Z=cos(a)
  // Concentric pointed arches, amber glass and an illuminated central pane.
  o.grid(16,6,(u,v,i,j)=>{
   const t=u*tau,R=[1.19,1.09,1,.87,.8,.6,0][j],d=r+.018*v-.009*(j===0)
   const lateral=w*R*sin(t)*(1-.25*cos(t))
   return [ox+X*d+Z*lateral,y+cos(t)*h*R,oz+Z*d-X*lateral,
      [0x955556,0xffdd91,0xc88846,0x773747,0xff940e,0xffcc41,0xffffcf][j]]
  })
  o.lamp(ox+X*(r+.023),y,oz+Z*(r+.023),h*2.05,'#ff9c2d',0)
 }
 function roof(o,x,y,z,r,h,col,onion=false){
  const count=onion?8:6
  const profile=onion?[[.83,0],[.97,.09],[1,.25],[.91,.43],[.72,.58],[.42,.72],[.18,.85],[.04,1]]:
   [[1.02,0],[.92,.055],[.83,.137],[.75,.26],[.64,.41],[.49,.54],[.31,.669],[.16,.778],[.075,.89],[.043,1]]
  const point=(a,j)=>{
   const [R,H]=profile[j],wave=cos(count*a),rad=r*R*(1-.048*wave)
   const rise=onion?0:pow(1-H,4)*(.09-.093*wave)
   return [x+sin(a)*rad,y+h*(H+rise),z+cos(a)*rad]
  }
  o.grid(count*7,profile.length-1,(u,v,i,j)=>{
   const a=u*tau,t=profile[j][1],wave=cos(count*a)
   const colA=onion?mix(0x19759c,0x35ced2,.52+.3*sin(a*3)+.17*cos(t*11)):col
   const c=lit(colA,sin(a),sin(v*pi)*.58,cos(a),.73+.24*wave)
   const shine=pow(max(0,sin(3*a+.34)),8)
   return [...point(a,j),mix(c,onion?0x93faff:0x8c8dde,shine*.32+.12*pow(1-t,4))]
  })
  for(let i=0;i<count;i++){
   const a=i*tau/count
   tube(o,profile.map((_,j)=>[...point(a,j),r*(j<2?.041:.024)]),gold,5)
  }
  tube(o,Array.from({length:count*7+1},(_,i)=>[...point(tau*i/(count*7),0),.039*r]),gold,6)
  ell(o,x,y+h,z,r*.095,r*.111,r*.095,gold)
  if(onion){
   tube(o,[[x,y+h,z,.018],[x,y+h+.09,z,.002]],gold)
   o.lamp(x,y+h+.022,z,.154,'#ffba50',.046)
  }
 }
 function home(o){
  lathe(o,0,0,0,[[0,.008,0x643154],[.185,.008,0x805472],[.21,.04,0xd59c8a],[.236,.107,cream],[.242,.187,0xffe5cf],[.218,.277,cream],[.175,.33,0xd39a85],[.14,.397,0x704064],[0,.4,0x82546c]],32)
  for(let i=0;i<6;i++){
   const a=i*tau/6
   windowLight(o,a,.241,.162,i?.046:.078,i?.08:.117)
  }
  // Rimmed door and a glint along the doorstep.
  ring(o,0,.059,0,.223,.006)
  tube(o,[[0,.053,.265,.008],[0,.258,.265,.006]],gold)
  ell(o,.019,.142,.269,.009,.009,.009,pearl)
  for(let i=0;i<4;i++){
   const r=.112-i*.008
   lathe(o,0,.013*i,.302-.022*i,[[r,0,0x8d5872],[r,.013,cream],[0,.014,cream]],13)
  }
  roof(o,0,.296,0,.32,.381,0x192563)
  tube(o,[[0,.603,0,.02],[0,.683,0,.023],[.024,.73,0,.019],[.066,.736,0,.016],[.086,.713,0,.013],[.072,.697,0,.007]],gold)
  o.lamp(0,.73,0,.115,'#ffce6d',.027)
 }
 function tower(o,x,z,r,y,h){
  lathe(o,x,0,z,[[r*1.24,0,0x764869],[r*1.24,.074,gold],[r,.09,cream],[.93*r,y*.66,0xffead6],[r,y-.048,0xc08c85],[r*1.11,y-.035,gold],[r*1.12,y,cream],[0,y,cream]])
  for(let i=0;i<6;i++){
   const a=i*tau/6
   windowLight(o,a,r,y*.65,r*.34,y*.174,x,z)
  }
  roof(o,x,y,z,r*1.32,h,blue,true)
 }
 function palace(o){
  tower(o,0,-.047,.145,.49,.353)
  for(const side of [-1,1]){
   tower(o,.217*side,.036,.084,.331,.262)
   tower(o,.173*side,-.205,.065,.388,.2)
  }
  lathe(o,0,0,.128,[[.158,.013,gold],[.139,.055,cream],[.127,.222,cream],[.083,.263,gold],[0,.335,pearl]])
  const gate=make(o,0,0,.128)
  windowLight(gate,0,.13,.148,.071,.112)
  gate.finish()
  for(let i=0;i<4;i++){
   const r=.152-i*.011
   lathe(o,0,i*.019,.292-i*.027,[[r,0,0x784861],[r,.018,cream],[0,.018,cream]],15)
  }
 }
 function mill(o){
  lathe(o,0,0,0,[[.177,0,0x8c5365],[.201,.061,cream],[.168,.19,cream],[.121,.364,cream],[.137,.383,gold],[0,.385,gold]])
  for(let j=0;j<5;j++)windowLight(o,j*tau/5,.182,.127,.044,.071)
  roof(o,0,.356,0,.22,.282,0x393277)
  const pivot=make(o,0,.42,.248)
  for(let i=0;i<4;i++){
   const blade=make(pivot)
   blade.node.rotation.z=i*q
   blade.grid(7,6,(u,v,k,j)=>{
    const w=.027+.057*v,outline=j===0||j===6||k===0||k===7
    return [(u-.38)*w*2,.044+.306*v,.039*u,outline?0xa86a3a:mix(0xf46743,0xffedaa,.3+.56*sin(u*pi))]
   })
   for(const side of [-1,1])tube(blade,[[0,0,0,.012],[side*.028,.101,0,.011],[side*.084,.35,0,.006]],gold,5)
   blade.finish()
  }
  ell(pivot,0,0,.027,.06,.06,.055,gold)
  motion(pivot.finish(),'spin',.56)
  tube(o,[[0,.42,0,.025],[0,.42,.26,.023]],gold)
 }
 function observatory(o){
  lathe(o,0,0,0,[[.29,.01,0x8b5674],[.318,.044,cream],[.328,.107,0xffeada],[.31,.189,cream],[.24,.235,cream],[.197,.245,gold],[.16,.27,gold],[0,.27,cream]],32)
  for(let j=0;j<7;j++)windowLight(o,j*tau/7,.324,.117,.042,.058)
  ring(o,0,.199,0,.302,.007)
  ring(o,0,.042,0,.32,.007)
  const rail=[]
  for(let j=0;j<15;j++){
   const a=j*.122-.04,r=.372-j*.004
   const X=(r+.053)*sin(a),Z=(r+.053)*cos(a),Y=.015*j
   if(!(j%2)){
    tube(o,[[X,Y,Z,.008],[X,Y+.081,Z,.005]],gold)
    ell(o,X,Y+.081,Z,.012,.012,.012,gold,6,3)
   }
   rail.push([X,Y+.08,Z,.006])
   lathe(o,r*sin(a),.015*j,r*cos(a),[[.063,0,0x8d5a72],[.06,.019,cream],[0,.019,cream]],10)
  }
  tube(o,rail,gold,6)
  const arc=(r,n)=>Array.from({length:n+1},(_,j)=>{
   const a=-.39*pi+1.28*pi*j/n
   return [r*sin(a),.535-r*cos(a),0,.001+.073*pow(sin(j*pi/n),1.6)]
  })
  tube(o,arc(.247,32),gold,12)
  const orbit=make(o,0,.551,0)
  ring(orbit,0,0,0,.3,.009,gold,1.21,48)
  ring(orbit,0,0,0,.251,.005,cream,2.34,40)
  ell(orbit,.30,0,0,.026,.026,.026,pearl)
  motion(orbit.finish(),'orbit',.43)
  ell(o,0,.551,0,.157,.157,.157,(x,y,z)=>{
   const a=mix(0x947ce9,0x54f5ff,.48+.42*sin(y*5+x*3)*cos(z*3))
   return mix(a,0xfff8ed,.14+.45*pow(1-abs(z),2)+.9*pow(max(0,y*.6-x*.5+z*.61),9))
  },24,14)
  o.lamp(0,.553,0,.377,'#6bdeff',.059)
  o.lamp(.046,.79,0,.19,'#ffb859',.068)
 }
 function portal(o){
  lathe(o,0,0,0,[[.32,.001,gold],[.312,.053,cream],[.25,.077,cream],[0,.077,gold]])
  ring(o,0,.37,0,.278,.041,gold,0)
  ell(o,0,.37,0,.251,.255,.05,(x,y,z)=>mix(0x241969,0x65ebff,.34+.25*sin(Math.atan2(y,x)*3+sqrt(x*x+y*y)*12)+.29*z),26,16)
  for(let side of [-1,1]){
   jewel(o,side*.249,.08,.087,.065,.235,0xea89ff)
   ring(o,0,.37,side*.026,.241,.008,pearl,0)
  }
  o.lamp(0,.37,0,.34,'#659fff',.081);o.lamp(0,.66,0,.22,'#ffd987',.062)
 }
 function keeper(o){
  lathe(o,0,0,0,[[.17,.02,0x6b344d],[.181,.05,0xb85d26],[.1,.31,0xffbd34],[.149,.36,0xf29228],[0,.376,gold]])
  ell(o,0,.489,0,.159,.168,.15,0xffead0,18,11)
  for(const x of [-.056,.056])ell(o,x,.5,.14,.014,.023,.018,0x321a3b)
  tube(o,[[.04,.285,0,.042],[.178,.311,.075,.041],[.223,.325,.075,.023]],cream)
  tube(o,[[.232,.106,.073,.014],[.232,.52,.073,.011]],gold)
  lathe(o,.232,.177,.073,[[0,0,gold],[.08,.025,gold],[.065,.045,pearl],[.063,.19,pearl],[.084,.204,gold],[0,.242,gold]],8)
  o.lamp(.23,.303,.073,.27,'#ff972f',.063)
 }
 function moth(o){
  const a=make(o,0,.373,0)
  ell(a,0,0,0,.046,.158,.063,cream)
  for(const side of [-1,1]){
   const w=make(a)
   for(let i of [-1,1]){
    const r=i>0?.17:.122,h=i>0?.21:.141
    w.grid(24,6,(u,v,k,j)=>{
     const x=r*(1+sin(u*tau)*v),y=h*cos(u*tau)*v
     return [side*(x*.85-y*.48),i*(y*.85+x*.48),.037*(1-v*v),j===6?gold:mix(i>0?0xff95ad:0xdb6ef4,0xffeda4,v*v)]
    })
   }
   motion(w.finish(),'wing',side)
   tube(a,[[0,.129,0,.011],[side*.061,.26,0,.003]],gold)
  }
  a.lamp(0,0,0,.285,'#ff98ed',.061);motion(a.finish(),'bob',1.55)
 }
 function tile(t,seed,F={}){
  const o=make(),rng=Game.random(seed*341+712)
  foundation(o,t,rng,F)
  const a=make(o,0,t.up?.065:.008,0,(t.up?1.09:1)*(F.crown?1.13:1)*(F.hero?1.13:1),rng()*.49-.245)
  switch(t.id){
   case 0:observatory(a);break
   case 1:home(a);if(F.pair){const m=make(a,.234,0,.21,.49);home(m);m.finish()}break
   case 2:tree(a,rng,F.bloom,F.crown==='tree')
    if(F.grove){const m=make(a,.254,0,.171,.434);tree(m,rng,false,false,true);m.finish()}break
   case 3:
    for(let i=-2;i<=2;i++)jewel(a,i*.111,0,i%2*.082,i?.102:.158,.684-.143*abs(i),i?0xf796ef:0xac77ff,i*.198)
    a.lamp(0,.293,0,.37,'#ef7bff',.082);break
   case 4:
    for(let i=-1;i<=1;i++){
     const x=i*.174,z=i===0?-.116:.074,h=i===0?.39:.221
     tube(a,[[0,0,0,.034],[x*.77,h*.55,z,.022],[x,h,z,.016]],0x87eff6)
     lathe(a,x,h,z,[[0,-.027,pearl],[.161,0,0x4ff9e7],[.166,.011,pearl],[.109,.073,0x56dac9],[0,.084,pearl]])
     a.lamp(x,h,z,.25,'#3cfbff',.038)
    }break
   case 5:palace(a);break
   case 6:
    for(let i=-1;i<=1;i++)lathe(a,i*.151,0,i*.062,[[.186,.005,0x6c405c],[.15,.15,0x9e5772],[.076,i?.244:.342,0xffb379],[.071,i?.247:.349,cream],[0,i?.34:.501,0xfff2bb]],7)
    break
   case 7:mill(a);break
   case 8:keeper(a);break
   case 10:moth(a);break
   case 11:portal(a);break
  }
  a.finish()
  if(F.crown&&!F.hero){
   ring(o,0,.1,0,.44,.014,gold)
   const b=make(o,0,.826,0)
   for(let i=0;i<6;i++)b.lamp(.353*cos(i*pi/3),.06*sin(i*q),.353*sin(i*pi/3),.13,'#ffcf63',.048)
   motion(b.finish(),'orbit',.67)
   if(F.crown==='moon')ring(o,0,.599,0,.412,.023,pearl,.214)
  }
  return o.finish()
 }
 function falls(){
  const o=make(),rng=Game.random(287)
  for(let j=0;j<36;j++){
   const a=j*.021-.37,l=.16+.56*rng()*(1-.8*abs(a))
   const start=.49+.04*rng(),end=.547+rng()*.043
   const width=.007+rng()*.015
   const tint=mix(0x18669a,0x9efffc,rng()**2)
   o.grid(2,12,(u,v)=>{
    const r=start+(end-start)*sin(min(1,v*3)*q)+.039*v
    const t=a+(u-.5)*width*(1-.955*v**3)
    const y=.012-l*v*v
    const c=mix(mix(tint,0xccffff,.44*max(0,1-v*2)+.11*rng()),0x454675,v*v*.77)
    return [r*sin(t),y,r*cos(t),c]
   })
  }
  o.node.userData.water=true
  o.lamp(0,-.072,.558,.319,'#42ffea',.027)
  return o.finish()
 }
 return {frame,tile,falls,motion}
})()
