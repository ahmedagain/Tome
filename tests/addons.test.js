'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const a=require('../main/addons'),cfg=require('../main/config');
test('per-game addon links persist with existing choices and reject relative paths',()=>{
  const c=cfg.defaults(),dir=path.resolve(os.tmpdir(),'Tome DLC'),id='sw2:'+path.join(dir,'game.nup');
  c.games[id]={title:'Game',status:'playing',addonsFolder:dir,updateFolder:'../wrong'};
  const n=cfg.normalize(c);assert.equal(n.games[id].addonsFolder,dir);assert.equal(n.games[id].title,'Game');assert.equal(n.games[id].updateFolder,undefined);
  assert.equal(a.clean('relative'), '');assert.equal(a.clean(dir+'\0'),'');
});
test('addon inventory is read-only and excludes unrelated files',()=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'tome-addons-'));
  try{fs.mkdirSync(path.join(dir,'extra'));for(const n of ['dlc.nsp','readme.txt','extra/update.nup'])fs.writeFileSync(path.join(dir,n),'fixture');
    const inv=a.inventory('sw2',dir);assert.equal(inv.exists,true);assert.equal(inv.count,2);
    assert.equal(a.inventory('ps3',dir).count,0);assert.equal(a.inventory('sw2',path.join(dir,'missing')).exists,false);
    assert.equal(fs.readFileSync(path.join(dir,'dlc.nsp'),'utf8'),'fixture');
  }finally{fs.rmSync(dir,{recursive:true,force:true})}
});
test('full extracted update only boots for matching program ID and complete files',()=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'tome-update-rom-'));
  const make=(name,id)=>{const root=path.join(dir,name);fs.mkdirSync(path.join(root,'exefs'),{recursive:true});fs.mkdirSync(path.join(root,'romfs'));
    const exe=path.join(root,'exefs','main'),b=Buffer.alloc(0x100);b.write('META');b.writeUInt32LE(0x80,0x70);b.write('ACI0',0x80);b.writeBigUInt64LE(id,0x90);
    fs.writeFileSync(exe,'fixture');fs.writeFileSync(exe+'.npdm',b);return {root,exe};};
  try{const base=make('base',0x0400000000000000n),same=make('same',0x0400000000000000n),wrong=make('wrong',0x0400000000001000n);
    assert.equal(a.extractedUpdate(base.exe,same.root),same.exe);assert.equal(a.extractedUpdate(base.exe,wrong.root),null);
    fs.rmSync(path.join(same.root,'romfs'),{recursive:true});assert.equal(a.extractedUpdate(base.exe,same.root),null);
  }finally{fs.rmSync(dir,{recursive:true,force:true})}
});
