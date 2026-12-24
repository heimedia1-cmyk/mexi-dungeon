'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const sources=['world','combat'].map(file=>fs.readFileSync(path.join(__dirname,'public',file+'.js'),'utf8')).join('\n');
const {Battle,initial,startRun,enter,settle,options,gain,maxLife,nextRoads,restart,realmOf,
  roomOf,costumes,taleReward,tales,weapons,gifts,angle,near,dist,reroll,activeDuos}=new Function(sources+
  '\nreturn {Battle,initial,startRun,enter,settle,options,gain,maxLife,nextRoads,restart,realmOf,roomOf,costumes,taleReward,tales,weapons,gifts,angle,near,dist,reroll,activeDuos}')();

function fresh(){
  const m=initial(),r=m.run=startRun(m);
  r.seed=506;
  return {m,r};
}
test('A 60 terem sorrendje, a jutalmak és a nehezebb újrakezdés',()=>{
  let {m,r}=fresh();
  const skins=[];
  for(let f=1;f<=60;f++){
    assert.equal(r.floor,f);
    const fight=new Battle(m,r);
    assert.equal(Boolean(fight.boss),f%10===0);
    if(f%10===7)assert.equal(r.road,'defense');
    if(f%10===5)assert.equal(r.road,'duel');
    settle(m,r,fight);
    if(r.rewards.skin>0){
      assert.equal(costumes[r.rewards.skin][1],f);
      skins.push(r.rewards.skin);
    }
    if(f%10===0)assert.equal(r.stage,'story');
    if(f===60)break;
    r.stage='loot';
    const copy=JSON.parse(JSON.stringify(m)).run;
    assert.deepEqual(options(r),options(copy));
    assert.deepEqual(nextRoads(r),nextRoads(copy));
    if(options(r).length)gain(m,r,options(r)[0]);
    if(roomOf(f)===4)taleReward(m,r,realmOf(f)%2);
    enter(m,r,nextRoads(r)[0]);
    if(f%10===0){
      assert.deepEqual(m.checkpoint,r);
      assert.notEqual(m.checkpoint.boons,r.boons);
    }
  }
  assert.deepEqual(skins,[1,4,5,2,3,6,7]);
  assert.equal(m.bosses,6);
  assert.equal(m.wins,1);
  assert.equal(startRun(m).cycle,1);
  for(const [k,v] of Object.entries(r.boons))assert.ok(v<=gifts[k][3]);
});
test('A vereség az előző kapura visz vissza, az állandó fejlesztések megmaradnak',()=>{
  const {m,r}=fresh();
  Object.assign(r,{floor:10,coins:42,boons:{wind:1},hp:4,saved:true});
  enter(m,r,'coin');
  assert.equal(r.saved,false);
  Object.assign(m,{best:15,bank:123,skin:4});
  m.talents[0]=1;
  Object.assign(r,{floor:16,stage:'lost',hp:0,coins:0});
  r.boons.wind=2;
  const resumed=restart(m);
  assert.equal(resumed.floor,11);
  assert.equal(resumed.boons.wind,1);
  assert.equal(resumed.coins,42);
  assert.equal(resumed.hp,maxLife(m,resumed));
  assert.deepEqual([m.best,m.bank,m.skin,m.deaths],[15,123,4,1]);
});
test('A feltámadás elszámolása a terem befejezésekor történik',()=>{
  const {m,r}=fresh();
  m.talents[4]=1;
  r.extra=1;
  const f=new Battle(m,r);
  for(let i=0;i<2;i++){
    f.p.inv=0;f.hurt(999);
    assert.ok(f.p.hp>0);
  }
  assert.equal(r.extra,1);
  assert.equal(r.saved,false);
  settle(m,r,f);
  assert.equal(r.extra,0);
  assert.equal(r.saved,true);
  const next=new Battle(m,r);
  next.p.inv=0;next.hurt(999);
  assert.equal(next.p.hp,0);
});
test('A hat történet mindkét választása ad jutalmat',()=>{
  assert.equal(tales.length,6);
  for(let z=0;z<6;z++)for(const id of [0,1]){
    const {m,r}=fresh();
    r.floor=z*10+4;r.hp=13;r.stage='tale';
    const before=JSON.stringify(m);
    taleReward(m,r,id);
    assert.notEqual(JSON.stringify(m),before);
    const k=tales[z][8+id];
    if(gifts[k])assert.equal(r.boons[k],1);
    if(k==='storm')assert.deepEqual([r.boons.power,r.rage],[1,100]);
    if(k==='life')assert.deepEqual([r.hp,r.extra],[120,1]);
  }
});
for(let i=0;i<weapons.length;i++)test(weapons[i][0]+' – találat közelről',()=>{
  const {m,r}=fresh();
  m.weapon=i;m.levels[i]=1;
  const f=new Battle(m,r),e=f.foes[0];
  Object.assign(e,{hp:500,x:f.p.x+48,y:f.p.y,spawn:0});
  f.foes=[e];f.attack(e);
  for(let t=0;t<12;t++)f.projectiles(1/90);
  assert.ok(e.hp<500&&e.hp>0);
});
test('Kitérés közben Mexi sérthetetlen és nem hagyhatja el a pályát',()=>{
  const {m,r}=fresh();
  const f=new Battle(m,r);
  f.p.x=115;f.p.inv=0;
  f.update(1/90,{x:-1,y:0,dash:true});
  f.hurt(35);
  assert.equal(f.p.hp,120);
  assert.ok(f.p.dashCD>0);
  for(let i=0;i<20;i++)f.update(1/90,{x:-1,y:0});
  assert.ok(f.p.x>=103);
});

const empty={x:0,y:0};
function fixture(road,floor=2){
  const {m,r}=fresh();
  Object.assign(r,{road,floor});
  return {m,r,f:new Battle(m,r)};
}
test('A villámvihar üres pályán és megjelenés közben nem veszik el',()=>{
  const {f}=fixture('plain');
  f.p.rage=100;
  f.hero(1/90,{...empty,ult:true});
  assert.equal(f.p.rage,100);
  f.foes[0].spawn=0;
  f.hero(1/90,{...empty,ult:true});
  assert.ok(f.p.rage<100);
});
test('Az utolsó pillanatban elugorva egyszer jár dupla sebzés',()=>{
  const {f}=fixture('plain');
  f.p.inv=0;f.danger(f.p,80,.11,11);
  f.hero(1/90,{x:1,y:0,dash:true});
  assert.equal(f.perfects,1);
  assert.ok(f.focus>0&&f.counter>0);
  const target=f.foes[0];
  Object.assign(target,{spawn:0,hp:5000});
  f.rnd=()=>.96;
  f.strike(target,10,0,0);
  assert.equal(target.hp,4980);
  f.strike(target,10,0,0);
  assert.equal(target.hp,4970);
  const other=fixture('plain').f;
  other.p.inv=0;other.danger(other.p,144,.11,11,'curse');
  other.hero(1/90,{...empty,dash:true});
  assert.equal(other.perfects,0);
});
test('A sorozat egy lendítést egyszer számol, legfeljebb 15% és találatkor megszakad',()=>{
  const {f}=fixture('plain');
  f.foes.forEach(e=>Object.assign(e,{x:f.p.x+30,y:f.p.y,hp:10000,spawn:0}));
  f.attack(f.foes[0]);assert.equal(f.chain,1);
  for(let i=0;i<22;i++)f.chainHit();
  assert.equal(f.chainBonus().toFixed(2),'0.15');
  f.p.inv=0;f.hurt(10);
  assert.equal(f.chain,0);assert.equal(f.bestChain,23);
});
test('Mind a hat főellenfél előre jelzi a fázisváltást',()=>{
  for(let floor=10;floor<=60;floor+=10){
    const {f}=fixture('boss',floor),e=f.boss;
    e.spawn=0;e.hp=e.max*.49;
    f.enemy(e,1/90);
    assert.equal(e.atk,'rage');assert.ok(e.wind>1&&f.signal>0);
    assert.equal(f.shots.length,0);
    for(let i=0;i<112;i++)f.enemy(e,1/90);
    assert.ok(f.shots.length>=12);
    assert.equal(e.phase,1);
  }
});
test('A Holdíj a harmadik nyíllal átüti a fedezéket',()=>{
  const {m,r}=fresh();m.weapon=2;m.levels[2]=1;
  const f=new Battle(m,r),e=f.foes[0];
  f.foes=[e];
  Object.assign(e,{hp:600,x:855,y:f.p.y,spawn:0});
  f.props=[{x:758,y:f.p.y,rad:38,solid:true}];
  for(let n=0;n<3;n++){
    f.attack(e);
    for(let t=0;t<45;t++)f.projectiles(1/90);
    if(n<2)assert.equal(e.hp,600);
  }
  assert.ok(e.hp<600);
});
test('Az égi apport határidőn túl is teljesíthető, a gyorsaságért jár a láda',()=>{
  for(const time of [2,28]){
    const {m,r,f}=fixture('fetch');f.t=time;
    for(let i=0;i<3;i++){
      Object.assign(f.p,{x:f.toy.x,y:f.toy.y});f.update(1/90,empty);
      assert.equal(f.carry,true);
      Object.assign(f.p,f.bed);f.update(1/90,empty);
      assert.equal(f.delivered,i+1);
    }
    assert.ok(f.clear>0);
    assert.equal(f.treasure,time===2);
    settle(m,r,f);
    assert.equal(m.chests,time===2?1:0);
    assert.equal(m.bank,time===2?17:5);
    assert.equal(r.coins,time===2?66:26);
  }
});
test('Rekordpróba alatt az elmentett kampány változatlan',()=>{
  const {m,r}=fresh();
  Object.assign(r,{floor:18,road:'pack',stage:'choice'});
  const before=JSON.stringify(m);
  const quick=startRun(m);quick.road='race';
  const f=new Battle(m,quick);
  f.t=44.99;f.update(1/90,empty);
  for(let i=0;i<100;i++)f.update(1/90,empty);
  assert.equal(f.finished,'win');
  assert.equal(JSON.stringify(m),before);
});
test('Az obeliszkek lerombolása elűzi a maradék őrséget',()=>{
  const {f}=fixture('idols',4);
  const ids=f.foes.filter(x=>x.idol);
  assert.equal(ids.length,3);assert.ok(f.foes.length>3);
  for(const e of ids){e.spawn=0;f.hit(e,100000)}
  f.update(1/90,empty);
  assert.ok(f.clear>0);assert.equal(f.foes.length,0);
});
test('Három mancs az ostromot 20 másodpercre rövidíti',()=>{
  const {f}=fixture('defense',7);
  for(let n=0;n<3;n++){
    f.paw={...f.p};f.update(1/90,empty);
  }
  assert.equal(f.paws,3);
  assert.equal(Math.ceil(f.countdown),20);
  f.countdown=.001;f.update(1/90,empty);
  assert.equal(f.treasure,true);assert.ok(f.clear>0);
});
test('Az áldás újrasorsolása menthető és birodalmanként egy van',()=>{
  const {m,r}=fresh();
  r.stage='loot';const old=options(r);
  assert.ok(reroll(r));
  const picks=options(r);
  assert.equal(picks.length,3);
  assert.ok(picks.every(k=>!old.includes(k)));
  assert.deepEqual(options(JSON.parse(JSON.stringify(r))),picks);
  assert.equal(reroll(r),false);
  r.floor=10;enter(m,r,'plain');r.stage='loot';
  assert.ok(reroll(r));
});
test('Öt áldáspár, a keringő penge pajzzsal lövedéket hárít',()=>{
  const {m,r}=fresh();
  r.boons={shell:1,aura:1,hot:1,cold:1,rush:1,haste:1,echo:1,bolt:1,bite:1,poison:1};
  assert.equal(activeDuos(r).length,5);
  const f=new Battle(m,r);
  f.hero(1/90,empty);
  f.shots.push({...f.orbs[0],a:0,rad:9,v:60,t:1,n:7});
  f.projectiles(1/90);
  assert.equal(f.shots.length,0);
});


test('A feladatok tárgyait nem takarják az alsó érintőgombok',()=>{
  const {f}=fixture('race',1);
  const safe=q=>q.y<370||(q.x>344&&q.x<890);
  for(let i=0;i<200;i++){
    f.delivered=i;f.nextToy();assert.ok(safe(f.toy));
    f.p={...f.p,...f.toy};assert.ok(safe(f.pawPoint()));
  }
});
test('Az újratöltés előtti rövid kitérést megjegyzi, a régi érintést elengedi',()=>{
  for(const [cd,triggered] of [[.06,true],[.58,false]]){
    const {f}=fixture('plain',1);
    f.p.dashCD=cd;
    f.hero(1/90,{...empty,dash:true});
    for(let i=0;i<8;i++)f.hero(1/90,empty);
    assert.equal(f.p.dash>0,triggered);
    if(!triggered){
      for(let i=0;i<45;i++)f.hero(1/90,empty);
      assert.equal(f.p.dash,0);
    }
  }

});
