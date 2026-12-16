# Discord.js v14 Bot Taslağı

Discord.js v14 için **modüler ve genişletilebilir** bir bot iskeleti. Amaç
hazır bir bot sunmak değil; komut, event ve etkileşim yönetimini denemiş,
üzerine özellik eklemeye uygun bir başlangıç noktası vermek. Tek süreç,
SQLite ve isteğe bağlı PM2 ile çalışır; sharding veya çoklu sunucu ölçekleme
içermez.

> **Sürüm 1.4.0** — `/settings` yönetim komutu, çalışan select/modal örnekleri, `npm run doctor` teşhis scripti ve `npm run check` kalite kapısı.

## Özellikler

- **ESM Modülleri** — `"type": "module"` ile yerel ES modülleri
- **Dinamik Komut Yükleyici** — `src/commands/` altındaki slash komutlarını
  recursive olarak otomatik yükler; duplicate ad ve eksik `execute`
  doğrulaması yapar
- **Kendini Güncelleyen `/help`** — Komut kayıt defterinden canlı okur, tüm
  komutları kategoriye göre gruplu listeler; komut başına detay görünümü ve
  otomatik tamamlama içerir
- **`/settings` Yönetim Komutu** — `guild_settings` deposunda `list`, `get`,
  `set`, `reset` alt komutları; JSON otomatik ayrıştırma, anahtar doğrulama,
  `ManageGuild` yetkisi ve anahtar otomatik tamamlama
- **Dinamik Etkinlik Yükleyici** — Client etkinliklerini `once`/`on`
  desteğiyle recursive olarak otomatik yükler
- **Komponent Yöneticileri** — Buton, seçim menüsü ve modal için `customId`
  prefix yönlendirmesiyle modüler handler'lar; çalışan `exampleButton`,
  `exampleSelect` ve `exampleModal` örnekleri dahil
- **Slash Komut Dağıtımı** — `npm run deploy` ile sunucuya özel (dev) veya
  global (prod) dağıtım
- **Cooldown Sistemi** — Komut ve kullanıcı bazında, bypass'a kapalı
  cooldown yönetimi
- **Yetki Kontrolleri** — Her komutta kullanıcı ve bot izni doğrulaması
- **Error Boundaries** — Her katmanda try/catch ve yapılandırılmış hata
  raporlama
- **Graceful Shutdown** — `SIGINT`/`SIGTERM` üzerinde düzgün temizlik
- **Global Hata Yakalayıcılar** — `unhandledRejection`, `uncaughtException`
  ve `client.on('error')`
- **Yapılandırılmış Logger** — Renk kodlu, zaman damgalı ve seviyeli konsol
  çıktısı
- **Embed Builder** — Standartlaştırılmış, marka footer'lı embed fabrikası
  (`success`, `error`, `warn`, `info`); güvenli alan ve kısaltma yardımcıları
  (`field`, `truncate`)
- **Etkileşim Yanıt Standardı** — `respond` yardımcısı (`reply` → `editReply`
  → `followUp`); bilinmeyen komut/komponent ve handler hataları kullanıcıya
  embed ile döner
- **SQLite Veri Katmanı** — `better-sqlite3` ile kalıcı depolama: WAL modu,
  sürümlenmiş migration runner ve sunucu bazlı key-value ayar yardımcıları
- **PM2 Yapılandırması** — Üretim için hazır process manager ayarları
- **Katı Yapılandırma Doğrulaması** — Zorunlu env değişkenleri eksikse
  hızlıca başarısız olur
- **Teşhis Scripti** — `npm run doctor`; env değişkenleri, deploy hedefi,
  SQLite bütünlüğü, migration durumu ve `guild_settings` sayısını raporlar
- **Kalite Hattı** — ESLint, Prettier, `node:test` ve GitHub Actions CI;
  `npm run check` üçünü tek komutta çalıştırır; paylaşılan test yardımcıları
  (`tests/helpers/`) sahte interaction/client üretir

## Gereksinimler

- Node.js **22 veya üzeri**
- Bir Discord uygulaması ve bot token'ı
- SQLite (harici sunucu gerekmez; `better-sqlite3` dosya tabanlı çalışır)

## Klasör Yapısı

```
src/
├── index.js                    # Ana giriş noktası, client kurulumu, graceful shutdown
├── config/
│   └── config.js               # Ortam değişkeni doğrulama ve yapılandırma
├── handlers/
│   ├── commandHandler.js       # Dinamik slash command yükleyici
│   ├── deployCommands.js       # REST komut dağıtım betiği
│   ├── eventHandler.js         # Dinamik etkinlik yükleyici (once/on)
│   └── componentHandler.js     # Buton/seçim/modal handler kayıt defteri
├── commands/
│   └── utility/
│       ├── help.js             # /help — kendini güncelleyen komut listesi
│       ├── ping.js             # /ping slash komutu
│       └── settings.js         # /settings — guild_settings list/get/set/reset
├── components/
│   ├── exampleButton.js        # Örnek buton (example:hello)
│   ├── exampleModal.js         # Örnek modal (example:modal)
│   └── exampleSelect.js        # Örnek select menü (example:select)
├── database/
│   ├── db.js                   # SQLite bağlantısı + sorgu yardımcıları
│   ├── migrate.js              # Sürümlenmiş migration runner
│   └── guildSettings.js        # Sunucu bazlı key-value ayar deposu
├── events/
│   ├── client/
│   │   └── ready.js            # ClientReady etkinliği
│   └── interaction/
│       └── interactionCreate.js # Tek noktadan etkileşim yönlendirici
└── utils/
    ├── backup.js               # WAL-güvenli SQLite yedeği
    ├── deployTarget.js         # Deploy kapsamı (guild/global) çözümleyici
    ├── doctor.js               # npm run doctor kontrolleri
    ├── embedBuilder.js         # Standartlaştırılmış embed fabrikası
    ├── interactionGate.js      # Sunucu/DM kapısı
    ├── logger.js               # Yapılandırılmış, renk kodlu logger
    └── respond.js              # Güvenli reply/editReply/followUp akışı
scripts/                        # backup-db.js, doctor.js
tests/                          # node:test testleri + helpers/ sahte interaction/client
```

## Kurulum

1. **Depoyu klonlayın**
   ```bash
   git clone https://github.com/wastydev/wasty-taslak.git
   cd wasty-taslak
   ```

2. **Bağımlılıkları yükleyin**
   ```bash
   npm ci
   ```

3. **Ortam değişkenlerini ayarlayın**
   ```bash
   cp .env.example .env
   ```
   `.env` dosyasını düzenleyin:

   | Değişken | Zorunlu | Açıklama |
   |---|---|---|
   | `DISCORD_TOKEN` | Evet | Bot token'ı |
   | `CLIENT_ID` | Evet | Uygulama (client) ID'si |
   | `DEV_GUILD_ID` | Development'ta evet | Komutların dağıtılacağı test sunucusu |
   | `OWNER_ID` | Hayır | `devOnly` komutlar için bot sahibi ID'si |
   | `NODE_ENV` | Hayır | `development` (varsayılan) veya `production` |

4. **Bir Discord uygulaması oluşturun**
   - [Discord Developer Portal](https://discord.com/developers/applications)
     adresine gidin
   - Yeni bir uygulama oluşturun
   - **Application ID** değerini `CLIENT_ID` alanına kopyalayın
   - **Bot Token** değerini `DISCORD_TOKEN` alanına kopyalayın

   Varsayılan intentler yalnızca `Guilds` ve `GuildMessages`'tir; privileged
   intent gerekmez. Mesaj içeriği okuyan bir özellik ekleyecekseniz
   Portal'dan `MESSAGE CONTENT INTENT`'i açıp `src/index.js` içine
   `GatewayIntentBits.MessageContent` ekleyin. Üye olayları için aynı şekilde
   `SERVER MEMBERS INTENT` + `GatewayIntentBits.GuildMembers` gerekir.
   `MESSAGE CONTENT` 100+ sunucuda Discord onayı ister.

5. **Slash komutlarını dağıtın**
   ```bash
   # Development: .env içinde DEV_GUILD_ID dolu olmalı
   npm run deploy

   # Production: .env içinde NODE_ENV=production
   npm run deploy

   # Development'ta bilinçli olarak global dağıtım
   npm run deploy -- --global
   ```
   `NODE_ENV` ve `DEV_GUILD_ID` `.env` dosyasından okunur. Komut satırında
   `NODE_ENV=development ...` yazmak Windows PowerShell'de çalışmaz; bu
   yüzden ortam değerlerini `.env` üzerinden yönetin veya `cross-env`
   kullanın.

   Development modunda `DEV_GUILD_ID` boşsa betik hata verip durur; yanlışlıkla
   global dağıtım yapmaz.

## Botu Çalıştırma

### Development
```bash
npm run dev
```
Dosya değişikliklerinde otomatik yeniden başlatma için `node --watch` kullanır.

### Production
```bash
npm start
```

### PM2 ile (VPS için önerilir)
```bash
npm install -g pm2
pm2 start ecosystem.config.cjs --env production
pm2 logs discord-bot
pm2 monit
```

## Kullanılabilir Scriptler

| Script | Açıklama |
|---|---|
| `npm start` | Botu production modunda başlatır |
| `npm run dev` | Botu dosya izleyiciyle başlatır (development) |
| `npm run deploy` | Slash komutlarını dağıtır (dev'de guild, prod'da global) |
| `npm run deploy -- --global` | Ortamdan bağımsız olarak global dağıtımı zorlar |
| `npm test` | `node:test` testlerini çalıştırır |
| `npm run lint` | ESLint denetimi |
| `npm run lint:fix` | ESLint'in düzeltebildiği sorunları düzeltir |
| `npm run format` | Prettier ile kaynak ve test dosyalarını biçimlendirir |
| `npm run format:check` | Biçimlendirmeyi denetler (CI'da çalışır) |
| `npm run backup` | SQLite veritabanını WAL-güvenli yedekler (`backups/`, son 7 dosya) |
| `npm run doctor` | Env, deploy hedefi, SQLite bütünlüğü ve migration durumunu raporlar |
| `npm run check` | `lint` + `format:check` + `test` kalite kapısını tek seferde çalıştırır |

## Veritabanı

Bot, SQLite veri katmanıyla gelir (`better-sqlite3`, WAL modu). Veritabanı
dosyası `data/bot.db` yolunda bulunur ve ilk çalıştırmada otomatik oluşturulur
— migration'lar idempotent şekilde uygulanır ve bir `migrations` tablosunda
takip edilir.

- `src/database/db.js` — Bağlantı ve `run`/`get`/`all` sorgu yardımcıları
- `src/database/migrate.js` — Şemayı geliştirmek için `MIGRATIONS` listesine
  yeni bir kayıt ekleyin; uygulanmış bir migration'ı asla düzenlemeyin
- `src/database/guildSettings.js` — `getGuildSetting`, `setGuildSetting`,
  `getAllGuildSettings` yardımcıları. Değerler JSON olarak saklanır,
  dolayısıyla her serileştirilebilir değer güvenle dolaşır. Anahtara `null`
  atamak kaydı siler.
- `/settings` komutu bu depoyu yönetir: `list`, `get key`, `set key value`
  (geçerli JSON otomatik ayrıştırılır; `null` düz metin olarak saklanır),
  `reset key`. Anahtarlar `a-z0-9_.:-` karakterlerinden oluşur (en fazla 64).

Bağlantı, komutlar yüklenmeden önce açılır ve graceful shutdown'da kapatılır.

## Yeni Komut Ekleme

1. `src/commands/<kategori>/` altında yeni bir dosya oluşturun (örn.
   `src/commands/moderation/kick.js`)
2. Şu özellikleri dışa aktarın:
   - `data` — Bir `SlashCommandBuilder` örneği
   - `cooldown` — Saniye cinsinden cooldown (opsiyonel, varsayılan 3)
   - `category` — Komut kategorisi metni
   - `devOnly` — Boolean, bot sahibiyle sınırlar
   - `guildOnly` — Boolean, varsayılan `true`: komut yalnız sunucuda çalışır;
     DM'e açmak için `false` yapın
   - `userPermissions` — Gerekli Discord izinleri dizisi
   - `botPermissions` — Bot için gerekli Discord izinleri dizisi
   - `execute(interaction, client)` — Komutu çalıştıran async fonksiyon
   - `autocomplete(interaction, client)` — Opsiyonel otomatik tamamlama
     handler'ı

Komut yükleyici komutunuzu otomatik keşfeder ve kaydeder. `/help` komutu canlı
komut kayıt defterinden okuduğu için her yeni komut listeye ve otomatik
tamamlamaya ekstra bir iş yapmadan dahil olur.

> **Not:** `execute` fonksiyonu eksik olan veya geçersiz metadata dışa aktaran
> komutlar, ileride botu çökertmek yerine startup'ta net bir log mesajıyla
> reddedilir.

## Yeni Etkinlik Ekleme

1. `src/events/client/` veya `src/events/interaction/` altında yeni bir
   dosya oluşturun
2. Şunları dışa aktarın:
   - `name` — Etkinlik adı (örn. `ready`, `messageCreate`)
   - `once` — Boolean; `true` ise `client.on()` yerine `client.once()`
     kullanılır
   - `execute(...args, client)` — Etkinliği işleyen async fonksiyon

Etkinlik yükleyici etkinliğinizi otomatik kaydeder.

## Yeni Komponent Ekleme

1. `src/components/` altında yeni bir dosya oluşturun (örnekler:
   `exampleButton.js`, `exampleSelect.js`, `exampleModal.js`)
2. Şunları dışa aktarın:
   - `kind` — `'button'`, `'selectMenu'` veya `'modal'`
   - `customId` — Eşleşecek `customId` (tam veya prefix)
   - `execute(interaction, client)` — Komponenti işleyen async fonksiyon

`loadComponents()` startup'ta klasörü tarar ve handler'ları kaydeder;
`src/components/` yoksa sessizce 0 komponent yüklenir.

## Yedekleme

`npm run backup`, `src/utils/backup.js` üzerinden SQLite'ın online backup
API'siyle tutarlı bir kopya alır, kopyayı `PRAGMA integrity_check` ile
doğrular ve `backups/` altında en yeni `BACKUP_RETENTION` (varsayılan 7)
dosyayı tutar. Yedek tek dosyadır (WAL yan dosyası bırakmaz).

## Görsel Kimlik ve Etkileşim Standardı

- **Marka footer'ı:** Tüm embed'ler `src/utils/embedBuilder.js` üzerinden üretilir; footer `Taslak` markasıyla biter (`Requested by ... • Taslak`). Renk paleti `EmbedColor` (`SUCCESS`, `ERROR`, `WARN`, `INFO`, `PRIMARY`, `ACCENT`, `NEUTRAL`) altında toplanır.
- **Güvenli alanlar:** Başlık ≤ 256, açıklama ≤ 4096, alan adı ≤ 256, alan değeri ≤ 1024, en fazla 25 alan; uzun değerler `…` ile kısaltılır, boş alan değerleri `—` olur.
- **Yanıt akışı:** `src/utils/respond.js` yeni etkileşimde `reply`, deferred etkileşimde `editReply`, yanıtlanmış etkileşimde `followUp` kullanır; `deferEphemeral()` tekrar defer göndermez.
- **Router davranışı:** Bilinmeyen slash komutu ve tanınmayan buton/menü/modal `customId`'si ephemeral uyarı embed'iyle yanıtlanır; komut veya komponent handler hatası kullanıcıya genel hata embed'i döner, teknik detay yalnız loglara yazılır.
- **Örnek kullanım:** `/ping`, `/help` ve `/settings` marka footer'lı embed kullanır; `exampleButton`, `exampleSelect` ve `exampleModal` embed yanıtı verir.

## Test ve CI

```bash
npm test
npm run lint
npm run format:check
npm run check   # üçünü birlikte çalıştırır
```

GitHub Actions her push ve pull request'te Node 22 ile bu üç adımı çalıştırır.

Test kapsamı (9 dosya / 38 test): deploy hedefi, embed fabrikası (marka footer'ı
+ güvenli alanlar), `respond` yardımcısı, etkileşim router'ı (bilinmeyen komut/
buton/menü/modal, deferred hata), `/ping` ve `/help` görünümleri, `/settings`
(list/get/set/reset, doğrulama, autocomplete), örnek buton/select/modal,
`npm run doctor` kontrolleri, DM/sunucu kapısı, yedekleme + bütünlük doğrulaması,
komponent yükleyici ve migration idempotentliği. Testler `tests/helpers/`
altındaki paylaşılan sahte interaction/client yardımcılarını kullanır.

## Lisans

ISC
