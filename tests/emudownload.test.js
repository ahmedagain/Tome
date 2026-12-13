'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const d=require('../main/emudownload');
test('fixed providers',()=>{
  assert.equal(d.providerFor({id:'gc'}),'dolphin');assert.equal(d.providerFor({id:'wii'}),'dolphin');
  assert.equal(d.providerFor({id:'snes',raCore:'snes9x'}),'retroarch');assert.equal(d.providerFor({id:'ps3'}),null);
});
test('official Dolphin x64 asset only',()=>{
  const url='https://dl.dolphin-emu.org/releases/2609b/dolphin-2609b-x64.7z';
  assert.deepEqual(d.dolphinAsset({shortrev:'2609b',artifacts:[{system:'Windows x64',url}]}),{url,version:'2609b'});
  for(const bad of ['https://evil.example/file.7z',url+'?redirect=1'])assert.throws(()=>d.dolphinAsset({shortrev:'2609b',artifacts:[{system:'Windows x64',url:bad}]}));
});
test('HTTPS and official hosts only',()=>{
  const h=['dl.dolphin-emu.org'];assert.ok(d.allowed('https://dl.dolphin-emu.org/releases/a.7z',h));
  for(const bad of ['http://dl.dolphin-emu.org/a','https://dl.dolphin-emu.org.evil.example/a','https://dl.dolphin-emu.org@evil.example/a','https://dl.dolphin-emu.org:8443/a'])assert.equal(d.allowed(bad,h),false);
});
test('reject unsafe archive paths',()=>{
  assert.equal(d.archivePath('Dolphin-x64/Dolphin.exe'),'Dolphin-x64/Dolphin.exe');
  for(const n of ['../evil.exe','C:\\evil.exe','/evil','dir/../../evil','dir/CON.txt','dir/file:stream','dir/trailing.','dir//file','dir/COM1','dir/a\nb'])assert.throws(()=>d.archivePath(n));
});
test('reject links, collisions and oversized archives',()=>{
  const file='-rw-r--r--  0 0 0 100 Nov 8 00:00 Dolphin.exe';
  assert.equal(d.validateListing('Dolphin.exe\n',file+'\n'),1);
  assert.throws(()=>d.validateListing('Dolphin.exe\ndolphin.EXE\n',file+'\n'+file));
  assert.throws(()=>d.validateListing('link\n','lrwxrwxrwx  0 0 0 0 Nov 8 00:00 link -> outside\n'));
  assert.throws(()=>d.validateListing('Dolphin.exe\n',file.replace('100','9999999999')));
});
