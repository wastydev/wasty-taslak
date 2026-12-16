# Taslak — UI ve Etkileşim Stabilizasyonu Tasarımı

**Tarih:** 2026-12-17

## Amaç

Discord.js v14 bot iskeletinin (`taslak`) tüm embed çıktılarını tek görsel dile kavuşturmak ve etkileşim router'ını sınır durumlarında güvenilir hale getirmek.

## Kapsam

- `src/utils/embedBuilder.js`: `BRAND = 'Taslak'` marka footer'ı, genişletilmiş `EmbedColor` paleti, `truncate()` / `field()` güvenli alan yardımcıları; `success/error/warn/info/createEmbed` imzaları korunur.
- `src/utils/respond.js`: `deferEphemeral(interaction)` ve `respond(interaction, payload)` — yeni etkileşimde `reply`, deferred'da `editReply`, yanıtlanmışta `followUp`.
- `src/events/interaction/interactionCreate.js`: bilinmeyen komut ve tanınmayan buton/menü/modal `customId`'si ephemeral hata embed'iyle yanıtlanır; handler hataları kullanıcıya embed ile döner; deferred hata `editReply` kullanır; cooldown temizleme aralığı `.unref()` edilir.
- `/ping`, `/help`, `src/components/exampleButton.js`: marka footer'lı embed'ler; `/help` görünümünde `info`, bulunamayan komutta `warn`, alanlar güvenli `field()` ile; örnek buton embed yanıtı.
- Testler: embed fabrikası, respond yardımcısı, router uç durumları, help/ping/örnek buton çıktıları.
- Dokümantasyon ve sürüm: README güncellemesi, `package.json` `1.3.0`, `v1.3.0` tag + GitHub push, Obsidian vault senkronu.

## Kapsam dışı

Yeni komut/özellik eklemek, veritabanı şeması değiştirmek, mevcut komut adlarını veya İngilizce komut açıklamalarını değiştirmek.
