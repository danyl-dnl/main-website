import * as THREE from "three";
import { createExplorerModel } from "./explorer-model";
import { COMPACT_QUERY } from "@/app/scene-layout";

type ExplorerControls = {
  turn: { current: number };
  aim?: { current: { x: number; y: number; strength: number } };
  beam?: { current: { x: number; y: number; visibility: number; active: boolean } };
};

const clamp = THREE.MathUtils.clamp;
const radians = THREE.MathUtils.degToRad;
const moveToward = (value: number, target: number, maxDelta: number) =>
  value + clamp(target - value, -maxDelta, maxDelta);

type Foot = {
  position: THREE.Vector3;
  yaw: number;
  shadow: THREE.Mesh<THREE.CircleGeometry, THREE.MeshBasicMaterial>;
  step?: { from: THREE.Vector3; to: THREE.Vector3; fromYaw: number; toYaw: number; time: number };
};

/** Mounts an articulated, grounded explorer over the illustrated outcrop. */
export function mountExplorer(host: HTMLDivElement, anchor: HTMLSpanElement, controls: ExplorerControls, hitbox: HTMLDivElement) {
  const compactQuery = window.matchMedia(COMPACT_QUERY);
  let compact = compactQuery.matches;
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
  const onCompactChange = () => {
    compact = compactQuery.matches;
  };
  compactQuery.addEventListener("change", onCompactChange);
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.35;
  host.prepend(renderer.domElement);
  renderer.domElement.style.cssText = "position:absolute;inset:0;width:100%;height:100%;pointer-events:none;";

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1.21, -1.21, 0.1, 40);
  camera.position.set(0, 1.8, 7);
  camera.lookAt(0, 1.08, 0);
  camera.updateMatrixWorld();
  scene.add(new THREE.HemisphereLight(0xc2d7ff, 0x483449, 1.8));
  const key = new THREE.DirectionalLight(0xffe0c6, 2.4);
  key.position.set(3, 5, 4);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xb477ff, 3.2);
  rim.position.set(-3, 2, -3);
  scene.add(rim);
  const fill = new THREE.DirectionalLight(0x80bbff, 1.2);
  fill.position.set(3, 1, -2);
  scene.add(fill);

  const model = createExplorerModel();
  scene.add(model.root);

  // Integrate scattering through a cone in the lamp's own coordinate system.
  // Its origin and orientation come directly from the lens transform.
  const beamLength = 3.2;
  const beamRadius = beamLength * Math.tan(THREE.MathUtils.degToRad(25));
  const beamGeometry = new THREE.BoxGeometry(beamRadius * 2, beamRadius * 2, beamLength);
  beamGeometry.translate(0, 0, beamLength / 2);
  const beamMaterial = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uRay: { value: new THREE.Vector3() },
      uColor: { value: new THREE.Color(0xe4d2ff) },
      uLength: { value: beamLength },
      uRadius: { value: beamRadius },
    },
    vertexShader: `
      varying vec3 vLocal;
      void main() {
        vLocal = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec3 vLocal;
      uniform vec3 uRay;
      uniform vec3 uColor;
      uniform float uLength;
      uniform float uRadius;
      float exitDistance(float p, float d, float lo, float hi) {
        if (abs(d) < 0.00001) return 10000.0;
        return ((d > 0.0 ? hi : lo) - p) / d;
      }
      float coneValue(vec3 p) {
        float z = p.z + 0.02574;
        return dot(p.xy, p.xy) - 0.217443 * z * z;
      }
      float integrateSegment(vec3 origin, float start, float stop) {
        if (stop <= start) return 0.0;
        vec3 middle = origin + uRay * ((start + stop) * 0.5);
        if (coneValue(middle) > 0.0) return 0.0;
        float stepSize = (stop - start) / 16.0;
        float scatter = 0.0;
        for (int i = 0; i < 16; i++) {
          vec3 p = origin + uRay * (start + (float(i) + 0.5) * stepSize);
          float radius = max(0.012, (p.z + 0.02574) * 0.4663077);
          float radial = length(p.xy) / radius;
          float profile = exp(-4.0 * radial * radial) * (1.0 - smoothstep(0.65, 1.0, radial));
          float falloff = 1.0 / (1.0 + (p.z / 0.65) * (p.z / 0.65));
          float ends = smoothstep(0.0, 0.045, p.z) * (1.0 - smoothstep(2.1, uLength, p.z));
          scatter += profile * falloff * ends * stepSize;
        }
        return scatter;
      }
      void main() {
        float end = min(exitDistance(vLocal.x, uRay.x, -uRadius, uRadius),
                    min(exitDistance(vLocal.y, uRay.y, -uRadius, uRadius),
                        exitDistance(vLocal.z, uRay.z, 0.0, uLength)));
        end = max(end, 0.0);
        // Split the ray at the cone intersections so even the narrow
        // section beside the lens is sampled continuously.
        float z = vLocal.z + 0.02574;
        float a = dot(uRay.xy, uRay.xy) - 0.217443 * uRay.z * uRay.z;
        float b = 2.0 * (dot(vLocal.xy, uRay.xy) - 0.217443 * z * uRay.z);
        float c = coneValue(vLocal);
        float r1 = end;
        float r2 = end;
        if (abs(a) < 0.00001) {
          if (abs(b) > 0.00001) r1 = clamp(-c / b, 0.0, end);
        } else {
          float discriminant = b * b - 4.0 * a * c;
          if (discriminant > 0.0) {
            float q = -0.5 * (b + (b >= 0.0 ? 1.0 : -1.0) * sqrt(discriminant));
            float rootA = q / a;
            float rootB = abs(q) > 0.00001 ? c / q : rootA;
            r1 = clamp(min(rootA, rootB), 0.0, end);
            r2 = clamp(max(rootA, rootB), 0.0, end);
          }
        }
        float scatter = integrateSegment(vLocal, 0.0, r1)
                      + integrateSegment(vLocal, r1, r2)
                      + integrateSegment(vLocal, r2, end);
        float alpha = min(0.24, 1.0 - exp(-0.75 * scatter));
        gl_FragColor = vec4(uColor, alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  const beamScene = new THREE.Scene();
  const beam = new THREE.Mesh(beamGeometry, beamMaterial);
  beamScene.add(beam);
  renderer.autoClear = false;
  const shadowGeometry = new THREE.CircleGeometry(1, 32);
  const feet: Foot[] = [-1, 1].map((side) => {
    const shadow = new THREE.Mesh(shadowGeometry,
      new THREE.MeshBasicMaterial({ color: 0x110d20, transparent: true, opacity: 0.38, depthWrite: false }));
    shadow.rotation.order = "YXZ";
    shadow.rotation.x = -Math.PI / 2;
    shadow.scale.set(0.13, 0.22, 1);
    scene.add(shadow);
    const yaw = 2.05;
    const position = new THREE.Vector3(side * 0.145, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
    return { position, yaw, shadow };
  });

  const resize = () => {
    const width = Math.max(1, host.clientWidth);
    const height = Math.max(1, host.clientHeight);
    renderer.setSize(width, height, false);
  };
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  resize();

  let offset = 0;
  let dragStart: { x: number; offset: number; pointer: number } | null = null;
  const down = (event: PointerEvent) => {
    if (event.button !== 0) return;
    dragStart = { x: event.clientX, offset, pointer: event.pointerId };
    hitbox.setPointerCapture(event.pointerId);
    hitbox.style.cursor = "grabbing";
  };
  const move = (event: PointerEvent) => {
    if (dragStart && event.pointerId === dragStart.pointer) {
      offset = dragStart.offset + (event.clientX - dragStart.x) * 0.018;
    }
  };
  const up = () => {
    dragStart = null;
    hitbox.style.cursor = "grab";
  };
  hitbox.style.cursor = "grab";
  hitbox.addEventListener("pointerdown", down);
  hitbox.addEventListener("pointermove", move);
  hitbox.addEventListener("pointerup", up);
  hitbox.addEventListener("pointercancel", up);
  hitbox.addEventListener("lostpointercapture", up);
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      offset += (event.key === "ArrowRight" ? 1 : -1) * Math.PI / 8;
    } else if (event.key === "Home") {
      event.preventDefault();
      offset = 0;
    }
  };
  hitbox.addEventListener("keydown", onKeyDown);

  const upAxis = new THREE.Vector3(0, 1, 0);
  const downAxis = new THREE.Vector3(0, -1, 0);
  const beaconPosition = new THREE.Vector3();
  const cameraRay = new THREE.Vector3();
  const aimPoint = new THREE.Vector3();
  const aimDirection = new THREE.Vector3();
  const inverseHead = new THREE.Quaternion();
  const hip = new THREE.Vector3();
  const legDir = new THREE.Vector3();
  const inverseYaw = new THREE.Quaternion();
  const yawQ = new THREE.Quaternion();
  const tiltQ = new THREE.Quaternion();
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  let yaw = 2.05;
  let velocity = 0;
  let headYaw = 0;
  let headPitch = 0;
  let headRoll = 0;
  let torsoTwist = 0;
  let lastTime = 0;
  let nextFoot = 0;

  const footDestination = (side: number, angle: number) =>
    new THREE.Vector3(side * 0.145, 0, 0).applyAxisAngle(upAxis, angle);
  const angleDifference = (a: number, b: number) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

  renderer.setAnimationLoop((time: number) => {
    if (document.hidden) return;
    if (compact && lastTime && time - lastTime < 1000 / 24) return;
    const dt = Math.max(0, Math.min(0.1, (time - (lastTime || time)) / 1000));
    lastTime = time;
    const t = clamp(controls.turn.current, 0, 1);
    const aim = controls.aim?.current;
    // The camera frame follows the illustrated ground as it shifts with parallax.
    const viewport = host.getBoundingClientRect();
    const frame = hitbox.getBoundingClientRect();
    if (viewport.width < 1 || viewport.height < 1 || frame.width < 1 || frame.height < 1) return;
    const halfHeight = Math.max(1.21, 0.63 * frame.height / frame.width);
    const viewHeight = 2 * halfHeight * viewport.height / frame.height;
    const viewWidth = viewHeight * viewport.width / viewport.height;
    const centerX = (frame.left - viewport.left + frame.width / 2) / viewport.width;
    const centerY = (frame.top - viewport.top + frame.height / 2) / viewport.height;
    camera.left = -centerX * viewWidth;
    camera.right = (1 - centerX) * viewWidth;
    camera.top = centerY * viewHeight;
    camera.bottom = -(1 - centerY) * viewHeight;
    camera.updateProjectionMatrix();
    camera.getWorldDirection(cameraRay);

    let targetYaw = 2.05 + 2.28 * t;
    let pitchTarget = 0;
    if (aim && aim.strength > 0.001) {
      // Map the pointer to a virtual point beyond the explorer. The lamp
      // points toward that point in world space, with a finite depth.
      model.beacon.getWorldPosition(beaconPosition);
      aimPoint.set(aim.x, -aim.y, 0).unproject(camera);
      const distance = (-3.5 - aimPoint.z) / cameraRay.z;
      aimPoint.addScaledVector(cameraRay, distance);
      aimDirection.copy(aimPoint).sub(beaconPosition);
      const pointerYaw = Math.atan2(aimDirection.x, aimDirection.z);
      const pointerPitch = -Math.atan2(aimDirection.y, Math.hypot(aimDirection.x, aimDirection.z));
      const strength = clamp(aim.strength, 0, 1);
      targetYaw += angleDifference(pointerYaw, targetYaw) * strength;
      pitchTarget = clamp(pointerPitch * strength, -radians(35), radians(30));
    }
    targetYaw += offset;
    if (reduced.matches) {
      yaw = targetYaw;
      velocity = 0;
    } else {
      // Bounded acceleration and speed, with braking distance for a smooth stop.
      const steps = Math.max(1, Math.ceil(dt / (1 / 120)));
      const h = dt / steps;
      for (let i = 0; i < steps; i++) {
        const error = targetYaw - yaw;
        const maxSpeed = radians(120);
        const acceleration = radians(500);
        const desired = Math.sign(error) * Math.min(maxSpeed, Math.sqrt(2 * acceleration * Math.abs(error)));
        velocity = moveToward(velocity, desired, acceleration * h);
        const delta = velocity * h;
        if (Math.abs(delta) >= Math.abs(error) && delta * error >= 0) {
          yaw = targetYaw;
          velocity = 0;
        } else yaw += delta;
      }
    }

    const degrees = Math.round(((yaw * 180 / Math.PI) % 360 + 360) % 360);
    if (hitbox.getAttribute("aria-valuenow") !== String(degrees)) hitbox.setAttribute("aria-valuenow", String(degrees));

    // Head leads the pelvis and has a limited range relative to the torso.
    const lead = clamp(targetYaw - yaw, -radians(50), radians(50));
    headYaw = moveToward(headYaw, reduced.matches ? 0 : lead, radians(240) * dt);
    headPitch = moveToward(headPitch, reduced.matches ? 0 : pitchTarget, radians(180) * dt);
    const ease = reduced.matches ? 1 : 1 - Math.exp(-7 * dt);
    torsoTwist += ((reduced.matches ? 0 : clamp(lead * 0.35, -radians(20), radians(20))) - torsoTwist) * ease;
    headRoll += ((reduced.matches ? 0 : -lead * 0.07 + Math.sin(time * 0.0013) * 0.025) - headRoll) * ease;
    model.body.rotation.y = yaw + torsoTwist;
    model.head.rotation.y = headYaw;
    model.head.rotation.x = headPitch;
    model.head.rotation.z = headRoll;
    model.body.rotation.z = reduced.matches ? 0 : -velocity * 0.012 + Math.sin(time * 0.0017) * 0.012;
    model.body.rotation.x = reduced.matches ? 0 : Math.sin(time * 0.0018) * 0.008;
    model.arms.forEach((arm, i) => {
      const side = i === 0 ? -1 : 1;
      arm.rotation.x = -0.11 + (reduced.matches ? 0 : side * (Math.sin(time * 0.0017) * 0.035 + velocity * 0.035));
      arm.rotation.z = side * (0.13 + (reduced.matches ? 0 : Math.sin(time * 0.0017) * 0.014));
    });

    // Alternate steps. A planted foot stays in world space until it lifts.
    if (reduced.matches) {
      feet.forEach((foot, i) => {
        foot.position.copy(footDestination(i === 0 ? -1 : 1, yaw));
        foot.yaw = yaw;
        foot.step = undefined;
      });
    } else {
      const stepping = feet.some((foot) => foot.step);
      if (!stepping) {
        const index = nextFoot;
        const foot = feet[index];
        const dest = footDestination(index === 0 ? -1 : 1, yaw);
        if (Math.abs(angleDifference(yaw, foot.yaw)) > radians(25) || foot.position.distanceTo(dest) > 0.10) {
          foot.step = { from: foot.position.clone(), to: dest, fromYaw: foot.yaw, toYaw: yaw, time: 0 };
          nextFoot = 1 - index;
        }
      }
      feet.forEach((foot) => {
        if (!foot.step) return;
        const step = foot.step;
        step.time += dt;
        const u = clamp(step.time / 0.32, 0, 1);
        const eased = u * u * (3 - 2 * u);
        foot.position.lerpVectors(step.from, step.to, eased);
        foot.position.y = Math.sin(Math.PI * u) * 0.075;
        foot.yaw = step.fromYaw + angleDifference(step.toYaw, step.fromYaw) * eased;
        if (u === 1) foot.step = undefined;
      });
    }
    model.legs.forEach((leg, i) => {
      const foot = feet[i];
      hip.copy(footDestination(i === 0 ? -1 : 1, yaw));
      hip.y = 0.82;
      leg.position.copy(hip);
      legDir.copy(foot.position).sub(hip);
      const length = legDir.length();
      legDir.normalize();
      yawQ.setFromAxisAngle(upAxis, foot.yaw);
      inverseYaw.copy(yawQ).invert();
      legDir.applyQuaternion(inverseYaw);
      tiltQ.setFromUnitVectors(downAxis, legDir);
      leg.quaternion.copy(yawQ).multiply(tiltQ);
      leg.scale.y = length / 0.98;
      foot.shadow.position.set(foot.position.x + Math.sin(foot.yaw) * 0.055, 0.003,
        foot.position.z + Math.cos(foot.yaw) * 0.055);
      foot.shadow.rotation.y = foot.yaw;
      foot.shadow.material.opacity = 0.38 * (1 - clamp(foot.position.y / 0.12, 0, 0.8));
    });

    scene.updateMatrixWorld(true);
    model.beacon.getWorldPosition(beaconPosition);
    beam.position.copy(beaconPosition);
    model.head.getWorldQuaternion(beam.quaternion);
    model.head.getWorldScale(beam.scale);
    inverseHead.copy(beam.quaternion).invert();
    camera.getWorldDirection(cameraRay);
    beamMaterial.uniforms.uRay.value.copy(cameraRay).applyQuaternion(inverseHead).normalize();
    beaconPosition.project(camera);
    if (controls.beam) {
      controls.beam.current.x = 0;
      controls.beam.current.y = 0;
      controls.beam.current.visibility = 1;
      controls.beam.current.active = true;
    }
    anchor.style.left = `${(beaconPosition.x * 0.5 + 0.5) * 100}%`;
    anchor.style.top = `${(-beaconPosition.y * 0.5 + 0.5) * 100}%`;
    renderer.clear();
    // Draw the scattered light behind the opaque character so it cannot
    // shine through the head or body when the lamp points away.
    renderer.render(beamScene, camera);
    renderer.clearDepth();
    renderer.render(scene, camera);
  });

  return () => {
    if (controls.beam) controls.beam.current.active = false;
    renderer.setAnimationLoop(null);
    observer.disconnect();
    compactQuery.removeEventListener("change", onCompactChange);
    hitbox.removeEventListener("keydown", onKeyDown);
    hitbox.removeEventListener("pointerdown", down);
    hitbox.removeEventListener("pointermove", move);
    hitbox.removeEventListener("pointerup", up);
    hitbox.removeEventListener("pointercancel", up);
    hitbox.removeEventListener("lostpointercapture", up);
    const geometries = new Set<THREE.BufferGeometry>();
    const materials = new Set<THREE.Material>();
    scene.traverse((object) => {
      if (object instanceof THREE.Mesh) {
        geometries.add(object.geometry);
        for (const mat of Array.isArray(object.material) ? object.material : [object.material]) materials.add(mat);
      }
    });
    geometries.forEach((geometry) => geometry.dispose());
    materials.forEach((mat) => mat.dispose());
    beamGeometry.dispose();
    beamMaterial.dispose();
    renderer.dispose();
    renderer.domElement.remove();
  };
}
