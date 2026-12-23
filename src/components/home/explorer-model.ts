import * as THREE from "three";

/** A small, articulated explorer built in local coordinates, facing +Z. */
export function createExplorerModel() {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const material = (color: number, roughness = 0.78, metalness = 0) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const jacket = material(0x263744);
  const panels = material(0x344957);
  const trim = material(0x536676);
  const dark = material(0x18212c);
  const shorts = material(0x30323e);
  const skin = material(0xb87856);
  const hair = material(0x211b30);
  const hairLight = material(0x383046);
  const sole = material(0x171e28);
  const leather = material(0x405365);
  const metal = material(0x8493a8, 0.35, 0.65);
  const glass = material(0x80b9db, 0.19, 0.22);
  const visorGlass = new THREE.MeshStandardMaterial({
    color: 0x80b9db, roughness: 0.16, metalness: 0.18,
    transparent: true, opacity: 0.38, depthWrite: false,
  });
  const eye = material(0x241c32, 0.32);
  const glint = new THREE.MeshStandardMaterial({ color: 0xfff3e7, emissive: 0xb5a5a0, emissiveIntensity: 0.5 });
  const blush = material(0xd88b78);
  const lamp = new THREE.MeshStandardMaterial({
    color: 0xfff1df, emissive: 0xe2bfff, emissiveIntensity: 2.2, roughness: 0.25,
  });

  const sphere = new THREE.SphereGeometry(1, 20, 14);
  function mesh(parent: THREE.Object3D, geometry: THREE.BufferGeometry,
    mat: THREE.Material, x: number, y: number, z: number) {
    const item = new THREE.Mesh(geometry, mat);
    item.position.set(x, y, z);
    parent.add(item);
    return item;
  }
  function oval(parent: THREE.Object3D, mat: THREE.Material,
    x: number, y: number, z: number, a: number, b: number, c: number) {
    const item = mesh(parent, sphere, mat, x, y, z);
    item.scale.set(a, b, c);
    return item;
  }
  function tube(parent: THREE.Object3D, mat: THREE.Material, points: number[][], radius: number) {
    const curve = new THREE.CatmullRomCurve3(points.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
    return mesh(parent, new THREE.TubeGeometry(curve, 18, radius, 7, false), mat, 0, 0, 0);
  }
  function cylinder(parent: THREE.Object3D, mat: THREE.Material, x: number, y: number, z: number,
    top: number, bottom: number, height: number) {
    return mesh(parent, new THREE.CylinderGeometry(top, bottom, height, 20), mat, x, y, z);
  }
  function ring(parent: THREE.Object3D, mat: THREE.Material, y: number, radius: number, thickness: number, depth: number) {
    const item = mesh(parent, new THREE.TorusGeometry(radius, thickness, 8, 32), mat, 0, y, 0);
    item.rotation.x = Math.PI / 2;
    item.scale.y = depth;
    return item;
  }

  // Jacket shell with shaped shoulders and hem.
  const profile = [
    [0.27, 0.92], [0.31, 0.97], [0.30, 1.13], [0.27, 1.34],
    [0.31, 1.52], [0.30, 1.60], [0.18, 1.67],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  const coat = mesh(body, new THREE.LatheGeometry(profile, 32), jacket, 0, 0, 0);
  coat.scale.z = 0.68;
  ring(body, trim, 0.96, 0.30, 0.012, 0.68);
  ring(body, dark, 1.64, 0.17, 0.045, 0.9);
  oval(body, panels, 0, 1.59, -0.14, 0.20, 0.15, 0.13);
  tube(body, metal, [[0, 0.98, 0.205], [0, 1.25, 0.19], [0, 1.5, 0.21], [0, 1.63, 0.15]], 0.009);
  for (const side of [-1, 1]) {
    const pocket = oval(body, panels, side * 0.17, 1.15, 0.15, 0.095, 0.12, 0.038);
    pocket.rotation.z = side * -0.2;
    tube(body, trim, [[side * 0.10, 1.22, 0.18], [side * 0.18, 1.25, 0.17], [side * 0.24, 1.27, 0.12]], 0.009);
    tube(body, trim, [[side * 0.16, 1.61, -0.11], [side * 0.22, 1.63, 0.06],
      [side * 0.20, 1.46, 0.15], [side * 0.18, 1.25, 0.15]], 0.025);
  }
  // Backpack, seams and rear reflector.
  oval(body, dark, 0, 1.34, -0.20, 0.22, 0.30, 0.13);
  oval(body, panels, 0, 1.35, -0.25, 0.19, 0.27, 0.12);
  oval(body, jacket, 0, 1.25, -0.34, 0.15, 0.13, 0.055);
  tube(body, trim, [[-0.14, 1.31, -0.36], [0, 1.34, -0.39], [0.14, 1.31, -0.36]], 0.009);
  oval(body, metal, 0, 1.48, -0.36, 0.053, 0.025, 0.012);
  for (const side of [-1, 1]) {
    tube(body, trim, [[side * 0.10, 1.58, -0.29], [side * 0.16, 1.38, -0.33],
      [side * 0.13, 1.16, -0.31]], 0.007);
  }

  const arms: THREE.Group[] = [];
  const legs: THREE.Group[] = [];
  for (const side of [-1, 1]) {
    const arm = new THREE.Group();
    arm.position.set(side * 0.28, 1.53, 0);
    body.add(arm);
    arms.push(arm);
    arm.rotation.z = side * 0.13;
    arm.scale.y = 0.91;
    oval(arm, panels, 0, 0, 0, 0.12, 0.13, 0.13);
    cylinder(arm, jacket, 0, -0.22, 0, 0.105, 0.088, 0.38);
    cylinder(arm, panels, 0, -0.13, 0, 0.108, 0.104, 0.035);
    oval(arm, jacket, 0, -0.40, 0, 0.09, 0.10, 0.09);
    const forearm = new THREE.Group();
    forearm.position.y = -0.40;
    forearm.rotation.x = -0.12;
    arm.add(forearm);
    cylinder(forearm, panels, 0, -0.17, 0, 0.088, 0.068, 0.32);
    cylinder(forearm, dark, 0, -0.32, 0, 0.078, 0.078, 0.07);
    oval(forearm, skin, 0, -0.405, 0.01, 0.063, 0.105, 0.052);
    oval(forearm, skin, -side * 0.052, -0.39, 0.036, 0.026, 0.061, 0.027);

    const leg = new THREE.Group();
    leg.position.set(side * 0.145, 0.82, 0);
    leg.scale.y = 0.84;
    root.add(leg);
    legs.push(leg);
    cylinder(leg, shorts, 0, -0.23, 0, 0.145, 0.118, 0.46);
    cylinder(leg, dark, 0, -0.45, 0, 0.12, 0.12, 0.045);
    oval(leg, skin, 0, -0.51, 0.01, 0.09, 0.12, 0.09);
    cylinder(leg, skin, 0, -0.65, 0, 0.085, 0.066, 0.25);
    cylinder(leg, trim, 0, -0.76, 0, 0.077, 0.075, 0.11);
    oval(leg, leather, 0, -0.85, 0.066, 0.103, 0.115, 0.195);
    oval(leg, sole, 0, -0.945, 0.067, 0.11, 0.038, 0.20);
    for (let i = 0; i < 3; i++) {
      tube(leg, trim, [[-0.065, -0.79 - i * 0.018, 0.085 + i * 0.035],
        [0, -0.776 - i * 0.018, 0.095 + i * 0.035],
        [0.065, -0.79 - i * 0.018, 0.085 + i * 0.035]], 0.007);
    }
  }

  const head = new THREE.Group();
  // A rounder head and shorter legs give the explorer softer proportions.
  body.position.y = -0.16;
  head.position.y = 1.65;
  head.scale.setScalar(1.28);
  body.add(head);
  cylinder(head, skin, 0, 0.025, 0, 0.075, 0.08, 0.14);
  oval(head, skin, 0, 0.25, 0.012, 0.205, 0.26, 0.195);
  oval(head, skin, 0, 0.23, 0.19, 0.058, 0.061, 0.062);
  for (const side of [-1, 1]) {
    oval(head, skin, side * 0.20, 0.23, 0, 0.044, 0.071, 0.044);
    oval(head, blush, side * 0.137, 0.184, 0.151, 0.052, 0.025, 0.025);
  }
  tube(head, hairLight, [[-0.043, 0.147, 0.177], [0, 0.135, 0.185], [0.043, 0.147, 0.177]], 0.008);
  oval(head, hair, 0, 0.36, -0.035, 0.225, 0.20, 0.218);
  oval(head, hair, 0, 0.26, -0.15, 0.18, 0.16, 0.09);
  // Deterministic overlapping locks around the crown.
  for (let i = 0; i < 14; i++) {
    const angle = i * 2.39996;
    const height = 0.37 + 0.14 * (i / 14);
    const radius = 0.18 * Math.sqrt(1 - i / 17);
    const lock = oval(head, i % 4 === 0 ? hairLight : hair,
      Math.cos(angle) * radius, height, Math.sin(angle) * radius - 0.025,
      0.070, 0.054, 0.13);
    lock.rotation.y = angle + 0.6;
    lock.rotation.z = Math.sin(angle) * 0.35;
  }
  ring(head, dark, 0.30, 0.207, 0.028, 1.03);
  const visorRim = mesh(head, new THREE.TorusGeometry(0.17, 0.017, 10, 40), metal, 0, 0.30, 0.187);
  visorRim.scale.y = 0.57;
  for (const side of [-1, 1]) {
    oval(head, eye, side * 0.079, 0.286, 0.205, 0.045, 0.064, 0.027);
    oval(head, glint, side * 0.079 - 0.012, 0.309, 0.227, 0.014, 0.017, 0.009);
    oval(head, glint, side * 0.079 + 0.014, 0.271, 0.227, 0.006, 0.007, 0.005);
  }
  const lens = oval(head, visorGlass, 0, 0.30, 0.205, 0.178, 0.091, 0.063);
  lens.renderOrder = 2;
  const tuft = oval(head, hairLight, -0.075, 0.43, 0.127, 0.095, 0.055, 0.09);
  tuft.rotation.z = -0.45;
  for (const side of [-1, 1]) {
    oval(head, dark, side * 0.211, 0.30, 0, 0.057, 0.107, 0.105);
    oval(head, metal, side * 0.251, 0.30, 0, 0.024, 0.070, 0.070);
    oval(head, glass, side * 0.270, 0.30, 0, 0.013, 0.043, 0.043);
  }
  oval(head, dark, 0, 0.42, 0.17, 0.075, 0.055, 0.074);
  oval(head, metal, 0, 0.42, 0.218, 0.063, 0.046, 0.036);
  oval(head, lamp, 0, 0.42, 0.244, 0.045, 0.034, 0.023);
  const beacon = new THREE.Object3D();
  beacon.position.set(0, 0.42, 0.268);
  head.add(beacon);

  return { root, body, head, arms, legs, beacon };
}
