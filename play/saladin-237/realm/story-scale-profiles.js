// Larger Story openings. The separate Jerusalem field pilot is not enabled by this preset.
// Entries describe active groups, not the HUD's represented men. Naval Acre is a different playable mode.
const stage=Object.freeze({
 egypt:[[50,32]],syria:[[48,32],[48,31]],tiberias:[[46,28],[46,25]],ascalon:[[51,34],[48,32]],
 jerusalem:[[52,38],[60,42]],acre:[[50,34],null,[51,37]],arsuf:[[52,34],[40,36]],jaffa:[[52,34],[42,35]]
});
export function storyOpeningTrial(chapter,phase,kind){
 const p=stage[chapter]?.[phase];return p&&kind!=='sea'?p.slice():null;
}
// 25 Dec 2026: the two armies of each story battle in the proportion the chroniclers give, on a phone's budget
// (computers get a third more). Saladin's side first. Who was outnumbered stays outnumbered, but every phase can
// still be won: a defender behind a line holds a timer, an assault has the numbers the real assault had.
const ARMIES = Object.freeze({
 egypt: [[78, 76]],                    // Alexandria 1167: Saladin's small garrison against Amalric and Shawar
 syria: [[78, 80], [92, 64]],          // Hama 1175: outnumbered by the Zengid coalition, then the counterattack
 'marj-ayyun': [[52, 70], [98, 60]],   // 1179: the advance unit caught by Baldwin IV, then Saladin's main army
 'jacobs-ford': [[92, 50], [98, 44]],  // 1179: the army against the unfinished fort and its garrison
 tiberias: [[86, 40], [84, 34]],       // 1187: the detachment against the town; after Hattin the citadel's last men
 ascalon: [[92, 58], [78, 70]],        // 1187: the siege line, then holding against the sorties
 jerusalem: [[98, 62], [102, 68]],     // 1187: Saladin's army against the defenders Balian armed
 acre: [[84, 84], null, [94, 78]],     // 1189-91: the relief army against the great crusader camp
 arsuf: [[92, 80], [70, 92]],          // 1191: harassing Richard's column, then his charge
 jaffa: [[100, 40], [80, 52]]          // 1192: the assault on the town, then Richard landing from the sea
});
export function storyArmy(chapter, phase, desktop = false) {
 const a = ARMIES[chapter]?.[phase]; if (!a) return null;
 return desktop ? a.map(n => Math.round(n * 4 / 3)) : a.slice();
}
