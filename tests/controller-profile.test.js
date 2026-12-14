'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const d=require('../main/controller-profile'),pads=require('../main/padsense');
const sample=()=>({slot:2,face:{a:'B',b:'A',x:'Y',y:'X'},style:'nunchuk'});
test('actual XInput slots are parsed and deduplicated',()=>{
  assert.deepEqual(pads.parseSlots('XINPUT 2\r\nXINPUT 0\nXINPUT 2\nXINPUT 4\njunk 1'),[0,2]);
});
test('Dolphin mappings use the chosen device and validated face buttons',()=>{
  const p=d.profile('gc',sample());
  assert.equal(p.Device,'XInput/2/Gamepad');
  assert.equal(p['Buttons/A'],String.fromCharCode(96)+'Button B'+String.fromCharCode(96));
  assert.equal(p['Buttons/B'],String.fromCharCode(96)+'Button A'+String.fromCharCode(96));
  assert.equal(d.profile('wii',sample()).Extension,'Nunchuk');
  assert.equal(d.profile('wii',{...sample(),style:'sideways'}).Extension,'None');
  assert.equal(d.profile('wii',sample()).Source,'1');
  assert.equal(d.supported('wii','retroarch.exe'),false);
  assert.throws(()=>d.normalize({...sample(),slot:4}));
  assert.throws(()=>d.normalize({...sample(),face:{...sample().face,a:'invalid'}}));
});
test('portable Dolphin profiles preserve existing bindings, write explicitly and back up original files',()=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'tome-controller-'));
  try{
    const exe=path.join(dir,'Dolphin.exe'),config=path.join(dir,'User','Config'),gc=path.join(config,'GCPadNew.ini'),wii=path.join(config,'WiimoteNew.ini');
    fs.writeFileSync(exe,'fixture');fs.writeFileSync(path.join(dir,'portable.txt'),'');fs.mkdirSync(config,{recursive:true});
    const old='[GCPad1]\nDevice = SDL/0/Existing Pad\nButtons/A = old binding\n\n[GCPad2]\nDevice = Other Pad\n';
    fs.writeFileSync(gc,old);
    assert.equal(d.apply('gc',exe,sample(),{onlyEmpty:true}).skipped,true);
    assert.equal(fs.readFileSync(gc,'utf8'),old);
    d.apply('gc',exe,sample());assert.equal(d.current('gc',exe).device,'XInput/2/Gamepad');
    assert.equal(d.current('gc',exe).profile.face.a,'B');
    assert.equal(fs.readFileSync(gc+'.boxshelf-bak','utf8'),old);
    assert.match(fs.readFileSync(gc,'utf8'),/\[GCPad2\]\nDevice = Other Pad/);
    assert.match(fs.readFileSync(path.join(config,'Dolphin.ini'),'utf8'),/SIDevice0 = 6/);
    fs.writeFileSync(wii,'[Wiimote1]\nSource = 2\nDevice = Real Wii Remote\n');
    assert.equal(d.apply('wii',exe,sample(),{onlyEmpty:true}).skipped,true);
    fs.unlinkSync(wii);
    assert.equal(d.apply('wii',exe,sample(),{onlyEmpty:true}).device,'XInput/2/Gamepad');
    assert.equal(d.current('wii',exe).source,'1');
    assert.equal(d.current('wii',exe).extension,'Nunchuk');
  }finally{fs.rmSync(dir,{recursive:true,force:true})}
});

test('controller detection distinguishes native HID, confirmed XInput and unavailable probing',()=>{
  assert.deepEqual(pads.combineControllers({ok:true,slots:[5]},null,[]),{slots:[],native:['PlayStation'],probeOk:true,inputLive:true,probeError:''});
  assert.deepEqual(pads.combineControllers({ok:true,slots:[1,4]},null,[]).slots,[1]);
  const failed=pads.combineControllers({ok:false,slots:[]},{ok:false,slots:[],error:'timeout'},[{style:'ps'}]);
  assert.equal(failed.probeOk,false);assert.deepEqual(failed.native,['PlayStation']);assert.equal(failed.probeError,'timeout');
  assert.deepEqual(pads.combineControllers({ok:false,slots:[]},{ok:true,slots:[2]},[]).slots,[2]);
});

test('native SDL profiles use exact qualified device names instead of XInput',()=>{
  const device='SDL/0/DualSense Wireless Controller',p={...sample(),device};
  assert.equal(d.profile('gc',p).Device,device);assert.equal(d.profile('wii',p).Device,device);
  assert.throws(()=>d.normalize({...p,device:'SDL/0/Pad\nButtons/A = bad'}));
  const line='SDLNAME '+Buffer.from('DualSense Wireless Controller').toString('base64');
  assert.deepEqual(pads.parseSDL(line+'\n'+line),[device,'SDL/1/DualSense Wireless Controller']);
});
