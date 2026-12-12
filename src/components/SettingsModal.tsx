import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { DEFAULT_SETTINGS } from '../game/GameInstance_SaveSystem';
import { GameEngine } from '../game/GameEngine';
import { GameSettings, KeyBindings } from '../game/types';

interface SettingsModalProps {
  engine: GameEngine;
  onClose: () => void;
}

const KEY_LABELS: Record<keyof KeyBindings, string> = {
  forward: 'İleri Yürü',
  backward: 'Geri Yürü',
  left: 'Sola Adım',
  right: 'Sağa Adım',
  sprint: 'Koşma (Sprint)',
  crouch: 'Çömelme / Gizlilik',
  jump: 'Zıplama / Tırmanma',
  dodge: 'Yuvarlanma (Dodge)',
  interact: 'Etkileşim / Konuş',
  torch: 'Meşale Yak / Söndür',
  sharpen: 'Silahı Bileyle',
  inventory: 'Envanter',
  skills: 'Yetenek Ağacı',
  quests: 'Görev Günlüğü',
  map: 'Bölge Haritası',
};

export const SettingsModal: React.FC<SettingsModalProps> = ({ engine, onClose }) => {
  const [draft, setDraft] = useState<GameSettings>(() => engine.saveSystem.getSettings());
  const [rebindingKey, setRebindingKey] = useState<keyof KeyBindings | null>(null);

  useEffect(() => {
    if (!rebindingKey) return;
    const handler = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setDraft((prev) => ({
        ...prev,
        keyBindings: { ...prev.keyBindings, [rebindingKey]: e.code },
      }));
      setRebindingKey(null);
    };
    window.addEventListener('keydown', handler, { capture: true });
    return () => window.removeEventListener('keydown', handler, { capture: true });
  }, [rebindingKey]);

  const applyAndSave = () => {
    engine.saveSystem.updateSettings(draft);
    engine.applyGraphicsSettings(draft);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4">
      <div className="w-full max-w-2xl max-h-[88vh] bg-stone-950 border border-stone-800 rounded-lg flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-stone-800">
          <h2 className="font-display text-xl font-semibold text-stone-100">
            Sistem ve Kontrol Ayarları
          </h2>
          <button
            onClick={onClose}
            className="p-1.5 text-stone-400 hover:text-stone-100 rounded cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-6">
          {/* Grafik ve Performans */}
          <section className="space-y-4">
            <h3 className="text-xs font-semibold tracking-wider text-amber-500">
              Grafik, Çözünürlük ve Performans
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs text-stone-400 mb-1.5">Grafik Kalitesi</label>
                <select
                  value={draft.graphicsQuality}
                  onChange={(e) =>
                    setDraft({ ...draft, graphicsQuality: e.target.value as GameSettings['graphicsQuality'] })
                  }
                  className="w-full bg-stone-900 border border-stone-700 text-stone-100 text-sm rounded px-3 py-2"
                >
                  <option value="low">Düşük (Performans)</option>
                  <option value="medium">Orta (Dengeli)</option>
                  <option value="high">Yüksek (PBR Gölgeler)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs text-stone-400 mb-1.5">
                  Çözünürlük Ölçeği ({Math.round(draft.resolutionScale * 100)}%)
                </label>
                <input
                  type="range"
                  min="0.6"
                  max="1.0"
                  step="0.1"
                  value={draft.resolutionScale}
                  onChange={(e) => setDraft({ ...draft, resolutionScale: Number(e.target.value) })}
                  className="w-full accent-amber-500 mt-2"
                />
              </div>

              <div>
                <label className="block text-xs text-stone-400 mb-1.5">FPS Kilidi</label>
                <select
                  value={draft.fpsLimit}
                  onChange={(e) => setDraft({ ...draft, fpsLimit: Number(e.target.value) as 60 | 144 })}
                  className="w-full bg-stone-900 border border-stone-700 text-stone-100 text-sm rounded px-3 py-2 tabular-nums"
                >
                  <option value={60}>60 FPS</option>
                  <option value={144}>144 FPS</option>
                </select>
              </div>
            </div>
          </section>

          {/* Ses ve Fare Hassasiyeti */}
          <section className="space-y-4 pt-4 border-t border-stone-800/80">
            <h3 className="text-xs font-semibold tracking-wider text-amber-500">
              Ses Seviyeleri ve Fare Hassasiyeti
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="flex justify-between text-xs text-stone-400 mb-1">
                  <span>Ana Ses</span>
                  <span className="font-mono tabular-nums">{Math.round(draft.masterVolume * 100)}%</span>
                </label>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={draft.masterVolume}
                  onChange={(e) => setDraft({ ...draft, masterVolume: Number(e.target.value) })}
                  className="w-full accent-amber-500"
                />
              </div>
              <div>
                <label className="flex justify-between text-xs text-stone-400 mb-1">
                  <span>Dinamik Müzik</span>
                  <span className="font-mono tabular-nums">{Math.round(draft.musicVolume * 100)}%</span>
                </label>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={draft.musicVolume}
                  onChange={(e) => setDraft({ ...draft, musicVolume: Number(e.target.value) })}
                  className="w-full accent-amber-500"
                />
              </div>
              <div>
                <label className="flex justify-between text-xs text-stone-400 mb-1">
                  <span>Foley ve Efekt Sesleri</span>
                  <span className="font-mono tabular-nums">{Math.round(draft.sfxVolume * 100)}%</span>
                </label>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={draft.sfxVolume}
                  onChange={(e) => setDraft({ ...draft, sfxVolume: Number(e.target.value) })}
                  className="w-full accent-amber-500"
                />
              </div>
              <div>
                <label className="flex justify-between text-xs text-stone-400 mb-1">
                  <span>Fare Hassasiyeti</span>
                  <span className="font-mono tabular-nums">{draft.mouseSensitivity.toFixed(1)}x</span>
                </label>
                <input
                  type="range"
                  min="0.3"
                  max="2.5"
                  step="0.1"
                  value={draft.mouseSensitivity}
                  onChange={(e) => setDraft({ ...draft, mouseSensitivity: Number(e.target.value) })}
                  className="w-full accent-amber-500"
                />
              </div>
            </div>
          </section>

          {/* Tuş Atamaları */}
          <section className="space-y-3 pt-4 border-t border-stone-800/80">
            <h3 className="text-xs font-semibold tracking-wider text-amber-500">
              Tuş Atamaları (Değiştirmek için tuşa tıklayın)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {(Object.keys(KEY_LABELS) as (keyof KeyBindings)[]).map((k) => (
                <div
                  key={k}
                  className="flex items-center justify-between px-3 py-2 bg-stone-900/70 border border-stone-800 rounded text-xs"
                >
                  <span className="text-stone-300">{KEY_LABELS[k]}</span>
                  <button
                    onClick={() => setRebindingKey(k)}
                    className={`px-2.5 py-1 font-mono rounded cursor-pointer ${
                      rebindingKey === k
                        ? 'bg-amber-600 text-stone-950 font-semibold'
                        : 'bg-stone-800 text-stone-200 hover:bg-stone-700'
                    }`}
                  >
                    {rebindingKey === k ? 'Tuşa Basın...' : draft.keyBindings[k]}
                  </button>
                </div>
              ))}
            </div>
          </section>
        </div>

        <div className="flex items-center justify-between px-6 py-4 border-t border-stone-800 bg-stone-900/40">
          <button
            onClick={() => setDraft({ ...DEFAULT_SETTINGS, keyBindings: { ...DEFAULT_SETTINGS.keyBindings } })}
            className="px-3.5 py-2 text-xs text-stone-400 hover:text-stone-100 cursor-pointer"
          >
            Varsayılana Sıfırla
          </button>
          <div className="flex items-center gap-3">
            <button
              onClick={onClose}
              className="px-4 py-2 bg-stone-800 hover:bg-stone-700 text-stone-200 text-xs font-medium rounded cursor-pointer"
            >
              İptal
            </button>
            <button
              onClick={applyAndSave}
              className="px-5 py-2 bg-amber-600 hover:bg-amber-500 text-stone-950 text-xs font-semibold rounded cursor-pointer"
            >
              Kaydet ve Uygula
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
