import React, { useRef, useState } from 'react';
import { Download, FolderOpen, Play, RotateCcw, Settings, Shield, Trash2, Upload, LogOut } from 'lucide-react';
import { GameEngine } from '../game/GameEngine';
import { SaveSlotMetadata } from '../game/types';

interface MainMenuProps {
  engine: GameEngine;
  onOpenSettings: () => void;
  refreshToken: number;
  onRefresh: () => void;
}

export const MainMenu: React.FC<MainMenuProps> = ({ engine, onOpenSettings, onRefresh }) => {
  const [showLoadPanel, setShowLoadPanel] = useState(false);
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const slots: SaveSlotMetadata[] = engine.saveSystem.listSlots();
  const lastSlot = engine.saveSystem.getLastPlayedSlot();

  const handleContinue = () => {
    if (lastSlot === null) return;
    const data = engine.saveSystem.loadFromSlot(lastSlot);
    if (data) engine.loadFromSaveData(data);
  };

  const handleLoadSlot = (idx: number) => {
    const data = engine.saveSystem.loadFromSlot(idx);
    if (data) {
      engine.loadFromSaveData(data);
    }
  };

  const handleDeleteSlot = (idx: number) => {
    engine.saveSystem.deleteSlot(idx);
    onRefresh();
  };

  const handleExportSlot = (idx: number) => {
    const data = engine.saveSystem.loadFromSlot(idx);
    if (data) {
      engine.saveSystem.exportSaveFile(data, `ironbound_slot${idx + 1}.enessave`);
    }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLoadError(null);
    try {
      const data = await engine.saveSystem.importSaveFile(file);
      engine.saveSystem.saveToSlot(0, data);
      onRefresh();
      engine.loadFromSaveData(data);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Kayıt dosyası okunamadı.');
    }
    e.target.value = '';
  };

  return (
    <div className="absolute inset-0 z-20 flex flex-col justify-between p-8 md:p-14 pointer-events-none">
      {/* Top Signature */}
      <header className="flex items-start justify-between">
        <div>
          <p className="text-xs tracking-[0.28em] text-amber-500/90 font-medium">
            ENES ÖZTÜRK SUNAR — E-STUDIOS
          </p>
          <h1 className="mt-2 font-display text-4xl md:text-5xl font-bold tracking-wide text-stone-100 max-w-2xl">
            IRONBOUND: THE SOVEREIGN PATH
          </h1>
          <p className="mt-2 text-sm text-stone-400">
            3D Açık Dünya Aksiyon-Macera · Gerçekçi Fizik ve Zanaat RPG
          </p>
        </div>
      </header>

      {/* Main Left Menu leaving center/right 3D campfire & stone fortress unobstructed */}
      <div className="flex flex-col md:flex-row items-start md:items-end justify-between gap-8">
        <nav className="w-full max-w-xs bg-stone-950/90 border border-stone-800 rounded-lg p-5 pointer-events-auto flex flex-col gap-2.5">
          <button
            onClick={() => engine.startNewGame()}
            className="w-full flex items-center justify-between px-4 py-3 bg-amber-600 hover:bg-amber-500 text-stone-950 font-semibold text-sm rounded transition-colors cursor-pointer whitespace-nowrap"
          >
            <span>Yeni Oyun</span>
            <Play className="w-4 h-4" />
          </button>

          <button
            onClick={handleContinue}
            disabled={lastSlot === null}
            className="w-full flex items-center justify-between px-4 py-2.5 bg-stone-900 hover:bg-stone-800 disabled:opacity-40 disabled:cursor-not-allowed text-stone-100 border border-stone-800 text-sm font-medium rounded transition-colors cursor-pointer whitespace-nowrap"
          >
            <span>Devam Et</span>
            <RotateCcw className="w-4 h-4 text-amber-500" />
          </button>

          <button
            onClick={() => {
              setShowLoadPanel((v) => !v);
              setShowExitConfirm(false);
            }}
            className="w-full flex items-center justify-between px-4 py-2.5 bg-stone-900 hover:bg-stone-800 text-stone-100 border border-stone-800 text-sm font-medium rounded transition-colors cursor-pointer whitespace-nowrap"
          >
            <span>Kayıt Yükle (3 Slot)</span>
            <FolderOpen className="w-4 h-4 text-stone-400" />
          </button>

          <button
            onClick={onOpenSettings}
            className="w-full flex items-center justify-between px-4 py-2.5 bg-stone-900 hover:bg-stone-800 text-stone-100 border border-stone-800 text-sm font-medium rounded transition-colors cursor-pointer whitespace-nowrap"
          >
            <span>Ayarlar</span>
            <Settings className="w-4 h-4 text-stone-400" />
          </button>

          <button
            onClick={() => {
              setShowExitConfirm(true);
              setShowLoadPanel(false);
            }}
            className="w-full flex items-center justify-between px-4 py-2.5 bg-stone-900/70 hover:bg-red-950/60 text-stone-300 hover:text-red-200 border border-stone-800 text-sm font-medium rounded transition-colors cursor-pointer whitespace-nowrap"
          >
            <span>Çıkış</span>
            <LogOut className="w-4 h-4 text-stone-400" />
          </button>
        </nav>

        {/* Save Slot Browser / Exit Panel */}
        {showLoadPanel && (
          <div className="w-full max-w-lg bg-stone-950/95 border border-stone-800 rounded-lg p-5 pointer-events-auto">
            <div className="flex items-center justify-between pb-3 border-b border-stone-800">
              <h2 className="font-display text-lg font-semibold text-stone-100">
                Kayıt Slotları (.enessave)
              </h2>
              <button
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-stone-800 hover:bg-stone-700 text-stone-200 text-xs font-medium rounded cursor-pointer whitespace-nowrap"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>.enessave Yükle</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".enessave"
                onChange={handleImportFile}
                className="hidden"
              />
            </div>

            {loadError && (
              <p className="mt-3 text-xs text-red-400">{loadError}</p>
            )}

            <div className="mt-4 flex flex-col gap-3">
              {slots.map((slot) => (
                <div
                  key={slot.slotIndex}
                  className="flex items-center justify-between gap-4 p-3.5 bg-stone-900/80 border border-stone-800 rounded"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-stone-100">
                      Slot {slot.slotIndex + 1}
                    </div>
                    {slot.empty ? (
                      <div className="text-xs text-stone-500 mt-0.5">Boş Kayıt Yuvası</div>
                    ) : (
                      <div className="text-xs text-stone-400 mt-0.5 truncate tabular-nums">
                        {slot.regionName} · Sv.{slot.level} · {slot.silver} Akçe · {slot.savedAt}
                      </div>
                    )}
                  </div>

                  {!slot.empty && (
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={() => handleLoadSlot(slot.slotIndex)}
                        className="px-3 py-1.5 bg-amber-600 hover:bg-amber-500 text-stone-950 text-xs font-semibold rounded cursor-pointer"
                      >
                        Yükle
                      </button>
                      <button
                        onClick={() => handleExportSlot(slot.slotIndex)}
                        title=".enessave olarak indir"
                        className="p-1.5 bg-stone-800 hover:bg-stone-700 text-stone-300 rounded cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDeleteSlot(slot.slotIndex)}
                        title="Kaydı sil"
                        className="p-1.5 bg-stone-800 hover:bg-red-900/70 text-stone-400 hover:text-red-200 rounded cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {showExitConfirm && (
          <div className="w-full max-w-md bg-stone-950/95 border border-stone-800 rounded-lg p-6 pointer-events-auto">
            <div className="flex items-center gap-2.5 text-amber-500">
              <Shield className="w-5 h-5" />
              <h2 className="font-display text-lg font-semibold text-stone-100">
                Oturumdan Çıkış
              </h2>
            </div>
            <p className="mt-2 text-sm text-stone-400 leading-relaxed">
              IRONBOUND: THE SOVEREIGN PATH oturumunu sonlandırmak üzeresiniz. Tüm ayarlarınız ve yerel kayıt slotlarınız güvendedir.
            </p>
            <div className="mt-4 flex items-center justify-end gap-3">
              <button
                onClick={() => setShowExitConfirm(false)}
                className="px-4 py-2 bg-stone-800 hover:bg-stone-700 text-stone-200 text-xs font-medium rounded cursor-pointer"
              >
                İptal
              </button>
              <button
                onClick={() => {
                  setShowExitConfirm(false);
                  window.location.href = 'about:blank';
                }}
                className="px-4 py-2 bg-red-700 hover:bg-red-600 text-stone-100 text-xs font-semibold rounded cursor-pointer"
              >
                Oyunu Kapat
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Subtle Bottom Attribution */}
      <footer className="flex items-center justify-between text-xs text-stone-500">
        <span>Yapımcı, Baş Mimar &amp; Yönetmen: Enes Öztürk (E-Studios)</span>
        <span>Klavye / Fare ve Gamepad Destekli</span>
      </footer>
    </div>
  );
};
