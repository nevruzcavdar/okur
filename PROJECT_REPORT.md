# Okur — Proje Teknik Raporu

> **Proje Adı:** Okur  
> **Platformlar:** iOS · Android · Web (Expo SDK 58 / React Native 0.88)  
> **GitHub Deposu:** https://github.com/nevruzcavdar/okur  
> **İlk Commit Tarihi:** 2026-12-09 (`8746e89` — *Initial commit*)  
> **Rapor Öncesi Commit Sayısı:** 15 Commit (Bu raporun eklenmesiyle birlikte 16+)  

---

## 1. Proje Özeti ve Amacı

**Okur**, Türkçe öncelikli, çok platformlu (iOS, Android ve Web) bir **kitap takip, okuma günlüğü ve sosyal keşif uygulamasıdır**.

Kullanıcılar uygulama üzerinden yalnızca gerçek okuma kitaplarını keşfedebilir; kitap adı, yazar veya ISBN ile arama yapabilir; okudukları ve okuyacakları kitapları kitaplıklarında düzenleyebilir; yarım yıldızlı (0.5–5.0) puanlama yapabilir; sayfa numaralı alıntılar ve uzun blog yazıları paylaşabilir; kitap kulüplerine katılabilir ve yapay zeka okuma asistanı **Meyav**’dan kişiselleştirilmiş öneriler alabilirler.

---

## 2. Temel Özellikler

| Modül | Açıklama |
| :--- | :--- |
| **Keşfet (14 Kategori)** | *Bu Hafta Popüler, Yeni Çıkanlar, Türk Edebiyatı, Dünya Klasikleri, Fantastik, Bilim Kurgu, Polisiye & Gerilim, Psikoloji, Felsefe, Tarih, Şiir & Deneme, Öykü, Aşk & Romantik, Anı & Biyografi* rafları. |
| **Gelişmiş Arama** | Kitap adı, yazar veya ISBN ile arama; **Tümü / Kitap Adı / Yazar / ISBN** filtreleri ve Türkçe karakter normalizasyonu (`ç, ğ, ı, ö, ş, ü`). |
| **Kitap Detayı & Baskı Seçici** | Kapak, yazar, yayın tarihi, sayfa sayısı, kategoriler, Gemini AI tarafından üretilen spoiler içermeyen orta uzunlukta Türkçe özet, **yayınevi/baskı değiştirme penceresi** ve **Benzer Kitaplar** rafı. |
| **Kitaplığım & Okuma Günlüğü** | *Okudum*, *Okuyacağım* ve *Favoriler* rafları; 0.5–5.0 puanlama, okuma tarihi, alıntı ve etiket kaydı. |
| **Sosyal Akış & Kitap Kulüpleri** | *Satır Arası* topluluk akışı, arkadaş ekleme, 4 favori kitap vitrini, kedi avatarları ve kulüp içi gerçek zamanlı tartışma yorumları. |
| **Blog & Pro Üyelik** | Okunup loglanan kitaplar için uzun inceleme/deneme yazıları yayınlama ve profilde vitrinleme. |
| **Meyav (AI Okuma Asistanı)** | Gemini 2.5 Flash destekli, kullanıcının okuma zevkini analiz ederek kitap öneren etkileşimli kedi asistan. |

---

## 3. Teknoloji Yığını ve Sistem Mimarisi

| Katman | Kullanılan Teknolojiler | Görev |
| :--- | :--- | :--- |
| **Arayüz & Navigasyon** | React Native `0.88.2`, Expo SDK `58`, Expo Router, TypeScript `6.0` | Tek kod tabanıyla iOS, Android ve Web; dosya tabanlı yönlendirme (`src/app/`), *Açık Krem Kağıt* ve *Koyu Espresso* temaları. |
| **Kitap Veri Sağlayıcısı** | Google Books API (`src/services/booksService.ts`) | Arama, ISBN sorgusu, kapak görselleri, yayınevi baskıları ve metadata için tek veri kaynağı (yalnızca Türkçe `tr` baskılar). |
| **Filtreleme & Öneri Motoru** | Özel Algoritma (`src/services/okur-recommendation.ts`) | Ders kitabı, soru bankası, dergi, ansiklopedi ve akademik spam içerikleri eler; baskıları tekilleştirir ve yazar çeşitliliği sağlar. |
| **Yapay Zeka Katmanı** | Google Gemini API (`gemini-2.5-flash`, `src/services/gemini-books.ts`) | Türkçe kitap özeti üretimi, kategori kürasyonu, son baskı kapak seçimi, benzer kitap önerisi ve *Meyav* sohbeti. |
| **Veritabanı & Kimlik** | Supabase Auth + PostgreSQL + Storage (`supabase/schema.sql`) | Kullanıcı kimlik doğrulaması, profiller, arkadaşlıklar, kitap kayıtları, blog yazıları, kitap kulüpleri ve **Row Level Security (RLS)** politikaları. |
| **Yerel Önbellekleme** | `AsyncStorage` | Kütüphane durumu, tema tercihi ve Google Books API kotasını korumak için 24 saatlik kalıcı sorgu önbelleği. |

---

## 4. Öneri, Filtreleme ve Arama Algoritması (`okur-recommendation.ts`)

Google Books API ham sonuçlarında soru bankaları, ders kitapları, dergiler ve resmi belgeler bulunabildiği için özel bir eleme ve sıralama hattı geliştirilmiştir:

1. **Okuma Kitabı Doğrulaması (`isReadingBook`):** Sınav hazırlık kitaplarını (`TYT`, `AYT`, `KPSS`, `soru bankası`), ders/çalışma kitaplarını, dergileri, ansiklopedi/sözlük/atlasları, ikincil akademik incelemeleri, yayınevi yazar adıyla aynı olan kişisel spam basımları ve Türkçe dışındaki baskıları eler.
2. **Türkçe Karakter Katlamalı Arama (`rankAndDedupeSearchResults`):** Türkçe özel karakterleri ASCII karşılıklarına katlayarak (`ç→c, ğ→g, ı→i, ö→o, ş→s, ü→u`) yazım farklarına toleranslı, tam başlık ve Türkçe basım öncelikli sıralama yapar.
3. **Baskı Tekilleştirme & Çeşitlilik:** Aynı kitabın farklı baskılarını tekilleştirir, her raf için yazar başına en fazla 2 kitap sınırı uygular ve her Keşfet kategorisinde en az 12 kitap (2 tam satır) sunar.
4. **Kapak Seçimi & Geri Dönüş (`BookCover`):** Kapağı olmayan kayıtları Keşfet raflarından eler, `&edge=curl` kıvrık köşe parametresini temizler, `contentFit="cover"` ile orantıyı korur ve hata durumunda kitap sırtı çizgili tipografik kapağa geçer.

---

## 5. Uygulama Ekran Görüntüleri

### 5.1 Keşfet (Ana Sayfa — 14 Kategori, Topluluk Akışı ve Kitap Kulüpleri)
![Okur Keşfet Ekranı](docs/screenshots/app-discover.png)

### 5.2 Kitap Arama (Başlık, Yazar ve ISBN Filtreleri)
![Okur Arama Ekranı](docs/screenshots/app-search.png)

### 5.3 Kitap Detayı (Özet, Baskı Seçici, Puanlama ve Benzer Kitaplar)
![Okur Kitap Detay Ekranı](docs/screenshots/app-book-detail.png)

### 5.4 Yayınevi / Baskı Değiştirme ve İnceleme-Alıntı Ekleme Ekranları
| Yayınevi ve Baskılar Modalı | İnceleme ve Alıntı Yazma Ekranı |
| :---: | :---: |
| ![Yayınevi ve Baskılar](docs/screenshots/app-editions-modal.png) | ![İnceleme ve Alıntı Yazma](docs/screenshots/app-book-review.png) |

### 5.5 Kitaplığım ve Blog Ekranları
| Kitaplığım | Blog |
| :---: | :---: |
| ![Okur Kitaplığım](docs/screenshots/app-library.png) | ![Okur Blog](docs/screenshots/app-blog.png) |

---

## 6. GitHub Deposu ve Commit Geçmişi

- **Depo URL:** `https://github.com/nevruzcavdar/okur`
- **İlk Commit Tarihi:** `2026-12-09` (`8746e89` — *Initial commit*)
- **Toplam Commit Sayısı (Rapor Öncesi):** `15`

### 6.1 GitHub Depo ve Commit Geçmişi Ekran Görüntüleri

#### GitHub Ana Sayfası (Commit Sayısı ve Dil Dağılımı)
![GitHub Repo Ana Sayfası](docs/screenshots/github-repo.png)

#### GitHub Commit Geçmişi
![GitHub Commit Geçmişi](docs/screenshots/github-commits.png)

### 6.2 Tam Commit Listesi (Kronolojik)

| # | Hash | Tarih | Commit Mesajı |
| :---: | :---: | :---: | :--- |
| 1 | `8746e89` | 2026-12-09 | Initial commit |
| 2 | `e80b05f` | 2026-12-13 | Okumeow app: Turkish book catalog, social profiles, Pro blog, Whimsi AI & Supabase auth |
| 3 | `06f7ec8` | 2026-12-13 | Store readiness: iOS photo permission, Privacy Policy, in-app account deletion & TS clean |
| 4 | `9a0ead3` | 2026-12-13 | Link Expo EAS project ID 2f6449c3-f1da-4d93-98c2-1c22695c0d08 |
| 5 | `b28a4d0` | 2026-12-13 | Apply classic vintage book serif (EB Garamond) site-wide |
| 6 | `515e753` | 2026-12-13 | App Store 3.1.1 compliance: Early Access Pro flow, Supabase is_pro sync & remote version cleanup |
| 7 | `cc83429` | 2026-12-13 | New oval cat portrait logo + all 6 UX/UI upgrades |
| 8 | `5922775` | 2026-12-13 | Frame book action panel in antique ornate gold molding |
| 9 | `cd1ebb4` | 2026-12-13 | Revert "Frame book action panel in antique ornate gold molding" |
| 10 | `55d07f7` | 2026-12-13 | Fit mobile bottom tab bar cleanly without horizontal overflow |
| 11 | `69553ff` | 2026-12-14 | Polish UI, Meyav cat persona, cat avatars, Internet Archive book pool, floating glass tab bar |
| 12 | `0abb29f` | 2026-12-14 | Update Okumeow UI, Discover/Search algorithms, book clubs, and README |
| 13 | `5deae16` | 2026-12-14 | Enhance README with Okumeow mascot, color palette, and badges |
| 14 | `970b8e6` | 2026-12-16 | Change alt text for cat logo in README |
| 15 | `e0b9b67` | 2026-12-16 | Rebrand project to Okur |

---

## 7. Android APK İndirme (QR Kod)

Android cihazınıza doğrudan **Okur** önizleme APK dosyasını indirmek için aşağıdaki QR kodu okutabilir veya bağlantıyı kullanabilirsiniz:

- **Doğrudan APK İndirme:** https://expo.dev/artifacts/eas/p88V5rivKhNZLxxwjPRSWmU90T75iw6YBI46VHv-IGM.apk
- **EAS Build Sayfası:** https://expo.dev/accounts/nevruzs-team/projects/okur/builds/b3e93f7a-a223-42cc-afc5-81e4acc816c7

<p align="center">
  <img src="docs/screenshots/android-apk-qr.png" alt="Okur Android APK İndirme QR Kodu" width="220" />
</p>

