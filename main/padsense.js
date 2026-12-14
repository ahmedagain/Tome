// The game controllers actually plugged in (Windows), for the button prompts: Windows hands XInput pads to the shelf
// without saying what they are, and Steam Input or DS4Windows wrap PlayStation / Switch pads as XInput, so the shelf
// asks which real pads are connected (USB or Bluetooth) to show the right buttons.
//   list() → [{ vendor, product, style }]  (cached for a few seconds; style xbox / ps / nintendo)
// Left out: other Microsoft devices (mice, keyboards), Sony / Nintendo devices that aren't pads (a PULSE headset
// has no game-controller part), Steam's and ViGEm's virtual pads (DS4Windows' "Xbox 360" pads), Wii remotes.
const { execFile } = require('child_process');

let memo = null, memoAt = 0, flight = null;
const STYLE = { '054c': 'ps', '057e': 'nintendo', '045e': 'xbox', '28de': 'xbox' }; // (beta.10: 8BitDo pads count as Xbox-style: most run in X-input mode, and in Switch mode they show up as Nintendo's own pad)
const PS = '(Get-PnpDevice -PresentOnly -ErrorAction SilentlyContinue | Where-Object { $_.InstanceId -match "VID_(054C|057E|045E|28DE|2DC8)|VID&0002(054C|057E|045E|28DE|2DC8)" -or $_.FriendlyName -match "Virtual Gamepad Emulation Bus" } | ForEach-Object { $_.InstanceId + "|" + $_.Class + "|" + $_.FriendlyName }) -join "`n"';

function parse(out) {
  const lines = String(out || '').split(/\r?\n/).filter(Boolean), vigem = lines.some(l => /virtual gamepad emulation bus/i.test(l));
  const seen = new Map(); // vendor:product → { pad: game-controller part seen, xbox: an Xbox device class }
  for (const l of lines) {
    const [id, cls, name] = l.split('|');
    const m = /VID_([0-9A-F]{4})&PID_([0-9A-F]{4})/i.exec(id) || /VID&0002([0-9A-F]{4})_PID&([0-9A-F]{4})/i.exec(id); if (!m) continue;
    const k = m[1].toLowerCase() + ':' + m[2].toLowerCase(), o = seen.get(k) || { pad: false, xbox: false };
    if (/game controller|gamepad|joystick|controller/i.test(name || '')) o.pad = true;
    if (/^(XnaComposite|XboxComposite)$/i.test(cls || '')) o.xbox = true;
    seen.set(k, o);
  }
  const out2 = [];
  for (const [k, o] of seen) {
    const [v, p] = k.split(':');
    if (v === '057e' && (p === '0306' || p === '0330')) continue; // Wii remotes (the shelf reads those itself)
    if (v === '28de' && p === '11ff') continue; // Steam's own virtual pad
    if (v === '045e') { if (!(o.xbox || /^0[2b]/.test(p))) continue; if (vigem && p === '028e') continue; } // an Xbox pad, not a mouse; not DS4Windows' virtual 360
    else if (!o.pad) continue; // a headset or another device from a pad maker
    out2.push({ vendor: v, product: p, style: STYLE[v] || 'xbox' });
  }
  return out2;
}
function list() {
  if (process.platform !== 'win32') return Promise.resolve([]);
  if (memo && Date.now() - memoAt < 4000) return Promise.resolve(memo);
  if (flight) return flight;
  flight = new Promise(res => {
    execFile('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', PS], { windowsHide: true, timeout: 15000 }, (err, out) => {
      flight = null; memo = err ? (memo || []) : parse(out); memoAt = Date.now(); res(memo);
    });
  });
  return flight;
}

// Query real XInput slots, not vendor guesses.
function parseSlots(out) {
  return [...new Set(String(out||'').split(/\r?\n/).map(l=>/^XINPUT ([0-3])$/.exec(l.trim())).filter(Boolean).map(m=>+m[1]))].sort((a,b)=>a-b);
}
// A failure is not the same thing as no controller. Use the documented
// XInput calls in both available Windows DLLs and allow the first C# compile
// enough time. EncodedCommand avoids Windows/PowerShell quote mangling.
async function probeXInput() {
  if(process.platform!=='win32')return {ok:false,slots:[],error:'Windows required'};
  const cs='using System; using System.Runtime.InteropServices; public static class TomeXInput { [StructLayout(LayoutKind.Sequential)] public struct State { public uint Packet; public ushort Buttons; public byte LT, RT; public short LX, LY, RX, RY; } [DllImport("xinput1_4.dll",EntryPoint="XInputGetState")] static extern uint Get14(uint i, out State s); [DllImport("xinput9_1_0.dll",EntryPoint="XInputGetState")] static extern uint Get91(uint i, out State s); public static uint Get(uint i) { State s; try { return Get14(i,out s); } catch(DllNotFoundException) { return Get91(i,out s); } catch(EntryPointNotFoundException) { return Get91(i,out s); } } }';
  const ps="$ErrorActionPreference='Stop'; Add-Type -TypeDefinition '"+cs+"'; foreach($i in 0..3){ $r=[TomeXInput]::Get([uint32]$i); if($r -eq 0){ Write-Output ('XINPUT '+$i) } elseif($r -ne 1167){ throw ('XInput error '+$r) } }; Write-Output 'PROBE OK'";
  return new Promise(resolve=>execFile('powershell.exe',['-NoProfile','-NonInteractive','-EncodedCommand',Buffer.from(ps,'utf16le').toString('base64')],{windowsHide:true,timeout:20000},(err,out)=>resolve(err||!/^PROBE OK\s*$/m.test(String(out||''))?{ok:false,slots:[],error:err?String(err.code||err.message).slice(0,160):'No probe response'}:{ok:true,slots:parseSlots(out)})));
}
async function xinputSlots(){return (await probeXInput()).slots;}
function combineControllers(snapshot,probe,physical){
  const live=snapshot&&snapshot.ok, ids=live?snapshot.slots:[], slots=[...new Set([...(live?ids.filter(i=>i<4):[]),...(probe&&probe.ok?probe.slots:[])])].sort((a,b)=>a-b);
  const native=[];
  if(ids.includes(4)||physical.some(p=>p.style==='nintendo'))native.push('Nintendo');
  if(ids.includes(5)||physical.some(p=>p.style==='ps'))native.push('PlayStation');
  return {slots,native,probeOk:!!(live||probe&&probe.ok),inputLive:!!(live&&ids.length),probeError:probe&&!probe.ok?probe.error||'Probe failed':''};
}
// If Dolphin ships a shared SDL3/SDL2 DLL, enumerate its actual gamepad
// names. Some builds link SDL statically; those use Dolphin's native GUI.
// Never download a DLL, and do not derive SDL device names from PnP names.
function parseSDL(out){
  const names=String(out||'').split(/\r?\n/).filter(l=>l.startsWith('SDLNAME ')).map(l=>{
    try{return Buffer.from(l.slice(8),'base64').toString('utf8');}catch{return '';}
  }).filter(s=>s&&s.length<=160&&!/[\x00-\x1f\x7f]/.test(s));
  const counts=new Map();return names.map(n=>{const i=counts.get(n)||0;counts.set(n,i+1);return 'SDL/'+i+'/'+n;});
}
async function sdlDevices(exe){
  if(process.platform!=='win32'||!exe)return [];
  const fs=require('node:fs'),path=require('node:path'),dir=path.dirname(exe);
  const dll=['SDL3.dll','SDL2.dll'].map(n=>path.join(dir,n)).find(p=>{try{const s=fs.lstatSync(p);return s.isFile()&&!s.isSymbolicLink();}catch{return false;}});
  if(!dll)return [];
  // Exact absolute DLL path in the P/Invoke signature; no search/download.
  const lit=JSON.stringify(dll),v3=/SDL3\.dll$/i.test(dll);
  const attr=n=>'[DllImport('+lit+',CallingConvention=CallingConvention.Cdecl,EntryPoint="'+n+'")]';
  const src=v3?
    'using System;using System.Runtime.InteropServices;public static class TomeSDL { '+attr('SDL_Init')+' static extern byte Init(uint flags);'+attr('SDL_GetGamepads')+' static extern IntPtr Pads(out int n);'+attr('SDL_GetGamepadNameForID')+' static extern IntPtr Name(uint id);'+attr('SDL_free')+' static extern void Free(IntPtr p);'+attr('SDL_Quit')+' static extern void Quit(); public static void Scan(){if(Init(0x2000)==0)throw new Exception("SDL initialization failed");try{int n;IntPtr p=Pads(out n);if(p==IntPtr.Zero)return;try{for(int i=0;i<Math.Min(n,64);i++) Emit(Name((uint)Marshal.ReadInt32(p,i*4)));}finally{Free(p);}}finally{Quit();}}'+
    'static void Emit(IntPtr p){if(p==IntPtr.Zero)return;int n=0;while(n<640&&Marshal.ReadByte(p,n)!=0)n++;if(n==0||n==640)return;byte[] b=new byte[n];Marshal.Copy(p,b,0,n);Console.WriteLine("SDLNAME "+Convert.ToBase64String(b));}}':
    'using System;using System.Runtime.InteropServices;public static class TomeSDL { '+attr('SDL_Init')+' static extern int Init(uint flags);'+attr('SDL_NumJoysticks')+' static extern int Count();'+attr('SDL_IsGameController')+' static extern int IsPad(int i);'+attr('SDL_GameControllerNameForIndex')+' static extern IntPtr Name(int i);'+attr('SDL_Quit')+' static extern void Quit();public static void Scan(){if(Init(0x2000)!=0)throw new Exception("SDL initialization failed");try{for(int i=0;i<Math.Min(Count(),64);i++)if(IsPad(i)!=0)Emit(Name(i));}finally{Quit();}}static void Emit(IntPtr p){if(p==IntPtr.Zero)return;int n=0;while(n<640&&Marshal.ReadByte(p,n)!=0)n++;if(n==0||n==640)return;byte[] b=new byte[n];Marshal.Copy(p,b,0,n);Console.WriteLine("SDLNAME "+Convert.ToBase64String(b));}}';
  const ps="$ErrorActionPreference='Stop'; Add-Type -TypeDefinition '"+src.replace(/'/g,"''")+"'; [TomeSDL]::Scan()";
  return new Promise(resolve=>execFile('powershell.exe',['-NoProfile','-NonInteractive','-EncodedCommand',Buffer.from(ps,'utf16le').toString('base64')],{windowsHide:true,timeout:20000},(err,out)=>resolve(err?[]:parseSDL(out))));
}
module.exports = { list, parse, xinputSlots, parseSlots, probeXInput, combineControllers, parseSDL, sdlDevices };
