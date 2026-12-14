'use strict';
// Explicit --tome-smoke-test only. Exercise the actual packaged Electron overlay,
// a real external Windows window, the native input helper and launcher process
// lifecycle without requiring copyrighted games, firmware or network downloads.
const fs=require('node:fs'), path=require('node:path');
const delay=ms=>new Promise(r=>setTimeout(r,ms));
async function until(fn,label,ms=10000){
  const end=Date.now()+ms;
  while(Date.now()<end){if(await fn())return;await delay(100);}
  throw Error('Session smoke: '+label);
}
async function run(d){
  if(process.platform!=='win32')throw Error('Session smoke requires Windows');
  const checks=[], main=d.mainWindow, mark=path.join(d.app.getPath('userData'),'tome-ci-game-ready.txt');
  // The workflow compiles this native fixture into the installed test data
  // directory. Do not rely on PowerShell script execution or a shell wrapper.
  const exe=path.join(d.app.getPath('userData'),'Tome-CI-Game.exe');
  const failure=mark+'.error';
  if(!fs.existsSync(exe))throw Error('Session smoke: compiled CI game fixture is missing');
  let exitInfo=null, overlay=null; const errors=[];
  const probe=async js=>{
    if(!overlay||overlay.isDestroyed()||overlay.webContents.isLoading())return false;
    return overlay.webContents.executeJavaScript(js);
  };
  try{
    fs.rmSync(mark,{force:true});fs.rmSync(failure,{force:true});
    const r=d.launcher.launchGame({emulator:exe,gameArgs:'"{rom}"'},mark,info=>{exitInfo=info;d.onExit(info);});
    if(!r.pid)throw Error('Session smoke: external fixture did not spawn');
    d.begin();
    await until(()=>{
      if(fs.existsSync(failure))throw Error('Session smoke: external fixture error: '+fs.readFileSync(failure,'utf8').slice(0,2000));
      if(exitInfo)throw Error('Session smoke: external fixture exited before showing its window: '+JSON.stringify(exitInfo).slice(0,2000));
      return fs.existsSync(mark)&&d.launcher.isRunning();
    },'external test window did not open',20000);checks.push('external program launch');
    d.homemenu.begin({systemId:'ci-fixture',systemName:'Test console',title:'Tome CI game',exe,hotkeys:{}});
    d.watchPad({appPid:r.pid,home:true});
    await until(()=>d.padwatch.isReady(),'native controller helper did not report READY',30000);
    if(!d.isShortcutRegistered())throw Error('Session smoke: keyboard shortcut not registered');checks.push('native helper ready and keyboard shortcut registered');
    d.stepAside();d.homemenu.ready();
    if(main.isDestroyed()||!d.launcher.isRunning())throw Error('Session smoke: main window or external program disappeared');
    await d.homemenu.toggle();
    await until(()=>{overlay=d.BrowserWindow.getAllWindows().find(w=>!w.isDestroyed()&&w!==main&&w.getTitle()==='Tome Home');return !!overlay;},'overlay missing');
    overlay.webContents.on('console-message',(_e,x)=>{if(x&&typeof x==='object'&&(x.level==='error'||x.level===3))errors.push(String(x.message||''));});
    await until(()=>probe("document.body.classList.contains('open') && document.getElementById('title').textContent==='Tome CI game' && document.getElementById('items').textContent.includes('Game settings')"),'overlay did not render game actions');
    checks.push('real overlay opens while process stays alive');
    // Exercise the same event path used by the controller helper, not a DOM mock.
    d.homemenu.button('down',true);d.homemenu.button('ok',true);
    await until(()=>probe("document.body.classList.contains('in-settings')"),'game settings navigation failed');
    const wasCenter=await probe("document.body.classList.contains('layout-center')");
    d.homemenu.button('ok',true);
    await until(async()=>await probe("document.body.classList.contains('layout-center')")!==wasCenter,'session preference IPC failed');
    checks.push('controller event navigation and session settings IPC');
    d.homemenu.button('cancel',true);
    await until(()=>probe("!document.body.classList.contains('in-settings')"),'settings Back failed');
    d.homemenu.button('cancel',true);
    await until(()=>!d.homemenu.isOpen()&&!overlay.isVisible(),'Resume did not close overlay');
    if(!d.launcher.isRunning()||main.isDestroyed())throw Error('Session smoke: Resume ended game');
    checks.push('resume without relaunch or closing Tome');
    await d.homemenu.toggle();
    await until(()=>probe("document.body.classList.contains('open')"),'overlay did not reopen');
    if(await probe("document.body.classList.contains('layout-center')")===wasCenter)throw Error('Session smoke: session preference lost');
    await d.homemenu.act('quit');
    await until(()=>exitInfo&&!d.launcher.isRunning()&&!d.homemenu.isOpen()&&main.isVisible()&&!main.isDestroyed(),'quit did not restore Tome',15000);
    if(d.isShortcutRegistered())throw Error('Session smoke: session keyboard shortcut leaked');
    if(exitInfo.failedToStart||errors.length)throw Error('Session smoke: '+(errors.join('; ')||'external program failed'));
    checks.push('quit, process exit, shelf restored and shortcut removed');
    return {ok:true,checks};
  }finally{
    d.endShortcut();d.homemenu.end();d.padwatch.stop();
    if(d.launcher.isRunning()){d.launcher.stopRunning();await delay(500);}
    try{if(!main.isDestroyed()){d.stepIn();main.setOpacity(1);}}catch{}
    fs.rmSync(mark,{force:true});fs.rmSync(failure,{force:true});
  }
}
module.exports={run};
