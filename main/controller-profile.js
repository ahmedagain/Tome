'use strict';
// Dolphin XInput profiles. Never write config while the emulator is running.
const fs=require('node:fs'),path=require('node:path'),emucfg=require('./emucfg');
const FACE=['A','B','X','Y'], DEFAULT={a:'A',b:'B',x:'X',y:'Y'}, quote=String.fromCharCode(96);
function supported(system,exe){return ['gc','wii'].includes(system)&&/dolphin/i.test(path.basename(exe||''));}
// SDL device qualifiers must come from Dolphin's existing config or an
// actual SDL enumeration, never from a guessed Windows friendly name.
function sdlDevice(v){return typeof v==='string'&&/^SDL\/[0-9]{1,2}\/[^\r\n\x00-\x1f\x7f]{1,160}$/.test(v)?v:'';}
function normalize(p){
  if(!p||!Number.isInteger(p.slot)||p.slot<0||p.slot>3||!p.face||!['nunchuk','sideways'].includes(p.style))throw Error('Invalid controller profile');
  const face={};for(const k of Object.keys(DEFAULT)){if(!FACE.includes(p.face[k]))throw Error('Invalid button');face[k]=p.face[k];}
  const device=p.device?sdlDevice(p.device):'';if(p.device&&!device)throw Error('Invalid SDL controller device');
  return {slot:p.slot,face,style:p.style,...(device?{device}:{})};
}
function profile(system,p){
  p=normalize(p);const key=s=>quote+s+quote,f=k=>key('Button '+p.face[k]),out={Device:p.device||'XInput/'+p.slot+'/Gamepad'};
  const dpad={'D-Pad/Up':key('Pad N'),'D-Pad/Down':key('Pad S'),'D-Pad/Left':key('Pad W'),'D-Pad/Right':key('Pad E')};
  const stick=(group,side)=>Object.fromEntries(['Up','Down','Left','Right'].map((k,i)=>[group+'/'+k,key(side+' '+['Y+','Y-','X-','X+'][i])]));
  if(system==='gc')return {...out,'Buttons/A':f('a'),'Buttons/B':f('b'),'Buttons/X':f('x'),'Buttons/Y':f('y'),'Buttons/Z':key('Shoulder R'),'Buttons/Start':key('Start'),...stick('Main Stick','Left'),...stick('C-Stick','Right'),...dpad,'Triggers/L':key('Trigger L'),'Triggers/R':key('Trigger R'),'Triggers/L-Analog':key('Trigger L'),'Triggers/R-Analog':key('Trigger R')};
  if(system==='wii')return {...out,Source:'1','Buttons/A':f('a'),'Buttons/B':f('b'),'Buttons/1':f('x'),'Buttons/2':f('y'),'Buttons/+':key('Start'),'Buttons/-':key('Back'),'Buttons/Home':key('Thumb R'),...dpad,...stick('IR','Right'),'Shake/X':key('Shoulder R'),'Shake/Y':key('Shoulder R'),'Shake/Z':key('Shoulder R'),Extension:p.style==='sideways'?'None':'Nunchuk','Options/Sideways Wiimote':p.style==='sideways'?'True':'False',...stick('Nunchuk/Stick','Left'),'Nunchuk/Buttons/C':key('Shoulder L'),'Nunchuk/Buttons/Z':key('Trigger L')};
  throw Error('Unsupported console');
}
function target(system,exe){
  if(!supported(system,exe))return null;
  const dirs=emucfg.dolphinUserDirs(exe);
  const dir=dirs.find(d=>fs.existsSync(path.join(d,'Config')))||dirs[dirs.length-1];
  if(!dir)return null;
  const root=path.join(dir,'Config');
  return {file:path.join(root,system==='wii'?'WiimoteNew.ini':'GCPadNew.ini'),section:system==='wii'?'Wiimote1':'GCPad1',core:path.join(root,'Dolphin.ini')};
}
function readSection(file,section){
  let buf;try{buf=fs.readFileSync(file);}catch(e){if(e.code==='ENOENT')return {};throw e;}
  if(buf.includes(0)||!Buffer.from(buf.toString('utf8'),'utf8').equals(buf))throw Error('Controller config is not UTF-8 text; use emulator settings.');
  let active=false,out={};
  for(const l of buf.toString('utf8').replace(/^\uFEFF/,'').split(/\r?\n/)){
    const m=/^\s*\[(.+)\]\s*$/.exec(l);if(m){active=m[1]===section;continue;}
    const i=l.indexOf('=');if(active&&i>0)out[l.slice(0,i).trim()]=l.slice(i+1).trim();
  }return out;
}
function current(system,exe){
  const t=target(system,exe),p={slot:0,face:{...DEFAULT},style:'nunchuk'};
  if(!t)return null;
  const s=readSection(t.file,t.section),m=/^XInput\/([0-3])\/Gamepad$/i.exec(s.Device||'');
  if(m)p.slot=+m[1];else if(sdlDevice(s.Device))p.device=s.Device;
  const names=system==='gc'?['A','B','X','Y']:['A','B','1','2'];
  names.forEach((n,i)=>{const m=/^Button ([ABXY])$/.exec((s['Buttons/'+n]||'').split(quote).join(''));if(m)p.face[Object.keys(DEFAULT)[i]]=m[1];});
  if(s.Extension==='None'&&s['Options/Sideways Wiimote']==='True')p.style='sideways';
  return {profile:p,device:s.Device||'',configured:Object.keys(s).some(k=>k.startsWith('Buttons/')&&!!s[k]),source:s.Source||'',extension:s.Extension||''};
}
function apply(system,exe,p,{onlyEmpty=false}={}){
  const t=target(system,exe);if(!t)throw Error('Use native controller settings for this emulator.');
  const s=readSection(t.file,t.section);
  if(onlyEmpty&&(s.Device||Object.keys(s).some(k=>k.startsWith('Buttons/')&&s[k])||(system==='wii'&&s.Source&&s.Source!=='1')))return {ok:true,skipped:true};
  if(onlyEmpty&&system==='gc'){const port=readSection(t.core,'Core').SIDevice0;if(port&&port!=='6')return {ok:true,skipped:true};}
  const want=profile(system,p);
  emucfg.setIni(t.file,t.section,want,'Tome controller:');
  const got=readSection(t.file,t.section);
  if(Object.keys(want).some(k=>got[k]!==want[k]))throw Error('Controller config could not be saved.');
  if(system==='gc'){
    emucfg.setIni(t.core,'Core',{SIDevice0:'6'},'Tome controller:');
    if(readSection(t.core,'Core').SIDevice0!=='6')throw Error('GameCube port could not be enabled.');
  }
  return {ok:true,device:want.Device};
}
module.exports={supported,normalize,profile,current,apply,sdlDevice};
