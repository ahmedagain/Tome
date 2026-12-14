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

test('Home includes never-played games, deduplicates favorites and retains console shelf references',()=>{
  const src=fs.readFileSync(path.join(__dirname,'../renderer/app.js'),'utf8'),from=src.indexOf('function buildHome(){'),to=src.indexOf('// (beta.14) automatic shelves:',from);
  assert.ok(from>=0&&to>from);
  const home={id:'home',kind:'home'},g=(id,title)=>({id,title,kind:'rom'}),a=g('a','Alpha'),z=g('z','Zelda'),b=g('b','Beta'),sh1={id:'wii',kind:'console',items:[z,a]},sh2={id:'ps3',kind:'console',items:[b,a]};
  const context={HOME:home,allShelves:[home,sh1,sh2],shelves:[home,sh1,sh2],sysIdx:0,HIST:{z:{count:1,last:99}},favSet:()=>new Set(['z','b']),isGame:g=>g.kind==='rom',ON_ANDROID:false,ANDROID:false,cfgInfo:{config:{ui:{collections:[]}}},autoNeeded:()=>false,cur:()=>home};
  vm.runInNewContext(src.slice(from,to)+'\nbuildHome()',context);
  assert.deepEqual(Array.from(home.items,x=>x.id),['z','b','a']);assert.equal(context.shelves[0],home);assert.equal(context.shelves[1],sh1);assert.equal(context.shelves[2],sh2);
  assert.equal(sh1.items.length,2);assert.equal(sh2.items.length,2);assert.equal(a._shelf,1);
});

test('Home view toggle persists and switches the carousel/grid without rebuilding the library',()=>{
  const src=fs.readFileSync(path.join(__dirname,'../renderer/app.js'),'utf8'),from=src.indexOf('const HOME_COLS=5,HOME_PAGE=15,HOME_CAROUSEL=7;'),to=src.indexOf('function build(){',from);
  assert.ok(from>=0&&to>from);let saved=0,rerendered=0;const home={items:Array.from({length:30},(_,i)=>({id:i}))},ctx={ANDROID:false,HOME:home,cur:()=>home,mode:'browse',cfgInfo:{config:{ui:{}}},api:{saveConfig:()=>{saved++;return Promise.resolve()}},renderHints:()=>{rerendered++},play_:()=>{},sel:10,go:i=>{ctx.sel=i}};
  vm.runInNewContext(src.slice(from,to)+'\nhomeGrid=()=>{};',ctx);
  assert.equal(ctx.homeView(),'carousel');ctx.homePage(1);assert.equal(ctx.sel,17);ctx.homeToggleView();assert.equal(ctx.homeView(),'grid');ctx.homeVertical(-1);assert.equal(ctx.sel,12);ctx.homePage(1);assert.equal(ctx.sel,27);assert.equal(saved,1);assert.equal(rerendered,1);
  const cfg=config.defaults();assert.equal(cfg.ui.homeLibraryView,'carousel');cfg.ui.homeLibraryView='grid';assert.equal(config.normalize(cfg).ui.homeLibraryView,'grid');cfg.ui.homeLibraryView='invalid';assert.equal(config.normalize(cfg).ui.homeLibraryView,'carousel');
});
