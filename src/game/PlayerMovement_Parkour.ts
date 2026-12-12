import * as THREE from 'three';
import { HUD_And_AudioManager, SurfaceType } from './HUD_And_AudioManager';
import { ArticulatedHumanoid } from './ProceduralModels';
import { KeyBindings } from './types';
import { WATER_LEVEL, WorldBuilder } from './WorldBuilder';

const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();
const _moveDir = new THREE.Vector3();

export interface PlayerMoveInput {
  keys: Record<string, boolean>;
  bindings: KeyBindings;
  gamepad: ReturnType<HUD_And_AudioManager['pollGamepad']>;
  overencumbered: boolean;
  isBlocking: boolean;
  isAimingBow: boolean;
  dodgeDiscountSkill: boolean;
  silentStepSkill: boolean;
  regionIsCold: boolean;
  wetness: number;
}

/**
 * PlayerMovement_Parkour
 * Handles walking, sprinting, crouch/stealth, dodge rolling (i-frames), jumping,
 * ledge climbing, ladder climbing, deep water swimming, fall damage, stamina exhaustion,
 * and dynamic character visual realism (wet sheen, mud boots, cold breath).
 */
export class PlayerMovement_Parkour {
  public position = new THREE.Vector3(0, 0.2, 4);
  public velocity = new THREE.Vector3();
  public yaw = 0;
  public pitch = 0.25;

  public hp = 120;
  public maxHp = 120;
  public stamina = 100;
  public maxStamina = 100;
  public exhausted = false;
  public bodyTemp = 36.6;
  public wetness = 0;
  public mud = 0;

  public grounded = true;
  public inWater = false;
  public stealthed = false;
  public sprinting = false;
  public climbingLadder = false;
  public dodgeTimer = 0;
  public iFrames = 0;
  public ledgeClimbTimer = 0;
  private ledgeTargetY = 0;

  private highestAirY = 0;
  private stepTimer = 0;
  private breathTimer = 0;
  private dodgeCooldown = 0;
  private animPhase = 0;

  // Cold breath particles
  private breathParticles: { mesh: THREE.Mesh; life: number; vel: THREE.Vector3 }[] = [];

  public triggerDodge(discountSkill: boolean): boolean {
    if (this.dodgeTimer > 0 || this.dodgeCooldown > 0 || this.inWater || this.exhausted) return false;
    const cost = discountSkill ? 15 : 22;
    if (this.stamina < cost) return false;
    this.consumeStamina(cost);
    this.dodgeTimer = 0.42;
    this.dodgeCooldown = 0.65;
    this.iFrames = discountSkill ? 0.38 : 0.28;
    return true;
  }

  public consumeStamina(amount: number): void {
    this.stamina = Math.max(0, this.stamina - amount);
    if (this.stamina <= 0.5) {
      this.exhausted = true;
    }
  }

  public update(
    dt: number,
    input: PlayerMoveInput,
    world: WorldBuilder,
    model: ArticulatedHumanoid,
    audio: HUD_And_AudioManager,
    scene: THREE.Scene,
    onFallDamage: (dmg: number) => void,
    combatAnim: { attackTimer: number; heavyCharge: number; parryFlash: number },
  ): void {
    this.dodgeCooldown = Math.max(0, this.dodgeCooldown - dt);
    this.iFrames = Math.max(0, this.iFrames - dt);

    const { keys, bindings, gamepad } = input;
    const moveF =
      (keys[bindings.forward] ? 1 : 0) - (keys[bindings.backward] ? 1 : 0) - gamepad.moveZ;
    const moveR =
      (keys[bindings.right] ? 1 : 0) - (keys[bindings.left] ? 1 : 0) + gamepad.moveX;

    this.stealthed = Boolean(keys[bindings.crouch]) && !this.inWater;
    const wantsSprint = (Boolean(keys[bindings.sprint]) || gamepad.sprint) && !this.stealthed && !input.isBlocking && !input.isAimingBow;
    const hasMove = Math.abs(moveF) > 0.08 || Math.abs(moveR) > 0.08;

    this.sprinting =
      wantsSprint &&
      hasMove &&
      !input.overencumbered &&
      !this.exhausted &&
      this.stamina > 2 &&
      !this.inWater;

    // Stamina drain / recovery
    if (this.sprinting) {
      this.consumeStamina(16 * dt);
    } else if (this.climbingLadder) {
      if (hasMove) this.consumeStamina(10 * dt);
    } else if (!input.isBlocking) {
      const regenRate = this.exhausted ? 12 : this.inWater ? 10 : 22;
      this.stamina = Math.min(this.maxStamina, this.stamina + regenRate * dt);
      if (this.exhausted && this.stamina >= 32) {
        this.exhausted = false;
      }
    }

    // Camera-relative movement direction
    _forward.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    _right.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
    _moveDir.set(0, 0, 0).addScaledVector(_forward, moveF).addScaledVector(_right, moveR);
    if (_moveDir.lengthSq() > 1) _moveDir.normalize();

    // Check Ladder proximity
    let onLadder = false;
    for (const c of world.colliders) {
      if (!c.isLadder) continue;
      if (
        this.position.x >= c.minX - 0.5 &&
        this.position.x <= c.maxX + 0.5 &&
        this.position.z >= c.minZ - 0.6 &&
        this.position.z <= c.maxZ + 0.6 &&
        this.position.y >= c.minY - 0.5 &&
        this.position.y <= c.maxY + 0.2
      ) {
        onLadder = true;
        break;
      }
    }
    this.climbingLadder = onLadder && (Math.abs(moveF) > 0.1 || !this.grounded);

    // Ledge climb animation override
    if (this.ledgeClimbTimer > 0) {
      this.ledgeClimbTimer -= dt;
      this.position.y = THREE.MathUtils.lerp(this.position.y, this.ledgeTargetY, Math.min(1, dt * 12));
      this.position.addScaledVector(_forward, dt * 2.2);
      this.velocity.y = 0;
      this.grounded = true;
    } else if (this.climbingLadder) {
      this.velocity.y = moveF * 3.8;
      this.position.y += this.velocity.y * dt;
      this.highestAirY = this.position.y;
      const gY = world.groundHeightAt(this.position.x, this.position.z, this.position.y + 0.5);
      if (this.position.y < gY) this.position.y = gY;
    } else if (this.dodgeTimer > 0) {
      this.dodgeTimer -= dt;
      const rollDir = _moveDir.lengthSq() > 0.05 ? _moveDir : _forward;
      this.position.addScaledVector(rollDir, 9.2 * dt);
    } else {
      // Standard locomotion speed
      let speed = 4.6;
      if (this.sprinting) speed = 7.9;
      if (this.stealthed) speed = 2.6;
      if (input.isBlocking || input.isAimingBow) speed = 2.5;
      if (this.inWater) speed = 3.1;
      if (input.overencumbered) speed = Math.min(speed, 2.1);

      const nextX = this.position.x + _moveDir.x * speed * dt;
      const nextZ = this.position.z + _moveDir.z * speed * dt;

      // Wall & structure collision resolution + Ledge Climb check
      const resolved = this.resolveCollisions(nextX, nextZ, world);
      this.position.x = THREE.MathUtils.clamp(resolved.x, -125, 138);
      this.position.z = THREE.MathUtils.clamp(resolved.z, -205, 58);

      // Jump / Ledge Grab
      const wantsJump = Boolean(keys[bindings.jump]) || gamepad.jump;
      if (wantsJump && this.grounded && !this.inWater && !input.overencumbered) {
        if (!this.tryLedgeClimb(world)) {
          this.velocity.y = 7.6;
          this.grounded = false;
          this.highestAirY = this.position.y;
        }
      } else if (wantsJump && !this.grounded) {
        this.tryLedgeClimb(world);
      }

      // Gravity & Water buoyancy
      const groundY = world.groundHeightAt(this.position.x, this.position.z, this.position.y + 0.4);
      this.inWater = groundY < WATER_LEVEL - 0.55 && this.position.y <= WATER_LEVEL - 0.25;

      if (this.inWater) {
        const swimY = WATER_LEVEL - 0.85;
        this.velocity.y = (swimY - this.position.y) * 5.0;
        this.position.y += this.velocity.y * dt;
        this.grounded = false;
        this.highestAirY = this.position.y;
      } else {
        this.velocity.y -= 20.5 * dt;
        this.position.y += this.velocity.y * dt;

        if (this.position.y <= groundY) {
          if (!this.grounded) {
            const drop = this.highestAirY - groundY;
            if (drop > 6.5) {
              const dmg = Math.round((drop - 6.0) * 9.5);
              onFallDamage(dmg);
            }
          }
          this.position.y = groundY;
          this.velocity.y = 0;
          this.grounded = true;
          this.highestAirY = groundY;
        } else {
          this.grounded = false;
          this.highestAirY = Math.max(this.highestAirY, this.position.y);
        }
      }
    }

    // Rotate character smoothly toward movement or camera aim
    if (input.isAimingBow || input.isBlocking) {
      model.root.rotation.y = this.yaw + Math.PI;
    } else if (_moveDir.lengthSq() > 0.05) {
      const targetAngle = Math.atan2(_moveDir.x, _moveDir.z);
      let diff = targetAngle - model.root.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      model.root.rotation.y += diff * Math.min(1, dt * 12);
    }

    // Mud accumulation near shoreline / rain; washes away in water
    if (this.inWater) {
      this.mud = Math.max(0, this.mud - dt * 0.5);
    } else if (hasMove && (input.wetness > 0.2 || this.position.y < WATER_LEVEL + 0.6)) {
      this.mud = Math.min(1, this.mud + dt * 0.08);
    }

    // Footstep Foley audio
    if (hasMove && (this.grounded || this.inWater) && this.dodgeTimer <= 0) {
      const stepInterval = this.sprinting ? 0.3 : this.stealthed ? 0.58 : 0.44;
      this.stepTimer += dt;
      if (this.stepTimer >= stepInterval) {
        this.stepTimer = 0;
        const surface = this.detectSurface(world);
        audio.playFootstep(surface, this.sprinting);
      }
    }

    this.updateModelAnimation(dt, hasMove, input, model, combatAnim, scene);
  }

  private detectSurface(world: WorldBuilder): SurfaceType {
    if (this.inWater) return 'water';
    if (this.position.z < -125 && this.position.x < -15) return 'snow';
    for (const c of world.colliders) {
      if (
        this.position.x >= c.minX &&
        this.position.x <= c.maxX &&
        this.position.z >= c.minZ &&
        this.position.z <= c.maxZ &&
        Math.abs(this.position.y - c.maxY) < 0.25
      ) {
        return 'stone';
      }
    }
    if (this.position.x > 62 && this.position.z < -20) return 'stone';
    return 'grass';
  }

  private tryLedgeClimb(world: WorldBuilder): boolean {
    _forward.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    const checkX = this.position.x + _forward.x * 1.1;
    const checkZ = this.position.z + _forward.z * 1.1;
    for (const c of world.colliders) {
      if (!c.isClimbableLedge) continue;
      if (checkX >= c.minX - 0.5 && checkX <= c.maxX + 0.5 && checkZ >= c.minZ - 0.5 && checkZ <= c.maxZ + 0.5) {
        const diff = c.maxY - this.position.y;
        if (diff > 0.6 && diff < 2.65) {
          this.ledgeClimbTimer = 0.36;
          this.ledgeTargetY = c.maxY;
          this.consumeStamina(12);
          return true;
        }
      }
    }
    return false;
  }

  private resolveCollisions(nx: number, nz: number, world: WorldBuilder): { x: number; z: number } {
    let x = nx;
    let z = nz;
    const radius = 0.42;

    for (const c of world.colliders) {
      if (!c.isWall) continue;
      if (this.position.y >= c.maxY - 0.35 || this.position.y + 1.7 <= c.minY) continue;
      const closestX = THREE.MathUtils.clamp(x, c.minX, c.maxX);
      const closestZ = THREE.MathUtils.clamp(z, c.minZ, c.maxZ);
      const dx = x - closestX;
      const dz = z - closestZ;
      const distSq = dx * dx + dz * dz;
      if (distSq < radius * radius) {
        const dist = Math.sqrt(distSq) || 0.001;
        const overlap = radius - dist;
        x += (dx / dist) * overlap;
        z += (dz / dist) * overlap;
      }
    }
    return { x, z };
  }

  private updateModelAnimation(
    dt: number,
    hasMove: boolean,
    input: PlayerMoveInput,
    model: ArticulatedHumanoid,
    combatAnim: { attackTimer: number; heavyCharge: number; parryFlash: number },
    scene: THREE.Scene,
  ): void {
    model.root.position.copy(this.position);

    // Wetness & mud realism on materials
    if (model.leatherMat) {
      model.leatherMat.roughness = THREE.MathUtils.lerp(0.78, 0.26, input.wetness);
    }
    if (model.bootMat) {
      model.bootMat.color.setHex(0x2b2017).lerp(new THREE.Color(0x4b3822), this.mud);
    }

    // Crouch / Dodge posture
    if (this.dodgeTimer > 0) {
      model.torso.rotation.x = 0.95;
      model.torso.position.y = 0.65;
    } else if (this.stealthed) {
      model.torso.rotation.x = 0.36;
      model.torso.position.y = 0.68;
    } else {
      model.torso.rotation.x = this.sprinting ? 0.2 : 0.03;
      model.torso.position.y = 0.88;
    }

    // Limb gait cycle
    if (hasMove) {
      this.animPhase += dt * (this.sprinting ? 13 : 8);
      const swing = Math.sin(this.animPhase) * (this.sprinting ? 0.72 : 0.45);
      model.leftLeg.rotation.x = swing;
      model.rightLeg.rotation.x = -swing;
      if (combatAnim.attackTimer <= 0 && !input.isBlocking && !input.isAimingBow) {
        model.leftArm.rotation.x = -swing * 0.6;
        model.rightArm.rotation.x = swing * 0.6;
      }
    } else {
      model.leftLeg.rotation.x = THREE.MathUtils.lerp(model.leftLeg.rotation.x, 0, dt * 10);
      model.rightLeg.rotation.x = THREE.MathUtils.lerp(model.rightLeg.rotation.x, 0, dt * 10);
      if (combatAnim.attackTimer <= 0 && !input.isBlocking && !input.isAimingBow) {
        model.leftArm.rotation.x = THREE.MathUtils.lerp(model.leftArm.rotation.x, 0, dt * 8);
        model.rightArm.rotation.x = THREE.MathUtils.lerp(model.rightArm.rotation.x, 0, dt * 8);
      }
    }

    // Combat arm poses
    if (combatAnim.attackTimer > 0) {
      model.rightArm.rotation.x = -1.6 + Math.sin(combatAnim.attackTimer * 18) * 1.3;
      model.rightArm.rotation.z = -0.35;
    } else if (combatAnim.heavyCharge > 0.1) {
      model.rightArm.rotation.x = -2.1;
      model.rightArm.rotation.z = -0.45;
    } else {
      model.rightArm.rotation.z = 0;
    }

    if (input.isBlocking) {
      model.leftArm.rotation.x = -1.15;
      model.leftArm.rotation.y = 0.55;
    } else if (input.isAimingBow) {
      model.leftArm.rotation.x = -1.45;
      model.leftArm.rotation.y = 0;
      model.rightArm.rotation.x = -1.35;
    } else {
      model.leftArm.rotation.y = 0;
    }

    // Cold breath vapor in cold areas
    if (input.regionIsCold || this.bodyTemp < 35.4) {
      this.breathTimer -= dt;
      if (this.breathTimer <= 0) {
        this.breathTimer = this.exhausted ? 0.45 : 1.1;
        const puff = new THREE.Mesh(
          new THREE.SphereGeometry(0.08, 6, 6),
          new THREE.MeshBasicMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0.42 }),
        );
        puff.position.set(this.position.x, this.position.y + 1.68, this.position.z);
        scene.add(puff);
        this.breathParticles.push({
          mesh: puff,
          life: 0.9,
          vel: new THREE.Vector3((Math.random() - 0.5) * 0.25, 0.45, (Math.random() - 0.5) * 0.25),
        });
      }
    }

    for (let i = this.breathParticles.length - 1; i >= 0; i--) {
      const p = this.breathParticles[i];
      p.life -= dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      p.mesh.scale.addScalar(dt * 0.8);
      (p.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, p.life * 0.45);
      if (p.life <= 0) {
        scene.remove(p.mesh);
        p.mesh.geometry.dispose();
        (p.mesh.material as THREE.Material).dispose();
        this.breathParticles.splice(i, 1);
      }
    }
  }
}
