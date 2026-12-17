import * as T from 'three'

const solid = (color:number) => new T.MeshBasicMaterial({color})
const facet = (color:number) => new T.MeshStandardMaterial({color,flatShading:true,metalness:.28,roughness:.45})
const crystal = new T.OctahedronGeometry(1)
const ring = new T.TorusGeometry(1,.035,6,48)
const white = solid(0xfff5dc)
const engine = solid(0x72ffff)
const colors = [0x42dffe,0xc289ff,0xff745a]
export const radius = .16
function body(parent:T.Object3D, geometry:T.BufferGeometry, material:T.Material,
              x:number,y:number,z:number,w:number,h:number,d:number) {
  const m = new T.Mesh(geometry,material)
  m.position.set(x,y,z)
  m.scale.set(w,h,d)
  parent.add(m)
  return m
}

// Each clone shares the template's geometry and materials.
export const fleet = colors.map((color,i) => {
  const ship = new T.Group()
  const hull = facet(color), edge = solid(color)
  body(ship,crystal,hull,0,0,0,.115,.092,.13)
  body(ship,crystal,white,0,0,.119,.052,.022,.025)
  for (const side of [-1,1]) {
    const wing = body(ship,crystal,hull,side*.105,0,0,.065,.034+i*.021,.09)
    wing.rotation.z = side*(i-1)*.62
    body(ship,crystal,edge,side*.145,(i-1)*.03,.015,.029,.012,.082)
    body(ship,crystal,engine,side*.08,-.035,-.084,.018,.014,.085)
  }
  if (i === 1) body(ship,ring,edge,0,0,0,.14,.105,.1)
  return ship
})
export const bullet = new T.Group()
body(bullet,ring,solid(0xff471d),0,0,0,.053,.053,.06)
body(bullet,crystal,solid(0xffbc47),0,0,0,.023,.023,.095)
export const spark = new T.Mesh(crystal,engine)
export const laser = new T.Mesh(new T.CylinderGeometry(.003,.009,1,6),engine)
export const lock = new T.Mesh(ring,solid(0xfff577))
lock.scale.setScalar(.2)

export function scenery(scene:T.Scene, camera:T.PerspectiveCamera) {
  scene.background = new T.Color(0x020417)
  scene.add(new T.HemisphereLight(0xd4ebff,0xb63aff,1.9))
  const sun = new T.DirectionalLight(0xffe6e3,3.6)
  sun.position.set(3,5,2)
  scene.add(sun)
  const stars:number[] = [], hues:number[] = []
  for(let i=0;i<4200;i++){
    const point = new T.Vector3().randomDirection().multiplyScalar(28+Math.random()*45)
    stars.push(...point.toArray())
    hues.push(.35+Math.random()*.65,.55+Math.random()*.45,1)
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(stars,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(hues,3))
  scene.add(new T.Points(geometry,new T.PointsMaterial({size:.036,vertexColors:true})))
  // Bright atmospheric limb and a darker night side.
  const planet = new T.Mesh(new T.SphereGeometry(9,64,48),new T.ShaderMaterial({
    vertexShader: `varying vec3 normalV,viewV,local;
      void main(){vec4 v=modelViewMatrix*vec4(position,1.);
        normalV=normalMatrix*normal; viewV=-v.xyz;local=position;
        gl_Position=projectionMatrix*v;}`,
    fragmentShader: `varying vec3 normalV,viewV,local;
      void main(){
        vec3 n=normalize(normalV);
        float rim=pow(1.-max(0.,dot(n,normalize(viewV))),3.);
        float bands=sin(local.y*6.+sin(local.x*1.5)+sin(local.z*2.))*.04;
        float sun=max(0.,dot(n,normalize(vec3(-.6,.85,.2))));
        vec3 c=vec3(.012,.018,.095)+vec3(.12,.08,.42)*sun*(1.+bands);
        gl_FragColor=vec4(c+rim*vec3(.21,.87,1.),1.);
      }`
  }))
  planet.position.set(10,-10,-31)
  scene.add(planet)
  const orbits = new T.Group()
  orbits.position.copy(planet.position)
  orbits.rotation.set(1.39,0,.25,'ZXY')
  for(const r of [11,11.2,11.9,13]) {
    const band = new T.Mesh(new T.RingGeometry(r,r+.064,144),
      new T.MeshBasicMaterial({color:0x8075f9,side:T.DoubleSide}))
    orbits.add(band)
  }
  scene.add(orbits)
  const grid = new T.GridHelper(48,64,0x434888,0x192855)
  grid.position.set(0,-1.6,-12)
  scene.add(grid)
  body(camera,ring,engine,0,0,-4,.032,.032,.032)
  body(camera,crystal,white,0,0,-4,.005,.005,.005)
  for (const side of [-1,1]) {
    body(camera,crystal,facet(0x303d77),side*.96,-.55,-2.3,.32,.16,.85)
    body(camera,crystal,engine,side*.87,-.46,-2.3,.04,.012,.58)
  }
  scene.add(lock)
  lock.visible=false
}
