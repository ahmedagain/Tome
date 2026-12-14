'use strict';
const test=require('node:test'), assert=require('node:assert/strict');
const fs=require('node:fs'), path=require('node:path'), vm=require('node:vm');
const source=fs.readFileSync(path.join(__dirname,'../main/homemenu.js'),'utf8');
function harness(sendKeys,controller={}){
  const state={windows:[],keys:[],front:0,menu:[],quit:0,focus:0};
  class FakeWindow {
    constructor(opts){
      this.opts=opts;this.destroyed=false;this.visible=false;this.events={};this.messages=[];
      this.webContents={isLoading:()=>false,send:(channel,data)=>this.messages.push({channel,data}),on(){},once(){}};
      state.windows.push(this);
    }
    isDestroyed(){return this.destroyed} isVisible(){return this.visible}
    showInactive(){this.visible=true} hide(){this.visible=false}
    destroy(){this.destroyed=true;this.visible=false;this.events.closed?.()}
    on(n,fn){this.events[n]=fn} loadFile(){} setBounds(){} getBounds(){return {x:0,y:0,width:1280,height:720}}
    setIgnoreMouseEvents(){} setAlwaysOnTop(){} moveTop(){}
    setFocusable(on){this.focusable=on} focus(){state.focus++}
    getNativeWindowHandle(){return Buffer.alloc(8)}
  }
  const bounds={x:0,y:0,width:1280,height:720};
  const module={exports:{}};
  const req=p=>p==='electron'?{BrowserWindow:FakeWindow,screen:{getPrimaryDisplay:()=>({bounds})}}:p==='./homeach'?{available:async()=>({on:false})}:require(p);
  vm.runInNewContext(source,{require:req,module,exports:module.exports,__dirname:path.join(__dirname,'../main'),process:{platform:'win32'},setTimeout,clearTimeout,console});
  const menu=module.exports;
  menu.init({padwatch:{setMenu:on=>state.menu.push(on),focusOnce:()=>true,front:()=>state.front++,sendKeys:keys=>{state.keys.push([...keys]);return sendKeys?sendKeys(keys):Promise.resolve(true)}},onQuit:()=>state.quit++,...controller});
  const begin=(systemId='ci',exe='fixture.exe')=>{menu.begin({systemId,exe,title:'Fixture',systemName:'Test console',hotkeys:{},file:'fixture.rom'});menu.ready()};
  const opened=()=>state.windows.at(-1).messages.filter(m=>m.channel==='home:open').at(-1).data;
  return {menu,state,begin,opened};
}
test('external game menu takes focus, offers settings, resumes without quit, retains session preferences',async()=>{
  const {menu,state,begin,opened}=harness();try{
    begin();await menu.open();assert.ok(menu.isOpen());assert.ok(state.focus>0);
    assert.ok(opened().actions.includes('sessionsettings'));assert.equal(opened().emulator,'fixture.exe');
    assert.equal(menu.ownsSender(state.windows[0].webContents),true);assert.equal(menu.ownsSender({}),false);
    const prefs=menu.preferences({layout:'center',reduceMotion:true,exe:'bad.exe'});
    assert.equal(prefs.layout,'center');assert.equal(prefs.reduceMotion,true);assert.equal(prefs.exe,undefined);
    await menu.act('resume');assert.equal(menu.isOpen(),false);assert.equal(state.quit,0);assert.ok(state.front>0);
    await menu.open();assert.equal(opened().layout,'center');assert.equal(opened().reduceMotion,true);
    await menu.act('quit');assert.equal(state.quit,1);
  }finally{menu.end()}
});
test('known emulator pause and resume use the same configured hotkey',async()=>{
  const {menu,state,begin,opened}=harness();try{
    begin('wii','Dolphin.exe');await menu.open();
    assert.ok(opened().actions.includes('save'));assert.ok(opened().actions.includes('load'));
    assert.equal(state.keys.length,1);assert.equal(state.keys[0][0],'f10');
    await menu.act('resume');assert.equal(state.keys.length,2);assert.equal(state.keys[1][0],'f10');assert.equal(state.quit,0);
  }finally{menu.end()}
});
test('unsupported and invalid actions cannot close a running game menu',async()=>{
  const {menu,state,begin}=harness();try{
    begin();await menu.open();await menu.act('save');await menu.act('not-an-action');
    assert.ok(menu.isOpen());assert.equal(state.keys.length,0);assert.equal(state.quit,0);
  }finally{menu.end()}
});
test('late hotkey completion from old game cannot close or refocus new session',async()=>{
  let complete; const {menu,state,begin}=harness(keys=>state.keys.length===1?Promise.resolve(true):new Promise(r=>{complete=r}));
  try{
    begin('wii','Dolphin.exe');await menu.open();const closing=menu.act('resume');
    await Promise.resolve();await Promise.resolve();assert.equal(typeof complete,'function');
    menu.end();begin();await menu.open();const before=state.front;complete(true);await closing;
    assert.ok(menu.isOpen());assert.equal(state.front,before);assert.equal(menu.preferences({layout:'side'}).layout,'side');
  }finally{menu.end()}
});

test('controller configuration uses session metadata and requires explicit prepared mapping',async()=>{
  const requests=[], applied=[];
  const {menu,begin,opened}=harness(null,{
    controllerInfo:async(meta,profile)=>{requests.push({meta,profile});return profile?{profile:{slot:profile.slot}}:{supported:true,slots:[2]};},
    onController:(meta,p)=>applied.push({meta,p})
  });
  try{
    begin('wii','Dolphin.exe');await menu.open();assert.equal(opened().controllerSettings,true);
    await menu.act('controllerapply');assert.ok(menu.isOpen());assert.equal(applied.length,0);
    assert.deepEqual(await menu.controls({mode:'status',exe:'untrusted.exe'}),{supported:true,slots:[2]});
    assert.equal(requests[0].meta.exe,'Dolphin.exe');
    const ready=await menu.controls({mode:'prepare',profile:{slot:2}});assert.equal(ready.ok,true);
    assert.equal(applied.length,0);
    await menu.act('controllerapply');assert.equal(applied.length,1);assert.equal(applied[0].p.slot,2);assert.equal(applied[0].meta.exe,'Dolphin.exe');
  }finally{menu.end()}
});
test('native mapping request closes game session and targets running emulator',async()=>{
  const applied=[];const {menu,begin}=harness(null,{onController:(meta,p)=>applied.push({meta,p})});
  try{begin('ps3','rpcs3.exe');await menu.open();await menu.act('controllernative');assert.equal(applied[0].meta.exe,'rpcs3.exe');assert.equal(applied[0].p,null);}
  finally{menu.end()}
});
