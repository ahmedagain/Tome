'use strict';
// Windows x64 official emulator acquisition. No renderer-supplied URLs or paths.
const fs=require('node:fs'), fsp=fs.promises, path=require('node:path');
const https=require('node:https'), {execFile}=require('node:child_process');
const {promisify}=require('node:util'), {Transform}=require('node:stream');
const {pipeline}=require('node:stream/promises');
const run=promisify(execFile);
const MAX=400*1024*1024, UNPACKED=2*1024*1024*1024;
const API='https://dolphin-emu.org/update/latest/beta';
const RA='https://buildbot.libretro.com/stable/1.22.2/windows/x86_64/RetroArch.7z';
const PROVIDERS=Object.freeze({
  dolphin:{folder:'Dolphin',exe:'Dolphin.exe',hosts:['dl.dolphin-emu.org']},
  retroarch:{folder:'RetroArch',exe:'retroarch.exe',hosts:['buildbot.libretro.com','raw.libretro.com']}
});
function providerFor(def){
  if(!def)return null;
  if(def.id==='gc'||def.id==='wii')return 'dolphin';
  return def.raCore?'retroarch':null;
}
function allowed(raw,hosts){
  try{const u=new URL(raw);return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&!u.hash&&!u.search&&hosts.includes(u.hostname);}
  catch{return false;}
}
function dolphinAsset(meta){
  if(!meta||!/^[0-9]{4}[a-z]?$/.test(meta.shortrev||'')||!Array.isArray(meta.artifacts))throw Error('Unrecognized Dolphin release.');
  const a=meta.artifacts.find(x=>x&&x.system==='Windows x64');
  const url='https://dl.dolphin-emu.org/releases/'+meta.shortrev+'/dolphin-'+meta.shortrev+'-x64.7z';
  if(!a||a.url!==url)throw Error('No official Windows x64 Dolphin archive was found.');
  return {url,version:meta.shortrev};
}
function request(url,hosts,signal,hops=0){
  if(!allowed(url,hosts)||hops>4)return Promise.reject(Error('Unexpected download address.'));
  return new Promise((resolve,reject)=>{
    const req=https.get(url,{signal,headers:{'User-Agent':'Tome emulator installer',Accept:'*/*'}},res=>{
      if([301,302,303,307,308].includes(res.statusCode)){
        res.resume();
        try{if(!res.headers.location)throw Error('Invalid redirect.');resolve(request(new URL(res.headers.location,url).href,hosts,signal,hops+1));}catch(e){reject(e);}
      }else if(res.statusCode===200)resolve(res);
      else{res.resume();reject(Error('Official server returned HTTP '+res.statusCode));}
    });
    req.on('error',reject);req.setTimeout(30000,()=>req.destroy(Error('Download timed out.')));
  });
}
async function metadata(signal){
  const res=await request(API,['dolphin-emu.org'],signal);
  let size=0;const chunks=[];
  for await(const b of res){size+=b.length;if(size>1024*1024){res.destroy();throw Error('Release metadata too large.');}chunks.push(b);}
  return dolphinAsset(JSON.parse(Buffer.concat(chunks).toString('utf8')));
}
async function download(url,hosts,file,progress,signal){
  const res=await request(url,hosts,signal),raw=res.headers['content-length'],len=raw==null?0:Number(raw);
  if(raw!=null&&(!Number.isSafeInteger(len)||len<=0||len>MAX)){res.destroy();throw Error('Unexpected archive size.');}
  let got=0,last=0;
  const counter=new Transform({transform(b,e,cb){
    got+=b.length;if(got>MAX||(len&&got>len))return cb(Error('Archive exceeds size limit.'));
    if(Date.now()-last>250){last=Date.now();progress({phase:'downloading',pct:len?Math.floor(got*100/len):null,bytes:got});}cb(null,b);
  }});
  await pipeline(res,counter,fs.createWriteStream(file,{flags:'wx'}),{signal});
  if(!got||(len&&got!==len))throw Error('Incomplete download.');
}
function archivePath(name){
  const n=String(name).replace(/\\/g,'/').replace(/^\.\//,'').replace(/\/$/,'');
  if(!n||n.length>400||/^[\/]|[\x00-\x1f\x7f:*?"<>|]/.test(n))throw Error('Unsafe archive path.');
  const parts=n.split('/');
  if(parts.some(p=>!p||p==='.'||p==='..'||/[. ]$/.test(p)||/^(con|prn|aux|nul|com[1-9¹²³]|lpt[1-9¹²³])(?:[.]|$)/i.test(p)))throw Error('Unsafe archive path.');
  return parts.join('/');
}
function validateListing(names,verbose){
  const lines=s=>String(s).split(/\r?\n/).filter(Boolean), n=lines(names),v=lines(verbose);
  if(!n.length||n.length!==v.length||n.length>40000)throw Error('Unexpected archive entries.');
  const seen=new Set();let total=0;
  for(let i=0;i<n.length;i++){
    const m=/^([d-])[rwxStTs-]{9}\s+\d+\s+\S+\s+\S+\s+(\d+)\s/.exec(v[i]);
    if(!m||/\s(?:link to|->)\s/.test(v[i]))throw Error('Archive contains a link or unsupported entry.');
    if((n[i]==='.'||n[i]==='./')&&m[1]==='d')continue;
    const safe=archivePath(n[i]).toLowerCase();
    if(seen.has(safe))throw Error('Duplicate archive entry.');seen.add(safe);
    total+=Number(m[2]);if(!Number.isSafeInteger(total)||total>UNPACKED)throw Error('Unpacked archive too large.');
  }
  return seen.size;
}
async function checkedTree(root,exe){
  const hits=[];let total=0,count=0;
  async function walk(dir,depth){
    if(depth>30)throw Error('Archive folders too deep.');
    for(const ent of await fsp.readdir(dir,{withFileTypes:true})){
      const f=path.join(dir,ent.name),st=await fsp.lstat(f);
      if(++count>40000||st.isSymbolicLink())throw Error('Unexpected extracted item.');
      if(st.isDirectory())await walk(f,depth+1);
      else if(st.isFile()){total+=st.size;if(total>UNPACKED)throw Error('Unpacked archive too large.');if(ent.name.toLowerCase()===exe.toLowerCase())hits.push(f);}
      else throw Error('Unexpected extracted item.');
    }
  }
  await walk(root,0);
  if(hits.length!==1)throw Error('Expected one emulator executable.');
  const fh=await fsp.open(hits[0],'r');
  try{const b=Buffer.alloc(2);await fh.read(b,0,2,0);if(b.toString()!=='MZ')throw Error('Not a Windows executable.');}finally{await fh.close();}
  return hits[0];
}
let active=false;
async function install(id,root,progress=()=>{}){
  if(process.platform!=='win32'||process.arch!=='x64')throw Error('Integrated downloads require Windows x64.');
  if(!Object.hasOwn(PROVIDERS,id))throw Error('This emulator has no integrated download yet.');
  if(active)throw Error('Another emulator download is already running.');
  active=true;let stage;const signal=AbortSignal.timeout(10*60*1000);
  try{
    const p=PROVIDERS[id],dest=path.join(root,p.folder);
    try{
      const st=await fsp.lstat(dest);
      if(st.isSymbolicLink()||!st.isDirectory())throw Error('Existing emulator folder is not a regular directory.');
      const existing=await checkedTree(dest,p.exe).catch(()=>null);
      if(existing)return {exe:existing,reused:true};
      throw Error('Existing '+p.folder+' folder was not changed. Select its executable manually or move the folder before retrying.');
    }catch(e){if(e.code!=='ENOENT')throw e;}
    progress({phase:'checking',pct:null});
    const asset=id==='dolphin'?await metadata(signal):{url:RA,version:'1.22.2'};
    stage=await fsp.mkdtemp(path.join(root,'.tome-emu-'));
    const archive=path.join(stage,'package.7z'),unpack=path.join(stage,'unpacked');
    await download(asset.url,p.hosts,archive,progress,signal);
    progress({phase:'extracting',pct:null});
    const tar=path.join(process.env.SystemRoot||'C:\\Windows','System32','tar.exe');
    const opts={windowsHide:true,timeout:180000,maxBuffer:24*1024*1024,signal};
    const names=await run(tar,['-tf',archive],opts),verbose=await run(tar,['-tvf',archive],opts);
    validateListing(names.stdout,verbose.stdout);
    await fsp.mkdir(unpack);await run(tar,['-xf',archive,'-C',unpack],opts);
    const exe=await checkedTree(unpack,p.exe),rel=path.relative(unpack,exe);
    progress({phase:'installing',pct:null});
    try{await fsp.lstat(dest);throw Error('Emulator folder appeared during download; it was not changed.');}catch(e){if(e.code!=='ENOENT')throw e;}
    await fsp.rename(unpack,dest);
    return {exe:path.join(dest,rel),version:asset.version,reused:false};
  }finally{if(stage)await fsp.rm(stage,{recursive:true,force:true}).catch(()=>{});active=false;}
}
module.exports={providerFor,allowed,dolphinAsset,archivePath,validateListing,install};
