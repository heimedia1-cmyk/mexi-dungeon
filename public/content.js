export const SKINS=[
{id:'wanderer',name:'Csavargó Mexi',title:'A szabad mancs',color:'#d2b17b',ability:'Mancsvihar',desc:'Villámgyors körkörös csapás, amely visszalöki a közeli ellenfeleket.',unlock:0,passive:'15% gyorsabb mozgás',speed:1.15},
{id:'thunder',name:'Villámisten Mexi',title:'Az ég haragja',color:'#71dfff',ability:'Láncvillám',desc:'Villámcsapás akár öt közeli ellenfélen, bénítással.',unlock:0,passive:'20% gyorsabb képességtöltés',cool:.8},
{id:'fire',name:'Tűzisten Mexi',title:'A lángok őre',color:'#ff8451',ability:'Pokoltűz',desc:'Tűzgyűrű és égés a környező szörnyeken.',unlock:0,passive:'10% extra sebzés',power:1.1},
{id:'frost',name:'Jégkirály Mexi',title:'A tél szíve',color:'#a9eaff',ability:'Fagyvihar',desc:'Megfagyasztja és sebzi a közeli ellenfeleket.',unlock:5,passive:'15% extra védelem',guard:.85},
{id:'shadow',name:'Árnymancs Mexi',title:'A mélység árnya',color:'#bb8bff',ability:'Árnyékrobbanás',desc:'Sebzés és életlopás, minél több ellenfelet ér el.',unlock:10,passive:'Minden ölés 3 HP-t gyógyít',heal:3},
{id:'holy',name:'Szent Lovag Mexi',title:'A mancsok bajnoka',color:'#ffe3a2',ability:'Szent ítélet',desc:'Arany fényrobbanás, gyógyulás és rövid sérthetetlenség.',unlock:15,passive:'20% extra maximális élet',hp:1.2}
];
export const BIOMES=[{name:'Az elfeledett kripta',floor:'#242a30',stone:'#41444b',edge:'#5a5860',glow:'#d29854',mist:'#33261f'},{name:'Az elvarázsolt gyökérerdő',floor:'#182d26',stone:'#31483a',edge:'#4c6a4b',glow:'#8bd86b',mist:'#172b20'},{name:'A vulkáni kovácsműhely',floor:'#382420',stone:'#59403c',edge:'#7d5240',glow:'#ff7740',mist:'#462820'},{name:'Fagyott szentély',floor:'#1d2b3c',stone:'#354b62',edge:'#567c9a',glow:'#8eddff',mist:'#172b44'},{name:'Az árnyak mélysége',floor:'#261f37',stone:'#443753',edge:'#6d5283',glow:'#bc87ef',mist:'#30203c'}];
export const RARITIES=[{name:'Közönséges',color:'#b8b8b8',mult:1},{name:'Ritka',color:'#63cf96',mult:1.35},{name:'Epikus',color:'#b38aff',mult:1.8},{name:'Legendás',color:'#ffbc5d',mult:2.5},{name:'Mitikus',color:'#ff6687',mult:3.3}];
export const GEAR={weapon:['Mancsvágó','Csonttörő penge','Villámmancs kardja','Sárkányfog','Dédi haragja','Égi agyar'],armor:['Csavargó mellvért','Mancsőr vértje','Sárkánypikkely páncél','Kriptaőr páncélja','Aranyló bundavért'],charm:['Mancsmedál','Mexi ereklyéje','Vihar amulett','Ősi kutyacsont','A mélység szíve']};
export const SLOTS={weapon:'Fegyver',armor:'Páncél',charm:'Amulett'};
export const STARTER=[{id:'starter-weapon',slot:'weapon',name:'Mexi rozsdás kardja',rarity:0,stat:7},{id:'starter-armor',slot:'armor',name:'Kopott bundavért',rarity:0,stat:3},{id:'starter-charm',slot:'charm',name:'Régi mancsmedál',rarity:0,stat:5}];
export const SPELLS=[
{id:'whirl',name:'Mancsforgószél',icon:'✧',color:'#f5d399',desc:'Körkörös kardcsapás, visszalökés.',cd:4.5,price:0,unlock:0},
{id:'renew',name:'Életforrás',icon:'✚',color:'#8ff2b6',desc:'A maximális életerő 30%-át visszatölti.',cd:18,price:0,unlock:0},
{id:'meteor',name:'Mexi meteorja',icon:'☄',color:'#ff9359',desc:'Legfeljebb 4 becsapódás, területi sebzés és 3 mp égés.',cd:10,price:140,unlock:0},
{id:'ice',name:'Jéglándzsák',icon:'❄',color:'#a9eaff',desc:'3 mp fagyasztás. A forgószél, a földrengés és a nova megtöri a jeget (+65% sebzés).',cd:8,price:125,unlock:0},
{id:'chain',name:'Viharmágia',icon:'ϟ',color:'#86ddff',desc:'Villámok ugrálnak hat ellenfél között.',cd:8,price:175,unlock:0},
{id:'drain',name:'Lélekfalás',icon:'◈',color:'#c79aff',desc:'Árnyéksebzés és életlopás.',cd:12,price:210,unlock:10},
{id:'shield',name:'Mancspajzs',icon:'⛨',color:'#fff1b1',desc:'Négy másodperc sérthetetlenség.',cd:20,price:240,unlock:10},
{id:'quake',name:'Földrengés',icon:'✹',color:'#e9a76b',desc:'Nagy robbanás és hosszan tartó kábítás.',cd:11,price:270,unlock:20},
{id:'nova',name:'Ősi mancsnova',icon:'✦',color:'#f7a8df',desc:'Óriási mágikus robbanás.',cd:14,price:350,unlock:30}
];
export const PASSIVES=[
{id:'vital',name:'Életőrző krónika',icon:'♥',desc:'+18% maximális életerő',price:120,unlock:0,hp:1.18},
{id:'rage',name:'Mancsharag kódexe',icon:'⚔',desc:'+15% sebzés',price:160,unlock:0,power:1.15},
{id:'swift',name:'A szél könyve',icon:'➜',desc:'+12% mozgási sebesség',price:130,unlock:0,speed:1.12},
{id:'ward',name:'Vasbunda tekercse',icon:'⛨',desc:'−12% elszenvedett sebzés',price:180,unlock:10,guard:.88},
{id:'haste',name:'Időmágia grimoárja',icon:'⌛',desc:'−15% képességtöltési idő',price:220,unlock:10,cool:.85},
{id:'hunter',name:'Vadász naplója',icon:'✧',desc:'Minden ölés után +4 HP',price:240,unlock:20,heal:4}
];
export function atMarket(p){return p.floor===1||(p.floor-1)%10===0}
export function biomeFor(floor){return BIOMES[Math.floor((floor-1)/10)%BIOMES.length]}

export function bonus(item){
 if(!item?.rarity)return null
 const [key,name]=[['crit','Kritikus esély'],['leech','Élet ölésenként'],['mana','Mana másodpercenként'],['resist','Sebzéscsökkentés']][parseInt(item.id.slice(-2),16)%4||0]
 const value=item.rarity*(key==='crit'?3:key==='resist'?2:1)
 return {key,value,text:'+'+value+(['crit','resist'].includes(key)?'% ':' ')+name}
}
export function equipmentEffects(profile){
 const result={crit:0,leech:0,mana:0,resist:0}
 for(const id of Object.values(profile.equipped)){
  const effect=bonus(profile.inventory.find(i=>i.id===id))
  if(effect)result[effect.key]+=effect.value
 }
 return result
}
