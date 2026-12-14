'use strict';
// Folder-based mod adapters only. Disabled mods are kept OUTSIDE the active tree.
// Never use this for games with INI-controlled order/disable state or file-replacement mods.
const fs=require('node:fs/promises'),path=require('node:path'),crypto=require('node:crypto');
const key=n=>n.toLowerCase();
function name(n){if(typeof n!=='string'||!n||n.length>180||n!==n.trim()||n.startsWith('.')||n.endsWith('.')||/[<>:"/\\|?*\x00-\x1f\x7f]/.test(n)||/^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(n))throw Error('Invalid mod folder name.');return n;}
async function dir(p){const s=await fs.lstat(p);if(s.isSymbolicLink()||!s.isDirectory())throw Error('Choose a real directory, not a link.');const real=await fs.realpath(p);return real;}
async function exists(p){try{await fs.lstat(p);return true}catch(e){if(e.code==='ENOENT')return false;throw e}}
async function rootFor(p){if(typeof p!=='string'||!path.isAbsolute(p)||p.includes('\0'))throw Error('Choose an absolute mods folder.');const root=await dir(path.resolve(p));if(path.dirname(root)===root||root.endsWith('.tome-disabled'))throw Error('Choose the actual per-game mods folder.');return {root,disabled:root+'.tome-disabled'};}
async function folders(p){if(!await exists(p))return [];await dir(p);const out=[];for(const e of await fs.readdir(p,{withFileTypes:true})){if(e.isDirectory()&&!e.isSymbolicLink()){try{out.push(name(e.name))}catch{}}}return out.sort((a,b)=>a.localeCompare(b));}
async function list(p){const r=await rootFor(p);const [a,d]=await Promise.all([folders(r.root),folders(r.disabled)]);return {...r,mods:[...a.map(name=>({name,enabled:true})),...d.map(name=>({name,enabled:false}))]};}
async function toggle(p,n,enable){name(n);const r=await rootFor(p),src=enable?r.disabled:r.root,dst=enable?r.root:r.disabled;await dir(src);const from=path.join(src,n);await dir(from);
 if(!await exists(dst))await fs.mkdir(dst);await dir(dst);if((await fs.readdir(dst)).some(v=>key(v)===key(n)))throw Error('A mod with that name already exists. Nothing moved.');await fs.rename(from,path.join(dst,n));return list(p);}
async function importFolder(p,source){const r=await rootFor(p),src=await dir(source),n=name(path.basename(src));
 const inside=(a,b)=>{const x=path.relative(a,b);return x===''||(!x.startsWith('..'+path.sep)&&x!=='..'&&!path.isAbsolute(x))};
 if(inside(src,r.root)||inside(r.root,src)||inside(src,r.disabled)||inside(r.disabled,src))throw Error('Choose a mod outside the active and disabled folders.');
 for(const folder of [r.root,r.disabled])if(await exists(folder)){await dir(folder);if((await fs.readdir(folder)).some(v=>key(v)===key(n)))throw Error('A mod with that name already exists. Nothing copied.');}
 const stage=path.join(path.dirname(r.root),'.tome-mod-stage-'+crypto.randomUUID());await fs.mkdir(stage);
 let count=0,total=0;
 async function copy(from,to,depth){if(depth>32)throw Error('Mod folder nesting is too deep.');for(const e of await fs.readdir(from,{withFileTypes:true})){if(++count>25000)throw Error('Mod has too many files.');const a=path.join(from,e.name),b=path.join(to,e.name),st=await fs.lstat(a);if(st.isSymbolicLink())throw Error('Mod contains a symbolic link.');if(st.isDirectory()){await fs.mkdir(b);await copy(a,b,depth+1)}else if(st.isFile()){total+=st.size;if(total>8*1024**3)throw Error('Mod exceeds the 8 GiB limit.');await fs.copyFile(a,b,require('node:fs').constants.COPYFILE_EXCL)}else throw Error('Unsupported mod file type.');}}
 try{await copy(src,stage,0);if(!count)throw Error('The mod folder is empty.');await dir(r.root);if((await fs.readdir(r.root)).some(v=>key(v)===key(n)))throw Error('A mod with that name already exists.');await fs.rename(stage,path.join(r.root,n));}finally{await fs.rm(stage,{recursive:true,force:true});}return list(p);}
async function importZip(p,file){const r=await rootFor(p);if(!/\.zip$/i.test(file))throw Error('Choose a ZIP file.');const n=name(path.basename(file,path.extname(file))),stage=path.join(path.dirname(r.root),'.tome-zip-'+crypto.randomUUID());await fs.mkdir(stage);try{const mod=path.join(stage,n);await fs.mkdir(mod);await require('./mod-zip').extract(file,mod);const entries=await fs.readdir(mod,{withFileTypes:true});if(entries.length===1&&entries[0].isDirectory())await importFolder(p,path.join(mod,entries[0].name));else await importFolder(p,mod);return list(p)}finally{await fs.rm(stage,{recursive:true,force:true})}}
module.exports={name,list,toggle,importFolder,importZip};
