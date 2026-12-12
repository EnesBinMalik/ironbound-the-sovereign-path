import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Flame, Shield, Sword, Thermometer } from 'lucide-react';
import { GameEngine } from '../game/GameEngine';
import { HUDState } from '../game/types';

interface GameHUDProps {
  hud: HUDState;
  engine: GameEngine;
}

const WEATHER_LABELS: Record<HUDState['weather'], string> = {
  clear: 'Açık Hava',
  rain: 'Yağmurlu',
  fog: 'Yoğun Sis',
  snowstorm: 'Kar Fırtınası',
};

function formatClock(hours: number): string {
  const h = Math.floor(hours) % 24;
  const m = Math.floor((hours - Math.floor(hours)) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export const GameHUD: React.FC<GameHUDProps> = ({ hud, engine }) => {
  const [dockCollapsed, setDockCollapsed] = useState(false);

  const hpPct = Math.max(0, Math.min(100, (hud.hp / hud.maxHp) * 100));
  const stamPct = Math.max(0, Math.min(100, (hud.stamina / hud.maxStamina) * 100));
  const durPct = Math.max(0, Math.min(100, (hud.weaponDurability / Math.max(1, hud.weaponMaxDurability)) * 100));

  const cardinals = [
    { label: 'K', deg: 0 },
    { label: 'D', deg: 90 },
    { label: 'G', deg: 180 },
    { label: 'B', deg: 270 },
  ];

  const getRelOffset = (targetDeg: number) => {
    let diff = ((targetDeg - hud.compassYaw + 540) % 360) - 180;
    return diff; // -180..180
  };

  return (
    <div className="absolute inset-0 z-10 pointer-events-none select-none">
      {/* Top-Left: Vitals & Active Quest */}
      <div className="absolute top-4 left-4 w-72 space-y-2.5">
        <div className="bg-stone-950/88 border border-stone-800/90 rounded-lg p-3 space-y-2">
          {/* Health */}
          <div>
            <div className="flex justify-between text-xs text-stone-300 mb-1">
              <span className="font-medium">Can</span>
              <span className="font-mono tabular-nums">
                {hud.hp} / {hud.maxHp}
              </span>
            </div>
            <div className="h-2 bg-stone-800 rounded overflow-hidden">
              <div
                className="h-full bg-red-600 transition-all duration-150"
                style={{ width: `${hpPct}%` }}
              />
            </div>
          </div>

          {/* Stamina */}
          <div>
            <div className="flex justify-between text-xs text-stone-300 mb-1">
              <span className="font-medium">
                Kondisyon {hud.exhausted ? '(Nefes Nefese)' : ''}
              </span>
              <span className="font-mono tabular-nums">
                {hud.stamina} / {hud.maxStamina}
              </span>
            </div>
            <div className="h-1.5 bg-stone-800 rounded overflow-hidden">
              <div
                className={`h-full transition-all duration-150 ${hud.exhausted ? 'bg-amber-700' : 'bg-emerald-500'}`}
                style={{ width: `${stamPct}%` }}
              />
            </div>
          </div>

          {/* Weapon Sharpness & Body Temp metadata */}
          <div className="pt-1 flex items-center justify-between text-xs text-stone-400 border-t border-stone-800/80 tabular-nums">
            <span className="flex items-center gap-1.5 truncate max-w-[165px]">
              <Sword className="w-3.5 h-3.5 text-amber-500 shrink-0" />
              <span className="truncate">{hud.weaponName}</span>
            </span>
            <span className={durPct < 30 ? 'text-red-400 font-mono' : 'text-stone-300 font-mono'}>
              %{Math.round(durPct)}
            </span>
          </div>

          <div className="flex items-center justify-between text-xs text-stone-400 tabular-nums">
            <span className="flex items-center gap-1">
              <Thermometer className={`w-3.5 h-3.5 ${hud.bodyTemp < 34.5 ? 'text-sky-400' : 'text-amber-400'}`} />
              <span>{hud.bodyTemp.toFixed(1)}°C</span>
            </span>
            <span>
              {hud.totalWeight} / {hud.maxWeight} kg {hud.overencumbered ? '(Ağır)' : ''}
            </span>
          </div>
        </div>

        {/* Active Quest Summary */}
        <div className="bg-stone-950/85 border border-stone-800/80 rounded-lg px-3 py-2.5">
          <div className="text-[11px] font-medium text-amber-500 truncate">{hud.activeQuestTitle}</div>
          <div className="text-xs text-stone-200 mt-0.5 leading-snug">{hud.activeQuestObjective}</div>
        </div>
      </div>

      {/* Top-Center: Compass Strip & Region Info */}
      <div className="absolute top-4 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1.5 w-80 md:w-96">
        <div className="relative w-full h-7 bg-stone-950/88 border border-stone-800/90 rounded overflow-hidden">
          <div className="absolute left-1/2 top-0 bottom-0 w-px bg-amber-500/70 z-10" />
          {cardinals.map((c) => {
            const off = getRelOffset(c.deg);
            if (Math.abs(off) > 75) return null;
            return (
              <span
                key={c.label}
                className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 text-xs font-semibold text-stone-300 font-mono"
                style={{ left: `${50 + (off / 75) * 46}%` }}
              >
                {c.label}
              </span>
            );
          })}
          {hud.waypoints.map((wp) => {
            const off = getRelOffset(wp.angleDeg);
            const clamped = Math.max(-72, Math.min(72, off));
            return (
              <span
                key={wp.id}
                title={wp.label}
                className={`absolute top-1/2 -translate-y-1/2 -translate-x-1/2 text-[11px] font-bold font-mono tabular-nums ${
                  wp.isMain ? 'text-amber-400' : 'text-sky-400'
                }`}
                style={{ left: `${50 + (clamped / 75) * 46}%` }}
              >
                ◆ {wp.distance}m
              </span>
            );
          })}
        </div>

        <div className="flex items-center gap-2 text-xs text-stone-300 bg-stone-950/75 px-3 py-1 rounded border border-stone-800/60 tabular-nums">
          <span className="font-medium text-stone-100">{hud.regionName}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono">{formatClock(hud.worldTimeHours)}</span>
          <span aria-hidden="true">·</span>
          <span>{WEATHER_LABELS[hud.weather]}</span>
        </div>

        {/* Boss Health Bar */}
        {hud.activeBoss && (
          <div className="mt-2 w-full bg-stone-950/92 border border-red-900/70 rounded-lg px-4 py-2.5">
            <div className="flex items-center justify-between text-xs mb-1">
              <span className="font-display font-semibold text-red-300">
                {hud.activeBoss.name} {hud.activeBoss.phase === 2 ? '— Aşama II' : ''}
              </span>
              <span className="font-mono text-stone-300 tabular-nums">
                {hud.activeBoss.hp} / {hud.activeBoss.maxHp}
              </span>
            </div>
            <div className="h-2.5 bg-stone-900 rounded overflow-hidden">
              <div
                className="h-full bg-red-600 transition-all duration-150"
                style={{ width: `${(hud.activeBoss.hp / hud.activeBoss.maxHp) * 100}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Top-Right: Silver, Mastery, Quick Navigation */}
      <div className="absolute top-4 right-4 flex flex-col items-end gap-2 pointer-events-auto">
        <div className="bg-stone-950/88 border border-stone-800/90 rounded-lg px-3.5 py-2 flex items-center gap-3 text-xs text-stone-200 tabular-nums">
          <span>Sv. {hud.level}</span>
          <span aria-hidden="true" className="text-stone-600">·</span>
          <span className="text-amber-400 font-semibold font-mono">{hud.silver} Akçe</span>
          <span aria-hidden="true" className="text-stone-600">·</span>
          <span className="text-emerald-400 font-mono">{hud.masteryPoints} Ustalık</span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={() => engine.toggleModal('inventory')}
            className="px-2.5 py-1.5 bg-stone-950/88 hover:bg-stone-800 border border-stone-800 text-xs text-stone-200 rounded cursor-pointer"
          >
            Envanter (Tab)
          </button>
          <button
            onClick={() => engine.toggleModal('skills')}
            className="px-2.5 py-1.5 bg-stone-950/88 hover:bg-stone-800 border border-stone-800 text-xs text-stone-200 rounded cursor-pointer"
          >
            Yetenek (K)
          </button>
          <button
            onClick={() => engine.toggleModal('quests')}
            className="px-2.5 py-1.5 bg-stone-950/88 hover:bg-stone-800 border border-stone-800 text-xs text-stone-200 rounded cursor-pointer"
          >
            Görev (J)
          </button>
          <button
            onClick={() => engine.toggleModal('map')}
            className="px-2.5 py-1.5 bg-stone-950/88 hover:bg-stone-800 border border-stone-800 text-xs text-stone-200 rounded cursor-pointer"
          >
            Harita (M)
          </button>
        </div>

        {/* Notifications */}
        <div className="mt-1 flex flex-col items-end gap-1.5 pointer-events-none">
          {hud.notifications.map((n) => (
            <div
              key={n.id}
              className={`px-3 py-1.5 rounded text-xs font-medium border ${
                n.tone === 'success'
                  ? 'bg-emerald-950/90 border-emerald-700/70 text-emerald-200'
                  : n.tone === 'warn'
                    ? 'bg-red-950/90 border-red-800/70 text-red-200'
                    : 'bg-stone-950/90 border-stone-700 text-stone-200'
              }`}
            >
              {n.text}
            </div>
          ))}
        </div>
      </div>

      {/* Center Crosshair & Interaction Prompt */}
      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center">
        <div
          className={`rounded-full transition-all duration-100 ${
            hud.parryFlash
              ? 'w-6 h-6 border-2 border-amber-400 bg-amber-300/30'
              : hud.isAimingBow
                ? 'w-4 h-4 border border-amber-400'
                : 'w-1.5 h-1.5 bg-stone-100/70'
          }`}
        />
        {hud.interactionPrompt && (
          <div className="mt-8 px-3.5 py-1.5 bg-stone-950/92 border border-amber-600/60 text-amber-200 text-xs font-medium rounded">
            {hud.interactionPrompt}
          </div>
        )}
        {!hud.pointerLocked && (
          <div className="mt-4 px-3 py-1 bg-stone-950/80 border border-stone-800 text-stone-300 text-xs rounded">
            Fare ile bakış için ekrana tıklayın · Duraklatma: ESC
          </div>
        )}
      </div>

      {/* Collapsible Bottom Dock: Quick Slots + Controls */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex flex-col items-center pointer-events-auto">
        <button
          onClick={() => setDockCollapsed((c) => !c)}
          className="mb-1 flex items-center gap-1 px-3 py-0.5 bg-stone-950/85 border border-stone-800 rounded-t text-[11px] text-stone-400 hover:text-stone-100 cursor-pointer"
        >
          {dockCollapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          <span>{dockCollapsed ? 'Hızlı Yuvaları Göster' : 'Paneli Gizle'}</span>
        </button>

        {!dockCollapsed && (
          <div className="bg-stone-950/90 border border-stone-800 rounded-lg px-4 py-2.5 flex flex-col items-center gap-2">
            <div className="flex items-center gap-2.5">
              {hud.quickSlotItems.map((slot, idx) => (
                <button
                  key={idx}
                  onClick={() => engine.useQuickSlot(idx)}
                  className="w-28 px-2.5 py-1.5 bg-stone-900 hover:bg-stone-800 border border-stone-700/80 rounded text-left cursor-pointer"
                >
                  <div className="flex justify-between text-[11px] text-amber-500 font-mono tabular-nums">
                    <span>[{idx + 1}]</span>
                    <span>x{slot.quantity}</span>
                  </div>
                  <div className="text-[11px] text-stone-200 truncate mt-0.5">
                    {slot.name || 'Boş'}
                  </div>
                </button>
              ))}
              <div className="pl-2 border-l border-stone-800 flex items-center gap-3 text-xs text-stone-300 tabular-nums">
                <span className="flex items-center gap-1" title="Oklar">
                  <Shield className="w-3.5 h-3.5 text-stone-400" />
                  <span>Ok: {hud.arrowsCount}</span>
                </span>
                <span className="flex items-center gap-1" title="Meşale">
                  <Flame className={`w-3.5 h-3.5 ${hud.torchLit ? 'text-amber-400' : 'text-stone-600'}`} />
                  <span>[F]</span>
                </span>
              </div>
            </div>

            <div className="text-[11px] text-stone-400 flex flex-wrap justify-center gap-x-3 gap-y-0.5">
              <span>Sol Tık: Hafif / Basılı: Ağır Saldırı</span>
              <span>·</span>
              <span>Sağ Tık: Blok / Milisaniye Parry</span>
              <span>·</span>
              <span>Q: Yay / Kalkan</span>
              <span>·</span>
              <span>Alt: Yuvarlanma</span>
              <span>·</span>
              <span>C: Gizlilik</span>
              <span>·</span>
              <span>R: Bileyle</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
