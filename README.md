```markdown
# 🌌 ETHEREAL VOID — Tower Defense Game

<p align="center">
  <img src="https://img.shields.io/badge/Genre-Tower%20Defense-00f2fe?style=for-the-badge" alt="Genre">
  <img src="https://img.shields.io/badge/Theme-Cyberpunk%20%2F%20Sci--Fi-ff007f?style=for-the-badge" alt="Theme">
  <img src="https://img.shields.io/badge/Tech-Vanilla%20JS%20%7C%20HTML5%20Canvas-00ff66?style=for-the-badge" alt="Tech">
  <img src="https://img.shields.io/badge/Build-Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite">
</p>

> **Ethereal Void** adalah game *Tower Defense 2D* bernuansa *cyberpunk/neon* modern yang dibangun secara *from-scratch* menggunakan Vanilla JavaScript dan HTML5 Canvas. Game ini menghadirkan pengalaman strategi taktis yang presisi, responsif di berbagai ukuran layar (Desktop & Mobile Landscape), serta mendukung penuh dual-bahasa (English & Bahasa Indonesia).

---

## 🎮 Live Demo

Mulai pertempuran langsung tanpa perlu instalasi di browser-mu:
👉 **[Play Ethereal Void Live](https://nama-web-mu.netlify.app)** *(Ganti dengan URL Netlify kamu)*

---

## ✨ Fitur Utama

- 🎯 **Presisi Kontrol Touch & Pointer**: Menggunakan API `PointerEvent` modern yang disinkronisasikan dengan kalkulasi `getBoundingClientRect` untuk penempatan unit yang 100% presisi di layar desktop maupun touchscreen mobile.
- 📱 **Mobile Landscape Responsive Layout**: UI dinamis yang otomatis menyesuaikan area *pillarbox/dead space* pada layar HP ultrawide tanpa memotong *gameboard* atau menutupi area permainan.
- ⚡ **Active Commander Spells**: 
  - **Orbital Strike**: Serangan AoE berdaya ledak tinggi dengan indikator *target reticle* kustom.
  - **EMP Shockwave**: Gelombang elektromagnetik penumpas perisai musuh yang memicu efek visual *full-screen flash* & *screen shake*.
- 🛠️ **Gudang Senjata & Unit Taktis**:
  - **Emitter**: Menembakkan proyektil plasma beruntun.
  - **Suppressor Pulse**: Memancarkan gelombang kejut pemungut *slow* & *melt shield*.
  - **Heavy Sniper**: Penembak jitu jarak jauh bernilai *high-damage*.
  - **Flak AA**: Pertahanan udara khusus unit terbang.
  - **Support Node**: Memberikan *buff* serangan/jarak untuk tower sekitar.
  - **Data Miner**: Menghasilkan pasokan emas pasif tiap *wave*.
- 🌐 **100% Dual Localization**: Sistem terjemahan dinamis yang mencakup seluruh teks statis dan deskripsi pasif unit (Bahasa Indonesia & English).
- 🎨 **Sistem Kartu Informasi Terpisah**: Desain UI *Split-Panel* intuitif yang memisahkan status utama unit dengan rincian pasif, *buff*, dan pratinjau *upgrade*.

---

## 🛠️ Teknologi yang Digunakan

- **Engine**: Pure Vanilla JavaScript (ES6+) & HTML5 Canvas API
- **Styling**: Modern CSS3 (Flexbox, Grid, Media Queries, CSS Variables, & Custom Animations)
- **Bundler & Dev Server**: [Vite](https://vitejs.dev/)
- **Deployment**: [Netlify](https://www.netlify.com/)

---

## 🚀 Cara Menjalankan secara Lokal

Ingin mencoba atau mengedit kodenya secara lokal di komputermu? Ikuti langkah berikut:

1. **Clone Repository ini:**
   ```bash
   git clone [https://github.com/username-mu/ethereal-void-td.git](https://github.com/username-mu/ethereal-void-td.git)
   cd ethereal-void-td

```

2. **Install Dependensi:**
```bash
npm install

```


3. **Jalankan Development Server:**
```bash
npm run dev

```


Buka URL lokal yang muncul di terminal (biasanya `http://localhost:5173`) di browser-mu.
4. **Build untuk Produksi:**
```bash
npm run build

```


Hasil *compile* statis siap deploy akan berada di dalam folder `dist/`.

---

## 📜 Lisensi

Proyek ini dibuat untuk keperluan portofolio dan pembelajaran. Bebas digunakan untuk referensi pribadi.