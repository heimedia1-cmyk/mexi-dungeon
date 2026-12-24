'use strict';
const TAU=Math.PI*2;
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const angle=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x);
const near=(a,b,d)=>Math.abs(a.x-b.x)<=d&&Math.abs(a.y-b.y)<=d&&dist(a,b)<=d;
const polar=(p,a,d)=>({x:p.x+d*Math.cos(a),y:p.y+d*Math.sin(a)});
function bound(p){
  p.y=clamp(p.y,196,612);
  const x=103+Math.max(0,296-p.y,p.y-504)*1.5;
  p.x=clamp(p.x,x,1280-x);
  return p;
}
// Életerő, sebesség, támadási mód, sugár, sebzés
const species=[
 [50,109,'claw',27,10],[44,85,'arrow',25,9],[110,74,'slam',36,16],[57,74,'hex',26,13],
 [32,165,'swoop',20,8],[42,133,'spit',23,9],[55,99,'blink',24,12],[88,104,'rush',32,14],
 [74,95,'ring',24,10],[62,148,'swoop',25,12],[63,92,'spit',29,12],[50,116,'arrow',25,10],
 [73,126,'rush',26,14],[97,99,'slam',31,15],[132,74,'ice',37,16],[80,140,'blink',29,14]
];
const patterns=[
 ['rush','slam','fan','call','rush','roar'],
 ['roots','spit','call','roots','ring','slam'],
 ['quake','rush','hammers','slam','quake','fan'],
 ['ice','blink','fan','ice','call','roar'],
 ['sky','ring','rush','sky','spit','fan'],
 ['slash','rush','call','roar','blink','sky','ring','slash']
];
const obstacles=[
 [[352,330],[928,440]],
 [[325,430],[955,430],[640,269]],
 [[432,287],[848,287],[432,515],[848,515]],
 [[290,306],[990,306],[640,528]],
 [[459,390],[821,390]],
 [[358,255],[920,535],[360,535],[920,255]],
 [[538,313],[742,479]],
 [[358,404],[922,404],[637,242],[637,562]]
];
class Battle{
  constructor(meta,r,sound=()=>{}){
    this.m=meta;this.r=r;this.extra=r.extra;this.saved=r.saved;this.rnd=rng(r.seed);this.sound=sound;
    this.zone=realmOf(r.floor);this.local=roomOf(r.floor);this.b=r.boons;
    const z=this.zone,b=this.b;
    this.cap=maxLife(meta,r);this.t=0;this.kills=0;this.money=0;this.shake=0;this.hits=0;this.red=0;
    this.storm=0;this.enemyTime=3.5;this.hazardTime=2.2;this.clear=0;this.finished='';this.stop=0;
    this.foes=[];this.orbs=[];this.fx=[];this.shots=[];this.traps=[];this.drops=[];this.props=[];this.after=[];
    this.weapon=meta.weapon;this.w=weapons[this.weapon];
    this.strength=(1+.06*meta.talents[1]+.14*(b.edge||0)+.1*(meta.levels[this.weapon]-1))*(1+.07*z);
    this.p={x:640,y:421,rad:19,face:1,hp:r.hp,shield:14*(b.shell||0),rage:r.rage,inv:.65,
      swing:0,combo:0,dx:1,dy:0,dash:0,dashCD:0,barkCD:0,cd:0,run:0,anim:0,aim:0,comboTime:0};
    this.dashTime=.95*(1-.10*(b.haste||0));this.barkTime=4.8*(1-.06*meta.talents[2]);
    this.maxWave=r.road==='boss'?1:r.road==='defense'?Infinity:r.floor===1?1:((this.local>5||z>2?3:2)+(this.local===8?1:0));
    this.terrainTime=3.35;this.ice=[];this.glide={x:0,y:0};
    if(z===3){
      const offset=this.rnd()*88;
      this.ice=[{x:398+offset,y:429,rad:102},{x:882-offset,y:350,rad:99}];
    }
    this.wave=0;this.next=0;this.pattern=0;this.count=0;
    if(r.road!=='boss'){
      let layout=obstacles[r.floor===1?0:Math.floor(this.rnd()*obstacles.length)];
      for(const [x,y] of layout)this.props.push({x,y,rad:38,id:z,solid:true});
    }
    const spots=[[235,342],[1027,523],[810,254],[488,550],[205,484],[921,293],[760,530],[530,258]];
    for(let i=0;i<(r.road==='coin'?8:4);i++){
      const [x,y]=spots[i];
      if(this.props.every(a=>!near({x,y},a,88)))this.props.push({x,y,rad:22,id:(i===1||i===4)&&r.floor>1?7:6,hp:1});
    }
    this.addWave();
  }
  fxAt(type,at,duration,color,rad,more={}){
    this.fx.push({type,x:at.x,y:at.y,life:duration,max:duration,color,rad,...more});
  }
  number(at,s,color,big=false){this.fxAt('text',at,.68,color,big?30:23,{text:s,offset:Math.random()*32-16})}
  burst(at,color,n=9){
    for(let i=0;i<n;i++)this.fxAt('spark',at,.19+Math.random()*.3,color,1+Math.random()*4,{a:Math.random()*TAU,s:35+Math.random()*185});
  }
  rumble(k){this.shake=Math.max(this.shake,k)}
  schedule(wait,fn){this.after.push({wait,fn})}
  move(e,x,y,slide=false){
    e.x+=x;e.y+=y;
    for(const o of this.props){
      if(!o.solid)continue;
      const d=dist(e,o),gap=e.rad+o.rad;
      if(d<gap){
        const a=angle(o,e),cx=Math.cos(a),cy=Math.sin(a);
        e.x=o.x+cx*gap;e.y=o.y+cy*gap;
        if(slide){
          const side=Math.sign((y*cx-x*cy)||1)*Math.hypot(x,y);
          e.x-=cy*side;e.y+=cx*side;
        }
      }
    }
    bound(e);
  }
  point(){
    let q;
    for(let i=0;i<30;i++){
      q=bound({x:142+this.rnd()*990,y:202+this.rnd()*398});
      if(!near(q,this.p,285)&&this.props.every(o=>!near(o,q,91))&&this.foes.every(e=>!near(e,q,102)))return q;
    }
    return q;
  }
  spawn(id,at,rank=0){
    const boss=rank===2,elite=rank===1,z=this.zone,l=this.local;
    const [life,speed,kind,rad,dmg]=species[id];
    let hp=boss?[2270,4050,6700,10500,15800,22750][z]:life*(1+z*.64+z*z*.098+.09*(l-1))*(elite?3.5:1);
    hp=Math.ceil(hp*(1+.28*this.r.cycle)*(this.m.settings.assist?.79:1));
    let e={...at,id,boss,elite,hp,max:hp,kind,face:at.x>640?-1:1,rad:boss?54:elite?42:rad,
      speed:(boss?117:speed)*(1+z*.043),dmg:(boss?18:elite?16:dmg)*(1+z*.096+this.r.cycle*.14),
      cd:.42+this.rnd()*.55,wind:0,stun:0,flash:0,burn:0,tick:0,age:0,spawn:this.wave===1&&!this.t?.52:.85,
      knock:0,rush:0,active:0,i:this.count++,a:0,phase:0,walk:0,aura:0};
    this.foes.push(e);this.fxAt('spawn',e,e.spawn,boss?'#ffd781':'#fa5c47',e.rad+16);
    if(boss)this.boss=e;
    return e;
  }
  addWave(){
    this.wave++;this.next=0;
    const road=this.r.road;
    if(road==='boss'){this.spawn(0,{x:640,y:255},2);return}
    const list=realms[this.zone][3];
    if(this.r.floor===1){
      this.spawn(0,{x:346,y:509});this.spawn(1,{x:932,y:282});this.spawn(0,{x:704,y:243});return;
    }
    if(this.wave>1)this.number({x:640,y:174},'Új hullám','#fff1bb');
    const n=road==='defense'?3:3+Math.floor(this.zone*.46)+(this.local>3?1:0)+(road==='pack'&&this.wave===1?2:0);
    for(let i=0;i<n;i++){
      const id=list[(this.rnd()*list.length)|0];
      this.spawn(id,this.point(),(i===0&&this.wave===this.maxWave&&(road==='duel'||road==='jewel'||(this.zone>1&&this.local===9)))?1:0);
    }
  }
  charge(n){this.p.rage=Math.min(100,this.p.rage+n*(1+.3*(this.b.power||0)))}
  heal(n){
    if(this.p.hp>=this.cap)return;
    n=Math.min(n,this.cap-this.p.hp);this.p.hp+=n;
    if(n>=2)this.number(this.p,'+'+Math.ceil(n),'#7cff92');
  }
  hurt(n){
    const p=this.p;if(p.inv>0||p.hp<=0||this.clear)return;
    n=Math.max(2,Math.round(n*(this.m.settings.assist?.53:1))-(this.b.stone||0));
    const shield=Math.min(p.shield,n);p.shield-=shield;n-=shield;
    p.hp=Math.max(0,p.hp-n);this.hits++;p.inv=.76;this.red=n?.38:.12;
    this.rumble(6);this.sound('blow',.7,.74);this.burst(p,n?'#ff3e42':'#80faff');
    this.number(p,n?'−'+n:'Pajzs',n?'#ff8b89':'#8cfcff',true);this.charge(6);
    if(!p.hp&&(this.extra>0||(this.m.talents[4]&&!this.saved))){
      if(this.extra)this.extra--;else this.saved=true;
      p.hp=Math.ceil(this.cap*.47);p.inv=2;this.fxAt('ring',p,.8,'#ffe491',209);this.number(p,'Még egy élet!','#ffde87',true);
    }
  }
  hit(e,n,color='#fff0ce',crit=false){
    if(e.hp<=0||e.spawn>0)return;
    n=Math.max(1,Math.round(n));e.hp-=n;e.flash=.11;this.number(e,n,crit?'#ffea66':color,crit);this.burst(e,color,crit?10:4);
    if(e.hp<=0){
      this.kills++;this.charge(e.boss?30:4);this.money+=e.boss?40:e.elite?14:2;
      if(this.kills%6===0&&this.b.bite)this.heal(this.b.bite*4);
      this.fxAt('die',e,.42,'#ff815e',e.rad,{id:e.id,boss:e.boss,face:e.face});this.burst(e,'#ff7853',18);
      if(this.rnd()<.105&&!e.boss)this.drops.push({x:e.x,y:e.y,id:8,t:8});
      if(this.b.poison){
        this.fxAt('ring',e,.36,'#96fa6d',152);
        for(const m of this.foes)if(m.hp>0&&near(e,m,152))this.hit(m,27*this.b.poison,'#87fc7b');
      }
    }
  }
  strike(e,n,a,push){
    if(e.hp<=0||e.spawn>0)return;
    const crit=this.rnd()<.06+(this.b.luck||0)*.09;
    this.hit(e,n*(crit?2:1),this.w[6],crit);this.charge(2.4);this.rumble(crit?4:2);this.stop=.027;
    if(push&&!e.boss&&!e.elite){e.knock=.11;e.push=push;e.pushAngle=a}
    if(this.b.hot){e.burn=2.01;e.dot=4.5*this.b.hot}
    if(!this.lastImpact||this.t-this.lastImpact>.115){this.sound('blow',.28,crit?1.22:1.55);this.lastImpact=this.t}
  }
  zap(from,n,count,skip=null){
    let targets=this.foes.filter(e=>e.hp>0&&e.spawn<=0&&e!==skip).sort((a,b)=>dist(from,a)-dist(from,b)).slice(0,count);
    let at=from;for(const e of targets){this.fxAt('bolt',at,.24,'#7cffff',5,{tx:e.x,ty:e.y});this.hit(e,n,'#7cffff');at=e}
  }
  break(o){
    if(o.solid||o.hp<=0)return;
    o.hp=0;this.sound('shatter',.34);this.burst(o,'#ffc471',14);
    if(o.id===6){this.money+=6;this.number(o,'+6','#ffdb71');if(this.rnd()<.18)this.drops.push({x:o.x,y:o.y,id:8,t:12})}
    else{
      this.fxAt('blast',o,.39,'#ff6926',166);this.rumble(8);
      for(const e of this.foes)if(near(e,o,166))this.hit(e,115+this.zone*40,'#ff9812',true);
    }
  }
  bolt(a,n,kind) {
    this.shots.push({...polar(this.p,a,24),a,friend:true,n,kind,v:kind==='arrow'?890:645,t:kind==='arrow'?.81:.53,rad:kind==='arrow'?10:29,hits:[]});
  }
  attack(target){
    const p=this.p,w=this.weapon,reach=this.w[4],b=this.b;
    let a=target?angle(p,target):Math.atan2(p.dy,p.dx);
    p.aim=a;p.face=Math.cos(a)<0?-1:1;p.combo=p.comboTime>0?p.combo%3+1:1;
    const fin=p.combo===3;
    p.cd=this.w[3]*(fin?1.16:1)/(1+.12*(b.wind||0));p.comboTime=p.cd+.64;p.anim=p.swing=Math.min(.29,p.cd*.9);
    const n=this.w[2]*this.strength*(fin?1.35:1);
    this.sound(w===5?'blow':w===2?'dash':'slash',w===5?.77:.31,1.08+this.rnd()*.23+(w===4?.42:w===1?-.22:0));
    if(w===2){
      this.bolt(a,n,'arrow');
      if(fin){this.bolt(a-.23,n*.85,'arrow');this.bolt(a+.23,n*.85,'arrow')}
    }else{
      const arc=w===1?Math.PI:w===3?.56:w===4?1.19:w===5?1.08:1.48;
      const inReach=e=>near(p,e,reach+e.rad)&&(Math.cos(angle(p,e)-a)>=Math.cos(arc)||dist(p,e)<60);
      let found=false;
      for(const e of this.foes)if(e.hp>0&&e.spawn<=0&&inReach(e)){
        this.strike(e,n,angle(p,e),w===1&&fin?-410:fin?239:95);
        if(w===4&&fin){e.burn=2.01;e.dot=4.5*(this.b.hot||0)+6;if(!found)this.heal(1)}
        found=true;
      }
      for(const o of this.props)if(!o.solid&&inReach(o))this.break(o);
      if(w===0&&fin)this.bolt(a,n*.52,'wave');
      if(w===3&&fin)this.zap(target||p,n*.7,2,target);
      if(w===5){
        const center=polar(p,a,89);this.fxAt('blast',center,.31,'#ffbf63',fin?167:91);this.rumble(7);
        for(const e of this.foes)if(near(center,e,fin?167:91)){
          if(!inReach(e))this.strike(e,n*.63,a,183);
          if(fin&&!e.boss)e.stun=1.1;
        }
      }
      this.fxAt(w===3?'thrust':'slash',p,p.anim,this.w[6],reach+15,{a,arc,sign:p.combo===2?-1:1,fin});
      if(found&&target&&dist(target,p)>96)this.move(p,Math.cos(a)*11,Math.sin(a)*11);
    }
    if(fin&&b.bolt)this.zap(p,24*b.bolt,1);
  }
  hero(dt,input){
    const p=this.p,b=this.b;
    for(const k of ['inv','cd','dashCD','barkCD','swing','comboTime'])p[k]=Math.max(0,p[k]-dt);
    const len=Math.hypot(input.x,input.y);
    p.run=len>.08?1:0;
    if(p.run){p.dx=input.x/len;p.dy=input.y/len;if(Math.abs(p.dx)>.1&&p.swing<=0)p.face=Math.sign(p.dx)}
    if(input.dash&&p.dashCD<=0){
      p.dashCD=this.dashTime;p.dash=.165;p.inv=Math.max(p.inv,.29);p.ax=p.dx;p.ay=p.dy;p.touched=new Set();
      this.sound('dash',.8,.85);this.fxAt('ring',p,.25,'#79ffed',71);
    }
    if(p.dash>0){
      p.dash-=dt;
      if(!p.trail||this.t-p.trail>.029){p.trail=this.t;this.fxAt('ghost',p,.19,'#7efffc',82,{face:p.face})}
      this.move(p,p.ax*1120*dt,p.ay*1120*dt);
      if(b.rush)for(const e of this.foes)if(near(e,p,72)&&!p.touched.has(e)){p.touched.add(e);this.hit(e,32*b.rush,'#81ffff')}
    }else{
      const s=288*(1+.08*(b.haste||0))*(p.swing>0?.81:1)*dt*Math.min(1,len);
      const slip=this.ice.some(o=>near(p,o,o.rad));
      const m=slip?.046:1;
      this.glide.x+=(p.dx*s-this.glide.x)*m;this.glide.y+=(p.dy*s-this.glide.y)*m;
      if(p.run||slip)this.move(p,this.glide.x,this.glide.y);
      const pool=this.foes.filter(e=>e.hp>0&&e.spawn<=0);
      const score=e=>dist(p,e)-(input.aim&&near(e,input.aim,74)?(this.weapon===2?500:60):0);
      let nearest=pool.sort((a,b)=>score(a)-score(b))[0];
      if(nearest&&this.weapon!==2&&dist(p,nearest)>this.w[4]+nearest.rad)nearest=pool.find(e=>near(p,e,this.w[4]+e.rad))||nearest;
      if((input.atk||(this.m.settings.auto&&nearest&&near(p,nearest,this.w[4]+nearest.rad)))&&p.cd<=0){
        if(!nearest||!near(p,nearest,this.w[4]+(nearest?.rad||0))){
          const prop=this.props.find(o=>!o.solid&&near(p,o,134));if(prop)nearest=prop;
          else if(input.aim)nearest=input.aim;
        }
        this.attack(nearest);
      }
    }
    if(input.bark&&p.barkCD<=0){
      p.barkCD=this.barkTime;this.sound('bark',.48,.93);this.rumble(7);
      const bark=(at,echo)=>{
        const col=b.cold?'#78f5ff':'#ffdc75';
        this.fxAt('ring',at,.42,col,246);this.fxAt('ring',at,.3,'#fff6ca',193);
        for(const e of this.foes)if(near(at,e,246+e.rad)){
          this.hit(e,(echo?36*b.echo:53*(1+.35*(b.cold||0)))*this.strength,col);
          if(!e.boss&&e.spawn<=0){e.knock=.19;e.push=425;e.pushAngle=angle(at,e);e.stun=b.cold?2:.61;e.wind=0;e.rush=0}
          this.charge(2);
        }
        this.shots=this.shots.filter(q=>q.friend||!near(at,q,246));
        for(const o of this.props)if(near(o,at,246))this.break(o);
      };
      bark(p,false);if(b.echo)this.schedule(.4,()=>bark(p,true));
    }
    if(input.ult&&p.rage>=100){
      p.rage=0;p.inv=1.1;this.storm=1.2;this.shots=[];this.sound('shatter',.66,.58);
      const lightning=()=>{
        this.rumble(8);
        for(const e of this.foes){
          this.fxAt('bolt',{x:e.x+45,y:-50},.36,'#98eeff',11,{tx:e.x,ty:e.y});
          this.fxAt('blast',e,.3,'#4fc8ff',88);
          this.hit(e,84*this.strength,'#a5ffff',true);
        }
      };
      lightning();this.schedule(.32,lightning);this.schedule(.64,lightning);
    }
    this.orbs=[];
    for(let i=0;i<b.aura;i++){
      const pt=polar(p,this.t*3.4+TAU*i/b.aura,108);this.orbs.push(pt);
      for(const e of this.foes)if(near(e,pt,23+e.rad)&&e.aura<=0){e.aura=.32;this.hit(e,21*this.strength,'#6affef')}
    }
  }
  danger(at,rad,delay,n,mode='fire'){
    this.traps.push({x:at.x,y:at.y,rad,life:delay,max:delay,n,mode});
  }
  fire(e,a,count,spread,v){
    for(let i=0;i<count;i++){
      const dir=a+(i-(count-1)/2)*spread;
      this.shots.push({x:e.x,y:e.y,a:dir,v,rad:e.boss?11:9,n:e.dmg*.91,t:4.7});
    }
  }
  telegraph(e,kind){
    const p=this.p;
    e.atk=kind;e.a=angle(e,p);e.mark={x:p.x,y:p.y};
    const heavy=['slam','roar','ice','quake','slash','ring'].includes(kind);
    e.wind=e.full=heavy?.87:kind==='claw'?.43:.64;
    if(e.boss){
      e.wind=e.full=(.82-.09*e.phase);this.pattern++;
      if(kind==='roots'||kind==='hammers'||kind==='sky'){
        for(let i=0;i<5+e.phase;i++){
          this.schedule(.27*i,()=>{
            if(e.hp>0)this.danger(i%2?this.point():p,kind==='roots'?91:76,.87,e.dmg,kind==='sky'?'bolt':kind==='roots'?'roots':'fire');
          });
        }
      }
    }
    e.range=({claw:80,slam:e.boss?176:123,ice:e.boss?184:115,roar:238,quake:178,slash:221,ring:93,swoop:201,rush:e.boss?536:357})[kind]||0;
    if(kind==='blink'){
      Object.assign(e,bound(polar(p,e.a,64)));this.move(e,0,0);e.range=104;e.a=angle(e,p);
      this.fxAt('ring',e,.28,'#b55eff',85);
    }
  }
  release(e){
    const p=this.p,k=e.atk,a=e.a,f=e.phase,z=this.zone;
    e.active=.22;
    e.cd=e.boss?1.07-.19*f:1.04+this.rnd()*.68;
    const spread=(n,s,v)=>this.fire(e,a,n,s,v);
    if(k==='rush'||k==='swoop'){
      e.rush=e.range/785;e.cd+=.27;
    }else if(k==='arrow')spread(e.elite?3:1,.17,354);
    else if(k==='spit')spread(e.boss?7:3,.25,258);
    else if(k==='ring'||k==='fan')spread(k==='fan'?9+2*f:e.boss?14+3*f:8,k==='fan'?.216:TAU/(e.boss?14+3*f:8),241);
    else if(k==='hex')this.danger(e.mark,103,.73,e.dmg,'roots');
    else if(k==='call'){
      const list=realms[z][3];for(let i=0;i<2+f&&this.foes.length<6;i++)this.spawn(list[Math.floor(this.rnd()*list.length)],this.point());
    }else if(k==='sky'||k==='roots'||k==='hammers')spread(3,.28,273);
    else{
      this.fxAt('blast',e,.28,k==='ice'?'#9ae6ff':'#ff5839',e.range);
      if(near(p,e,e.range+p.rad*.4))this.hurt(e.dmg);
      if(e.boss||k==='slam')this.rumble(4);
      if(k==='ice'||k==='roar'||k==='quake')spread(10+2*f,TAU/(10+2*f),263);
      if(k==='slash'){for(let i=0;i<3;i++)this.danger(polar(e,a,160+i*99),100,.45+i*.14,e.dmg,'fire')}
      if(k==='quake')for(let j=0;j<6;j++)this.danger(polar(e,j*TAU/6,254),94,.88,e.dmg,'fire');
    }
    if(e.elite)spread(5,.54,203);
  }
  enemy(e,dt){
    const p=this.p;
    e.age+=dt;e.spawn=Math.max(0,e.spawn-dt);
    if(e.spawn>0)return;
    for(const k of ['cd','stun','flash','aura','active'])e[k]=Math.max(0,e[k]-dt);
    if(e.burn>0){
      e.burn-=dt;e.tick-=dt;
      if(e.tick<=0){this.hit(e,e.dot,'#ff9342');e.tick=.5}
      if(e.burn<=0)e.dot=0;
    }
    if(e.hp<=0)return;
    if(e.boss&&e.phase===0&&e.hp<e.max*.5){
      e.phase=1;this.fxAt('ring',e,.65,'#ef4744',288);this.rumble(10);
      this.number(e,'Dühroham','#ff7368',true);
      this.fire(e,angle(e,p),12,TAU/12,198);
    }
    if(e.knock>0){e.knock-=dt;this.move(e,Math.cos(e.pushAngle)*e.push*dt,Math.sin(e.pushAngle)*e.push*dt);return}
    if(e.stun>0)return;
    if(e.rush>0){
      e.rush-=dt;this.move(e,Math.cos(e.a)*785*dt,Math.sin(e.a)*785*dt);
      if(near(p,e,e.rad+p.rad+11))this.hurt(e.dmg);
      this.fxAt('spark',e,.26,'#ff6e3f',4,{a:e.a+Math.PI,s:160});return;
    }
    if(e.wind>0){e.wind-=dt;if(e.wind<=0)this.release(e);return}
    let d=dist(e,p),a=angle(e,p);
    e.face=Math.cos(a)>0?1:-1;
    let k=e.boss?patterns[this.zone][this.pattern%patterns[this.zone].length]:e.kind;
    const ranged=['arrow','hex','spit','ring','fan','call','roots','hammers','sky'].includes(k);
    const max=ranged?760:({blink:435,rush:425,swoop:176,slam:e.boss?161:104,ice:e.boss?173:101,roar:200,quake:146,slash:197})[k]||74;
    if(e.boss&&e.cd<=0&&d>max&&k!=='blink'&&k!=='rush'){
      e.cd=.62;this.fire(e,a,3,.25,206);
      if(d>334){this.telegraph(e,'rush');this.pattern--}
    }
    if(d<max&&e.cd<=0){
      this.telegraph(e,k);return;
    }
    if(e.active<=0){
      let step=e.speed*dt;
      if(ranged&&d<245)a+=Math.PI;
      else if(ranged&&d<426){a+=Math.PI*.5*(e.i%2?-1:1);step*=.57}
      else if(!ranged&&d<e.rad+p.rad+9)step=0;
      e.walk+=step;
      this.move(e,Math.cos(a)*step,Math.sin(a)*step,true);
      if(!e.boss){
        for(const o of this.foes)if(o!==e&&near(e,o,e.rad+o.rad)){
          const t=angle(o,e);this.move(e,Math.cos(t)*dt*87,Math.sin(t)*dt*87);
        }
      }
    }
  }
  projectiles(dt){
    for(const q of this.shots){
      q.x+=Math.cos(q.a)*q.v*dt;q.y+=Math.sin(q.a)*q.v*dt;q.t-=dt;
      if(q.x<60||q.x>1220||q.y<140||q.y>665)q.t=0;
      for(const o of this.props)if(near(o,q,o.rad+q.rad*.6)){
        if(o.solid){q.t=0;this.burst(q,'#ffc460',4);break}
        if(q.friend)this.break(o);
      }
      if(q.t<=0)continue;
      if(q.friend){
        for(const e of this.foes)if(e.spawn<=0&&!q.hits.includes(e.i)&&near(q,e,q.rad+e.rad)){
          this.strike(e,q.n,q.a,96);q.hits.push(e.i);
          if(q.kind==='arrow'&&q.hits.length>=2){q.t=0;break}
        }
      }else if(near(this.p,q,q.rad+this.p.rad)){q.t=0;this.hurt(q.n)}
    }
    this.shots=this.shots.filter(q=>q.t>0);
    for(const t of this.traps){
      t.life-=dt;if(t.life>0)continue;
      const inside=dist(this.p,t);
      if(inside<t.rad&&(t.mode!=='curse'||inside>t.rad*.53))this.hurt(t.n);
      if(t.mode==='lava')for(const e of this.foes)if(near(e,t,t.rad+e.rad*.3))this.hit(e,85,'#ffb654');
      if(t.mode==='bolt'){
        for(const e of this.foes)if(near(e,t,t.rad+e.rad))this.hit(e,82+this.zone*35,'#9bfeff');
        this.fxAt('bolt',{x:t.x+28,y:-45},.33,'#c598ff',8,{tx:t.x,ty:t.y});
      }
      this.fxAt('blast',t,.33,t.mode==='bolt'?'#e98bff':t.mode==='roots'?'#99ff44':'#ff6032',t.rad);this.rumble(4);
    }
    this.traps=this.traps.filter(t=>t.life>0);
    this.drops=this.drops.filter(o=>{
      o.t-=dt;if(near(o,this.p,64)&&this.p.hp<this.cap){this.heal(o.lily?22:14);this.sound('pickup',.29);return false}
      return o.t>0
    });
  }
  terrain(dt){
    if(!this.zone||this.zone===3)return;
    this.terrainTime-=dt;if(this.terrainTime>0)return;
    const p=this.p,z=this.zone;
    this.terrainTime=z===1?6.6:z===4?4.7:5.35;
    if(z===1){
      let pt=this.point();this.drops.push({...pt,t:5.7,id:8,lily:true});
      this.danger(p,90,1.08,14,'roots');
    }else if(z===2){
      const x=clamp(p.x,270,1010);
      for(let j=0;j<5;j++)this.danger({x,y:220+j*95},57,1.06+j*.155,16,'lava');
    }else if(z===4){
      const a=this.rnd()*TAU;
      for(let i=0;i<4;i++)this.danger(i?polar(p,a+i*TAU/3,154):p,77,1.05+i*.09,15,'bolt');
    }else if(z===5){
      const q=bound(polar(p,this.rnd()*TAU,107));
      this.danger(q,164,1.45,22,'curse');
    }
  }
  update(dt,input){
    if(this.finished)return;
    if(this.stop>0){this.stop-=dt;return}
    this.t+=dt;
    this.fx=this.fx.filter(o=>(o.life-=dt)>0).slice(-360);
    this.red=Math.max(0,this.red-dt);this.shake=Math.max(0,this.shake-dt*42);this.storm=Math.max(0,this.storm-dt);
    if(this.clear){this.clear-=dt;if(this.clear<=0)this.finished='win';return}
    this.after=this.after.filter(s=>{s.wait-=dt;if(s.wait<=0){s.fn();return false}return true});
    this.hero(dt,input);
    for(const e of this.foes)if(e.hp>0)this.enemy(e,dt);
    this.terrain(dt);this.projectiles(dt);
    this.props=this.props.filter(o=>o.solid||o.hp>0);
    this.foes=this.foes.filter(e=>e.hp>0);
    if(this.p.hp<=0){this.finished='lost';return}
    if(this.r.road==='storm'&&(this.hazardTime-=dt)<=0){this.hazardTime=1.93;this.danger(this.p,106,.91,15,'bolt')}
    if(this.r.road==='defense'){
      if((this.enemyTime-=dt)<=0){this.enemyTime=3.45;if(this.foes.length<8)this.addWave()}
      if(this.t<35)return;
    }else if(this.boss){
      if(this.boss.hp>0)return;
    }else{
      if(this.foes.length)return;
      if(this.wave<this.maxWave){
        if(!this.next)this.next=.87;
        this.next-=dt;if(this.next<=0)this.addWave();return;
      }
    }
    this.shots=[];this.traps=[];this.foes=[];this.clear=.82;this.rumble(8);
    this.fxAt('ring',this.p,.82,'#ffc764',550);this.sound('pickup',.56);
  }
}
