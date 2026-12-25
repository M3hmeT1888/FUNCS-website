# BaldıkFuncs | Fonksiyonla yol çiz

**BaldıkFuncs**, matematiksel fonksiyonları fiziksel bir ortamda simüle eden, interaktif bir öğrenme ve test platformudur. Kullanıcıların doğrusal ve karmaşık fonksiyonlar (parabol vb.) üzerinde bir nesnenin hareketini gözlemlemesine olanak tanır.

![Versiyon](https://img.shields.io/badge/version-1.2.0-blue)
![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![TailwindCSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)

---

## 🛠 Öne Çıkan Özellikler

* **Dinamik Fonksiyon Motoru:**
    * **Kaydırıcı Modu:** $y = ax + b$ formülündeki parametreleri slider (kaydırıcı) ile anlık değiştirme.
    * **Yazarak Mod:** $x^2$, $2x^2 - 3$, $\sin(x)$, $\sqrt{x}$ gibi fonksiyonları doğrudan metin olarak girme desteği.
    * Desteklenenler: `+ - * / ^`, örtük çarpma (`2x`, `2(x+1)`), `sin cos tan sqrt abs log exp pi e`.
    * Denklemler [mathjs](https://mathjs.org) ile güvenli şekilde okunur; yazılan metin JavaScript olarak çalıştırılmaz.
* **Gelişmiş Navigasyon (Map System):**
    * Mouse tekerleği ile **Zoom (Yakınlaşma/Uzaklaşma)**.
    * Basılı tutarak serbestçe **Pan (Kaydırma)** yapabilme.
    * Tek tıkla **⌖ Görünümü sıfırla** özelliği.
* **Gerçekçi Fizik Motoru:**
    * Yerçekimi, sürtünme ve eğim ivmelenmesi hesaplamaları.
    * Eğimli yüzeylerde (paraboller dahil) gerçekçi kayma ve salınım hareketi.
* **Oyunlaştırma:**
    * Özel tasarlanmış **10 bölümlük Level Sistemi** (doğru, parabol, mutlak değer, sinüs, kosinüs, hareketli kapılar).
      Her bölümün çözülebilirliği otomatik testlerle doğrulanır; tamamlanan bölümler ✓ ile işaretlenir.
    * **Sonsuz Mod:** rekor tarayıcıda saklanır; skor 3'ten sonra duvarlar çıkar (her tur simülasyonla çözülebilir doğrulanır). **İpucu** çözüm yolunu fosforlu kalem çizgisiyle gösterir; ipuçlu tur puan vermez.
    * **Günlük Bulmaca:** her gün herkese aynı, tarihten üretilen duvarlı tur; en iyi süre ve gün serisi (🔥).
    * Her bölüm için süre ve en iyi süre kaydı, kazanınca **Tekrar** ile rekor denemesi.
    * Top izi, son başarısız denemenin **hayalet izi**, portal nabzı ve kazanınca parçacık patlaması.
    * **Yıldızlar ve not:** her bölümde eğrinin geçmesi gereken 3 nokta var; bitirmek 70, her yıldız 10 puan. **Karne** sayfası notları, ortalamayı ve rozetleri gösterir.
    * **Matematik gözlüğü:** topun (veya farenin) olduğu noktada teğeti, eğim üçgenini ve fonksiyonun türünü gösterir.
    * **Çizerek (Tasarla > Dene):** elle çizilen yola en yakın polinomu en küçük kareler yöntemiyle bulur.
    * Çözümü defter sayfası olarak PNG indirme.
    * Ses efektleri (Web Audio, dosya indirmez) ve kalıcı sessize alma.
    * Denklem kutusunda hızlı tuşlar (x, x², ^, parantez, sin, cos, abs, √, π) — telefonda yazmayı kolaylaştırır.
    * Ana ekrana eklenebilir (web app manifest).
    * **Sandbox Modu = Bölüm Tasarlayıcı:** Topu ve portalı yerleştir, sabit veya yukarı-aşağı hareket eden duvarlar ekle,
      bölümünü isimle kaydet ve "Dene" sekmesinde oyna. Hazır şablonlarla (Tünel, Merdiven, Salınan Kapı) başlayabilirsin; geri al/yinele (Ctrl+Z) var.
      Tasarımlar tarayıcında saklanır (paylaşım yok).
    * İlk oyunda 1. bölümde kısa "Nasıl oynanır" kartı.
    * Otomatik tekrar (Auto-Restart) seçeneği.
* **Arayüz:**
    * Kareli defter teması: kâğıt zemin, tükenmez mavisi eğri, kırmızı kalemle taranmış duvarlar, fosforlu sarı portal (Kalam + Atkinson Hyperlegible yazı tipleri).
    * Genişletilebilir/Daraltılabilir sol kontrol paneli.
    * Sayısal verileri elle girerken odak kaybında otomatik sıfırlama (Self-Healing Input).

---

## 🚀 Başlangıç

Projeyi yerel makinenizde çalıştırmak için:

1.  **Depoyu Klonlayın:**
    ```bash
    git clone https://github.com/m3hmet1888/baldikfuncs-website.git
    ```
2.  **Bağımlılıkları Yükleyin:**
    ```bash
    npm install
    ```
3.  **Geliştirme Sunucusunu Başlatın:**
    ```bash
    npm run dev
    ```

### Diğer Komutlar

| Komut | Açıklama |
|---|---|
| `npm test` | Motor testlerini (parser, fizik, ilerleme) çalıştırır |
| `npm run lint` | ESLint ile kodu kontrol eder |
| `npm run build` | Yayın için `dist/` klasörüne derler |

---

## 🗂 Proje Yapısı

```
src/
├── engine/          # React'ten bağımsız, test edilen oyun motoru
│   ├── parser.js    #   Güvenli denklem okuyucu (mathjs)
│   ├── physics.js   #   Fizik adımı + ekran hızından bağımsız sabit zaman adımı
│   ├── customLevels.js# Oyuncunun kaydettiği bölümler (localStorage)
│   └── progress.js  #   Bölüm kilidi kaydı (sadece ileri gider)
├── game/
│   ├── levels.jsx       # Bölüm tasarımları (yeni bölüm = listeye bir nesne)
│   ├── EditorPanel.jsx  # Sandbox "Tasarla" paneli
│   ├── editorGeometry.js# Editör hesapları: ızgara, taşıma, boyutlandırma
│   ├── useSimulation.js # Oyun döngüsü, başlat/duraklat
│   ├── render.js        # Canvas çizimi
│   └── GameLayout.jsx   # Ortak yan panel + kontroller
└── pages/           # Sayfalar (ana menü, bölümler, sandbox, sonsuz mod...)
```

---

## 👨‍💻 Geliştirici
**Mehmet Çelik**
*Aselsan MTAL - Elektronik ve Savunma Elektroniği Öğrencisi*
*Rota Aerospace - Algoritma Geliştirici*

---
