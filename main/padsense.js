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
module.exports = { list, parse, xinputSlots, parseSlots, probeXInput, combineControllers };
