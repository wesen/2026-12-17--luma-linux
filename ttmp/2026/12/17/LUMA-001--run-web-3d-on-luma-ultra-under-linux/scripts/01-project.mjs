import * as T from 'three'
const fov = 2*T.MathUtils.radToDeg(Math.atan(Math.tan(T.MathUtils.degToRad(26))/Math.hypot(1.6,1)))
const head = new T.PerspectiveCamera(fov,1.6,.05,100)
head.focus = 4
const stereo = new T.StereoCamera()
stereo.eyeSep = .063
stereo.update(head)
for (const distance of [1,2,4,8]) {
  const pixels = [stereo.cameraL,stereo.cameraR].map(eye => {
    eye.updateMatrixWorld()
    return (1+new T.Vector3(0,0,-distance).project(eye).x)*960
  })
  console.log(distance, pixels)
}
