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
// Lineáris távolság egy szakasztól. A célzás és a veszélyjelzés is használja.
function lineGap(p,a,b){
  const u=b.x-a.x,v=b.y-a.y;
  const t=clamp(((p.x-a.x)*u+(p.y-a.y)*v)/(u*u+v*v||1),0,1);
  return Math.hypot(p.x-a.x-u*t,p.y-a.y-v*t);
}
const isFetch=r=>r.road==='fetch'||r.road==='race';
class Battle{
  constructor(meta,r,sound=()=>{}){
    this.m=meta;this.r=r;this.extra=r.extra;this.saved=r.saved;this.rnd=rng(r.seed);this.sound=sound;
    this.zone=realmOf(r.floor);this.local=roomOf(r.floor);this.b=r.boons;
    const z=this.zone,b=this.b;
    this.cap=maxLife(meta,r);this.t=0;this.kills=0;this.chain=0;this.bestChain=0;this.chainT=0;
    this.perfects=0;this.focus=0;this.counter=0;
    this.fetching=isFetch(r);this.practice=r.road==='race';this.delivered=0;this.treasure=false;this.carry=false;
    this.totems=r.road==='idols';this.paws=0;this.countdown=35;this.nextPaw=4;this.paw=null;
    this.shotId=0;this.recentStrikes=new Set();this.money=0;this.shake=0;this.hits=0;this.red=0;
    this.storm=0;this.enemyTime=3.5;this.hazardTime=2.2;this.clear=0;this.finished='';this.stop=0;
    this.foes=[];this.orbs=[];this.fx=[];this.shots=[];this.traps=[];this.drops=[];this.props=[];this.after=[];
    this.weapon=meta.weapon;this.w=weapons[this.weapon];
    this.strength=(1+.06*meta.talents[1]+.14*(b.edge||0)+.1*(meta.levels[this.weapon]-1))*(1+.07*z);
    this.p={x:640,y:421,rad:19,face:1,hp:r.hp,shield:14*(b.shell||0),rage:r.rage,inv:.65,
      swing:0,combo:0,dx:1,dy:0,dash:0,dashCD:0,barkCD:0,cd:0,run:0,anim:0,aim:0,comboTime:0};
    this.dashTime=.95*(1-.10*(b.haste||0));this.barkTime=4.8*(1-.06*meta.talents[2]);
    this.maxWave=r.road==='boss'?1:r.road==='defense'?Infinity:r.floor===1?1:((this.local>5||z>2?3:2)+(this.local===8?1:0));
    this.terrainTime=3.35;this.ice=[];this.glide={x:0,y:0};
    if(z===3&&!this.fetching){
      const offset=this.rnd()*88;
      this.ice=[{x:398+offset,y:429,rad:102},{x:882-offset,y:350,rad:99}];
    }
    this.wave=0;this.next=0;this.pattern=0;this.count=0;
    if(this.fetching){
      this.bed={x:640,y:440};this.p.x=640;this.p.y=440;
      this.p.inv=1;this.nextToy();this.enemyTime=this.practice?3:2.5;
      if(!this.practice&&this.zone>0){
        this.spawn(0,{x:840,y:320});
        if(this.zone>=3)this.spawn(4,{x:442,y:525});
      }
      this.hazardTime=1.6;this.maxWave=1;this.wave=1;
      this.limit=this.practice?challengeTime:trophyTime(z);
      return;
    }
    if(this.totems){
      this.maxWave=1;
      for(const [x,y] of [[333,428],[640,276],[901,413]]){
        const e=this.spawn(8,{x,y});
        e.idol=true;e.kind='idol';e.rad=40;e.speed=0;
        e.hp=e.max=Math.round(e.max*2.52);e.cd=.75+e.i*.78;
      }
    }
    if(r.road!=='boss'&&!this.totems){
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
  nextToy(){
    const id=this.delivered%3;
    const side=this.delivered%2===0?-1:1;
    // A két alsó sarokban vannak az érintőgombok. A felső íven több a hely.
    const inset=this.rnd()<.42;
    const dx=inset?203+this.rnd()*40:321+this.rnd()*115;
    this.toy={id,x:640+side*dx,y:inset?509+this.rnd()*65:251+this.rnd()*100};
  }
  pawPoint(){
    const choices=[];
    for(const [x,y] of [[263,323],[467,255],[640,362],[804,274],[1020,312],[393,501],[605,553],[841,520]]){
      const o={x,y};
      if(this.props.every(a=>!a.solid||!near(o,a,87)))choices.push(o);
    }
    const far=choices.filter(o=>!near(o,this.p,292));
    const pool=far.length?far:choices;
    return pool[Math.floor(this.rnd()*pool.length)]||{x:640,y:421};
  }
  retrieve(dt){
    const p=this.p;
    if(this.practice&&this.t>=this.limit)return true;
    if(this.carry&&near(p,this.bed,76)){
      this.carry=false;this.delivered++;this.sound('pickup',.5,1.05+this.delivered%3*.15);
      this.fxAt('ring',this.bed,.45,'#ffd663',127);this.burst(this.bed,'#ffec92',18);this.charge(12);
      if(!this.practice&&this.delivered>=3){
        this.treasure=this.t<=this.limit;
        if(this.treasure)this.fxAt('chest',this.bed,1.2,'#ffdf67',96);
        return true;
      }
      this.nextToy();
    }else if(!this.carry&&near(p,this.toy,65)){
      this.carry=true;this.sound('bark',.39,1.26);this.fxAt('ring',this.toy,.33,'#89ffde',82);
      p.dashCD=0;p.dash=0;p.queueDash=0;p.releaseDash=true;
    }
    this.hazardTime-=dt;this.enemyTime-=dt;
    if(this.hazardTime<0){
      this.hazardTime=this.practice?Math.max(.79,2.1-this.delivered*.14):2.5-this.zone*.18;
      const aim=this.carry?this.bed:this.toy;
      this.danger({x:p.x+.36*(aim.x-p.x),y:p.y+.36*(aim.y-p.y)},86,.94,11,'bolt');
    }
    if(this.enemyTime<0&&(this.practice||this.count<9)){
      this.enemyTime=this.practice?3.7:4.7;
      if(this.foes.length<(this.practice?5:3+this.zone%2))this.spawn([0,4,9,12][this.count%4],this.point());
    }
    return false;
  }
  // Csak közelgő, a kiindulópontot valóban eltaláló támadás számít.
  inDanger(){
    const p=this.p;
    if(this.traps.some(t=>t.life<=.215&&near(p,t,t.rad)&&(t.mode!=='curse'||!near(p,t,t.rad*.53))))return true;
    if(this.shots.some(s=>!s.friend&&lineGap(p,s,polar(s,s.a,s.v*Math.min(s.t,.20)))<p.rad+s.rad&&
      !this.props.some(o=>o.solid&&lineGap(o,s,p)<o.rad+s.rad*.6)))return true;
    return this.foes.some(e=>{
      if(e.hp<=0||e.stun>0||e.spawn>0||e.knock>0)return false;
      if(e.rush>0)return lineGap(p,e,polar(e,e.a,785*Math.min(.2,e.rush)))<e.rad+p.rad+11;
      if(e.wind<=0||e.wind>.215)return false;
      if(e.atk==='swoop'||e.atk==='rush')return lineGap(p,e,polar(e,e.a,785*(.23-e.wind)))<e.rad+p.rad+11;
      return e.range>0&&e.atk!=='ring'&&near(p,e,e.range+p.rad*.4);
    });
  }
  perfect(){
    this.perfects++;this.focus=.32;this.counter=1.85;this.charge(13);
    this.p.cd=0;this.p.barkCD=Math.max(0,this.p.barkCD-.82);
    this.fxAt('riposte',this.p,.43,'#87ffe9',132);
    this.sound('pickup',.41,1.4);
  }
  chainHit(){
    this.chain++;this.chainT=2.35;this.bestChain=Math.max(this.chain,this.bestChain);
    if(this.chain%5===0&&this.chain<=15){
      this.fxAt('ring',this.p,.33,'#ffdb6c',76);this.sound('pickup',.24,.87+this.chain/28);
    }
  }
  chainBonus(){return Math.min(3,Math.floor(this.chain/5))*.05}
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
    let hp=boss?[2390,4430,7400,11900,18000,26500][z]:life*(1+z*.64+z*z*.098+.09*(l-1))*(elite?3.5:1);
    hp=Math.ceil(hp*(1+.23*this.r.cycle)*(this.m.settings.assist?.79:1));
    let e={...at,id,boss,elite,hp,max:hp,kind,face:at.x>640?-1:1,rad:boss?54:elite?42:rad,
      speed:(boss?117:speed)*(1+z*.043),dmg:(boss?18:elite?16:dmg)*(1+z*.105+this.r.cycle*.12),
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
    if(this.totems){
      for(let j=0;j<2+Math.floor(this.zone*.5);j++)this.spawn(list[Math.floor(this.rnd()*list.length)],this.point());
      return;
    }
    if(this.r.floor===1){
      this.spawn(0,{x:346,y:509});this.spawn(1,{x:932,y:282});this.spawn(0,{x:704,y:243});return;
    }
    if(this.wave>1)this.number({x:640,y:174},'Új hullám','#fff1bb');
    const n=road==='defense'?3:3+Math.floor(this.zone*.46)+(this.local>3?1:0)+(road==='pack'&&this.wave===1?2:0);
    for(let i=0;i<n;i++){
      // Az őrségben legfeljebb két egyforma típus legyen, ha van választék.
      const options=list.filter(id=>this.foes.filter(e=>e.id===id).length<2);
      const pool=options.length?options:list;
      const id=pool[(this.rnd()*pool.length)|0];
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
    p.hp=Math.max(0,p.hp-n);this.hits++;this.chain=0;this.chainT=0;p.inv=.76;this.red=n?.38:.12;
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
      this.kills++;this.charge(e.boss?30:3);this.money+=e.boss?40:e.elite?14:2;
      if(this.kills%6===0&&this.b.bite)this.heal(this.b.bite*4);
      if(this.kills%3===0&&this.b.bite&&this.b.poison)this.heal(5);
      if(e.idol){
        this.fxAt('riposte',e,.45,'#e38dff',167);
        this.burst(e,'#f99eff',23);this.sound('shatter',.55);
        this.charge(10);
      }
      if(e.boss){
        this.focus=.72;this.sound('shatter',.7,.67);
        this.fxAt('seal',e,1.42,'#ffcc65',205);
      }
      this.fxAt('die',e,.42,'#ff815e',e.rad,{id:e.id,boss:e.boss,idol:e.idol,face:e.face});this.burst(e,'#ff7853',18);
      if(this.rnd()<.075&&!e.boss&&!this.fetching)this.drops.push({x:e.x,y:e.y,id:8,t:8});
      if(this.b.poison){
        this.fxAt('ring',e,.36,'#96fa6d',152);
        for(const m of this.foes)if(m.hp>0&&near(e,m,152))this.hit(m,27*this.b.poison,'#87fc7b');
      }
    }
  }
  strike(e,n,a,push,id=this.shotId){
    if(e.hp<=0||e.spawn>0)return;
    const counter=this.counter>0;
    const crit=counter||this.rnd()<.06+(this.b.luck||0)*.09;
    if(!this.recentStrikes.has(id)){
      this.recentStrikes.add(id);this.chainHit();
      if(this.recentStrikes.size>16)this.recentStrikes.delete(this.recentStrikes.values().next().value);
      // Egy támadás egy töltés, a hosszabb lendítés arányosan többet ér.
      this.charge(7.7*this.w[3]);
    }
    if(counter){
      this.counter=0;
      this.fxAt('riposte',e,.42,'#9bfff1',133);
    }
    this.hit(e,n*(1+this.chainBonus())*(crit?2:1),this.w[6],crit);
    this.rumble(crit?5:1.55);this.stop=counter?.055:crit?.033:.016;
    if(crit||this.weapon===5)this.fxAt('impact',e,.23,crit?'#ffde74':this.w[6],crit?58:36,{a});
    if(push&&!e.boss&&!e.elite&&!e.idol){e.knock=.11;e.push=push;e.pushAngle=a}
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
    this.shots.push({...polar(this.p,a,24),id:this.shotId,pierce:kind==='arrow'&&this.p.combo===3,a,friend:true,n,kind,v:kind==='arrow'?890:645,t:kind==='arrow'?.81:.53,rad:kind==='arrow'?10:29,hits:[]});
  }
  attack(target){
    const p=this.p,w=this.weapon,reach=this.w[4],b=this.b;this.shotId++;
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
        if(w===4&&fin){e.bleed=2.01;e.bleedTick=0;if(!found)this.heal(1)}
        found=true;
      }
      for(const o of this.props)if(!o.solid&&inReach(o))this.break(o);
      if(w===0&&fin)this.bolt(a,n*.52,'wave');
      if(found&&w===3&&fin)this.zap(target||p,n*.7,2,target);
      if(w===5){
        const center=polar(p,a,89);this.fxAt('blast',center,.31,'#ffbf63',fin?167:91);this.rumble(7);
        for(const e of this.foes)if(near(center,e,fin?167:91)){
          if(!inReach(e))this.strike(e,n*.63,a,183);
          if(fin&&!e.boss&&!e.idol&&e.spawn<=0){e.stun=1.1;e.wind=0;e.rush=0}
        }
      }
      this.fxAt(w===3?'thrust':'slash',p,p.anim,this.w[6],reach+15,{a,arc,sign:p.combo===2?-1:1,fin});
      if(found&&target&&dist(target,p)>96)this.move(p,Math.cos(a)*11,Math.sin(a)*11);
    }
    if(fin&&b.bolt&&target&&near(p,target,reach+(target.rad||0)))this.zap(p,24*b.bolt,1);
  }
  hero(dt,input){
    const p=this.p,b=this.b;
    for(const k of ['inv','cd','dashCD','barkCD','swing','comboTime'])p[k]=Math.max(0,p[k]-dt);
    const len=Math.hypot(input.x,input.y);
    p.run=len>.08?1:0;
    if(p.run){p.dx=input.x/len;p.dy=input.y/len;if(Math.abs(p.dx)>.1&&p.swing<=0)p.face=Math.sign(p.dx)}
    // A rövid érintés megmarad, ha közvetlenül az újratöltés vége előtt érkezik.
    if(!input.dash)p.releaseDash=false;
    p.queueDash=(input.dash&&!p.releaseDash) ? .115 : Math.max(0,(p.queueDash||0)-dt);
    p.queueBark=input.bark ? .115 : Math.max(0,(p.queueBark||0)-dt);
    p.queueHit=input.atk ? .12 : Math.max(0,(p.queueHit||0)-dt);
    if(p.queueDash>0&&p.dashCD<=0){
      p.queueDash=0;
      if(p.inv<=0&&this.inDanger())this.perfect();
      p.dashCD=this.dashTime;p.dash=.165;p.inv=Math.max(p.inv,.29);p.ax=p.dx;p.ay=p.dy;p.touched=new Set();
      this.sound('dash',.8,.85);this.fxAt('ring',p,.25,'#79ffed',71);
    }
    if(p.dash>0){
      p.dash-=dt;
      if(!p.trail||this.t-p.trail>.029){p.trail=this.t;this.fxAt('ghost',p,.19,'#7efffc',82,{face:p.face})}
      this.move(p,p.ax*1120*dt,p.ay*1120*dt);
      if(b.rush)for(const e of this.foes)if(near(e,p,72)&&!p.touched.has(e)){p.touched.add(e);this.hit(e,32*b.rush,'#81ffff')}
      if(p.dash<=0&&b.rush&&b.haste){
        this.fxAt('blast',p,.28,'#5affd7',125);
        for(const e of this.foes)if(e.spawn<=0&&near(p,e,125+e.rad)){
          this.hit(e,29*this.strength,'#a2ffe5');
          if(!e.boss&&!e.idol&&!e.elite){e.knock=.12;e.push=365;e.pushAngle=angle(p,e)}
        }
      }
    }else{
      const s=288*(1+.08*(b.haste||0))*(p.swing>0?.81:1)*dt*Math.min(1,len);
      const slip=this.ice.some(o=>near(p,o,o.rad));
      const m=slip?.046:1;
      this.glide.x+=(p.dx*s-this.glide.x)*m;this.glide.y+=(p.dy*s-this.glide.y)*m;
      if(p.run||slip)this.move(p,this.glide.x,this.glide.y);
      let nearest;
      if(p.cd<=0){
        const pool=this.foes.filter(e=>e.hp>0&&e.spawn<=0);
        const score=e=>dist(p,e)-(input.aim&&near(e,input.aim,74)?(this.weapon===2?500:60):0);
        pool.sort((a,b)=>score(a)-score(b));
        nearest=pool[0];
        if(this.weapon===2&&nearest){
          const direct=pool.find(e=>near(p,e,this.w[4])&&!this.props.some(o=>o.solid&&lineGap(o,p,e)<o.rad+6));
          nearest=direct||nearest;
        }else if(nearest&&dist(p,nearest)>this.w[4]+nearest.rad)nearest=pool.find(e=>near(p,e,this.w[4]+e.rad))||nearest;
      }
      if((p.queueHit>0||(this.m.settings.auto&&nearest&&near(p,nearest,this.w[4]+nearest.rad)))&&p.cd<=0){
        if(!nearest||!near(p,nearest,this.w[4]+(nearest?.rad||0))){
          const prop=this.props.find(o=>!o.solid&&near(p,o,134));if(prop)nearest=prop;
          else if(input.aim)nearest=input.aim;
        }
        p.queueHit=0;this.attack(nearest);
      }
    }
    if(p.queueBark>0&&p.barkCD<=0){
      p.queueBark=0;
      p.barkCD=this.barkTime;this.sound('bark',.48,.93);this.rumble(7);
      const bark=(at,echo)=>{
        const col=b.cold?'#78f5ff':'#ffdc75';
        this.fxAt('ring',at,.42,col,246);this.fxAt('ring',at,.3,'#fff6ca',193);
        if(echo&&b.bolt)this.zap(at,35*this.strength,3);
        for(const e of this.foes)if(e.spawn<=0&&e.hp>0&&near(at,e,246+e.rad)){
          if(e.burn>0&&b.cold&&b.hot){
            e.burn=0;this.hit(e,45*this.strength,'#ffb451');
            this.fxAt('impact',e,.34,'#ffb451',82,{a:angle(at,e)});
          }
          this.hit(e,(echo?36*b.echo:53*(1+.35*(b.cold||0)))*this.strength,col);
          if(!e.boss&&!e.idol&&e.spawn<=0){e.knock=.19;e.push=425;e.pushAngle=angle(at,e);e.stun=b.cold?2:.61;e.wind=0;e.rush=0}
          this.charge(1.6);
        }
        this.shots=this.shots.filter(q=>q.friend||!near(at,q,246));
        for(const o of this.props)if(near(o,at,246))this.break(o);
      };
      bark(p,false);if(b.echo)this.schedule(.4,()=>bark(p,true));
    }
    if(input.ult&&p.rage>=100&&this.foes.some(e=>e.hp>0&&e.spawn<=0)){
      p.rage=0;p.inv=Math.max(p.inv,1.1);this.storm=1.2;this.shots=this.shots.filter(q=>q.friend);
      this.fxAt('seal',p,.78,'#74faff',187);this.sound('shatter',.66,.58);
      const lightning=()=>{
        this.rumble(8);
        for(const e of this.foes){
          this.fxAt('bolt',{x:e.x+45,y:-50},.36,'#98eeff',11,{tx:e.x,ty:e.y});
          this.fxAt('blast',e,.3,'#4fc8ff',88);
          this.hit(e,74*this.strength,'#a5ffff',true);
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
      e.wind=e.full=kind==='rage'?1.21:(.82-.09*e.phase);this.pattern++;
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
    if(k==='rage'){
      const v=[189,172,212,190,224,205][z];
      this.fire(e,a,12,TAU/12,v);
      this.fxAt('blast',e,.42,'#ff6355',88);
      if(z===0||z===5){
        const list=realms[z][3];this.spawn(list[0],this.point());this.spawn(list[1],this.point());
      }
      if(z===1||z===2)for(let i=0;i<6;i++)this.danger(bound(polar(e,i*TAU/6,218)),78,1+i*.12,e.dmg,z===1?'roots':'lava');
      if(z===3||z===4||z===5)for(let i=0;i<3;i++)this.schedule(.41*i,()=>{
        if(e.hp>0)this.danger(p,90,.98,e.dmg,z===4?'bolt':z===3?'ice':'curse');
      });
    }else if(k==='rush'||k==='swoop'){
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
    if(e.bleed>0){
      e.bleed-=dt;e.bleedTick-=dt;
      if(e.bleedTick<=0){this.hit(e,5,'#ff647f');e.bleedTick=.5}
    }
    if(e.hp<=0)return;
    if(e.idol){
      if(e.wind>0){
        e.wind-=dt;
        if(e.wind<=0){this.fire(e,e.a,6,TAU/6,175);e.cd=3.4}
      }else if(e.cd<=0){
        this.telegraph(e,'ring');e.range=0;e.full=e.wind=.94;
      }
      return;
    }
    if(e.boss&&e.phase===0&&e.hp<=e.max*.5){
      e.phase=1;e.wind=0;e.rush=0;
      this.fxAt('ring',e,.71,'#ef4744',288);this.rumble(7);
      this.telegraph(e,'rage');this.pattern--;
      this.signal=1.35;
      return;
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
      this.telegraph(e,d>334?'rush':'spit');this.pattern--;return;
    }
    if(d<max&&e.cd<=0){
      this.telegraph(e,k);return;
    }
    if(e.active<=0){
      let step=e.speed*dt;
      const covered=ranged&&this.props.some(o=>o.solid&&lineGap(o,e,p)<o.rad+6);
      if(covered)a+=Math.PI*.48*(e.i%2?-1:1);
      else if(ranged&&d<245)a+=Math.PI;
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
        if(o.solid){
          if(q.pierce)continue;
          q.t=0;this.burst(q,'#ffc460',4);break
        }
        if(q.friend)this.break(o);
      }
      if(q.t<=0)continue;
      if(q.friend){
        for(const e of this.foes)if(e.spawn<=0&&!q.hits.includes(e.i)&&near(q,e,q.rad+e.rad)){
          this.strike(e,q.n,q.a,96,q.id);q.hits.push(e.i);
          if(q.kind==='arrow'&&q.hits.length>=2){q.t=0;break}
        }
      }else if(this.b.shell&&this.orbs.some(pt=>near(pt,q,18+q.rad))){
        q.t=0;this.burst(q,'#6fffff',5);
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
    if(this.fetching||!this.zone||this.zone===3)return;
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
    if(this.stop>0&&!this.practice){this.stop-=dt;return}
    if(this.practice)this.stop=0;
    if(this.focus>0){
      this.focus-=dt;
      if(!this.practice)dt*=.47;
    }
    this.t+=dt;
    this.chainT=Math.max(0,this.chainT-dt);if(!this.chainT)this.chain=0;
    this.counter=Math.max(0,this.counter-dt);
    this.signal=Math.max(0,(this.signal||0)-dt);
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
    if(this.boss&&this.boss.hp<=0){this.finish();return}
    if(this.fetching){
      if(this.retrieve(dt))this.finish();
      return;
    }
    if(this.totems){
      if(!this.foes.some(e=>e.idol)){this.finish();return}
      if((this.enemyTime-=dt)<=0){
        this.enemyTime=4.2;
        if(this.count<14&&this.foes.filter(e=>!e.idol).length<5){
          const list=realms[this.zone][3];this.spawn(list[Math.floor(this.rnd()*list.length)],this.point());
        }
      }
      return;
    }
    if(this.r.road==='storm'&&(this.hazardTime-=dt)<=0){this.hazardTime=1.93;this.danger(this.p,106,.91,15,'bolt')}
    if(this.r.road==='defense'){
      if((this.enemyTime-=dt)<=0){this.enemyTime=3.45;if(this.foes.length<8)this.addWave()}
      this.countdown-=dt;
      if(!this.paw&&this.t>this.nextPaw&&this.paws<3){
        this.paw=this.pawPoint();
      }
      if(this.paw&&near(this.paw,this.p,60)){
        this.countdown-=5;this.paws++;this.nextPaw=this.t+4;
        this.fxAt('ring',this.paw,.37,'#ffbe31',93);this.number(this.paw,'−5 mp','#ffc538',true);
        this.paw=null;this.sound('pickup',.48);
      }
      if(this.countdown>0)return;
      this.treasure=this.paws===3;
      if(this.treasure)this.fxAt('chest',this.p,1.2,'#ffdf67',96);
    }else if(this.boss){
      return;
    }else{
      if(this.foes.length)return;
      if(this.wave<this.maxWave){
        if(!this.next)this.next=.87;
        this.next-=dt;if(this.next<=0)this.addWave();return;
      }
    }
    this.finish();
  }
  finish(){
    this.shots=[];this.traps=[];this.foes=[];this.after=[];this.clear=this.treasure?1.25:this.boss?1.4:.82;this.rumble(8);
    this.fxAt('ring',this.p,.82,'#ffc764',550);this.sound('pickup',.56);
  }
}
