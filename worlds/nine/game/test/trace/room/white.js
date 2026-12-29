const white = Object.fromEntries('sky haze sun far cliff range ridge dark ink bark barkHi lawn turf under deep moss mint water foam stone slate wood stain petal flower red wine straw light'.split(' ').map(n => [n, 'ffffff']))
const egg = part('egg').shape(orb({ size: 0.9, detail: 5 })).tint('#e7c48f').shade('#ffffff')
const made = ['matte', 'leaf', 'metal', 'pane', 'glass', 'wax', 'lacquer']
show(part('row').emit(part('hold').emit(({ i }) => egg.matter(made[i])), line(7, { length: 7.2 })), place('Spore Reach').palette(white).studio().from(0, 0, 9).look(0, 0, 0).lens(40).sun(0, 30, 0))
