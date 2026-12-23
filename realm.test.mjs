import {test} from 'node:test'
import assert from 'node:assert/strict'
import {route,steer,tilt,point} from './public/realm.js'
import {generate,walkable} from './public/dungeon.js'
import {STARTER} from './public/content.js'
test('click paths reach distant doors and manual controls interrupt',()=>{
 for(let n=1;n<151;n++){
  let d=generate(771*n,n),g={d,player:{...d.spawn},dashLeft:0}
  g.path=route(g,d.exit)
  assert.ok(g.path.length)
  for(const a of g.path)assert.ok(walkable(d.map,a.x,a.y,13))
  let step=0
  while(g.path.length&&step++<2500){
   const [x,y]=steer(g,0,0,.02)
   if(walkable(d.map,g.player.x+x*4,g.player.y,13))g.player.x+=x*4
   if(walkable(d.map,g.player.x,g.player.y+y*4,13))g.player.y+=y*4
  }
  assert.ok(Math.hypot(g.player.x-d.exit.x,g.player.y-d.exit.y)<10)
  g.path=[d.spawn];assert.deepEqual(steer(g,1,0,.02),[1,0]);assert.equal(g.path.length,0)
 }
})
test('combat tick, rendering calls, spell costs and mid-run changes',async()=>{
 globalThis.localStorage={getItem:()=>null};globalThis.Image=class{complete=true;naturalWidth=768;width=768}
 globalThis.devicePixelRatio=1;globalThis.requestAnimationFrame=()=>1;globalThis.cancelAnimationFrame=()=>{}
 const ctx=new Proxy({},{get:(o,k)=>o[k]??(()=>({addColorStop(){}}))})
 const elem={clientWidth:375,clientHeight:790,getContext:()=>ctx,addEventListener(){},removeEventListener(){},getBoundingClientRect:()=>({left:0,top:0})}
 globalThis.window=elem;globalThis.document={createElement:()=>({...elem}),getElementById:()=>elem,querySelectorAll:()=>[]}
 const {Game}=await import('./public/engine.js')
 for(let floor of [1,11,21,31,45]){
  const profile={skin:'thunder',inventory:STARTER,equipped:Object.fromEntries(STARTER.map(i=>[i.slot,i.id])),loadout:{spells:['whirl','renew'],passives:[]}}
  const g=new Game({...elem},{...elem,width:130,height:100},profile,{floor,seed:87,drops:{}},{hud(){},toast(){}})
  g.render(1);g.act('spin');assert.equal(g.mana,78);g.update(.02);g.render(2)
  const next=structuredClone(profile);next.inventory[0].stat+=10;next.loadout.spells=['ice','meteor']
  let dmg=g.damage;g.refreshGear(next);assert.equal(g.damage,dmg+10);assert.equal(g.spells[1].id,'meteor')
  g.act('spell2');g.render(3);g.destroy()
 }
})
