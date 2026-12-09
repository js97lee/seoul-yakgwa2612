import {
  WebGLRenderer, PerspectiveCamera, Scene, PlaneGeometry, Mesh, MeshBasicMaterial,
  Texture, SRGBColorSpace, DoubleSide, MathUtils
} from './vendor/three-0.180.0/three.module.min.js';

function loadImage(url) {
  const image = new Image();
  image.src = url;
  return image.decode().then(() => image);
}

// Back-project each pixel onto its original camera ray. From the starting
// viewpoint the mesh retains the photograph's perspective, including straight lines.
function createLandscape(photo, depthMap) {
  const aspect = photo.naturalWidth / photo.naturalHeight;
  const columns = 224;
  const rows = Math.round(columns / aspect);
  const sampler = document.createElement('canvas');
  sampler.width = columns + 1;
  sampler.height = rows + 1;
  const context = sampler.getContext('2d');
  context.drawImage(depthMap, 0, 0, sampler.width, sampler.height);
  const pixels = context.getImageData(0, 0, sampler.width, sampler.height).data;
  const geometry = new PlaneGeometry(2, 2, columns, rows);
  const vertices = geometry.attributes.position;
  const halfHeight = Math.tan(MathUtils.degToRad(25));
  for (let i = 0; i < vertices.count; i++) {
    const nearWeight = pixels[4 * i] / 255;
    const distance = 1 / MathUtils.lerp(1 / 10, 1 / 2.6, nearWeight);
    vertices.setXYZ(i, vertices.getX(i) * aspect * halfHeight * distance,
      vertices.getY(i) * halfHeight * distance, -distance);
  }
  vertices.needsUpdate = true;
  geometry.computeBoundingSphere();
  const texture = new Texture(photo);
  texture.colorSpace = SRGBColorSpace;
  texture.needsUpdate = true;
  const material = new MeshBasicMaterial({map:texture, side:DoubleSide});
  return new Mesh(geometry, material);
}

export function createViewer(canvas, motion) {
  const renderer = new WebGLRenderer({canvas, antialias:true, alpha:false, powerPreference:'low-power'});
  renderer.setClearColor(0x2c261f);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  const scene = new Scene();
  const camera = new PerspectiveCamera(50, 1, 0.1, 20);
  const target = {x:0, y:0, zoom:0};
  const pose = {x:0, y:0, zoom:0};
  let mesh, photoAspect = 1;
  let revision = 0, frame = 0, lastTime = 0;
  let visible = true;

  function render(time) {
    frame = 0;
    if (!mesh || !visible) return;
    const delta = Math.min(.07, (time - lastTime) / 1000);
    lastTime = time;
    const blend = motion.matches ? 1 : 1 - Math.exp(-delta * 8);
    let moving = false;
    for (const axis of ['x','y','zoom']) {
      pose[axis] += (target[axis] - pose[axis]) * blend;
      if (Math.abs(target[axis] - pose[axis]) < .001) pose[axis] = target[axis];
      else moving = true;
    }
    const fit = Math.min(1, photoAspect / camera.aspect);
    const tangent = Math.tan(MathUtils.degToRad(25)) * fit * .91 / (1 + pose.zoom * .105);
    camera.fov = MathUtils.radToDeg(2 * Math.atan(tangent));
    camera.position.set(.22 * pose.x, .12 * pose.y, -.065 * pose.zoom);
    camera.lookAt(0, 0, -4.7);
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
    if (moving) frame = requestAnimationFrame(render);
  }
  function redraw() {
    if (!frame && visible && mesh) {
      lastTime = performance.now() - 16;
      frame = requestAnimationFrame(render);
    }
  }
  function resize() {
    const {width,height} = canvas.getBoundingClientRect();
    if (!width || !height) return;
    camera.aspect = width / height;
    renderer.setSize(width, height, false);
    redraw();
  }
  function aim(x, y) {
    target.x = MathUtils.clamp(x, -1, 1);
    target.y = MathUtils.clamp(y, -1, 1);
    redraw();
  }
  function removeMesh() {
    if (!mesh) return;
    scene.remove(mesh);
    mesh.geometry.dispose();
    mesh.material.map.dispose();
    mesh.material.dispose();
    mesh = null;
  }
  const sizes = new ResizeObserver(resize);
  sizes.observe(canvas);
  resize();
  return {
    async show(photoUrl, depthUrl) {
      const version = ++revision;
      const [photo,depth] = await Promise.all([loadImage(photoUrl), loadImage(depthUrl)]);
      if (version !== revision) return false;
      removeMesh();
      photoAspect = photo.naturalWidth / photo.naturalHeight;
      mesh = createLandscape(photo, depth);
      scene.add(mesh);
      Object.assign(target, {x:0, y:0, zoom:0});
      Object.assign(pose, {x:motion.matches ? 0 : -.50, y:0, zoom:0});
      resize();
      lastTime = performance.now() - 16;
      cancelAnimationFrame(frame);
      render(performance.now());
      return true;
    },
    aim,
    move(dx, dy) { aim(target.x + dx, target.y + dy); },
    zoom(level) { target.zoom = level; redraw(); },
    reset() { Object.assign(target, {x:0, y:0, zoom:0}); redraw(); },
    setVisible(value) {
      visible = value;
      if (visible) redraw();
      else { cancelAnimationFrame(frame); frame = 0; }
    },
    dispose() {
      revision++;
      cancelAnimationFrame(frame);
      sizes.disconnect();
      removeMesh();
      renderer.dispose();
    }
  };
}
