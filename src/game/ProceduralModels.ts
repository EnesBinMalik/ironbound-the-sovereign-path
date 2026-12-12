import * as THREE from 'three';

/**
 * Procedural CanvasTextures & Composite 3-12 Part 3D Models
 * Zero external files/404s. All models pivot at bottom-center (y=0) so they sit flush on terrain.
 */
export interface ProceduralTextureSet {
  stone: THREE.CanvasTexture;
  wood: THREE.CanvasTexture;
  metal: THREE.CanvasTexture;
  leather: THREE.CanvasTexture;
  grass: THREE.CanvasTexture;
  snow: THREE.CanvasTexture;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextureSet {
  const makeTex = (
    size: number,
    draw: (ctx: CanvasRenderingContext2D, s: number) => void,
    repeat = 1,
  ): THREE.CanvasTexture => {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    draw(ctx, size);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeat, repeat);
    tex.anisotropy = maxAnisotropy;
    return tex;
  };

  const stone = makeTex(
    256,
    (ctx, s) => {
      ctx.fillStyle = '#5a5d62';
      ctx.fillRect(0, 0, s, s);
      for (let i = 0; i < 600; i++) {
        const shade = 70 + Math.floor(Math.random() * 45);
        ctx.fillStyle = `rgb(${shade},${shade},${shade + 4})`;
        ctx.fillRect(Math.random() * s, Math.random() * s, 8 + Math.random() * 14, 6 + Math.random() * 10);
      }
      ctx.strokeStyle = 'rgba(20,22,26,0.45)';
      ctx.lineWidth = 2;
      for (let y = 0; y < s; y += 32) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(s, y);
        ctx.stroke();
        const offset = (y / 32) % 2 === 0 ? 0 : 32;
        for (let x = offset; x < s; x += 64) {
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x, y + 32);
          ctx.stroke();
        }
      }
    },
    3,
  );

  const wood = makeTex(
    256,
    (ctx, s) => {
      ctx.fillStyle = '#5c3c24';
      ctx.fillRect(0, 0, s, s);
      for (let y = 0; y < s; y += 4) {
        const v = 55 + Math.floor(Math.sin(y * 0.15) * 14 + Math.random() * 14);
        ctx.fillStyle = `rgb(${v + 28},${v + 6},${v - 10})`;
        ctx.fillRect(0, y, s, 3);
      }
    },
    2,
  );

  const metal = makeTex(256, (ctx, s) => {
    ctx.fillStyle = '#7e8691';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 450; i++) {
      const b = 110 + Math.floor(Math.random() * 55);
      ctx.fillStyle = `rgba(${b},${b + 4},${b + 9},0.28)`;
      ctx.fillRect(0, Math.random() * s, s, 1 + Math.random() * 2);
    }
  });

  const leather = makeTex(256, (ctx, s) => {
    ctx.fillStyle = '#3c281c';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 800; i++) {
      const r = 48 + Math.floor(Math.random() * 25);
      ctx.fillStyle = `rgba(${r},${Math.floor(r * 0.68)},${Math.floor(r * 0.45)},0.35)`;
      ctx.fillRect(Math.random() * s, Math.random() * s, 4, 4);
    }
  });

  const grass = makeTex(
    256,
    (ctx, s) => {
      ctx.fillStyle = '#364d29';
      ctx.fillRect(0, 0, s, s);
      for (let i = 0; i < 1400; i++) {
        const g = 58 + Math.floor(Math.random() * 44);
        ctx.fillStyle = `rgb(${Math.floor(g * 0.62)},${g},${Math.floor(g * 0.44)})`;
        ctx.fillRect(Math.random() * s, Math.random() * s, 3, 6);
      }
    },
    18,
  );

  const snow = makeTex(
    256,
    (ctx, s) => {
      ctx.fillStyle = '#dce6f0';
      ctx.fillRect(0, 0, s, s);
      for (let i = 0; i < 700; i++) {
        const c = 212 + Math.floor(Math.random() * 38);
        ctx.fillStyle = `rgba(${c},${c + 4},255,0.45)`;
        ctx.fillRect(Math.random() * s, Math.random() * s, 6, 6);
      }
    },
    10,
  );

  return { stone, wood, metal, leather, grass, snow };
}

export interface ArticulatedHumanoid {
  root: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  rightArm: THREE.Group;
  leftArm: THREE.Group;
  rightLeg: THREE.Group;
  leftLeg: THREE.Group;
  weaponMesh: THREE.Group;
  shieldMesh: THREE.Group;
  bowMesh: THREE.Group;
  backScabbard: THREE.Group;
  torchMesh?: THREE.Group;
  torchLight?: THREE.PointLight;
  leatherMat?: THREE.MeshStandardMaterial;
  steelMat?: THREE.MeshStandardMaterial;
  bootMat?: THREE.MeshStandardMaterial;
}

/**
 * Builds the Hero Character (Enes Öztürk) as an 11-part composite articulated THREE.Group
 * with dark leather + forged steel armor, back scabbard, belt pouch, shield, and torch.
 */
export function createHeroModel(textures: ProceduralTextureSet): ArticulatedHumanoid {
  const root = new THREE.Group();

  const leatherMat = new THREE.MeshStandardMaterial({
    map: textures.leather,
    color: 0x4b3324,
    roughness: 0.78,
    metalness: 0.08,
  });
  const steelMat = new THREE.MeshStandardMaterial({
    map: textures.metal,
    color: 0x9aa4b0,
    roughness: 0.28,
    metalness: 0.88,
  });
  const bootMat = new THREE.MeshStandardMaterial({
    color: 0x2b2017,
    roughness: 0.85,
    metalness: 0.05,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xd8a886,
    roughness: 0.65,
    metalness: 0.02,
  });
  const cloakMat = new THREE.MeshStandardMaterial({
    color: 0x282d33,
    roughness: 0.9,
    metalness: 0.02,
  });

  // Legs (pivot at hip y=0.85)
  const makeLeg = (xOffset: number) => {
    const leg = new THREE.Group();
    leg.position.set(xOffset, 0.85, 0);
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.34, 4, 8), leatherMat);
    thigh.position.y = -0.25;
    thigh.castShadow = true;
    const boot = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.11, 0.42, 8), bootMat);
    boot.position.y = -0.62;
    boot.castShadow = true;
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.07, 0.28), bootMat);
    sole.position.set(0, -0.815, 0.04);
    leg.add(thigh, boot, sole);
    return leg;
  };

  const leftLeg = makeLeg(-0.15);
  const rightLeg = makeLeg(0.15);
  root.add(leftLeg, rightLeg);

  // Torso (leather tunic + forged steel breastplate + belt pouch + back scabbard)
  const torso = new THREE.Group();
  torso.position.set(0, 0.88, 0);
  const chest = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.62, 0.3), leatherMat);
  chest.position.y = 0.34;
  chest.castShadow = true;
  const breastplate = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.38, 0.33), steelMat);
  breastplate.position.set(0, 0.42, 0.01);
  breastplate.castShadow = true;

  // Belt & Crafter's Pouch
  const belt = new THREE.Mesh(new THREE.BoxGeometry(0.53, 0.1, 0.33), bootMat);
  belt.position.y = 0.08;
  const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 0.12), leatherMat);
  pouch.position.set(0.28, 0.05, 0.06);
  const cape = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.72, 0.06), cloakMat);
  cape.position.set(0, 0.28, -0.18);
  cape.rotation.x = 0.08;
  cape.castShadow = true;

  // Back Scabbard
  const backScabbard = new THREE.Group();
  backScabbard.position.set(0, 0.38, -0.2);
  backScabbard.rotation.z = -0.52;
  const scabbardTube = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.025, 0.92, 6), leatherMat);
  const scabbardTip = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.1, 6), steelMat);
  scabbardTip.position.y = -0.5;
  scabbardTip.rotation.x = Math.PI;
  backScabbard.add(scabbardTube, scabbardTip);

  torso.add(chest, breastplate, belt, pouch, cape, backScabbard);
  root.add(torso);

  // Head + Hood/Helm
  const head = new THREE.Group();
  head.position.set(0, 0.72, 0);
  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), skinMat);
  cranium.position.y = 0.14;
  cranium.castShadow = true;
  const hood = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.19, 0.2, 8), cloakMat);
  hood.position.y = 0.18;
  const visorRim = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.02, 6, 12, Math.PI), steelMat);
  visorRim.position.set(0, 0.18, 0.03);
  visorRim.rotation.x = 0.2;
  head.add(cranium, hood, visorRim);
  torso.add(head);

  // Arms
  const makeArm = (xOffset: number) => {
    const arm = new THREE.Group();
    arm.position.set(xOffset, 0.58, 0);
    const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), steelMat);
    pauldron.castShadow = true;
    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.42, 4, 8), leatherMat);
    sleeve.position.y = -0.26;
    sleeve.castShadow = true;
    const gauntlet = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.18, 8), steelMat);
    gauntlet.position.y = -0.45;
    arm.add(pauldron, sleeve, gauntlet);
    return arm;
  };

  const rightArm = makeArm(0.32);
  const leftArm = makeArm(-0.32);

  // Right Hand Sword
  const weaponMesh = new THREE.Group();
  weaponMesh.position.set(0, -0.54, 0.05);
  weaponMesh.rotation.x = Math.PI / 2;
  const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.22, 6), leatherMat);
  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.035, 0.05), steelMat);
  guard.position.y = 0.11;
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.82, 0.018), steelMat);
  blade.position.y = 0.54;
  blade.castShadow = true;
  weaponMesh.add(hilt, guard, blade);
  rightArm.add(weaponMesh);

  // Left Hand Shield
  const shieldMesh = new THREE.Group();
  shieldMesh.position.set(-0.08, -0.42, 0.16);
  const shieldWood = new THREE.Mesh(
    new THREE.CylinderGeometry(0.34, 0.34, 0.05, 12),
    new THREE.MeshStandardMaterial({ map: textures.wood, color: 0x6b4528, roughness: 0.85, metalness: 0.05 }),
  );
  shieldWood.rotation.x = Math.PI / 2;
  const shieldBoss = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), steelMat);
  shieldBoss.position.z = 0.04;
  const shieldRim = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.025, 6, 16), steelMat);
  shieldMesh.add(shieldWood, shieldBoss, shieldRim);
  leftArm.add(shieldMesh);

  // Left Hand Bow
  const bowMesh = new THREE.Group();
  bowMesh.position.set(-0.06, -0.45, 0.12);
  const bowCurve = new THREE.Mesh(
    new THREE.TorusGeometry(0.45, 0.024, 6, 16, Math.PI * 0.9),
    new THREE.MeshStandardMaterial({ map: textures.wood, roughness: 0.78 }),
  );
  bowCurve.rotation.z = -Math.PI * 0.45;
  bowMesh.add(bowCurve);
  bowMesh.visible = false;
  leftArm.add(bowMesh);

  // Torch attached to belt/left side when lit
  const torchMesh = new THREE.Group();
  torchMesh.position.set(-0.24, 0.18, 0.22);
  const torchStick = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.02, 0.45, 6), bootMat);
  const torchFlame = new THREE.Mesh(
    new THREE.ConeGeometry(0.08, 0.18, 6),
    new THREE.MeshBasicMaterial({ color: 0xff8c24 }),
  );
  torchFlame.position.y = 0.28;
  const torchLight = new THREE.PointLight(0xff8e2b, 0, 18, 1.8);
  torchLight.position.y = 0.34;
  torchMesh.add(torchStick, torchFlame, torchLight);
  torchMesh.visible = false;
  torso.add(torchMesh);

  torso.add(rightArm, leftArm);

  return {
    root,
    torso,
    head,
    rightArm,
    leftArm,
    rightLeg,
    leftLeg,
    weaponMesh,
    shieldMesh,
    bowMesh,
    backScabbard,
    torchMesh,
    torchLight,
    leatherMat,
    steelMat,
    bootMat,
  };
}

/**
 * Builds composite enemy/NPC humanoid models (3-9 parts, scaled for bosses).
 */
export function createEnemyHumanoidModel(
  textures: ProceduralTextureSet,
  opts: { primaryColor: number; metalColor: number; scale?: number; hasShield?: boolean; hasBow?: boolean; isBoss?: boolean },
): ArticulatedHumanoid {
  const hero = createHeroModel(textures);
  const s = opts.scale ?? 1.0;
  hero.root.scale.set(s, s, s);
  if (hero.leatherMat) hero.leatherMat.color.setHex(opts.primaryColor);
  if (hero.steelMat) hero.steelMat.color.setHex(opts.metalColor);
  hero.shieldMesh.visible = Boolean(opts.hasShield);
  hero.bowMesh.visible = Boolean(opts.hasBow);
  hero.weaponMesh.visible = !opts.hasBow;

  if (opts.isBoss) {
    // Add horned/crested boss helm accent
    const crest = new THREE.Mesh(
      new THREE.ConeGeometry(0.08, 0.28, 6),
      new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.4, metalness: 0.5 }),
    );
    crest.position.set(0, 0.36, 0);
    hero.head.add(crest);
  }
  return hero;
}

/**
 * Builds composite wildlife (Wolf, Bear, Deer) as 6-part articulated groups.
 */
export function createAnimalModel(kind: 'wolf' | 'bear' | 'deer'): THREE.Group {
  const group = new THREE.Group();
  const color = kind === 'wolf' ? 0x5c6168 : kind === 'bear' ? 0x3b281c : 0x8b6239;
  const scale = kind === 'bear' ? 1.45 : kind === 'deer' ? 1.15 : 0.9;
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.88, metalness: 0.02 });

  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.24 * scale, 0.65 * scale, 4, 8), mat);
  body.rotation.x = Math.PI / 2;
  body.position.set(0, 0.58 * scale, 0);
  body.castShadow = true;

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.26 * scale, 0.24 * scale, 0.34 * scale), mat);
  head.position.set(0, 0.72 * scale, 0.52 * scale);
  head.castShadow = true;

  const snout = new THREE.Mesh(
    new THREE.ConeGeometry(0.1 * scale, 0.22 * scale, 6),
    new THREE.MeshStandardMaterial({ color: 0x1e1e1e, roughness: 0.6 }),
  );
  snout.rotation.x = Math.PI / 2;
  snout.position.set(0, 0.68 * scale, 0.74 * scale);

  group.add(body, head, snout);

  const legOffsets = [
    [-0.14 * scale, 0.28 * scale],
    [0.14 * scale, 0.28 * scale],
    [-0.14 * scale, -0.28 * scale],
    [0.14 * scale, -0.28 * scale],
  ];
  legOffsets.forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06 * scale, 0.05 * scale, 0.5 * scale, 6), mat);
    leg.position.set(lx, 0.25 * scale, lz);
    leg.castShadow = true;
    group.add(leg);
  });

  if (kind === 'deer') {
    const antlerMat = new THREE.MeshStandardMaterial({ color: 0xd6c7b2, roughness: 0.7 });
    [-0.09, 0.09].forEach((ax) => {
      const antler = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.03, 0.36, 5), antlerMat);
      antler.position.set(ax, 1.05 * scale, 0.48 * scale);
      antler.rotation.z = ax > 0 ? -0.4 : 0.4;
      group.add(antler);
    });
  }

  return group;
}

/**
 * Builds composite Campfire (stones, crossed logs, glowing embers, flickering fire + light).
 */
export function createCampfireModel(textures: ProceduralTextureSet): {
  group: THREE.Group;
  flame: THREE.Mesh;
  light: THREE.PointLight;
} {
  const group = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ map: textures.stone, roughness: 0.9, metalness: 0.05 });
  const woodMat = new THREE.MeshStandardMaterial({ map: textures.wood, color: 0x3b2514, roughness: 0.92 });

  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.22, 0), stoneMat);
    rock.position.set(Math.cos(ang) * 0.72, 0.12, Math.sin(ang) * 0.72);
    rock.scale.set(1.1, 0.7, 1.0);
    rock.castShadow = true;
    group.add(rock);
  }

  for (let i = 0; i < 4; i++) {
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 1.0, 6), woodMat);
    log.position.y = 0.14;
    log.rotation.z = Math.PI / 2 - 0.18;
    log.rotation.y = (i * Math.PI) / 4;
    group.add(log);
  }

  // Whetstone beside the campfire
  const whetstone = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.22, 0.12, 14),
    new THREE.MeshStandardMaterial({ color: 0x6f747a, roughness: 0.95 }),
  );
  whetstone.rotation.z = Math.PI / 2;
  whetstone.position.set(1.15, 0.34, 0.2);
  const stand = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.34, 0.34), woodMat);
  stand.position.set(1.15, 0.17, 0.2);
  group.add(whetstone, stand);

  const flame = new THREE.Mesh(
    new THREE.ConeGeometry(0.32, 0.85, 7),
    new THREE.MeshBasicMaterial({ color: 0xff7b1c }),
  );
  flame.position.y = 0.48;
  group.add(flame);

  const light = new THREE.PointLight(0xff7d26, 4.5, 22, 1.6);
  light.position.set(0, 1.1, 0);
  group.add(light);

  return { group, flame, light };
}

/**
 * Builds composite Blacksmith Forge (stone hearth, chimney, anvil, glowing coal bed).
 */
export function createForgeModel(textures: ProceduralTextureSet): THREE.Group {
  const group = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ map: textures.stone, roughness: 0.88, metalness: 0.05 });
  const ironMat = new THREE.MeshStandardMaterial({ map: textures.metal, color: 0x3a3e45, roughness: 0.35, metalness: 0.85 });

  const base = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.2, 2.0), stoneMat);
  base.position.y = 0.6;
  base.castShadow = true;
  base.receiveShadow = true;

  const chimney = new THREE.Mesh(new THREE.BoxGeometry(1.4, 3.2, 1.2), stoneMat);
  chimney.position.set(0, 2.2, -0.35);
  chimney.castShadow = true;

  const emberBed = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 0.18, 0.9),
    new THREE.MeshBasicMaterial({ color: 0xff5a12 }),
  );
  emberBed.position.set(0, 1.22, 0.35);

  const forgeLight = new THREE.PointLight(0xff6218, 4.0, 18, 1.6);
  forgeLight.position.set(0, 1.8, 0.7);

  // Anvil next to forge
  const anvilStand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.34, 0.38, 0.65, 8),
    new THREE.MeshStandardMaterial({ map: textures.wood, roughness: 0.85 }),
  );
  anvilStand.position.set(2.0, 0.325, 0.5);
  const anvilBody = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.32, 0.36), ironMat);
  anvilBody.position.set(2.0, 0.8, 0.5);
  anvilBody.castShadow = true;

  group.add(base, chimney, emberBed, forgeLight, anvilStand, anvilBody);
  return group;
}
