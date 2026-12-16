# Taslak — UI ve Etkileşim Stabilizasyonu Uygulama Planı

**Spec:** `docs/superpowers/specs/2026-12-17-ui-command-stabilization-design.md`

## Görevler

1. **Embed fabrikası (TDD):** `tests/embedBuilder.test.js` marka footer'ı (`footer • Taslak`), güvenli alan kısaltması ve varyant renkleri için güncellenir; `src/utils/embedBuilder.js` uygulanır.
2. **Yanıt yardımcısı + router:** `tests/stabilization.test.js` respond akışı, bilinmeyen komut/buton yanıtı, deferred hata `editReply` ve handler hata embed'ini doğrular; `src/utils/respond.js` eklenir, `src/events/interaction/interactionCreate.js` güncellenir.
3. **Komutlar ve örnek buton:** `/ping`, `/help`, `exampleButton` marka footer'lı embed kullanır; help alanları `field()` ile sınırlandırılır; testler eklenir.
4. **Dokümantasyon, sürüm, yayın:** README + `package.json` `1.3.0`; `npm test`, `npm run lint`, `npm run format:check`; commit, `v1.3.0` tag, push; vault notları güncellenir.
