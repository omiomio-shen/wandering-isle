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
  const a=mesh.geometry.attributes,p=a.position.array,rgb=a.color.array
  const m=mvp.multiplyMatrices(vp,mesh.matrixWorld).elements
  for(let i=0;i<p.length;i+=9){
   let x=p[i],y=p[i+1],z=p[i+2],d=1/(m[3]*x+m[7]*y+m[11]*z+m[15])
   const ax=(1+(m[0]*x+m[4]*y+m[8]*z+m[12])*d)*w*.5,ay=(1-(m[1]*x+m[5]*y+m[9]*z+m[13])*d)*h*.5,az=(m[2]*x+m[6]*y+m[10]*z+m[14])*d
   x=p[i+3];y=p[i+4];z=p[i+5];d=1/(m[3]*x+m[7]*y+m[11]*z+m[15])
   const bx=(1+(m[0]*x+m[4]*y+m[8]*z+m[12])*d)*w*.5,by=(1-(m[1]*x+m[5]*y+m[9]*z+m[13])*d)*h*.5,bz=(m[2]*x+m[6]*y+m[10]*z+m[14])*d
   x=p[i+6];y=p[i+7];z=p[i+8];d=1/(m[3]*x+m[7]*y+m[11]*z+m[15])
   const cx=(1+(m[0]*x+m[4]*y+m[8]*z+m[12])*d)*w*.5,cy=(1-(m[1]*x+m[5]*y+m[9]*z+m[13])*d)*h*.5,cz=(m[2]*x+m[6]*y+m[10]*z+m[14])*d
   const ux=bx-ax,uy=by-ay,vx=cx-ax,vy=cy-ay,det=ux*vy-vx*uy
   if(Math.abs(det)<.001)continue
   const x0=Math.max(0,Math.ceil(Math.min(ax,bx,cx)-.5)),x1=Math.min(w-1,Math.max(ax,bx,cx)-.5|0)
   const y0=Math.max(0,Math.ceil(Math.min(ay,by,cy)-.5)),y1=Math.min(h-1,Math.max(ay,by,cy)-.5|0)
   if(x1<x0||y1<y0)continue
   const r=rgb[i],g=rgb[i+1],blue=rgb[i+2]
   const ru=rgb[i+3]-r,gu=rgb[i+4]-g,bu=rgb[i+5]-blue
   const rv=rgb[i+6]-r,gv=rgb[i+7]-g,bv=rgb[i+8]-blue
   const ds=vy/det,dt=-uy/det
   for(let row=y0;row<=y1;row++){
    let u=((x0+.5-ax)*vy-(row+.5-ay)*vx)/det,v=((row+.5-ay)*ux-(x0+.5-ax)*uy)/det
    let index=row*w+x0
    for(let col=x0;col<=x1;col++,index++,u+=ds,v+=dt){
     if(u<-.00001||v<-.00001||u+v>1.00001)continue
     const z=az+(bz-az)*u+(cz-az)*v
     if(z<depth[index]){depth[index]=z;rgba[index]=gamma(r+ru*u+rv*v)|(gamma(g+gu*u+gv*v)<<8)|(gamma(blue+bu*u+bv*v)<<16)|0xff000000}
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
