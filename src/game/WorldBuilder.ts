import * as THREE from 'three';
import {
  createCampfireModel,
  createEnemyHumanoidModel,
  createForgeModel,
  ProceduralTextureSet,
} from './ProceduralModels';
import { RegionId, ResourceNodeSnapshot } from './types';

export interface ColliderBox {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
  isClimbableLedge?: boolean;
  isLadder?: boolean;
  isWall?: boolean;
}

export interface WorldNPC {
  id: string;
  name: string;
  role: string;
  x: number;
  y: number;
  z: number;
  group: THREE.Group;
}

export interface WorldInteractive {
  id: string;
  type: 'campfire' | 'forge' | 'chest';
  label: string;
  x: number;
  y: number;
  z: number;
}

export interface WorldResourceEntity {
  snapshot: ResourceNodeSnapshot;
  mesh: THREE.Group;
}

export const WATER_LEVEL = -1.15;

/**
 * Deterministic terrain & walkable structure height function.
 * Region layout (world space):
 * - Yeşilvadi & Demirci Köyü: center around (0, 0) to (55, -20)
 * - River / Lake for swimming: around x = -18..-42, z = 10..42
 * - Sisli Kanyon & Eski Taş Köprü: x = 65..125, z = -25..-105 (Gorge around x=78..98, bridge at z=-52..-44)
 * - Karanlık Maden Galerileri: x = -5..60, z = -105..-160
 * - Karlı Zirve Kalesi: x = -100..-25, z = -130..-195
 */
export function terrainHeightAt(x: number, z: number): number {
  // Base gentle hills
  let h =
    Math.sin(x * 0.032) * Math.cos(z * 0.032) * 2.2 +
    Math.sin(x * 0.08 + z * 0.06) * 0.65;

  // Flatten Yeşilvadi Village center around (0, 0)
  const villageDist = Math.hypot(x - 2, z - 2);
  if (villageDist < 24) {
    const t = Math.max(0, (villageDist - 12) / 12);
    h = THREE.MathUtils.lerp(0.2, h, t);
  }

  // Deep swimming lake/river in southwest Yeşilvadi
  const lakeDist = Math.hypot((x + 28) * 0.9, (z - 22) * 0.85);
  if (lakeDist < 17) {
    const depth = (1 - lakeDist / 17) * 4.2;
    h -= depth;
  }

  // Sisli Kanyon Gorge (deep chasm around x = 78..96, z = -20..-110)
  if (x > 70 && x < 106 && z < -15 && z > -115) {
    const gorgeFactor = Math.exp(-Math.pow((x - 88) / 7.5, 2));
    h -= gorgeFactor * 14.0;
  }
  // Plateau after bridge (around Boss 2 arena at 108, -68)
  const canyonArenaDist = Math.hypot(x - 110, z + 68);
  if (canyonArenaDist < 24) {
    h = THREE.MathUtils.lerp(2.4, h, Math.max(0, (canyonArenaDist - 14) / 10));
  }

  // Karanlık Maden Galerileri depressed cavern floor
  if (z < -95 && x >= -15 && x < 70) {
    const mineBlend = Math.min(1, (-95 - z) / 18);
    h = THREE.MathUtils.lerp(h, -1.8 + Math.sin(x * 0.1) * 0.4, mineBlend);
  }

  // Karlı Zirve Kalesi elevated mountain pass & fortress plateau
  if (z < -120 && x < -15) {
    const rise = Math.min(1, (-120 - z) / 28) * Math.min(1, (-15 - x) / 25);
    h += rise * 8.5;
    const citadelDist = Math.hypot(x + 72, z + 165);
    if (citadelDist < 24) {
      h = THREE.MathUtils.lerp(8.8, h, Math.max(0, (citadelDist - 16) / 8));
    }
  }

  // Natural outer mountain rim beyond playable bounds
  const boundDist = Math.max(Math.abs(x - 10) - 135, Math.abs(z + 75) - 135);
  if (boundDist > 0) {
    h += Math.min(28, boundDist * 0.75);
  }

  return h;
}

export class WorldBuilder {
  public colliders: ColliderBox[] = [];
  public campfires: { x: number; y: number; z: number; flame: THREE.Mesh; light: THREE.PointLight }[] = [];
  public interactives: WorldInteractive[] = [];
  public npcs: WorldNPC[] = [];
  public resources: WorldResourceEntity[] = [];
  public waterMesh!: THREE.Mesh;
  public treeInstances!: THREE.InstancedMesh;
  public rockInstances!: THREE.InstancedMesh;

  public groundHeightAt(x: number, z: number, currentY = 100): number {
    let h = terrainHeightAt(x, z);
    // Check walkable bridge / stone platforms / fortress walls
    for (const c of this.colliders) {
      if (x >= c.minX && x <= c.maxX && z >= c.minZ && z <= c.maxZ) {
        if (currentY >= c.maxY - 1.2 || !c.isWall) {
          if (c.maxY > h) h = c.maxY;
        }
      }
    }
    return h;
  }

  public buildWorld(scene: THREE.Scene, textures: ProceduralTextureSet, depletedIds: Set<string>): void {
    this.colliders = [];
    this.campfires = [];
    this.interactives = [];
    this.npcs = [];
    this.resources = [];

    this.buildTerrain(scene, textures);
    this.buildWater(scene);
    this.buildVillageAndFortress(scene, textures);
    this.buildMistyCanyonBridge(scene, textures);
    this.buildDarkMines(scene, textures);
    this.buildSnowCitadel(scene, textures);
    this.buildFoliageAndRocks(scene, textures);
    this.buildNPCs(scene, textures);
    this.buildCampfiresAndForge(scene, textures);
    this.buildResources(scene, textures, depletedIds);
  }

  private buildTerrain(scene: THREE.Scene, textures: ProceduralTextureSet): void {
    const size = 340;
    const segments = 150;
    const geo = new THREE.PlaneGeometry(size, size, segments, segments);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const c = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i) + 10;
      const vz = pos.getZ(i) - 75;
      pos.setX(i, vx);
      pos.setZ(i, vz);
      const vy = terrainHeightAt(vx, vz);
      pos.setY(i, vy);

      // Biome vertex tinting (grass -> canyon stone -> mine slate -> mountain snow)
      if (vz < -122 && vx < -12) {
        c.setRGB(0.84, 0.89, 0.94); // Snowy mountain peak
      } else if (vz < -96 && vx >= -12) {
        c.setRGB(0.24, 0.25, 0.28); // Dark mine slate
      } else if (vx > 62 && vz < -15) {
        c.setRGB(0.45, 0.41, 0.36); // Misty canyon rock
      } else if (vy < WATER_LEVEL + 0.35) {
        c.setRGB(0.36, 0.29, 0.21); // Muddy shore
      } else {
        c.setRGB(0.32, 0.44, 0.25); // Yeşilvadi grass
      }
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    const terrainMat = new THREE.MeshStandardMaterial({
      map: textures.grass,
      vertexColors: true,
      roughness: 0.92,
      metalness: 0.02,
    });
    const terrain = new THREE.Mesh(geo, terrainMat);
    terrain.receiveShadow = true;
    scene.add(terrain);
  }

  private buildWater(scene: THREE.Scene): void {
    const waterGeo = new THREE.PlaneGeometry(42, 42, 16, 16);
    waterGeo.rotateX(-Math.PI / 2);
    const waterMat = new THREE.MeshStandardMaterial({
      color: 0x1d4e5f,
      roughness: 0.16,
      metalness: 0.35,
      transparent: true,
      opacity: 0.84,
    });
    this.waterMesh = new THREE.Mesh(waterGeo, waterMat);
    this.waterMesh.position.set(-28, WATER_LEVEL, 22);
    this.waterMesh.receiveShadow = true;
    scene.add(this.waterMesh);
  }

  private addBoxStructure(
    scene: THREE.Scene,
    x: number,
    yBase: number,
    z: number,
    w: number,
    h: number,
    d: number,
    mat: THREE.Material,
    opts?: { isWall?: boolean; isClimbableLedge?: boolean },
  ): THREE.Mesh {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, yBase + h / 2, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);
    this.colliders.push({
      minX: x - w / 2,
      maxX: x + w / 2,
      minY: yBase,
      maxY: yBase + h,
      minZ: z - d / 2,
      maxZ: z + d / 2,
      isWall: opts?.isWall ?? false,
      isClimbableLedge: opts?.isClimbableLedge ?? false,
    });
    return mesh;
  }

  private buildVillageAndFortress(scene: THREE.Scene, textures: ProceduralTextureSet): void {
    const stoneMat = new THREE.MeshStandardMaterial({ map: textures.stone, roughness: 0.88, metalness: 0.05 });
    const woodMat = new THREE.MeshStandardMaterial({ map: textures.wood, roughness: 0.84, metalness: 0.04 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x4b3324, roughness: 0.9 });

    // Stone Fortress Keep overlooking the mountain pass (visible in Main Menu background!)
    const keepX = -10;
    const keepZ = -22;
    const ky = terrainHeightAt(keepX, keepZ);
    this.addBoxStructure(scene, keepX, ky, keepZ, 9, 7.5, 8, stoneMat, { isWall: true });
    this.addBoxStructure(scene, keepX - 5, ky, keepZ + 3, 3.2, 10.5, 3.2, stoneMat, { isWall: true });
    this.addBoxStructure(scene, keepX + 5, ky, keepZ + 3, 3.2, 10.5, 3.2, stoneMat, { isWall: true });
    // Battlements
    for (let bx = -4; bx <= 4; bx += 2) {
      this.addBoxStructure(scene, keepX + bx, ky + 7.5, keepZ + 3.6, 1.1, 1.0, 0.8, stoneMat);
    }

    // Climbable parkour ledges + ladder up the watchtower at (16, 10)
    const tx = 16;
    const tz = 10;
    const ty = terrainHeightAt(tx, tz);
    this.addBoxStructure(scene, tx, ty, tz, 4.5, 5.2, 4.5, stoneMat, { isWall: true, isClimbableLedge: true });
    // Parkour stepping ledge
    this.addBoxStructure(scene, tx - 3.6, ty, tz, 2.2, 2.2, 2.5, woodMat, { isClimbableLedge: true });
    // Wooden ladder on tower front
    const ladderGroup = new THREE.Group();
    const railL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 5.2, 0.1), woodMat);
    railL.position.set(-0.35, 2.6, 0);
    const railR = new THREE.Mesh(new THREE.BoxGeometry(0.1, 5.2, 0.1), woodMat);
    railR.position.set(0.35, 2.6, 0);
    ladderGroup.add(railL, railR);
    for (let r = 0.5; r <= 4.8; r += 0.6) {
      const rung = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.08, 0.08), woodMat);
      rung.position.set(0, r, 0);
      ladderGroup.add(rung);
    }
    ladderGroup.position.set(tx, ty, tz + 2.35);
    scene.add(ladderGroup);
    this.colliders.push({
      minX: tx - 0.7,
      maxX: tx + 0.7,
      minY: ty,
      maxY: ty + 5.2,
      minZ: tz + 2.0,
      maxZ: tz + 2.8,
      isLadder: true,
    });

    // Blacksmith Workshop & Merchant Pavilion
    const makeCabin = (cx: number, cz: number, w: number, d: number) => {
      const cy = terrainHeightAt(cx, cz);
      this.addBoxStructure(scene, cx, cy, cz, w, 3.4, d, woodMat, { isWall: true });
      const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.78, 2.4, 4), roofMat);
      roof.position.set(cx, cy + 4.5, cz);
      roof.rotation.y = Math.PI / 4;
      roof.castShadow = true;
      scene.add(roof);
    };
    makeCabin(12, 8, 5.5, 4.8);
    makeCabin(-9, 12, 4.8, 4.4);
  }

  private buildMistyCanyonBridge(scene: THREE.Scene, textures: ProceduralTextureSet): void {
    const stoneMat = new THREE.MeshStandardMaterial({ map: textures.stone, color: 0x67635e, roughness: 0.9 });
    // Old Stone Bridge spanning x = 68..106 at z = -48
    const bridgeY = 1.6;
    this.addBoxStructure(scene, 87, bridgeY - 1.0, -48, 40, 1.2, 6.2, stoneMat);
    // Low side parapets
    this.addBoxStructure(scene, 87, bridgeY + 0.2, -50.8, 40, 0.8, 0.5, stoneMat, { isWall: true });
    this.addBoxStructure(scene, 87, bridgeY + 0.2, -45.2, 40, 0.8, 0.5, stoneMat, { isWall: true });
    // Bridge stone arches underneath
    for (let bx = 74; bx <= 100; bx += 13) {
      this.addBoxStructure(scene, bx, -12, -48, 3.2, 13.6, 5.6, stoneMat, { isWall: true });
    }
  }

  private buildDarkMines(scene: THREE.Scene, textures: ProceduralTextureSet): void {
    const darkRock = new THREE.MeshStandardMaterial({ map: textures.stone, color: 0x2c2f36, roughness: 0.94 });
    const woodMat = new THREE.MeshStandardMaterial({ map: textures.wood, color: 0x452d1a, roughness: 0.88 });

    // Mine Tunnel Timber Arches & Overhead Rock Vault
    for (let z = -105; z >= -148; z -= 9) {
      const y = terrainHeightAt(25, z);
      this.addBoxStructure(scene, 14, y, z, 1.2, 6.5, 1.2, woodMat, { isWall: true });
      this.addBoxStructure(scene, 36, y, z, 1.2, 6.5, 1.2, woodMat, { isWall: true });
      const beam = new THREE.Mesh(new THREE.BoxGeometry(23.5, 1.1, 1.3), woodMat);
      beam.position.set(25, y + 6.4, z);
      scene.add(beam);

      // Torch sconce on mine pillars
      const sconceLight = new THREE.PointLight(0xff8424, 2.2, 16, 1.8);
      sconceLight.position.set(15.2, y + 3.2, z);
      scene.add(sconceLight);
    }

    // Subterranean Cistern Pillars
    const cisternY = terrainHeightAt(25, -135);
    this.addBoxStructure(scene, 18, cisternY, -135, 3, 8, 3, darkRock, { isWall: true });
    this.addBoxStructure(scene, 32, cisternY, -135, 3, 8, 3, darkRock, { isWall: true });
  }

  private buildSnowCitadel(scene: THREE.Scene, textures: ProceduralTextureSet): void {
    const frostStone = new THREE.MeshStandardMaterial({ map: textures.stone, color: 0x7e8a96, roughness: 0.82 });
    const cx = -72;
    const cz = -165;
    const cy = terrainHeightAt(cx, cz);

    // Citadel Perimeter Walls with Gate facing East-South
    this.addBoxStructure(scene, cx - 18, cy, cz, 2.5, 8.0, 34, frostStone, { isWall: true });
    this.addBoxStructure(scene, cx, cy, cz - 17, 36, 8.0, 2.5, frostStone, { isWall: true });
    this.addBoxStructure(scene, cx + 18, cy, cz - 9, 2.5, 8.0, 16, frostStone, { isWall: true });
    this.addBoxStructure(scene, cx + 18, cy, cz + 11, 2.5, 8.0, 12, frostStone, { isWall: true });
    // Corner Towers
    [
      [cx - 18, cz - 17],
      [cx + 18, cz - 17],
      [cx - 18, cz + 17],
      [cx + 18, cz + 17],
    ].forEach(([tx, tz]) => {
      this.addBoxStructure(scene, tx, cy, tz, 4.5, 11.5, 4.5, frostStone, { isWall: true });
    });

    // Citadel Brazier Fire
    const brazier = createCampfireModel(textures);
    brazier.group.position.set(cx + 8, cy, cz + 6);
    scene.add(brazier.group);
    this.campfires.push({ x: cx + 8, y: cy, z: cz + 6, flame: brazier.flame, light: brazier.light });
    this.interactives.push({
      id: 'campfire_citadel',
      type: 'campfire',
      label: 'Kale Ateşi (Isın / Zanaat / Bileyle)',
      x: cx + 8,
      y: cy,
      z: cz + 6,
    });
  }

  private buildFoliageAndRocks(scene: THREE.Scene, textures: ProceduralTextureSet): void {
    // Instanced Pine Trees (trunk + foliage cone merged conceptually via two InstancedMeshes)
    const treeCount = 130;
    const trunkGeo = new THREE.CylinderGeometry(0.22, 0.34, 2.6, 6);
    trunkGeo.translate(0, 1.3, 0);
    const trunkMat = new THREE.MeshStandardMaterial({ map: textures.wood, roughness: 0.92 });
    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);

    const crownGeo = new THREE.ConeGeometry(1.85, 5.2, 7);
    crownGeo.translate(0, 4.4, 0);
    const crownMat = new THREE.MeshStandardMaterial({ color: 0x2a4a28, roughness: 0.88 });
    this.treeInstances = new THREE.InstancedMesh(crownGeo, crownMat, treeCount);
    this.treeInstances.castShadow = true;

    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    let idx = 0;
    for (let i = 0; i < 320 && idx < treeCount; i++) {
      const rx = -110 + Math.sin(i * 12.9898) * 115 + 10;
      const rz = 40 - Math.abs(Math.cos(i * 78.233)) * 225;
      if (Math.hypot(rx, rz) < 18) continue; // Keep village center clear
      if (rx > 68 && rx < 106 && rz < -15 && rz > -115) continue; // Keep gorge clear
      if (rz < -98 && rx > -10 && rx < 65) continue; // Keep mine floor clear
      const ry = terrainHeightAt(rx, rz);
      if (ry < WATER_LEVEL + 0.5) continue;

      const s = 0.85 + (i % 5) * 0.12;
      dummy.position.set(rx, ry, rz);
      dummy.rotation.y = (i * 1.7) % (Math.PI * 2);
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      trunks.setMatrixAt(idx, dummy.matrix);
      this.treeInstances.setMatrixAt(idx, dummy.matrix);

      // Snow-dusted pine tint in Karlı Zirve
      if (rz < -120 && rx < -12) {
        color.setRGB(0.68, 0.78, 0.82);
      } else {
        const shade = 0.82 + (i % 4) * 0.08;
        color.setRGB(0.2 * shade, 0.42 * shade, 0.2 * shade);
      }
      this.treeInstances.setColorAt(idx, color);
      idx++;
    }
    trunks.count = idx;
    this.treeInstances.count = idx;
    trunks.instanceMatrix.needsUpdate = true;
    this.treeInstances.instanceMatrix.needsUpdate = true;
    if (this.treeInstances.instanceColor) this.treeInstances.instanceColor.needsUpdate = true;
    trunks.computeBoundingSphere();
    this.treeInstances.computeBoundingSphere();
    scene.add(trunks, this.treeInstances);

    // Instanced Boulders
    const rockCount = 95;
    const rockGeo = new THREE.DodecahedronGeometry(1.1, 0);
    rockGeo.translate(0, 0.5, 0);
    const rockMat = new THREE.MeshStandardMaterial({ map: textures.stone, roughness: 0.92, metalness: 0.05 });
    this.rockInstances = new THREE.InstancedMesh(rockGeo, rockMat, rockCount);
    this.rockInstances.castShadow = true;
    this.rockInstances.receiveShadow = true;

    let rIdx = 0;
    for (let i = 0; i < 200 && rIdx < rockCount; i++) {
      const rx = -105 + ((i * 73) % 235);
      const rz = 48 - ((i * 59) % 240);
      if (Math.hypot(rx, rz) < 15) continue;
      const ry = terrainHeightAt(rx, rz);
      if (ry < WATER_LEVEL - 0.5) continue;
      const s = 0.7 + (i % 6) * 0.28;
      dummy.position.set(rx, ry, rz);
      dummy.rotation.set(i * 0.3, i * 0.9, 0);
      dummy.scale.set(s * 1.2, s * 0.85, s);
      dummy.updateMatrix();
      this.rockInstances.setMatrixAt(rIdx, dummy.matrix);
      rIdx++;
    }
    this.rockInstances.count = rIdx;
    this.rockInstances.instanceMatrix.needsUpdate = true;
    this.rockInstances.computeBoundingSphere();
    scene.add(this.rockInstances);
  }

  private buildNPCs(scene: THREE.Scene, textures: ProceduralTextureSet): void {
    const specs: { id: string; name: string; role: string; x: number; z: number; color: number }[] = [
      { id: 'npc_hasan', name: 'Demirci Ustası Hasan', role: 'Baş Demirci', x: 8, z: 6, color: 0x5c3420 },
      { id: 'npc_selim', name: 'Tüccar Selim', role: 'Kervan Tüccarı', x: -6, z: 9, color: 0x2c4a3e },
      { id: 'npc_kaya', name: 'Gözcü Kaya', role: 'Kanyon Rehberi', x: 64, z: -46, color: 0x3f4752 },
    ];

    for (const s of specs) {
      const y = this.groundHeightAt(s.x, s.z);
      const rig = createEnemyHumanoidModel(textures, {
        primaryColor: s.color,
        metalColor: 0x828a94,
        hasShield: false,
      });
      rig.root.position.set(s.x, y, s.z);
      rig.root.lookAt(0, y, 0);
      scene.add(rig.root);
      this.npcs.push({ id: s.id, name: s.name, role: s.role, x: s.x, y, z: s.z, group: rig.root });
    }
  }

  private buildCampfiresAndForge(scene: THREE.Scene, textures: ProceduralTextureSet): void {
    // 1. Main Menu / Starting Campfire
    const campCoords = [
      { id: 'campfire_village', label: 'Köy Kamp Ateşi (Zanaat / Bileyle / Isın)', x: 2, z: -2 },
      { id: 'campfire_canyon', label: 'Kanyon Kamp Ateşi (Zanaat / Bileyle / Isın)', x: 66, z: -42 },
      { id: 'campfire_mines', label: 'Maden Kamp Ateşi (Zanaat / Bileyle / Isın)', x: 25, z: -108 },
    ];

    for (const cc of campCoords) {
      const cy = this.groundHeightAt(cc.x, cc.z);
      const cf = createCampfireModel(textures);
      cf.group.position.set(cc.x, cy, cc.z);
      scene.add(cf.group);
      this.campfires.push({ x: cc.x, y: cy, z: cc.z, flame: cf.flame, light: cf.light });
      this.interactives.push({ id: cc.id, type: 'campfire', label: cc.label, x: cc.x, y: cy, z: cc.z });
    }

    // 2. Blacksmith Forge near Hasan
    const fx = 10.5;
    const fz = 3.5;
    const fy = this.groundHeightAt(fx, fz);
    const forge = createForgeModel(textures);
    forge.position.set(fx, fy, fz);
    scene.add(forge);
    this.interactives.push({
      id: 'village_forge',
      type: 'forge',
      label: 'Demirci Ocağı ve Örs (Silah & Zırh Döv)',
      x: fx,
      y: fy,
      z: fz,
    });

    // 3. Village Storage Chest
    const chX = 5.5;
    const chZ = 8.5;
    const chY = this.groundHeightAt(chX, chZ);
    const chestGroup = new THREE.Group();
    const woodMat = new THREE.MeshStandardMaterial({ map: textures.wood, roughness: 0.82 });
    const metalMat = new THREE.MeshStandardMaterial({ map: textures.metal, roughness: 0.35, metalness: 0.85 });
    const box = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.72, 0.75), woodMat);
    box.position.y = 0.36;
    box.castShadow = true;
    const band = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.14, 0.79), metalMat);
    band.position.y = 0.56;
    chestGroup.add(box, band);
    chestGroup.position.set(chX, chY, chZ);
    scene.add(chestGroup);
    this.interactives.push({
      id: 'village_chest',
      type: 'chest',
      label: 'Malzeme Sandığı (Eşya Depola / Al)',
      x: chX,
      y: chY,
      z: chZ,
    });
  }

  private buildResources(
    scene: THREE.Scene,
    textures: ProceduralTextureSet,
    depletedIds: Set<string>,
  ): void {
    const definitions: {
      id: string;
      type: ResourceNodeSnapshot['type'];
      name: string;
      regionId: RegionId;
      x: number;
      z: number;
    }[] = [
      { id: 'res_iron_1', type: 'iron_ore', name: 'Demir Cevheri Damarı', regionId: 'green_valley', x: 18, z: 20 },
      { id: 'res_iron_2', type: 'iron_ore', name: 'Demir Cevheri Damarı', regionId: 'green_valley', x: 24, z: 25 },
      { id: 'res_iron_3', type: 'iron_ore', name: 'Demir Cevheri Damarı', regionId: 'green_valley', x: 29, z: 18 },
      { id: 'res_coal_1', type: 'coal_vein', name: 'Kömür Damarı', regionId: 'green_valley', x: 21, z: 28 },
      { id: 'res_coal_2', type: 'coal_vein', name: 'Kömür Damarı', regionId: 'green_valley', x: 16, z: 26 },
      { id: 'res_oak_1', type: 'oak_tree', name: 'Kesilebilir Meşe Kütüğü', regionId: 'green_valley', x: -12, z: -8 },
      { id: 'res_oak_2', type: 'oak_tree', name: 'Kesilebilir Meşe Kütüğü', regionId: 'green_valley', x: -18, z: -14 },
      { id: 'res_herb_1', type: 'herb', name: 'Dağ Şifalı Otu', regionId: 'green_valley', x: -8, z: 4 },
      { id: 'res_herb_2', type: 'herb', name: 'Dağ Şifalı Otu', regionId: 'green_valley', x: 14, z: -10 },
      { id: 'res_herb_3', type: 'herb', name: 'Dağ Şifalı Otu', regionId: 'misty_canyon', x: 68, z: -38 },
      { id: 'res_rare_1', type: 'rare_steel', name: 'Nadir Yıldız Çeliği Damarı', regionId: 'dark_mines', x: 19, z: -124 },
      { id: 'res_rare_2', type: 'rare_steel', name: 'Nadir Yıldız Çeliği Damarı', regionId: 'dark_mines', x: 31, z: -130 },
      { id: 'res_rare_3', type: 'rare_steel', name: 'Nadir Yıldız Çeliği Damarı', regionId: 'dark_mines', x: 24, z: -142 },
    ];

    for (const def of definitions) {
      if (depletedIds.has(def.id)) continue;
      const y = this.groundHeightAt(def.x, def.z);
      const group = new THREE.Group();

      if (def.type === 'herb') {
        const stemMat = new THREE.MeshStandardMaterial({ color: 0x3f8f4b, roughness: 0.7 });
        for (let i = 0; i < 4; i++) {
          const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.45, 5), stemMat);
          leaf.position.set(Math.cos(i * 1.5) * 0.12, 0.22, Math.sin(i * 1.5) * 0.12);
          leaf.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.28;
          group.add(leaf);
        }
      } else if (def.type === 'oak_tree') {
        const log = new THREE.Mesh(
          new THREE.CylinderGeometry(0.35, 0.42, 1.8, 8),
          new THREE.MeshStandardMaterial({ map: textures.wood, roughness: 0.9 }),
        );
        log.rotation.z = Math.PI / 2;
        log.position.y = 0.35;
        log.castShadow = true;
        group.add(log);
      } else {
        const baseRock = new THREE.Mesh(
          new THREE.DodecahedronGeometry(0.78, 0),
          new THREE.MeshStandardMaterial({ map: textures.stone, roughness: 0.9 }),
        );
        baseRock.position.y = 0.45;
        baseRock.castShadow = true;
        const veinColor =
          def.type === 'rare_steel' ? 0x38bdf8 : def.type === 'coal_vein' ? 0x18181b : 0xb45309;
        const vein = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.35, 0),
          new THREE.MeshStandardMaterial({
            color: veinColor,
            roughness: 0.35,
            metalness: def.type === 'coal_vein' ? 0.1 : 0.82,
            emissive: def.type === 'rare_steel' ? 0x0c4a6e : 0x000000,
          }),
        );
        vein.position.set(0.25, 0.72, 0.2);
        group.add(baseRock, vein);
      }

      group.position.set(def.x, y, def.z);
      scene.add(group);
      this.resources.push({
        snapshot: { ...def, y, remaining: 1 },
        mesh: group,
      });
    }
  }
}
