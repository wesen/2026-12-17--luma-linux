// Keepers: things that hold something, and show how much. Chapter 14 fills and empties them.
// Where an option is an amount, it runs from 0 to 1, and it can be a lambda, which is then read again for every picture.
import { part, asks, ring, over, climb, points, scatter, variety, random, live, ease, mix, noise, clamp, spiral } from './core.js'
import { tube, turned, blade, orb } from './shapes.js'
import { times, polar, pair, melt, sheet } from './forms.js'
import { blend } from './palettes.js'
import { chain } from './limbs.js'
import { pose } from './pose.js'
import * as kit from './kit.js'

// An amount as a setting: a number stays a number, and a lambda becomes a live one. The lambda speaks about the whole thing,
// so it gets the context of the plant or the vessel that carries this piece, which is found by its name.
const wholeOf = (c, name) => { let who = c; while (who.up && who.name !== name) who = who.up; who.t = c.t; return who }
const showsOf = name => (amount, look) => typeof amount !== 'function' ? c => look(amount, c) : live(c => look(amount(wholeOf(c, name)), c))
const shareOf = (amount, c, name) => clamp(typeof amount === 'function' ? amount(wholeOf(c, name)) : amount)
// Leaves and stems are green while there is water in them, and turn the color of straw without it.
const green = (shows, water) => p => p.tint(shows(water, k => blend('straw', 'moss', clamp(k)))).fade(shows(water, k => blend('straw', 'mint', clamp(k)))).shade(shows(water, k => blend('stain', 'under', clamp(k))))

// #region cistern
// A tree without leaves. It drinks in the rain until its belly is round, and lives on that for the rest of the year.
// full is the water in its trunk. bloom is the share of its blossoms that hang open.
export const cistern = asks('kit.cistern', { height: 8, full: 1, bloom: 1, arms: 9 }, ({ height: H, full, bloom, arms }) => {
  const shows = showsOf('cistern')
  const wood = name => part(name).marks('bark').tint(blend('wood', 'stone', .35)).shade('stain').fade('barkHi')
  // One surface for the whole trunk. When it empties, it only becomes thinner.
  const trunk = wood('trunk').grain(.6)
    .shape(tube([[0, -.5, 0], [0, H * .12, 0], [0, H * .4, 0], [0, H * .66, .04], [.14, H * .8, .06], [.1, H * .9, 0]],
      u => H * (.052 + .05 * Math.exp(-13 * u) + .104 * Math.exp(-(((u - .42) / .19) ** 2)) - .012 * ease(.7, .9, u))).ridges(13, .075, 1.2).rough(.07, 1.1).sides(78).steps(60))
    .size(shows(full, k => { const w = .4 + .6 * clamp(k); return [w, 1, w] }))
  const root = wood('root').size(({ rng }) => rng(.75, 1.2)).push(.05)
    .shape(variety(4, i => tube([[0, .7, -.1], [0, .34, .7], [.1 * i - .15, .08, 1.7], [.24 * i - .35, -.3, 3]], u => H * (.03 - .023 * u)).ridges(3, .14).rough(.16, .4).sides(9)))
  const arm = wood('arm').shade('dark')
    .shape(variety(5, i => { const r = random('cisternarm' + i), out = H * r(.3, .42), up = H * r(.1, .17); return tube([[0, -.3, 0], [out * .16, up * .8, 0], [out * .55, up * 1.1, r(-.3, .3)], [out * .9, up * .66, r(-.4, .4)], [out, up * .1, r(-.4, .4)]], u => H * (.024 - .019 * u)).ridges(3, .12, 4).rough(.12, .5).sides(9).steps(30) }))
    .turn(({ i, rng }) => 137.5 * i + rng(-14, 14)).tilt(({ rng }) => rng(-8, 6)).size(({ rng }) => rng(.8, 1.12))
  const petals = part('petals').emit(part('petal').shape(blade({ length: .5, width: .24, curl: -.9, belly: .7, fold: .2 }).steps(6)).tilt(16), ring(6, { radius: .05 }))
  const flower = part('blossom').shape(melt(petals)).marks('leaf').tone('white').tint('petal').fade('flower').shade('red').sway(.6)
    .size(shows(bloom, (k, { i, n, up }) => { const all = arms * 4, q = clamp(clamp(k) * all - ((up.i * 4 + i) * 7) % all); return .25 + .85 * q }))
    .emit(part('stamen').shape(orb({ size: .16, detail: 1 })).tint('light').fade('sun').glow(.5).lift(.34))
  return part('cistern').emit(trunk).emit(root, ring(8, { radius: H * .03 }).jitter(.05))
    .emit(part('crown').lift(H * .87).push(.02).emit(arm
      .emit(flower, over('arm', 4, { face: 'down' }))
      .emit(kit.beard({ threads: 9 }).size(({ rng }) => H * rng(.12, .3)), over('arm', 5, { face: 'down' }))
      .emit(kit.moss({ size: .3 }), over('arm', 2)), times(arms)))
})
// #endregion

// #region cushion
// A cushion of moss, made of a few soft domes. water decides its color: straw when it is dry, green when it is full.
// sugar decides how large it is, and how far it holds its cups up.
export const cushion = asks('kit.cushion', { size: 1, water: 1, sugar: 1, cups: 7, detail: 3 }, ({ size, water, sugar, cups, detail }) => {
  const shows = showsOf('cushion'), alive = green(shows, water)
  const dome = part('dome').shape(variety(3, seed => orb({ size: 1, squash: .62, bumps: .1, seed, detail })))
  const heap = seed => { const r = random('cushion' + seed), n = 5 + r.int(0, 2); return melt(part('heap').emit(dome.size(.98)).emit(dome.size(({ i }) => .5 + .22 * noise(i * 3.1, seed)).lift(-.05), points(Array.from({ length: n }, (_, i) => { const a = 2 * Math.PI * (i + r(-.25, .25)) / n, d = r(.4, .56); return [d * Math.sin(a), d * Math.cos(a), i * 70] }))), { seed }) }
  const stalk = part('stalk').shape(tube([[0, 0, 0], [.02, .26, .02], [0, .55, .05]], u => .013 + (u > .8 ? .05 * ((u - .8) / .2) ** .7 : 0)).sides(7).steps(16))
    .tilt(({ rng }) => rng(2, 24)).size(({ rng }) => rng(.6, 1.15))
  const tuft = part('tuft').emit(stalk, scatter(cups, { radius: .34, apart: .1 }))
  return part('cushion').size(({ rng }) => size * rng(.75, 1.2))
    .emit(alive(part('body').shape(variety(5, heap)).marks('skin').tone('specks').grain(1.5)).lift(-.12)
      .size(shows(sugar, k => .3 + .7 * clamp(k))))
    .emit(part('cups').shape(variety(4, seed => melt(tuft, { seed }))).tint('moss').fade('flower').shade('under').sway(.7).lift(.1)
      .size(shows(sugar, k => [.4 + .6 * clamp(k), .05 + 1.1 * clamp(k * 1.25 - .25), .4 + .6 * clamp(k)])))
})
// #endregion

// #region midges
// A swarm that dances over water. many is the share of them that is in the air.
export const midges = asks('kit.midges', { n: 60, radius: 2, high: 2, many: 1, size: .055 }, ({ n, radius, high, many, size }) => {
  const shows = showsOf('midges')
  const dance = (t, i) => {
    const r = radius * Math.sqrt(i * .618 % 1), a = 2.4 * i + (.35 + .3 * (i * .377 % 1)) * t
    return [r * Math.cos(a) + .22 * Math.sin(2.7 * t + i), .3 + high * (i * .755 % 1) * (.8 + .2 * Math.sin(1.4 * t + 2 * i)) + .08 * Math.sin(5 * t + 3 * i), r * Math.sin(a) + .22 * Math.cos(2.2 * t + 1.7 * i)]
  }
  return part('midges').emit(part('midge').shape(orb({ size: 1, squash: 1.3, detail: 0 })).tint('flower').fade('light').shade('red').glow(.6)
    .follow(live(({ t, i }) => dance(t, i))).size(shows(many, (k, { i, n }) => size * clamp(clamp(k) * n - i))), times(n))
})
// #endregion

// #region depthpost
// Somebody wanted to know how deep the water is. The rings are a quarter of a meter apart.
export const depthpost = asks('kit.depthpost', { height: 3, lean: 5 }, ({ height, lean }) => {
  const iron = name => part(name).marks('metal').tint('stone').shade('ridge').fade('stone')
  return part('depthpost').tilt(lean)
    .emit(iron('post').shape(tube([[0, -.6, 0], [.01, height * .5, 0], [0, height, 0]], u => .075 - .02 * u).sides(10)))
    .emit(part('ring').shape(turned([[.06, -.05], [.125, -.045], [.135, 0], [.125, .045], [.06, .05]], { smooth: false }).sides(20)).tint(({ i }) => i % 4 ? 'foam' : 'flower').shade('ridge').lift(({ i }) => .25 * i), times(Math.floor(height / .25)))
    .emit(iron('head').lift(height).shape(turned([[.05, -.06], [.16, 0], [.19, .12], [.1, .2], [.05, .34], [.09, .4], [0, .47]]).sides(18)))
    .emit(kit.moss({ size: .16 }).lift(height * .97), ring(3, { radius: .1 }))
})
// #endregion

// #region jar
// A jar as tall as a house. Somebody put a piece of the world into it and closed the lid. broken is how much of the glass is missing.
// soil says how wet the earth in it is, and dew how much water hangs on the inside of the glass. soil: false leaves the earth out.
export const jar = asks('kit.jar', { height: 3, lid: true, broken: 0, soil: .4, dew: 0 }, ({ height: H, lid, broken, soil, dew }) => {
  const shows = showsOf('jar')
  const iron = name => part(name).marks('metal').tint('stone').shade('ridge').fade('stone'), k = H / 3
  const line = [[1.0, .12], [1.1, .28], [1.15, .85], [1.11, 1.5], [.96, 2.05], [.66, 2.42], [.52, 2.58], [.5, 2.78]], wide = y => { for (let i = 1; i < line.length; i++) if (y <= line[i][1]) { const [a, b] = [line[i - 1], line[i]]; return mix(a[0], b[0], (y - a[1]) / (b[1] - a[1])) } return .5 }
  // Broken glass ends in a jagged edge.
  const edge = v => { const a = 2 * Math.PI * v, q = v * 11 % 1, tooth = (Math.floor(v * 11) % 2 ? q : 1 - q) * (.3 + .7 * noise(Math.floor(v * 11 % 11) * 3.7, 2)); return Math.max(.3, mix(2.6, .75, broken) + broken * (.9 * tooth + .5 * Math.sin(a + 1) - .5)) }
  const round = (v, y, r = wide(y)) => { const a = 2 * Math.PI * v; return [r * Math.sin(a), y, r * Math.cos(a)] }
  const shards = sheet((u, v) => round(v, mix(.12, edge(v % 1), u)), { rows: 12, columns: 88 }), only = (yes, it) => yes ? it : it.where(() => false)
  // Drops sit where the glass bends inwards. The more there are, the lower they hang.
  const drop = part('drop').shape(turned([[0, 0], [.045, .03], [.034, .09], [0, .17]]).sides(7)).marks('skin').tone('white').tint('mint').fade('foam').shade('water').glow(.45)
    .follow(({ i, rng }) => { const y = 2.4 - 1.5 * Math.sqrt((i + .5) / 46) + rng(-.05, .05); return round(i * .618, y, wide(y) - .05) }).size(shows(dew, (k, { i, rng, n }) => rng(.5, 1.1) * clamp(clamp(k) * n - i)))
  return part('jar').size(k)
    .emit(iron('foot').shape(turned([[0, -.12], [1.36, -.12], [1.36, .02], [1.3, .1], [1.14, .15], [1.08, .27], [0, .27]], { smooth: false }).sides(44)))
    .emit(only(soil !== false, part('soil').shape(turned([[1.05, .2], [1.04, .4], [.9, .5], [.5, .58], [0, .62]]).rough(.12, .5).sides(44)).marks('land')
      .tint(shows(soil === true ? .4 : soil, k => blend('straw', 'bark', .25 + .75 * clamp(k)))).fade(shows(soil === true ? .4 : soil, k => blend('wood', 'under', clamp(k)))).shade(shows(soil === true ? .4 : soil, k => blend('stain', 'ink', clamp(k))))))
    .emit(only(lid, iron('lid').shape(turned([[.0, 2.72], [.54, 2.72], [.6, 2.78], [.61, 2.92], [.42, 3], [.17, 3.05], [.12, 3.17], [.2, 3.25], [.12, 3.35], [0, 3.37]]).sides(32))))
    .emit(only(dew !== 0, drop), times(46))
    .emit(only(broken > 0, part('rim').shape(tube(u => round(u % 1, edge(u % 1)), .014).sides(4).steps(176)).tint('foam').fade('light').shade('water').glow(.35)))
    .emit(part('glass').shape(broken ? shards : turned(line).sides(48).steps(36)).marks('glass').tint('foam').shade('ink'))
})
// #endregion

// #region dripper
// Glasses on a mast, one below the other. Each of them leaks into the next, and the last one into a small pond.
// level is how full glass i is, from 0 to 1. The first one is wider and holds twice as much as each of the others. Nobody knows what it counted.
export const dripper = asks('kit.dripper', { glasses: 5, level: .6 }, ({ glasses: n, level }) => {
  // Glass i asks for its own amount, so the lambda gets the context of the glass, or of the thread below it.
  const each = names => (amount, look) => typeof amount !== 'function' ? c => look(amount, c) : live(c => { const who = names.includes(c.name) ? c : wholeOf(c, names[0]); who.t = c.t; return look(amount(who), c) }), of = each(['glassware', 'thread'])
  const iron = name => part(name).marks('metal').tint(blend('stone', 'water', .1)).shade('ridge').fade('stone').grain(.8)
  const tall = 1.3, gap = 1.78, top = .55 + gap * n, where = i => polar(200 + 74 * i, i || n === 1 ? 1.02 : 1.22, top - gap * i)           // where the upper edge of glass i is
  const floor = i => i < n - 1 ? where(i + 1) : polar(200 + 74 * n, 1.5, .12)
  const glass = part('glassware').follow(({ i }) => [where(i)[0], where(i)[1] - tall, where(i)[2]]).size(({ i }) => i || n === 1 ? 1 : [1.41, 1, 1.41])
    .emit(part('water').shape(turned([[.40, 0], [.43, .04], [.43, .97], [.41, 1], [0, 1]], { smooth: false }).sides(28)).marks('skin').tone('white').tint('water').fade('mint').shade('deep').glow(.12)
      .size(of(level, k => [1, .03 + (tall - .12) * clamp(k), 1])).lift(.05))
    .emit(part('float').shape(orb({ size: .24, squash: .8, detail: 2 })).tint('flower').fade('light').glow(1)
      .follow(of(level, (k, { t = 0, up }) => [.16 * Math.sin(.5 * t + 2 * up.i), .02 + (tall - .12) * clamp(k) + .012 * Math.sin(1.9 * t + up.i), .16 * Math.cos(.5 * t + 2 * up.i)])))
    .emit(iron('sole').shape(turned([[0, -.16], [.2, -.15], [.42, -.06], [.5, -.02], [.51, .05], [0, .05]]).sides(32)))
    .emit(iron('collar').shape(tube(u => [.485 * Math.sin(2 * Math.PI * u), 0, .485 * Math.cos(2 * Math.PI * u)], .035).sides(7).steps(36)).lift(({ i }) => tall * [.98, .5][i]), times(2))
    .emit(part('wall').shape(turned([[.46, .03], [.47, .4], [.47, .9], [.46, tall]]).sides(32).steps(10)).marks('glass').tint('foam').shade('ink'))
  // Below each glass a spout leads over the next one, and water falls from it. The more there is, the thicker the thread.
  const way = i => { const [x, y, z] = where(i), [a, , b] = floor(i); return [[x, y - tall - .1, z], [x + (a - x) * .3, y - tall - .27, z + (b - z) * .3], [x + (a - x) * .82, y - tall - .2, z + (b - z) * .82], [a, y - tall - .3, b]] }
  const thread = part('thread').shape(turned([[.02, 0], [.034, .1], [.026, .5], [.03, 1], [0, 1.01]]).sides(8)).tint('mint').fade('foam').shade('water').tone('white').glow(.25)
    .follow(({ i }) => { const [x, , z] = floor(i); return [x, 0, z] })
    .lift(({ i }) => floor(i)[1] - (i < n - 1 ? tall * .97 : 0))
    .size(of(level, (k, { i }) => [k > .004 ? .5 + 1.4 * clamp(k) : 0, where(i)[1] - tall - .3 - floor(i)[1] + (i < n - 1 ? tall * .97 : 0), k > .004 ? .5 + 1.4 * clamp(k) : 0]))
  return part('dripper')
    .emit(iron('mast').shape(tube([[-.12, -.5, .04], [.05, top * .3, .06], [-.05, top * .65, -.05], [.02, top + .5, 0]], u => .23 - .13 * u).ridges(4, .16, 5).sides(20).steps(60)))
    .emit(iron('arm').shape(({ i }) => { const [x, y, z] = where(i), h = y - tall * .5; return tube([[0, h - .5, 0], [x * .35, h - .42, z * .35], [x * .52, h - .08, z * .52]], u => .07 - .02 * u).sides(8) }), times(n))
    .emit(glass, times(n)).emit(iron('spout').shape(({ i }) => tube(way(i), .05).sides(8).steps(16)), times(n)).emit(thread, times(n))
    .emit(iron('funnel').shape(turned([[.02, 0], [.08, .12], [.42, .42], [.95, .6], [.98, .66], [.9, .64], [.4, .5], [0, .3]]).ridges(9, .04).sides(54)).lift(top + .42))
    .emit(iron('feed').shape(tube([[0, top + .5, 0], [where(0)[0] * .5, top + .62, where(0)[2] * .5], [where(0)[0], top + .5, where(0)[2]], [where(0)[0], top + .22, where(0)[2]]], .045).sides(8).steps(16)))
    .emit(part('drop').shape(turned([[.02, 0], [.03, .1], [.026, 1]]).sides(8)).tint('mint').fade('foam').glow(.25).follow([where(0)[0], top - tall * .9, where(0)[2]]).size([1, tall * .9 + .24, 1]))
    .emit(iron('base').shape(turned([[1, -.3], [.94, .06], [.62, .2], [.42, .5], [.26, .62], [0, .64]]).ridges(5, .07).sides(40)))
    .emit(kit.curtain({ length: [.4, 1.7], width: .5 }), over('arm', 1, { face: 'down' })).emit(kit.moss({ size: .3 }), over('base', 7)).emit(kit.moss({ size: .24 }), over('funnel', 5))
})
// #endregion

// #region lampflower
// A flower as tall as a person. Only the water in it keeps it upright. The sugar that it can spare, it burns as light.
export const lampflower = asks('kit.lampflower', { height: 2.4, water: 1, sugar: 1 }, ({ height, water, sugar }) => {
  const shows = showsOf('lampflower'), alive = green(shows, water), long = height / 8
  const upright = pose([3, 3, 4, 6, 10, 18, 30, 44]), hanging = pose([2, 4, 8, 16, 34, 40, 36, 22])
  const stalk = alive(part('stalk').shape(tube([[0, -.06, 0], [0, .5, 0], [0, 1.04, 0]], .17).sides(9)).marks('skin').tone('strokes'))
  const leaf = alive(part('leaf').shape(blade({ length: .62 * height, width: .15 * height, curl: .7, belly: .45, fold: .35 }).steps(12)).marks('leaf')).sway(.3)
    .tilt(shows(water, (k, { i }) => mix(112, 24 + 9 * i, ease(.1, .85, k))))
  const petal = part('petal').shape(blade({ length: .26 * height, width: .13 * height, curl: .8, belly: .55, fold: .25 }).steps(8)).marks('leaf').tone('white').tint('flower').fade('petal').shade('red')
    .tilt(shows(sugar, k => mix(7, 48, clamp(k))))
  const bell = part('bell').emit(petal, ring(6, { radius: .035 * height }))
    .emit(part('bead').shape(orb({ size: .15 * height, squash: 1.1, detail: 2 })).tint('light').fade('sun').lift(.1 * height).size(shows(sugar, k => .35 + .65 * clamp(k))).glow(shows(sugar, k => 1.1 * clamp(k))))
  return part('lampflower').size(({ rng }) => rng(.92, 1.08))
    .emit(chain(8, { long, wide: [.1, .07] }).pose(upright.mix(hanging, c => 1 - ease(.1, .85, shareOf(water, c, 'lampflower')))).dress(stalk).end(bell))
    .emit(leaf, ring(5, { radius: .02 }))
})
// #endregion

// #region cupflower
// A flower whose nectar lies at the bottom of its cup. cup is how deep that is, in meters. sugar is how far it is open.
export const cupflower = asks('kit.cupflower', { height: 1, cup: .4, sugar: 1, tint: 'flower' }, ({ height, cup, sugar, tint }) => {
  const shows = showsOf('cupflower'), top = height + cup
  return part('cupflower')
    .emit(part('stalk').shape(tube([[0, -.05, 0], [.03 * height, height * .5, .02], [0, height, 0]], u => .032 - .01 * u).sides(7)).tint('moss').shade('under').tone('strokes'))
    .emit(kit.leaf({ length: .5 * height, width: .13 * height }).tilt(shows(sugar, k => mix(100, 38, clamp(k)))), ring(4, { radius: .02 }))
    .emit(part('cup').shape(turned([[.02, 0], [.055, .02], [.06, cup * .5], [.075, cup * .86], [.15, cup], [.145, cup * .985], [.05, cup * .8], [.03, .06], [0, .05]]).ridges(5, .08).sides(25)).marks('skin').tone('strokes').tint(tint).fade('petal').shade('wine').lift(height).size(shows(sugar, k => mix(.45, 1, clamp(k)))))
    .emit(part('petal').shape(blade({ length: .24, width: .15, curl: 1.1, belly: .6, fold: .2 }).steps(6)).marks('leaf').tone('white').tint('petal').fade('light').shade(tint).lift(top - .02).tilt(shows(sugar, k => mix(4, 66, clamp(k)))).size(shows(sugar, k => mix(.4, 1, clamp(k)))), ring(5, { radius: .1 }))
    .emit(part('nectar').shape(orb({ size: .1, detail: 1 })).tint('light').fade('sun').lift(top - .02).glow(shows(sugar, k => clamp(k))).size(shows(sugar, k => clamp(k) > .02 ? .5 + .5 * clamp(k) : 0)))
})
// #endregion

// #region moth
// A moth that stands in the air in front of a flower. tongue is how long its tongue is, in meters.
export const moth = asks('kit.moth', { tongue: .4, size: 1, tint: 'petal' }, ({ tongue, size, tint }) => {
  const beat = (t, i) => 52 * Math.sin(17 * t + i), wing = (long, wide) => blade({ length: long, width: wide, curl: .25, belly: .68, fold: .05 }).steps(7)
  const wings = (name, long, wide, back, lag) => part(name).shape(wing(long, wide)).marks('leaf').tone('white').tint(tint).fade('light').shade('wine')
    .follow([0, .05, back]).turn(({ i }) => (i ? -1 : 1) * (90 + 16 * lag)).tilt(live(({ t, up }) => 48 + beat(t - .05 * lag, up.i)))
  return part('moth').size(size)
    .emit(part('body').shape(tube([[0, .02, -.34], [0, 0, -.1], [0, .04, .1], [0, .03, .2]], u => .028 + .055 * Math.sin(Math.PI * (.12 + .82 * u))).ridges(1, 0).sides(10).steps(14)).marks('skin').tone('rings').tint('wood').fade('foam').shade('stain'))
    .emit(part('eye').shape(orb({ size: .07, detail: 1 })).tint('ink').fade('flower').glow(.2), pair([.045, .05, .19]))
    .emit(part('feeler').shape(tube([[0, 0, 0], [.05, .1, .1], [.14, .16, .16]], .006).sides(4)).tint('ink').follow([0, .06, .2]).turn(({ i }) => i ? -38 : 12), times(2))
    .emit(part('tongue').shape(tube([[0, 0, 0], [0, .0, tongue * .5], [0, -.01 * tongue, tongue]], u => .013 - .006 * u).sides(5)).tint('ink').shade('ink').follow([0, .015, .2]))
    .emit(wings('forewing', .46, .3, .05, 0), times(2)).emit(wings('hindwing', .32, .24, -.06, 1), times(2))
})
// #endregion

// #region tuber
// Most of this plant is below the ground. full is how much is saved there, and leaves how large the leaves are that feed on it or fill it.
export const tuber = asks('kit.tuber', { size: 1, full: 1, leaves: 1 }, ({ size, full, leaves }) => {
  const shows = showsOf('tuber')
  return part('tuber').size(size)
    .emit(part('root').shape(turned([[0, -1.75], [.05, -1.5], [.16, -1.3], [.5, -1], [.62, -.72], [.5, -.42], [.22, -.2], [.12, -.04], [.09, .06], [0, .08]]).ridges(9, .06).rough(.06, .4).sides(54)).marks('skin').tone('rings').tint('petal').fade('straw').shade('red')
      .size(shows(full, k => [.34 + .66 * clamp(k), 1, .34 + .66 * clamp(k)])))
    .emit(part('thread').shape(tube([[0, 0, 0], [.16, -.12, .05], [.34, -.42, .02]], u => .02 - .013 * u).sides(5)).tint('straw').shade('stain').follow(({ i }) => polar(137.5 * i, .12, -1.35 + .22 * (i % 4))).turn(({ i }) => 137.5 * i).size(({ rng }) => rng(.7, 1.3)), times(9))
    .emit(kit.leaf({ length: 1.15, width: .3 }).tilt(({ i }) => 22 + 5.5 * i).size(shows(leaves, (k, { i, rng }) => clamp(clamp(k) * 1.6 - .6 * (i / 10)) * rng(.8, 1.1))), spiral(10, { radius: .1 }))
})
// #endregion

// #region herb
// A plant that lives for one wet time only. grown is how far it has grown up, ripe how ripe its seed heads are. The seeds sleep in the ground.
export const herb = asks('kit.herb', { height: 1.1, grown: 1, ripe: 1 }, ({ height, grown, ripe }) => {
  const shows = showsOf('herb')
  return part('herb').size(({ rng }) => rng(.8, 1.2))
    .emit(part('shoot').size(shows(grown, k => clamp(k)))
      .emit(part('stalk').shape(tube([[0, -.04, 0], [.05, height * .5, 0], [0, height, .03]], u => .026 - .012 * u).sides(6)).tint('moss').shade('under').tone('strokes'))
      .emit(kit.leaf({ length: .34, width: .1 }).tilt(62), climb(7, { from: .12, to: .8 }))
      .emit(part('ear').shape(turned([[0, -.02], [.07, .05], [.1, .16], [.06, .32], [0, .4]]).ridges(7, .1).sides(28)).tint('straw').fade('flower').shade('stain').lift(height * .97).size(shows(ripe, k => .15 + .85 * clamp(k)))))
})
// #endregion
