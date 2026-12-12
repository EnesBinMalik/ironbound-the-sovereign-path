# IRONBOUND: THE SOVEREIGN PATH

**3D açık dünya aksiyon-macera ve zanaat RPG'si — tarayıcıda, kurulum gerektirmeden.**

[![TypeScript](https://img.shields.io/badge/TypeScript-7.0-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![Three.js](https://img.shields.io/badge/Three.js-r187-000000?logo=three.js&logoColor=white)](https://threejs.org/)
[![Vite](https://img.shields.io/badge/Vite-8.4-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.3-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Lisans](https://img.shields.io/badge/Lisans-MIT-3DA639?logo=opensourceinitiative&logoColor=white)](LICENSE)
[![Platform](https://img.shields.io/badge/Platform-Web_%2F_WebGL2-0EA5E9?logo=googlechrome&logoColor=white)](#)
[![Oyun Modu](https://img.shields.io/badge/Mod-Tek_Oyunculu-EF4444?logo=gamepad&logoColor=white)](#)

<p align="center">
  <img src="docs/ekran-1-ana-menu.png" alt="IRONBOUND ana menü: kamp ateşi, demirci kalesi ve zırhlı kahraman" width="100%" />
  <br />
  <sub><b>Ana menü.</b> Prosedürel olarak üretilen Yeşilvadi, kamp ateşi ve kale silueti; oyun içi motorun gerçek karesi.</sub>
</p>

IRONBOUND, tek bir geliştiricinin elinden çıkmış, **sıfırdan yazılmış bir 3D oyun motoru katmanı** üzerinde çalışan bir aksiyon-RPG deneyimidir. Dört bölge, dört boss, ağırlıklı envanter, zanaat, dallanan yetenek ağacı, gün-gece döngüsü, dinamik hava ve vücut sıcaklığı simülasyonu aynı tarayıcı sekmesinde birleşir.

Oyunun tüm 3D modelleri, dokuları ve sesleri **çalışma zamanında üretilir**; projede harici model, doku veya ses dosyası yoktur. React yalnızca arayüzü yönetir; dünya, fizik, savaş ve kayıt sistemleri saf TypeScript + Three.js ile çalışır.

> **Durum:** Tek oyunculu, tamamlanmış bir oynanabilir sürüm. Çok oyunculu mod, bulut kayıt ve mobil dokunmatik kontrol kapsam dışıdır.

---

## İçindekiler

- [Öne çıkan özellikler](#öne-çıkan-özellikler)
- [Dünya ve bölgeler](#dünya-ve-bölgeler)
- [Savaş sistemi](#savaş-sistemi)
- [Hayatta kalma simülasyonu](#hayatta-kalma-simülasyonu)
- [Zanaat, envanter ve yetenekler](#zanaat-envanter-ve-yetenekler)
- [Kontroller](#kontroller)
- [Arayüz](#arayüz)
- [Teknik mimari](#teknik-mimari)
- [Formüller ve sabitler](#formüller-ve-sabitler)
- [Kayıt sistemi](#kayıt-sistemi)
- [Kurulum](#kurulum)
- [Performans ve uyumluluk](#performans-ve-uyumluluk)
- [Lisans](#lisans)

---

## Öne çıkan özellikler

| Alan | Uygulama |
|---|---|
| **Dünya** | 4 el yapımı bölge, yükseklik fonksiyonu tabanlı arazi, taş köprü, kale, maden galerileri, su ve tırmanma noktaları |
| **Savaş** | Hafif/ağır saldırı, kombo, kalkan bloğu, 240 ms'lik parry penceresi, riposte, yay ve hançer balistiği |
| **Düşmanlar** | 14 düzenli düşman/hayvan + 4 boss; devriye, takip, kuşatma ve faz geçişi davranışları |
| **Hayatta kalma** | 24 saatlik gün döngüsü, bölgeye göre hava, ıslaklık, vücut sıcaklığı ve hipotermi hasarı |
| **Zanaat** | 30 eşya, 13 tarif, demirci ocağı, ağırlıklı envanter (35 kg / 53 kg), ekipman ve dayanıklılık |
| **Gelişim** | 3 dallı yetenek ağacı (12 düğüm), seviye sistemi, ustalık puanı, gümüş akçe ekonomisi |
| **Görevler** | 7 görev (5 ana + 2 yan), dallanan NPC diyalogları, pusula işaretçileri |
| **Kayıt** | 3 yerel slot, `.enessave` dışa/içe aktarma, XOR + FNV-1a bütünlük kontrolü |
| **Ses** | Web Audio API ile tamamen sentezlenmiş rüzgâr, ayak sesi, kılıç, yay ve çevre sesleri |
| **Girdi** | Klavye + fare ve Gamepad API desteği; tuş atamaları ayarlardan değiştirilebilir |

---

## Dünya ve bölgeler

<p align="center">
  <img src="docs/ekran-2-yetenek-agaci.png" alt="IRONBOUND yetenek ağacı: Savaş Sanatı, Zanaatkârlık ve Çeviklik dalları" width="100%" />
  <br />
  <sub><b>Yetenek ağacı.</b> Üç uzmanlık dalı, ustalık puanı maliyetleri ve oyun içi açıklamalar; gerçek arayüz karesi.</sub>
</p>

| Bölge | Atmosfer | Tehlike | Boss |
|---|---|---|---|
| **Yeşilvadi ve Demirci Köyü** | Berrak/gün ışığı, orman, dere | Haydutlar, kurt sürüsü, boz ayı | Ağır Zırhlı Haydut Lideri — 260 HP |
| **Sisli Kanyon ve Eski Taş Köprü** | Sis, yağmur, dik yamaçlar | Mızrakçılar, okçular, uçurum | Kanyon Muhafızı — 340 HP |
| **Karanlık Maden Galerileri** | Sürekli sis, düşük ışık | Yağmacılar, dar geçitler, derin su | Zırhlı Maden Golemi — 460 HP |
| **Karlı Zirve Kalesi** | Kar fırtınası, dondurucu soğuk | Sur okçuları, hipotermi | Kuzey Kalesi Başkomutanı — 580 HP, 2 faz |

Bölgeler `WorldBuilder` içinde yükseklik fonksiyonu, prop yerleşimleri ve çarpışma kutularıyla tanımlanır. Keşfedilen her bölge görev ilerlemesine işlenir; pusula ve harita, aktif görevin hedefini gösterir.

---

## Savaş sistemi

- **Hafif saldırı:** Sol tık; 2,75 m erişim, 151° ön yay.
- **Ağır saldırı:** Sol tuşu **≥ 0,32 s** basılı tut; 3,1 m erişim, kalkanı kırar; zırh delme yeteneğiyle daha fazla hasar verir.
- **Parry:** Sağ tuşla kalkanı kaldırdıktan sonraki **ilk 0,24 s**. Zamanlama tutarsa hit-stop oluşur ve düşman sersemler.
- **Riposte:** Sersemlemiş düşmana vuruş; hasar **×1,75** (yetenekle **×2,2**).
- **Okçuluk:** Sağ tuşla nişan al, sol tuşu bırakarak at. Çekiş süresi hızı (36 → 52 m/s) ve hasarı (**×0,65 → ×1,30**) belirler.
- **Balistik:** Oklar 9,8 m/s² yerçekimi ve rüzgâr sürüklenmesiyle sapar; kafadan vuruş **×1,85** hasar verir.
- **Hançer:** `G` ile fırlatılır; 26 m/s, sabit 28 hasar.

Düşman AI'si mesafeye, görüş hattına ve bölgeye göre devriye, kuşatma, blok ve okçu davranışları arasında geçiş yapar. Dördüncü boss, canının %50'sinde ikinci faza geçerek saldırı hızını ve baskısını artırır.

---

## Hayatta kalma simülasyonu

| Değişken | Davranış |
|---|---|
| **Gün döngüsü** | 1 oyun saati = 30 gerçek saniye; tam gün 12 gerçek dakika |
| **Hava** | Bölgeye göre olasılıklı geçiş: açık, yağmur, sis, kar fırtınası |
| **Ortam sıcaklığı** | Yeşilvadi 17 °C, Kanyon 11 °C, Madenler 9 °C, Karlı Zirve −11 °C |
| **Gece etkisi** | 20:00–06:00 arası −6 °C |
| **Yağmur / kar** | −3 °C / −7 °C |
| **Islaklık** | Yağmurda +0,14/sn; ateş yanında −0,28/sn; normalde −0,04/sn |
| **Vücut sıcaklığı** | Ateş +18 °C, meşale +3,5 °C, soğuk direnci ×2,2 eşdeğeri ısı |
| **Hipotermi** | 33,5 °C altında her 2 saniyede 4 HP hasar |

Sıcaklık dengesi, ortam koşullarına yumuşak yaklaşan bir hedef değere doğru ilerler; ateş başında ısınma hızı 0,45, normalde 0,14'tür. Kürk pelerin ve kalın zırh, `getColdResistance()` üzerinden hesaba katılır.

---

## Zanaat, envanter ve yetenekler

- **Ağırlıklı envanter:** Toplam ağırlık 35 kg'ı aşınca koşu ve zıplama kısıtlanır; hız 2,1 m/s ile sınırlanır. `craft_pack_mule` yeteneği kapasiteyi 53 kg'a çıkarır.
- **Ekipman:** Kafa, göğüs, eldiven, bot ve sol el (kalkan/yay) yuvaları; silah hasarı ve zırh değerleri eşya tanımından gelir.
- **Dayanıklılık:** Her vuruş silahı aşındırır (hafif −1,4, ağır −2,5); bileme taşı ile onarılır.
- **Zanaat:** 13 tarif; demirci ocağı yakınında hammadde + gümüş akçe ile üretim.
- **Yetenek ağacı:** Savaş Sanatı, Zanaatkârlık ve Hayatta Kalma, Çeviklik ve Okçuluk olmak üzere 3 dal ve 12 düğüm.
- **Ekonomi:** Düşman başına 18, boss başına 85 gümüş; görev ödülleri ve satıcı alım-satımı.
- **Seviye:** Öldürme başına 35 XP (boss 120 XP); eşik `seviye × 100`; her seviyede +1 ustalık puanı.

---

## Kontroller

| Girdi | İşlev |
|---|---|
| `W` `A` `S` `D` | Hareket |
| `Shift` | Koşma (stamina tüketir) |
| `C` | Eğilme / gizlilik |
| `Space` | Zıplama |
| `Alt` | Yuvarlanma (kısa dokunulmazlık) |
| **Sol tık** | Saldırı — basılı tutunca ağır saldırı |
| **Sağ tık** | Kalkan bloğu / yay nişanı |
| `G` | Fırlatma hançeri |
| `Q` | Sol el: kalkan ↔ yay |
| `E` | Etkileşim (NPC, ocak, sandık) |
| `F` | Meşale |
| `R` | Silah bileme |
| `1` – `4` | Hızlı kullanım yuvaları |
| `Tab` | Envanter |
| `K` | Yetenek ağacı |
| `J` | Görevler |
| `M` | Harita |
| `Esc` | Duraklat / ayarlar |

**Gamepad:** Sol çubuk hareket, sağ çubuk kamera, A zıplama, X saldırı, RB blok, LT koşma; bağlantı durumu HUD'da gösterilir.

---

## Arayüz

Arayüz tamamen Türkçe ve React 19 + Tailwind CSS 4 ile yazılmıştır. HUD; can, stamina, vücut sıcaklığı, ıslaklık, pusula, bölge adı, aktif görev ve hızlı yuvaları tek ekranda toplar. Envanter, zanaat, yetenek ağacı, görev günlüğü, harita, ticaret, sandık ve diyalog ekranları modal olarak açılır; oyun bu sırada güvenli biçimde duraklar.

Ayarlar ekranında grafik kalitesi, çözünürlük ölçeği, FPS sınırı, fare hassasiyeti, ana/müzik/SFX ses seviyeleri ve tuş atamaları bulunur. Tercihler `localStorage` üzerinde saklanır.

---

## Teknik mimari

```text
ironbound_-the-sovereign-path/
├─ index.html
├─ src/
│  ├─ main.tsx                    # React giriş noktası
│  ├─ App.tsx                     # Motor yaşam döngüsü + ekran yönlendirme
│  ├─ index.css                   # Tailwind 4 teması ve oyun stilleri
│  ├─ components/
│  │  ├─ MainMenu.tsx             # Ana menü, kayıt slotları, künye
│  │  ├─ GameHUD.tsx              # Can/stamina/pusula/görev HUD'ı
│  │  ├─ GameModals.tsx           # Envanter, zanaat, yetenek, harita, diyalog
│  │  └─ SettingsModal.tsx        # Grafik, ses ve tuş atamaları
│  └─ game/
│     ├─ GameEngine.ts            # Render döngüsü, kamera, giriş, orkestrasyon
│     ├─ WorldBuilder.ts          # Arazi, bölgeler, prop'lar, çarpışmalar
│     ├─ PlayerMovement_Parkour.ts# Hareket, tırmanma, yüzme, düşme hasarı
│     ├─ CombatSystem_AI.ts       # Hitbox, parry, mermi, düşman ve boss AI
│     ├─ Inventory_Crafting_Skills.ts # Eşya, tarif, ağırlık, yetenekler
│     ├─ Quest_Dialogue_World.ts  # Görev, diyalog, saat, hava, sıcaklık
│     ├─ GameInstance_SaveSystem.ts # 3 slot, şifreli .enessave
│     ├─ HUD_And_AudioManager.ts  # HUD durumu, Web Audio, gamepad
│     ├─ ProceduralModels.ts      # Canvas dokuları + eklemli modeller
│     └─ types.ts                 # Paylaşılan tip sözleşmeleri
└─ docs/                          # README ekran görüntüleri
```

**Katman sınırları:** `GameEngine` tek bir `requestAnimationFrame` döngüsü çalıştırır ve alt sistemleri sırayla günceller. React, motorun ürettiği `HUDState` anlık görüntüsünü çizer; oyun mantığı bileşenlere sızmaz. Three.js sahnesi ile DOM arayüzü tamamen ayrıdır.

**Prosedürel üretim:** `ProceduralModels.ts`, canvas üzerinde taş, ahşap, kürk ve metal dokuları üretir; gövde, uzuv, kalkan, yay ve silahları eklemli hiyerarşiler olarak kurar. Bu sayede proje ikili varlık içermez ve tek bir JS paketiyle çalışır.

---

## Formüller ve sabitler

| Sistem | Değer / formül |
|---|---|
| Yerçekimi | `20,5 m/s²` |
| Düşme hasarı | `h > 6,5 m` ise `yuvarla((h − 6,0) × 9,5)` |
| Yürüme / koşu | `4,6` / `7,9 m/s` |
| Gizlilik / blok / su | `2,6` / `2,5` / `3,1 m/s` |
| Aşırı yük hızı | `≤ 2,1 m/s` |
| Stamina | Koşu `−16/s`; yenilenme `+22/s` (bitkin `+12/s`, suda `+10/s`) |
| Yuvarlanma | `−22` stamina (`−15` yetenekle), `0,28 s` dokunulmazlık (`0,38 s`) |
| Parry penceresi | `0,24 s` |
| Riposte çarpanı | `×1,75` / yetenekle `×2,2` |
| Ağır saldırı | `×1,45` / zırh delme yeteneğiyle `×1,75` |
| Kombo 3. vuruş | `×1,25` |
| Koşarken vuruş | `×1,2` |
| Kalkan blok azaltması | Hasar `×0,28` |
| Ok hızı / hasarı | `36 + çekiş×16 m/s`; `×0,65 + çekiş×0,65` |
| Kafadan vuruş | `×1,85` |
| Envanter kapasitesi | `35 kg` / yetenekle `53 kg` |
| Seviye eşiği | `seviye × 100 XP` |
| Gün uzunluğu | `24 oyun saati = 720 gerçek saniye` |

---

## Kayıt sistemi

- **3 yerel slot** `localStorage` altında `ironbound_save_slot_0..2` anahtarlarıyla tutulur.
- Kayıtlar `ENESSAVE1:` öneki + Base64 gövde olarak saklanır.
- Her kayıt, FNV-1a tabanlı 8 haneli sağlama toplamı ile imzalanır; bozulmuş dosya yüklenmez.
- `.enessave` dosyası indirilebilir ve başka bir tarayıcıya taşınabilir.
- **Not:** XOR + sağlama toplamı bir bütünlük/karartma katmanıdır; kriptografik güvenlik iddiası taşımaz.

---

## Kurulum

**Gereksinimler:** Node.js 20+, npm 10+ ve WebGL2 destekleyen güncel bir tarayıcı.

```bash
git clone https://github.com/EnesBinMalik/ironbound-the-sovereign-path.git
cd ironbound-the-sovereign-path
npm install
npm run dev
```

Varsayılan adres: **http://localhost:3000**

Üretim derlemesi:

```bash
npm run build     # dist/ üretir
npm run preview   # derlemeyi yerel olarak sunar
npm run lint      # tsc --noEmit ile tip denetimi
```

Projede özel bir `.env` değişkeni veya API anahtarı gerekmez; tüm sistemler istemci tarafında çalışır.

---

## Performans ve uyumluluk

- Yüksek kalitede 2048², düşük kalitede 1024² gölge haritası; yazılımsal WebGL algılanırsa gölgeler otomatik kapanır.
- Çözünürlük ölçeği ve FPS sınırı ayarlardan değiştirilebilir; varsayılan 60 FPS.
- Dünya tek sahnede kurulur; bölge geçişlerinde yeniden yükleme ekranı yoktur.
- Sesler ilk kullanıcı etkileşiminde başlatılır (tarayıcı otomatik oynatma politikası).
- Chrome ve Edge üzerinde test edilmiştir; Firefox/Safari ve gamepad davranışı tarayıcı ve cihaz sürücüsüne bağlıdır.

---

## Lisans

Bu proje **MIT Lisansı** ile lisanslanmıştır. Ayrıntılar için [LICENSE](LICENSE) dosyasına bakın.

**Geliştirici:** Enes Öztürk — E-Studios  
**Teknoloji:** TypeScript · React 19 · Three.js · Vite · Tailwind CSS 4  
**Telif:** © 2026 Enes Öztürk
