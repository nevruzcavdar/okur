# Okumeow

**Okumeow**, edebiyat severler için geliştirilmiş Letterboxd tarzı, Türkçe öncelikli bir **mobil ve web kitap takip, okuma günlüğü ve sosyal keşif uygulamasıdır**. Expo (SDK 58), React Native, Expo Router ve Supabase altyapısıyla geliştirilmiştir.

---

## Öne Çıkan Özellikler

- **Keşfet**
  - 14 farklı edebiyat kategorisi (*Bu Hafta Popüler*, *Yeni Çıkanlar*, *Türk Edebiyatı*, *Dünya Klasikleri*, *Fantastik*, *Bilim Kurgu*, *Polisiye & Gerilim*, *Psikoloji*, *Felsefe*, *Tarih*, *Şiir & Deneme*, *Öykü*, *Aşk & Romantik*, *Anı & Biyografi*).
  - **Önerilen Yazarlar**: Yuvarlak portreli yazar şeridi ve Wikipedia destekli özel yazar detay sayfaları.
  - **Akımları Keşfedin**: Edebiyat akımları ve seçki koleksiyonları karuseli.
  - **Sosyal Raflar**: *Arkadaşlarımın Son Okudukları* (tarih sırasıyla) ve `kitap-kesfet.ts` tabanlı *Arkadaşlarım Arasında Popüler* algoritması.
- **Kitap Ara**
  - Türkçe karakter düzleştirme (`İ/ı, ş, ğ, ç, ö, ü`), yazım hatası toleransı (Levenshtein), ISBN arama ve yayınevi/yazar kısayolları.
- **Kitap Detayı**
  - Çok katmanlı Türkçe içerik özeti (Open Library, Apple iTunes TR/US, Google Books, Wikipedia TR/EN ve Gemini 2.5 Flash içerik özeti).
  - *Okudum / Beğen / Okuyacağım* durumları, yarım yıldızlı puanlama, okuma günlüğü, alıntılar, etiketler, *Nereden Satın Alınır* ve *Benzer Kitaplar*.
- **Kitaplığım & Profil**
  - Görsel kapak ızgarası, raf filtreleri, kedi avatarı seçimi, 4 favori kitap vitrini, Supabase Auth ile giriş/kayıt, arkadaş ekleme ve kullanıcı profilleri.
- **Kitap Kulübü**
  - Mevcut kulüplere katılma/ayrılma, tartışma yorumları yazma ve **yeni kitap kulübü oluşturma**.
- **Blog & Okumeow Pro**
  - Okunan kitaplar için uzun inceleme/deneme yazıları yayınlama ve Pro üyelik akışı.
- **Meyav (Okuma Asistanı)**
  - Gemini 2.5 Flash ve `kitap-kesfet.ts` kişisel zevk profili (`buildTasteProfile` / `affinity`) destekli, tekrarsız kitap önerileri sunan kedi asistan.

---

## Teknoloji Yığını ve Mimari

| Katman | Teknoloji / Modül |
| --- | --- |
| **Çatı & Navigasyon** | Expo SDK 58, React Native 0.88, Expo Router (`src/app/`) |
| **Veritabanı & Kimlik Doğrulama** | Supabase Auth, PostgreSQL + RLS (`supabase/schema.sql`) |
| **Keşif & Arama Algoritması** | `src/services/kitap-kesfet.ts` (Union-Find baskı birleştirme, Bayes ortalaması, çeşitlilik, kişisel zevk profili) |
| **Kitap Veri Katmanı** | `src/services/book-api.ts` (Open Library, iTunes, Google Books, Wikipedia, Gemini özet) |
| **Yapay Zeka Asistanı** | `src/services/ai-assistant.ts` (Gemini 2.5 Flash + yerel zevk profili motoru) |
| **Tema & Tipografi** | Açık krem / Koyu espresso tema, `EB Garamond` tipografi, iOS Liquid Glass alt menü (`expo-glass-effect`) |

---

## Kurulum ve Çalıştırma

```bash
# 1. Bağımlılıkları yükle
npm install

# 2. Ortam değişkenlerini (.env.local) tanımla
# EXPO_PUBLIC_SUPABASE_URL=...
# EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=...
# EXPO_PUBLIC_GEMINI_API_KEY=... (opsiyonel)

# 3. Uygulamayı başlat (Web + Expo Go)
npx expo start

# 4. Kod kalitesi ve tip kontrolü
npx expo lint
npx tsc --noEmit
```
