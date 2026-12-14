'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),d=require('../main/update-delta'),u=require('../main/updater');
test('exact-base delta reconstructs changed executable and notices',()=>{
 const base=Buffer.alloc(196608,12),target=Buffer.from(base);target[70000]=99;
 const p=d.build(base,target,'1.1.3','1.2.0',Buffer.from('license'),Buffer.from('notices'));
 const result=d.applyBytes(base,p,'1.1.3','1.2.0');
 assert.deepEqual(result,[target,Buffer.from('license'),Buffer.from('notices')]);
 assert.throws(()=>d.applyBytes(Buffer.alloc(base.length),p,'1.1.3','1.2.0'));
 assert.throws(()=>d.applyBytes(base,p,'1.1.2','1.2.0'));
 assert.throws(()=>d.applyBytes(base,p.subarray(0,20),'1.1.3','1.2.0'));
});
test('delta selection requires trusted smaller exact-version asset',()=>{
 const repos=['ahmedagain/Tome'],url='https://github.com/ahmedagain/Tome/releases/download/v1.2.0/',digest='sha256:'+ 'a'.repeat(64),name='Tome-Delta-from-1.1.3.tdelta';
 const full={name:'Tome-Setup.exe',size:100000,tag:'v1.2.0',version:'1.2.0'};
 const a={name,size:2000,digest,browser_download_url:url+name};
 assert.equal(u.pickDelta({assets:[a]},full,'1.1.3',repos).name,name);
 assert.equal(u.pickDelta({assets:[a]},full,'1.1.2',repos),null);
 assert.equal(u.pickDelta({assets:[{...a,size:95000}]},full,'1.1.3',repos),null);
 assert.equal(u.pickDelta({assets:[{...a,browser_download_url:'https://example.com/'+name}]},full,'1.1.3',repos),null);
});
