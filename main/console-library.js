'use strict';
// The desktop library is console-only. Preserve legacy settings on disk, but never
// expose old PC/streaming games from a cached scan or invoke their launch handlers.
function consoleLibrary(list) {
  if (!Array.isArray(list)) return [];
  return list.filter(s => s && s.kind === 'console').map(s => ({
    ...s, games: (Array.isArray(s.games) ? s.games : []).filter(g => g && g.kind === 'rom')
  }));
}
function disabledChannel(name) {
  return /^(?:pc:|pccover:|steam:|stremio:|playnite:)/.test(name)
    || ['launch:app','launch:steam','launch:pc','games:scanFolder','games:titleFor','games:covers','preview:clearSteam'].includes(name);
}
function disableLegacySources(cfg) {
  if (cfg.steam && typeof cfg.steam === 'object') cfg.steam.enabled = false;
  if (cfg.pc && typeof cfg.pc === 'object') for (const k of ['epic','quiver','gog','ubisoft','ea','xbox']) cfg.pc[k] = false;
  if (cfg.apps && typeof cfg.apps === 'object') for (const a of Object.values(cfg.apps)) if (a && typeof a === 'object') a.enabled = false;
  return cfg;
}
module.exports = { consoleLibrary, disabledChannel, disableLegacySources };
