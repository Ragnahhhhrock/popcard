// three.js scene: renders the card and animates the fold / pop-out.

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CARD, deg, surfaces } from './geometry.js';
import { renderFace } from './textures.js';

// Which artwork goes on each side of each surface.
// inside = the side you see when the card is open; outside = the side facing away.
// topAt: which edge of the surface the top of the image sits on. flipX: mirror for faces seen from behind.
const SKIN = {
  base: { inside: { face: 'insideBottom', topAt: 'S' }, outside: { face: 'backCover', topAt: 'S' } },
  lid: { inside: { face: 'insideTop', topAt: 'E' }, outside: { face: 'cover', topAt: 'S' } },
  'popScene:front': { inside: { face: 'popScene', topAt: 'E', cutout: true } },
  'popIcon:front': { inside: { face: 'popIcon', topAt: 'E', cutout: true } },
  // top faces of the folds are hidden behind the artwork; draw them as clear so cut-outs read cleanly
};

export class CardScene {
  constructor(container) {
    this.container = container;
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();

    this.camera = new THREE.PerspectiveCamera(38, 1, 0.05, 50);
    this.camera.position.set(0.4, 1.6, 3.25);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(0, 0.32, 0.3);
    this.controls.enableDamping = true;
    this.controls.minDistance = 1.2;
    this.controls.maxDistance = 5;
    this.controls.maxPolarAngle = deg(88);

    this.scene.add(new THREE.HemisphereLight('#ffffff', '#c9c3b8', 1.6));
    const sun = new THREE.DirectionalLight('#ffffff', 2.2);
    sun.position.set(1.5, 3, 2.2);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -2, right: 2, top: 2, bottom: -2, near: 0.5, far: 8 });
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.01;
    this.scene.add(sun);

    const table = new THREE.Mesh(
      new THREE.CircleGeometry(4, 64),
      new THREE.ShadowMaterial({ opacity: 0.28 }),
    );
    table.rotation.x = -Math.PI / 2;
    table.position.y = -0.01;
    table.receiveShadow = true;
    this.scene.add(table);

    this.card = new THREE.Group();
    this.card.position.z = -0.1;
    this.scene.add(this.card);
    this.meshes = new Map(); // surface name -> [{mesh, side}]
    this.textures = new Map(); // face name -> CanvasTexture

    this.theta = deg(95);
    this.target = this.theta;
    this.playing = false;
    this.clock = new THREE.Timer();

    this.#buildMeshes();
    this.#resize();
    new ResizeObserver(() => this.#resize()).observe(container);
    this.renderer.setAnimationLoop(() => this.#tick());
  }

  #buildMeshes() {
    for (const s of surfaces(this.theta)) {
      const skin = SKIN[s.name] || {};
      const list = [];
      for (const side of ['inside', 'outside']) {
        const spec = skin[side];
        const mat = spec
          ? new THREE.MeshStandardMaterial({
              roughness: 0.85,
              side: THREE.FrontSide,
              transparent: false,
              alphaTest: spec.cutout ? 0.5 : 0,
            })
          : new THREE.MeshStandardMaterial({ visible: false });
        const geom = new THREE.BufferGeometry();
        geom.setAttribute('position', new THREE.BufferAttribute(new Float32Array(12), 3));
        geom.setAttribute('uv', new THREE.BufferAttribute(uvFor(spec), 2));
        geom.setIndex(indexFor(s.dir, side));
        const mesh = new THREE.Mesh(geom, mat);
        mesh.castShadow = !!spec;
        mesh.receiveShadow = true;
        if (spec?.cutout) {
          // Cast shadows in the cut-out shape, not as a rectangle.
          mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, alphaTest: 0.5 });
        }
        this.card.add(mesh);
        list.push({ mesh, spec });
      }
      this.meshes.set(s.name, list);
    }
    this.#updateGeometry();
  }

  #updateGeometry() {
    for (const s of surfaces(this.theta)) {
      const hw = s.w / 2;
      const p = [
        -hw, s.S[1], s.S[2],
        hw, s.S[1], s.S[2],
        -hw, s.E[1], s.E[2],
        hw, s.E[1], s.E[2],
      ];
      for (const { mesh } of this.meshes.get(s.name)) {
        const attr = mesh.geometry.getAttribute('position');
        attr.array.set(p);
        attr.needsUpdate = true;
        mesh.geometry.computeVertexNormals();
        mesh.geometry.computeBoundingSphere();
      }
    }
  }

  /** Re-render the artwork for a design. Cheap enough to call on every edit. */
  setDesign(design) {
    const faces = new Set();
    for (const list of this.meshes.values()) for (const { spec } of list) if (spec) faces.add(spec.face);
    for (const face of faces) {
      let tex = this.textures.get(face);
      if (!tex) {
        tex = new THREE.CanvasTexture(document.createElement('canvas'));
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = this.renderer.capabilities.getMaxAnisotropy();
        this.textures.set(face, tex);
      }
      renderFace(face, design, tex.image);
      tex.needsUpdate = true;
    }
    for (const list of this.meshes.values()) {
      for (const { mesh, spec } of list) {
        if (!spec) continue;
        mesh.material.map = this.textures.get(spec.face);
        mesh.material.needsUpdate = true;
      }
    }
  }

  /** Opening angle in degrees (0 closed, ~95 fully popped). */
  setAngle(degrees, animate = true) {
    this.target = deg(degrees);
    if (!animate) this.theta = this.target;
  }

  get angle() {
    return (this.theta * 180) / Math.PI;
  }

  play(on = !this.playing) {
    this.playing = on;
    this.clock.update();
    this.playStart = this.clock.getElapsed();
    return this.playing;
  }

  snapshot() {
    this.renderer.render(this.scene, this.camera);
    return this.renderer.domElement.toDataURL('image/png');
  }

  #tick() {
    this.clock.update();
    const t = this.clock.getElapsed();
    if (this.playing) {
      // ease in and out between closed and open, pausing at each end
      const cycle = ((t - this.playStart) % 6) / 6;
      const phase = cycle < 0.5 ? cycle * 2 : 2 - cycle * 2;
      const k = Math.min(1, Math.max(0, (phase - 0.1) / 0.8));
      this.target = deg(95) * (0.5 - 0.5 * Math.cos(Math.PI * k));
      this.onAngle?.(this.angle);
    }
    const prev = this.theta;
    this.theta += (this.target - this.theta) * 0.15;
    if (Math.abs(this.theta - prev) > 1e-5) this.#updateGeometry();
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  }

  #resize() {
    const { clientWidth: w, clientHeight: h } = this.container;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }
}

// Vertex order: 0 (-x,S) 1 (+x,S) 2 (-x,E) 3 (+x,E).
// Winding picks which side is front-facing: 'u' surfaces face up, 'v' surfaces face the viewer.
function indexFor(dir, side) {
  const a = [0, 2, 1, 1, 2, 3];
  const b = [0, 1, 2, 1, 3, 2];
  const insideIdx = dir === 'u' ? a : b;
  return side === 'inside' ? insideIdx : insideIdx === a ? b : a;
}

function uvFor(spec) {
  const topAtE = spec?.topAt === 'E';
  let uv = topAtE ? [0, 0, 1, 0, 0, 1, 1, 1] : [0, 1, 1, 1, 0, 0, 1, 0];
  if (spec?.flipX) uv = uv.map((c, i) => (i % 2 === 0 ? 1 - c : c));
  return new Float32Array(uv);
}

export { CARD };
