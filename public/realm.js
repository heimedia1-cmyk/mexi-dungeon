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
 const c=g.mapCanvas.getContext('2d'),b=g.d.biome,m=g.d.map,t=g.d.theme
 const width=W*unit,height=H*unit
 c.fillStyle='#08070a';c.fillRect(0,0,width,height)
 const wall=g.walls,ground=t===4?g.tiles[0]:g.hall
 function facade(x,y,w,h){
  if(wall.naturalWidth)c.drawImage(wall,0,t*wall.height/5,wall.width,wall.height/5,x,y,w,h)
 }
 if(wall.naturalWidth){
  c.globalAlpha=.105
  for(let y=-60;y<height;y+=222)for(let x=0;x<width;x+=580)facade(x,y,580,222)
  c.globalAlpha=1
 }
 c.save();c.beginPath()
 for(let j=0;j<H;j++)for(let i=0;i<W;i++)if(m[j][i])c.rect(i*unit,j*unit,unit,unit)
 c.clip();c.fillStyle=b.floor;c.fillRect(0,0,width,height)
 if(ground.naturalWidth){
  function tile(x,y,w,h){
   if(t===4)c.drawImage(ground,x,y,w,h)
   else {let n=ground.width/2;c.drawImage(ground,t%2*n,Math.floor(t/2)*n,n,n,x,y,w,h)}
  }
  if(g.tiles[0].naturalWidth){
   for(let y=0;y<height;y+=170)for(let x=0;x<width;x+=170)c.drawImage(g.tiles[0],x,y,170,170)
  }
  for(const r of g.d.rooms){
   const variant=(r.x*7+r.y*13+g.floor)%4
   if(variant===0&&g.tiles[0].naturalWidth)continue
   c.save();c.beginPath();c.rect(r.x*unit,r.y*unit,r.w*unit,r.h*unit);c.clip()
   const border=variant===1?unit*1.6:0
   tile(r.x*unit-border,r.y*unit-border,r.w*unit+2*border,r.h*unit+2*border);c.restore()
  }
 }
 c.fillStyle=['#12111a47','#06161248','#1d0c0a42','#0a152968','#180d2145'][t]
 c.fillRect(0,0,width,height);c.restore()
 for(let j=1;j<H-1;j++)for(let i=1;i<W-1;i++){
  if(!m[j][i])continue
  let x=i*unit,y=j*unit
  for(let [dx,dy] of [[0,-1],[0,1],[1,0],[-1,0]])if(!m[j+dy][i+dx]){
   let cx=x+24,cy=y+24,shade=c.createLinearGradient(cx+dx*24,cy+dy*24,cx-dx*22,cy-dy*22)
   shade.addColorStop(0,'#000000df');shade.addColorStop(1,'#0000');c.fillStyle=shade;c.fillRect(x,y,unit,unit)
   if(dy===-1)continue
   c.save();c.translate(cx+dx*24,cy+dy*24);c.rotate(Math.atan2(dy,dx))
   if(g.tiles[1].naturalWidth)c.drawImage(g.tiles[1],0,-24,36,48)
   let bevel=c.createLinearGradient(0,0,36,0)
   bevel.addColorStop(0,'#000000ce');bevel.addColorStop(.14,'#dbc99a35');bevel.addColorStop(.32,'#00000044');bevel.addColorStop(.76,'#06040acf');bevel.addColorStop(1,'#06050afa')
   c.fillStyle=bevel;c.fillRect(0,-24,36,48);c.restore()
  }
 }
 for(let j=1;j<H;j++)for(let i=1;i<W;i++){
  if(!m[j][i]||m[j-1][i])continue
  const start=i
  while(i+1<W&&m[j][i+1]&&!m[j-1][i+1])i++
  let x=start*unit,y=j*unit,w=(i-start+1)*unit,h=120
  for(let u=start;u<=i;u++)for(let dy=2;dy<=3;dy++)if(m[j-dy]?.[u])h=Math.min(h,(dy-1)*unit)
  c.save();c.beginPath();c.rect(x,y-h,w,h);c.clip()
  let count=Math.max(1,Math.round(w/(h*2.7))),span=Math.max(2*h,w/count)
  for(let n=0;n<count;n++)facade(x+n*span-(count*span-w)/2,y-h,span,h)
  let shade=c.createLinearGradient(0,y-h,0,y);shade.addColorStop(0,'#050408f7');shade.addColorStop(.4,'#08070a40');shade.addColorStop(.84,'#160d0912');shade.addColorStop(1,'#040304a1')
  c.fillStyle=shade;c.fillRect(x,y-h,w,h);c.restore()
  if(h>75){
   c.save();c.globalCompositeOperation='screen'
   for(let pos of [.22,.78])light(c,x+w*pos,y-16,99,b.glow+'4b')
   c.restore()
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
 c.save();c.globalCompositeOperation='screen';light(c,p.x,p.y-15,215,'#ffd7af32')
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
  sprite(k,a.x,a.y,[69,73,49,44,87,53][k])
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
