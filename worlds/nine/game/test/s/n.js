const row=[kit.trumpet().size(1).turn(20),kit.medusa().lift(2.4),kit.pod().size(1).lift(.0),kit.fan().size(1.3),kit.fiddle().size(1).turn(80),kit.pagoda().size(.8),kit.skimmer().lift(1.6).turn(40),kit.traveler().turn(200),kit.shelf().size(1).lift(.4).tilt(20)]
let all=part('sheet');row.forEach((p,i)=>{all=all.emit(p,points([[(i%5-2)*2.6+(i>4?1.3:0),i>4?2.4:-1.2]]))})
show(all,place('Opal Shallows').ground(hills({size:20,height:.3})).from(0,2.6,13).look(0,1.4,0).lens(40).sun(-40,40).planet(20,24))
