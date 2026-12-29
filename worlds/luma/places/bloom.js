// 10. The Night Bloom, from 2800 to 3170 meters, 23:00. "You were never alone."
// What stays with you: nine hundred lamps rise.
//
// Everything that an artist says about this chapter stands here. README.md explains the words. Places are [meters along the way, meters to the right of it], so the left side is below 0.
export default {
  // Four rooms, so that it does not look the same for 300 meters: a thicket that glows and closes above one's head, a dark hollow where the nine hundred rise,
  // still water with the great flower in it, and a bare hill with nothing above it but the sky.
  land: {
    from: 2862, to: 3180, fade: 26, ledges: 1, thick: .55,
    //        m    left right rise wall  low  rough
    floor: [[ 2862, 40,  40,  26,   8,  1.8, .8],
            [ 2896, 13,  13,  14,   5,  2.6, .5],          // the thicket is close here, and the trail goes up a little
            [ 2918, 14,  14,  18,   7,  2.2, .4],          // the edge of the hollow. Here the small one comes back
            [ 2948, 21,  21,  22,  10,  1.0, .3],          // the hollow. Its slopes go up on all sides, and lamps rise from them as well
            [ 2980, 16,  16,  20,   7,  1.5, .4],
            [ 3004, 26,  40,  30,   5,  .8,  .3],
            [ 3034, 30,  60,  40,   4,  .6,  .25],         // the water around the great flower
            [ 3066, 26,  40,  30,   5,  1.2, .4],
            [ 3112, 46,  46,  40,  -3,  9.5, .5],          // the hill: "Look up."
            [ 3150, 40,  40,  30,   4,  3.4, .8],
            [ 3180, 40,  40,  30,  10,  2.2, 1]],
    pools: [{ at: [[3020, 15], [3044, 17]], r: 13, deep: .7, bank: 3 }],
    open:  [{ at: [2946, 0], r: 24, high: .4 }, { at: [3112, 0], r: 26, high: .35 }],
    views: [{ from: [2968, 0], to: [3032, 16], wide: 5, high: .8 },                 // from the hollow to the flower
            { from: [3006, 1], to: [3032, 16], wide: 9, high: .5 }],                 // over the water
    groves: [{ at: [2873, -5], r: 6, deep: 1 }, { at: [2884, -6], r: 8, deep: 1 }, { at: [2893, -6], r: 6, deep: 1 }, { at: [2884, 6], r: 7, deep: 1 }, { at: [2892, 6], r: 6, deep: 1 }, { at: [2904, -8], r: 6, deep: 1 }, { at: [2908, 9], r: 6, deep: 1 }],
  },
  light: {
    sky:    [[2911, 16, 26, .4, .5], [2934, 16, 26, .12, .3], [2966, 16, 26, .12, .3], [3000, 16, 26, .4, .4], [3110, 16, 34, .4, .12], [3130, 16, 34, .4, .12], [3169, 'usual']],
    moods:  [[2911, 'Night Bloom'], [2930, 'hush'], [2966, 'hush'], [2996, 'Night Bloom'], [3078, 'Night Bloom'], [3104, 'above'], [3124, 'above'], [3169, 'usual']],
    mirror: [[3002, 0], [3012, 1], [3054, 1], [3064, 0]],
  },
  moods: {
    // The hollow waits. Everything in it is dark, so that nothing competes with those who rise.
    hush: { of: 'Night Bloom', colors: { lawn: '1d2a52', turf: '182347', under: '141c3e', deep: '10142f', moss: '22366a', mint: '3d5a8c', straw: '4a4f86', wood: '4b4a86', stone: '2f3468', slate: '262a58', petal: '6d5aa0', flower: '5b4a90', red: '4a3a78', light: '8fb8d8' },
      sunlight: [.62, .66, .96], shade: [.42, .44, .74], halo: [.1, .1], leafy: 0, hills: 1, starry: 1 },
    // On the hill the ground is dark and the sky is large.
    above: { of: 'Night Bloom', colors: { lawn: '232a5c', turf: '1d2350', under: '191d45', moss: '2b3a72', mint: '56709e', straw: '6a6aa4', wood: '6c68a6', stone: '3a3d74' }, sunlight: [.8, .82, 1.05], shade: [.5, .52, .82], halo: [0, 0], leafy: 0, hills: 1, starry: 1 },
  },
  // A garden for the night. Its light comes from the ground.
  plants: ({ book, kit, front, finds, giantLeaf }) => {
    // The thicket stands from 2866 to 2896. At 2898 it is over.
    const thicket = ({ meters }) => meters > 2864 && meters < 2897 ? 1 : 0
    // The sea of glowing caps goes on to 2912; only the roof ends at 2898.
    const sea = ({ meters }) => meters > 2864 && meters < 2913 ? 1 : 0
    const seaOnly = ({ meters }) => meters >= 2896 && meters < 2913 ? 1 : 0
    // Three rooms in the thirty meters: a warm hall of gold fronds, a pink room, and a pale room of mint and white.
    const warm = ({ meters }) => meters > 2864 && meters < 2875 ? 1 : 0
    const pink = ({ meters }) => meters >= 2875 && meters < 2885 ? 1 : 0
    const pale = ({ meters }) => meters >= 2885 && meters < 2897 ? 1 : 0
    const pondZone = ({ meters, water }) => meters > 2996 && meters < 3066 && water < 9 ? 0 : 1
    const big = giantLeaf.shade('lawn').glow(.3)
    return book.night.with(book.marsh.without('lamp fungi', 'tussock', 'mosscushion', 'mossrock', 'fernpalm', 'reedbed', 'broadleaf'))
      .without('fernpalm')
      .change('stilttree', { apart: 19, dense: ({ meters, water }) => meters > 2996 && meters < 3066 && water < 11 ? 0 : .6 })
      // Nothing tall stands on the shore of the great flower.
      .change('broadleaf', { dense: ({ meters, water }) => meters > 2864 && meters < 2897 ? 0 : pondZone({ meters, water }) })
      .change('reedbed', { dense: pondZone })
      .change('thicket', { dense: ({ meters, water }) => meters > 2864 && meters < 2897 ? 0 : pondZone({ meters, water }) })
      .change('spire', { dense: pondZone })
      .change('fernlet', { dense: pondZone })
      .change('mosscushion', { dense: ({ meters, water }) => meters > 2996 && meters < 3066 && water < 6 ? 0 : 1 })
      .change('tussock', { dense: ({ meters, water }) => meters > 2996 && meters < 3066 && water < 6 ? 0 : 1 })
      // The glowing base plants belong only to the thicket, and each to its own room. Nothing glows in the hollow.
      .change('lamp fungi', { apart: 1.1, patches: 7, share: .8, dense: sea })
      .change('tubes', { apart: 1.0, patches: 8, share: .85, dense: ({ meters }) => (meters >= 2875 && meters < 2885) || (meters >= 2896 && meters < 2913) ? 1 : 0 })
      .change('pale blooms', { apart: .8, patches: 8, share: .8, dense: ({ meters }) => meters >= 2875 && meters < 2913 ? 1 : 0 })
      // Room one, 2866 to 2875: gold fronds arch overhead, mint parasols close the roof, warm caps glow below.
      .trees(kit.parasol({ height: 4.6, wide: 2.5 }).shade('mint').glow(.4), { apart: 2.0, size: [.95, 1.25], dense: warm, clear: .5, lean: .7, steep: 2, name: 'parasol roof warm' })
      .trees(kit.fernpalm({ height: 4.8, fronds: 16, tint: 'straw' }).shade('lawn').glow(.25), { apart: 2.1, size: [.95, 1.2], dense: warm, clear: .45, lean: .5, steep: 2, name: 'gold fronds' })
      .bushes(kit.broadleaf({ height: 2.0, leaves: 9, wide: .65 }).shade('lawn').glow(.34), { apart: 1.2, size: [.8, 1.2], dense: warm, clear: .55, name: 'leaf warm' })
      .bushes(big, { apart: 2.2, size: [.7, 1.05], patches: 8, share: .3, dense: warm, clear: .8, name: 'big leaf warm' })
      .herbs(kit.toadring({ tint: 'straw', glow: .5 }), { apart: 1.0, size: [.9, 1.5], dense: warm, clear: .25, name: 'warm cups' })
      .bushes(kit.puff({}), { apart: 3.2, size: [.8, 1.25], dense: warm, clear: .45, name: 'glow puffs warm' })
      // Room two, 2875 to 2885: the pink room. Everything that glows here is pink.
      .trees(kit.parasol({ height: 4.6, wide: 2.5 }).shade('mint').glow(.35), { apart: 2.0, size: [.95, 1.25], dense: pink, clear: .5, lean: .7, steep: 2, name: 'parasol roof pink' })
      .trees(kit.fernpalm({ height: 4.8, fronds: 16, tint: 'moss' }).shade('lawn').glow(.2), { apart: 2.2, size: [.95, 1.2], dense: pink, clear: .45, lean: .5, steep: 2, name: 'green fronds' })
      .bushes(kit.broadleaf({ height: 2.0, leaves: 9, wide: .65 }).shade('lawn').glow(.34), { apart: 1.2, size: [.8, 1.2], dense: pink, clear: .55, name: 'leaf pink b' })
      .bushes(big, { apart: 2.2, size: [.7, 1.05], patches: 8, share: .3, dense: pink, clear: .8, name: 'big leaf pink' })
      .herbs(kit.toadring({ tint: 'flower', glow: .55 }), { apart: .9, size: [.9, 1.5], dense: pink, clear: .25, name: 'pink cups' })
      .bushes(kit.lampflower({ height: 2.3 }), { apart: 2.0, size: [.65, .95], dense: pink, clear: .6, name: 'pink lamps' })
      .bushes(kit.puff({}), { apart: 3.0, size: [.9, 1.35], dense: pink, clear: .45, name: 'glow puffs pink' })
      .hanging(kit.glowthread({ long: [1.2, 2.6], drops: 6 }), { around: 'parasol roof pink', on: 'front', apart: 1.2, size: [.7, 1.3], dense: pink, name: 'hanging glow pink' })
      .hanging(kit.lantern({ drop: [.3, 1.1] }), { around: 'parasol roof pink', on: 'front', apart: 2.9, size: [.45, .75], dense: pink, name: 'roof lanterns' })
      // Room three, 2885 to 2896: pale mint and white, and the last of the roof before the dark opens.
      .trees(kit.parasol({ height: 4.4, wide: 2.4 }).shade('mint').glow(.45), { apart: 2.0, size: [.95, 1.25], dense: pale, clear: .5, lean: .7, steep: 2, name: 'parasol roof pale' })
      .trees(kit.fernpalm({ height: 4.6, fronds: 16, tint: 'moss' }).shade('mint').glow(.3), { apart: 2.1, size: [.95, 1.2], dense: pale, clear: .45, lean: .5, steep: 2, name: 'mint fronds' })
      .bushes(kit.broadleaf({ height: 2.0, leaves: 9, wide: .65 }).shade('mint').glow(.38), { apart: 1.2, size: [.8, 1.2], dense: pale, clear: .55, name: 'leaf pale' })
      .bushes(big, { apart: 2.2, size: [.7, 1.05], patches: 8, share: .3, dense: pale, clear: .8, name: 'big leaf pale' })
      .herbs(kit.toadring({ tint: 'light', glow: .6 }), { apart: 1.0, size: [.9, 1.5], dense: pale, clear: .25, name: 'pale cups' })
      .bushes(kit.lampflower({ height: 2.3 }), { apart: 2.2, size: [.65, .95], dense: pale, clear: .6, name: 'pale lamps' })
      .bushes(kit.puff({}), { apart: 3.0, size: [.8, 1.25], dense: pale, clear: .45, name: 'glow puffs pale' })
      .hanging(kit.glowthread({ long: [1.4, 2.8], drops: 7 }), { around: 'parasol roof pale', on: 'front', apart: 1.2, size: [.7, 1.3], dense: pale, name: 'hanging glow pale' })
      // From 2896 to 2912 the roof is gone, but the sea of glowing caps goes on, in all colours at once.
      .herbs(kit.toadring({ tint: 'straw', glow: .5 }), { apart: .85, size: [.9, 1.5], dense: seaOnly, clear: .25, name: 'sea straw' })
      .herbs(kit.toadring({ tint: 'flower', glow: .55 }), { apart: .85, size: [.9, 1.5], dense: seaOnly, clear: .25, name: 'sea pink' })
      .herbs(kit.toadring({ tint: 'light', glow: .6 }), { apart: .85, size: [.9, 1.5], dense: seaOnly, clear: .25, name: 'sea pale' })
      .herbs(kit.toadring({ tint: 'sun', glow: .5 }), { apart: 1.4, size: [.85, 1.35], dense: seaOnly, clear: .25, name: 'sea sun' })
      .bushes(kit.puff({}), { apart: 3.4, size: [.8, 1.25], dense: seaOnly, clear: .45, name: 'glow puffs sea' })
      // At the pond only a little grows at the edge and leans over the water.
      .herbs(kit.nightcup({ height: .45 }), { apart: 1.7, size: [.8, 1.3], dense: ({ meters, water }) => meters > 2998 && meters < 3064 && water < 2.6 ? .55 : 0, clear: .3, name: 'shore cups' })
      .bushes(kit.reed({ height: 2.2 }), { apart: 3.0, size: [.7, 1.1], dense: ({ meters, water }) => meters > 3000 && meters < 3062 && water < 2.2 ? .45 : 0, clear: .7, lean: .7, name: 'edge reeds' })
      .bushes(kit.lampflower({ height: 2.0 }), { apart: 8.0, size: [.8, 1.1], dense: ({ meters, water }) => meters > 3004 && meters < 3058 && water < 1.5 ? .4 : 0, clear: .5, name: 'water lamps' })
      .cover(kit.lily(), { on: 'water', apart: 2.2, size: [.8, 1.4], dense: ({ meters, deep }) => meters > 3002 && meters < 3060 && deep > 0 && deep < .4 ? .22 : 0, clear: .5, name: 'edge lilies' })
      .bushes(...front({ dense: ({ meters, water }) => (meters > 2864 && meters < 2898) ? 0 : (meters > 2996 && meters < 3066 && water < 7 ? 0 : 1) }))
      .rocks(...finds(kit.shell({ size: 1.2 }), kit.ringstone(), kit.jar({ height: 1.8 })))
  },
  // What those who went ahead have left behind, under small piles of stones.
  notes: [
    [3112, -2, 'We were so sure that we had lost it. Look up.'],
  ],
}
