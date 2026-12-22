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
 // Draw a folded leaf as two facets meeting along its midrib.
 function leaf(o,x,y,z,a,length,rise,width,base,tip,bend=.01){
  const dx=sin(a)*length,dz=cos(a)*length,wx=cos(a)*width,wz=-sin(a)*width
  const start=[x,y,z,base],end=[x+dx,y+rise,z+dz,tip]
  const midX=x+dx*.46,midY=y+rise*.57+bend,midZ=z+dz*.46
  const middle=[midX,midY+width*.58,midZ,mix(base,tip,.7)]
  const l=[midX-wx,midY,midZ-wz,mix(base,tip,.29)],r=[midX+wx,midY,midZ+wz,mix(base,tip,.46)]
  o.tri(start,l,middle);o.tri(middle,l,end)
  o.tri(start,middle,r);o.tri(middle,end,r)
 }
 function boulder(o,x,y,z,r,h,seed,col){
  const a=seed*tau
  const point=(i,t)=>{
   const theta=a+i*tau/7
   const width=r*(.83+.14*sin(3*theta+2*a))*(t?.69:1)
   return [x+width*sin(theta),y+h*(t?.78+.22*sin(theta*2+a):-.18),z+width*cos(theta),
    scale(rgb(col),(.74-.25*sin(theta)+.12*sin(theta*3))*(t?1:.27))]
  }
  const apex=[x+.23*r,y+h,z-.16*r,scale(rgb(col),1.3)]
  for(let i=0;i<7;i++){
   const p=point(i,0),s=point(i+1,0),b=point(i,1),c=point(i+1,1)
   o.tri(p,s,b);o.tri(b,s,c);o.tri(b,c,apex)
  }
 }
 // An open edge tapers to a suspended cliff. Joined edges stay aligned with
 // the hex grid and expose a narrow seam so individual plots are readable.
 function foundation(o,t,rng,F){
  const wet=t.kind===4,hill=t.kind===6,empty=t.id==null,mask=F.coast??63
  const exposed=j=>!!(mask&(1<<((j+6)%6)))
  const ridge=wet?0x44e3dc:hill?0xe7a363:0x9b81da
  const moss=wet?0x18a6b0:hill?0x935143:0x336686
  const deep=wet?0x124276:hill?0x592e4f:0x302351
  const phase=rng()*tau,grain=rng()*tau,depth=.58+rng()*.29
  const along=(u,r)=>{
   const j=Math.floor(u),v=u-j,a=j*pi/3,b=a+pi/3
   return [(sin(a)*(1-v)+sin(b)*v)*r,(cos(a)*(1-v)+cos(b)*v)*r]
  }
  const edgeShape=u=>{
   const side=Math.floor(u),s=u-side
   if(!exposed(side))return .573
   const noise=.036*sin(11*u+phase)+.023*sin(19*u+grain)+.018*cos(28*u+phase)
   const end=exposed(side-1)&&s<.22?.22-s:exposed(side+1)&&s>.78?s-.78:0
   return .573+(.022+noise)*sin(pi*s)-end*.158
  }
  const shore=(u,v)=>along(u,v*edgeShape(u))
  function turf(u,v){
   const [x,z]=shore(u,v)
   const ripples=sin(23*x+cos(24*z)+phase)+sin(32*z+grain+sin(15*x))
   const crinkle=.5+.21*sin(x*18+grain)*cos(z*11)+.11*ripples
   const out=exposed(Math.floor(u))
   const lit=.55-.23*x-.11*z+.18*crinkle
   const lo=wet?0x087392:hill?0xa75945:0x665194
   const c=mix(lo,ridge,lit+(wet?.22:.096)*ripples)
   const merged=mix(c,moss,(out||wet?.9:.35)*max(0,(v-.58)*2.65)+crinkle*.12)
   const shade=empty?.88+.12*crinkle:min(1,.12+4.5*((x-.069)**2+(z+.058)**2))
   const y=wet?.002:.005+.024*crinkle*v*v+(out?.019:0)*v**5
   return [x,y,z,scale(merged,shade*(.78+.27*rng()))]
  }
  o.grid(72,15,(u,v)=>turf(u*6,v))
  const levels=[1,.995,1.015,1,.965,.855,.695,.49,.29,.035]
  const tones=[moss,0x407f80,0x2e4f60,0x202039,0x52446f,0x302544,0x48366a,0x241e42,0x484078,0x28223f]
  o.grid(72,9,(u,v,i,j)=>{
   const s=u*6,A=u*tau,edge=edgeShape(s)
   const fracture=.11*cos(A*9+grain)+.076*sin(A*17+phase)+.055*cos(A*22)
   const [x,z]=along(s,edge*(levels[j]+fracture*sin(v*pi)))
   const drop=[0,.037,.074,.132,.16,.19,.25,.4,.57,1][j]
   const h=j?-drop*depth*(.96+.24*sin(A*5+phase))+.014*cos(A*7):turf(s,1)[1]
   const tint=scale(rgb(tones[j]),(.57-.25*sin(A)+rng()*.43)*(j===4?1.31:1))
   return [x,h,z,tint]
  })
  // A surveyed rim appears only on selected land or a prospective build site.
  if(!F.hero)o.grid(72,1,(u,v)=>{
   const radius=.971+.014*v
   const [x,y,z]=turf(u*6,radius)
   return [x,y+.012,z,mix(0xc29ac7,0x56567e,v)]
  })
  if(!F.hero&&!F.pod){
   const rim=make(o)
   rim.grid(72,1,(u,v)=>{
    const [x,y,z]=turf(u*6,.907+.036*v)
    return [x,y+.018,z,0xffffff]
   })
   const rimNode=rim.finish(),mesh=rimNode.children[0]
   mesh.material=surface.clone();mesh.material.userData.private=true
   o.node.userData.rim=mesh
   mesh.visible=false
  }
  // Low blossoms are clustered along the fringes, keeping plot centers open.
  if(!wet)for(let j=0;j<17;j++){
   const u=rng()*6,v=.57+rng()*.34,[x,y,z]=turf(u,v),theta=rng()*tau
   for(let i=0;i<12;i++){
    const d=rng()*.072,a=theta+i*2.4,h=.01+.019*rng()
    leaf(o,x+d*cos(a),y+.002,z+d*sin(a),a,.02,h,.008,deep,
      hill?mix(0xa14e3f,0xfabe5d,rng()):mix(0x6b448c,0xd2b0ff,rng()**2))
   }
  }
  for(let side=0;side<6;side++){
   const outside=exposed(side)
   const H=outside?1:.49
   if(outside){
    for(let j=0;j<6;j++){
     const u=side+(j+.51)/6,[x,z]=shore(u,.81+rng()*.119)
     const r=.052+rng()*.069,L=.26+rng()*.43,hue=rng()
     const taper=[1,1.16,.9,.75,.26,.01]
     // Strata on the exposed face. Angled fissures and a different taper per shard.
     o.grid(6,5,(p,v,k,l)=>{
      const a=p*tau+hue*6,R=r*taper[l]*(.90+.12*sin(3*a+l))
      const shade=(.5+.42*cos(a+.64)+.15*rng())*(.9+.5*hue)
      const color=mix([0x2d545a,0x405875,0x47407e,0x252141,0x413879,0x232143][l],0x246780,hue*.29)
      return [x*(1-.23*v*v)+R*sin(a),-.026-L*v*(.9+.14*sin(2*a+hue)),z*(1-.15*v)+R*cos(a),scale(color,shade)]
     })
     if(j%2===0){
      const h=-.13-rng()*.27
      jewel(o,x*.93,h,z*.93,.026+rng()*.034,-.102-rng()*.18,j?0x6070db:0x56d4e6,(rng()-.5)*.48)
     }
    }
    for(let j=0;j<(F.pod?4:8);j++){
     const u=side+rng(),[x,z]=shore(u,1.025),L=.106+.429*rng()**2
     const lean=.026*sin(u*6),vine=[]
     for(let k=0;k<=5;k++){
      const v=k/5,R=1+.046*sin(v*pi)
      const X=R*x+lean*v,Y=.027-L*v,Z=z*R+.016*sin(5*v+u*9)
      vine.push([X,Y,Z,.011-.01*v,k>3?0x48cbb1:0x14494e])
      if(k!==5)leaf(o,X,Y,Z,u*pi/3+(k%2?1:-1),.035,-.039,.012,0x18395b,k%2?0x5bd7c5:0x2f927e)
     }
     tube(o,vine,0x228571,4)
     if(j%4===0){
      const [vx,vy,vz]=vine[4]
      jewel(o,vx,vy,vz,.011,-.045,0x62fff9)
      o.lamp(vx,vy-.027,vz,.092,'#51fffb',.017)
     }
    }
   }
   for(let j=0;j<(outside?12:4);j++){
    const u=side+rng(),f=outside?.86+.14*rng():.84+.098*rng(),[x,y,z]=turf(u,f)
    const stone=wet?0x335e85:hill?0x774356:0x424577
    const Hs=H*(.45+rng()*.67)
    boulder(o,x,y-.014,z,.062*Hs,.028*Hs+.022,rng(),stone)
    if(!wet||outside)for(let k=0;k<9;k++){
     const a=k*2.4+j+phase,sz=Hs*(.035+.061*rng())
     const tint=hill?mix(0xad4250,0xffb84a,rng()):mix(0x047160,0x5be3b4,rng()**1.8)
     leaf(o,x,y,z,a,sz,sz*(.22+rng()*.83),sz*.22,0x102b45,tint,.024)
    }
    if(j%5===0){
     const c=hill?0xffbd67:j===0?0x82fff1:0xc494ff
     for(let k=0;k<7;k++){
      const a=k*tau/7
      leaf(o,x,y+Hs*.058,z,a,Hs*.04,Hs*.034,.012,0x684fbb,c)
     }
     if(outside)o.lamp(x,y+.083,z,.101,hill?'#ffa843':j===0?'#55f3fa':'#b372ff',.014)
    }
   }
  }
  if(t.up)lathe(o,0,0,0,[[.35,.007,deep],[.34,.048,gold],[.34,.059,cream],[.3,.063,deep],[0,.063,deep]])
 }
 // Flowering sky willows. Four spreading boughs and a taller crown carry
 // folded leaves and descending sprays. Grow each from the tile's own seed.
 function tree(o,rng,bloom,ancient,small=false){
  const bark=0xa56970,vein=0xffcc84
  const style=rng(),violet=style<.46
  const low=ancient?0x003c58:violet?0x391a72:0x582060
  const mid=ancient?0x00c3be:violet?0x7228bd:0xba1e89
  const high=ancient?0xc8fff5:violet?0xf386ff:0xff81ab
  const mist=ancient?0x81fff2:violet?0xffc5ef:0xffcfac
  const phase=rng()*tau,turn=cos(phase)>.15?1:-1
  const bole=[
   [-.018,0,.01,.119],[-.057,.079,0,.081],[-.064,.129,-.01,.067],
   [-.032,.207,-.018,.051],[.037,.272,-.015,.048],[.069,.343,.013,.038],
   [.054,.401,.016,.03],[.002,.472,-.016,.021],[-.082,.56,-.032,.012],[-.106,.65,-.02,.003]
  ].map(([x,y,z,r])=>[x*turn,y,z,r])
  tube(o,bole,0x9b5974,10)
  for(let i=0;i<6;i++){
   const A=i*tau/6+phase,root=[],ridge=[]
   for(let j=0;j<3;j++){
    const a=A+.47*j,R=[.275,.19,.125][j]
    root.push([sin(a)*R,[.009,.027,.066][j],cos(a)*R,[.003,.017,.029][j]])
   }
   for(let j=1;j<8;j++){
    const a=A+.93+j*.69,[x,y,z,r]=bole[j]
    root.push([x+sin(a)*r*.72,y,z+cos(a)*r*.72,r*.49,j<2?0x774556:0xb27973])
    ridge.push([x+sin(a)*r*1.12,y,z+cos(a)*r*1.12,.0045*(1-j*.11),i%2?vein:0xbe8196])
   }
   tube(o,root,bark,6);tube(o,ridge,vein,4)
  }
  const arms=small?4:5
  for(let j=0;j<arms;j++){
   const top=j===arms-1,a=j*2.397+phase
   const d=top?.093:.322-.012*j+rng()*.045
   const X=sin(a)*d,Z=cos(a)*d,H=top?.758+rng()*.061:.481+.044*j+.054*rng()
   const n=j<2?3:j<4?5:6,[sx,sy,sz]=bole[n]
   const w=top?.208:.113+rng()*.053
   const bough=[[sx,sy,sz,.032],[sx*.67+X*.28,sy+.065,Z*.29,.026],
    [X*.66,H-.138,Z*.63,.018],[X*.86,H-.101,Z*.9,.016],[X,H-.053,Z,.011],[X,H,.002+Z,.005]]
   tube(o,bough,0xba827b,7)
   for(const dir of [-1,1]){
    const u=a+dir*1.13
    tube(o,[[X*.66,H-.138,Z*.63,.015],[X*.84+w*.4*sin(u),H-.085,Z*.8+w*.4*cos(u),.009],
     [X+w*.75*sin(u),H-.012,Z+w*.75*cos(u),.002]],bark,5)
   }
   // Each bough forms a fan, with a dark underlayer and a luminous crown.
   const leafCount=small?37:114
   for(let k=0;k<leafCount;k++){
    const t=k*2.39996+a,dist=sqrt(k/leafCount),r=w*dist*(.85+.18*rng())
    const x=X+r*sin(t),z=Z+r*cos(t)
    const y=H+.032-.071*dist*dist+.032*rng()+.015*sin(t*3+j)
    const key=.28-.27*sin(t)*dist+.22*rng()+.11*sin(phase+j)
    const hue=mix(mid,high,key+.21-.68*dist)
    const litTip=mix(hue,mist,.26*rng()**3)
    const length=.041+.051*rng()
    leaf(o,x,y-.041,z,t+.59,length,.029-.076*dist,.032,low,mix(low,hue,.55),.024)
    leaf(o,x,y,z,t-.27,length,.064-.092*dist,.024+rng()*.017,mix(low,mid,.19),litTip,.024)
    if(k%3===0)leaf(o,x,y+.021,z,t+.88,length*.69,.055-.04*dist,.014,hue,mix(high,mist,rng()*.66),.017)
   }
   // Curtains of wisteria, tapering into threads of living light.
   const sprays=small?6:18
   for(let k=0;k<sprays;k++){
    const t=k*tau/sprays+j+rng()*.08,r=w*(.73+rng()*.37)
    const x=X+sin(t)*r,z=Z+cos(t)*r,y=H-.012
    const L=.086+rng()**1.95*(top?.214:.311),reach=.042+.029*rng()
    const tint=mix(mid,high,.26+rng()*.54)
    let last
    const N=small?4:8
    for(let m=0;m<=N;m++){
     const f=m/N,R=reach*(1-(1-f)**3)
     const u=x+sin(t)*R+.016*sin(f*4+k),v=y-L*f,b=z+cos(t)*R+.012*sin(f*5+j)
     const color=mix(mix(low,tint,.38+f*.64),mist,max(0,f-.39)**2*2.7)
     const p=[u,v,b,color]
     if(m){
      const s=.012*(1-f)+.0026
      o.tri(last,[last[0]+s,last[1],last[2]+.004,color],p)
      o.tri(last,[last[0]-.004,last[1],last[2]+s,color],p)
      const l=.028*(1-f)+.008
      leaf(o,u,v,b,t+(m%2?1:-1)*.94,l,-l*1.13,l*.53,mix(low,tint,.66),color,.004)
     }
     last=p
    }
    if(k%4===0){
     const [u,v,b]=last
     jewel(o,u,v,b,.007,-.021,mist)
     if(!small&&k%8===0)o.lamp(u,v-.014,b,.112,ancient?'#5effeb':'#ff8de4',.015)
    }
   }
   if(!small){
    o.lamp(X,H+.043,Z,.169,ancient?'#52fff0':violet?'#ce58ff':'#fe4d9a',0)
    if(bloom)o.lamp(X-.021,H+.09,Z,.127,'#ffca79',.037)
   }
  }
  // Ripples of fallen petals and a pool of reflected light under the canopy.
  for(let i=0;i<82;i++){
   const a=rng()*tau,d=.08+rng()*.318,x=d*sin(a),z=d*cos(a)
   leaf(o,x,.014,z,a+.91,.016+rng()*.023,.002,.009,mid,mix(mist,high,rng()),.003)
  }
  if(!small){
   o.node.userData.fireflies=phase
   o.lamp(0,.098,0,.29,ancient?'#77fff0':'#fd78e4',0)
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
 function peaks(o,rng){
  for(const [x,z,r,h] of [[-.194,.035,.142,.317],[.06,-.08,.221,.545],[.217,.115,.14,.242],[.002,.18,.108,.165]]){
   const phase=rng()*tau
   const profile=[1,.971,.775,.736,.51,.336,.17,0]
   o.grid(16,7,(u,v,k,j)=>{
    const a=u*tau
    const rock=sin(5*a+phase)*.13+sin(7*a+6.4)*.09
    const R=r*profile[j]*(1+rock)
    const ice=j===6||j===7||j===5&&rock<.01
    const stone=mix(0x55344a,0xef9761,.32+.28*v-.26*sin(a)+rock)
    const tint=ice?mix(0x99a6d2,0xffefc5,.69-.29*sin(a)+rock):stone
    return [x+R*sin(a)+.049*v,h*v*(1+.43*rock*(1-v*v)),z+R*cos(a),tint]
   })
  }
 }
 function tile(t,seed,F={}){
  const o=make(),rng=Game.random(seed*341+712)
  foundation(o,t,rng,F)
  // Shoreline changes must not regrow or turn existing trees.
  const flora=Game.random(seed*347+183)
  const size=t.id===2?(F.hero?1.13:.863):F.hero?1.13:1
  const a=make(o,0,t.up?.065:.008,0,(t.up?1.09:1)*(F.crown?1.13:1)*size,flora()*.68-.34)
  switch(t.id){
   case 0:observatory(a);break
   case 1:home(a);if(F.pair){const m=make(a,.234,0,.21,.49);home(m);m.finish()}break
   case 2:tree(a,flora,F.bloom,F.crown==='tree')
    if(F.grove){const m=make(a,.282,0,.208,.349);tree(m,flora,false,false,true);m.finish()}break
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
   case 6:peaks(a,flora);break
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
