'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const sources=['world','combat'].map(file=>fs.readFileSync(path.join(__dirname,'public',file+'.js'),'utf8')).join('\n');
const {Battle,initial,startRun,enter,settle,options,gain,maxLife,nextRoads,restart,realmOf,
  roomOf,costumes,taleReward,tales,weapons,gifts,angle,near,dist}=new Function(sources+
  '\nreturn {Battle,initial,startRun,enter,settle,options,gain,maxLife,nextRoads,restart,realmOf,roomOf,costumes,taleReward,tales,weapons,gifts,angle,near,dist}')();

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
