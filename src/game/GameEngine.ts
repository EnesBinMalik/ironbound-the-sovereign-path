import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ActiveEnemy, CombatSystem_AI } from './CombatSystem_AI';
import { GameInstance_SaveSystem, REGION_NAMES } from './GameInstance_SaveSystem';
import { HUD_And_AudioManager } from './HUD_And_AudioManager';
import { Inventory_Crafting_Skills, ITEM_CATALOG } from './Inventory_Crafting_Skills';
import { PlayerMovement_Parkour } from './PlayerMovement_Parkour';
import { ArticulatedHumanoid, createHeroModel, createProceduralTextures, ProceduralTextureSet } from './ProceduralModels';
import { DIALOGUE_TREES, QUEST_CATALOG, Quest_Dialogue_World } from './Quest_Dialogue_World';
import { DialogueNode, GameSettings, HUDState, QuestDefinition, SaveGameData } from './types';
import { WorldBuilder } from './WorldBuilder';

export type ActiveModal =
  | null
  | 'inventory'
  | 'crafting'
  | 'forge'
  | 'skills'
  | 'quests'
  | 'map'
  | 'trade'
  | 'chest'
  | 'dialogue'
  | 'pause_settings';

export interface EngineCallbacks {
  onHUDUpdate: (hud: HUDState) => void;
  onModalChange: (modal: ActiveModal, dialogueNode?: DialogueNode) => void;
  onPhaseChange: (phase: HUDState['phase']) => void;
}

const _camTarget = new THREE.Vector3();
const _camGoal = new THREE.Vector3();

export class GameEngine {
  public saveSystem = new GameInstance_SaveSystem();
  public inventory = new Inventory_Crafting_Skills();
  public worldLogic = new Quest_Dialogue_World();
  public movement = new PlayerMovement_Parkour();
  public combat = new CombatSystem_AI();
  public worldBuilder = new WorldBuilder();
  public audio: HUD_And_AudioManager;

  private container: HTMLElement;
  private callbacks: EngineCallbacks;

  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private sunLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;
  private textures!: ProceduralTextureSet;
  private heroModel!: ArticulatedHumanoid;

  private precipPoints!: THREE.Points;
  private precipGeo!: THREE.BufferGeometry;

  private isSoftwareGl = false;
  private frameId = 0;
  private disposed = false;
  private clock = new THREE.Clock();
  private hudSyncTimer = 0;
  private fpsAccum = 0;
  private fpsFrames = 0;
  private currentFps = 60;

  public phase: HUDState['phase'] = 'menu';
  public activeModal: ActiveModal = null;
  public currentDialogueNpcId: string | null = null;
  public currentDialogueNodeId: string = 'root';

  private keys: Record<string, boolean> = {};
  private pointerLocked = false;
  private mouseDownTime = 0;
  private isMouseDownLeft = false;
  private torchLit = false;
  private playTimeSeconds = 0;
  private level = 1;
  private xp = 0;
  private depletedResources: Set<string> = new Set();
  private notifications: { id: number; text: string; tone: 'info' | 'warn' | 'success'; ttl: number }[] = [];
  private notifSeq = 1;
  private cutsceneTimer = 0;
  private coldDamageTick = 0;

  constructor(container: HTMLElement, callbacks: EngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.audio = new HUD_And_AudioManager(this.saveSystem.getSettings());
    this.initThree();
    this.bindInput();
    this.startLoop();
  }

  private initThree(): void {
    this.isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const settings = this.saveSystem.getSettings();
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl && settings.graphicsQuality !== 'low',
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.applyGraphicsSettings(settings);

    this.renderer.setSize(this.container.clientWidth || window.innerWidth, this.container.clientHeight || window.innerHeight);
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x16202e);
    this.scene.fog = new THREE.FogExp2(0x16202e, 0.011);

    // Mandatory studio environment reflection
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(62, w / h, 0.1, 380);

    // 3-Point Outdoor Lighting Rig (1 shadow caster)
    this.hemiLight = new THREE.HemisphereLight(0x8bb4d9, 0x3b2f24, 0.65);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xffe8c2, 1.45);
    this.sunLight.position.set(35, 55, 25);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.width = settings.graphicsQuality === 'high' ? 2048 : 1024;
    this.sunLight.shadow.mapSize.height = settings.graphicsQuality === 'high' ? 2048 : 1024;
    this.sunLight.shadow.camera.near = 1;
    this.sunLight.shadow.camera.far = 160;
    const d = 48;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.02;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createProceduralTextures(maxAniso);

    this.rebuildWorldScene();
    this.buildPrecipitation();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    window.addEventListener('resize', this.handleResize);
    this.renderer.domElement.addEventListener('webglcontextlost', (e) => e.preventDefault());
  }

  private rebuildWorldScene(): void {
    // Clear existing non-light meshes before rebuilding
    for (let i = this.scene.children.length - 1; i >= 0; i--) {
      const obj = this.scene.children[i];
      if (obj === this.sunLight || obj === this.sunLight.target || obj === this.hemiLight || obj === this.precipPoints) continue;
      this.scene.remove(obj);
    }

    this.worldBuilder.buildWorld(this.scene, this.textures, this.depletedResources);
    this.heroModel = createHeroModel(this.textures);
    this.heroModel.root.position.copy(this.movement.position);
    this.scene.add(this.heroModel.root);
    this.syncEquippedVisuals();

    this.combat.spawnWorldEntities(this.scene, this.textures, this.worldBuilder, this.worldLogic.defeatedBosses);
  }

  private buildPrecipitation(): void {
    const count = 900;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 44;
      positions[i * 3 + 1] = Math.random() * 22;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 44;
    }
    this.precipGeo = new THREE.BufferGeometry();
    this.precipGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xdbeafe,
      size: 0.16,
      transparent: true,
      opacity: 0.65,
    });
    this.precipPoints = new THREE.Points(this.precipGeo, mat);
    this.precipPoints.visible = false;
    this.precipPoints.frustumCulled = false;
    this.scene.add(this.precipPoints);
  }

  public applyGraphicsSettings(settings: GameSettings): void {
    const basePr = this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2);
    this.renderer.setPixelRatio(basePr * settings.resolutionScale);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl && settings.graphicsQuality !== 'low';
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.audio.updateSettings(settings);
  }

  private handleResize = (): void => {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private bindInput(): void {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('mousemove', this.onMouseMove);
    window.addEventListener('mousedown', this.onMouseDown);
    window.addEventListener('mouseup', this.onMouseUp);
    window.addEventListener('contextmenu', this.onContextMenu);
    document.addEventListener('pointerlockchange', this.onPointerLockChange);
  }

  private onPointerLockChange = (): void => {
    this.pointerLocked = document.pointerLockElement === this.renderer.domElement;
    this.pushHUD();
  };

  private onContextMenu = (e: MouseEvent): void => {
    if (this.phase === 'playing') e.preventDefault();
  };

  public requestPointerLock(): void {
    if (this.phase === 'playing' && !this.activeModal && document.pointerLockElement !== this.renderer.domElement) {
      try {
        this.renderer.domElement.requestPointerLock();
      } catch {
        // Fallback when pointer lock is blocked in iframe
      }
    }
  }

  private onKeyDown = (e: KeyboardEvent): void => {
    this.keys[e.code] = true;
    this.audio.unlockAudio();

    if (this.phase === 'intro_cutscene' && (e.code === 'Space' || e.code === 'Escape')) {
      this.finishIntroCutscene();
      return;
    }

    if (this.phase !== 'playing') return;

    const b = this.saveSystem.getSettings().keyBindings;

    if (e.code === 'Escape') {
      if (this.activeModal) {
        this.setModal(null);
      } else {
        this.setPhase('paused');
        if (document.pointerLockElement) document.exitPointerLock();
      }
      return;
    }

    if (e.code === b.inventory) {
      e.preventDefault();
      this.toggleModal('inventory');
      return;
    }
    if (e.code === b.skills) {
      this.toggleModal('skills');
      return;
    }
    if (e.code === b.quests) {
      this.toggleModal('quests');
      return;
    }
    if (e.code === b.map) {
      this.toggleModal('map');
      return;
    }

    if (this.activeModal) return;

    if (e.code === b.dodge) {
      this.movement.triggerDodge(this.inventory.unlockedSkills.has('agility_dodge'));
    } else if (e.code === b.torch) {
      this.torchLit = !this.torchLit;
      this.pushNotification(this.torchLit ? 'Meşale yakıldı.' : 'Meşale söndürüldü.', 'info');
    } else if (e.code === b.sharpen) {
      this.trySharpenAction();
    } else if (e.code === 'KeyQ') {
      const switched = this.inventory.toggleLeftHandBowOrShield();
      if (switched) {
        this.syncEquippedVisuals();
        this.pushNotification(`Sol El: ${switched}`, 'info');
      }
    } else if (e.code === 'KeyG') {
      if (!this.combat.fireArrowOrDagger(true, this.movement, this.inventory, this.scene, this.audio)) {
        this.pushNotification('Fırlatma hançeri kalmadı!', 'warn');
      }
    } else if (e.code === b.interact) {
      this.tryInteract();
    } else if (e.code === 'Digit1' || e.code === 'Digit2' || e.code === 'Digit3' || e.code === 'Digit4') {
      const slot = Number(e.code.replace('Digit', '')) - 1;
      this.useQuickSlot(slot);
    }
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keys[e.code] = false;
  };

  private onMouseMove = (e: MouseEvent): void => {
    if (this.phase !== 'playing' || this.activeModal) return;
    if (!this.pointerLocked && (e.buttons & 1) === 0 && (e.buttons & 2) === 0) return;
    const sens = this.saveSystem.getSettings().mouseSensitivity * 0.0024;
    this.movement.yaw -= e.movementX * sens;
    this.movement.pitch = THREE.MathUtils.clamp(this.movement.pitch + e.movementY * sens, -0.35, 0.85);
  };

  private onMouseDown = (e: MouseEvent): void => {
    this.audio.unlockAudio();
    if (this.phase !== 'playing' || this.activeModal) return;

    if (e.target === this.renderer.domElement && !this.pointerLocked) {
      this.requestPointerLock();
    }

    if (e.button === 0) {
      this.isMouseDownLeft = true;
      this.mouseDownTime = performance.now();
    } else if (e.button === 2) {
      if (this.inventory.hasBowEquipped()) {
        this.combat.isAimingBow = true;
      } else if (this.inventory.hasShieldEquipped()) {
        this.combat.isBlocking = true;
        this.combat.blockRaiseTimer = 0;
      }
    }
  };

  private onMouseUp = (e: MouseEvent): void => {
    if (e.button === 0 && this.isMouseDownLeft) {
      this.isMouseDownLeft = false;
      if (this.phase === 'playing' && !this.activeModal) {
        if (this.combat.isAimingBow) {
          if (!this.combat.fireArrowOrDagger(false, this.movement, this.inventory, this.scene, this.audio)) {
            this.pushNotification('Ok kalmadı!', 'warn');
          }
        } else {
          const heldSec = (performance.now() - this.mouseDownTime) / 1000;
          const isHeavy = heldSec >= 0.32;
          this.combat.performMeleeAttack(
            isHeavy,
            this.movement,
            this.inventory,
            this.worldBuilder,
            this.scene,
            this.audio,
            (enemy, dmg, wasRiposte, wasKill) => this.handleEnemyHit(enemy, dmg, wasRiposte, wasKill),
          );
        }
      }
    } else if (e.button === 2) {
      this.combat.isBlocking = false;
      this.combat.isAimingBow = false;
    }
  };

  private handleEnemyHit(enemy: ActiveEnemy, dmg: number, wasRiposte: boolean, wasKill: boolean): void {
    if (wasRiposte) {
      this.pushNotification(`Kusursuz Riposte! ${dmg} Kritik Hasar`, 'success');
    }
    if (wasKill) {
      this.onEnemyKilled(enemy, false);
    }
  }

  private onEnemyKilled(enemy: ActiveEnemy, headshot: boolean): void {
    this.xp += enemy.snapshot.isBoss ? 120 : 35;
    if (this.xp >= this.level * 100) {
      this.xp -= this.level * 100;
      this.level += 1;
      this.inventory.masteryPoints += 1;
      this.movement.maxHp += 10;
      this.movement.hp = this.movement.maxHp;
      this.pushNotification(`Seviye ${this.level}! +1 Ustalık Puanı kazanıldı.`, 'success');
    }

    // Loot drops
    if (enemy.snapshot.archetype === 'wolf' || enemy.snapshot.archetype === 'bear' || enemy.snapshot.archetype === 'deer') {
      this.inventory.addItem('animal_hide', enemy.snapshot.archetype === 'bear' ? 2 : 1);
      this.worldLogic.recordProgress('gather', 'animal_hide', 1);
      this.pushNotification('Avdan Kalın Hayvan Derisi elde edildi.', 'info');
    } else {
      const silverGain = enemy.snapshot.isBoss ? 85 : 18;
      this.inventory.silver += silverGain;
      this.pushNotification(
        `${enemy.snapshot.name} yenildi${headshot ? ' (Kafadan Vuruş!)' : ''}! +${silverGain} Gümüş Akçe`,
        'success',
      );
    }

    if (enemy.snapshot.isBoss) {
      this.worldLogic.defeatedBosses.add(enemy.snapshot.id);
      this.inventory.masteryPoints += 1;
    }

    const res = this.worldLogic.recordProgress('kill', enemy.snapshot.archetype, 1);
    this.handleQuestCompletions(res.completedQuests);
  }

  private handleQuestCompletions(completed: QuestDefinition[]): void {
    for (const q of completed) {
      this.inventory.silver += q.rewardSilver;
      this.inventory.masteryPoints += q.rewardMastery;
      if (q.rewardItems) {
        for (const r of q.rewardItems) {
          this.inventory.addItem(r.itemId, r.quantity);
        }
      }
      this.pushNotification(
        `Görev Tamamlandı: ${q.title} (+${q.rewardSilver} Akçe, +${q.rewardMastery} Ustalık Puanı)`,
        'success',
      );
      if (q.id === 'q_main_citadel_boss') {
        this.worldLogic.storyCompleted = true;
        this.setPhase('ending_cutscene');
        if (document.pointerLockElement) document.exitPointerLock();
      }
    }
  }

  public useQuickSlot(slotIndex: number): void {
    const itemId = this.inventory.quickSlots[slotIndex];
    if (!itemId) return;
    if (itemId === 'throwing_dagger') {
      this.combat.fireArrowOrDagger(true, this.movement, this.inventory, this.scene, this.audio);
      return;
    }
    this.consumeItemById(itemId);
  }

  public consumeItemById(itemId: string): boolean {
    if (this.inventory.getItemCount(itemId) < 1) {
      this.pushNotification(`${ITEM_CATALOG[itemId]?.name ?? 'Eşya'} kalmadı.`, 'warn');
      return false;
    }
    const def = ITEM_CATALOG[itemId];
    if (!def) return false;

    if (itemId === 'whetstone') {
      const res = this.inventory.sharpenEquippedWeapon(true);
      this.pushNotification(res.message, res.ok ? 'success' : 'warn');
      if (res.ok) {
        this.audio.playCraftOrSharpen(true);
        const qRes = this.worldLogic.recordProgress('sharpen', 'any', 1);
        this.handleQuestCompletions(qRes.completedQuests);
      }
      return res.ok;
    }

    const alchMult = this.inventory.unlockedSkills.has('craft_alchemist') ? 1.4 : 1.0;
    this.inventory.removeItem(itemId, 1);
    if (def.healHealth) {
      this.movement.hp = Math.min(this.movement.maxHp, this.movement.hp + Math.round(def.healHealth * alchMult));
    }
    if (def.healStamina) {
      this.movement.stamina = Math.min(
        this.movement.maxStamina,
        this.movement.stamina + Math.round(def.healStamina * alchMult),
      );
      this.movement.exhausted = false;
    }
    if (def.warmthBoost) {
      this.movement.bodyTemp = Math.min(37.1, this.movement.bodyTemp + def.warmthBoost);
    }
    this.pushNotification(`${def.name} kullanıldı.`, 'info');
    return true;
  }

  private trySharpenAction(): void {
    const { nearCampfire, nearForge } = this.checkStationsProximity();
    const res = this.inventory.sharpenEquippedWeapon(!(nearCampfire || nearForge));
    this.pushNotification(res.message, res.ok ? 'success' : 'warn');
    if (res.ok) {
      this.audio.playCraftOrSharpen(true);
      const qRes = this.worldLogic.recordProgress('sharpen', 'any', 1);
      this.handleQuestCompletions(qRes.completedQuests);
    }
  }

  public checkStationsProximity(): { nearCampfire: boolean; nearForge: boolean } {
    const px = this.movement.position.x;
    const pz = this.movement.position.z;
    let nearCampfire = false;
    let nearForge = false;
    for (const i of this.worldBuilder.interactives) {
      const d = Math.hypot(i.x - px, i.z - pz);
      if (i.type === 'campfire' && d < 4.5) nearCampfire = true;
      if (i.type === 'forge' && d < 4.5) nearForge = true;
    }
    return { nearCampfire, nearForge };
  }

  private tryInteract(): void {
    const px = this.movement.position.x;
    const pz = this.movement.position.z;

    // 1. Check NPCs
    for (const npc of this.worldBuilder.npcs) {
      if (Math.hypot(npc.x - px, npc.z - pz) < 3.6) {
        this.currentDialogueNpcId = npc.id;
        this.currentDialogueNodeId = 'root';
        const qRes = this.worldLogic.recordProgress('talk', npc.id, 1);
        this.handleQuestCompletions(qRes.completedQuests);
        this.setModal('dialogue', DIALOGUE_TREES[npc.id]?.root);
        return;
      }
    }

    // 2. Check Interactive Stations (Campfire, Forge, Chest)
    for (const st of this.worldBuilder.interactives) {
      if (Math.hypot(st.x - px, st.z - pz) < 3.8) {
        if (st.type === 'campfire') {
          this.setModal('crafting');
        } else if (st.type === 'forge') {
          this.setModal('forge');
        } else if (st.type === 'chest') {
          this.setModal('chest');
        }
        return;
      }
    }

    // 3. Check Resource Nodes
    for (let i = this.worldBuilder.resources.length - 1; i >= 0; i--) {
      const r = this.worldBuilder.resources[i];
      if (Math.hypot(r.snapshot.x - px, r.snapshot.z - pz) < 3.4) {
        const yieldBonus = this.inventory.unlockedSkills.has('craft_mineral_sense') ? 2 : 1;
        const itemMap: Record<string, string> = {
          iron_ore: 'iron_ore',
          rare_steel: 'rare_steel_ore',
          oak_tree: 'oak_wood',
          herb: 'healing_herb',
          coal_vein: 'coal',
        };
        const itemId = itemMap[r.snapshot.type] ?? 'iron_ore';
        this.inventory.addItem(itemId, yieldBonus);
        this.depletedResources.add(r.snapshot.id);
        this.scene.remove(r.mesh);
        this.worldBuilder.resources.splice(i, 1);
        this.audio.playCraftOrSharpen(false);
        this.pushNotification(`+${yieldBonus}x ${ITEM_CATALOG[itemId].name} toplandı.`, 'success');
        const qRes = this.worldLogic.recordProgress('gather', itemId, yieldBonus);
        this.handleQuestCompletions(qRes.completedQuests);
        return;
      }
    }
  }

  public selectDialogueChoice(choiceIndex: number): void {
    if (!this.currentDialogueNpcId) return;
    const tree = DIALOGUE_TREES[this.currentDialogueNpcId];
    const node = tree?.[this.currentDialogueNodeId];
    const choice = node?.choices[choiceIndex];
    if (!choice) return;

    if (choice.effect) {
      switch (choice.effect.type) {
        case 'open_forge':
          this.setModal('forge');
          return;
        case 'open_trade':
          this.setModal('trade');
          return;
        case 'discount': {
          const val = Number(choice.effect.value ?? 0.15);
          this.inventory.merchantDiscount = Math.max(this.inventory.merchantDiscount, val);
          this.pushNotification(`Tüccar Selim'den %${Math.round(val * 100)} indirim kazanıldı!`, 'success');
          break;
        }
        case 'start_quest': {
          const qId = String(choice.effect.value ?? '');
          if (this.worldLogic.startQuest(qId)) {
            this.pushNotification('Yeni Yan Görev eklendi!', 'success');
          }
          break;
        }
        case 'give_item': {
          const id = String(choice.effect.value ?? 'whetstone');
          this.inventory.addItem(id, 1);
          this.pushNotification(`${ITEM_CATALOG[id].name} alındı.`, 'info');
          break;
        }
        case 'heal': {
          this.movement.hp = this.movement.maxHp;
          this.movement.stamina = this.movement.maxStamina;
          this.movement.bodyTemp = 36.8;
          this.pushNotification('Yaralar sarıldı ve ısındınız.', 'success');
          break;
        }
      }
    }

    if (choice.nextNodeId && tree[choice.nextNodeId]) {
      this.currentDialogueNodeId = choice.nextNodeId;
      this.callbacks.onModalChange('dialogue', tree[choice.nextNodeId]);
    } else {
      this.setModal(null);
    }
  }

  public craftRecipe(recipeId: string): void {
    const { nearCampfire, nearForge } = this.checkStationsProximity();
    const res = this.inventory.craft(recipeId, nearCampfire, nearForge);
    this.pushNotification(res.message, res.ok ? 'success' : 'warn');
    if (res.ok) {
      this.audio.playCraftOrSharpen(false);
      const resultId = res.message.includes('Şifalı Ot Özütü') ? 'healing_potion' : 'any';
      const qRes = this.worldLogic.recordProgress('craft', resultId, 1);
      this.handleQuestCompletions(qRes.completedQuests);
    }
  }

  public syncEquippedVisuals(): void {
    if (!this.heroModel) return;
    this.heroModel.shieldMesh.visible = this.inventory.hasShieldEquipped();
    this.heroModel.bowMesh.visible = this.inventory.hasBowEquipped();
    this.heroModel.weaponMesh.visible = Boolean(this.inventory.getEquippedInstance('rightHand'));
  }

  public toggleModal(modal: ActiveModal): void {
    if (this.activeModal === modal) {
      this.setModal(null);
    } else {
      this.setModal(modal);
    }
  }

  public setModal(modal: ActiveModal, dialogueNode?: DialogueNode): void {
    this.activeModal = modal;
    if (modal && document.pointerLockElement) {
      document.exitPointerLock();
    }
    this.callbacks.onModalChange(modal, dialogueNode);
    this.pushHUD();
  }

  public setPhase(next: HUDState['phase']): void {
    this.phase = next;
    this.callbacks.onPhaseChange(next);
    if (next === 'menu') this.audio.setMusicMood('menu');
    if (next === 'ending_cutscene') {
      this.cutsceneTimer = 0;
      this.audio.setMusicMood('victory');
    }
    this.pushHUD();
  }

  public startNewGame(): void {
    this.audio.unlockAudio();
    this.inventory.initStarterLoadout();
    this.worldLogic.resetWorld();
    this.depletedResources.clear();
    this.movement = new PlayerMovement_Parkour();
    this.movement.position.set(0, 0.25, 4);
    this.playTimeSeconds = 0;
    this.level = 1;
    this.xp = 0;
    this.torchLit = false;
    this.rebuildWorldScene();
    this.cutsceneTimer = 0;
    this.setModal(null);
    this.setPhase('intro_cutscene');
    this.audio.setMusicMood('explore');
  }

  public finishIntroCutscene(): void {
    this.setPhase('playing');
    this.pushNotification('İlk Kıvılcım: Demirci Ustası Hasan ile konuş (E).', 'info');
    this.requestPointerLock();
  }

  public exportSaveSnapshot(): SaveGameData {
    return {
      version: '1.0.0',
      savedAt: new Date().toLocaleString('tr-TR'),
      playTimeSeconds: Math.round(this.playTimeSeconds),
      regionId: this.worldLogic.currentRegion,
      worldTimeHours: this.worldLogic.worldTimeHours,
      weather: this.worldLogic.weather,
      player: {
        x: this.movement.position.x,
        y: this.movement.position.y,
        z: this.movement.position.z,
        yaw: this.movement.yaw,
        hp: this.movement.hp,
        maxHp: this.movement.maxHp,
        stamina: this.movement.stamina,
        maxStamina: this.movement.maxStamina,
        bodyTemp: this.movement.bodyTemp,
        wetness: this.movement.wetness,
        mud: this.movement.mud,
        silver: this.inventory.silver,
        masteryPoints: this.inventory.masteryPoints,
        level: this.level,
        xp: this.xp,
        torchLit: this.torchLit,
        stealthed: this.movement.stealthed,
      },
      inventory: structuredClone(this.inventory.items),
      equipment: { ...this.inventory.equipment },
      quickSlots: [...this.inventory.quickSlots],
      chestStorage: structuredClone(this.inventory.chestStorage),
      unlockedSkills: Array.from(this.inventory.unlockedSkills),
      quests: structuredClone(this.worldLogic.quests),
      activeQuestId: this.worldLogic.activeQuestId,
      merchantDiscount: this.inventory.merchantDiscount,
      defeatedBosses: Array.from(this.worldLogic.defeatedBosses),
      depletedResources: Array.from(this.depletedResources),
      storyCompleted: this.worldLogic.storyCompleted,
    };
  }

  public loadFromSaveData(data: SaveGameData): void {
    this.audio.unlockAudio();
    this.playTimeSeconds = data.playTimeSeconds ?? 0;
    this.worldLogic.currentRegion = data.regionId;
    this.worldLogic.worldTimeHours = data.worldTimeHours;
    this.worldLogic.weather = data.weather;
    this.worldLogic.quests = structuredClone(data.quests);
    this.worldLogic.activeQuestId = data.activeQuestId;
    this.worldLogic.defeatedBosses = new Set(data.defeatedBosses ?? []);
    this.worldLogic.storyCompleted = Boolean(data.storyCompleted);

    this.depletedResources = new Set(data.depletedResources ?? []);

    this.movement = new PlayerMovement_Parkour();
    this.movement.position.set(data.player.x, data.player.y, data.player.z);
    this.movement.yaw = data.player.yaw;
    this.movement.hp = data.player.hp;
    this.movement.maxHp = data.player.maxHp;
    this.movement.stamina = data.player.stamina;
    this.movement.maxStamina = data.player.maxStamina;
    this.movement.bodyTemp = data.player.bodyTemp;
    this.movement.wetness = data.player.wetness;
    this.movement.mud = data.player.mud;
    this.torchLit = data.player.torchLit;
    this.level = data.player.level ?? 1;
    this.xp = data.player.xp ?? 0;

    this.inventory.items = structuredClone(data.inventory);
    this.inventory.equipment = { ...data.equipment };
    this.inventory.quickSlots = [...data.quickSlots];
    this.inventory.chestStorage = structuredClone(data.chestStorage ?? []);
    this.inventory.unlockedSkills = new Set(data.unlockedSkills ?? []);
    this.inventory.silver = data.player.silver;
    this.inventory.masteryPoints = data.player.masteryPoints;
    this.inventory.merchantDiscount = data.merchantDiscount ?? 0;

    this.rebuildWorldScene();
    this.setModal(null);
    this.setPhase('playing');
    this.audio.setMusicMood('explore');
    this.pushNotification('Kayıt başarıyla yüklendi.', 'success');
  }

  public pushNotification(text: string, tone: 'info' | 'warn' | 'success'): void {
    this.notifications.push({ id: this.notifSeq++, text, tone, ttl: 4.2 });
    if (this.notifications.length > 4) this.notifications.shift();
  }

  private startLoop(): void {
    const tick = () => {
      if (this.disposed) return;
      const dt = Math.min(0.05, this.clock.getDelta());

      this.fpsAccum += dt;
      this.fpsFrames++;
      if (this.fpsAccum >= 0.5) {
        this.currentFps = Math.round(this.fpsFrames / this.fpsAccum);
        this.fpsAccum = 0;
        this.fpsFrames = 0;
      }

      this.update(dt);
      this.renderer.render(this.scene, this.camera);

      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    if (this.isSoftwareGl) {
      this.afterDraw(tick);
    } else {
      this.frameId = requestAnimationFrame(tick);
    }
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private update(dt: number): void {
    const elapsed = this.clock.elapsedTime;

    // Animate campfire flames & flicker
    for (const cf of this.worldBuilder.campfires) {
      const flicker = 0.88 + Math.sin(elapsed * 14 + cf.x) * 0.14;
      cf.flame.scale.set(flicker, 0.9 + Math.cos(elapsed * 18) * 0.18, flicker);
      cf.light.intensity = 4.2 + Math.sin(elapsed * 16 + cf.z) * 0.85;
    }

    // Torch visual on hero
    if (this.heroModel?.torchMesh && this.heroModel.torchLight) {
      this.heroModel.torchMesh.visible = this.torchLit;
      this.heroModel.torchLight.intensity = this.torchLit ? 3.5 + Math.sin(elapsed * 15) * 0.5 : 0;
    }

    // Notifications countdown
    for (let i = this.notifications.length - 1; i >= 0; i--) {
      this.notifications[i].ttl -= dt;
      if (this.notifications[i].ttl <= 0) this.notifications.splice(i, 1);
    }

    if (this.phase === 'menu') {
      // Live 3D Mountain Pass Campfire + Stone Fortress Diorama Camera
      const angle = elapsed * 0.11;
      this.camera.position.set(Math.sin(angle) * 14 + 1, 5.2, Math.cos(angle) * 14 - 3);
      this.camera.lookAt(-2, 2.2, -10);
      this.updateAtmosphere(dt);
      this.audio.update(dt, 0.35, true);
      return;
    }

    if (this.phase === 'intro_cutscene') {
      this.cutsceneTimer += dt;
      const t = Math.min(1, this.cutsceneTimer / 5.5);
      this.camera.position.set(
        THREE.MathUtils.lerp(-14, 0, t),
        THREE.MathUtils.lerp(11, 3.2, t),
        THREE.MathUtils.lerp(-24, 9.5, t),
      );
      this.camera.lookAt(0, 1.4, 0);
      if (this.cutsceneTimer >= 5.8) {
        this.finishIntroCutscene();
      }
      this.updateAtmosphere(dt);
      return;
    }

    if (this.phase === 'ending_cutscene') {
      this.cutsceneTimer += dt;
      const angle = elapsed * 0.18;
      this.camera.position.set(
        this.movement.position.x + Math.cos(angle) * 9,
        this.movement.position.y + 4.5,
        this.movement.position.z + Math.sin(angle) * 9,
      );
      this.camera.lookAt(this.movement.position.x, this.movement.position.y + 1.5, this.movement.position.z);
      this.audio.update(dt, 0.25, false);
      return;
    }

    if (this.phase === 'playing' && !this.activeModal) {
      this.playTimeSeconds += dt;
      const settings = this.saveSystem.getSettings();
      const gp = this.audio.pollGamepad();
      if (gp.connected) {
        this.movement.yaw -= gp.lookX * dt * 2.2;
        this.movement.pitch = THREE.MathUtils.clamp(this.movement.pitch + gp.lookY * dt * 1.6, -0.35, 0.85);
        if (gp.dodge) this.movement.triggerDodge(this.inventory.unlockedSkills.has('agility_dodge'));
        if (gp.block) {
          if (this.inventory.hasBowEquipped()) this.combat.isAimingBow = true;
          else if (this.inventory.hasShieldEquipped()) this.combat.isBlocking = true;
        }
        if (gp.attack && this.combat.attackTimer <= 0) {
          this.combat.performMeleeAttack(
            false,
            this.movement,
            this.inventory,
            this.worldBuilder,
            this.scene,
            this.audio,
            (e, d, r, k) => this.handleEnemyHit(e, d, r, k),
          );
        }
      }

      const { nearCampfire } = this.checkStationsProximity();
      const env = this.worldLogic.updateEnvironment(
        dt,
        this.movement.position.x,
        this.movement.position.z,
        nearCampfire,
        this.torchLit,
        this.inventory.getColdResistance(),
        this.movement.bodyTemp,
        this.movement.wetness,
      );
      this.movement.bodyTemp = env.bodyTemp;
      this.movement.wetness = env.wetness;

      // Region discovery quest check
      const reachRes = this.worldLogic.recordProgress('reach', env.region, 1);
      this.handleQuestCompletions(reachRes.completedQuests);

      // Hypothermia cold damage if freezing (< 33.5°C)
      if (this.movement.bodyTemp < 33.5) {
        this.coldDamageTick += dt;
        if (this.coldDamageTick >= 2.0) {
          this.coldDamageTick = 0;
          this.movement.hp = Math.max(0, this.movement.hp - 4);
          this.pushNotification('Dondurucu soğuk! Isınmak için kürk zırh giy veya ateş yakınına geç.', 'warn');
          if (this.movement.hp <= 0) this.setPhase('dead');
        }
      }

      const heldSec = this.isMouseDownLeft ? (performance.now() - this.mouseDownTime) / 1000 : 0;

      this.movement.update(
        dt,
        {
          keys: this.keys,
          bindings: settings.keyBindings,
          gamepad: gp,
          overencumbered: this.inventory.isOverencumbered(),
          isBlocking: this.combat.isBlocking,
          isAimingBow: this.combat.isAimingBow,
          dodgeDiscountSkill: this.inventory.unlockedSkills.has('agility_dodge'),
          silentStepSkill: this.inventory.unlockedSkills.has('agility_silent_step'),
          regionIsCold: env.region === 'snow_citadel' || env.ambientTemp < 4,
          wetness: this.movement.wetness,
        },
        this.worldBuilder,
        this.heroModel,
        this.audio,
        this.scene,
        (fallDmg) => {
          this.movement.hp = Math.max(0, this.movement.hp - fallDmg);
          this.pushNotification(`Yüksekten düşüş hasarı (-${fallDmg} Can)!`, 'warn');
          if (this.movement.hp <= 0) this.setPhase('dead');
        },
        {
          attackTimer: this.combat.attackTimer,
          heavyCharge: heldSec,
          parryFlash: this.combat.parryFlashTimer,
        },
      );

      const windStrength = this.worldLogic.weather === 'snowstorm' ? 1.8 : this.worldLogic.weather === 'rain' ? 0.9 : 0.25;
      const combatInfo = this.combat.update(
        dt,
        this.movement,
        this.inventory,
        this.worldBuilder,
        this.scene,
        this.audio,
        this.worldLogic.worldTimeHours,
        windStrength,
        (dmg, wasParried) => {
          if (wasParried) {
            this.pushNotification('KUSURSUZ SAVUŞTURMA (PARRY)! Riposte için saldır!', 'success');
            const qRes = this.worldLogic.recordProgress('parry', 'any', 1);
            this.handleQuestCompletions(qRes.completedQuests);
          } else {
            this.movement.hp = Math.max(0, this.movement.hp - dmg);
            if (this.movement.hp <= 0) {
              this.setPhase('dead');
              if (document.pointerLockElement) document.exitPointerLock();
            }
          }
        },
        (enemy, headshot) => this.onEnemyKilled(enemy, headshot),
      );

      this.audio.setMusicMood(combatInfo.activeBoss ? 'boss' : combatInfo.inCombat ? 'combat' : 'explore');
      this.audio.update(dt, windStrength * 0.5, nearCampfire);

      // Update Third-Person Over-Shoulder Camera with smooth damping
      const camDist = this.combat.isAimingBow ? 2.6 : 4.9;
      const shoulderOffset = this.combat.isAimingBow ? 0.85 : 0.45;
      const cosP = Math.cos(this.movement.pitch);
      const sinP = Math.sin(this.movement.pitch);
      const sinY = Math.sin(this.movement.yaw);
      const cosY = Math.cos(this.movement.yaw);

      _camTarget.set(
        this.movement.position.x + cosY * shoulderOffset,
        this.movement.position.y + 1.55,
        this.movement.position.z - sinY * shoulderOffset,
      );
      _camGoal.set(
        _camTarget.x + sinY * cosP * camDist,
        Math.max(this.worldBuilder.groundHeightAt(_camTarget.x, _camTarget.z) + 0.6, _camTarget.y + sinP * camDist),
        _camTarget.z + cosY * cosP * camDist,
      );

      const camLambda = 1 - Math.exp(-14 * dt);
      this.camera.position.lerp(_camGoal, camLambda);
      this.camera.lookAt(_camTarget);

      // Keep directional shadow frustum centered on player
      this.sunLight.target.position.copy(this.movement.position);
      this.sunLight.position.set(
        this.movement.position.x + 35,
        this.movement.position.y + 52,
        this.movement.position.z + 25,
      );
    }

    this.updateAtmosphere(dt);

    this.hudSyncTimer += dt;
    if (this.hudSyncTimer >= 0.08) {
      this.hudSyncTimer = 0;
      this.pushHUD();
    }
  }

  private updateAtmosphere(dt: number): void {
    const h = this.worldLogic.worldTimeHours;
    // Day/night sky color & light intensity
    const sunElev = Math.sin(((h - 6) / 24) * Math.PI * 2);
    const dayFactor = THREE.MathUtils.clamp((sunElev + 0.25) / 1.1, 0.05, 1.0);

    const skyColor = new THREE.Color(0x090d16).lerp(
      this.worldLogic.currentRegion === 'snow_citadel'
        ? new THREE.Color(0x7c90a6)
        : this.worldLogic.currentRegion === 'dark_mines'
          ? new THREE.Color(0x111318)
          : new THREE.Color(0x6488a8),
      dayFactor,
    );

    if (h > 17.5 && h < 20.5) {
      skyColor.lerp(new THREE.Color(0x7c3a2d), 0.38); // Crimson sunset
    }

    (this.scene.background as THREE.Color).copy(skyColor);
    const fog = this.scene.fog as THREE.FogExp2;
    fog.color.copy(skyColor);
    fog.density =
      this.worldLogic.weather === 'fog'
        ? 0.024
        : this.worldLogic.weather === 'snowstorm'
          ? 0.022
          : this.worldLogic.currentRegion === 'dark_mines'
            ? 0.028
            : 0.0085;

    this.sunLight.intensity = this.worldLogic.currentRegion === 'dark_mines' ? 0.22 : 0.2 + dayFactor * 1.45;
    this.hemiLight.intensity = this.worldLogic.currentRegion === 'dark_mines' ? 0.22 : 0.24 + dayFactor * 0.52;

    // Weather particles
    const showPrecip = this.worldLogic.weather === 'rain' || this.worldLogic.weather === 'snowstorm';
    this.precipPoints.visible = showPrecip;
    if (showPrecip) {
      const mat = this.precipPoints.material as THREE.PointsMaterial;
      const isSnow = this.worldLogic.weather === 'snowstorm';
      mat.color.setHex(isSnow ? 0xf8fafc : 0x93c5fd);
      mat.size = isSnow ? 0.22 : 0.12;
      const posAttr = this.precipGeo.attributes.position as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      const fallSpeed = isSnow ? 5.5 : 18.0;
      const drift = isSnow ? 3.5 : 1.2;
      for (let i = 0; i < arr.length; i += 3) {
        arr[i] += drift * dt;
        arr[i + 1] -= fallSpeed * dt;
        if (arr[i + 1] < 0) {
          arr[i] = (Math.random() - 0.5) * 44;
          arr[i + 1] = 20;
          arr[i + 2] = (Math.random() - 0.5) * 44;
        }
      }
      posAttr.needsUpdate = true;
      this.precipPoints.position.set(this.movement.position.x, this.movement.position.y, this.movement.position.z);
    }
  }

  private getNearestInteractionPrompt(): string | null {
    const px = this.movement.position.x;
    const pz = this.movement.position.z;
    for (const npc of this.worldBuilder.npcs) {
      if (Math.hypot(npc.x - px, npc.z - pz) < 3.6) return `[E] Konuş: ${npc.name}`;
    }
    for (const st of this.worldBuilder.interactives) {
      if (Math.hypot(st.x - px, st.z - pz) < 3.8) return `[E] ${st.label}`;
    }
    for (const r of this.worldBuilder.resources) {
      if (Math.hypot(r.snapshot.x - px, r.snapshot.z - pz) < 3.4) return `[E] Topla: ${r.snapshot.name}`;
    }
    return null;
  }

  public pushHUD(): void {
    const { nearCampfire, nearForge } = this.checkStationsProximity();
    const weaponInst = this.inventory.getEquippedInstance('rightHand');
    const weaponDef = weaponInst ? ITEM_CATALOG[weaponInst.itemId] : null;
    const questSummary = this.worldLogic.getActiveQuestSummary();

    const activeBoss = this.combat.enemies.find(
      (e) =>
        e.snapshot.isBoss &&
        e.snapshot.alive &&
        Math.hypot(e.snapshot.x - this.movement.position.x, e.snapshot.z - this.movement.position.z) < 30,
    );

    // Compass waypoints
    const yawDeg = (((-this.movement.yaw * 180) / Math.PI) % 360 + 360) % 360;
    const waypoints: HUDState['waypoints'] = [];
    for (const q of QUEST_CATALOG) {
      const st = this.worldLogic.quests[q.id];
      if (!st || st.status !== 'active') continue;
      const dx = q.waypoint.x - this.movement.position.x;
      const dz = q.waypoint.z - this.movement.position.z;
      const dist = Math.round(Math.hypot(dx, dz));
      const worldAngle = (Math.atan2(dx, -dz) * 180) / Math.PI;
      waypoints.push({
        id: q.id,
        label: q.waypoint.label,
        angleDeg: ((worldAngle % 360) + 360) % 360,
        distance: dist,
        isMain: q.isMain,
      });
    }

    const hud: HUDState = {
      phase: this.phase,
      hp: Math.round(this.movement.hp),
      maxHp: this.movement.maxHp,
      stamina: Math.round(this.movement.stamina),
      maxStamina: this.movement.maxStamina,
      exhausted: this.movement.exhausted,
      bodyTemp: Math.round(this.movement.bodyTemp * 10) / 10,
      wetness: this.movement.wetness,
      mud: this.movement.mud,
      silver: this.inventory.silver,
      masteryPoints: this.inventory.masteryPoints,
      level: this.level,
      totalWeight: this.inventory.getTotalWeight(),
      maxWeight: this.inventory.getMaxWeightCapacity(),
      overencumbered: this.inventory.isOverencumbered(),
      regionId: this.worldLogic.currentRegion,
      regionName: REGION_NAMES[this.worldLogic.currentRegion],
      worldTimeHours: this.worldLogic.worldTimeHours,
      weather: this.worldLogic.weather,
      compassYaw: yawDeg,
      waypoints,
      activeQuestTitle: questSummary.title,
      activeQuestObjective: questSummary.objective,
      weaponName: weaponDef?.name ?? 'Yumruk',
      weaponDurability: weaponInst?.durability ?? 100,
      weaponMaxDurability: weaponDef?.maxDurability ?? 100,
      arrowsCount: this.inventory.getItemCount('arrow'),
      daggersCount: this.inventory.getItemCount('throwing_dagger'),
      isAimingBow: this.combat.isAimingBow,
      isBlocking: this.combat.isBlocking,
      parryFlash: this.combat.parryFlashTimer > 0,
      torchLit: this.torchLit,
      stealthed: this.movement.stealthed,
      inWater: this.movement.inWater,
      nearCampfire,
      nearForge,
      interactionPrompt: this.getNearestInteractionPrompt(),
      activeBoss: activeBoss
        ? {
            name: activeBoss.snapshot.name,
            hp: activeBoss.snapshot.hp,
            maxHp: activeBoss.snapshot.maxHp,
            phase: activeBoss.snapshot.bossPhase,
          }
        : null,
      notifications: this.notifications.map((n) => ({ id: n.id, text: n.text, tone: n.tone })),
      quickSlotItems: this.inventory.quickSlots.map((id) => ({
        itemId: id,
        name: id ? ITEM_CATALOG[id]?.name ?? '' : '',
        quantity: id ? this.inventory.getItemCount(id) : 0,
      })),
      pointerLocked: this.pointerLocked,
      gamepadConnected: this.audio.pollGamepad().connected,
      fps: this.currentFps,
    };

    this.callbacks.onHUDUpdate(hud);
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('mousemove', this.onMouseMove);
    window.removeEventListener('mousedown', this.onMouseDown);
    window.removeEventListener('mouseup', this.onMouseUp);
    window.removeEventListener('contextmenu', this.onContextMenu);
    document.removeEventListener('pointerlockchange', this.onPointerLockChange);
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
