'use strict';
const fs=require('fs'),d=require('../main/update-delta');
const [from,to,base,target,out]=process.argv.slice(2);
if(!from||!to||!base||!target||!out)throw Error('Usage: node scripts/build-delta.js FROM TO BASE_EXE TARGET_EXE OUTPUT');
const patch=d.build(fs.readFileSync(base),fs.readFileSync(target),from,to,fs.readFileSync('LICENSE'),fs.readFileSync('THIRD-PARTY-NOTICES.md'));
fs.writeFileSync(out,patch,{flag:'wx'});console.log('Delta bytes:',patch.length);
