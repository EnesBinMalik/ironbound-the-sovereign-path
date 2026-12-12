import * as THREE from 'three';
import { HUD_And_AudioManager } from './HUD_And_AudioManager';
import { Inventory_Crafting_Skills } from './Inventory_Crafting_Skills';
import { PlayerMovement_Parkour } from './PlayerMovement_Parkour';
import {
  ArticulatedHumanoid,
  createAnimalModel,
  createEnemyHumanoidModel,
  ProceduralTextureSet,
} from './ProceduralModels';
import { EnemySnapshot, RegionId } from './types';
import { WorldBuilder } from './WorldBuilder';

export interface ActiveEnemy {
  snapshot: EnemySnapshot;
  humanoid?: ArticulatedHumanoid;
  animalGroup?: THREE.Group;
  homeX: number;
  homeZ: number;
  attackCooldown: number;
  windupTimer: number;
  staggerTimer: number;
  patrolAngle: number;
  alertedAllies: boolean;
}

interface Projectile {
  mesh: THREE.Mesh;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  fromPlayer: boolean;
  damage: number;
  isDagger: boolean;
  life: number;
}

interface SparkParticle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
}

/**
 * CombatSystem_AI
 * Handles melee swing hitboxes, wall-clang sparks, light/heavy/sprint attacks,
 * shield blocking & millisecond Parry (hit-stop + Riposte), archery (gravity drop + wind + headshots),
 * throwing daggers, and tactical enemy + wildlife + 4-Boss AI.
 */
export class CombatSystem_AI {
  public enemies: ActiveEnemy[] = [];
  public projectiles: Projectile[] = [];
  public sparks: SparkParticle[] = [];

  public attackTimer = 0;
  public heavyCharge = 0;
  public comboStep = 0;
  private comboResetTimer = 0;

  public isBlocking = false;
  public blockRaiseTimer = 0; // First 0.24s is the Parry window!
  public parryFlashTimer = 0;
  public hitStopTimer = 0;
  public isAimingBow = false;
  public bowDrawTime = 0;

  public spawnWorldEntities(
    scene: THREE.Scene,
    textures: ProceduralTextureSet,
    world: WorldBuilder,
    defeatedBosses: Set<string>,
  ): void {
    this.enemies = [];
    this.projectiles = [];

    const specs: {
      id: string;
      name: string;
      archetype: EnemySnapshot['archetype'];
      regionId: RegionId;
      x: number;
      z: number;
      hp: number;
    }[] = [
      // Region 1: Yeşilvadi bandits & wildlife
      { id: 'e_bandit_1', name: 'Kalkanlı Haydut', archetype: 'bandit_shield', regionId: 'green_valley', x: 34, z: -18, hp: 90 },
      { id: 'e_bandit_2', name: 'Haydut Okçusu', archetype: 'bandit_archer', regionId: 'green_valley', x: 40, z: -12, hp: 65 },
      { id: 'e_bandit_3', name: 'Haydut Gözcüsü', archetype: 'bandit_scout', regionId: 'green_valley', x: 38, z: -24, hp: 75 },
      { id: 'e_wolf_1', name: 'Orman Kurdu', archetype: 'wolf', regionId: 'green_valley', x: -20, z: -26, hp: 55 },
      { id: 'e_wolf_2', name: 'Orman Kurdu', archetype: 'wolf', regionId: 'green_valley', x: -26, z: -32, hp: 55 },
      { id: 'e_wolf_3', name: 'Alfa Kurt', archetype: 'wolf', regionId: 'green_valley', x: -24, z: -38, hp: 72 },
      { id: 'e_deer_1', name: 'Kızıl Geyik', archetype: 'deer', regionId: 'green_valley', x: -16, z: 18, hp: 40 },
      { id: 'e_bear_1', name: 'Boz Ayı', archetype: 'bear', regionId: 'green_valley', x: 30, z: 32, hp: 140 },
      // Boss 1
      { id: 'boss_1', name: 'Ağır Zırhlı Haydut Lideri', archetype: 'boss_1', regionId: 'green_valley', x: 48, z: -28, hp: 260 },

      // Region 2: Sisli Kanyon
      { id: 'e_canyon_1', name: 'Kanyon Mızrakçısı', archetype: 'bandit_shield', regionId: 'misty_canyon', x: 102, z: -56, hp: 115 },
      { id: 'e_canyon_2', name: 'Kanyon Okçusu', archetype: 'bandit_archer', regionId: 'misty_canyon', x: 112, z: -52, hp: 85 },
      // Boss 2
      { id: 'boss_2', name: 'Kanyon Muhafızı (Çift Mızrak Komutanı)', archetype: 'boss_2', regionId: 'misty_canyon', x: 110, z: -68, hp: 340 },

      // Region 3: Karanlık Maden Galerileri
      { id: 'e_mine_1', name: 'Maden Yağmacısı', archetype: 'bandit_scout', regionId: 'dark_mines', x: 22, z: -118, hp: 120 },
      { id: 'e_mine_2', name: 'Sarnıç Nöbetçisi', archetype: 'bandit_shield', regionId: 'dark_mines', x: 28, z: -126, hp: 135 },
      // Boss 3
      { id: 'boss_3', name: 'Zırhlı Maden Golemi', archetype: 'boss_3', regionId: 'dark_mines', x: 25, z: -138, hp: 460 },

      // Region 4: Karlı Zirve Kalesi
      { id: 'e_citadel_1', name: 'Kuzey Muhafızı', archetype: 'bandit_shield', regionId: 'snow_citadel', x: -60, z: -156, hp: 150 },
      { id: 'e_citadel_2', name: 'Sur Okçusu', archetype: 'bandit_archer', regionId: 'snow_citadel', x: -64, z: -174, hp: 105 },
      // Boss 4 (Final Boss)
      { id: 'boss_4', name: 'Kuzey Kalesi Başkomutanı', archetype: 'boss_4', regionId: 'snow_citadel', x: -74, z: -165, hp: 580 },
    ];

    for (const sp of specs) {
      const isBoss = sp.archetype.startsWith('boss_');
      if (isBoss && defeatedBosses.has(sp.id)) continue;

      const y = world.groundHeightAt(sp.x, sp.z);
      let humanoid: ArticulatedHumanoid | undefined;
      let animalGroup: THREE.Group | undefined;

      if (sp.archetype === 'wolf' || sp.archetype === 'bear' || sp.archetype === 'deer') {
        animalGroup = createAnimalModel(sp.archetype);
        animalGroup.position.set(sp.x, y, sp.z);
        scene.add(animalGroup);
      } else {
        const scale =
          sp.archetype === 'boss_3'
            ? 1.55
            : sp.archetype === 'boss_4' || sp.archetype === 'boss_1'
              ? 1.28
              : sp.archetype === 'boss_2'
                ? 1.18
                : 1.0;
        const primaryColor =
          sp.archetype === 'boss_4'
            ? 0x1e293b
            : sp.archetype === 'boss_3'
              ? 0x4b5563
              : sp.archetype === 'boss_2'
                ? 0x3f2e21
                : isBoss
                  ? 0x5c1f1f
                  : 0x3a322c;
        const metalColor = sp.archetype === 'boss_3' ? 0xd97706 : 0x94a3b8;
        humanoid = createEnemyHumanoidModel(textures, {
          primaryColor,
          metalColor,
          scale,
          hasShield: sp.archetype === 'bandit_shield' || sp.archetype === 'boss_1' || sp.archetype === 'boss_4',
          hasBow: sp.archetype === 'bandit_archer',
          isBoss,
        });
        humanoid.root.position.set(sp.x, y, sp.z);
        scene.add(humanoid.root);
      }

      this.enemies.push({
        snapshot: {
          id: sp.id,
          name: sp.name,
          archetype: sp.archetype,
          regionId: sp.regionId,
          hp: sp.hp,
          maxHp: sp.hp,
          stamina: 100,
          maxStamina: 100,
          isBoss,
          bossPhase: 1,
          alive: true,
          x: sp.x,
          y,
          z: sp.z,
          state: 'patrol',
        },
        humanoid,
        animalGroup,
        homeX: sp.x,
        homeZ: sp.z,
        attackCooldown: 0,
        windupTimer: 0,
        staggerTimer: 0,
        patrolAngle: Math.random() * Math.PI * 2,
        alertedAllies: false,
      });
    }
  }

  public spawnSparks(scene: THREE.Scene, pos: THREE.Vector3, colorHex: number, count = 10): void {
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(0.05, 0.05, 0.05),
        new THREE.MeshBasicMaterial({ color: colorHex }),
      );
      m.position.copy(pos);
      scene.add(m);
      this.sparks.push({
        mesh: m,
        vel: new THREE.Vector3(
          (Math.random() - 0.5) * 6,
          1.5 + Math.random() * 4,
          (Math.random() - 0.5) * 6,
        ),
        life: 0.25 + Math.random() * 0.25,
      });
    }
  }

  public performMeleeAttack(
    isHeavy: boolean,
    player: PlayerMovement_Parkour,
    inv: Inventory_Crafting_Skills,
    world: WorldBuilder,
    scene: THREE.Scene,
    audio: HUD_And_AudioManager,
    onEnemyHit: (enemy: ActiveEnemy, dmg: number, wasRiposte: boolean, wasKill: boolean) => void,
  ): void {
    if (this.attackTimer > 0 || player.exhausted) return;
    const cost = isHeavy ? 26 : 14;
    if (player.stamina < cost) return;
    player.consumeStamina(cost);

    const speedBonus = inv.unlockedSkills.has('combat_combo') ? 0.82 : 1.0;
    this.attackTimer = (isHeavy ? 0.52 : 0.34) * speedBonus;
    this.comboStep = (this.comboStep + 1) % 3;
    this.comboResetTimer = 1.4;
    audio.playSwordSwing(isHeavy);

    // Sprint lunge momentum
    const fwdX = -Math.sin(player.yaw);
    const fwdZ = -Math.cos(player.yaw);
    if (player.sprinting) {
      player.position.x += fwdX * 0.9;
      player.position.z += fwdZ * 0.9;
    }

    // Wall / stone hitbox recoil check
    const bladeTip = new THREE.Vector3(
      player.position.x + fwdX * 1.75,
      player.position.y + 1.15,
      player.position.z + fwdZ * 1.75,
    );
    for (const c of world.colliders) {
      if (!c.isWall) continue;
      if (
        bladeTip.x >= c.minX &&
        bladeTip.x <= c.maxX &&
        bladeTip.y >= c.minY &&
        bladeTip.y <= c.maxY &&
        bladeTip.z >= c.minZ &&
        bladeTip.z <= c.maxZ
      ) {
        this.spawnSparks(scene, bladeTip, 0xffaa33, 12);
        audio.playHitImpact('wall');
        inv.degradeEquippedWeapon(4);
        return; // Sword bounces off stone wall!
      }
    }

    // Melee hit check against enemies within 2.8m arc
    let baseDmg = inv.getWeaponDamage();
    if (isHeavy) {
      baseDmg *= inv.unlockedSkills.has('combat_armor_pierce') ? 1.75 : 1.45;
    }
    if (inv.unlockedSkills.has('combat_combo') && this.comboStep === 2) {
      baseDmg *= 1.25;
    }
    if (player.sprinting) {
      baseDmg *= 1.2;
    }

    const reach = isHeavy ? 3.1 : 2.75;
    for (const e of this.enemies) {
      if (!e.snapshot.alive) continue;
      const dx = e.snapshot.x - player.position.x;
      const dz = e.snapshot.z - player.position.z;
      const dist = Math.hypot(dx, dz);
      if (dist > reach) continue;

      const dot = (dx * fwdX + dz * fwdZ) / (dist || 1);
      if (dot < 0.25) continue;

      let dmg = Math.round(baseDmg);
      const isRiposte = e.snapshot.state === 'staggered';
      if (isRiposte) {
        dmg = Math.round(dmg * (inv.unlockedSkills.has('combat_riposte') ? 2.2 : 1.75));
        e.staggerTimer = 0;
        e.snapshot.state = 'chase';
      } else if (player.stealthed && e.snapshot.state === 'patrol' && inv.unlockedSkills.has('agility_backstab')) {
        dmg = Math.round(dmg * 2.2);
      }

      // Enemy shield block mitigation (broken by heavy attack)
      if (e.snapshot.state === 'block' && !isHeavy && !isRiposte) {
        dmg = Math.round(dmg * 0.28);
        this.spawnSparks(scene, new THREE.Vector3(e.snapshot.x, e.snapshot.y + 1.2, e.snapshot.z), 0xfbbf24, 8);
        audio.playHitImpact('armor');
      } else {
        if (e.snapshot.state === 'block' && isHeavy) {
          e.staggerTimer = 1.5;
          e.snapshot.state = 'staggered';
        }
        this.spawnSparks(scene, new THREE.Vector3(e.snapshot.x, e.snapshot.y + 1.2, e.snapshot.z), 0xdc2626, 7);
        audio.playHitImpact('flesh');
      }

      inv.degradeEquippedWeapon(isHeavy ? 2.5 : 1.4);
      e.snapshot.hp = Math.max(0, e.snapshot.hp - dmg);
      // Knockback
      e.snapshot.x += fwdX * (isHeavy ? 0.85 : 0.4);
      e.snapshot.z += fwdZ * (isHeavy ? 0.85 : 0.4);

      let wasKill = false;
      if (e.snapshot.hp <= 0) {
        this.killEnemy(e, scene);
        wasKill = true;
      } else if (e.snapshot.isBoss && e.snapshot.archetype === 'boss_4' && e.snapshot.bossPhase === 1 && e.snapshot.hp <= e.snapshot.maxHp * 0.5) {
        e.snapshot.bossPhase = 2;
        this.spawnSparks(scene, new THREE.Vector3(e.snapshot.x, e.snapshot.y + 1.5, e.snapshot.z), 0x38bdf8, 22);
      }
      onEnemyHit(e, dmg, isRiposte, wasKill);
    }
  }

  public fireArrowOrDagger(
    isDagger: boolean,
    player: PlayerMovement_Parkour,
    inv: Inventory_Crafting_Skills,
    scene: THREE.Scene,
    audio: HUD_And_AudioManager,
  ): boolean {
    if (isDagger) {
      if (inv.getItemCount('throwing_dagger') < 1) return false;
      inv.removeItem('throwing_dagger', 1);
    } else {
      if (!inv.hasBowEquipped() || inv.getItemCount('arrow') < 1) return false;
      inv.removeItem('arrow', 1);
    }

    const fwd = new THREE.Vector3(
      -Math.sin(player.yaw) * Math.cos(player.pitch),
      Math.sin(-player.pitch) + 0.08,
      -Math.cos(player.yaw) * Math.cos(player.pitch),
    ).normalize();

    const speed = isDagger ? 26 : 36 + Math.min(1, this.bowDrawTime) * 16;
    const damage = isDagger
      ? 28
      : Math.round(inv.getBowDamage() * (0.65 + Math.min(1, this.bowDrawTime) * 0.65));

    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.025, isDagger ? 0.35 : 0.72, 6),
      new THREE.MeshStandardMaterial({ color: isDagger ? 0xcbd5e1 : 0x78350f, metalness: isDagger ? 0.85 : 0.2 }),
    );
    mesh.rotation.x = Math.PI / 2;
    const origin = new THREE.Vector3(player.position.x, player.position.y + 1.48, player.position.z).addScaledVector(fwd, 0.6);
    mesh.position.copy(origin);
    scene.add(mesh);

    this.projectiles.push({
      mesh,
      pos: origin,
      vel: fwd.multiplyScalar(speed),
      fromPlayer: true,
      damage,
      isDagger,
      life: 4.5,
    });

    audio.playBowRelease();
    this.bowDrawTime = 0;
    return true;
  }

  private killEnemy(e: ActiveEnemy, scene: THREE.Scene): void {
    e.snapshot.alive = false;
    if (e.humanoid) scene.remove(e.humanoid.root);
    if (e.animalGroup) scene.remove(e.animalGroup);
  }

  public update(
    dt: number,
    player: PlayerMovement_Parkour,
    inv: Inventory_Crafting_Skills,
    world: WorldBuilder,
    scene: THREE.Scene,
    audio: HUD_And_AudioManager,
    worldTimeHours: number,
    windStrength: number,
    onPlayerDamaged: (dmg: number, wasParried: boolean) => void,
    onProjectileKill: (enemy: ActiveEnemy, headshot: boolean) => void,
  ): { inCombat: boolean; activeBoss: ActiveEnemy | null } {
    if (this.hitStopTimer > 0) {
      this.hitStopTimer -= dt;
      return { inCombat: true, activeBoss: this.enemies.find((e) => e.snapshot.isBoss && e.snapshot.alive && Math.hypot(e.snapshot.x - player.position.x, e.snapshot.z - player.position.z) < 28) ?? null };
    }

    this.attackTimer = Math.max(0, this.attackTimer - dt);
    this.parryFlashTimer = Math.max(0, this.parryFlashTimer - dt);
    if (this.comboResetTimer > 0) {
      this.comboResetTimer -= dt;
      if (this.comboResetTimer <= 0) this.comboStep = 0;
    }
    if (this.isBlocking) {
      this.blockRaiseTimer += dt;
    } else {
      this.blockRaiseTimer = 0;
    }
    if (this.isAimingBow) {
      const drawSpeed = inv.unlockedSkills.has('agility_quick_draw') ? 1.35 : 1.0;
      this.bowDrawTime = Math.min(1.2, this.bowDrawTime + dt * drawSpeed);
    } else {
      this.bowDrawTime = 0;
    }

    // Update projectiles with gravity & wind drop
    const windDriftX = inv.unlockedSkills.has('agility_quick_draw') ? windStrength * 0.6 : windStrength * 1.6;
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      p.vel.y -= 9.8 * dt;
      p.vel.x += windDriftX * dt;
      p.pos.addScaledVector(p.vel, dt);
      p.mesh.position.copy(p.pos);
      p.mesh.lookAt(p.pos.clone().add(p.vel));
      p.mesh.rotateX(Math.PI / 2);

      let remove = p.life <= 0 || p.pos.y <= world.groundHeightAt(p.pos.x, p.pos.z);

      if (!remove && p.fromPlayer) {
        for (const e of this.enemies) {
          if (!e.snapshot.alive) continue;
          const distXZ = Math.hypot(p.pos.x - e.snapshot.x, p.pos.z - e.snapshot.z);
          if (distXZ < 0.72 && p.pos.y >= e.snapshot.y && p.pos.y <= e.snapshot.y + 2.1) {
            const headshot = p.pos.y >= e.snapshot.y + 1.45;
            const dmg = headshot ? Math.round(p.damage * 1.85) : p.damage;
            e.snapshot.hp = Math.max(0, e.snapshot.hp - dmg);
            this.spawnSparks(scene, p.pos, headshot ? 0xf59e0b : 0xdc2626, 8);
            audio.playHitImpact('flesh');
            if (e.snapshot.hp <= 0) {
              this.killEnemy(e, scene);
              onProjectileKill(e, headshot);
            }
            remove = true;
            break;
          }
        }
      } else if (!remove && !p.fromPlayer) {
        const distPlayer = Math.hypot(p.pos.x - player.position.x, p.pos.z - player.position.z);
        if (distPlayer < 0.65 && p.pos.y >= player.position.y && p.pos.y <= player.position.y + 1.8) {
          this.handleIncomingPlayerHit(p.damage, player, inv, scene, audio, onPlayerDamaged);
          remove = true;
        }
      }

      if (remove) {
        scene.remove(p.mesh);
        p.mesh.geometry.dispose();
        (p.mesh.material as THREE.Material).dispose();
        this.projectiles.splice(i, 1);
      }
    }

    // Update Sparks
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.life -= dt;
      s.vel.y -= 14 * dt;
      s.mesh.position.addScaledVector(s.vel, dt);
      if (s.life <= 0) {
        scene.remove(s.mesh);
        s.mesh.geometry.dispose();
        (s.mesh.material as THREE.Material).dispose();
        this.sparks.splice(i, 1);
      }
    }

    // Update AI
    const isNight = worldTimeHours < 6 || worldTimeHours >= 20;
    const silentFactor = inv.unlockedSkills.has('agility_silent_step') ? 0.5 : 1.0;
    const baseSenseRange =
      (player.stealthed ? 8.5 * silentFactor : player.sprinting ? 22 : 15) * (isNight ? 0.8 : 1.0);

    let inCombat = false;
    let activeBoss: ActiveEnemy | null = null;

    for (const e of this.enemies) {
      if (!e.snapshot.alive) continue;
      e.attackCooldown = Math.max(0, e.attackCooldown - dt);

      const dx = player.position.x - e.snapshot.x;
      const dz = player.position.z - e.snapshot.z;
      const dist = Math.hypot(dx, dz);

      if (e.snapshot.isBoss && dist < 30) {
        activeBoss = e;
      }

      if (e.staggerTimer > 0) {
        e.staggerTimer -= dt;
        e.snapshot.state = 'staggered';
        if (e.staggerTimer <= 0) e.snapshot.state = 'chase';
        continue;
      }

      // Deer flees from player
      if (e.snapshot.archetype === 'deer') {
        if (dist < 14) {
          e.snapshot.state = 'flee';
          const awayX = -dx / (dist || 1);
          const awayZ = -dz / (dist || 1);
          e.snapshot.x += awayX * 5.8 * dt;
          e.snapshot.z += awayZ * 5.8 * dt;
          e.snapshot.y = world.groundHeightAt(e.snapshot.x, e.snapshot.z);
          if (e.animalGroup) {
            e.animalGroup.position.set(e.snapshot.x, e.snapshot.y, e.snapshot.z);
            e.animalGroup.rotation.y = Math.atan2(awayX, awayZ);
          }
        }
        continue;
      }

      // Detection check
      const aggroRange =
        e.snapshot.archetype === 'wolf' && isNight
          ? baseSenseRange + 6
          : e.snapshot.isBoss
            ? 24
            : baseSenseRange;

      if (dist > aggroRange && e.snapshot.state === 'patrol') {
        // Gentle patrol around home
        e.patrolAngle += dt * 0.55;
        const px = e.homeX + Math.cos(e.patrolAngle) * 3.5;
        const pz = e.homeZ + Math.sin(e.patrolAngle) * 3.5;
        e.snapshot.x = THREE.MathUtils.lerp(e.snapshot.x, px, dt * 1.4);
        e.snapshot.z = THREE.MathUtils.lerp(e.snapshot.z, pz, dt * 1.4);
        e.snapshot.y = world.groundHeightAt(e.snapshot.x, e.snapshot.z);
        this.syncEnemyTransform(e, px - e.snapshot.x, pz - e.snapshot.z);
        continue;
      }

      // Disengage if far from home
      if (dist > 45 && !e.snapshot.isBoss) {
        e.snapshot.state = 'patrol';
        continue;
      }

      inCombat = true;

      // Call nearby allies when injured or flanked
      if (!e.alertedAllies && e.snapshot.hp < e.snapshot.maxHp * 0.65 && !e.snapshot.isBoss) {
        e.alertedAllies = true;
        for (const ally of this.enemies) {
          if (ally !== e && ally.snapshot.alive && Math.hypot(ally.snapshot.x - e.snapshot.x, ally.snapshot.z - e.snapshot.z) < 22) {
            ally.snapshot.state = 'chase';
          }
        }
      }

      const dirX = dx / (dist || 1);
      const dirZ = dz / (dist || 1);

      // Archer tactical retreat & ranged shot
      if (e.snapshot.archetype === 'bandit_archer') {
        if (dist < 7) {
          e.snapshot.state = 'retreat';
          e.snapshot.x -= dirX * 3.4 * dt;
          e.snapshot.z -= dirZ * 3.4 * dt;
        } else if (dist > 16) {
          e.snapshot.state = 'chase';
          e.snapshot.x += dirX * 3.4 * dt;
          e.snapshot.z += dirZ * 3.4 * dt;
        } else if (e.attackCooldown <= 0) {
          e.snapshot.state = 'attack';
          e.attackCooldown = 2.6;
          this.fireEnemyArrow(e, player, scene, audio);
        }
        e.snapshot.y = world.groundHeightAt(e.snapshot.x, e.snapshot.z);
        this.syncEnemyTransform(e, dirX, dirZ);
        continue;
      }

      // Shield infantry tactical guard
      if (e.snapshot.archetype === 'bandit_shield' && dist < 3.6 && e.attackCooldown > 0.8) {
        e.snapshot.state = 'block';
        if (e.humanoid) {
          e.humanoid.leftArm.rotation.x = -1.1;
          e.humanoid.leftArm.rotation.y = 0.5;
        }
      } else if (dist > 2.2) {
        e.snapshot.state = 'chase';
        const speed =
          e.snapshot.archetype === 'wolf'
            ? 5.6
            : e.snapshot.archetype === 'boss_2' || (e.snapshot.archetype === 'boss_4' && e.snapshot.bossPhase === 2)
              ? 4.7
              : e.snapshot.archetype === 'boss_3'
                ? 2.7
                : 3.5;
        e.snapshot.x += dirX * speed * dt;
        e.snapshot.z += dirZ * speed * dt;
      } else {
        // Melee attack windup & strike
        if (e.windupTimer > 0) {
          e.windupTimer -= dt;
          e.snapshot.state = 'attack';
          if (e.humanoid) e.humanoid.rightArm.rotation.x = -1.8;
          if (e.windupTimer <= 0) {
            if (dist <= 2.95) {
              const rawDmg =
                e.snapshot.archetype === 'boss_4'
                  ? e.snapshot.bossPhase === 2
                    ? 36
                    : 28
                  : e.snapshot.archetype === 'boss_3'
                    ? 34
                    : e.snapshot.isBoss
                      ? 24
                      : e.snapshot.archetype === 'bear'
                        ? 22
                        : 14;
              this.handleIncomingPlayerHit(rawDmg, player, inv, scene, audio, onPlayerDamaged, e);
            }
            e.attackCooldown = e.snapshot.bossPhase === 2 ? 1.15 : 1.75;
            if (e.humanoid) e.humanoid.rightArm.rotation.x = 0;
          }
        } else if (e.attackCooldown <= 0) {
          e.windupTimer = e.snapshot.archetype === 'boss_3' ? 0.72 : 0.48;
        }
      }

      e.snapshot.y = world.groundHeightAt(e.snapshot.x, e.snapshot.z);
      this.syncEnemyTransform(e, dirX, dirZ);
    }

    return { inCombat, activeBoss };
  }

  private fireEnemyArrow(
    e: ActiveEnemy,
    player: PlayerMovement_Parkour,
    scene: THREE.Scene,
    audio: HUD_And_AudioManager,
  ): void {
    const start = new THREE.Vector3(e.snapshot.x, e.snapshot.y + 1.4, e.snapshot.z);
    const target = new THREE.Vector3(player.position.x, player.position.y + 1.25, player.position.z);
    const dir = target.sub(start).normalize();
    dir.y += 0.08;
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.025, 0.7, 6),
      new THREE.MeshStandardMaterial({ color: 0x991b1b }),
    );
    mesh.position.copy(start);
    scene.add(mesh);
    this.projectiles.push({
      mesh,
      pos: start,
      vel: dir.multiplyScalar(28),
      fromPlayer: false,
      damage: 14,
      isDagger: false,
      life: 4.0,
    });
    audio.playBowRelease();
  }

  private handleIncomingPlayerHit(
    rawDmg: number,
    player: PlayerMovement_Parkour,
    inv: Inventory_Crafting_Skills,
    scene: THREE.Scene,
    audio: HUD_And_AudioManager,
    onPlayerDamaged: (dmg: number, wasParried: boolean) => void,
    attacker?: ActiveEnemy,
  ): void {
    if (player.iFrames > 0) return;

    // Millisecond Parry check!
    if (this.isBlocking && inv.hasShieldEquipped() && this.blockRaiseTimer <= 0.28) {
      this.parryFlashTimer = 0.45;
      this.hitStopTimer = 0.11; // Crisp hit-stop freeze
      audio.playHitImpact('parry');
      this.spawnSparks(
        scene,
        new THREE.Vector3(player.position.x, player.position.y + 1.25, player.position.z),
        0xfef08a,
        18,
      );
      if (attacker) {
        attacker.staggerTimer = 2.3;
        attacker.snapshot.state = 'staggered';
      }
      onPlayerDamaged(0, true);
      return;
    }

    // Standard Shield Block
    if (this.isBlocking && inv.hasShieldEquipped() && !player.exhausted) {
      player.consumeStamina(14);
      const reduced = Math.max(2, Math.round(rawDmg * 0.25));
      audio.playHitImpact('armor');
      this.spawnSparks(
        scene,
        new THREE.Vector3(player.position.x, player.position.y + 1.2, player.position.z),
        0xf59e0b,
        8,
      );
      onPlayerDamaged(reduced, false);
      return;
    }

    // Armor mitigation
    const armor = inv.getTotalArmor();
    const finalDmg = Math.max(3, Math.round(rawDmg * (100 / (100 + armor * 1.4))));
    audio.playHitImpact('flesh');
    onPlayerDamaged(finalDmg, false);
  }

  private syncEnemyTransform(e: ActiveEnemy, lookX: number, lookZ: number): void {
    const yaw = Math.atan2(lookX, lookZ);
    if (e.humanoid) {
      e.humanoid.root.position.set(e.snapshot.x, e.snapshot.y, e.snapshot.z);
      e.humanoid.root.rotation.y = yaw;
    } else if (e.animalGroup) {
      e.animalGroup.position.set(e.snapshot.x, e.snapshot.y, e.snapshot.z);
      e.animalGroup.rotation.y = yaw;
    }
  }
}
