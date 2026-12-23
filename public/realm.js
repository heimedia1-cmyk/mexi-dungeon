import {TILE,W,H,distances,walkable} from './dungeon.js'
const unit=TILE
export const tilt=.79
export function point(g,e){
 const r=g.canvas.getBoundingClientRect()
 return {x:g.cam.x+(e.clientX-r.left-g.sw/2)/g.zoom,y:g.cam.y+(e.clientY-r.top-g.sh/2)/(g.zoom*tilt)}
}
export function route(g,to){
 const start=g.player, field=distances(g.d.map,start.x,start.y)
 let best=Infinity,index=-1
 for(let k=0;k<field.length;k++){
  if(field[k]<0)continue
  const d=Math.hypot((k%W+.5)*unit-to.x,(Math.floor(k/W)+.5)*unit-to.y)
  if(d<best){best=d;index=k}
 }
 if(index<0||best>100)return []
 let path=[]
 while(field[index]>0){
  path.push({x:(index%W+.5)*unit,y:(Math.floor(index/W)+.5)*unit})
  index=[index+1,index-1,index+W,index-W].find(i=>field[i]===field[index]-1)
 }
 path.reverse()
 if(walkable(g.d.map,to.x,to.y,14))path.push(to)
 return path
}
export function control(g,on){
 const canvas=g.canvas
 on(canvas,'contextmenu',e=>e.preventDefault())
 function select(e){
  const pos=point(g,e)
  const target=g.enemies.filter(a=>a.hp>0&&Math.hypot(a.x-pos.x,a.y-a.r-pos.y)<a.r*1.65+10).sort((a,b)=>b.y-a.y)[0]
  g.focus=target;g.path=route(g,target||pos);g.repath=0
 }
 on(canvas,'pointerdown',e=>{
  if(g.paused)return
  e.preventDefault();g.aim(e)
  if(e.button===2){g.act('spin');return}
  if(e.shiftKey){g.held=true;g.attackPointer=e.pointerId;g.act('attack');return}
  if(e.button!==0)return
  g.travel=e.pointerId;canvas.setPointerCapture(e.pointerId);select(e)
 })
 on(canvas,'pointermove',e=>{
  if(e.pointerType==='mouse')g.aim(e)
  if(!g.paused&&g.travel===e.pointerId&&performance.now()>(g.nextSelect||0)){select(e);g.nextSelect=performance.now()+75}
 })
 const stop=e=>{if(g.travel===e.pointerId)g.travel=null;if(g.attackPointer===e.pointerId)g.held=false}
 on(window,'pointerup',stop);on(window,'pointercancel',stop)
 on(window,'blur',()=>{g.travel=null;g.focus=null;g.path=[];if(!g.paused)g.cb.pause()})
}
export function steer(g,x,y,dt){
 let p=g.player,a=g.focus
 if(Math.hypot(x,y)>.08||g.dashLeft>0){g.focus=null;g.path=[];return [x,y]}
 if(a){
  if(a.hp<=0){g.focus=null;g.path=[]}
  else if(Math.hypot(a.x-p.x,a.y-p.y)<82&&g.sight(p,a)){g.path=[];g.act('attack');return [0,0]}
  else if((g.repath-=dt)<=0){g.path=route(g,a);g.repath=.23}
 }
 while(g.path?.length){
  let q=g.path[0],dx=q.x-p.x,dy=q.y-p.y,d=Math.hypot(dx,dy)
  if(d>7)return [dx/d,dy/d]
  g.path.shift()
 }
 return [x,y]
}
export function masonry(g){
 const c=g.mapCanvas.getContext('2d'),b=g.d.biome,m=g.d.map
 c.fillStyle='#080709';c.fillRect(0,0,W*unit,H*unit)
 for(let j=0;j<H;j++)for(let i=0;i<W;i++){
  const x=i*unit,y=j*unit,h=((i*73856093)^(j*19349663)^g.run.seed)>>>0
  if(m[j][i]){
   c.fillStyle=b.floor;c.fillRect(x,y,unit,unit)
   const tex=g.tiles[0]
   if(tex.naturalWidth){
    const n=4,s=tex.width/n
    c.drawImage(tex,(i%n)*s,(j%n)*s,s,s,x,y,unit,unit)
   }
   c.fillStyle=b.floor+'46';c.fillRect(x,y,unit,unit)
   c.fillStyle='#080410'+(24+h%20).toString(16);c.fillRect(x,y,unit,unit)
   for(let [dx,dy] of [[0,-1],[0,1],[1,0],[-1,0]])if(!m[j+dy]?.[i+dx]){
    let cx=x+24,cy=y+24,shade=c.createLinearGradient(cx+dx*24,cy+dy*24,cx-dx*14,cy-dy*14)
    shade.addColorStop(0,'#000000d6');shade.addColorStop(1,'#0000');c.fillStyle=shade;c.fillRect(x,y,unit,unit)
   }
  }else if(m[j+1]?.[i]||m[j-1]?.[i]||m[j]?.[i+1]||m[j]?.[i-1]){
   const north=m[j+1]?.[i],height=north?46:17
   c.fillStyle=b.stone;c.fillRect(x,y,unit,unit)
   if(g.tiles[1].naturalWidth)c.drawImage(g.tiles[1],x,y,unit,unit)
   const grad=c.createLinearGradient(0,y,0,y+48)
   grad.addColorStop(0,'#05050ad9');grad.addColorStop(.42,north?'#1e181317':'#060507a8');grad.addColorStop(1,'#060307bf')
   c.fillStyle=grad;c.fillRect(x,y,unit,unit)
   c.fillStyle='#09090b99';c.fillRect(x,y,unit,48-height)
   c.fillStyle=b.edge;c.fillRect(x,y+48-height,unit,2)
   if(north&&i%3===0){c.fillStyle='#110e0db0';c.fillRect(x+12,y,24,48);c.fillStyle=b.edge;c.fillRect(x+15,y,3,44);c.fillRect(x+10,y+39,27,5)}
  }
 }
 g.mapDirty=false
}
function light(c,x,y,r,color){
 const grd=c.createRadialGradient(x,y,0,x,y,r)
 grd.addColorStop(0,color);grd.addColorStop(1,'#0000');c.fillStyle=grd;c.fillRect(x-r,y-r,r*2,r*2)
}
export function scenery(g,c,t){
 const p=g.player,img=g.decor
 c.save();c.globalCompositeOperation='screen';light(c,p.x,p.y-15,240,'#ffc07c34')
 for(const a of g.d.props)if(a.type===0)light(c,a.x,a.y-30,138+9*Math.sin(t*7+a.x),'#ff85297d')
 c.restore()
 const sprite=(k,x,y,size)=>{
  if(!img.naturalWidth)return
  const n=img.width/3
  c.drawImage(img,k%3*n,Math.floor(k/3)*n,n,n,x-size/2,y-size*1.16,size,size/tilt)
 }
 for(const a of g.d.props){
  if(Math.abs(a.x-g.cam.x)>g.sw/g.zoom/2+120||Math.abs(a.y-g.cam.y)>g.sh/g.zoom/tilt/2+120)continue
  const k=a.type===0?0:1+Math.floor(a.x/48+a.y/48)%5
  c.fillStyle='#04020780';c.beginPath();c.ellipse(a.x,a.y,19,9,0,0,7);c.fill()
  sprite(k,a.x,a.y,[57,52,39,39,68,46][k])
  if(!a.type)for(let i=0;i<5;i++){
   let f=(t*26+i*7+a.x)%35
   c.fillStyle='#ffc770';c.fillRect(a.x+Math.sin(i+t+f*.08)*6,a.y-41-f,1.6,2)
  }
 }
 const gate=g.d.exit,open=g.kills===g.initial&&g.d.seals.every(a=>a.taken)
 sprite(open?6:7,gate.x,gate.y+17,99)
 if(g.path?.length&&!g.focus){
  let q=g.path.at(-1);c.strokeStyle='#ffde9a';c.beginPath();c.arc(q.x,q.y,10+Math.sin(t*7)*2,0,7);c.stroke()
 }
 if(g.focus?.hp>0){c.strokeStyle='#ff7652';c.beginPath();c.arc(g.focus.x,g.focus.y,g.focus.r+6,0,7);c.stroke()}
}
