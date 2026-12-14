<div align="center">

<img src="assets/images/cat-logo.png" alt="Okumeow" width="110" />

# 📚 Okumeow

**Edebiyat severler için Letterboxd tarzı, Türkçe öncelikli mobil ve web kitap takip, okuma günlüğü ve sosyal keşif uygulaması.**

<p>
  <img src="https://img.shields.io/badge/Expo-SDK%2058-6B1D2F?style=for-the-badge&logo=expo&logoColor=white" alt="Expo SDK 58" />
  <img src="https://img.shields.io/badge/React%20Native-0.88-2A1F1D?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React Native 0.88" />
  <img src="https://img.shields.io/badge/TypeScript-6.0-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Supabase-Auth%20%26%20RLS-1F6F54?style=for-the-badge&logo=supabase&logoColor=white" alt="Supabase" />
  <img src="https://img.shields.io/badge/Gemini%202.5%20Flash-Meyav%20AI-8E5A2B?style=for-the-badge&logo=googlegemini&logoColor=white" alt="Gemini 2.5 Flash" />
</p>

<p>
  <img src="https://img.shields.io/badge/Platform-iOS%20%C2%B7%20Android%20%C2%B7%20Web-C59B5F?style=flat-square" alt="Platforms" />
  <img src="https://img.shields.io/badge/Tasar%C4%B1m-A%C3%A7%C4%B1k%20Krem%20%26%20Koyu%20Espresso-F6EFE6?style=flat-square&labelColor=1E1715" alt="Theme" />
  <img src="https://img.shields.io/badge/Lisans-MIT-6B1D2F?style=flat-square" alt="License" />
</p>

</div>

---

## ✨ Neden Okumeow?

<table>
  <tr>
    <td width="62%" valign="top">
      <ul>
        <li>🧭 <strong>14 Edebiyat Kategorisi & Akımlar:</strong> <em>Bu Hafta Popüler</em>, <em>Yeni Çıkanlar</em>, <em>Türk Edebiyatı</em>, <em>Dünya Klasikleri</em> ve daha fazlasıyla dinamik keşif rafları.</li>
        <li>✍️ <strong>Önerilen Yazarlar & Akım Sayfaları:</strong> Yuvarlak yazar portreleri, Wikipedia destekli yazar biyografileri ve edebi akım rehberleri.</li>
        <li>👥 <strong>Sosyal Raflar & Kitap Kulüpleri:</strong> <em>Arkadaşlarımın Son Okudukları</em>, <em>Arkadaşlarım Arasında Popüler</em> ve kendi kitap kulübünü kurup tartışma başlatma imkânı.</li>
        <li>🐱 <strong>Meyav (AI Okuma Asistanı):</strong> Kişisel zevk profilini analiz ederek tekrarsız, nokta atışı kitap önerileri sunan kedi asistan.</li>
        <li>📖 <strong>Okuma Günlüğü & Kitaplık:</strong> Yarım yıldızlı puanlama, alıntılar, okuma listeleri, kedi avatarları ve 4 favori kitap vitrini.</li>
      </ul>
    </td>
    <td width="38%" align="center" valign="middle">
      <img src="assets/images/ad-library-cat.jpg" alt="Okumeow Pro ve Edebiyat Salonu" width="260" />
      <br />
      <sub><em>Okumeow Edebiyat Salonu & Meyav</em></sub>
    </td>
  </tr>
</table>

---

## 🎨 Tasarım Dili ve Renk Paleti

Okumeow, uzun okuma ve keşif seanslarında gözü yormayan **Açık Krem Kağıt** ve **Koyu Espresso** temalarıyla, edebi bordo ve sıcak altın vurgularını bir araya getirir:

| Rol | Renk | Kod | Kullanım Alanı |
| :--- | :---: | :--- | :--- |
| **Açık Zemin** | <img src="https://img.shields.io/badge/%20-%23F6EFE6?style=flat-square&color=F6EFE6" /> | `#F6EFE6` | Kağıt dokulu aydınlık mod arka planı |
| **Koyu Zemin** | <img src="https://img.shields.io/badge/%20-%231E1715?style=flat-square&color=1E1715" /> | `#1E1715` | Gece modu espresso arka planı |
| **Ana Vurgu** | <img src="https://img.shields.io/badge/%20-%236B1D2F?style=flat-square&color=6B1D2F" /> | `#6B1D2F` | Edebiyat bordosu düğmeler, odak çerçeveleri |
| **İkincil Vurgu** | <img src="https://img.shields.io/badge/%20-%23C59B5F?style=flat-square&color=C59B5F" /> | `#C59B5F` | Altın rozetler, Pro vurguları ve yıldızlar |

- **Tipografi:** Başlıklar ve edebi metinlerde `EB Garamond`, logoda özel kesme harfler.
- **Mobil Deneyim:** iOS'ta `expo-glass-effect` (`Liquid Glass`), Web'de `backdrop-filter` buzlu cam yüzen alt menü ve dokunsal (`expo-haptics`) geri bildirim.

---

## 🧩 Temel Modüller ve Özellikler

| Modül | Özellikler |
| :--- | :--- |
| 🔎 **Kitap Ara** | Türkçe karakter düzleştirme (`İ/ı, ş, ğ, ç, ö, ü`), yazım hatası toleransı (Levenshtein), ISBN arama, tür kartları ve yazar kısayolları |
| 📚 **Kitap Detayı** | Çok katmanlı Türkçe içerik özeti (Open Library, Apple iTunes TR/US, Google Books, Wikipedia TR/EN, Gemini 2.5 Flash), *Nereden Satın Alınır* ve *Benzer Kitaplar* |
| 🏛️ **Kitap Kulübü** | Mevcut kulüplere katılma/ayrılma, anlık tartışma yorumları ve **+ Kulüp Kur** ile yeni kulüp oluşturma |
| ✒️ **Blog & Pro** | Okunan kitaplar için uzun inceleme/deneme yazıları yayınlama ve Okumeow Pro üyelik akışı |
| 🧠 **Keşif Motoru** | `kitap-kesfet.ts` içinde Union-Find baskı birleştirme (Work/Edition), Bayes ortalama puanlama, çeşitlilik filtresi ve kişisel zevk profili (`affinity`) |

---

## 🛠️ Teknoloji Yığını

| Katman | Teknoloji / Modül |
| :--- | :--- |
| **Çatı & Navigasyon** | Expo SDK 58, React Native 0.88, Expo Router (`src/app/`) |
| **Veritabanı & Kimlik** | Supabase Auth, PostgreSQL + RLS (`supabase/schema.sql`) |
| **Keşif & Arama Motoru** | `src/services/kitap-kesfet.ts` |
| **Kitap Veri Katmanı** | `src/services/book-api.ts` |
| **Yapay Zeka Asistanı** | `src/services/ai-assistant.ts` (Gemini 2.5 Flash + yerel zevk profili) |

<details>
<summary><strong>📁 Proje Klasör Yapısı (Genişletmek için tıkla)</strong></summary>

```text
okuboxd/
├── assets/images/          # Logo, kedi avatarları ve editoryal görseller
├── src/
│   ├── app/
│   │   ├── (tabs)/         # Keşfet, Ara, Kitaplığım, Blog, Profil sekmeleri
│   │   ├── author/[name]   # Yazar detay ve eserler sayfası
│   │   ├── book/[id]       # Kitap detay, özet, günlük ve inceleme ekranı
│   │   ├── movement/[id]   # Edebiyat akımları sayfası
│   │   └── user/[username] # Diğer kullanıcı profilleri
│   ├── components/         # Kartlar, yüzen alt menü, Meyav asistan, yan paneller
│   ├── data/               # Kedi avatarları, akımlar, yazar seçkileri
│   └── services/           # book-api.ts, kitap-kesfet.ts, ai-assistant.ts, supabase
└── supabase/schema.sql     # Veritabanı şeması ve RLS politikaları
```

</details>

---

## 🚀 Kurulum ve Çalıştırma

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

<div align="center">
  <sub><strong>Okumeow</strong> — Her sayfa bir iz bırakır. 🐾</sub>
</div>
