const TAU=Math.PI*2
const range=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
export function initRealm(g){
 g.magic=[];g.pending=[];g.ward=0;g.surge=0;g.shake=0
 for(const key of ['hall','walls','fx']){
  const im=g[key]=new Image()
  im.onload=()=>{g.mapDirty=true}
  im.src=key+'.webp'
 }
 const room=g.d.rooms.filter(r=>Math.hypot((r.cx+.5)*48-g.player.x,(r.cy+.5)*48-g.player.y)>240&&!g.d.seals.some(s=>s.x===(r.cx+.5)*48&&s.y===(r.cy+.5)*48)&&g.d.exit.x!==(r.cx+.5)*48)
 if(room.length){
  const r=room[(g.run.seed>>>0)%room.length]
  g.shrine={x:(r.cx+.5)*48,y:(r.cy+.5)*48,type:(g.run.seed>>>0)%3}
 }
}
function fx(g,k,o,size,duration=.75,delay=0,to=null){
 g.magic.push({k,x:o.x,y:o.y,age:-delay,duration,size,to})
}
export function signature(g,id,list){
 const k={wanderer:0,thunder:4,fire:2,frost:3,shadow:5,holy:6}[id]
 fx(g,k===4?6:k,g.player,k===0?265:165)
 if(k===2||k===3)for(let i=0;i<10;i++){
  const a=i*TAU/10
  fx(g,k,{x:g.player.x+Math.cos(a)*126,y:g.player.y+Math.sin(a)*126},108,.65,i*.025)
 }
 if(k===4)for(const e of list.slice(0,5))fx(g,4,e,170,.45)
 g.shake=.16
}
export function cast(g,spell,near){
 const p=g.player,id=spell.id,origin={x:p.x,y:p.y}
 const targets=near.filter(e=>range(e,p)<({whirl:146,quake:228,nova:278,chain:264,meteor:270,ice:255}[id]||215)&&g.sight(p,e))
 const impact=(e,scale,stun=.6)=>{
  if(e.hp<=0)return
  const shatter=e.frozen>0&&['whirl','quake','nova'].includes(id)
  if(shatter){e.frozen=0;fx(g,3,e,105);g.cb.toast('Jégtörés • +65% sebzés')}
  g.hit(e,g.damage*scale*(shatter?1.65:1),stun)
  g.burst(e.x,e.y,spell.color,10,95)
 }
 const later=(delay,fn)=>g.pending.push({delay,fn})
 g.cb.toast(spell.name+'!')
 if(id==='renew'){p.hp=Math.min(g.maxHp,p.hp+g.maxHp*.30);fx(g,1,p,155,1);return}
 if(id==='shield'){p.inv=Math.max(p.inv,4);g.ward=4;return}
 if(id==='meteor'){
  const sites=targets.slice(0,4).map(e=>({x:e.x,y:e.y}))
  if(!sites.length)sites.push({x:p.x+90*Math.cos(p.angle),y:p.y+90*Math.sin(p.angle)})
  const struck=new Set()
  sites.forEach((site,i)=>{
   const delay=.46+i*.13
   fx(g,6,site,125,delay);fx(g,9,site,105,.45,delay-.45)
   later(delay,()=>{fx(g,2,site,178);g.shake=.22
    for(const e of g.enemies)if(e.hp>0&&range(site,e)<100&&!struck.has(e)&&g.sight(site,e)){
     struck.add(e);e.burn=3;impact(e,2.7)
    }
   })
  });return
 }
 if(id==='chain'){
  let from=origin,pool=g.enemies.filter(e=>e.hp>0)
  for(let i=0;i<6;i++){
   const e=pool.filter(x=>range(from,x)<(i?170:264)&&g.sight(from,x)).sort((a,b)=>range(a,from)-range(b,from))[0]
   if(!e)break
   const a=from
   later(i*.085,()=>{g.effects.push({kind:'bolt',x:a.x,y:a.y-22,tx:e.x,ty:e.y-22,color:spell.color,life:.27,max:.27});fx(g,4,e,132,.35);impact(e,2.8-i*.15,1)})
   pool=pool.filter(x=>x!==e);from=e
  }
  fx(g,4,origin,98,.32);return
 }
 if(id==='ice'){
  fx(g,3,origin,82)
  for(const e of targets){
   const dur=range(p,e)/620
   fx(g,10,origin,43,dur||.01,0,e)
   later(dur,()=>{fx(g,3,e,110);e.frozen=3;impact(e,1.9,3)})
  }return
 }
 if(id==='drain'){
  fx(g,5,p,180)
  for(const e of targets){
   impact(e,2.2);fx(g,11,e,52,.42,0,p)
   later(.42,()=>{p.hp=Math.min(g.maxHp,p.hp+8)})
  }return
 }
 const k={whirl:0,quake:7,nova:8}[id]
 fx(g,k,p,id==='whirl'?284:210)
 if(id==='quake')g.shake=.34
 for(const e of targets){
  const delay=range(p,e)/850
  later(delay,()=>{
   if(id==='whirl'){const a=Math.atan2(e.y-origin.y,e.x-origin.x);g.move(e,Math.cos(a)*25,Math.sin(a)*25,10)}
   else fx(g,k,e,100)
   impact(e,{whirl:1.8,quake:2.5,nova:3.3}[id],id==='quake'?2.2:.9)
  })
 }
}
export function advance(g,dt){
 for(const f of g.magic)f.age+=dt
 g.magic=g.magic.filter(f=>f.age<f.duration)
 g.pending=g.pending.filter(a=>{a.delay-=dt;if(a.delay>0)return true;a.fn();return false})
 for(const e of g.enemies)if(e.frozen>0)e.frozen-=dt
 for(const name of ['ward','surge','shake'])g[name]=Math.max(0,g[name]-dt)
 const a=g.shrine,p=g.player
 if(a&&range(a,p)<46){
  if(a.type===0){g.surge=24;fx(g,4,p,170)}
  if(a.type===1){p.hp=g.maxHp;g.ward=6;p.inv=6;fx(g,1,p,150)}
  if(a.type===2){g.mana=100;Object.keys(g.cd).forEach(k=>g.cd[k]=0);fx(g,5,p,150)}
  g.cb.toast(['Viharoltár • 24 mp-ig +50% sebzés','Őrzőoltár • teljes élet és 6 mp védelem','Időoltár • teljes mana és azonnali újratöltés'][a.type]);g.shrine=null
 }
}
export function paintMagic(g,c,t,ground=false){
 const atlas=g.fx,p=g.player
 if(!atlas.naturalWidth)return
 c.save();c.globalCompositeOperation='lighter'
 function draw(k,x,y,w,h,alpha,angle=0){
  c.save();c.translate(x,y);c.rotate(angle);c.globalAlpha=Math.max(0,Math.min(.72,alpha*(k===3?.5:.8)))
  let n=atlas.width/3
  c.drawImage(atlas,k%3*n,Math.floor(k/3)*n,n,n,-w/2,-h/2,w,h);c.restore()
 }
 if(ground&&g.shrine){
  const a=g.shrine;draw(6,a.x,a.y,100,100,.9,t*.5);draw([4,1,5][a.type],a.x,a.y-40,62,99,.82)
 }
 if(ground&&g.ward>0)draw(6,p.x,p.y-25,123,136,.75,t)
 if(ground&&g.surge>0)draw(0,p.x,p.y,110,92,.7,t*2)
 for(const f of g.magic){
  if(f.age<0||ground!==[0,3,5,6,7,8].includes(f.k))continue
  let u=f.age/f.duration,a=Math.min(1,u*10+.2,(1-u)*2),w=f.size*(.6+.55*Math.sin(u*2.2)),x=f.x,y=f.y
  if(f.k===9){draw(2,x+125*(1-u),y-335*(1-u),72,109,1,.38);continue}
  if(f.to){draw(f.k===10?3:5,x+(f.to.x-x)*u,y+(f.to.y-y)*u-28-42*Math.sin(Math.PI*u),w,w,1,t*5);continue}
  if(f.k===4)draw(4,x,y-w*.62,w,w*1.6,a)
  else if([1,2,3].includes(f.k))draw(f.k,x,y-w*.38,w,w*1.22,a)
  else draw(f.k,x,y,w,w,a,f.k===0?u*5:f.k===5?-u*3:u*.45)
 }
 c.restore()
}

export function weather(g,c,t){
 const w=g.sw,h=g.sh,theme=g.d.theme
 c.save()
 const colors=['#ffda88','#b6fa80','#ff7b32','#dfedff','#e89cff']
 c.fillStyle=colors[theme]
 const amount=Math.min(96,Math.floor(w*h/7800))
 for(let i=1;i<=amount;i++){
  const drift=[-8,20,-52,65,-20][theme]*(.5+i%13/10)
  const x=((i*397.8+Math.sin(i+t*.8)*18+t*9-g.cam.x*.12)%w+w)%w
  const y=((i*151.3+t*drift-g.cam.y*.12)%h+h)%h
  c.globalAlpha=(.28+.23*Math.sin(i+t*2))*(theme===0?.6:1)
  c.fillRect(x,y,1+i%3,theme===2?4:1+i%2)
 }
 c.restore()
}
