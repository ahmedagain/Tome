'use strict';
const fs=require('fs').promises, path=require('path'), crypto=require('crypto'), zlib=require('zlib');
const MAX=400*1048576, BLOCK=65536, META=4*1048576;
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const names=['Tome.exe','LICENSE','THIRD-PARTY-NOTICES.md'];
function build(base,target,from,to,license,notices){
  if(!base.length||!target.length||base.length>MAX||target.length>MAX)throw Error('Invalid executable size.');
  const blocks=new Map(), ops=[], literal=[];
  for(let i=0;i<base.length;i+=BLOCK){const b=base.subarray(i,i+BLOCK);blocks.set(hash(b),i);}
  for(let i=0;i<target.length;i+=BLOCK){const b=target.subarray(i,i+BLOCK), off=blocks.get(hash(b));if(off!==undefined)ops.push([off,b.length]);else{ops.push([-1,b.length]);literal.push(b);}}
  const meta=Buffer.from(JSON.stringify({format:1,from,to,base:hash(base),target:hash(target),size:target.length,ops,license:license.toString('base64'),notices:notices.toString('base64')}));
  if(meta.length>META)throw Error('Delta metadata too large.');
  const head=Buffer.alloc(4);head.writeUInt32LE(meta.length);return zlib.gzipSync(Buffer.concat([head,meta,...literal]));
}
function applyBytes(base,patch,from,to){
  if(base.length>MAX||patch.length>MAX)throw Error('Delta too large.');
  const data=zlib.gunzipSync(patch,{maxOutputLength:MAX+META+4});
  if(data.length<4)throw Error('Truncated delta.');
  const n=data.readUInt32LE(0);if(n>META||n>data.length-4)throw Error('Invalid delta header.');
  const m=JSON.parse(data.subarray(4,4+n));
  if(m.format!==1||m.from!==from||m.to!==to||hash(base)!==m.base||!Number.isSafeInteger(m.size)||m.size<1||m.size>MAX||!Array.isArray(m.ops)||m.ops.length!==Math.ceil(m.size/BLOCK))throw Error('Delta does not match the installed version.');
  const out=Buffer.alloc(m.size);let pos=0, cursor=4+n;
  for(const op of m.ops){if(!Array.isArray(op)||op.length!==2)throw Error('Invalid delta operation.');const [off,len]=op;if(!Number.isSafeInteger(off)||!Number.isSafeInteger(len)||len!==Math.min(BLOCK,m.size-pos)||off< -1)throw Error('Invalid delta bounds.');if(off===-1){if(cursor+len>data.length)throw Error('Truncated delta literal.');data.copy(out,pos,cursor,cursor+len);cursor+=len;}else{if(off+len>base.length)throw Error('Invalid base reference.');base.copy(out,pos,off,off+len);}pos+=len;}
  if(cursor!==data.length||pos!==m.size||hash(out)!==m.target)throw Error('Delta target checksum mismatch.');
  const extras=[m.license,m.notices].map(x=>{if(typeof x!=='string'||x.length>1000000)throw Error('Invalid delta notices.');const b=Buffer.from(x,'base64');if(!b.length)throw Error('Missing delta notices.');return b;});
  return [out,...extras];
}
async function stage(basePath,patchPath,root,from,to,expected,signal){
  for(const p of [basePath,patchPath])if((await fs.stat(p)).size>MAX)throw Error('Delta input too large.');
  const patch=await fs.readFile(patchPath);if(hash(patch)!==expected)throw Error('Delta checksum changed.');
  const files=applyBytes(await fs.readFile(basePath),patch,from,to);
  if(files[0].subarray(0,2).toString()!=='MZ')throw Error('Invalid target executable.');
  if(signal?.aborted)throw Error('Canceled.');
  await fs.mkdir(root);
  for(let i=0;i<names.length;i++)await fs.writeFile(path.join(root,names[i]),files[i],{flag:'wx'});
  return names.slice();
}
module.exports={build,applyBytes,stage};
