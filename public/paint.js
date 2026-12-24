'use strict';
const byId=id=>document.getElementById(id);
const art={};
function texture(key){
  if(art[key])return art[key];
  const img=new Image();img.src='art/'+key+'.webp';art[key]=img;return img;
}
['cover','heroes','items','arena0','fiends','props','bosses','treats'].forEach(texture);
const board=byId('board'),ctx=board.getContext('2d',{alpha:true});
// Az új tárgyak eltérő méretű keretei az atlaszon, pixelben.
const cuts=[[12,19,397,360],[458,34,342,334],[840,23,395,349],
 [6,440,416,330],[472,377,296,418],[810,417,433,350],
 [14,784,397,453],[421,825,402,371],[835,795,405,429]];
const grids={extra:[4,4],items:[4,4],fiends:[4,4],heroes:[4,4],props:[4,3],bosses:[3,2]};
const ready=im=>im&&im.complete&&im.naturalWidth;
function resizeBoard(){
  const target=clamp(Math.round(board.clientWidth*Math.min(devicePixelRatio,1.8)),880,stage.classList.contains('touch')?1440:1800);
  if(board.width!==target){board.width=target;board.height=Math.round(target*9/16);ctx.setTransform(board.width/1280,0,0,board.height/720,0,0)}
}
function drawSprite(key,i,x,y,w,h=w,flip=false,turn=0){
  if(key==='heroes'&&i>=16){key='extra';i-=16}
  const img=art[key];if(!ready(img))return;
  if(key==='treats'){
    const [sx,sy,sw,sh]=cuts[i],scale=Math.min(w/sw,h/sh);
    ctx.save();ctx.translate(x,y);if(turn)ctx.rotate(turn);
    ctx.drawImage(img,sx,sy,sw,sh,-sw*scale*.5,-sh*scale*.5,sw*scale,sh*scale);ctx.restore();return;
  }
  const [col,row]=grids[key],sw=img.naturalWidth/col,sh=img.naturalHeight/row;
  const sx=Math.floor(i%col)*sw,sy=Math.floor(i/col)*sh;
  ctx.save();ctx.translate(x,y);if(flip)ctx.scale(-1,1);if(turn)ctx.rotate(turn);
  ctx.drawImage(img,sx+1,sy+1,sw-2,sh-2,-w/2,-h/2,w,h);ctx.restore();
}
function ellipse(x,y,rx,ry,c,edge='',width=1){
  ctx.beginPath();ctx.ellipse(x,y,Math.max(0,rx),Math.max(0,ry),0,0,TAU);
  if(c){ctx.fillStyle=c;ctx.fill()}if(edge){ctx.strokeStyle=edge;ctx.lineWidth=width;ctx.stroke()}
}
function poly(pts,c,border='',w=2){
  ctx.beginPath();for(const [x,y] of pts)ctx.lineTo(x,y);ctx.closePath();
  if(c){ctx.fillStyle=c;ctx.fill()}if(border){ctx.lineWidth=w;ctx.strokeStyle=border;ctx.stroke()}
}
function stroke(pts,color,w=2){
  ctx.strokeStyle=color;ctx.lineWidth=w;ctx.beginPath();
  for(const v of pts)ctx.lineTo(v[0],v[1]);ctx.stroke();
}
function print(s,x,y,size,color,weight=900){
  ctx.font=weight+' '+size+'px Georgia,serif';ctx.lineJoin='round';ctx.textAlign='center';
  ctx.strokeStyle='#090c15';ctx.lineWidth=Math.max(3,size/5);ctx.strokeText(s,x,y);
  ctx.fillStyle=color;ctx.fillText(s,x,y);
}
const halos={};
function glow(x,y,r,c,a=.65,squash=1){
  if(!halos[c]){
    let el=document.createElement('canvas');el.width=el.height=128;
    let pen=el.getContext('2d'),g=pen.createRadialGradient(64,64,0,64,64,64);
    g.addColorStop(0,c);g.addColorStop(.24,c+'9a');g.addColorStop(1,c+'00');pen.fillStyle=g;pen.fillRect(0,0,128,128);halos[c]=el;
  }
  ctx.save();ctx.globalAlpha*=a;ctx.globalCompositeOperation='lighter';ctx.drawImage(halos[c],x-r,y-r*squash,r*2,r*2*squash);ctx.restore();
}
const dust=Array.from({length:104},()=>[Math.random(),Math.random(),Math.random(),Math.random()]);
function ambience(t,z,home,sky=false){
  const col=sky?'#ffca76':home?'#ff8b38':realms[z][2],frost=z===3&&!home;
  ctx.save();ctx.globalCompositeOperation='lighter';
  for(let i=0;i<dust.length;i++){
    const [u,v,w,r]=dust[i],s=t*(.028+.045*w),x=(u+(home?s*.36:.01*Math.sin(t+u*52)))%1*1280,y=(v+(frost?s:-s)%1+1)%1*730;
    const alpha=(Math.sin(v*50+t*2+w*3)+1)/2;
    const edge=x<120||x>1160||y<132||y>590;
    ctx.globalAlpha=alpha*(home?(y<300?.3:.8):edge?.83:.44);
    const size=(.6+r*1.95)*(home?1.18:.82);
    if(w>.83)ctx.drawImage(halos[col]||halos['#ff8b38'],x-12,y-12,24,24);
    ctx.fillStyle=i%3?'#ffe5ae':col;
    if(sky)ellipse(x,y,size*1.8,size,'#ffccd2');
    else if(frost)ellipse(x,y,size,size,'#dbf7ff');
    else poly([[x-size*1.4,y+size],[x+size*.7,y-size*1.8],[x+size*.6,y+size*.7]],i%2?col:'#fff1ad');
  }
  ctx.restore();
}
function paintTitle(t){
  ctx.clearRect(0,0,1280,720);
  glow(503+18*Math.sin(t),489,135,'#ff8b38',.1+.08*Math.sin(t*1.55),.26);
  glow(789,94,105,'#ffd989',.1+.07*Math.sin(t));
  ambience(t,0,true);
}
function star(x,y,sz,c,a=0){
  ctx.save();ctx.translate(x,y);ctx.rotate(a);
  poly([[0,-sz],[sz*.18,-sz*.17],[sz*.69,0],[sz*.18,sz*.17],[0,sz],[-sz*.18,sz*.17],[-sz*.69,0],[-sz*.18,-sz*.17]],c);
  ctx.restore();
}
function sigil(x,y,r,c,t,n=10){
  ctx.save();ctx.translate(x,y);ctx.scale(1,.46);ctx.rotate(t);
  ellipse(0,0,r,r,c+'19',c,2.1);
  ellipse(0,0,r*.86,r*.86,'',c+'b5',1.8);
  for(let i=0;i<n;i++){
    ctx.rotate(TAU/n);
    poly([[r-10,0],[r+1,-5],[r+10,0],[r+1,5]],i%2?'#fff5ce':c,'#46220d',1);
  }
  ctx.restore();
}
function questArt(f){
  const t=f.t,p=f.p;
  let dest,color='#ffdc6b';
  if(f.fetching){
    const bed=f.bed,h=f.carry;
    dest=h?bed:f.toy;
    if(h)color='#71ffda';
    sigil(bed.x,bed.y,88,h?color:'#d2a35c',-.47*t);
    drawSprite('treats',3,bed.x,bed.y-22,149,98);
    if(!h&&!f.clear){
      const o=f.toy;
      sigil(o.x,o.y,55,color,t,7);
      glow(o.x,o.y-35,91,color,.45);
      drawSprite('treats',o.id,o.x,o.y-42+6*Math.cos(t*5),77,77,false,Math.sin(t*4)*.13);
      for(let i=0;i<5;i++)star(o.x+47*Math.sin(i*10+t*2),o.y-32+46*Math.cos(i*20+t*3),6+4*Math.sin(i+t*5),'#fff2a1');
    }
  }else if(f.paw){
    dest=f.paw;
    glow(dest.x,dest.y-20,86,'#ffb815',.61);
    sigil(dest.x,dest.y,55,color,t,7);
    drawSprite('treats',5,dest.x,dest.y-40+6*Math.sin(t*4),80);
  }
  if(dest&&!f.clear){
    const a=angle(p,dest),d=dist(p,dest);
    ctx.save();ctx.translate(p.x,p.y);ctx.rotate(a);
    for(let i=79+(t*80%43);i<d-52;i+=43){
      ctx.globalAlpha=.5+.4*Math.sin(i*.022-t*4.4);
      poly([[i-7,0],[i,-4],[i+7,0],[i,4]],color,'#5e3a15',1);
    }
    ctx.globalAlpha=1;
    if(d>93)poly([[49,-14],[76,0],[49,14],[57,0]],color,'#4e2c11');
    ctx.restore();
  }
}
function enemyCue(e){
  if(e.wind<=0&&e.rush<=0)return;
  const t=clamp(1-e.wind/e.full,0,1),k=e.atk,r=e.range;
  const c=t>.8?'#ff976b':'#ff5362';
  ctx.save();ctx.translate(e.x,e.y);ctx.rotate(e.a);
  if(k==='rage'||k==='ring'||k==='roar'||k==='quake'||k==='ice'){
    const n=k==='rage'?12:k==='ring'?e.idol?6:e.boss?14+3*e.phase:8:10+2*e.phase;
    ctx.save();
    ctx.rotate(-(n-1)*Math.PI/n);
    for(let i=0;i<n;i++){
      const len=(k==='rage'?258:172)*(.6+t*.4);
      poly([[e.rad,-3],[len-12,-2],[len-12,-6],[len,0],[len-12,6],[len-12,2],[e.rad,3]],'#ff603e98','#ffd3859c',1);
      ctx.rotate(TAU/n);
    }
    ctx.restore();
    if(k==='rage'||k==='ring'){
      ellipse(0,0,e.rad+10,e.rad+10,'#ed132a30',c,2);
      ctx.restore();return;
    }
  }
  if(['rush','swoop','arrow','spit','fan','roots','hammers','sky'].includes(k)){
    const w=e.rad+16,l=e.rush>0?Math.max(28,e.rush*785):r||762;
    const fill='rgba(255,24,47,'+(.10+.23*t)+')';
    if(!['rush','swoop','arrow'].includes(k)||k==='arrow'&&e.elite){
      const s=k==='fan'?.92+e.phase*.22:k==='spit'&&e.boss?.79:k==='arrow'?.21:.31;
      ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,340,-s,s);ctx.closePath();ctx.fillStyle=fill;ctx.fill();
      ctx.strokeStyle=c;ctx.lineWidth=1.6;ctx.stroke();
    }else{
      const k2=k==='arrow'?9:w;
      poly([[0,-k2],[l-k2,-k2],[l,0],[l-k2,k2],[0,k2]],fill,c,2);
      for(let d=t*40;d<l-18;d+=50)stroke([[d,-k2*.4],[d+11,0],[d,k2*.4]],c,3);
    }
  }else if(r>0){
    ellipse(0,0,r,r,'#e5163040',c,2);ellipse(0,0,r*t,r*t,'#ed132a30','#ffb792',2);
  }else ellipse(0,0,e.rad+12,e.rad+12,'#ff303848',c,2);
  ctx.restore();
}
function warn(t){
  let k=1-t.life/t.max,r=t.rad,x=t.x,y=t.y;
  if(t.mode==='curse'){
    ellipse(x,y,r*.77,r*.77,'','#ef284866',r*.46);ellipse(x,y,r,r,'','#ff635c',3);ellipse(x,y,r*.53,r*.53,'','#ffdbb0',3);ellipse(x,y,r*(.53+k*.47),r*(.53+k*.47),'','#ffb18e',4);return;
  }
  if(t.mode==='bolt'||t.mode==='lava'){
    const c=t.mode==='bolt'?'#dca2ff':'#fe8745';
    ellipse(x,y,r,r,'#3800196b',c,3);
    for(let i=0;i<8;i++){
      const a=i/8*TAU+.42*k;
      stroke([[x+Math.cos(a)*r,y+Math.sin(a)*r],[x+Math.cos(a)*r*(.8-.55*k),y+Math.sin(a)*r*(.8-.55*k)]],c,3);
    }
    drawSprite('items',t.mode==='bolt'?9:10,x,y,20+15*k);
  }else ellipse(x,y,r,r,'#ff243b30','#ff5748',2);
  ellipse(x,y,r*k,r*k,'#eb27444f','#ffce94',2);
  stroke([[x-12,y],[x+12,y]],'#ffe197',2);stroke([[x,y-12],[x,y+12]],'#ffe197',2);
}
function shadow(e,w){
  ellipse(e.x,e.y+1,w*.45,w*.155,'#07071368');ellipse(e.x,e.y+1,w*.34,w*.102,'#0808108c');
}
function prop(o,f){
  const w=o.solid?98:o.id===7?66:56;
  shadow(o,w);ctx.save();
  if(f.p.y<o.y+25&&f.p.y>o.y-w&&Math.abs(f.p.x-o.x)<w*.78)ctx.globalAlpha=.48;
  if(o.id===7)glow(o.x+9,o.y-60,27,'#ff6626',.72);
  drawSprite('props',o.id,o.x,o.y-w*.42,w);ctx.restore();
}
function enemy(e,f){
  const t=f.t,atk=Math.sin(Math.PI*e.active/.22),wind=e.wind>0?e.wind/e.full:0;
  let w=e.boss?177:e.elite?118:Math.max(73,e.rad*3.1);
  let floating=[1,3,4,6,11].includes(e.id)&&!e.boss;
  const bob=floating?Math.sin(5.6*t+e.i)*5+8:Math.abs(Math.sin(e.walk*.054))*6;
  ctx.save();
  if(e.spawn>0){const k=Math.max(.08,1-e.spawn*1.18);ctx.globalAlpha=k;w*=.7+.3*k}
  if(e.idol){
    const col=e.wind>0?'#ffa28f':'#e488ff';
    sigil(e.x,e.y,62,col,t*.84,6);
    glow(e.x,e.y-65,100,col,e.flash>0?.95:.45+wind*.21);
    drawSprite('treats',4,e.x,e.y-55+4*Math.sin(t*4+e.i),130);
    ctx.fillStyle='#140719';ctx.fillRect(e.x-45,e.y-133,90,11);
    ctx.fillStyle=col;ctx.fillRect(e.x-43,e.y-131,86*clamp(e.hp/e.max,0,1),7);
    for(let j=0;j<3;j++)star(e.x+33*Math.sin(j*5+t*4),e.y-60+33*Math.cos(t*4+j*5),6,'#ffe0ff',t);
    ctx.restore();return;
  }
  if(e.boss||e.elite)sigil(e.x,e.y,e.boss?85:55,e.boss&&e.phase?'#ff6859':'#ffc86a',-t*(.45+.32*e.phase),e.boss?12:6);
  const x=e.x+atk*22*Math.cos(e.a),y=e.y-w*.422-bob+atk*10*Math.sin(e.a);
  if(e.elite||e.boss)glow(x,y,w*.78,e.boss?realms[f.zone][2]:'#ffce39',.36);
  if(e.stun>.1)glow(x,y,w*.8,'#7cdeff',.85);
  const tilt=(Math.sin(e.walk*.05)*.058+wind*.14-atk*.21);
  const paint=()=>drawSprite(e.boss?'bosses':'fiends',e.boss?f.zone:e.id,x,y,w*(1+wind*.14),w*(1-wind*.14),e.face>0,tilt);
  paint();
  if(e.flash>0){ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.72;paint();ctx.restore()}
  if(e.burn>0){glow(x,y,w*.51,'#ff4512',.64);drawSprite('items',10,x+19,y-27,19)}
  if(e.bleed>0)drawSprite('items',4,x-26,y-27,21);
  if(e.wind>0){
    const cy=Math.max(102,y-w*.72);
    ellipse(x,cy,15,15,'#47151b','#ff775f',2);
    ctx.beginPath();ctx.arc(x,cy,17,-Math.PI/2,TAU*(1-wind)-Math.PI/2);
    ctx.strokeStyle='#ffec9b';ctx.lineWidth=3.5;ctx.stroke();
    print('!',x,cy+8,25,'#ffefcc');
  }
  if(!e.boss){
    const l=w*.67,cy=y-w*.56;
    ctx.fillStyle='#100914';ctx.fillRect(x-l/2-2,cy-2,l+4,9);
    ctx.fillStyle=e.elite?'#ffc650':'#ff5052';ctx.fillRect(x-l/2,cy,l*clamp(e.hp/e.max,0,1),5);
    if(e.elite&&e.wind<=0)poly([[x-8,cy-6],[x-11,cy-15],[x-4,cy-11],[x,cy-18],[x+4,cy-11],[x+10,cy-15],[x+8,cy-6]],'#ffdd64','#44171c');
  }
  ctx.restore();
}
function mexi(f){
  const p=f.p,t=f.t,w=f.weapon,cl=f.w[6],sz=p.swing>0||p.dash>0?106:99;
  const x=p.x,y=p.y-sz*.40-(p.run?Math.abs(Math.sin(t*13))*6:Math.sin(t*3)*1.5)-(p.dash>0?10:0);
  const fr=p.swing>0||p.dash>0?3:p.run?((t*8|0)%2+1):0;
  const swing=p.swing>0?1-p.swing/p.anim:0;
  const a=p.swing>0?p.aim+(w===2||w===3?0:(swing-.5)*2.12*(p.combo===2?-1:1)):(p.face>0?.23:Math.PI-.23);
  glow(x,y+20,77,'#ffce72',.24);
  ctx.save();if(p.inv>0&&f.red>.04&&Math.floor(f.t*20)%2===0)ctx.globalAlpha=.59;
  drawSprite('heroes',f.m.skin*4+fr,x,y,sz,sz,p.face>0);
  const atMouth=p.swing<=0||Math.abs(Math.cos(a))>.58;
  const arm=atMouth?{x:x+p.face*sz*.32,y:y-sz*.033}:polar({x,y:y-3},a,sz*.37),up=a+Math.PI*.25;
  ctx.save();ctx.translate(arm.x,arm.y);ctx.rotate(up);
  const ww=w===3?89:w===2?54:w===1||w===5?74:61;
  if(p.swing)glow(18,-18,53,cl,.65);
  drawSprite('items',w,ww*.25,-ww*.25,ww);
  ctx.restore();ctx.restore();
  if(f.carry&&!f.clear){
    drawSprite('treats',f.toy.id,x-p.face*25,y-48+3*Math.sin(t*12),45);
  }
  if(f.counter>0){
    sigil(x,p.y,57,'#72ffea',t*3,6);glow(x,y,91,'#67ffec',.32);
    star(x+43*p.face,y-38,16,'#affff2',t*3.5);
  }
  if(p.shield>0)ellipse(x,y,57,54,'#43bbff10','#83ebffac',2);
  if(f.m.skin===7)glow(x,y+21,51,'#ab69ff',.23+.07*Math.cos(t*9));
  if(f.m.skin===3&&Math.sin(t*15)>.45)glow(x+20,y+5,36,'#58edff',.74);
  if(p.rage>=100)glow(x,p.y,83,'#ffd844',.54,.36);
  for(const orb of f.orbs||[]){glow(orb.x,orb.y,32,'#59feee');drawSprite('items',1,orb.x,orb.y,34,34,false,t*6)}
}
function drawShot(q){
  ctx.save();ctx.translate(q.x,q.y-9);ctx.rotate(q.a);
  const color=q.friend?(q.kind==='wave'?'#ffcc42':'#e184ff'):'#ff3c3b';
  if(q.kind==='arrow'){
    const col=q.pierce?'#ffed97':'#b788ff';
    glow(-15,0,48,col,.76);
    poly([[-70,0],[-10,-4],[-14,-10],[13,0],[-14,10],[-10,4]],col,'#33153e',1);
    poly([[-52,0],[-7,-2],[-9,-5],[7,0],[-9,5],[-7,2]],'#fff9cd');
  }else if(q.kind==='wave'){
    glow(0,0,52,color,.73);
    ctx.beginPath();ctx.moveTo(-26,-55);ctx.quadraticCurveTo(23,0,-26,55);ctx.quadraticCurveTo(48,0,-26,-55);ctx.fillStyle='#fff9be';ctx.fill();
  }else{
    poly([[-64,0],[0,-q.rad],[4,0],[0,q.rad]],color+'a1');
    glow(0,0,32,color,.93);ellipse(0,0,q.rad+1,q.rad+1,color,'#fff2bb',2);ellipse(0,0,5,5,'#fff1c1');
  }
  ctx.restore();
}
function effect(o,f){
  const u=1-o.life/o.max,k=1-u,c=o.color,r=o.rad;
  ctx.save();ctx.globalAlpha=Math.min(1,k*2);
  let x=o.x,y=o.y;
  switch(o.type){
    case 'impact':{
      ctx.translate(x,y-31);ctx.rotate(o.a);
      glow(0,0,r*1.35,c,.6*k);
      for(let j=-1;j<2;j++){
        const s=(1-.24*Math.abs(j))*r;
        poly([[-s*.66,j*11],[-s*.16,j*11-6*k],[s*(1+u),j*27],[s*.21,j*11+6*k]],j?'#ffda78':'#ffffe4');
      }
      star(0,0,r*k,'#fffed0',u*.56);
      break;
    }
    case 'riposte':case 'seal':{
      const R=r*(.26+.74*(1-k*k*k));
      sigil(x,y,R,c,u*2,16);
      glow(x,y-20,R*1.3,c,.43*k);
      for(let i=0;i<9;i++){
        const a=i*TAU/9+.45*u;
        star(x+Math.cos(a)*R,y+Math.sin(a)*R*.68-34,8+14*k,c,a);
      }
      if(o.type==='seal'){
        const iw=128*(.4+Math.sin(Math.PI*u)*.8);
        drawSprite('treats',5,x,Math.max(167,y-60-102*u),iw);
      }
      break;
    }
    case 'chest':{
      let cy=Math.max(176,y-88-25*u);
      glow(x,cy,140,'#ffce44',.73);
      drawSprite('treats',u<.21?7:8,x,cy,115+32*Math.sin(Math.PI*u));
      if(u>.21)for(let i=0;i<9;i++)drawSprite('items',i%3?6:7,x+Math.cos(i*15)*96*u,cy-102*Math.sin((u-.21)*Math.PI*1.25)+i*3,27);
      break;
    }
    case 'spark':{
      const d=o.s*(1-k*k)*.53,a=o.a;x+=Math.cos(a)*d;y+=Math.sin(a)*d-23+u*u*12;
      ctx.translate(x,y);ctx.rotate(a);
      poly([[-r*4,0],[0,r],[2*r,0],[0,-r]],c);break;
    }
    case 'text':print(o.text,x+o.offset,y-61-u*47,r*(1+.28*Math.sin(Math.min(1,u*5)*Math.PI)),c);break;
    case 'die':ctx.globalAlpha=k*.71;if(o.idol){drawSprite('treats',4,x,y-50,r*3*k);break}drawSprite(o.boss?'bosses':'fiends',o.boss?f.zone:o.id,x,y-35-u*25,r*2.65*k,r*2.65*k,o.face>0,-u*.8);break;
    case 'ghost':ctx.globalCompositeOperation='lighter';ctx.globalAlpha=k*.48;drawSprite('heroes',4*f.m.skin+3,x,y-35,r,r,o.face>0);break;
    case 'bolt':{
      const pts=[];for(let i=0;i<=14;i++){const j=i===0||i===14?0:Math.random()-.5;pts.push([x+(o.tx-x)*i/14+j*44,y+(o.ty-y)*i/14-22+j*20])}
      stroke(pts,c,r+5);stroke(pts,'#fcffff',r*.56);glow(o.tx,o.ty,64,c);break;
    }
    case 'ring':case 'blast':case 'spawn':{
      const rad=r*(o.type==='spawn'?k:.15+.85*(1-k*k*k));
      if(o.type==='blast'){glow(x,y,rad*1.3,c,.75);ellipse(x,y,rad,rad,c+'32',c,3)}
      else{glow(x,y,rad*1.1,c,.25,.72);ellipse(x,y,rad,rad*.83,c+'12',c,6*k)}
      ellipse(x,y,rad*.96,rad*(o.type==='blast'?.96:.8),'','#fff6c1',2*k);
      for(let i=0;i<13;i++){
        const a=i/13*TAU+u*.36,d=polar(o,a,rad),v=polar(o,a,rad*(1.15+.15*Math.sin(i)));
        stroke([[d.x,d.y],[v.x,v.y]],c,3*k);
      }
      break;
    }
    case 'thrust':ctx.translate(x,y-18);ctx.rotate(o.a);
      poly([[38,-2],[133,-18*k],[r+33,0],[133,18*k],[38,2]],c,'#ffffff');break;
    case 'slash':{
      ctx.translate(x,y-19);ctx.scale(1,.84);ctx.rotate(o.a);ctx.scale(1,o.sign);
      const end=-o.arc+Math.min(1,.23+1.41*u)*2*o.arc,start=-o.arc+u*u*o.arc*1.27;
      for(let j=0;j<3;j++){
        const R=r*(1-j*.06);
        ctx.beginPath();ctx.arc(0,0,R,start,end);ctx.arc(0,0,Math.max(5,R-(j===0?32:j===1?20:7)*k-3),end,start,true);
        ctx.closePath();ctx.fillStyle=j===0?c+'66':j===1?c:'#fffbe3';ctx.fill();
      }
      ctx.beginPath();ctx.arc(0,0,r+8,start,end);ctx.strokeStyle=c;ctx.lineWidth=o.fin?4:1;ctx.stroke();
      glow(Math.cos(end)*r,Math.sin(end)*r,40,c);
      break;
    }
  }
  ctx.restore();
}
function paint(b){
  const t=b.t,z=b.zone,p=b.p,a=texture(arenaKey(b.r));
  ctx.save();ctx.fillStyle='#071219';ctx.fillRect(0,0,1280,720);
  if(b.shake>0&&b.m.settings.shake)ctx.translate((Math.random()-.5)*b.shake,(Math.random()-.5)*b.shake);
  if(ready(a))ctx.drawImage(a,-4,-4,1288,728);
  const color=b.fetching?'#ffca76':realms[z][2];
  glow(640,83,175,color,.3+.13*Math.cos(t*2.3));glow(640,162,200,color,.17,.34);
  ambience(t,z,false,b.fetching);
  if(b.fetching||b.paw)questArt(b);
  if(b.counter>0){
    const glowC=ctx.createRadialGradient(p.x,p.y,150,p.x,p.y,695);
    glowC.addColorStop(0,'#00000000');glowC.addColorStop(1,'#0a1c4c87');
    ctx.fillStyle=glowC;ctx.fillRect(0,0,1280,720);
  }
  for(const o of b.ice){
    ellipse(o.x,o.y,o.rad,o.rad,'#70ddff60','#b0e6ffba',2);
    glow(o.x,o.y,o.rad,'#86d2ff',.51);
    for(let i=0;i<5;i++){
      const s=polar(o,i*TAU/5,53);
      stroke([[s.x-16,s.y+8],[s.x+14,s.y-8]],'#dbfaffaa',3);
    }
    drawSprite('items',11,o.x,o.y,40);
  }
  for(const e of b.foes){shadow(e,e.rad*2.6);if(e.wind>0||e.rush>0)enemyCue(e)}
  for(const h of b.traps)warn(h);
  for(const o of b.fx)if(o.type==='spawn'||o.type==='ghost')effect(o,b);
  for(const d of b.drops){if(d.lily){ellipse(d.x,d.y,46,26,'#2ba760bd','#ccff87',2);glow(d.x,d.y,74,'#8be873',.68)}glow(d.x,d.y,46,'#ff4451',.84);drawSprite('items',d.id,d.x,d.y-13-5*Math.sin(t*5),36)}
  shadow(p,99);ellipse(p.x,p.y+2,46,16,'#55ffe019','#89ffed',2);
  const actors=[p,...b.foes,...b.props].sort((a,b)=>a.y-b.y);
  for(const e of actors){if(e===p)mexi(b);else if(e.kind)enemy(e,b);else prop(e,b)}
  for(const q of b.shots)drawShot(q);
  for(const o of b.fx)if(o.type!=='text'&&o.type!=='spawn'&&o.type!=='ghost')effect(o,b);
  for(const o of b.fx)if(o.type==='text')effect(o,b);
  if(b.red||b.storm){
    const g=ctx.createRadialGradient(640,360,114,640,360,690);
    g.addColorStop(0,'#00000000');g.addColorStop(1,b.red?'rgba(246,0,25,'+b.red*2+')':'rgba(42,188,255,'+b.storm*.47+')');ctx.fillStyle=g;ctx.fillRect(0,0,1280,720);
  }
  ctx.restore();
}
