// Reprodukálható harcpróba, a böngészős mentésekhez nem nyúl.
'use strict';
const fs=require('node:fs'),path=require('node:path');
const src=['world','combat'].map(n=>fs.readFileSync(path.join(__dirname,'public',n+'.js'),'utf8')).join('\n');
const {Battle,initial,startRun,dist,angle,near,maxLife,realmOf,weapons}=new Function(src+
  '\nreturn {Battle,initial,startRun,dist,angle,near,maxLife,realmOf,weapons}')();
function trial(floor,weapon,style,seed,road,assist=false){
  const m=initial(),r=m.run=startRun(m),z=realmOf(floor);
  m.settings.assist=assist;
  m.weapon=weapon;
  m.levels[weapon]=1;
  const b=r.boons;
  const ramp=(lv)=>Math.min(lv,z);
  Object.assign(b,{edge:1+z,wind:1+ramp(4),shell:ramp(4),heart:1+z,stone:ramp(4),hot:ramp(3),cold:ramp(2),echo:ramp(3),
    luck:ramp(5),aura:Math.ceil(z/2),rush:ramp(2),bolt:ramp(3),heal:ramp(2),haste:ramp(2),power:ramp(3),bite:ramp(2),poison:ramp(3)});
  Object.assign(r,{floor,seed,road,hp:maxLife(m,r),rage:45});
  const f=new Battle(m,r);
  let u={},loops=0;
  while(!f.finished&&loops++<90*125){
    if(loops%10===1){
      let p=f.p;
      const target=f.foes.filter(e=>e.hp>0).sort((a,b)=>dist(p,a)-dist(p,b))[0];
      const a=target?angle(p,target):0,d=target?dist(p,target):0;
      const dir=d>(weapon===2?320:weapon===3?137:72)?1:0;
      const danger=f.foes.some(e=>e.wind>0&&e.wind<.24&&near(e,p,e.range+24))||
        f.traps.some(t=>t.life<.24&&near(t,p,t.rad))||
        f.shots.some(s=>!s.friend&&near(s,p,88));
      const orbit=style===0?0:style===1?.26:d>255?.27*Math.sin(f.t*2):.5;
      u={x:Math.cos(a)*dir-orbit*Math.sin(a),y:Math.sin(a)*dir+orbit*Math.cos(a),
        atk:true,ult:style>0,dash:style===2&&danger,bark:style>0&&d<216};
    }
    f.update(1/90,u);
  }
  return {time:f.t,hits:f.hits,loss:f.finished==='lost',stuck:!f.finished,used:1-f.p.hp/f.cap,perfect:f.perfects||0};
}
function bench(){
  let count=0,stuck=0;
  const reps=Number(process.argv[2]||2);
  for(const style of [0,1,2]){
    console.log(['Csak támadás','Támadás, mozgás és képességek','Időzített kitéréssel'][style]);
    for(let w=0;w<6;w++){
      const rows=[];
      for(let z=0;z<6;z++)for(let i=0;i<reps;i++)for(const road of ['boss','jewel']){
        let x=trial(10*z+(road==='boss'?10:8),w,style,5060+111*i+4402*z,road);
        rows.push({...x,road});stuck+=Number(x.stuck);count++;
      }
      const avg=(k,only)=>{const a=rows.filter(x=>!only||x.road===only);return (a.reduce((s,x)=>s+Number(x[k]),0)/a.length).toFixed(2)};
      console.log(weapons[w][0], 'boss / terem (mp)',avg('time','boss'),avg('time','jewel'),'találat',avg('hits'),'életvesztés',avg('used'),'vereség',avg('loss'),'pontos kitérés',avg('perfect'));
    }
  }
  console.log('Próbák',count,'időkorlátot elérő harcok',stuck);
}
if(require.main===module)bench();
module.exports={trial};
