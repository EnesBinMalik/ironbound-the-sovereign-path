import { GameSettings, KeyBindings, RegionId, SaveGameData, SaveSlotMetadata } from './types';

const SETTINGS_KEY = 'ironbound_settings_v1';
const SLOT_PREFIX = 'ironbound_save_slot_';
const ENCRYPTION_SECRET = 'ENES_OZTURK_E_STUDIOS_IRONBOUND_2026';

export const REGION_NAMES: Record<RegionId, string> = {
  green_valley: 'Yeşilvadi ve Demirci Köyü',
  misty_canyon: 'Sisli Kanyon ve Eski Taş Köprü',
  dark_mines: 'Karanlık Maden Galerileri',
  snow_citadel: 'Karlı Zirve Kalesi',
};

export const DEFAULT_KEY_BINDINGS: KeyBindings = {
  forward: 'KeyW',
  backward: 'KeyS',
  left: 'KeyA',
  right: 'KeyD',
  sprint: 'ShiftLeft',
  crouch: 'KeyC',
  jump: 'Space',
  dodge: 'AltLeft',
  interact: 'KeyE',
  torch: 'KeyF',
  sharpen: 'KeyR',
  inventory: 'Tab',
  skills: 'KeyK',
  quests: 'KeyJ',
  map: 'KeyM',
};

export const DEFAULT_SETTINGS: GameSettings = {
  graphicsQuality: 'high',
  resolutionScale: 1.0,
  fpsLimit: 60,
  mouseSensitivity: 1.0,
  masterVolume: 0.75,
  musicVolume: 0.55,
  sfxVolume: 0.85,
  keyBindings: { ...DEFAULT_KEY_BINDINGS },
};

/**
 * GameInstance_SaveSystem
 * Handles settings persistence, 3 local save slots, and authenticated XOR-encrypted .enessave files.
 */
export class GameInstance_SaveSystem {
  private settings: GameSettings;

  constructor() {
    this.settings = this.loadSettings();
  }

  public getSettings(): GameSettings {
    return {
      ...this.settings,
      keyBindings: { ...this.settings.keyBindings },
    };
  }

  public updateSettings(next: GameSettings): void {
    this.settings = {
      ...next,
      keyBindings: { ...next.keyBindings },
    };
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(this.settings));
    } catch {
      // Ignore storage quota issues gracefully
    }
  }

  private loadSettings(): GameSettings {
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      if (!raw) return { ...DEFAULT_SETTINGS, keyBindings: { ...DEFAULT_KEY_BINDINGS } };
      const parsed = JSON.parse(raw) as Partial<GameSettings>;
      return {
        ...DEFAULT_SETTINGS,
        ...parsed,
        keyBindings: {
          ...DEFAULT_KEY_BINDINGS,
          ...(parsed.keyBindings ?? {}),
        },
      };
    } catch {
      return { ...DEFAULT_SETTINGS, keyBindings: { ...DEFAULT_KEY_BINDINGS } };
    }
  }

  private computeChecksum(str: string): string {
    let hash = 2166136261;
    for (let i = 0; i < str.length; i++) {
      hash ^= str.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    return (hash >>> 0).toString(16).padStart(8, '0');
  }

  public encryptSave(data: SaveGameData): string {
    const json = JSON.stringify(data);
    const checksum = this.computeChecksum(json);
    const payload = `${checksum}|${json}`;
    const bytes = new TextEncoder().encode(payload);
    const keyBytes = new TextEncoder().encode(ENCRYPTION_SECRET);
    const cipher = new Uint8Array(bytes.length);
    for (let i = 0; i < bytes.length; i++) {
      cipher[i] = bytes[i] ^ keyBytes[i % keyBytes.length] ^ ((i * 31) & 0xff);
    }
    let binary = '';
    for (let i = 0; i < cipher.length; i++) {
      binary += String.fromCharCode(cipher[i]);
    }
    return `ENESSAVE1:${btoa(binary)}`;
  }

  public decryptSave(encoded: string): SaveGameData {
    if (!encoded.startsWith('ENESSAVE1:')) {
      throw new Error('Geçersiz .enessave dosya biçimi.');
    }
    const b64 = encoded.slice('ENESSAVE1:'.length).trim();
    const binary = atob(b64);
    const cipher = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      cipher[i] = binary.charCodeAt(i);
    }
    const keyBytes = new TextEncoder().encode(ENCRYPTION_SECRET);
    const plain = new Uint8Array(cipher.length);
    for (let i = 0; i < cipher.length; i++) {
      plain[i] = cipher[i] ^ keyBytes[i % keyBytes.length] ^ ((i * 31) & 0xff);
    }
    const payload = new TextDecoder().decode(plain);
    const sepIdx = payload.indexOf('|');
    if (sepIdx === -1) {
      throw new Error('Bozuk kayıt dosyası.');
    }
    const checksum = payload.slice(0, sepIdx);
    const json = payload.slice(sepIdx + 1);
    if (this.computeChecksum(json) !== checksum) {
      throw new Error('Kayıt dosyası bütünlük doğrulaması başarısız.');
    }
    return JSON.parse(json) as SaveGameData;
  }

  public saveToSlot(slotIndex: number, data: SaveGameData): void {
    const encrypted = this.encryptSave(data);
    localStorage.setItem(`${SLOT_PREFIX}${slotIndex}`, encrypted);
    localStorage.setItem('ironbound_last_slot', String(slotIndex));
  }

  public loadFromSlot(slotIndex: number): SaveGameData | null {
    const raw = localStorage.getItem(`${SLOT_PREFIX}${slotIndex}`);
    if (!raw) return null;
    try {
      return this.decryptSave(raw);
    } catch {
      return null;
    }
  }

  public getLastPlayedSlot(): number | null {
    const raw = localStorage.getItem('ironbound_last_slot');
    if (raw === null) return null;
    const idx = Number(raw);
    if (Number.isNaN(idx) || !this.loadFromSlot(idx)) return null;
    return idx;
  }

  public listSlots(): SaveSlotMetadata[] {
    const slots: SaveSlotMetadata[] = [];
    for (let i = 0; i < 3; i++) {
      const data = this.loadFromSlot(i);
      if (!data) {
        slots.push({ slotIndex: i, empty: true });
      } else {
        slots.push({
          slotIndex: i,
          empty: false,
          savedAt: data.savedAt,
          regionName: REGION_NAMES[data.regionId] ?? data.regionId,
          level: data.player.level,
          silver: data.player.silver,
          playTimeSeconds: data.playTimeSeconds,
          activeQuestTitle: data.activeQuestId,
        });
      }
    }
    return slots;
  }

  public deleteSlot(slotIndex: number): void {
    localStorage.removeItem(`${SLOT_PREFIX}${slotIndex}`);
  }

  public exportSaveFile(data: SaveGameData, filename = 'ironbound_kayit.enessave'): void {
    const encrypted = this.encryptSave(data);
    const blob = new Blob([encrypted], { type: 'application/octet-stream' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  public async importSaveFile(file: File): Promise<SaveGameData> {
    const text = await file.text();
    return this.decryptSave(text);
  }
}
