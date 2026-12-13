'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const d=require('../main/emudownload');
test('fixed providers',()=>{
  assert.equal(d.providerFor({id:'gc'}),'dolphin');assert.equal(d.providerFor({id:'wii'}),'dolphin');
  assert.equal(d.providerFor({id:'snes',raCore:'snes9x'}),'retroarch');assert.equal(d.providerFor({id:'ps3'}),'rpcs3');assert.equal(d.providerFor({id:'sw2'}),'eglantine');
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

test('every configured console has at least one acquisition option',()=>{
  const {CONSOLES}=require('../main/systems');
  for(const def of CONSOLES)assert.ok(d.optionsFor(def).length,def.id);
  assert.deepEqual(d.optionsFor({id:'psx',raCore:'swanstation'}).map(o=>o.id),['duckstation','retroarch']);
  assert.deepEqual(d.optionsFor({id:'gba',raCore:'mgba'}).map(o=>o.id),['mgba','vba','retroarch']);
});
test('GitHub package selection refuses wrong architecture, repo, debug and source archives',()=>{
  const p=d.PROVIDERS.rpcs3,tag='build-abcdef',name='rpcs3-v0.0.44-12345-abcd_win64_msvc.7z',url='https://github.com/'+p.repo+'/releases/download/'+tag+'/'+name;
  const valid={name,size:12345678,digest:'sha256:'+'a'.repeat(64),browser_download_url:url,state:'uploaded'};
  const r={tag_name:tag,assets:[{...valid,name:name.replace('win64','arm64')},{...valid,browser_download_url:url.replace(p.repo,'elsewhere/rpcs3')},valid]};
  assert.deepEqual(d.githubAsset(p,r),{url,version:tag,size:12345678,sha256:'a'.repeat(64),ext:'.7z'});
  assert.throws(()=>d.githubAsset(p,{...r,assets:r.assets.slice(0,2)}));
  assert.throws(()=>d.githubAsset(p,{...r,prerelease:true}));
  assert.throws(()=>d.githubAsset(p,{...r,assets:[{...valid,digest:'sha256:bad'}]}));
});
test('Eglantine prefers versioned Windows zip and refuses pgo/arm64 variants',()=>{
  const p=d.PROVIDERS.eglantine,tag='v1.0.1';
  const a=name=>({name,size:80000000,browser_download_url:'https://github.com/'+p.repo+'/releases/download/'+tag+'/'+name});
  const r={tag_name:tag,assets:[a('eglantine-windows-x86_64.zip'),a('eglantine_v1.0.1_windows-x86_64-pgo.zip'),a('eglantine_v1.0.1_windows-x86_64.zip')]};
  assert.ok(d.githubAsset(p,r).url.endsWith('eglantine_v1.0.1_windows-x86_64.zip'));
});
