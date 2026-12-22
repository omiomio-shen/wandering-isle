// A depth-buffered triangle renderer for browsers without a WebGL context.
// Uses exactly the Three.js meshes and cameras that the GPU path uses.
function triangleRenderer(canvas,K){
 const ctx=canvas.getContext('2d'),vp=new K.Matrix4(),mvp=new K.Matrix4()
 const lut=Uint8Array.from({length:2049},(_,i)=>Math.round(255*(i/2048)**.46))
 let w,h,pixels,depth,rgba,still,stillZ,moving=[]
 function resize(width,height){
  if(width===w&&height===h)return
  w=canvas.width=width;h=canvas.height=height
  pixels=ctx.createImageData(w,h);rgba=new Uint32Array(pixels.data.buffer)
  depth=new Float32Array(w*h)
  still=stillZ=null
 }
 const gamma=x=>lut[Math.min(2048,Math.max(0,x*2048|0))]
 function draw(mesh){
  if(!mesh.isMesh)return
  const a=mesh.geometry.attributes,p=a.position.array,n=a.normal.array,rgb=a.color.array
  const m=mvp.multiplyMatrices(vp,mesh.matrixWorld).elements,b=mesh.matrixWorld.elements
  const scale=1/Math.hypot(b[0],b[1],b[2]),lit=!mesh.material.isMeshBasicMaterial
  for(let i=0;i<p.length;i+=9){
   let x=p[i],y=p[i+1],z=p[i+2],d=1/(m[3]*x+m[7]*y+m[11]*z+m[15])
   const ax=(1+(m[0]*x+m[4]*y+m[8]*z+m[12])*d)*w*.5,ay=(1-(m[1]*x+m[5]*y+m[9]*z+m[13])*d)*h*.5,az=(m[2]*x+m[6]*y+m[10]*z+m[14])*d
   x=p[i+3];y=p[i+4];z=p[i+5];d=1/(m[3]*x+m[7]*y+m[11]*z+m[15])
   const bx=(1+(m[0]*x+m[4]*y+m[8]*z+m[12])*d)*w*.5,by=(1-(m[1]*x+m[5]*y+m[9]*z+m[13])*d)*h*.5,bz=(m[2]*x+m[6]*y+m[10]*z+m[14])*d
   x=p[i+6];y=p[i+7];z=p[i+8];d=1/(m[3]*x+m[7]*y+m[11]*z+m[15])
   const cx=(1+(m[0]*x+m[4]*y+m[8]*z+m[12])*d)*w*.5,cy=(1-(m[1]*x+m[5]*y+m[9]*z+m[13])*d)*h*.5,cz=(m[2]*x+m[6]*y+m[10]*z+m[14])*d
   const ux=bx-ax,uy=by-ay,vx=cx-ax,vy=cy-ay,det=ux*vy-vx*uy
   if(det>=-.001)continue
   const x0=Math.max(0,Math.ceil(Math.min(ax,bx,cx)-.5)),x1=Math.min(w-1,Math.max(ax,bx,cx)-.5|0)
   const y0=Math.max(0,Math.ceil(Math.min(ay,by,cy)-.5)),y1=Math.min(h-1,Math.max(ay,by,cy)-.5|0)
   if(x1<x0||y1<y0)continue
   let r=rgb[i],g=rgb[i+1],blue=rgb[i+2]
   if(lit){
    const nx=n[i]+n[i+3]+n[i+6],ny=n[i+1]+n[i+4]+n[i+7],nz=n[i+2]+n[i+5]+n[i+8]
    const s=scale/Math.sqrt(nx*nx+ny*ny+nz*nz)
    const X=(b[0]*nx+b[4]*ny+b[8]*nz)*s,Y=(b[1]*nx+b[5]*ny+b[9]*nz)*s,Z=(b[2]*nx+b[6]*ny+b[10]*nz)*s
    const sun=Math.max(0,-.52*X+.718*Y+.46*Z),rim=Math.max(0,.50*X+.24*Y-.82*Z)
    const shine=.105*rim**6
    r=r*(.41+.21*Y+.83*sun+.34*rim)+shine
    g=g*(.38+.19*Y+.64*sun+.53*rim)+shine
    blue=blue*(.68+.04*Y+.39*sun+.78*rim)+shine
   }
   const color=gamma(r)|(gamma(g)<<8)|(gamma(blue)<<16)|0xff000000
   const ds=vy/det,dt=-uy/det
   for(let row=y0;row<=y1;row++){
    let u=((x0+.5-ax)*vy-(row+.5-ay)*vx)/det,v=((row+.5-ay)*ux-(x0+.5-ax)*uy)/det
    let index=row*w+x0
    for(let col=x0;col<=x1;col++,index++,u+=ds,v+=dt){
     if(u<-.00001||v<-.00001||u+v>1.00001)continue
     const z=az+(bz-az)*u+(cz-az)*v
     if(z<depth[index]){depth[index]=z;rgba[index]=color}
    }
   }
  }
 }
 return {resize,render(scene,camera,changed){
  scene.updateMatrixWorld();camera.updateMatrixWorld()
  vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
  if(camera.isPerspectiveCamera){
   depth.fill(1);rgba.fill(0);scene.traverseVisible(draw)
  }else{
   // An idle board only needs its moving parts redrawn against the cached depth.
   if(changed||!still){
    depth.fill(1);rgba.fill(0);moving=[]
    scene.traverseVisible(mesh=>{
     if(!mesh.isMesh)return
     for(let p=mesh.parent;p;p=p.parent)if(p.userData.motion){moving.push(mesh);return}
     draw(mesh)
    })
    if(!still){still=new Uint32Array(w*h);stillZ=new Float32Array(w*h)}
    still.set(rgba);stillZ.set(depth)
   }else{
    rgba.set(still);depth.set(stillZ)
   }
   for(const mesh of moving)draw(mesh)
  }
  ctx.putImageData(pixels,0,0)
 }}
}
