import React, { useState } from 'react';
import { Hammer, MapPin, Shield, ShoppingBag, Sparkles, Sword, X } from 'lucide-react';
import { REGION_NAMES } from '../game/GameInstance_SaveSystem';
import { ActiveModal, GameEngine } from '../game/GameEngine';
import { CRAFTING_RECIPES, ITEM_CATALOG, SKILL_TREE } from '../game/Inventory_Crafting_Skills';
import { QUEST_CATALOG } from '../game/Quest_Dialogue_World';
import { DialogueNode, EquipSlot, HUDState, SkillBranch } from '../game/types';

interface GameModalsProps {
  engine: GameEngine;
  hud: HUDState;
  activeModal: ActiveModal;
  dialogueNode?: DialogueNode;
  onOpenSettings: () => void;
  onRefresh: () => void;
}

const SLOT_NAMES: Record<EquipSlot, string> = {
  head: 'Başlık',
  chest: 'Gövde Zırhı',
  gloves: 'Eldiven',
  boots: 'Çizme',
  rightHand: 'Sağ El Silah',
  leftHand: 'Sol El Kalkan / Yay',
};

const TRADE_STOCK = [
  'arrow',
  'throwing_dagger',
  'healing_potion',
  'stamina_tonic',
  'warm_tea',
  'whetstone',
  'hunter_bow',
  'steel_warbow',
  'iron_helm',
  'fur_boots',
  'fur_cloak_armor',
  'steel_gauntlets',
];

export const GameModals: React.FC<GameModalsProps> = ({
  engine,
  hud,
  activeModal,
  dialogueNode,
  onOpenSettings,
  onRefresh,
}) => {
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  // Intro Cutscene Overlay
  if (hud.phase === 'intro_cutscene') {
    return (
      <div className="fixed inset-0 z-30 flex flex-col justify-end p-10 bg-gradient-to-t from-black/85 via-transparent to-black/40">
        <div className="max-w-2xl">
          <p className="text-xs tracking-[0.25em] text-amber-500">BÖLÜM I — YEŞİLVADİ GEÇİDİ</p>
          <h2 className="mt-2 font-display text-3xl font-bold text-stone-100">
            Zanaatkârın Yolu Başlıyor
          </h2>
          <p className="mt-3 text-sm text-stone-300 leading-relaxed">
            Kuzey Kalesi Başkomutanı geçitleri kapattı ve haydutlar Yeşilvadi’nin ticaret yollarını kesti.
            Enes Öztürk olarak demirci ocağını yeniden yakmalı, kılıcını bileylemeli ve Karlı Zirve’ye uzanan yolu açmalısın.
          </p>
          <button
            onClick={() => engine.finishIntroCutscene()}
            className="mt-5 px-5 py-2.5 bg-amber-600 hover:bg-amber-500 text-stone-950 text-xs font-semibold rounded cursor-pointer"
          >
            Sahneyi Geç ve Başla (Space)
          </button>
        </div>
      </div>
    );
  }

  // Closing Credits Cinematic
  if (hud.phase === 'ending_cutscene') {
    return (
      <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/70 p-6">
        <div className="max-w-xl w-full bg-stone-950/95 border border-amber-700/60 rounded-lg p-8 text-center">
          <p className="text-xs tracking-[0.28em] text-amber-500">HİKAYE TAMAMLANDI</p>
          <h2 className="mt-3 font-display text-3xl font-bold text-stone-100">
            IRONBOUND: THE SOVEREIGN PATH
          </h2>
          <p className="mt-4 text-sm text-stone-300 leading-relaxed">
            Kuzey Kalesi Başkomutanı mağlup edildi. Karlı Zirve’nin kapıları açıldı ve Yeşilvadi’den tüm diyarlara yeniden barış ve ticaret ulaştı.
          </p>
          <div className="mt-6 pt-6 border-t border-stone-800 space-y-1 text-sm">
            <p className="font-display text-amber-400 font-semibold">
              Yönetmen, Baş Mimar ve Geliştirici: Enes Öztürk
            </p>
            <p className="text-stone-400">E-Studios — Tüm Hakları Saklıdır</p>
          </div>
          <div className="mt-7 flex justify-center gap-3">
            <button
              onClick={() => engine.setPhase('playing')}
              className="px-4 py-2 bg-stone-800 hover:bg-stone-700 text-stone-200 text-xs font-medium rounded cursor-pointer"
            >
              Dünyayı Keşfetmeye Devam Et
            </button>
            <button
              onClick={() => engine.setPhase('menu')}
              className="px-5 py-2 bg-amber-600 hover:bg-amber-500 text-stone-950 text-xs font-semibold rounded cursor-pointer"
            >
              Ana Menüye Dön
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Death Screen
  if (hud.phase === 'dead') {
    return (
      <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/85 p-6">
        <div className="max-w-md w-full bg-stone-950 border border-red-900/70 rounded-lg p-7 text-center">
          <h2 className="font-display text-3xl font-bold text-red-500">YENİLGİ</h2>
          <p className="mt-2 text-sm text-stone-400">
            Zanaatkâr Enes Öztürk savaş meydanında düştü. Son kaydından devam edebilir veya yeni bir yolculuğa çıkabilirsin.
          </p>
          <div className="mt-6 flex flex-col gap-2.5">
            <button
              onClick={() => {
                const last = engine.saveSystem.getLastPlayedSlot();
                const data = last !== null ? engine.saveSystem.loadFromSlot(last) : null;
                if (data) engine.loadFromSaveData(data);
                else engine.startNewGame();
              }}
              className="w-full py-2.5 bg-amber-600 hover:bg-amber-500 text-stone-950 text-xs font-semibold rounded cursor-pointer"
            >
              Son Kayıttan Yükle / Yeniden Başla
            </button>
            <button
              onClick={() => engine.setPhase('menu')}
              className="w-full py-2.5 bg-stone-800 hover:bg-stone-700 text-stone-200 text-xs font-medium rounded cursor-pointer"
            >
              Ana Menüye Dön
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Pause Menu with 3 Save Slots + .enessave Export
  if (hud.phase === 'paused') {
    const handleSaveSlot = (slotIdx: number) => {
      const snap = engine.exportSaveSnapshot();
      engine.saveSystem.saveToSlot(slotIdx, snap);
      setSaveMessage(`Slot ${slotIdx + 1} üzerine kaydedildi.`);
      onRefresh();
    };

    return (
      <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/80 p-4">
        <div className="w-full max-w-md bg-stone-950 border border-stone-800 rounded-lg p-6 space-y-4">
          <h2 className="font-display text-xl font-bold text-stone-100 text-center">
            Oyun Duraklatıldı
          </h2>

          {saveMessage && (
            <p className="text-xs text-center text-emerald-400">{saveMessage}</p>
          )}

          <div className="space-y-2">
            <button
              onClick={() => {
                setSaveMessage(null);
                engine.setPhase('playing');
                engine.requestPointerLock();
              }}
              className="w-full py-2.5 bg-amber-600 hover:bg-amber-500 text-stone-950 text-sm font-semibold rounded cursor-pointer"
            >
              Oyuna Devam Et
            </button>

            <div className="pt-2 border-t border-stone-800">
              <p className="text-xs text-stone-400 mb-2">Hızlı Kaydet (Yerel Slotlar)</p>
              <div className="grid grid-cols-3 gap-2">
                {[0, 1, 2].map((idx) => (
                  <button
                    key={idx}
                    onClick={() => handleSaveSlot(idx)}
                    className="py-2 bg-stone-900 hover:bg-stone-800 border border-stone-700 text-stone-200 text-xs font-medium rounded cursor-pointer"
                  >
                    Slot {idx + 1}
                  </button>
                ))}
              </div>
            </div>

            <button
              onClick={() => {
                const snap = engine.exportSaveSnapshot();
                engine.saveSystem.exportSaveFile(snap, `ironbound_enes_${Date.now()}.enessave`);
                setSaveMessage('.enessave dosyası dışa aktarıldı.');
              }}
              className="w-full py-2 bg-stone-900 hover:bg-stone-800 border border-stone-800 text-stone-200 text-xs font-medium rounded cursor-pointer"
            >
              Şifreli Dosya İndir (.enessave)
            </button>

            <button
              onClick={onOpenSettings}
              className="w-full py-2 bg-stone-900 hover:bg-stone-800 border border-stone-800 text-stone-200 text-xs font-medium rounded cursor-pointer"
            >
              Ayarlar
            </button>

            <button
              onClick={() => engine.setPhase('menu')}
              className="w-full py-2 bg-red-950/60 hover:bg-red-900/70 border border-red-900/50 text-red-200 text-xs font-medium rounded cursor-pointer"
            >
              Ana Menüye Dön
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!activeModal) return null;

  const closeModal = () => engine.setModal(null);

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/75 p-4">
      <div className="w-full max-w-4xl max-h-[88vh] bg-stone-950 border border-stone-800 rounded-lg flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-stone-800">
          <div className="flex items-center gap-2.5">
            {activeModal === 'inventory' && <Shield className="w-5 h-5 text-amber-500" />}
            {(activeModal === 'crafting' || activeModal === 'forge') && <Hammer className="w-5 h-5 text-amber-500" />}
            {activeModal === 'skills' && <Sparkles className="w-5 h-5 text-amber-500" />}
            {activeModal === 'trade' && <ShoppingBag className="w-5 h-5 text-amber-500" />}
            {activeModal === 'map' && <MapPin className="w-5 h-5 text-amber-500" />}
            <h2 className="font-display text-lg font-semibold text-stone-100">
              {activeModal === 'inventory' && 'Ekipman ve Envanter'}
              {activeModal === 'crafting' && 'Kamp Ateşi Zanaat Tezgâhı'}
              {activeModal === 'forge' && 'Demirci Ocağı ve Örs'}
              {activeModal === 'skills' && 'Yetenek Ağacı (3 Uzmanlık Dalı)'}
              {activeModal === 'quests' && 'Görev Günlüğü'}
              {activeModal === 'map' && 'Diyar Haritası (4 Ana Bölge)'}
              {activeModal === 'trade' && 'Kervan Ticareti'}
              {activeModal === 'chest' && 'Köy Malzeme Sandığı'}
              {activeModal === 'dialogue' && (dialogueNode?.speaker ?? 'Görüşme')}
            </h2>
          </div>

          <div className="flex items-center gap-4">
            <span className="text-xs font-mono text-amber-400 tabular-nums">
              {engine.inventory.silver} Gümüş Akçe
            </span>
            <button
              onClick={closeModal}
              className="p-1.5 text-stone-400 hover:text-stone-100 rounded cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto flex-1">
          {/* INVENTORY */}
          {activeModal === 'inventory' && (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
              <div className="md:col-span-5 space-y-3">
                <div className="flex justify-between text-xs text-stone-400 pb-2 border-b border-stone-800 tabular-nums">
                  <span>Kuşanılmış Ekipman</span>
                  <span>
                    Zırh: {engine.inventory.getTotalArmor()} · Soğuk Direnci: +{engine.inventory.getColdResistance().toFixed(1)}°C
                  </span>
                </div>
                {(Object.keys(SLOT_NAMES) as EquipSlot[]).map((slot) => {
                  const inst = engine.inventory.getEquippedInstance(slot);
                  const def = inst ? ITEM_CATALOG[inst.itemId] : null;
                  return (
                    <div
                      key={slot}
                      className="flex items-center justify-between p-2.5 bg-stone-900/70 border border-stone-800 rounded text-xs"
                    >
                      <div>
                        <div className="text-stone-500 text-[11px]">{SLOT_NAMES[slot]}</div>
                        <div className="text-stone-100 font-medium mt-0.5">
                          {def ? def.name : 'Boş Yuva'}
                        </div>
                      </div>
                      {inst && (
                        <button
                          onClick={() => {
                            engine.inventory.unequipSlot(slot);
                            engine.syncEquippedVisuals();
                            onRefresh();
                          }}
                          className="px-2.5 py-1 bg-stone-800 hover:bg-stone-700 text-stone-300 rounded cursor-pointer"
                        >
                          Çıkar
                        </button>
                      )}
                    </div>
                  );
                })}
                <div className="pt-2 text-xs text-stone-400 tabular-nums">
                  Toplam Ağırlık: <span className={hud.overencumbered ? 'text-red-400 font-semibold' : 'text-stone-200'}>{hud.totalWeight} / {hud.maxWeight} kg</span>
                </div>
              </div>

              <div className="md:col-span-7 space-y-2.5">
                <div className="text-xs text-stone-400 pb-2 border-b border-stone-800">
                  Çantadaki Eşyalar
                </div>
                {engine.inventory.items.map((inst) => {
                  const def = ITEM_CATALOG[inst.itemId];
                  if (!def) return null;
                  const isEquipped = Object.values(engine.inventory.equipment).includes(inst.instanceId);
                  return (
                    <div
                      key={inst.instanceId}
                      className="flex items-center justify-between gap-3 p-3 bg-stone-900/60 border border-stone-800 rounded"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-stone-100 truncate">
                          {def.name} {inst.quantity > 1 ? `(x${inst.quantity})` : ''}
                        </div>
                        <div className="text-xs text-stone-400 mt-0.5 tabular-nums">
                          {(def.weight * inst.quantity).toFixed(2)} kg · {def.value} Akçe
                          {inst.durability !== undefined && ` · Keskinlik ${Math.round(inst.durability)}/${def.maxDurability}`}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {def.equipSlot && !isEquipped && (
                          <button
                            onClick={() => {
                              engine.inventory.equipItem(inst.instanceId);
                              engine.syncEquippedVisuals();
                              onRefresh();
                            }}
                            className="px-3 py-1 bg-amber-600 hover:bg-amber-500 text-stone-950 text-xs font-semibold rounded cursor-pointer"
                          >
                            Kuşan
                          </button>
                        )}
                        {def.category === 'consumable' && (
                          <button
                            onClick={() => {
                              engine.consumeItemById(def.id);
                              onRefresh();
                            }}
                            className="px-3 py-1 bg-emerald-700 hover:bg-emerald-600 text-stone-100 text-xs font-medium rounded cursor-pointer"
                          >
                            Kullan
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* CRAFTING / FORGE */}
          {(activeModal === 'crafting' || activeModal === 'forge') && (
            <div className="space-y-4">
              <div className="flex items-center justify-between p-3.5 bg-stone-900/80 border border-stone-800 rounded">
                <div>
                  <div className="text-sm font-semibold text-stone-100">Bileği Taşı — Silah Bakımı</div>
                  <div className="text-xs text-stone-400">
                    Mevcut Silah: {hud.weaponName} ({Math.round(hud.weaponDurability)}/{hud.weaponMaxDurability})
                  </div>
                </div>
                <button
                  onClick={() => {
                    engine.inventory.sharpenEquippedWeapon(false);
                    engine.audio.playCraftOrSharpen(true);
                    engine.worldLogic.recordProgress('sharpen', 'any', 1);
                    onRefresh();
                  }}
                  className="px-4 py-2 bg-amber-600 hover:bg-amber-500 text-stone-950 text-xs font-semibold rounded cursor-pointer flex items-center gap-1.5"
                >
                  <Sword className="w-3.5 h-3.5" />
                  <span>Ücretsiz Bileyle</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {CRAFTING_RECIPES.map((rec) => {
                  const resDef = ITEM_CATALOG[rec.resultItemId];
                  const canCraft = engine.inventory.canCraft(
                    rec,
                    activeModal === 'crafting' || hud.nearCampfire,
                    activeModal === 'forge' || hud.nearForge,
                  );
                  return (
                    <div
                      key={rec.id}
                      className="p-3.5 bg-stone-900/60 border border-stone-800 rounded flex flex-col justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-semibold text-stone-100">
                            {rec.resultQuantity}x {resDef.name}
                          </span>
                          <span className="text-[11px] text-amber-500">
                            {rec.station === 'forge' ? 'Demirci Ocağı' : 'Kamp Ateşi'}
                          </span>
                        </div>
                        <p className="text-xs text-stone-400 mt-1">{resDef.description}</p>
                        <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-stone-300 tabular-nums">
                          {rec.ingredients.map((ing) => {
                            const have = engine.inventory.getItemCount(ing.itemId);
                            const ok = have >= ing.quantity;
                            return (
                              <span key={ing.itemId} className={ok ? 'text-emerald-400' : 'text-red-400'}>
                                {ITEM_CATALOG[ing.itemId].name}: {have}/{ing.quantity}
                              </span>
                            );
                          })}
                        </div>
                      </div>
                      <button
                        disabled={!canCraft}
                        onClick={() => {
                          engine.craftRecipe(rec.id);
                          onRefresh();
                        }}
                        className="w-full py-2 bg-amber-600 hover:bg-amber-500 disabled:bg-stone-800 disabled:text-stone-500 text-stone-950 text-xs font-semibold rounded cursor-pointer disabled:cursor-not-allowed"
                      >
                        Üret
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* SKILL TREE */}
          {activeModal === 'skills' && (
            <div className="space-y-4">
              <div className="text-xs text-stone-300 tabular-nums">
                Kullanılabilir Ustalık Puanı: <span className="text-emerald-400 font-semibold font-mono">{hud.masteryPoints}</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {(['combat', 'crafting', 'agility'] as SkillBranch[]).map((branch) => {
                  const branchTitle =
                    branch === 'combat'
                      ? 'Savaş Sanatı'
                      : branch === 'crafting'
                        ? 'Zanaatkârlık ve Hayatta Kalma'
                        : 'Çeviklik ve Okçuluk';
                  const nodes = SKILL_TREE.filter((s) => s.branch === branch);
                  return (
                    <div key={branch} className="space-y-3 bg-stone-900/50 border border-stone-800 rounded-lg p-4">
                      <h3 className="font-display text-sm font-semibold text-amber-400 pb-2 border-b border-stone-800">
                        {branchTitle}
                      </h3>
                      {nodes.map((node) => {
                        const unlocked = engine.inventory.unlockedSkills.has(node.id);
                        const prereqOk = !node.prerequisiteId || engine.inventory.unlockedSkills.has(node.prerequisiteId);
                        const canUnlock = !unlocked && prereqOk && engine.inventory.masteryPoints >= node.cost;
                        return (
                          <div
                            key={node.id}
                            className={`p-3 rounded border text-xs space-y-2 ${
                              unlocked
                                ? 'bg-emerald-950/30 border-emerald-700/60'
                                : 'bg-stone-950/80 border-stone-800'
                            }`}
                          >
                            <div className="flex justify-between font-semibold text-stone-100">
                              <span>{node.name}</span>
                              <span className="font-mono text-amber-400">{node.cost} Puan</span>
                            </div>
                            <p className="text-stone-400 leading-relaxed">{node.description}</p>
                            {!unlocked ? (
                              <button
                                disabled={!canUnlock}
                                onClick={() => {
                                  const res = engine.inventory.unlockSkill(node.id);
                                  engine.pushNotification(res.message, res.ok ? 'success' : 'warn');
                                  onRefresh();
                                }}
                                className="w-full py-1.5 bg-amber-600 hover:bg-amber-500 disabled:bg-stone-800 disabled:text-stone-500 text-stone-950 font-semibold rounded cursor-pointer"
                              >
                                Öğren
                              </button>
                            ) : (
                              <div className="text-emerald-400 font-medium">Açık</div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* QUEST LOG */}
          {activeModal === 'quests' && (
            <div className="space-y-3">
              {QUEST_CATALOG.map((q) => {
                const st = engine.worldLogic.quests[q.id];
                if (!st || st.status === 'locked') return null;
                return (
                  <div key={q.id} className="p-4 bg-stone-900/60 border border-stone-800 rounded space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-display text-sm font-semibold text-stone-100">
                        {q.isMain ? '[Ana Hikaye] ' : '[Yan Görev] '}
                        {q.title}
                      </span>
                      <span className={`text-xs font-medium ${st.status === 'completed' ? 'text-emerald-400' : 'text-amber-400'}`}>
                        {st.status === 'completed' ? 'Tamamlandı' : 'Aktif'}
                      </span>
                    </div>
                    <p className="text-xs text-stone-400">{q.description}</p>
                    <div className="space-y-1 pt-1">
                      {q.objectives.map((o) => {
                        const cur = st.progress[o.id] ?? 0;
                        return (
                          <div key={o.id} className="text-xs text-stone-300 tabular-nums">
                            • {o.description}: {cur}/{o.requiredCount}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* MAP */}
          {activeModal === 'map' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {(
                  [
                    { id: 'green_valley', boss: 'Ağır Zırhlı Haydut Lideri', coords: 'Merkez & Güney (0, 0)', desc: 'Demirci ocağı, tüccarlar, yüzme gölü ve orman haydutları.' },
                    { id: 'misty_canyon', boss: 'Kanyon Muhafızı', coords: 'Doğu (+110, -68)', desc: 'Eski Taş Köprü, dar uçurumlar ve okçu pusuları.' },
                    { id: 'dark_mines', boss: 'Zırhlı Maden Golemi', coords: 'Kuzey (+25, -138)', desc: 'Meşale gerektiren galeriler ve Nadir Yıldız Çeliği damarları.' },
                    { id: 'snow_citadel', boss: 'Kuzey Kalesi Başkomutanı', coords: 'Kuzeybatı (-74, -165)', desc: 'Kar fırtınası altında final kalesi; kalın kürk zırh gerekir.' },
                  ] as const
                ).map((reg) => {
                  const isHere = hud.regionId === reg.id;
                  return (
                    <div
                      key={reg.id}
                      className={`p-4 rounded border space-y-1.5 ${
                        isHere ? 'bg-amber-950/25 border-amber-600/70' : 'bg-stone-900/60 border-stone-800'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-display text-sm font-semibold text-stone-100">
                          {REGION_NAMES[reg.id]}
                        </span>
                        {isHere && <span className="text-xs text-amber-400 font-medium">Buradasınız</span>}
                      </div>
                      <div className="text-xs font-mono text-stone-400">{reg.coords}</div>
                      <p className="text-xs text-stone-300">{reg.desc}</p>
                      <div className="text-xs text-red-400 pt-1">Bölge Boss’u: {reg.boss}</div>
                    </div>
                  );
                })}
              </div>
              <div className="text-xs font-mono text-stone-400 tabular-nums">
                Anlık Konum: X {Math.round(engine.movement.position.x)} · Z {Math.round(engine.movement.position.z)}
              </div>
            </div>
          )}

          {/* TRADE */}
          {activeModal === 'trade' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2.5">
                <h3 className="text-xs font-semibold text-amber-400 pb-2 border-b border-stone-800">
                  Tüccar Tezgâhı {engine.inventory.merchantDiscount > 0 ? `(%${Math.round(engine.inventory.merchantDiscount * 100)} İndirim Aktif)` : ''}
                </h3>
                {TRADE_STOCK.map((itemId) => {
                  const def = ITEM_CATALOG[itemId];
                  const price = engine.inventory.getBuyPrice(itemId);
                  return (
                    <div key={itemId} className="flex items-center justify-between p-2.5 bg-stone-900/60 border border-stone-800 rounded text-xs">
                      <div>
                        <div className="text-stone-100 font-medium">{def.name}</div>
                        <div className="text-stone-400">{def.weight} kg</div>
                      </div>
                      <button
                        disabled={engine.inventory.silver < price}
                        onClick={() => {
                          const r = engine.inventory.buyItem(itemId);
                          engine.pushNotification(r.message, r.ok ? 'success' : 'warn');
                          onRefresh();
                        }}
                        className="px-3 py-1.5 bg-amber-600 hover:bg-amber-500 disabled:bg-stone-800 disabled:text-stone-500 text-stone-950 font-semibold rounded cursor-pointer tabular-nums"
                      >
                        Al ({price} Akçe)
                      </button>
                    </div>
                  );
                })}
              </div>

              <div className="space-y-2.5">
                <h3 className="text-xs font-semibold text-stone-300 pb-2 border-b border-stone-800">
                  Çantadan Sat
                </h3>
                {engine.inventory.items.map((inst) => {
                  const def = ITEM_CATALOG[inst.itemId];
                  if (!def) return null;
                  const sellPrice = engine.inventory.getSellPrice(inst.itemId);
                  return (
                    <div key={inst.instanceId} className="flex items-center justify-between p-2.5 bg-stone-900/60 border border-stone-800 rounded text-xs">
                      <div>
                        <div className="text-stone-100 font-medium">
                          {def.name} {inst.quantity > 1 ? `(x${inst.quantity})` : ''}
                        </div>
                        <div className="text-stone-400">{def.weight} kg</div>
                      </div>
                      <button
                        onClick={() => {
                          const r = engine.inventory.sellItem(inst.instanceId);
                          engine.pushNotification(r.message, 'info');
                          onRefresh();
                        }}
                        className="px-3 py-1.5 bg-stone-800 hover:bg-stone-700 text-stone-200 font-medium rounded cursor-pointer tabular-nums"
                      >
                        Sat (+{sellPrice} Akçe)
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* STORAGE CHEST */}
          {activeModal === 'chest' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2.5">
                <h3 className="text-xs font-semibold text-stone-300 pb-2 border-b border-stone-800">
                  Çantadakiler (Sandığa Koy)
                </h3>
                {engine.inventory.items.map((inst) => {
                  const def = ITEM_CATALOG[inst.itemId];
                  return (
                    <div key={inst.instanceId} className="flex items-center justify-between p-2.5 bg-stone-900/60 border border-stone-800 rounded text-xs">
                      <span className="text-stone-100">{def.name} (x{inst.quantity})</span>
                      <button
                        onClick={() => {
                          engine.inventory.depositToChest(inst.instanceId);
                          engine.syncEquippedVisuals();
                          onRefresh();
                        }}
                        className="px-3 py-1 bg-stone-800 hover:bg-stone-700 text-stone-200 rounded cursor-pointer"
                      >
                        Sandığa Koy
                      </button>
                    </div>
                  );
                })}
              </div>
              <div className="space-y-2.5">
                <h3 className="text-xs font-semibold text-amber-400 pb-2 border-b border-stone-800">
                  Sandık Deposu (Al)
                </h3>
                {engine.inventory.chestStorage.length === 0 && (
                  <p className="text-xs text-stone-500">Sandık şu anda boş.</p>
                )}
                {engine.inventory.chestStorage.map((inst) => {
                  const def = ITEM_CATALOG[inst.itemId];
                  return (
                    <div key={inst.instanceId} className="flex items-center justify-between p-2.5 bg-stone-900/60 border border-stone-800 rounded text-xs">
                      <span className="text-stone-100">{def.name} (x{inst.quantity})</span>
                      <button
                        onClick={() => {
                          engine.inventory.withdrawFromChest(inst.instanceId);
                          onRefresh();
                        }}
                        className="px-3 py-1 bg-amber-600 hover:bg-amber-500 text-stone-950 font-semibold rounded cursor-pointer"
                      >
                        Çantaya Al
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* DIALOGUE */}
          {activeModal === 'dialogue' && dialogueNode && (
            <div className="space-y-5">
              <div className="p-4 bg-stone-900/70 border border-stone-800 rounded">
                <div className="text-xs text-amber-500 mb-1">{dialogueNode.role}</div>
                <p className="text-sm text-stone-100 leading-relaxed">{dialogueNode.text}</p>
              </div>
              <div className="space-y-2">
                {dialogueNode.choices.map((ch, idx) => (
                  <button
                    key={idx}
                    onClick={() => engine.selectDialogueChoice(idx)}
                    className="w-full text-left px-4 py-3 bg-stone-900 hover:bg-stone-800 border border-stone-700/80 hover:border-amber-600/60 text-stone-100 text-sm rounded transition-colors cursor-pointer"
                  >
                    {idx + 1}. {ch.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
