'use strict';
const stage=byId('stage'),screenUI=byId('screen'),hud=byId('hud'),bar=byId('tools'),notice=byId('notice');
const demoPhone=window.parent!==window&&new URLSearchParams(location.search).has('touch');
const STORAGE='mexes.six-seals.v1'+(demoPhone?'.preview':'');
let meta=initial(),canSave=true;
try{const old=JSON.parse(localStorage.getItem(STORAGE));if(old?.version===1)meta=old}catch{canSave=false}
const touch=demoPhone||matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0;
let mode='home',returnTo='home',battle=null,menuTab=0,selected=0,toastTimer,artWait=0,skinPage=0;
const held=new Set(),press=new Set(),pointers=new Map();
let stick=null,mouse=null,joy={x:0,y:0};
stage.classList.toggle('touch',touch);
function toast(msg,d=2000){notice.textContent=msg;notice.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>notice.classList.remove('show'),d)}
function save(){try{localStorage.setItem(STORAGE,JSON.stringify(meta));canSave=true}catch{canSave=false;toast('A böngésző nem engedi a mentést.',3400)}}
let context,unlocked=false;
const sounds={},music=new Audio('audio/track.mp3');music.loop=true;music.preload='none';
function syncMusic(){
  music.volume=mode==='battle'?.27:.115;
  if(meta.settings.music&&unlocked&&!document.hidden)music.play().catch(()=>{});
  else music.pause();
}
function unlock(){
  if(!unlocked){
    unlocked=true;
    try{
      context=new (window.AudioContext||window.webkitAudioContext)();
      for(const name of ['dash','shatter','blow','bark','pickup','slash']){
        fetch('audio/'+name+'.mp3').then(r=>r.arrayBuffer()).then(buf=>context.decodeAudioData(buf)).then(buf=>sounds[name]=buf).catch(()=>{});
      }
    }catch{}
    syncMusic();
  }
  if(context?.state==='suspended')context.resume().catch(()=>{});
}
function sound(name,volume=.48,speed=1){
  if(!meta.settings.sound||!context||!sounds[name]||document.hidden)return;
  const src=context.createBufferSource(),gain=context.createGain();
  src.buffer=sounds[name];src.playbackRate.value=speed;gain.gain.value=volume;
  src.connect(gain);gain.connect(context.destination);src.start();
}
const paths={
  left:'M20 12H4l7-7m-7 7 7 7',close:'M5 5l14 14M19 5 5 19',fullscreen:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
  sound:'M3 9h4l5-4v14l-5-4H3z M16 9q3 3 0 6M19 5q6 7 0 14',mute:'M3 9h4l5-4v14l-5-4H3zM16 9l6 6m0-6-6 6',
  pause:'M7 5h3v14H7zM14 5h3v14h-3z',play:'M6 4l13 8-13 8z',
  help:'M9 9a3 3 0 1 1 4 3q-1 0-1 2m0 3v.2M12 2a10 10 0 1 0 .1 0z',
  gear:'M10 2h4l.5 2.5 2 .8 2-1.3 2.5 3-1.5 2 .7 2 2 .4v3l-2.5.6-.8 2 1.2 2-2.8 2-2.3-1.5-2 .5-.6 2h-3L9 19.5l-2-.9L5 20l-2-3 1.5-2-.7-2L2 12V9l2.4-.5 1-2L4 5l3-2 2 1.3zM12 8a4 4 0 1 0 .1 0z',
  sword:'M3 21l5-5m-4-4 8 8m-5-5L18 3l3-.2-.3 3L10 18M4 3l3 1 3 4-2 2-4-4zM14 13l4 4m-5 3 7-7m-4 3 5 5',
  paw:'M7 15c3-6 7-6 10 0 5 5 0 8-3 6l-2-1-2 1C6 23 3 20 7 15zm-5-5a1.6 2.5 -22 1 0 3.2-1A1.6 2.5 -22 1 0 2 10zm5-5a1.7 2.8 0 1 0 3.4 0A1.7 2.8 0 1 0 7 5zm7 0a1.7 2.8 0 1 0 3.4 0A1.7 2.8 0 1 0 14 5zm5 4a1.6 2.5 22 1 0 3.2 1A1.6 2.5 22 1 0 19 9z',
  book:'M12 6Q7 2 2 4v15q5-2 10 2 5-4 10-2V4q-5-2-10 2v15',
  lock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3M12 14v3',check:'M4 12l5 5L20 6',
  wave:'M5 6q6 6 0 12m6-14q8 8 0 16m6-18q10 10 0 20',
  up:'M4 15l8-8 8 8'
};
const svg=n=>'<svg viewBox="0 0 24 24" aria-hidden="true" fill="'+(n==='paw'||n==='play'||n==='pause'?'currentColor':'none')+'" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[n]+'"/></svg>';
function sprite(k,i,c=''){
  if(k==='heroes'&&i>=16){k='extra';i-=16}
  if(k==='treats'){
    const [x,y,w,h]=cuts[i],sx=1254/w*100,sy=1254/h*100;
    return '<span class="sprite '+c+'" style="background-image:url(art/treats.webp);background-size:'+sx+'% '+sy+'%;background-position:'+(100*x/(1254-w))+'% '+(100*y/(1254-h))+'%;aspect-ratio:'+w+'/'+h+'"></span>';
  }
  const [col,row]=grids[k];
  return '<span class="sprite '+c+'" style="background-image:url(art/'+k+'.webp);background-size:'+col*100+'% '+row*100+'%;background-position:'+(i%col*100/(col-1))+'% '+Math.floor(i/col)*100/(row-1)+'%"></span>';
}
const item=(i,c)=>sprite('items',i,c);
const btn=(a,s,c='',attrs='')=>'<button type="button" class="'+c+'" data-do="'+a+'" '+attrs+'>'+s+'</button>';
const icon=(a,n,title)=>btn(a,svg(n),'icon','aria-label="'+title+'" title="'+title+'"');
const gem=n=>'<span class="token" title="Kristály">'+item(7)+n+'</span>';
const coin=n=>'<span class="token" title="Arany">'+item(6)+n+'</span>';
const ribbon=(a,t,c='')=>btn(a,'<span>'+t+'</span>','ribbon '+c);
const label=s=>'<div class="eyebrow">'+s+'</div>';
const title=s=>'<h2>'+s+'</h2>';
const actions=s=>'<footer>'+s+'</footer>';
const heading=(s,t)=>label(s)+title(t);
const note=s=>'<p class="note">'+s+'</p>';
const frame=(body,c='')=>'<section class="frame '+c+'">'+body+'</section>';
const two=(left,right)=>'<div class="two"><div class="drawing">'+left+'</div><div class="story">'+right+'</div></div>';
const timeString=t=>Math.floor(t/60)+' perc '+Math.floor(t%60)+' mp';
function clearControls(){
  held.clear();press.clear();pointers.clear();mouse=null;stick=null;joy={x:0,y:0};
  byId('joystick')?.removeAttribute('style');const nub=byId('nub');if(nub)nub.style.transform='';document.querySelectorAll('.down').forEach(el=>el.classList.remove('down'));
}
function tools(){
  const muted=!meta.settings.sound&&!meta.settings.music;
  const audioBtn=icon('mute',muted?'mute':'sound',muted?'Hang bekapcsolása':'Némítás');
  const fullscreenBtn=document.fullscreenEnabled?icon('full','fullscreen','Teljes képernyő'):'';
  if(mode==='battle')bar.innerHTML=icon('pause','pause','Szünet');
  else if(mode==='home')bar.innerHTML=audioBtn+fullscreenBtn+icon('settings','gear','Beállítások');
  else if(mode==='pause')bar.innerHTML=audioBtn+fullscreenBtn+icon('resume','close','Folytatás');
  else if(['forge','looks','journal','settings','help'].includes(mode))bar.innerHTML=icon('back','close','Vissza');
  else if(mode==='load')bar.innerHTML='';
  else bar.innerHTML=icon('home','left','Főmenü');
}
function view(key,body='',cls=''){
  clearControls();mode=key;stage.dataset.mode=key;
  stage.classList.toggle('playing',key==='battle');
  stage.classList.toggle('onfield',!!battle&&['battle','pause','lost','loot','choice','shop','bonus','story'].includes(key));
  hud.hidden=key!=='battle';screenUI.innerHTML=body;
  screenUI.className=cls;tools();syncMusic();notice.classList.remove('show');
  if(key!=='battle')board.style.cursor='default';
  else board.style.cursor='crosshair';
}
function home(){
  artWait++;battle=null;returnTo='home';ctx.clearRect(0,0,1280,720);
  let r=meta.run;
  const menuBtn=(action,n,s)=>btn(action,svg(n)+'<span>'+s+'</span>','entry');
  const menu='<nav class="menu" aria-label="Főmenü">'+
    ribbon('start',svg('play')+(r?'Folytatás':meta.wins?'Új kihívás':'Kaland indítása'),'mainplay')+
    menuBtn('forge','sword','Fegyvertár')+menuBtn('looks','paw','Skinek')+menuBtn('journal','book','Krónika')+
    '</nav>';
  const race=btn('sprint',sprite('treats',1,'ball')+'<span>Égi apport<small>'+(meta.record?'Rekord • '+meta.record+' tárgy':'Rekordpróba • 45 mp')+'</small>','sprint');
  view('home',menu+race+'<div class="bottom">'+btn('help',svg('help')+'Irányítás','keyhelp')+(r?'<span class="progress">'+r.floor+'. terem &nbsp; ◆ &nbsp; '+realms[realmOf(r.floor)][0]+'</span>':'')+'</div>');
  if(!canSave)toast('A böngészőben nem érhető el mentés.',3500);
}
function help(){
  const row=(text,name,desc)=>'<li><kbd>'+text+'</kbd><span><b>'+name+'</b>'+desc+'</span></li>';
  const list=row(touch?'Bal kar':'W A S D','Mozgás','A nyilak is működnek.')+
    row(touch?'Fegyver':'Bal klikk / J','Támadás','Nyomva tartva hármas kombó. Célzás a legközelebbi ellenfélre.')+
    row(touch?'Csizma':'Szóköz','Kitérés','Találat előtt ugorj! A pontos kitérés után a következő találat duplán sebez.')+
    row(touch?'Mancs':'Jobb klikk / K','Hangrobbanás','Ellöki a közeli ellenfeleket és semlegesíti a lövedékeket.')+
    row(touch?'Villám':'Q / L','Villámvihar','Ha a sárga sáv megtelt, három villámcsapás ér minden ellenfelet.')+
    row(touch?'Szünet':'Esc / P','Szünet','A beállításokban automatikus támadás és könnyítés is van.');
  view('help',frame(heading('Gyors útmutató','Irányítás')+'<ul class="guide">'+list+'</ul>'+note('Öt találatonként +5% fegyversebzést kapsz, legfeljebb +15%-ot. A sorozat megszakad, ha eltalálnak vagy 2,35 mp-ig nem találsz célba.')+actions(ribbon('back','Értem'))));
}
function settings(){
  const rows=[['sound','Hangeffektek'],['music','Zene'],['shake','Képremegés találatkor'],['auto','Automatikus támadás'],['assist','Könnyített harc']];
  view('settings',frame(heading('Mexés','Beállítások')+'<div class="switches">'+rows.map(([k,t])=>btn('toggle-'+k,t+'<i class="toggle">'+(meta.settings[k]?'BE':'KI')+'</i>',meta.settings[k]?'on':'','aria-pressed="'+meta.settings[k]+'"')).join('')+'</div>'+note('Könnyített harcban kisebb sebzést kapsz. Az ellenfelek a következő teremtől kevesebb élettel indulnak.')+actions(ribbon('back','Vissza')),'narrow'));
}
function journal(){
  let list=realms.map((z,i)=>'<div class="realm '+(meta.best>=(i+1)*10?'done':meta.best>=i*10?'now':'future')+'">'+sprite('bosses',i)+'<div><small>'+roman[i]+' · '+(i*10+1)+'–'+(i*10+10)+'. terem</small><h3>'+z[0]+'</h3><span>'+z[1]+'</span></div>'+svg(meta.best>=(i+1)*10?'check':meta.best>=i*10?'sword':'lock')+'</div>').join('');
  view('journal',frame(heading('A hat pecsét','Krónika')+'<div class="realms">'+list+'</div><div class="stats">'+[['Legjobb terem',meta.best],['Legyőzött ellenfél',meta.kills],['Hibátlan terem',meta.flawless],['Vereség',meta.deaths],['Legjobb sorozat',meta.comboBest||0],['Pontos kitérés',meta.perfects||0],['Ládák',meta.chests||0],['Győzelem',meta.wins]].map(([k,v])=>'<span><b>'+v+'</b>'+k+'</span>').join('')+'</div>'+actions(ribbon('back','Vissza'))));
}
function looks(){
  const cards=costumes.map(([name,req,t],i)=>{
    if(Math.floor(i/4)!==skinPage)return '';
    const unlocked=meta.best>=req,active=meta.skin===i;
    return btn('skin-'+i,sprite('heroes',i*4,'figure')+'<h3>'+name+'</h3>'+note(active?'Kiválasztva':unlocked?'Felveszem':t)+'<i>'+svg(active?'check':unlocked?'paw':'lock')+'</i>',
      'card look '+(active?'active':!unlocked?'locked':''),unlocked?'':'disabled');
  }).join('');
  view('looks',frame(heading('Mexi ruhatára &nbsp; ◆ &nbsp; '+(skinPage+1)+' / 2','Skinek')+'<div class="cards looks">'+cards+'</div>'+actions(btn('page-0','Alap és ünnepi','textbtn '+(skinPage===0?'chosen':''))+ribbon('back','Vissza')+btn('page-1','Különleges','textbtn '+(skinPage===1?'chosen':'')))));
}
function upgradeInfo(){
  const i=selected,w=weapons[i],p=perks[i],lvl=menuTab?meta.talents[i]:meta.levels[i];
  const max=menuTab?p[3]:5,cost=menuTab?p[4]+lvl*10:lvl>0?24+lvl*16:w[1];
  return {i,w,p,lvl,max,cost};
}
function forge(){
  let {i,w,p,lvl,max,cost}=upgradeInfo();
  const tabs='<div class="tabs">'+['Fegyverek','Képességek'].map((s,i)=>btn('tab-'+i,s,menuTab===i?'sel':'')).join('')+gem(meta.bank)+'</div>';
  const list=(menuTab?perks:weapons).map((obj,j)=>{
    const level=menuTab?meta.talents[j]:meta.levels[j];
    return btn('show-'+j,item(menuTab?obj[1]:j)+'<span>'+obj[0]+'</span>'+(menuTab?'<b>'+level+' / '+obj[3]+'</b>':meta.weapon===j?svg('check'):level?'<b>'+level+'.</b>':svg('lock')),'piece '+(j===i?'selected':''));
  }).join('');
  const buy=btn('buy',(lvl||menuTab?'Fejlesztés':'Feloldás')+' '+gem(cost),'price',meta.bank<cost?'disabled':'');
  const equip=menuTab||!lvl?'':i===meta.weapon?'<b class="equipped">'+svg('check')+' Felszerelve</b>':ribbon('equip','Használom');
  const info=item(menuTab?p[1]:i,'bigitem')+title(menuTab?p[0]:w[0])+note(menuTab?p[2]+(i===4?'.':' szintenként.'):w[5])+
    '<div class="level">'+Array.from({length:max},(_,j)=>'<i class="'+(j<lvl?'fill':'')+'"></i>').join('')+'</div>'+
    '<small>'+(menuTab?lvl+' / '+max+' szint':lvl?'Fegyverbónusz +'+10*(lvl-1)+'%':'Még nincs feloldva')+'</small>'+
    '<div class="purchase">'+(lvl<max?buy:'<b>Max. szint</b>')+equip+'</div>';
  view('forge',frame(heading('A bilétakovács műhelye','Fegyvertár')+tabs+'<div class="armory"><div class="pieces">'+list+'</div><div class="preview">'+info+'</div></div>','forge'));
}
function buy(){
  const {i,lvl,max,cost}=upgradeInfo();
  if(meta.bank<cost||lvl>=max)return;
  meta.bank-=cost;
  if(menuTab){
    meta.talents[i]++;
    if(i===0&&meta.run)meta.run.hp+=12;
  }else{
    meta.levels[i]++;if(!lvl)meta.weapon=i;
  }
  sound('pickup');save();forge();
}
function sprintMenu(){
  battle=null;texture('haven');
  const best=meta.record||0;
  const left='<div class="sprintBadge">'+sprite('treats',3,'bedArt')+sprite('treats',0,'slipperArt')+sprite('treats',1,'ballArt')+sprite('treats',2,'boneArt')+'</div>';
  const info=heading('Rekordpróba &nbsp; ◆ &nbsp; 45 mp','Égi apport')+
    '<p>Máté papucsa megint eltűnt. Hozz vissza minél több tárgyat, mielőtt észreveszi!</p>'+
    note('Fuss a tárgyhoz, majd kövesd a nyilat a piros fekhelyig. Ha felveszel valamit, újra kitérhetsz. Az ellenfelek közben támadnak.')+
    note('A próba külön fut. A kalandod mentése érintetlen marad.')+
    '<b class="newskin">Egyéni rekord &nbsp; ◆ &nbsp; '+best+' tárgy</b>'+
    actions(ribbon('race','Indítás')+btn('home','Vissza','textbtn'));
  view('sprint',frame(two(left,info),'storyframe'));
}
function sprintEnd(){
  const f=battle,score=f.delivered,record=score>(meta.record||0);
  meta.record=Math.max(meta.record||0,score);save();
  const left=sprite('treats',record?8:5,'heroart');
  const info=heading(record?'Új egyéni rekord':f.finished==='lost'?'Elfogyott az életerőd':'Lejárt az idő','Égi apport')+
    '<p>Hazavitt tárgyak &nbsp; <b>'+score+'</b></p>'+note('Rekordod '+meta.record+' tárgy. '+f.perfects+' pontos kitérés és '+f.kills+' legyőzött ellenfél.')+
    actions(ribbon('race','Még egyszer')+btn('home','Főmenü','textbtn'));
  view('result',frame(two(left,info),'storyframe'));
}
function intro(){
  const r=meta.run,z=realmOf(r.floor),zone=realms[z];
  let info=heading(roman[z]+'. birodalom &nbsp; ◆ &nbsp; '+r.floor+'. terem',zone[0])+
    '<p>'+zone[4]+'</p>'+note(z?realmRules[z]+' Vereség után innen folytatod.':touch?'Mozogj a bal karral. Tartsd nyomva a fegyvert, a csizmával pedig térj ki!':'Mozgás WASD-vel. Tartsd nyomva a bal egérgombot, a szóközzel pedig térj ki!')+
    actions(ribbon('go','Csatába!')+btn('help','Irányítás','textbtn'));
  view('intro',frame(two(sprite('heroes',meta.skin*4+3,'heroart'),info),'storyframe'));
}
function narrative(){
  const r=meta.run,z=realmOf(r.floor),zone=realms[z],end=r.floor===60,reward=r.rewards;
  let info=heading(end?'Mind a hat pecsét megtört':roman[z]+'. pecsét &nbsp; ◆ &nbsp; megszerezve',end?'Irány haza!':zone[1])+
    '<p>'+zone[5]+'</p>'+(reward.skin>0?'<b class="newskin">Új skin • '+costumes[reward.skin][0]+'</b>':'')+
    note(end?r.kills+' ellenfél · '+r.falls+' vereség · '+timeString(r.seconds):'A következő birodalomban teljes életerővel indulsz.')+
    actions(ribbon('storyend',end?'Befejezés':'A kapuhoz'));
  view('story',frame(two(end?sprite('heroes',meta.skin*4,'heroart'):sprite('bosses',z,'heroart'),info),'storyframe'));
}
function loot(){
  const r=meta.run,rr=r.rewards,bonus=r.stage==='bonus';
  const picks=options(r).map(k=>{
    const a=gifts[k],level=r.boons[k]||0,extra=Math.min(a[3]-level,!bonus&&r.road==='pack'?2:1);
    const duo=!level&&twin(r,k);
    const hint=duo?'<div class="pair"><b>◆ '+duo[2]+'</b> '+duo[3]+'</div>':'';
    return btn('bless-'+k,item(a[0],'reward')+label(level?level+'. → '+(level+extra)+'. szint':extra>1?'Dupla áldás':'Új áldás')+
      '<h3>'+a[1]+'</h3>'+note(a[2])+(r.road==='pack'&&!bonus&&extra===1?'<b>+15 kristály</b>':'')+hint,'card gift boon'+(duo?' paired':''),'style="--pair:'+(duo?duo[4]:'#85dec7')+'"');
  }).join('');
  let result=bonus?'Az árus ajándéka':r.floor+'. terem &nbsp; ◆ &nbsp; '+(rr.flawless?'Hibátlan győzelem':'Győzelem');
  const roll=canRoll(r)?btn('roll','Új kínálat · 1 / világ','textbtn reroll','title="Birodalmanként egy ingyenes újrasorsolás"'):'';
  const stat=(rr.chain>=3?' · '+rr.chain+'× sorozat':'')+(rr.perfect?' · '+rr.perfect+' pontos kitérés':'');
  if(!bonus&&stat)result+=stat;
  view(r.stage,frame(heading(result,picks?'Válassz áldást!':'Minden áldás a tiéd')+
    '<div class="cards">'+(picks||ribbon('rest','Tovább'))+'</div>'+
    (bonus?'':'<div class="prize">'+(rr.chest?sprite('treats',8,'boxIcon'):'')+coin('+'+rr.coins)+gem('+'+rr.crystal)+'<span>'+item(8)+r.hp+' / '+maxLife(meta,r)+'</span>'+(rr.skin>0?'<b class="newskin">Új skin • '+costumes[rr.skin][0]+'</b>':'')+roll+'</div>'),'prizes'));
}
function pathStrip(r){
  const n=roomOf(r.floor+1);
  return '<div class="trail" aria-label="Következő terem '+n+' / 10">'+Array.from({length:10},(_,i)=>{
    const x=i+1;
    const icon=x===10?sprite('bosses',realmOf(r.floor+1)):x===5?item(1):x===7?item(15):x===2?sprite('treats',0):String(x);
    return '<i class="'+(x<n?'done':x===n?'current':'')+'">'+(x<n?svg('check'):icon)+'</i>';
  }).join('')+'</div>';
}
function choice(){
  const r=meta.run,list=nextRoads(r),z=realmOf(r.floor+1);
  const html=list.map(k=>{
    const [name,id,desc]=roads[k],boss=k==='boss';
    const icon=boss?sprite('bosses',z,'reward'):k==='fetch'||k==='idols'?sprite('treats',id,'reward'):item(id,'reward');
    const plus=k==='fetch'?'<b>'+trophyTime(z)+' mp alatt +40 arany és 12 kristály</b>':'';
    const bossHint=['A roham elől oldalra térj ki.','Maradj mozgásban, amikor gyökerek törnek elő.','A földrengés körei között keress rést.','Az ugrása után fuss ki a körből.','A lila villámokat vezesd a sárkányra.','Az átokgyűrű közepe biztonságos.'][z];
    return btn('road-'+k,icon+'<h3>'+(boss?realms[z][1]:name)+'</h3>'+note(boss?bossHint:desc)+plus+'<strong>'+(boss?'Kihívás':'Belépés')+' ›</strong>','card gift road '+k);

  }).join('');
  const visit=[3,6,9].includes(roomOf(r.floor));
  view('choice',frame(heading((r.floor+1)+'. terem &nbsp; ◆ &nbsp; '+realms[z][0],list.length>1?'Merre tovább?':roads[list[0]][0])+pathStrip(r)+
    '<div class="cards">'+html+'</div>'+actions((visit?ribbon('shop','Vándorárus'):'')+coin(r.coins)+gem(meta.bank)+btn('forge','Fegyvertár','textbtn')+btn('looks','Skinek','textbtn'))));
}
function tale(){
  const r=meta.run,t=tales[realmOf(r.floor)];
  const buttons=[0,1].map(i=>{
    const j=i*3+2,k=t[8+i]==='storm'?'power':t[8+i],full=gifts[k]&&r.boons[k]>=gifts[k][3];
    const capped=r.extra>=2&&(k==='life'||k==='extra');
    const text=capped?(k==='life'?'Teljes gyógyulás és ':'')+'+30 kristály':full?(k==='power'?'Teljes vihartöltés és ':'')+'+30 kristály':t[j+2];
    return btn('tale-'+i,item(t[j],'reward')+'<h3>'+t[j+1]+'</h3>'+note(text),'card gift');
  });
  view('tale',frame(heading('Útközben &nbsp; ◆ &nbsp; '+realms[realmOf(r.floor)][0],t[0])+note(t[1])+'<div class="cards">'+buttons.join('')+'</div>'));
}
function shop(){
  let r=meta.run;
  const cards=market.map(([id,n,d,c],i)=>{
    const sold=r.bought?.includes(i),full=(i===0&&r.hp===maxLife(meta,r))||(i===2&&!options(r).length)||(i===3&&r.extra>=2);
    return btn('trade-'+i,item(id,'reward')+'<h3>'+n+'</h3>'+note(d)+'<strong>'+(sold?'Elkelt':full?(i===0?'Teljes élet':i===3?'Van két csengőd':'Minden áldás megvan'):coin(c))+'</strong>','card gift',sold||full||c>r.coins?'disabled':'');
  }).join('');
  view('shop',frame('<header class="fox">'+sprite('treats',6,'foxArt')+'<div>'+heading(r.hp+' / '+maxLife(meta,r)+' élet &nbsp; ◆ &nbsp; '+r.extra+' csengő','Róka Rudi boltja')+'</div></header>'+'<div class="cards market">'+cards+'</div>'+actions(coin(r.coins)+gem(meta.bank)+ribbon('leave','A kapuhoz'))));
}
function trade(i){
  const r=meta.run;r.bought??=[];
  if(r.bought.includes(i)||r.coins<market[i][3]||(i===2&&!options(r).length)||(i===3&&r.extra>=2))return;
  r.bought.push(i);r.coins-=market[i][3];sound('pickup');
  if(i===0)r.hp=Math.min(maxLife(meta,r),r.hp+50);
  if(i===1)meta.bank+=15;
  if(i===2)r.stage='bonus';
  if(i===3)r.extra++;
  save();resumeStage();
}
function lost(){
  const r=meta.run;
  view('lost',frame(heading(r.floor+'. terem &nbsp; ◆ &nbsp; Vereség','Még egy kört?')+
    '<div class="loss">'+sprite('heroes',meta.skin*4,'figure')+'<div><p>A birodalom elejéről folytathatod a kalandot. A következő csata helyszíne a '+(realmOf(r.floor)===0?'legelső':(realmOf(r.floor)*10+1)+'.')+' terem. A kristályaid, a felszerelésed és a korábbi birodalmak áldásai megmaradtak.</p>'+gem(meta.bank)+'</div></div>'+
    actions(ribbon('retry','Újra neki!')+btn('forge','Fegyvertár','textbtn')+btn('home','Főmenü','textbtn')),'narrow'));
}
function pause(){
  if(!battle)return home();
  const r=battle.r;
  if(battle.practice){
    view('pause',frame(heading('Égi apport','Szünet')+note(battle.delivered+' hazavitt tárgy. A folytatással tovább fut az idő.')+
      actions(ribbon('resume','Folytatás')+btn('home','Kilépés','textbtn')),'narrow'));
    return;
  }
  const duo=activeDuos(r).map(d=>'<b style="color:'+d[4]+'">'+d[2]+'</b>').join(' &nbsp; ');
  view('pause',frame(heading(r.floor+'. terem &nbsp; ◆ &nbsp; '+realms[realmOf(r.floor)][0],'Szünet')+
    '<div class="summary">'+item(meta.weapon)+weapons[meta.weapon][0]+coin(r.coins)+gem(meta.bank)+'</div>'+
    '<div class="blessings">'+(Object.entries(r.boons).map(([k,l])=>'<span title="'+gifts[k][2]+'">'+item(gifts[k][0])+gifts[k][1]+' '+l+'</span>').join('')||'A terem végén választhatsz áldást.')+'</div>'+
    (duo?'<div class="duoList">'+duo+'</div>':'')+note(battle.fetching?roads.fetch[2]:battle.totems?roads.idols[2]:realmRules[realmOf(r.floor)])+note('A főmenüből a jelenlegi terem elejétől folytathatod.')+actions(ribbon('resume','Folytatás')+btn('help','Irányítás','textbtn')+btn('settings','Beállítások','textbtn')+btn('home','Főmenü','textbtn')),'pause'));
}
function resumeStage(){
  const r=meta.run;
  if(!r)return home();
  switch(r.stage){
    case 'intro':return intro();
    case 'ready':return startBattle();
    case 'lost':return lost();
    case 'shop':return shop();
    case 'tale':return tale();
    case 'story':return narrative();
    case 'choice':return choice();
    default:return loot();
  }
}
function goBack(){
  if(returnTo==='pause')return pause();
  if(returnTo==='home')return home();
  resumeStage();
}
function startBattle(r=meta.run){
  r.stage='ready';if(r.road!=='race')save();
  const im=texture(arenaKey(r));
  const needed=[im,art.treats,art.fiends,meta.skin<4?art.heroes:texture('extra'),art.props,art.items,art.bosses];
  if(!needed.every(ready)){
    const id=++artWait;
    view('load','<h2>A kapu megnyílik…</h2>');
    Promise.all(needed.map(x=>x.decode())).then(()=>{
      if(id===artWait)startBattle(r);
    }).catch(()=>{
      if(id!==artWait)return;
      for(const [k,v] of Object.entries(art))if(!ready(v)){delete art[k];texture(k)}
      home();toast('A pálya betöltése megszakadt. Nyomj a Folytatásra!',3800);
    });return;
  }
  battle=new Battle(meta,r,sound);makeHud();resume();
  if(battle.fetching)toast('Vedd fel a tárgyat, és vidd a fekhelyre!',2300);
  else if(battle.totems)toast('Pusztítsd el a három lila obeliszket!',2600);
  else if(r.floor===1&&r.falls===0)toast(touch?'Bal kar • mozgás     Kard • támadás     Csizma • kitérés':'WASD  •  Mozgás      Bal klikk  •  Támadás      Szóköz  •  Kitérés',3400);
  else if(r.road==='defense')toast('Keress arany mancsokat! Mancsonként −5 mp.',2600);
  else if(!battle.boss)toast(roads[r.road][0],1250);
}
function resume(){
  view('battle');resizeBoard();paint(battle);refreshHud();last=performance.now();accum=0;
}
function makeHud(){
  const f=battle,r=f.r,z=f.zone;
  const control=(k,g,n,kbd)=>'<button aria-label="'+n+'" title="'+n+'" class="skill '+k+'" data-key="'+k+'">'+g+'<span class="cool"></span><kbd>'+kbd+'</kbd></button>';
  hud.innerHTML='<div class="status">'+sprite('heroes',meta.skin*4,'portrait')+
    '<div class="vitals"><div class="life"><i id="hp"></i><b id="hpval"></b></div><div class="rage"><i id="power"></i></div></div></div>'+
    '<div class="location"><small>'+(f.practice?'Rekordpróba':roman[z]+' &nbsp; ◆ &nbsp; '+r.floor+'. terem')+'</small><h3>'+(f.boss?realms[z][1]:f.fetching?'Égi apport':f.totems?roads.idols[0]:realms[z][0])+'</h3>'+ 
    (f.boss?'<div class="bossLife"><i id="bossHp"></i></div>':'<b id="waves"></b>')+'</div>'+
    '<div class="wallet">'+(f.practice?sprite('treats',5,'recordIcon')+'<b>Rekord &nbsp; '+(meta.record||0)+'</b>':coin('<b id="money"></b>')+gem(meta.bank))+'</div>'+
    '<div class="streak" id="streak" hidden></div><div class="shout" id="shout" hidden></div><div class="resurrections" id="revives"></div>'+ 
    '<div id="joystick"><div id="nub"></div></div>'+
    '<div class="skills">'+control('dash',item(12),'Kitérés','Szóköz')+control('bark',svg('paw'),'Ugatás','K')+control('ult',item(9),'Villámvihar','Q')+control('atk',item(f.weapon),'Támadás','J')+'</div>';
  for(const el of hud.querySelectorAll('.skill')){
    el.onpointerdown=e=>{
      e.preventDefault();if(mode!=='battle')return;
      el.setPointerCapture(e.pointerId);pointers.set(e.pointerId,el.dataset.key);press.add(el.dataset.key);el.classList.add('down');
    };
    el.onlostpointercapture=upPointer;
  }
}
function refreshHud(){
  const f=battle,p=f.p;
  if(touch){
    hud.classList.toggle('nearSkills',p.x>885&&p.y>362);
    hud.classList.toggle('nearStick',p.x<349&&p.y>402);
  }
  byId('hp').style.width=100*p.hp/f.cap+'%';
  byId('power').style.width=p.rage+'%';
  byId('hpval').textContent=Math.ceil(p.hp)+' / '+f.cap+(p.shield>0?'  +'+Math.round(p.shield):'');
  if(!f.practice)byId('money').textContent=f.r.coins+f.money;
  const revives=f.extra+(meta.talents[4]&&!f.saved?1:0);
  byId('revives').textContent=revives?'♥ '+revives+' feltámadás':'';
  const streak=byId('streak');
  streak.hidden=f.chain<2;
  if(!streak.hidden){
    const plus=Math.round(f.chainBonus()*100);
    streak.textContent=f.chain+'×'+(plus?'  +'+plus+'%':' sorozat');
    streak.style.setProperty('--left',100*f.chainT/2.35+'%');
  }
  const shout=byId('shout');
  const msg=f.clear?(f.treasure?'Kincsesláda!':f.boss?'Pecsét megszerezve!':''):f.signal>0?'Dühroham!':f.counter>0?'Pontos kitérés  ·  dupla sebzés':p.rage>=100?(touch?'Villámvihar kész':'Q  ·  Villámvihar kész'):'';
  shout.hidden=!msg;shout.classList.toggle('danger',f.signal>0);shout.textContent=msg;
  if(f.boss)byId('bossHp').style.width=Math.max(0,100*f.boss.hp/f.boss.max)+'%';
  else{
    let label=f.wave+' / '+f.maxWave+'   hullám';
    if(f.r.road==='defense')label=Math.max(0,Math.ceil(f.countdown))+' mp  ◆  '+f.paws+' / 3 mancs';
    if(f.totems)label='Obeliszk  '+(3-f.foes.filter(e=>e.idol).length)+' / 3';
    if(f.fetching&&f.clear)label=f.delivered+' hazavitt tárgy';
    else if(f.fetching)label=f.delivered+(f.practice?' tárgy':' / 3')+'  ◆  '+(f.carry?'Irány a fekhely!':'Vedd fel!')+(f.limit>f.t?'  ◆  '+Math.ceil(f.limit-f.t)+' mp':'');
    byId('waves').textContent=label;
  }
  for(const k of ['dash','bark','ult']){
    const el=hud.querySelector('.'+k),cool=el.querySelector('.cool');
    const t=k==='ult'?(100-p.rage):p[k+'CD'],full=k==='ult'?100:k==='dash'?f.dashTime:f.barkTime;
    cool.style.setProperty('--time',360*t/full+'deg');el.classList.toggle('ready',t<=0);
    cool.textContent=t<=0?'':k==='ult'?Math.floor(p.rage)+'%':t<1?t.toFixed(1):Math.ceil(t);
  }
}
async function toggleFull(){
  try{
    if(document.fullscreenElement)return await document.exitFullscreen();
    await document.documentElement.requestFullscreen();
    if(touch&&window.screen.orientation?.lock)await window.screen.orientation.lock('landscape').catch(()=>{});
  }catch{toast('A böngésző nem engedi a teljes képernyőt.')}
}
function action(cmd){
  const [a,k]=cmd.split('-'),i=Number(k),r=meta.run;
  if(!['toggle','mute','full'].includes(a))sound('dash',.22,1.34);
  switch(a){
    case 'mute':meta.settings.sound=meta.settings.music=!meta.settings.sound&&!meta.settings.music;syncMusic();tools();save();break;
    case 'full':toggleFull();break;
    case 'home':home();break;
    case 'back':goBack();break;
    case 'help':returnTo=mode;help();break;
    case 'settings':returnTo=mode;settings();break;
    case 'toggle':meta.settings[k]=!meta.settings[k];save();settings();break;
    case 'journal':returnTo=mode;journal();break;
    case 'forge':returnTo=mode;selected=meta.weapon;menuTab=0;forge();break;
    case 'tab':menuTab=i;selected=i?0:meta.weapon;forge();break;
    case 'show':selected=i;forge();break;
    case 'equip':if(meta.levels[selected])meta.weapon=selected;save();forge();break;
    case 'buy':buy();break;
    case 'looks':returnTo=mode;skinPage=Math.floor(meta.skin/4);looks();break;
    case 'page':skinPage=i;looks();break;
    case 'skin':if(meta.best>=costumes[i][1]){meta.skin=i;save();sound('bark',.31);looks()}break;
    case 'sprint':sprintMenu();break;
    case 'race':{
      if(touch&&!demoPhone&&!document.fullscreenElement&&document.fullscreenEnabled)toggleFull();
      const challenge=startRun(meta);
      challenge.road='race';challenge.cycle=0;challenge.seed=74801;
      startBattle(challenge);break;
    }
    case 'roll':if(reroll(r)){save();loot()}break;
    case 'start':
      if(!r){meta.run=startRun(meta);meta.checkpoint=null;save()}
      resumeStage();break;
    case 'go':
      if(touch&&!demoPhone&&!document.fullscreenElement&&document.fullscreenEnabled)toggleFull();
      startBattle();break;
    case 'pause':pause();break;
    case 'resume':resume();break;
    case 'retry':restart(meta);save();startBattle();break;
    case 'storyend':
      if(r.floor===60){meta.run=null;meta.checkpoint=null;save();home();toast('Új kihívás nyílt meg! Erősebb ellenfelek várnak.',4500)}
      else{r.stage='loot';save();loot()}
      break;
    case 'rest':case 'bless':
      if(a==='bless')gain(meta,r,k);
      delete r.skip;delete r.rerolled;
      r.stage=r.stage==='bonus'||[3,6,9].includes(roomOf(r.floor))?'shop':roomOf(r.floor)===4?'tale':'choice';
      sound('pickup',.43);save();resumeStage();break;
    case 'shop':r.stage='shop';save();shop();break;
    case 'leave':r.stage='choice';save();choice();break;
    case 'trade':trade(i);break;
    case 'tale':taleReward(meta,r,i);r.stage='choice';save();choice();break;
    case 'road':enter(meta,r,k);save();resumeStage();break;
  }
}
window.addEventListener('pointerdown',unlock,{capture:true});
document.addEventListener('click',e=>{
  const button=e.target.closest('button[data-do]');
  if(button&&!button.disabled){button.blur();action(button.dataset.do)}
});
document.addEventListener('contextmenu',e=>e.preventDefault());
function pos(e){
  const rect=board.getBoundingClientRect();
  return {x:(e.clientX-rect.x)*1280/rect.width,y:(e.clientY-rect.y)*720/rect.height};
}
function movePointer(e){
  if(mode!=='battle')return;
  if(e.pointerType==='mouse'&&!demoPhone){mouse=pos(e);return}
  if(!stick||stick.id!==e.pointerId)return;
  const x=e.clientX-stick.x,y=e.clientY-stick.y;
  const r=byId('joystick').clientWidth*.34;
  const len=Math.max(r,Math.hypot(x,y));
  joy={x:x/len,y:y/len};
  byId('nub').style.transform='translate('+joy.x*r+'px,'+joy.y*r+'px)';
}
function upPointer(e){
  const name=pointers.get(e.pointerId);
  if(name)hud.querySelector('.'+name)?.classList.remove('down');
  pointers.delete(e.pointerId);
  if(stick?.id===e.pointerId){
    stick=null;joy={x:0,y:0};
    const stickEl=byId('joystick');if(stickEl){stickEl.removeAttribute('style');byId('nub').style.transform=''}
  }
}
board.onpointerdown=e=>{
  if(mode!=='battle')return;e.preventDefault();board.setPointerCapture(e.pointerId);
  if(e.pointerType==='mouse'&&!demoPhone){
    const k=e.button===2?'bark':e.button===1?'dash':'atk';press.add(k);pointers.set(e.pointerId,k);mouse=pos(e);
  }else if(e.clientX<innerWidth*.5&&!stick){
    const j=byId('joystick'),rect=j.getBoundingClientRect();
    const cx=rect.x+rect.width/2,cy=rect.y+rect.height/2;
    if(Math.hypot(cx-e.clientX,cy-e.clientY)<=rect.width*.54)stick={x:cx,y:cy,id:e.pointerId};
    else{stick={id:e.pointerId,x:e.clientX,y:e.clientY};j.style.left=(stick.x-rect.width/2)+'px';j.style.top=(stick.y-rect.height/2)+'px'}
    movePointer(e);
  }else{press.add('atk');pointers.set(e.pointerId,'atk')}
};
// A böngésző a második egérgombhoz nem mindig küld új pointerdown eseményt.
board.addEventListener('mousedown',e=>{
  if(mode!=='battle'||demoPhone)return;
  if(e.button===2&&e.buttons&1)press.add('bark');
  if(e.button===1&&e.buttons&1)press.add('dash');
});
window.addEventListener('pointermove',movePointer);
for(const event of ['pointerup','pointercancel','lostpointercapture'])window.addEventListener(event,upPointer);
const bindings={Space:'dash',ShiftLeft:'dash',KeyJ:'atk',KeyK:'bark',KeyE:'bark',KeyL:'ult',KeyQ:'ult'};
window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey)return;
  if(e.repeat){if(e.code==='Space')e.preventDefault();return}
  unlock();
  if(e.code==='Escape'||e.code==='KeyP'){
    e.preventDefault();
    if(mode==='battle')pause();else if(mode==='pause')resume();
    else if(['looks','journal','help','forge','settings'].includes(mode))goBack();
    else if(mode!=='home')home();
    return;
  }
  if(mode!=='battle'){
    if(e.code==='Enter'&&!e.target.closest('button'))screenUI.querySelector('.ribbon:not([disabled]),.gift:not([disabled])')?.click();
    if(['Digit1','Digit2','Digit3'].includes(e.code)&&['choice','loot','bonus','tale'].includes(mode))screenUI.querySelectorAll('.gift')[Number(e.key)-1]?.click();
    return;
  }
  if(bindings[e.code]||e.code.startsWith('Arrow'))e.preventDefault();
  held.add(e.code);if(bindings[e.code])press.add(bindings[e.code]);
});
window.addEventListener('keyup',e=>held.delete(e.code));
function input(){
  const down=(a,b)=>held.has(a)||held.has(b)?1:0;
  let v={x:joy.x+down('KeyD','ArrowRight')-down('KeyA','ArrowLeft'),y:joy.y+down('KeyS','ArrowDown')-down('KeyW','ArrowUp')};
  for(const key of press)v[key]=true;
  for(const key of held)if(bindings[key])v[bindings[key]]=true;
  for(const key of pointers.values())v[key]=true;
  if(pointers.get(1)==='atk')v.aim=mouse;
  return v;
}
function autoPause(){
  if(mode==='battle')pause();clearControls();
}
window.addEventListener('blur',autoPause);
document.addEventListener('visibilitychange',()=>{if(document.hidden)autoPause();syncMusic()});
function size(){
  resizeBoard();if(innerHeight>innerWidth)autoPause();
  if(mode==='battle'||(stage.classList.contains('onfield')&&battle))paint(battle);
}
window.addEventListener('resize',size);
let last=performance.now(),accum=0,lastHud=0,lastDraw=0;
const step=1/90;
function frameLoop(now){
  const dt=Math.min(.09,(now-last)/1000);last=now;
  if(mode==='battle'){
    accum+=dt;
    while(accum>=step){
      battle.update(step,input());accum-=step;
      if(battle.stop<=0)press.clear();
      if(battle.finished)break;
    }
    paint(battle);
    if(now-lastHud>=50){refreshHud();lastHud=now}
    if(battle.finished&&battle.practice){sprintEnd()}
    else if(battle.finished==='lost'){
      meta.run.stage='lost';meta.run.seconds+=Math.floor(battle.t);save();lost();
    }else if(battle.finished==='win'){
      settle(meta,meta.run,battle);save();resumeStage();
    }
  }else if(mode==='home'&&now-lastDraw>32){paintTitle(now/1000);lastDraw=now}
  requestAnimationFrame(frameLoop);
}
home();size();requestAnimationFrame(frameLoop);
