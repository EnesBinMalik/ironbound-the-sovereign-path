export type RegionId = 'green_valley' | 'misty_canyon' | 'dark_mines' | 'snow_citadel';

export type WeatherType = 'clear' | 'rain' | 'fog' | 'snowstorm';

export type ItemCategory = 'weapon' | 'shield' | 'bow' | 'thrown' | 'armor' | 'consumable' | 'material' | 'schematic';

export type EquipSlot = 'head' | 'chest' | 'gloves' | 'boots' | 'rightHand' | 'leftHand';

export interface ItemDefinition {
  id: string;
  name: string;
  description: string;
  category: ItemCategory;
  weight: number; // kg
  value: number; // Gümüş Akçe
  equipSlot?: EquipSlot;
  damage?: number;
  armor?: number;
  coldResist?: number; // °C protection
  maxDurability?: number;
  healHealth?: number;
  healStamina?: number;
  warmthBoost?: number;
  stackable: boolean;
  weaponType?: 'sword' | 'axe' | 'dagger' | 'greatsword';
}

export interface InventoryItem {
  instanceId: string;
  itemId: string;
  quantity: number;
  durability?: number;
  upgradedLevel?: number;
}

export interface CraftingRecipe {
  id: string;
  resultItemId: string;
  resultQuantity: number;
  station: 'campfire' | 'forge' | 'any';
  ingredients: { itemId: string; quantity: number }[];
  requiredSkillId?: string;
  requiredSchematicId?: string;
}

export type SkillBranch = 'combat' | 'crafting' | 'agility';

export interface SkillNode {
  id: string;
  name: string;
  description: string;
  branch: SkillBranch;
  cost: number;
  tier: 1 | 2 | 3 | 4;
  prerequisiteId?: string;
}

export type QuestStatus = 'locked' | 'active' | 'completed';

export interface QuestObjective {
  id: string;
  description: string;
  type: 'gather' | 'kill' | 'talk' | 'reach' | 'craft' | 'sharpen' | 'parry';
  targetId: string;
  requiredCount: number;
  currentCount: number;
}

export interface QuestDefinition {
  id: string;
  title: string;
  description: string;
  isMain: boolean;
  regionId: RegionId;
  waypoint: { x: number; z: number; label: string };
  objectives: QuestObjective[];
  rewardSilver: number;
  rewardMastery: number;
  rewardItems?: { itemId: string; quantity: number }[];
  nextQuestId?: string;
}

export interface DialogueChoice {
  label: string;
  nextNodeId?: string;
  effect?: {
    type: 'discount' | 'give_item' | 'start_quest' | 'advance_quest' | 'heal' | 'open_trade' | 'open_forge';
    value?: string | number;
  };
}

export interface DialogueNode {
  id: string;
  speaker: string;
  role: string;
  text: string;
  choices: DialogueChoice[];
}

export interface EnemySnapshot {
  id: string;
  name: string;
  archetype: 'bandit_shield' | 'bandit_archer' | 'bandit_scout' | 'wolf' | 'bear' | 'deer' | 'boss_1' | 'boss_2' | 'boss_3' | 'boss_4';
  regionId: RegionId;
  hp: number;
  maxHp: number;
  stamina: number;
  maxStamina: number;
  isBoss: boolean;
  bossPhase: 1 | 2;
  alive: boolean;
  x: number;
  y: number;
  z: number;
  state: 'idle' | 'patrol' | 'alert' | 'chase' | 'attack' | 'block' | 'staggered' | 'retreat' | 'flee';
}

export interface ResourceNodeSnapshot {
  id: string;
  type: 'iron_ore' | 'rare_steel' | 'oak_tree' | 'herb' | 'coal_vein' | 'chest';
  name: string;
  regionId: RegionId;
  x: number;
  y: number;
  z: number;
  remaining: number;
  storedItems?: InventoryItem[];
}

export interface KeyBindings {
  forward: string;
  backward: string;
  left: string;
  right: string;
  sprint: string;
  crouch: string;
  jump: string;
  dodge: string;
  interact: string;
  torch: string;
  sharpen: string;
  inventory: string;
  skills: string;
  quests: string;
  map: string;
}

export interface GameSettings {
  graphicsQuality: 'low' | 'medium' | 'high';
  resolutionScale: number; // 0.6 to 1.0
  fpsLimit: 60 | 144;
  mouseSensitivity: number; // 0.3 to 2.5
  masterVolume: number; // 0 to 1
  musicVolume: number; // 0 to 1
  sfxVolume: number; // 0 to 1
  keyBindings: KeyBindings;
}

export interface SaveGameData {
  version: string;
  savedAt: string;
  playTimeSeconds: number;
  regionId: RegionId;
  worldTimeHours: number; // 0..24
  weather: WeatherType;
  player: {
    x: number;
    y: number;
    z: number;
    yaw: number;
    hp: number;
    maxHp: number;
    stamina: number;
    maxStamina: number;
    bodyTemp: number; // 30..37.5
    wetness: number; // 0..1
    mud: number; // 0..1
    silver: number;
    masteryPoints: number;
    level: number;
    xp: number;
    torchLit: boolean;
    stealthed: boolean;
  };
  inventory: InventoryItem[];
  equipment: Partial<Record<EquipSlot, string>>; // instanceId
  quickSlots: (string | null)[]; // 4 itemIds
  chestStorage: InventoryItem[];
  unlockedSkills: string[];
  quests: Record<string, { status: QuestStatus; progress: Record<string, number> }>;
  activeQuestId: string;
  merchantDiscount: number; // 0 to 0.25
  defeatedBosses: string[];
  depletedResources: string[];
  storyCompleted: boolean;
}

export interface SaveSlotMetadata {
  slotIndex: number;
  empty: boolean;
  savedAt?: string;
  regionName?: string;
  level?: number;
  silver?: number;
  playTimeSeconds?: number;
  activeQuestTitle?: string;
}

export interface HUDState {
  phase: 'menu' | 'intro_cutscene' | 'playing' | 'paused' | 'dead' | 'ending_cutscene';
  hp: number;
  maxHp: number;
  stamina: number;
  maxStamina: number;
  exhausted: boolean;
  bodyTemp: number;
  wetness: number;
  mud: number;
  silver: number;
  masteryPoints: number;
  level: number;
  totalWeight: number;
  maxWeight: number;
  overencumbered: boolean;
  regionId: RegionId;
  regionName: string;
  worldTimeHours: number;
  weather: WeatherType;
  compassYaw: number; // degrees 0..360
  waypoints: { id: string; label: string; angleDeg: number; distance: number; isMain: boolean }[];
  activeQuestTitle: string;
  activeQuestObjective: string;
  weaponName: string;
  weaponDurability: number;
  weaponMaxDurability: number;
  arrowsCount: number;
  daggersCount: number;
  isAimingBow: boolean;
  isBlocking: boolean;
  parryFlash: boolean;
  torchLit: boolean;
  stealthed: boolean;
  inWater: boolean;
  nearCampfire: boolean;
  nearForge: boolean;
  interactionPrompt: string | null;
  activeBoss: { name: string; hp: number; maxHp: number; phase: 1 | 2 } | null;
  notifications: { id: number; text: string; tone: 'info' | 'warn' | 'success' }[];
  quickSlotItems: { itemId: string | null; name: string; quantity: number }[];
  pointerLocked: boolean;
  gamepadConnected: boolean;
  fps: number;
}
