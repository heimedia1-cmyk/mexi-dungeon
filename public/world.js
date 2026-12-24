'use strict';
// A világ és az újrakezdéskor is megmaradó fejlődés
const realms=[
  ['Az árnyak kapuja','Marcona, a kapuőr','#50ffe1',[0,1,2,4,6], 'Valaki ellopta a hazautat. A lábtörlő helyén most egy kapu tátong. Odabent hat pecsét, egy ismerős papucs illata és legalább száz rossz döntés vár.','A kapuőr a fogai közt rejtegette az első pecsétet. Mellette ott egy darab Máté papucsából. Mexi pontosan tudja, ki rágta meg.'],
  ['A kósza illatok ligete','Tüske, az erdő szíve','#a2ff77',[5,10,7,3,4], 'A fák Máté hangján hívogatják Mexit. Az egyik azt mondja, fürdés következik. Mexi rögtön tudja, melyik irányba fusson.','Tüske letérdel. A második pecsétbe egy cím van karcolva. A kovács odalent minden elveszett bilétából fegyvert készít.'],
  ['A perzselő kohó','Kormos, a bilétakovács','#ff9852',[13,12,8,2,7], 'A kohóban több ezer nyakörv csörren egyszerre. Mexi a sajátját is hallja. A kovács már épp kalapácsért nyúl.','A harmadik pecsét kiszabadul az izzó vasból. A bilétára új szó került. „Marad!” Mexi szerencsére sosem volt erős ebben.'],
  ['A dér palotája','Zúzmara, a tél hangja','#81dcff',[9,14,1,11,6], 'A befagyott kapu mögött egy hang sorolja az összes kutya nevét, akit valaha hazavártak. Mexi a sajátjánál ugatni kezd.','A jég megreped. A negyedik pecsét alatt egy fonott póráz fut egyenesen a felhők közé. Valaki a másik végéről megrántja.'],
  ['A mennydörgés orma','Szikrafog, a viharsárkány','#d394ff',[11,15,3,8,12], 'Villámok csapnak a pórázba. Minden dörrenésben ott egy ismerős hang. Ugyanígy zörren a jutalomfalatos zacskó is.','A vihar elül. Az ötödik pecsétben végre feltűnik a tolvaj arca. Az Árnykirály egyedül ül a trónon, kezében egy szakadt teniszlabda.'],
  ['Az elnémult trón','Mordály, az Árnykirály','#ff6861',[15,12,13,6,3,9,14], 'Mordály minden hazavezető ajtót bezárt, hogy soha többé ne maradjon egyedül. Mexi leteszi elé a labdát. A király kardot ránt.','Mexi feltöri az utolsó pecsétet. A kapuk kitárulnak. A király halkan utána szól. „Visszahozod?” Mexi a labdával együtt fordul vissza. Végül ketten lépnek át a lábtörlőn.']
];
const realmRules=[
 'A pillérek fedezéket adnak. A Holdíj harmadik lövése átüt rajtuk. Az urnákat érdemes összetörni.',
 'A zöld gyógykörök gyógyítanak. A piros tüskék robbanás előtt felizzanak.',
 'Kövesd a repedéseket! A kohó tüzes vonalai az ellenfeleknek is fájnak.',
 'A kék jégfoltokon csúszik a mancsod. Kitéréssel gyorsan kijuthatsz.',
 'A lila villámok az utolsó pillanatban is kikerülhetők. Csalj alájuk ellenfeleket!',
 'A trón átka vörös gyűrűkben robban. A kör közepe biztonságos.'
];
const roman=['I','II','III','IV','V','VI'];
// Név, ár, sebzés, csapások közötti idő, hatótáv, leírás, szín
const weapons=[
 ['Mancskard',0,26,.305,131,'Háromcsapásos kombó. A harmadik suhintás arany lökéshullámot indít.','#ffdd87'],
 ['Lélekbárd',26,52,.51,157,'Minden lendítés körbesöpör. A harmadik csapás visszarántja az ellenfeleket.','#52ffe6'],
 ['Holdíj',48,25,.35,680,'A nyíl két célpontot is elérhet. A harmadik lövés hármas sortüze átüti a pilléreket.','#e69cff'],
 ['Égi szigony',78,32,.37,218,'Messzire szúr. A harmadik döfés villáma még két ellenfélre átugrik.','#71eaff'],
 ['Ikeragyar',105,15,.18,108,'Gyors közelharc. A harmadik vágás vérzést okoz és egy életpontot gyógyít.','#ff6965'],
 ['Pacsikalapács',142,72,.66,163,'Minden ütés megrázza a talajt. A harmadik becsapódás elkábítja a közeli ellenfeleket.','#ffae59']
];
const costumes=[
 ['Alap Mexi',0,'Piros sál, fekete pulcsi. Indulhatunk!'],
 ['Karácsonyi Mexi',5,'Tisztítsd meg az 5. termet.'],
 ['Hóember Mexi',40,'Győzd le Zúzmarát a 40. teremben.'],
 ['Villámisten Mexi',50,'Győzd le Szikrafogat az 50. teremben.'],
 ['Kisbéka Mexi',15,'Tisztítsd meg a 15. termet.'],
 ['Maffia Mexi',25,'Győzd le a 25. terem bajnokát.'],
 ['Fáraó Mexi',55,'Tisztítsd meg az 55. termet.'],
 ['Árnylovag Mexi',60,'Győzd le az Árnykirályt.']
];
const perks=[
 ['Szívós tappancs',8,'+12 maximális életerő',6,16],
 ['Éles szemfog',0,'+6% fegyversebzés',7,20],
 ['Viharhang',9,'−6% várakozás két ugatás között',5,24],
 ['Szerencsehozó',6,'+5 arany minden terem után',5,18],
 ['Őrzőangyal',15,'Egy feltámadás birodalmanként',1,110]
];
const tales=[
  ['A postás levele','„Kedves Mexi! A csomagod átvehető az alvilágban.” A boríték gyanúsan szalonnaillatú.',6,'Bontsd ki','+65 arany',15,'Őrizd meg','+1 szint az Aranybundára','gold','shell'],
  ['A békakirály ajánlata','Egy korona úszik a tavon. Alóla egy hang szól. „Ha megvakarsz, megáldalak.”',12,'Vakarás','+1 szint a Szökőszélre',8,'Közös uzsonna','Teljes gyógyulás','haste','full'],
  ['A titkos kalapács','A kovács raktárában két izzó biléta hever. Mexi pontosan egyet tud a fogai közé venni.',10,'A forró biléta','+1 szint a Parázsfogra',0,'A fényes biléta','+1 szint az Égi pengére','hot','edge'],
  ['A hóba fagyott csengő','Mexi egy szánra bukkan. A csengő varázslata még működik, de csak egy kívánságot teljesít.',8,'A csengő szava','Egy extra feltámadás',11,'A hó ereje','+1 szint a Dérleheletre','extra','cold'],
  ['Vihar a tálban','Itt még a vizes tál is szikrázik. A hófehér villámgömb körül kék kristályok keringenek.',9,'Igyál belőle','Teljes vihartöltés és +1 Égi harag',7,'Gyűjtsd össze','+45 kristály','storm','gems'],
  ['A király utolsó játéka','A trónhoz vezető úton egy megrágott gumicsont hever. A hátuljára valaki két szót karcolt. „Várlak haza.”',1,'Vidd magaddal','+1 szint az Őrző csillagra',8,'Pihenj mellette','Teljes gyógyulás és egy feltámadás','aura','life']
];
function taleReward(m,r,id){
  const k=tales[realmOf(r.floor)][8+id];
  if(k==='life'||k==='extra'){
    if(r.extra>=2)m.bank+=30;
    else r.extra++;
  }
  if(k==='life'||k==='full')r.hp=maxLife(m,r);
  if(k==='gold')r.coins+=65;
  if(k==='gems')m.bank+=45;
  if(k==='storm')r.rage=100;
  const g=k==='storm'?'power':k;
  if(gifts[g]){
    if((r.boons[g]||0)<gifts[g][3])gain(m,r,g);
    else m.bank+=30;
  }
}
const gifts={
 edge:[0,'Égi penge','A fegyvered 14%-kal többet sebez.',7],
 hot:[10,'Parázsfog','A fegyvered 2 másodpercig éget. Másodpercenként +9 sebzés.',4],
 cold:[11,'Dérlehelet','Az ugatás 2 mp-re lefagyasztja a kisebb lényeket. Szintenként +35% sebzés az ugatásra.',3],
 bolt:[9,'Láncvillám','Minden harmadik támadás még egy célba villámot vezet. +24 sebzés.',4],
 wind:[12,'Szélvész','12%-kal gyorsabban támadsz.',5],
 heart:[8,'Oroszlánszív','+20 maximális élet. Azonnal visszakapsz 35 életpontot.',6],
 shell:[15,'Aranybunda','Minden terem kezdetén +14 pajzsot kapsz.',5],
 bite:[4,'Vámpírfog','Hat legyőzött ellenfél után +4 életpont.',4],
 fortune:[6,'Kincsszimat','+65 arany azonnal. +9 arany a következő termekért.',3],
 luck:[14,'Holdfogyatkozás','+9% esély dupla sebzésre.',6],
 rush:[3,'Csillagösvény','Kitérés közben +32 sebzést osztasz a keresztülszelt ellenfeleknek.',4],
 echo:[5,'Visszhang','Az ugatás 0,4 mp után újra lecsap. +36 sebzés a második hullámon.',4],
 poison:[13,'Tövisáldás','Legyőzött ellenfeleid +27 sebzést osztanak maguk körül.',4],
 haste:[12,'Szökőszél','+8% futási sebesség. A kitérés 10%-kal gyorsabban újratölt.',3],
 aura:[1,'Őrző csillag','Egy újabb penge kering körülötted és sebzi az ellenfeleket.',3],
 power:[7,'Égi harag','30%-kal gyorsabban töltődik a villámvihar.',4],
 stone:[15,'Kőszív','Minden elszenvedett találat 1 ponttal kevesebbet sebez.',5],
 heal:[8,'Vándorforrás','Minden megtisztított terem után +3 életpont.',4]
};
// A páros áldások egy-egy saját mechanikát oldanak fel, szinttől függetlenül.
const duos=[
 ['hot','cold','Hősokk','Az ugatás felrobbantja az égő célpontokat.','#ff9762'],
 ['bolt','echo','Mennydörgés','A második ugatás legfeljebb három ellenfélbe vezet villámot.','#75ddff'],
 ['rush','haste','Üstökös','Kitérés után robbanás sebzi a közeli ellenfeleket.','#48ffce'],
 ['aura','shell','Csillagpajzs','A keringő pengék lövedékeket hárítanak.','#c5a1ff'],
 ['bite','poison','Életszívó','Három legyőzött ellenfél után 5 élet jár.','#9bf783']
];
const twin=(r,k)=>duos.find(([a,b])=>(k===a&&r.boons[b])||(k===b&&r.boons[a]));
const trophyTime=z=>18-z;
const challengeTime=45;
const activeDuos=r=>duos.filter(([a,b])=>r.boons[a]&&r.boons[b]);
const arenaKey=r=>r.road==='fetch'||r.road==='race'?'haven':'arena'+realmOf(r.floor);
const roads={
  fetch:['Égi apport',0,'Vidd haza a 3 tárgyat a fekhelyre. Ha sietsz, kincsesláda is jár!'],
  idols:['Az átok tornyai',4,'Zúzd szét a 3 obeliszket! Az őrök elmenekülnek. +10 kristály.'],
  plain:['A kapu őrei',0,'Törd át a védelmet.'],
  coin:['Kincseskamra',6,'Több urna és 45 extra arany.'],
  jewel:['Kristálybánya',7,'Erősebb őrség, 12 extra kristály.'],
  blood:['Életkút',8,'Győzelemkor 30 életpontot gyógyulsz.'],
  duel:['A bajnok próbája',1,'Küzdj meg az elit őrrel 15 extra kristályért.'],
  storm:['Villámpróba',9,'Kerüld a villámokat. A vihar az ellenfeleket is sebzi. +8 kristály.'],
  pack:['Falkavadászat',4,'Két extra ellenfélért egy dupla áldás jár.'],
  defense:['Az utolsó őrség',15,'Tarts ki 35 mp-ig! Minden arany mancs 5 mp-cel rövidíti az ostromot.'],
  boss:['Pecsétőrző',14,'Győzd le a birodalom urát.']
};
const market=[
 [8,'Gyógyító falat','Gyógyít 50 életpontot.',35],
 [7,'Kristályerszény','15 maradandó kristály.',60],
 [14,'Titkos áldás','Egy újabb áldást választhatsz.',85],
 [15,'Vészcsengő','Feltámaszt, ha elfogy az életed. Legfeljebb kettőt vihetsz.',140]
];
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
function rng(seed){let state=seed>>>0;return ()=>{state=(1664525*state+1013904223)>>>0;return state/4294967296}}
function randomSeed(){return Math.floor(Math.random()*4294967295)}
function sample(arr,n,random){const copy=arr.slice(),out=[];while(copy.length&&out.length<n)out.push(...copy.splice(Math.floor(random()*copy.length),1));return out}
function initial(){return {version:1,record:0,comboBest:0,perfects:0,chests:0,bank:0,best:0,kills:0,bosses:0,deaths:0,wins:0,flawless:0,weapon:0,skin:0,levels:[1,0,0,0,0,0],talents:[0,0,0,0,0],run:null,checkpoint:null,settings:{sound:true,music:true,shake:true,assist:false,auto:false}}}
const realmOf=f=>Math.floor((f-1)/10);
const roomOf=f=>(f-1)%10+1;
function startRun(m){
 return {floor:1,hp:maxLife(m,{}),coins:0,boons:{},rage:0,seed:randomSeed(),kills:0,falls:0,extra:0,saved:false,stage:'intro',roll:true,road:'plain',cycle:m.wins,seconds:0};
}
function maxLife(m,r){return 120+12*m.talents[0]+20*(r.boons?.heart||0)}
function nextRoads(r){
 const x=roomOf(r.floor+1);
 if(x===10)return ['boss'];
 if(x===5)return ['duel'];
 if(x===7)return ['defense'];
 const pool=['coin','jewel','blood','storm','pack'].filter(k=>k!==r.road);
 const choices=sample(pool,2,rng(r.seed^81921));
 if(x===2)choices[0]='fetch';
 if(x===4||x===8)choices[realmOf(r.floor+1)%2]='idols';
 return choices;
}
function options(r){
 const pool=Object.keys(gifts).filter(k=>(r.boons[k]||0)<gifts[k][3]);
 const supply=r.road==='pack'&&r.stage==='loot'?pool.filter(k=>gifts[k][3]-(r.boons[k]||0)>=2):pool;
 const seed=r.seed^(r.stage==='bonus'?2322:491)^(r.rerolled?31415:0);
 const random=rng(seed);
 const valid=supply.length?supply:pool, fresh=valid.filter(k=>!r.skip?.includes(k));
 const candidates=fresh.length>=3?fresh:valid;
 const picks=sample(candidates,3,random);
 const combos=candidates.filter(k=>!r.boons[k]&&twin(r,k));
 if(combos.length&&random()<.58&&!picks.some(k=>combos.includes(k)))picks[picks.length-1]=sample(combos,1,random)[0];
 return picks;
}
function reroll(r){
 if(r.roll===false||r.stage!=='loot'||!canRoll(r))return false;
 r.skip=options(r);r.roll=false;r.rerolled=true;
 return true;
}
function canRoll(r){
 if(r.roll===false||r.stage!=='loot')return false;
 const n=Object.keys(gifts).filter(k=>gifts[k][3]-(r.boons[k]||0)>=(r.road==='pack'?2:1)).length;
 return n>=6;
}
function gain(m,r,k){
 let n=Math.min(gifts[k][3]-(r.boons[k]||0),r.road==='pack'&&r.stage==='loot'?2:1);
 r.boons[k]=(r.boons[k]||0)+n;
 if(k==='heart')r.hp=Math.min(maxLife(m,r),r.hp+35*n);
 if(k==='fortune')r.coins+=65*n;
 if(r.stage==='loot'&&r.road==='pack'&&n===1)m.bank+=15;
}
function restart(m){
 const old=m.run, r=m.checkpoint?structuredClone(m.checkpoint):startRun(m);
 r.hp=maxLife(m,r);r.seed=randomSeed();r.falls=old.falls+1;r.seconds=old.seconds;r.stage='ready';m.run=r;m.deaths++;return r;
}
function enter(m,r,key){
 const checkpoint=r.floor%10===0;
 r.floor++;r.seed=randomSeed();r.road=key;r.stage='ready';r.bought=[];delete r.rewards;delete r.skip;delete r.rerolled;
 if(checkpoint){r.stage='intro';r.roll=true;r.saved=false;r.hp=maxLife(m,r);m.checkpoint=structuredClone(r)}
}
function settle(m,r,fight){
 r.extra=fight.extra;r.saved=fight.saved;
 const old=m.best, boss=r.road==='boss',flawless=!fight.hits;
 const chest=!!fight.treasure;
 const coins=fight.money+(chest?40:0)+16+5*m.talents[3]+9*(r.boons.fortune||0)+(r.road==='coin'?45:0)+(flawless?10:0);
 const crystal=3+(chest?12:0)+Math.floor(fight.kills/3)+(boss?32:0)+(flawless?2:0)+({jewel:12,duel:15,storm:8,idols:10}[r.road]||0);
 m.comboBest=Math.max(m.comboBest||0,fight.bestChain||0);
 m.perfects=(m.perfects||0)+(fight.perfects||0);
 if(chest)m.chests=(m.chests||0)+1;
 m.bank+=crystal;m.kills+=fight.kills;if(boss)m.bosses++;if(flawless)m.flawless++;
 m.best=Math.max(m.best,r.floor);r.kills+=fight.kills;r.rage=Math.floor(fight.p.rage);r.coins+=coins;r.seconds+=Math.floor(fight.t);
 r.hp=Math.min(maxLife(m,r),Math.ceil(fight.p.hp)+5+3*(r.boons.heal||0)+(r.road==='blood'?30:0));
 r.rewards={crystal,coins,flawless,chest,perfect:fight.perfects||0,chain:fight.bestChain||0,skin:costumes.findIndex(s=>s[1]>old&&s[1]<=m.best)};
 if(boss){r.stage='story';if(r.floor===60)m.wins++}
 else r.stage='loot';
}
