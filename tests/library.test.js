'use strict';
const test=require('node:test'), assert=require('node:assert/strict');
const fs=require('node:fs'), os=require('node:os'), path=require('node:path'), vm=require('node:vm');
const scanner=require('../main/scanner'), {CONSOLES}=require('../main/systems'), config=require('../main/config');
test('scan real temporary ROM folders, exclude update/DLC and non-game files, rescan after changes',async()=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'tome-library-test-'));
  try{
    const def=CONSOLES.find(x=>x.id==='snes'), sc={...config.defaults().systems.snes,romDirs:[dir]};
    fs.mkdirSync(path.join(dir,'nested'));fs.mkdirSync(path.join(dir,'updates'));
    for(const file of ['First Game.sfc','First Game [DLC].sfc','readme.txt','nested/Second Game.sfc','updates/Third Game.sfc'])fs.writeFileSync(path.join(dir,file),'fixture');
    const a=scanner.scanSystem(def,sc,true);assert.deepEqual(a.map(g=>g.title),['First Game','Second Game']);assert.ok(a.every(g=>g.kind==='rom'));
    fs.unlinkSync(path.join(dir,'First Game.sfc'));fs.writeFileSync(path.join(dir,'Another Game.sfc'),'fixture');
    const b=await scanner.scanSystemAsync(def,sc,true);assert.deepEqual(b.map(g=>g.title),['Another Game','Second Game']);
  }finally{scanner.forget();fs.rmSync(dir,{recursive:true,force:true})}
});
test('renderer shelf builder never creates emulator cases, even with legacy setting or cached tile',()=>{
  const src=fs.readFileSync(path.join(__dirname,'../renderer/app.js'),'utf8');
  const from=src.indexOf('function prepare(list){'),to=src.indexOf('// Your shelf order',from);
  assert.ok(from>=0&&to>from);
  const context={hiddenSet:()=>new Set(['hidden']),addsShelves:x=>x,hash:()=>42,APP_HUE:{},STYLE:{},Covers:{setupFront:()=>'',randomFront:()=>''},ANDROID:false,cfgInfo:{config:{ui:{emuCase:true,surpriseMe:'off'}}},orderShelves:x=>x};
  vm.runInNewContext(src.slice(from,to),context);
  const g={kind:'rom',title:'Game',id:'game'},old={kind:'emulator',title:'Open Dolphin',id:'emu-wii'};
  const shelves=context.prepare([{id:'wii',kind:'console',hasEmulator:true,emulatorName:'Dolphin',games:[g,old,{...g,id:'hidden'}]}]);
  assert.equal(shelves[0].items.length,1);assert.equal(shelves[0].items[0].id,'game');
  assert.equal(context.prepare([{id:'wii',kind:'console',hasEmulator:true,games:[]}])[0].items[0].kind,'setup');
});
