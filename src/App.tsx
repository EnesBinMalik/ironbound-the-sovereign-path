/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import { useEffect, useRef, useState } from 'react';
import { GameHUD } from './components/GameHUD';
import { GameModals } from './components/GameModals';
import { MainMenu } from './components/MainMenu';
import { SettingsModal } from './components/SettingsModal';
import { ActiveModal, GameEngine } from './game/GameEngine';
import { DialogueNode, HUDState } from './game/types';

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<GameEngine | null>(null);

  const [engineReady, setEngineReady] = useState(false);
  const [hud, setHud] = useState<HUDState | null>(null);
  const [activeModal, setActiveModal] = useState<ActiveModal>(null);
  const [dialogueNode, setDialogueNode] = useState<DialogueNode | undefined>(undefined);
  const [showSettings, setShowSettings] = useState(false);
  const [refreshToken, setRefreshToken] = useState(0);

  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const engine = new GameEngine(mount, {
      onHUDUpdate: (nextHud) => setHud(nextHud),
      onModalChange: (modal, dNode) => {
        setActiveModal(modal);
        setDialogueNode(dNode);
      },
      onPhaseChange: () => {
        setRefreshToken((t) => t + 1);
      },
    });
    engineRef.current = engine;
    setEngineReady(true);
    engine.pushHUD();

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  const triggerRefresh = () => {
    setRefreshToken((t) => t + 1);
    engineRef.current?.pushHUD();
  };

  const engine = engineRef.current;

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-stone-950">
      {/* Dedicated isolated Three.js WebGL canvas mount */}
      <div ref={canvasMountRef} className="absolute inset-0 w-full h-full" />

      {/* Main Menu over live 3D campfire + stone fortress diorama */}
      {engineReady && engine && (!hud || hud.phase === 'menu') && (
        <MainMenu
          engine={engine}
          onOpenSettings={() => setShowSettings(true)}
          refreshToken={refreshToken}
          onRefresh={triggerRefresh}
        />
      )}

      {/* Active Gameplay Minimalist HUD */}
      {engineReady && engine && hud && hud.phase === 'playing' && (
        <GameHUD hud={hud} engine={engine} />
      )}

      {/* Cinematics, Pause, Death, and Interactive RPG Overlays */}
      {engineReady && engine && hud && hud.phase !== 'menu' && (
        <GameModals
          engine={engine}
          hud={hud}
          activeModal={activeModal}
          dialogueNode={dialogueNode}
          onOpenSettings={() => setShowSettings(true)}
          onRefresh={triggerRefresh}
        />
      )}

      {/* System Settings Overlay */}
      {engineReady && engine && showSettings && (
        <SettingsModal
          engine={engine}
          onClose={() => {
            setShowSettings(false);
            triggerRefresh();
          }}
        />
      )}
    </div>
  );
}
