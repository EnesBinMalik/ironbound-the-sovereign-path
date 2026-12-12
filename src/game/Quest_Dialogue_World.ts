import {
  DialogueNode,
  QuestDefinition,
  QuestStatus,
  RegionId,
  WeatherType,
} from './types';

export const QUEST_CATALOG: QuestDefinition[] = [
  {
    id: 'q_tutorial_spark',
    title: 'İlk Kıvılcım: Demirci Ocağı',
    description:
      'Yeşilvadi köyündeki Demirci Ustası Hasan ile konuş, kılıcını bileği taşında keskinleştir ve bir şifa iksiri kaynat.',
    isMain: true,
    regionId: 'green_valley',
    waypoint: { x: 8, z: 6, label: 'Demirci Ustası Hasan' },
    objectives: [
      { id: 'obj_talk_hasan', description: 'Demirci Hasan ile konuş', type: 'talk', targetId: 'npc_hasan', requiredCount: 1, currentCount: 0 },
      { id: 'obj_sharpen', description: 'Silahını kamp veya ocakta bileyle (R)', type: 'sharpen', targetId: 'any', requiredCount: 1, currentCount: 0 },
      { id: 'obj_craft_pot', description: 'Kamp ateşinde Şifalı Ot Özütü kaynat', type: 'craft', targetId: 'healing_potion', requiredCount: 1, currentCount: 0 },
    ],
    rewardSilver: 45,
    rewardMastery: 1,
    rewardItems: [{ itemId: 'arrow', quantity: 8 }],
    nextQuestId: 'q_main_valley_boss',
  },
  {
    id: 'q_main_valley_boss',
    title: 'Yeşilvadi’nin Gölgesi',
    description:
      'Orman yolunu kesen Ağır Zırhlı Haydut Lideri’ni bozguna uğratarak Sisli Kanyon geçidini aç.',
    isMain: true,
    regionId: 'green_valley',
    waypoint: { x: 46, z: -26, label: 'Haydut Lideri Kampı' },
    objectives: [
      { id: 'obj_parry_practice', description: 'Dövüşte 1 kez Kusursuz Savuşturma (Parry) yap', type: 'parry', targetId: 'any', requiredCount: 1, currentCount: 0 },
      { id: 'obj_kill_boss1', description: 'Ağır Zırhlı Haydut Lideri’ni yen', type: 'kill', targetId: 'boss_1', requiredCount: 1, currentCount: 0 },
    ],
    rewardSilver: 120,
    rewardMastery: 2,
    rewardItems: [{ itemId: 'canyon_schematic', quantity: 1 }],
    nextQuestId: 'q_main_canyon_boss',
  },
  {
    id: 'q_main_canyon_boss',
    title: 'Sisli Kanyon ve Eski Taş Köprü',
    description:
      'Eski Taş Köprü’yü aş ve kanyon harabelerini tutan Çift Mızraklı Komutan Kanyon Muhafızı’nı yen.',
    isMain: true,
    regionId: 'misty_canyon',
    waypoint: { x: 108, z: -68, label: 'Eski Taş Köprü & Kanyon Muhafızı' },
    objectives: [
      { id: 'obj_reach_canyon', description: 'Sisli Kanyon köprüsüne ulaş', type: 'reach', targetId: 'misty_canyon', requiredCount: 1, currentCount: 0 },
      { id: 'obj_kill_boss2', description: 'Kanyon Muhafızı’nı yen', type: 'kill', targetId: 'boss_2', requiredCount: 1, currentCount: 0 },
    ],
    rewardSilver: 180,
    rewardMastery: 2,
    rewardItems: [{ itemId: 'steel_longsword', quantity: 1 }],
    nextQuestId: 'q_main_mines_boss',
  },
  {
    id: 'q_main_mines_boss',
    title: 'Karanlık Maden Sarnıcı',
    description:
      'Meşaleni yakarak Karanlık Maden Galerilerine in, nadir Yıldız Çeliği cevheri topla ve Zırhlı Maden Golemi’ni durdur.',
    isMain: true,
    regionId: 'dark_mines',
    waypoint: { x: 25, z: -135, label: 'Maden Sarnıcı & Golem' },
    objectives: [
      { id: 'obj_mine_rare', description: 'Nadir Yıldız Çeliği Cevheri topla', type: 'gather', targetId: 'rare_steel_ore', requiredCount: 2, currentCount: 0 },
      { id: 'obj_kill_boss3', description: 'Zırhlı Maden Golemi’ni yok et', type: 'kill', targetId: 'boss_3', requiredCount: 1, currentCount: 0 },
    ],
    rewardSilver: 260,
    rewardMastery: 3,
    rewardItems: [{ itemId: 'fur_cloak_armor', quantity: 1 }],
    nextQuestId: 'q_main_citadel_boss',
  },
  {
    id: 'q_main_citadel_boss',
    title: 'Karlı Zirve Hesaplaşması',
    description:
      'Kürk zırhını kuşanıp Karlı Zirve Kalesi’ne tırman ve iki aşamalı düelloda Kuzey Kalesi Başkomutanı’nı yen.',
    isMain: true,
    regionId: 'snow_citadel',
    waypoint: { x: -72, z: -165, label: 'Karlı Zirve Kalesi' },
    objectives: [
      { id: 'obj_reach_citadel', description: 'Karlı Zirve Kalesi avlusuna ulaş', type: 'reach', targetId: 'snow_citadel', requiredCount: 1, currentCount: 0 },
      { id: 'obj_kill_boss4', description: 'Kuzey Kalesi Başkomutanı’nı yen', type: 'kill', targetId: 'boss_4', requiredCount: 1, currentCount: 0 },
    ],
    rewardSilver: 500,
    rewardMastery: 4,
  },
  // Yan Görevler
  {
    id: 'q_side_wolves',
    title: 'Kuzey Ormanı Kurt Sürüsü',
    description: 'Tüccar Selim’in kervan yolunu tehdit eden kurtları avla ve kalın hayvan derisi getir.',
    isMain: false,
    regionId: 'green_valley',
    waypoint: { x: -24, z: -32, label: 'Kurt İni' },
    objectives: [
      { id: 'obj_kill_wolves', description: 'Kurt avla', type: 'kill', targetId: 'wolf', requiredCount: 3, currentCount: 0 },
      { id: 'obj_get_hide', description: 'Hayvan Derisi topla', type: 'gather', targetId: 'animal_hide', requiredCount: 2, currentCount: 0 },
    ],
    rewardSilver: 75,
    rewardMastery: 1,
    rewardItems: [{ itemId: 'warm_tea', quantity: 2 }],
  },
  {
    id: 'q_side_ore_supply',
    title: 'Demirci Ocağına Tedarik',
    description: 'Köy savunması için Demirci Hasan’a ham demir cevheri ve kömür sağla.',
    isMain: false,
    regionId: 'green_valley',
    waypoint: { x: 22, z: 24, label: 'Köy Taş Ocağı' },
    objectives: [
      { id: 'obj_gather_iron', description: 'Demir Cevheri topla', type: 'gather', targetId: 'iron_ore', requiredCount: 3, currentCount: 0 },
      { id: 'obj_gather_coal', description: 'Kömür topla', type: 'gather', targetId: 'coal', requiredCount: 2, currentCount: 0 },
    ],
    rewardSilver: 80,
    rewardMastery: 1,
    rewardItems: [{ itemId: 'whetstone', quantity: 3 }],
  },
];

export const DIALOGUE_TREES: Record<string, Record<string, DialogueNode>> = {
  npc_hasan: {
    root: {
      id: 'root',
      speaker: 'Demirci Ustası Hasan',
      role: 'Yeşilvadi Baş Demircisi',
      text: 'Hoş geldin Enes. Kuzey geçitleri haydutlar ve soğuk yüzünden kapandı. Kılıcın körelmiş görünüyor; önce bileği taşında keskinleştirip ocağı kullanmalısın.',
      choices: [
        {
          label: 'Kılıçlarımı ve zırhımı dövmek için ocağı kullanacağım.',
          effect: { type: 'open_forge' },
        },
        {
          label: 'Köy savunması için demir ve kömür toplayabilirim.',
          nextNodeId: 'offer_supply',
          effect: { type: 'start_quest', value: 'q_side_ore_supply' },
        },
        {
          label: 'Bana eski demirci tekniklerinden bir bileği taşı verir misin?',
          nextNodeId: 'gift_whetstone',
          effect: { type: 'give_item', value: 'whetstone' },
        },
        {
          label: 'Yola çıkıyorum usta, görüşürüz.',
        },
      ],
    },
    offer_supply: {
      id: 'offer_supply',
      speaker: 'Demirci Ustası Hasan',
      role: 'Yeşilvadi Baş Demircisi',
      text: 'Harika! Güneydoğu kayalıklarındaki damarlardan 3 Demir Cevheri ve 2 Kömür getirirsen sana Gümüş Akçe ve bileği taşları veririm.',
      choices: [{ label: 'Hemen ilgileniyorum.', nextNodeId: 'root' }],
    },
    gift_whetstone: {
      id: 'gift_whetstone',
      speaker: 'Demirci Ustası Hasan',
      role: 'Yeşilvadi Baş Demircisi',
      text: 'Al bakalım. Unutma, kılıcın kayaya çarparsa körelir; keskinliğini korumak hayatta kalmanın yarısıdır.',
      choices: [{ label: 'Teşekkürler usta.', nextNodeId: 'root' }],
    },
  },
  npc_selim: {
    root: {
      id: 'root',
      speaker: 'Tüccar Selim',
      role: 'Kervan Tüccarı',
      text: 'Gümüş Akçen varsa en sağlam oklar, şifalı otlar ve kürk çizmeler bende. Ancak kurt sürüleri batı ormanını sardı.',
      choices: [
        {
          label: 'Mallarına göz atmak ve ticaret yapmak istiyorum.',
          effect: { type: 'open_trade' },
        },
        {
          label: 'Kervan yolundaki kurtları ben temizlerim, bedelsiz değil tabii.',
          nextNodeId: 'wolves_deal',
          effect: { type: 'start_quest', value: 'q_side_wolves' },
        },
        {
          label: 'Kuzeye gidenler soğuktan ölüyor; fiyatlarda makul olmalısın.',
          nextNodeId: 'bargain',
          effect: { type: 'discount', value: 0.15 },
        },
        {
          label: 'Şimdilik bir şeye ihtiyacım yok.',
        },
      ],
    },
    wolves_deal: {
      id: 'wolves_deal',
      speaker: 'Tüccar Selim',
      role: 'Kervan Tüccarı',
      text: 'Sözünün eriysen batıdaki 3 kurdu avla ve derilerini topla. Hem akçeni veririm hem dağ çayı hediye ederim.',
      choices: [{ label: 'Anlaştık.', nextNodeId: 'root' }],
    },
    bargain: {
      id: 'bargain',
      speaker: 'Tüccar Selim',
      role: 'Kervan Tüccarı',
      text: 'Haklısın zanaatkâr... Haydutları temizlemeye çalışan birine kar gütmek yakışmaz. Sana tüm mallarda %15 indirim uyguluyorum.',
      choices: [
        { label: 'Sağ olasın Selim, tezgâhına bakalım.', effect: { type: 'open_trade' } },
        { label: 'Görüşürüz.' },
      ],
    },
  },
  npc_kaya: {
    root: {
      id: 'root',
      speaker: 'Gözcü Kaya',
      role: 'Kanyon ve Maden Rehberi',
      text: 'İlerisi Sisli Kanyon ve altındaki Karanlık Maden Galerileri. Meşalen olmadan madenlere inme; Zırhlı Golem zayıf noktasına ağır darbe yemeden yıkılmaz!',
      choices: [
        {
          label: 'Yaralarımı sarıp dinlenebilir miyim?',
          nextNodeId: 'healed',
          effect: { type: 'heal' },
        },
        {
          label: 'Anlaşıldı, kanyona doğru ilerliyorum.',
        },
      ],
    },
    healed: {
      id: 'healed',
      speaker: 'Gözcü Kaya',
      role: 'Kanyon ve Maden Rehberi',
      text: 'Kamp ateşinin yanında biraz dinlen ve sıcak bandajları sar. Yolun açık olsun Enes.',
      choices: [{ label: 'Teşekkürler Kaya.' }],
    },
  },
};

export interface QuestRuntimeState {
  status: QuestStatus;
  progress: Record<string, number>;
}

/**
 * Quest_Dialogue_World
 * Manages quests, compass waypoints, branching dialogues, 24h day/night cycle, weather, and body temperature.
 */
export class Quest_Dialogue_World {
  public quests: Record<string, QuestRuntimeState> = {};
  public activeQuestId = 'q_tutorial_spark';
  public worldTimeHours = 9.5; // Starts at crisp morning 09:30
  public weather: WeatherType = 'clear';
  public weatherTimer = 95;
  public currentRegion: RegionId = 'green_valley';
  public defeatedBosses: Set<string> = new Set();
  public storyCompleted = false;

  constructor() {
    this.resetWorld();
  }

  public resetWorld(): void {
    this.quests = {};
    for (const q of QUEST_CATALOG) {
      const progress: Record<string, number> = {};
      for (const obj of q.objectives) {
        progress[obj.id] = 0;
      }
      this.quests[q.id] = {
        status: q.id === 'q_tutorial_spark' ? 'active' : q.isMain ? 'locked' : 'locked',
        progress,
      };
    }
    this.activeQuestId = 'q_tutorial_spark';
    this.worldTimeHours = 9.5;
    this.weather = 'clear';
    this.weatherTimer = 95;
    this.currentRegion = 'green_valley';
    this.defeatedBosses.clear();
    this.storyCompleted = false;
  }

  public startQuest(questId: string): boolean {
    const state = this.quests[questId];
    if (!state || state.status !== 'locked') return false;
    state.status = 'active';
    this.activeQuestId = questId;
    return true;
  }

  public recordProgress(
    type: 'gather' | 'kill' | 'talk' | 'reach' | 'craft' | 'sharpen' | 'parry',
    targetId: string,
    amount = 1,
  ): { completedQuests: QuestDefinition[] } {
    const completedQuests: QuestDefinition[] = [];

    for (const def of QUEST_CATALOG) {
      const st = this.quests[def.id];
      if (!st || st.status !== 'active') continue;

      let allDone = true;
      for (const obj of def.objectives) {
        if (obj.type === type && (obj.targetId === targetId || obj.targetId === 'any')) {
          st.progress[obj.id] = Math.min(obj.requiredCount, (st.progress[obj.id] ?? 0) + amount);
        }
        if ((st.progress[obj.id] ?? 0) < obj.requiredCount) {
          allDone = false;
        }
      }

      if (allDone) {
        st.status = 'completed';
        completedQuests.push(def);
        if (def.nextQuestId && this.quests[def.nextQuestId]) {
          this.quests[def.nextQuestId].status = 'active';
          if (this.activeQuestId === def.id) {
            this.activeQuestId = def.nextQuestId;
          }
        }
      }
    }

    return { completedQuests };
  }

  public getActiveQuestSummary(): { title: string; objective: string } {
    const def = QUEST_CATALOG.find((q) => q.id === this.activeQuestId);
    if (!def) return { title: 'Serbest Keşif', objective: 'Açık dünyayı keşfet' };
    const st = this.quests[def.id];
    if (!st || st.status === 'completed') {
      const nextActive = QUEST_CATALOG.find((q) => this.quests[q.id]?.status === 'active');
      if (nextActive) {
        this.activeQuestId = nextActive.id;
        return this.getActiveQuestSummary();
      }
      return { title: 'Tüm Görevler Tamamlandı', objective: 'Zirve hakimiyeti sağlandı' };
    }
    const nextObj = def.objectives.find((o) => (st.progress[o.id] ?? 0) < o.requiredCount);
    const objText = nextObj
      ? `${nextObj.description} (${st.progress[nextObj.id] ?? 0}/${nextObj.requiredCount})`
      : 'Görev tamamlanıyor...';
    return { title: def.title, objective: objText };
  }

  public determineRegionAt(x: number, z: number): RegionId {
    if (z < -130 && x < -15) return 'snow_citadel';
    if (z < -105 && x >= -15) return 'dark_mines';
    if (x > 62 && z < -20 && z >= -115) return 'misty_canyon';
    return 'green_valley';
  }

  public updateEnvironment(
    dt: number,
    playerX: number,
    playerZ: number,
    nearCampfire: boolean,
    torchLit: boolean,
    coldResist: number,
    currentTemp: number,
    currentWetness: number,
  ): {
    region: RegionId;
    bodyTemp: number;
    wetness: number;
    ambientTemp: number;
  } {
    // 24-hour cycle: 1 game hour = 30 real seconds (12 real mins = 1 full day)
    this.worldTimeHours = (this.worldTimeHours + dt / 30) % 24;
    const region = this.determineRegionAt(playerX, playerZ);
    this.currentRegion = region;

    // Weather transitions influenced by region realism
    this.weatherTimer -= dt;
    if (this.weatherTimer <= 0) {
      this.weatherTimer = 60 + Math.random() * 60;
      const r = Math.random();
      if (region === 'snow_citadel') {
        this.weather = r < 0.72 ? 'snowstorm' : 'fog';
      } else if (region === 'misty_canyon') {
        this.weather = r < 0.55 ? 'fog' : r < 0.85 ? 'rain' : 'clear';
      } else if (region === 'dark_mines') {
        this.weather = 'fog';
      } else {
        this.weather = r < 0.58 ? 'clear' : r < 0.84 ? 'rain' : 'fog';
      }
    } else if (region === 'snow_citadel' && this.weather === 'rain') {
      this.weather = 'snowstorm';
    } else if (region !== 'snow_citadel' && this.weather === 'snowstorm') {
      this.weather = 'fog';
    }

    // Ambient temperature calculation (°C)
    const isNight = this.worldTimeHours < 6 || this.worldTimeHours >= 20;
    let ambientTemp = 17;
    if (region === 'misty_canyon') ambientTemp = 11;
    if (region === 'dark_mines') ambientTemp = 9;
    if (region === 'snow_citadel') ambientTemp = -11;
    if (isNight) ambientTemp -= 6;
    if (this.weather === 'rain') ambientTemp -= 3;
    if (this.weather === 'snowstorm') ambientTemp -= 7;

    // Wetness update
    let nextWet = currentWetness;
    if (this.weather === 'rain' && region !== 'dark_mines') {
      nextWet = Math.min(1, nextWet + dt * 0.14);
    } else if (nearCampfire) {
      nextWet = Math.max(0, nextWet - dt * 0.28);
    } else {
      nextWet = Math.max(0, nextWet - dt * 0.04);
    }

    // Body temperature thermodynamics
    const heatSources = (nearCampfire ? 18 : 0) + (torchLit ? 3.5 : 0);
    const effectiveEnv = ambientTemp + coldResist * 2.2 + heatSources - nextWet * 3.5;
    const targetBodyTemp = Math.max(30.0, Math.min(37.2, 36.6 + Math.min(0, effectiveEnv - 10) * 0.24));
    const rate = nearCampfire ? 0.45 : 0.14;
    const bodyTemp = currentTemp + (targetBodyTemp - currentTemp) * Math.min(1, dt * rate);

    return {
      region,
      bodyTemp,
      wetness: nextWet,
      ambientTemp,
    };
  }
}
