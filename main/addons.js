'use strict';
const fs=require('node:fs'),path=require('node:path'),nx2=require('./nx2');
const TYPES=Object.freeze({sw:['.nsp','.xci'],sw2:['.nsp','.xci','.nup'],ps3:['.pkg'],ps4:['.pkg'],ps5:['.pkg'],n3ds:['.cia'],wii:['.wad'],wiiu:['.app','.tmd','.wup'],x360:['.stfs','.con','.live'],psp:['.edat']});
function clean(value){return typeof value==='string'&&value.length<=2048&&path.isAbsolute(value)&&!value.includes('\0')?path.normalize(value):'';}
function instructions(system,exe){
  if(system==='sw'||system==='sw2')return /ryujinx|ryubing/i.test(exe||'')?'Use the emulator’s per-game Manage Title Updates / Manage DLC options.':'Use the emulator’s Install Files to NAND option where supported. Select only matching game updates and DLC.';
  return ({ps3:'Use RPCS3 File → Install Packages/Raps/Edats, then start the game.',n3ds:'Use File → Install CIA in Azahar. Install matching update/DLC packages, not another base game.',wii:'Use Dolphin’s Tools → Install WAD for supported Wii content.',wiiu:'Use Cemu File → Install game title, update or DLC, selecting the matching meta.xml.',ps4:'Use the emulator’s supported extracted update/DLC workflow; package installation varies by build.',x360:'Use the emulator’s supported content installation workflow; compatibility varies.',psp:'Use the emulator’s supported PSP DLC / memory-stick folder workflow.'})[system]||'Use this emulator’s native add-on installation or content-folder settings, if supported.';
}
function inventory(system,folder){
  const root=clean(folder);if(!root)return {exists:false,count:0,files:[],limited:false};
  try{if(!fs.statSync(root).isDirectory())return {exists:false,count:0,files:[],limited:false};}catch{return {exists:false,count:0,files:[],limited:false};}
  let count=0,visits=0,limited=false;const files=[],extensions=TYPES[system]||[];
  function walk(dir,depth){
    let ents;try{ents=fs.readdirSync(dir,{withFileTypes:true});}catch{return;}
    for(const e of ents){if(++visits>10000){limited=true;return;}if(e.isSymbolicLink())continue;
      const p=path.join(dir,e.name);if(e.isDirectory()&&depth>0)walk(p,depth-1);
      else if(e.isFile()&&(extensions.includes(path.extname(e.name).toLowerCase())||(system==='wiiu'&&e.name.toLowerCase()==='meta.xml'))){count++;if(files.length<12)files.push(path.relative(root,p));}
      if(limited)return;
    }
  }walk(root,4);return {exists:true,count,files,limited};
}
// An explicitly linked full extracted Switch 2 update can be launched directly.
// Never guess that arbitrary DLC is executable, merge romfs folders, or copy into NAND.
function extractedUpdate(base,folder){
  if(!/(^|[\\/])exefs[\\/]main$/i.test(base)||!clean(folder))return null;
  const id=nx2.titleId(base);if(!id)return null;
  const p=path.join(folder,'exefs','main');
  try{if(!fs.lstatSync(p).isFile()||!fs.lstatSync(path.join(folder,'exefs','main.npdm')).isFile()||!fs.lstatSync(path.join(folder,'romfs')).isDirectory())return null;}catch{return null;}
  return nx2.titleId(p)===id?p:null;
}
module.exports={clean,instructions,inventory,extractedUpdate};
