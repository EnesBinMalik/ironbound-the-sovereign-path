import {
  CraftingRecipe,
  EquipSlot,
  InventoryItem,
  ItemDefinition,
  SkillNode,
} from './types';

export const ITEM_CATALOG: Record<string, ItemDefinition> = {
  // Weapons
  iron_sword: {
    id: 'iron_sword',
    name: 'Dövme Demir Kılıç',
    description: 'Dengeli ve güvenilir bir demir kılıç. Taşlara çarparsa körelebilir.',
    category: 'weapon',
    weight: 2.4,
    value: 65,
    equipSlot: 'rightHand',
    damage: 24,
    maxDurability: 100,
    stackable: false,
    weaponType: 'sword',
  },
  steel_longsword: {
    id: 'steel_longsword',
    name: 'Usta Çeliği Uzun Kılıç',
    description: 'Yüksek karbonlu çelikle dövülmüş, zırhlara karşı etkili uzun kılıç.',
    category: 'weapon',
    weight: 3.1,
    value: 190,
    equipSlot: 'rightHand',
    damage: 38,
    maxDurability: 130,
    stackable: false,
    weaponType: 'sword',
  },
  blacksmith_axe: {
    id: 'blacksmith_axe',
    name: 'Ağır Demirci Baltası',
    description: 'Ağır başlığıyla kalkanları ve ağır zırhları yaran savaş baltası.',
    category: 'weapon',
    weight: 4.2,
    value: 145,
    equipSlot: 'rightHand',
    damage: 42,
    maxDurability: 110,
    stackable: false,
    weaponType: 'axe',
  },
  sovereign_greatsword: {
    id: 'sovereign_greatsword',
    name: 'Hükümdar Çeliği Büyük Kılıç',
    description: 'Nadir maden çeliğinden dövülen, Kuzey Kalesi surlarını yarmaya layık kılıç.',
    category: 'weapon',
    weight: 4.8,
    value: 420,
    equipSlot: 'rightHand',
    damage: 56,
    maxDurability: 160,
    stackable: false,
    weaponType: 'greatsword',
  },
  // Shields & Bows
  oak_shield: {
    id: 'oak_shield',
    name: 'Demir Çemberli Meşe Kalkan',
    description: 'Darbeleri soğuran meşe gövdeli, savuşturma (Parry) için ideal kalkan.',
    category: 'shield',
    weight: 3.5,
    value: 55,
    equipSlot: 'leftHand',
    armor: 14,
    maxDurability: 120,
    stackable: false,
  },
  steel_tower_shield: {
    id: 'steel_tower_shield',
    name: 'Çelik Kule Kalkanı',
    description: 'Okları ve ağır gürz darbelerini sarsılmadan karşılayan dövme çelik kalkan.',
    category: 'shield',
    weight: 5.4,
    value: 175,
    equipSlot: 'leftHand',
    armor: 28,
    maxDurability: 160,
    stackable: false,
  },
  hunter_bow: {
    id: 'hunter_bow',
    name: 'Dişbudak Avcı Yayı',
    description: 'Rüzgar ve yerçekimi düşüşü hesaba katılarak gerilen esnek avcı yayı.',
    category: 'bow',
    weight: 1.6,
    value: 80,
    equipSlot: 'leftHand',
    damage: 28,
    maxDurability: 100,
    stackable: false,
  },
  steel_warbow: {
    id: 'steel_warbow',
    name: 'Çelik Kompozit Savaş Yayı',
    description: 'Yüksek ok hızıyla rüzgara direnen ve kalın zırhları delen savaş yayı.',
    category: 'bow',
    weight: 2.1,
    value: 210,
    equipSlot: 'leftHand',
    damage: 44,
    maxDurability: 125,
    stackable: false,
  },
  // Armor (Head, Chest, Gloves, Boots)
  leather_hood: {
    id: 'leather_hood',
    name: 'Yağlanmış Deri Başlık',
    description: 'Yağmura dayanıklı sertleştirilmiş deri başlık.',
    category: 'armor',
    weight: 1.1,
    value: 45,
    equipSlot: 'head',
    armor: 6,
    coldResist: 1.0,
    stackable: false,
  },
  iron_helm: {
    id: 'iron_helm',
    name: 'Dövme Demir Miğfer',
    description: 'Kafadan gelen ok ve darbelere karşı tam koruma sağlayan açık miğfer.',
    category: 'armor',
    weight: 2.3,
    value: 120,
    equipSlot: 'head',
    armor: 14,
    coldResist: 1.2,
    stackable: false,
  },
  leather_armor: {
    id: 'leather_armor',
    name: 'Dövme Çelik Destekli Deri Zırh',
    description: 'Enes Öztürk’ün başlangıç zırhı; esnek hareket ve orta düzey koruma sunar.',
    category: 'armor',
    weight: 5.2,
    value: 95,
    equipSlot: 'chest',
    armor: 14,
    coldResist: 1.8,
    stackable: false,
  },
  fur_cloak_armor: {
    id: 'fur_cloak_armor',
    name: 'Kalın Kurt Kürkü Dağ Zırhı',
    description: 'Karlı Zirve fırtınalarında vücut ısısını koruyan, çelikle güçlendirilmiş kürk zırh.',
    category: 'armor',
    weight: 6.4,
    value: 240,
    equipSlot: 'chest',
    armor: 22,
    coldResist: 5.5,
    stackable: false,
  },
  steel_plate_armor: {
    id: 'steel_plate_armor',
    name: 'Kuzey Çeliği Göğüs Zırhı',
    description: 'Ağır darbelere karşı üstün koruma sağlayan tam dövme çelik gövde zırhı.',
    category: 'armor',
    weight: 9.0,
    value: 310,
    equipSlot: 'chest',
    armor: 34,
    coldResist: 3.0,
    stackable: false,
  },
  leather_gloves: {
    id: 'leather_gloves',
    name: 'Zanaatkâr Deri Eldiveni',
    description: 'Kabza tutuşunu güçlendiren kalın dikişli eldivenler.',
    category: 'armor',
    weight: 0.6,
    value: 35,
    equipSlot: 'gloves',
    armor: 5,
    coldResist: 1.0,
    stackable: false,
  },
  steel_gauntlets: {
    id: 'steel_gauntlets',
    name: 'Çelik Zırh Eldivenleri',
    description: 'Eklem plakalı demirci işi savaş eldivenleri.',
    category: 'armor',
    weight: 1.5,
    value: 110,
    equipSlot: 'gloves',
    armor: 12,
    coldResist: 1.2,
    stackable: false,
  },
  mud_boots: {
    id: 'mud_boots',
    name: 'Çivili Yolcu Çizmeleri',
    description: 'Çamurlu yamaçlarda ve ıslak taşlarda tutuş sağlayan sağlam çizmeler.',
    category: 'armor',
    weight: 1.4,
    value: 45,
    equipSlot: 'boots',
    armor: 6,
    coldResist: 1.2,
    stackable: false,
  },
  fur_boots: {
    id: 'fur_boots',
    name: 'Kürklü Dağ Çizmeleri',
    description: 'Kar fırtınasında ayakları donmaktan koruyan yalıtımlı çizmeler.',
    category: 'armor',
    weight: 1.9,
    value: 130,
    equipSlot: 'boots',
    armor: 10,
    coldResist: 2.5,
    stackable: false,
  },
  // Consumables & Ammo
  healing_potion: {
    id: 'healing_potion',
    name: 'Şifalı Ot Özütü',
    description: 'Yaraları hızla kapatan kaynatılmış şifalı bitki iksiri (+45 Can).',
    category: 'consumable',
    weight: 0.3,
    value: 28,
    healHealth: 45,
    stackable: true,
  },
  stamina_tonic: {
    id: 'stamina_tonic',
    name: 'Dağ Kekiği Kondisyon İksiri',
    description: 'Yorgunluğu giderir ve kondisyonu anında yeniler (+65 Kondisyon).',
    category: 'consumable',
    weight: 0.3,
    value: 25,
    healStamina: 65,
    stackable: true,
  },
  warm_tea: {
    id: 'warm_tea',
    name: 'Sıcak Zencefil ve Çam Çayı',
    description: 'Soğuk fırtınalarda vücut ısısını +3.5°C yükseltir.',
    category: 'consumable',
    weight: 0.25,
    value: 22,
    warmthBoost: 3.5,
    healStamina: 20,
    stackable: true,
  },
  whetstone: {
    id: 'whetstone',
    name: 'Taşınabilir Bileği Taşı',
    description: 'Kılıç ve baltaların keskinliğini sahada +40 dayanıklılık yeniler.',
    category: 'consumable',
    weight: 0.5,
    value: 20,
    stackable: true,
  },
  arrow: {
    id: 'arrow',
    name: 'Demir Uçlu Meşe Ok',
    description: 'Avcı ve savaş yaylarıyla kullanılan dengeli ok.',
    category: 'material',
    weight: 0.08,
    value: 3,
    stackable: true,
  },
  throwing_dagger: {
    id: 'throwing_dagger',
    name: 'Fırlatma Hançeri',
    description: 'Orta mesafede sessiz ve ölümcül vuruşlar için dengeli çelik hançer.',
    category: 'thrown',
    weight: 0.35,
    value: 16,
    damage: 26,
    stackable: true,
  },
  // Materials
  iron_ore: {
    id: 'iron_ore',
    name: 'Ham Demir Cevheri',
    description: 'Maden damarlarından çıkarılan işlenmemiş demir taşı.',
    category: 'material',
    weight: 1.4,
    value: 12,
    stackable: true,
  },
  coal: {
    id: 'coal',
    name: 'Odun ve Taş Kömürü',
    description: 'Demirci ocağını yüksek ısıya çıkarmak için gereken yakıt.',
    category: 'material',
    weight: 0.8,
    value: 8,
    stackable: true,
  },
  oak_wood: {
    id: 'oak_wood',
    name: 'Meşe Odunu',
    description: 'Ok sapı, kalkan ve kamp ateşi için sağlam kereste.',
    category: 'material',
    weight: 1.0,
    value: 7,
    stackable: true,
  },
  animal_hide: {
    id: 'animal_hide',
    name: 'Kalın Hayvan Derisi',
    description: 'Geyik, kurt veya ayıdan elde edilen dayanıklı post.',
    category: 'material',
    weight: 1.2,
    value: 18,
    stackable: true,
  },
  healing_herb: {
    id: 'healing_herb',
    name: 'Dağ Şifalı Otu',
    description: 'Yeşilvadi ve kanyon kayalıklarında yetişen tıbbi bitki.',
    category: 'material',
    weight: 0.15,
    value: 9,
    stackable: true,
  },
  rare_steel_ore: {
    id: 'rare_steel_ore',
    name: 'Nadir Yıldız Çeliği Cevheri',
    description: 'Yalnızca Karanlık Maden Galerilerinde bulunan yüksek saflıkta cevher.',
    category: 'material',
    weight: 1.8,
    value: 55,
    stackable: true,
  },
  canyon_schematic: {
    id: 'canyon_schematic',
    name: 'Kanyon Demirci Şeması',
    description: 'Usta Çeliği Uzun Kılıç ve Kule Kalkanı dövmek için antik teknik çizim.',
    category: 'schematic',
    weight: 0.2,
    value: 110,
    stackable: false,
  },
};

export const CRAFTING_RECIPES: CraftingRecipe[] = [
  {
    id: 'craft_arrows',
    resultItemId: 'arrow',
    resultQuantity: 6,
    station: 'campfire',
    ingredients: [
      { itemId: 'oak_wood', quantity: 1 },
      { itemId: 'iron_ore', quantity: 1 },
    ],
  },
  {
    id: 'craft_healing_potion',
    resultItemId: 'healing_potion',
    resultQuantity: 1,
    station: 'campfire',
    ingredients: [{ itemId: 'healing_herb', quantity: 2 }],
  },
  {
    id: 'craft_stamina_tonic',
    resultItemId: 'stamina_tonic',
    resultQuantity: 1,
    station: 'campfire',
    ingredients: [
      { itemId: 'healing_herb', quantity: 1 },
      { itemId: 'oak_wood', quantity: 1 },
    ],
  },
  {
    id: 'craft_warm_tea',
    resultItemId: 'warm_tea',
    resultQuantity: 2,
    station: 'campfire',
    ingredients: [
      { itemId: 'healing_herb', quantity: 1 },
      { itemId: 'coal', quantity: 1 },
    ],
  },
  {
    id: 'craft_throwing_dagger',
    resultItemId: 'throwing_dagger',
    resultQuantity: 3,
    station: 'forge',
    ingredients: [
      { itemId: 'iron_ore', quantity: 1 },
      { itemId: 'coal', quantity: 1 },
    ],
  },
  {
    id: 'craft_hunter_bow',
    resultItemId: 'hunter_bow',
    resultQuantity: 1,
    station: 'campfire',
    ingredients: [
      { itemId: 'oak_wood', quantity: 3 },
      { itemId: 'animal_hide', quantity: 1 },
    ],
  },
  {
    id: 'craft_fur_armor',
    resultItemId: 'fur_cloak_armor',
    resultQuantity: 1,
    station: 'campfire',
    ingredients: [
      { itemId: 'animal_hide', quantity: 4 },
      { itemId: 'iron_ore', quantity: 1 },
    ],
  },
  {
    id: 'craft_fur_boots',
    resultItemId: 'fur_boots',
    resultQuantity: 1,
    station: 'campfire',
    ingredients: [
      { itemId: 'animal_hide', quantity: 2 },
      { itemId: 'oak_wood', quantity: 1 },
    ],
  },
  {
    id: 'craft_blacksmith_axe',
    resultItemId: 'blacksmith_axe',
    resultQuantity: 1,
    station: 'forge',
    ingredients: [
      { itemId: 'iron_ore', quantity: 3 },
      { itemId: 'coal', quantity: 2 },
      { itemId: 'oak_wood', quantity: 1 },
    ],
  },
  {
    id: 'craft_steel_longsword',
    resultItemId: 'steel_longsword',
    resultQuantity: 1,
    station: 'forge',
    ingredients: [
      { itemId: 'iron_ore', quantity: 3 },
      { itemId: 'rare_steel_ore', quantity: 1 },
      { itemId: 'coal', quantity: 2 },
    ],
  },
  {
    id: 'craft_steel_tower_shield',
    resultItemId: 'steel_tower_shield',
    resultQuantity: 1,
    station: 'forge',
    ingredients: [
      { itemId: 'iron_ore', quantity: 4 },
      { itemId: 'coal', quantity: 2 },
      { itemId: 'oak_wood', quantity: 2 },
    ],
  },
  {
    id: 'craft_steel_plate',
    resultItemId: 'steel_plate_armor',
    resultQuantity: 1,
    station: 'forge',
    ingredients: [
      { itemId: 'iron_ore', quantity: 4 },
      { itemId: 'rare_steel_ore', quantity: 2 },
      { itemId: 'animal_hide', quantity: 2 },
      { itemId: 'coal', quantity: 3 },
    ],
  },
  {
    id: 'craft_sovereign_greatsword',
    resultItemId: 'sovereign_greatsword',
    resultQuantity: 1,
    station: 'forge',
    requiredSkillId: 'craft_master_smith',
    ingredients: [
      { itemId: 'rare_steel_ore', quantity: 3 },
      { itemId: 'iron_ore', quantity: 3 },
      { itemId: 'coal', quantity: 3 },
      { itemId: 'animal_hide', quantity: 1 },
    ],
  },
];

export const SKILL_TREE: SkillNode[] = [
  // 1. Savaş Sanatı Dalı
  {
    id: 'combat_combo',
    name: 'Akıcı Kılıç Komboları',
    description: 'Hafif saldırı hızını %18 artırır ve 3. vuruşta +25% ekstra hasar verir.',
    branch: 'combat',
    cost: 1,
    tier: 1,
  },
  {
    id: 'combat_armor_pierce',
    name: 'Zırh Delen Ağır Darbe',
    description: 'Basılı tutularak yapılan ağır saldırılar düşman kalkanını kırar ve %35 daha fazla hasar verir.',
    branch: 'combat',
    cost: 1,
    tier: 2,
    prerequisiteId: 'combat_combo',
  },
  {
    id: 'combat_shield_bash',
    name: 'Kalkan Darbesi ve İtme',
    description: 'Blok sırasında yapılan karşı hamle düşmanı geri iter ve kondisyon yeniler.',
    branch: 'combat',
    cost: 2,
    tier: 3,
    prerequisiteId: 'combat_armor_pierce',
  },
  {
    id: 'combat_riposte',
    name: 'Usta Savuşturma (Riposte)',
    description: 'Kusursuz Parry sonrası karşı vuruş (Riposte) %120 kritik hasar vurur.',
    branch: 'combat',
    cost: 2,
    tier: 4,
    prerequisiteId: 'combat_shield_bash',
  },
  // 2. Zanaatkârlık ve Hayatta Kalma Dalı
  {
    id: 'craft_pack_mule',
    name: 'Demirci Sırt Çantası',
    description: 'Maksimum taşıma ağırlığı kapasitesini +18 kg artırır.',
    branch: 'crafting',
    cost: 1,
    tier: 1,
  },
  {
    id: 'craft_mineral_sense',
    name: 'Maden Damarı Sezgisi',
    description: 'Doğadaki maden damarları ve şifalı otlar pusulada görünür, toplama verimi artar.',
    branch: 'crafting',
    cost: 1,
    tier: 2,
    prerequisiteId: 'craft_pack_mule',
  },
  {
    id: 'craft_alchemist',
    name: 'Yoğunlaştırılmış İksirler',
    description: 'Tüm şifa ve kondisyon iksirlerinin etkisi %40 güçlenir.',
    branch: 'crafting',
    cost: 2,
    tier: 3,
    prerequisiteId: 'craft_mineral_sense',
  },
  {
    id: 'craft_master_smith',
    name: 'Büyük Usta Demirciliği',
    description: 'Hükümdar Çeliği Büyük Kılıç şemasını açar ve üretilen silahlar %25 daha dayanıklı olur.',
    branch: 'crafting',
    cost: 2,
    tier: 4,
    prerequisiteId: 'craft_alchemist',
  },
  // 3. Çeviklik ve Okçuluk Dalı
  {
    id: 'agility_dodge',
    name: 'Çevik Yuvarlanma',
    description: 'Yuvarlanma (Dodge) kondisyon maliyetini %30 azaltır ve kaçınma penceresini uzatır.',
    branch: 'agility',
    cost: 1,
    tier: 1,
  },
  {
    id: 'agility_quick_draw',
    name: 'Hızlı Yay Germe',
    description: 'Yay germe hızını %35 artırır ve ok rüzgar sapmasını azaltır.',
    branch: 'agility',
    cost: 1,
    tier: 2,
    prerequisiteId: 'agility_dodge',
  },
  {
    id: 'agility_silent_step',
    name: 'Gölge Adımı',
    description: 'Çömelme (Gizlilik) modunda düşmanların sizi duyma menzilini %50 düşürür.',
    branch: 'agility',
    cost: 2,
    tier: 3,
    prerequisiteId: 'agility_quick_draw',
  },
  {
    id: 'agility_backstab',
    name: 'Arkadan Sızma Vuruşu',
    description: 'Gizlilik modunda fark edilmeden yapılan ilk saldırı 2.2x kritik hasar verir.',
    branch: 'agility',
    cost: 2,
    tier: 4,
    prerequisiteId: 'agility_silent_step',
  },
];

let instanceSeq = 1;
export function nextInstanceId(): string {
  return `itm_${Date.now().toString(36)}_${instanceSeq++}`;
}

/**
 * Inventory_Crafting_Skills
 * Manages weighted inventory, equipment slots, quick slots, storage chest, crafting, trading, and skill tree.
 */
export class Inventory_Crafting_Skills {
  public items: InventoryItem[] = [];
  public equipment: Partial<Record<EquipSlot, string>> = {};
  public quickSlots: (string | null)[] = ['healing_potion', 'stamina_tonic', 'warm_tea', 'throwing_dagger'];
  public chestStorage: InventoryItem[] = [];
  public unlockedSkills: Set<string> = new Set();
  public silver = 85;
  public masteryPoints = 1;
  public merchantDiscount = 0;

  constructor() {
    this.initStarterLoadout();
  }

  public initStarterLoadout(): void {
    this.items = [];
    this.equipment = {};
    this.chestStorage = [];
    this.unlockedSkills.clear();
    this.silver = 85;
    this.masteryPoints = 1;
    this.merchantDiscount = 0;

    const swordId = this.addItem('iron_sword', 1, 82);
    const shieldId = this.addItem('oak_shield', 1, 100);
    const bowId = this.addItem('hunter_bow', 1, 95);
    const chestId = this.addItem('leather_armor', 1);
    const headId = this.addItem('leather_hood', 1);
    const glovesId = this.addItem('leather_gloves', 1);
    const bootsId = this.addItem('mud_boots', 1);

    this.addItem('arrow', 14);
    this.addItem('throwing_dagger', 4);
    this.addItem('healing_potion', 3);
    this.addItem('stamina_tonic', 2);
    this.addItem('warm_tea', 1);
    this.addItem('whetstone', 2);
    this.addItem('iron_ore', 2);
    this.addItem('oak_wood', 2);
    this.addItem('coal', 1);

    if (swordId) this.equipment.rightHand = swordId;
    if (shieldId) this.equipment.leftHand = shieldId;
    if (chestId) this.equipment.chest = chestId;
    if (headId) this.equipment.head = headId;
    if (glovesId) this.equipment.gloves = glovesId;
    if (bootsId) this.equipment.boots = bootsId;
    void bowId;

    this.quickSlots = ['healing_potion', 'stamina_tonic', 'warm_tea', 'throwing_dagger'];
  }

  public addItem(itemId: string, quantity = 1, customDurability?: number): string | null {
    const def = ITEM_CATALOG[itemId];
    if (!def || quantity <= 0) return null;

    if (def.stackable) {
      const existing = this.items.find((i) => i.itemId === itemId);
      if (existing) {
        existing.quantity += quantity;
        return existing.instanceId;
      }
      const inst: InventoryItem = {
        instanceId: nextInstanceId(),
        itemId,
        quantity,
      };
      this.items.push(inst);
      return inst.instanceId;
    }

    let lastId: string | null = null;
    for (let i = 0; i < quantity; i++) {
      const bonusDur = this.unlockedSkills.has('craft_master_smith') ? 1.25 : 1.0;
      const inst: InventoryItem = {
        instanceId: nextInstanceId(),
        itemId,
        quantity: 1,
        durability:
          customDurability ?? (def.maxDurability ? Math.round(def.maxDurability * bonusDur) : undefined),
        upgradedLevel: 0,
      };
      this.items.push(inst);
      lastId = inst.instanceId;
    }
    return lastId;
  }

  public removeItem(itemId: string, quantity = 1): boolean {
    let remaining = quantity;
    for (let i = this.items.length - 1; i >= 0 && remaining > 0; i--) {
      const item = this.items[i];
      if (item.itemId !== itemId) continue;
      if (item.quantity <= remaining) {
        remaining -= item.quantity;
        // Unequip if equipped
        for (const slot of Object.keys(this.equipment) as EquipSlot[]) {
          if (this.equipment[slot] === item.instanceId) {
            delete this.equipment[slot];
          }
        }
        this.items.splice(i, 1);
      } else {
        item.quantity -= remaining;
        remaining = 0;
      }
    }
    return remaining === 0;
  }

  public removeInstance(instanceId: string, quantity = 1): boolean {
    const idx = this.items.findIndex((i) => i.instanceId === instanceId);
    if (idx === -1) return false;
    const item = this.items[idx];
    if (item.quantity > quantity) {
      item.quantity -= quantity;
      return true;
    }
    for (const slot of Object.keys(this.equipment) as EquipSlot[]) {
      if (this.equipment[slot] === instanceId) {
        delete this.equipment[slot];
      }
    }
    this.items.splice(idx, 1);
    return true;
  }

  public getItemCount(itemId: string): number {
    return this.items.reduce((sum, i) => (i.itemId === itemId ? sum + i.quantity : sum), 0);
  }

  public getTotalWeight(): number {
    let total = 0;
    for (const item of this.items) {
      const def = ITEM_CATALOG[item.itemId];
      if (def) {
        total += def.weight * item.quantity;
      }
    }
    return Math.round(total * 100) / 100;
  }

  public getMaxWeightCapacity(): number {
    return this.unlockedSkills.has('craft_pack_mule') ? 53 : 35;
  }

  public isOverencumbered(): boolean {
    return this.getTotalWeight() > this.getMaxWeightCapacity();
  }

  public equipItem(instanceId: string): boolean {
    const inst = this.items.find((i) => i.instanceId === instanceId);
    if (!inst) return false;
    const def = ITEM_CATALOG[inst.itemId];
    if (!def?.equipSlot) return false;
    this.equipment[def.equipSlot] = instanceId;
    return true;
  }

  public unequipSlot(slot: EquipSlot): void {
    delete this.equipment[slot];
  }

  public getEquippedInstance(slot: EquipSlot): InventoryItem | null {
    const id = this.equipment[slot];
    if (!id) return null;
    return this.items.find((i) => i.instanceId === id) ?? null;
  }

  public getTotalArmor(): number {
    let armor = 0;
    (['head', 'chest', 'gloves', 'boots', 'leftHand'] as EquipSlot[]).forEach((slot) => {
      const inst = this.getEquippedInstance(slot);
      if (inst) {
        const def = ITEM_CATALOG[inst.itemId];
        if (def?.armor) armor += def.armor + (inst.upgradedLevel ?? 0) * 3;
      }
    });
    return armor;
  }

  public getColdResistance(): number {
    let resist = 0;
    (['head', 'chest', 'gloves', 'boots'] as EquipSlot[]).forEach((slot) => {
      const inst = this.getEquippedInstance(slot);
      if (inst) {
        const def = ITEM_CATALOG[inst.itemId];
        if (def?.coldResist) resist += def.coldResist;
      }
    });
    return resist;
  }

  public getWeaponDamage(): number {
    const weapon = this.getEquippedInstance('rightHand');
    if (!weapon) return 10; // Bare fists fallback
    const def = ITEM_CATALOG[weapon.itemId];
    if (!def?.damage) return 10;
    const maxDur = def.maxDurability ?? 100;
    const durRatio = weapon.durability !== undefined ? Math.max(0.35, weapon.durability / maxDur) : 1;
    // Dull swords deal reduced damage until sharpened
    const sharpnessFactor = durRatio < 0.25 ? 0.6 : 0.75 + 0.25 * durRatio;
    const upgradeBonus = (weapon.upgradedLevel ?? 0) * 5;
    return Math.round((def.damage + upgradeBonus) * sharpnessFactor);
  }

  public getBowDamage(): number {
    const left = this.getEquippedInstance('leftHand');
    if (!left) return 0;
    const def = ITEM_CATALOG[left.itemId];
    if (def?.category !== 'bow') return 0;
    return (def.damage ?? 24) + (left.upgradedLevel ?? 0) * 4;
  }

  public hasBowEquipped(): boolean {
    const left = this.getEquippedInstance('leftHand');
    return Boolean(left && ITEM_CATALOG[left.itemId]?.category === 'bow');
  }

  public hasShieldEquipped(): boolean {
    const left = this.getEquippedInstance('leftHand');
    return Boolean(left && ITEM_CATALOG[left.itemId]?.category === 'shield');
  }

  public toggleLeftHandBowOrShield(): string {
    const current = this.getEquippedInstance('leftHand');
    const isBow = current && ITEM_CATALOG[current.itemId]?.category === 'bow';
    const targetCategory = isBow ? 'shield' : 'bow';
    const candidate = this.items.find((i) => ITEM_CATALOG[i.itemId]?.category === targetCategory);
    if (candidate) {
      this.equipment.leftHand = candidate.instanceId;
      return ITEM_CATALOG[candidate.itemId].name;
    }
    return '';
  }

  public degradeEquippedWeapon(amount: number): void {
    const weapon = this.getEquippedInstance('rightHand');
    if (!weapon || weapon.durability === undefined) return;
    weapon.durability = Math.max(0, weapon.durability - amount);
  }

  public sharpenEquippedWeapon(useWhetstoneItem: boolean): { ok: boolean; message: string } {
    const weapon = this.getEquippedInstance('rightHand');
    if (!weapon) return { ok: false, message: 'Sağ elde kuşanılmış silah yok.' };
    const def = ITEM_CATALOG[weapon.itemId];
    const maxDur = def.maxDurability ?? 100;
    if ((weapon.durability ?? maxDur) >= maxDur) {
      return { ok: false, message: `${def.name} zaten tam keskinlikte.` };
    }
    if (useWhetstoneItem) {
      if (this.getItemCount('whetstone') < 1) {
        return { ok: false, message: 'Bileği taşı bulunmuyor (kamp ateşini kullanın).' };
      }
      this.removeItem('whetstone', 1);
      weapon.durability = Math.min(maxDur, (weapon.durability ?? maxDur) + 45);
      return { ok: true, message: `${def.name} bileği taşı ile keskinleştirildi.` };
    }
    weapon.durability = maxDur;
    return { ok: true, message: `${def.name} kamp bileği taşında tamamen keskinleştirildi.` };
  }

  public canCraft(recipe: CraftingRecipe, nearCampfire: boolean, nearForge: boolean): boolean {
    if (recipe.station === 'forge' && !nearForge) return false;
    if (recipe.station === 'campfire' && !nearCampfire && !nearForge) return false;
    if (recipe.requiredSkillId && !this.unlockedSkills.has(recipe.requiredSkillId)) return false;
    return recipe.ingredients.every((ing) => this.getItemCount(ing.itemId) >= ing.quantity);
  }

  public craft(recipeId: string, nearCampfire: boolean, nearForge: boolean): { ok: boolean; message: string } {
    const recipe = CRAFTING_RECIPES.find((r) => r.id === recipeId);
    if (!recipe) return { ok: false, message: 'Üretim tarifi bulunamadı.' };
    if (!this.canCraft(recipe, nearCampfire, nearForge)) {
      if (recipe.station === 'forge' && !nearForge) {
        return { ok: false, message: 'Bu ekipman için Demirci Ocağı başında olmalısınız.' };
      }
      if (recipe.station === 'campfire' && !nearCampfire && !nearForge) {
        return { ok: false, message: 'Üretim için Kamp Ateşi veya Demirci Ocağı yakınında olmalısınız.' };
      }
      return { ok: false, message: 'Yeterli malzeme veya ustalık yeteneği yok.' };
    }
    for (const ing of recipe.ingredients) {
      this.removeItem(ing.itemId, ing.quantity);
    }
    this.addItem(recipe.resultItemId, recipe.resultQuantity);
    const def = ITEM_CATALOG[recipe.resultItemId];
    return { ok: true, message: `${recipe.resultQuantity}x ${def.name} üretildi.` };
  }

  public unlockSkill(skillId: string): { ok: boolean; message: string } {
    const node = SKILL_TREE.find((s) => s.id === skillId);
    if (!node) return { ok: false, message: 'Yetenek bulunamadı.' };
    if (this.unlockedSkills.has(skillId)) return { ok: false, message: 'Bu yetenek zaten açık.' };
    if (node.prerequisiteId && !this.unlockedSkills.has(node.prerequisiteId)) {
      return { ok: false, message: 'Önce bir önceki kademe yeteneği açmalısınız.' };
    }
    if (this.masteryPoints < node.cost) {
      return { ok: false, message: `Yetersiz Ustalık Puanı (${node.cost} gerekir).` };
    }
    this.masteryPoints -= node.cost;
    this.unlockedSkills.add(skillId);
    return { ok: true, message: `${node.name} öğrenildi!` };
  }

  public getBuyPrice(itemId: string): number {
    const def = ITEM_CATALOG[itemId];
    if (!def) return 0;
    return Math.max(1, Math.round(def.value * (1 - this.merchantDiscount)));
  }

  public getSellPrice(itemId: string): number {
    const def = ITEM_CATALOG[itemId];
    if (!def) return 0;
    return Math.max(1, Math.round(def.value * (0.55 + this.merchantDiscount * 0.4)));
  }

  public buyItem(itemId: string): { ok: boolean; message: string } {
    const price = this.getBuyPrice(itemId);
    if (this.silver < price) {
      return { ok: false, message: 'Yeterli Gümüş Akçe yok.' };
    }
    this.silver -= price;
    this.addItem(itemId, 1);
    return { ok: true, message: `${ITEM_CATALOG[itemId].name} satın alındı (-${price} Akçe).` };
  }

  public sellItem(instanceId: string): { ok: boolean; message: string } {
    const inst = this.items.find((i) => i.instanceId === instanceId);
    if (!inst) return { ok: false, message: 'Eşya bulunamadı.' };
    const price = this.getSellPrice(inst.itemId);
    const name = ITEM_CATALOG[inst.itemId].name;
    this.removeInstance(instanceId, 1);
    this.silver += price;
    return { ok: true, message: `${name} satıldı (+${price} Akçe).` };
  }

  public depositToChest(instanceId: string): boolean {
    const inst = this.items.find((i) => i.instanceId === instanceId);
    if (!inst) return false;
    const def = ITEM_CATALOG[inst.itemId];
    if (def.stackable) {
      const existing = this.chestStorage.find((c) => c.itemId === inst.itemId);
      if (existing) existing.quantity += 1;
      else this.chestStorage.push({ instanceId: nextInstanceId(), itemId: inst.itemId, quantity: 1 });
    } else {
      this.chestStorage.push({ ...inst });
    }
    this.removeInstance(instanceId, 1);
    return true;
  }

  public withdrawFromChest(instanceId: string): boolean {
    const idx = this.chestStorage.findIndex((c) => c.instanceId === instanceId);
    if (idx === -1) return false;
    const stored = this.chestStorage[idx];
    this.addItem(stored.itemId, 1, stored.durability);
    if (stored.quantity > 1) {
      stored.quantity -= 1;
    } else {
      this.chestStorage.splice(idx, 1);
    }
    return true;
  }
}
