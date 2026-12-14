'use strict';
// Windows x64 official emulator acquisition. No renderer-supplied URLs or paths.
const fs=require('node:fs'), fsp=fs.promises, path=require('node:path');
const https=require('node:https'), {execFile}=require('node:child_process');
const {promisify}=require('node:util'), {Transform}=require('node:stream');
const {pipeline}=require('node:stream/promises');
const run=promisify(execFile);
const crypto=require('node:crypto');
const MAX=400*1024*1024, UNPACKED=2*1024*1024*1024;
const API='https://dolphin-emu.org/update/latest/beta';
const RA='https://buildbot.libretro.com/stable/1.22.2/windows/x86_64/RetroArch.7z';
// Explicit per-project Windows package and executable rules; never accept a
// repository, asset URL or destination supplied by the renderer.
const GH_HOSTS=['github.com','release-assets.githubusercontent.com','objects.githubusercontent.com','github-releases.githubusercontent.com'];
const gh=(name,exe,repo,pattern)=>({name,folder:name,exe,repo,pattern,hosts:GH_HOSTS});
const PROVIDERS=Object.freeze({
  dolphin:{name:'Dolphin',folder:'Dolphin',exe:'Dolphin.exe',hosts:['dl.dolphin-emu.org']},
  retroarch:{name:'RetroArch',folder:'RetroArch',exe:'retroarch.exe',hosts:['buildbot.libretro.com','raw.libretro.com']},
  cemu:gh('Cemu','Cemu.exe','cemu-project/Cemu',/^cemu-[\d.]+-windows-x64\.zip$/i),
  eden:{name:'Eden',folder:'Eden',exe:'eden.exe',url:'https://stable.eden-emu.dev/v0.2.1/Eden-Windows-v0.2.1-amd64-gcc-standard.zip',version:'0.2.1',hosts:['stable.eden-emu.dev']},
  eglantine:gh('Eglantine','eglantine.exe','Eglantine-Community/Eglantine',/^eglantine(?:_v[\d.]+_|\-)windows-x86_64\.zip$/i),
  ppsspp:gh('PPSSPP','PPSSPPWindows64.exe','hrydgard/ppsspp',/^PPSSPP-v[\d.]+-Windows-x64\.zip$/i),
  pcsx2:gh('PCSX2','pcsx2-qt.exe','PCSX2/pcsx2',/^pcsx2-v[\d.]+-windows-x64-Qt\.7z$/i),
  rpcs3:gh('RPCS3','rpcs3.exe','RPCS3/rpcs3-binaries-win',/^rpcs3-v[\w.-]+_win64(?:_msvc)?\.7z$/i),
  shadps4:gh('shadPS4','shadPS4.exe','shadps4-emu/shadPS4',/^shadps4-win64-sdl-[\d.]+\.zip$/i),
  kyty:gh('Kyty','kyty_emulator.exe','Jetsku/KytyPS5',/^KytyPS5-U\d+-Windows-x64\.zip$/i),
  xenia:gh('Xenia','xenia_canary.exe','xenia-canary/xenia-canary',/^xenia_canary_windows\.7z$/i),
  xemu:gh('xemu','xemu.exe','xemu-project/xemu',/^xemu-win-x86_64-release\.zip$/i),
  azahar:gh('Azahar',['azahar.exe','azahar-qt.exe'],'azahar-emu/azahar',/^azahar-windows-msvc-[\d.]+\.zip$/i),
  duckstation:gh('DuckStation',['duckstation-qt-x64-ReleaseLTCG.exe','duckstation-qt-x64-Release.exe','duckstation-qt.exe'],'stenzek/duckstation',/^duckstation-windows-x64-release\.zip$/i),
  melonds:gh('melonDS','melonDS.exe','melonDS-emu/melonDS',/^melonDS-(?:[\d.]+-)?windows-x86_64\.zip$/i),
  rmg:gh('RMG','RMG.exe','Rosalie241/RMG',/^RMG-Portable-Windows64-v[\d.]+\.zip$/i),
  mgba:gh('mGBA','mGBA.exe','mGBA-emu/mGBA',/^mGBA-[\d.]+-win64\.7z$/i),
  vba:gh('VisualBoyAdvance-M','visualboyadvance-m.exe','visualboyadvance-m/visualboyadvance-m',/^visualboyadvance-m-Win-x86_64\.zip$/i),
  flycast:gh('Flycast','flycast.exe','flyinghead/flycast',/^flycast-win64-[\d.]+\.zip$/i)
});
const BY_SYSTEM=Object.freeze({gc:['dolphin'],wii:['dolphin'],wiiu:['cemu'],sw:['eden'],sw2:['eglantine'],psp:['ppsspp'],ps2:['pcsx2'],ps3:['rpcs3'],ps4:['shadps4'],ps5:['kyty'],x360:['xenia'],xbox:['xemu'],n3ds:['azahar'],psx:['duckstation'],nds:['melonds'],n64:['rmg'],gb:['mgba','vba'],gbc:['mgba','vba'],gba:['mgba','vba'],dreamcast:['flycast']});
function optionsFor(def){
  if(!def)return [];
  const ids=[...(BY_SYSTEM[def.id]||[]),...(def.raCore?['retroarch']:[])];
  return ids.map(id=>({id,name:PROVIDERS[id].name}));
}
function providerFor(def){const options=optionsFor(def);return options.length?options[0].id:null;}
function githubAsset(p,release){
  if(!release||release.draft||release.prerelease||!Array.isArray(release.assets))throw Error('No stable upstream release is available.');
  const tag=String(release.tag_name||'');
  if(!/^[\w.-]{1,128}$/.test(tag))throw Error('Unexpected upstream version.');
  const candidates=release.assets.filter(a=>a&&p.pattern.test(a.name||'')&&Number.isSafeInteger(a.size)&&a.size>0&&a.size<=MAX&&(!a.state||a.state==='uploaded'));
  // Eglantine temporarily publishes versioned and legacy names for the same build.
  candidates.sort((a,b)=>Number(b.name.includes(tag))-Number(a.name.includes(tag)));
  for(const a of candidates){
    const url='https://github.com/'+p.repo+'/releases/download/'+encodeURIComponent(tag)+'/'+encodeURIComponent(a.name);
    if(a.browser_download_url!==url)continue;
    const digest=String(a.digest||'');
    if(digest&&!/^sha256:[a-f0-9]{64}$/i.test(digest))continue;
    return {url,version:tag,size:a.size,sha256:digest.slice(7).toLowerCase(),ext:a.name.toLowerCase().endsWith('.zip')?'.zip':'.7z'};
  }
  throw Error('No matching official Windows x64 archive is available.');
}
function allowed(raw,hosts){
  try{const u=new URL(raw);return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&!u.hash&&hosts.includes(u.hostname)&&(!u.search||(GH_HOSTS.includes(u.hostname)&&u.hostname!=='github.com'&&hosts.includes('github.com')));}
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
async function readMetadata(url,hosts,signal){
  const res=await request(url,hosts,signal);
  let size=0;const chunks=[];
  for await(const b of res){size+=b.length;if(size>8*1024*1024){res.destroy();throw Error('Release metadata too large.');}chunks.push(b);}
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}
async function metadata(signal){return dolphinAsset(await readMetadata(API,['dolphin-emu.org'],signal));}
async function resolveAsset(id,p,signal){
  if(id==='dolphin')return metadata(signal);
  if(id==='retroarch')return {url:RA,version:'1.22.2'};
  if(p.url)return {url:p.url,version:p.version,ext:'.zip'};
  return githubAsset(p,await readMetadata('https://api.github.com/repos/'+p.repo+'/releases/latest',['api.github.com'],signal));
}
async function download(url,hosts,file,progress,signal,asset={}){
  const res=await request(url,hosts,signal),raw=res.headers['content-length'],len=raw==null?0:Number(raw);
  if(raw!=null&&(!Number.isSafeInteger(len)||len<=0||len>MAX)){res.destroy();throw Error('Unexpected archive size.');}
  if(asset.size&&len&&asset.size!==len){res.destroy();throw Error('Archive size differs from upstream metadata.');}
  const expected=asset.size||len,hash=crypto.createHash('sha256');
  let got=0,last=0;
  const counter=new Transform({transform(b,e,cb){
    got+=b.length;if(got>MAX||(expected&&got>expected))return cb(Error('Archive exceeds size limit.'));
    hash.update(b);
    if(Date.now()-last>250){last=Date.now();progress({phase:'downloading',pct:len?Math.floor(got*100/len):null,bytes:got});}cb(null,b);
  }});
  await pipeline(res,counter,fs.createWriteStream(file,{flags:'wx'}),{signal});
  if(!got||(expected&&got!==expected))throw Error('Incomplete download.');
  const actual=hash.digest('hex');if(asset.sha256&&actual!==asset.sha256)throw Error('Archive checksum differs from upstream metadata.');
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
  const names=[exe].flat().map(n=>n.toLowerCase());const hits=[];let total=0,count=0;
  async function walk(dir,depth){
    if(depth>30)throw Error('Archive folders too deep.');
    for(const ent of await fsp.readdir(dir,{withFileTypes:true})){
      const f=path.join(dir,ent.name),st=await fsp.lstat(f);
      if(++count>40000||st.isSymbolicLink())throw Error('Unexpected extracted item.');
      if(st.isDirectory())await walk(f,depth+1);
      else if(st.isFile()){total+=st.size;if(total>UNPACKED)throw Error('Unpacked archive too large.');if(names.includes(ent.name.toLowerCase()))hits.push(f);}
      else throw Error('Unexpected extracted item.');
    }
  }
  await walk(root,0);
  hits.sort((a,b)=>names.indexOf(path.basename(a).toLowerCase())-names.indexOf(path.basename(b).toLowerCase()));
  if(!hits.length||(hits.length>1&&path.basename(hits[0]).toLowerCase()===path.basename(hits[1]).toLowerCase()))throw Error('Expected one matching emulator executable.');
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
    const asset=await resolveAsset(id,p,signal);
    stage=await fsp.mkdtemp(path.join(root,'.tome-emu-'));
    const archive=path.join(stage,'package'+(asset.ext||'.7z')),unpack=path.join(stage,'unpacked');
    await download(asset.url,p.hosts,archive,progress,signal,asset);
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
async function latestProjectRelease(repo,signal){if(!/^[\w.-]+\/[\w.-]+$/.test(repo))throw Error('Invalid project repository.');return readMetadata('https://api.github.com/repos/'+repo+'/releases/latest',['api.github.com'],signal)}
async function downloadVerifiedRelease(asset,file,progress,signal){if(!asset||!asset.sha256||!/^[0-9a-f]{64}$/.test(asset.sha256)||!Number.isSafeInteger(asset.size)||asset.size<=0||asset.size>MAX)throw Error('A verified release checksum and size are required.');return download(asset.url,GH_HOSTS,file,progress,signal,asset)}
module.exports={providerFor,optionsFor,githubAsset,PROVIDERS,allowed,dolphinAsset,archivePath,validateListing,install,latestProjectRelease,downloadVerifiedRelease};
