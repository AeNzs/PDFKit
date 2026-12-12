# PDF整理工具 (`v1.2.2`, by 许开能)

Aplikasi desktop Windows berbasis **Tauri v2 + React + Vite + Tailwind CSS + Lucide Icons** yang ditenagai mesin **Python Sidecar** (juga masih menyertakan antarmuka PySide6 di `app.py`). Seluruh alur kerja dokumen kantor harian (PDF & Excel) digabung dalam satu antarmuka multibahasa (**Bahasa Indonesia**, **简体中文**, **English**) bertema **Aqua-Mint**, lengkap dengan *titlebar* kustom, pengalih bahasa animasi (*sliding pill*), **Mode Terang / Gelap**, dan panel *accordion* yang ringkas.

---

## Fitur Utama

1. **01 PDF Split & TTD (Split PDF + Tanda Tangan Otomatis)**
   - **Split + TTD:** Memisahkan halaman PDF sumber berdasarkan kata kunci di Excel (Kolom A: kata kunci, Kolom B: nama file output) ke subfolder `Split\`, lalu menempel gambar TTD ke subfolder `Signed\`.
   - **Mode Hanya TTD (*Toggle Switch*):** Menonaktifkan fitur split PDF dan input Excel Mapping sehingga dapat menandatangani PDF langsung ke `Folder Output\Signed\`.
   - **Input Sumber PDF Terpadu (1 File atau 1 Folder):** Kotak *drag-and-drop* tunggal lengkap dengan tombol **File** dan **Folder** untuk memproses 1 file `.pdf` utuh maupun seluruh file `.pdf` dalam 1 folder sekaligus.
   - **Simpan Otomatis Folder Gambar TTD:** Path folder gambar tanda tangan otomatis tersimpan di `%APPDATA%\PDF整理工具\pdf_sign_settings.json` agar tidak perlu dipilih ulang setiap kali aplikasi dibuka.
   - **Preview & Atur Koordinat TTD Interaktif:** Tampilkan halaman PDF asli beserta posisi teks jangkar dan gambar TTD, seret kotak TTD untuk menggeser koordinat, seret sudut kanan-bawah untuk ubah ukuran, atau klik dua kali pada halaman untuk memindahkan posisi dengan koordinat PDF *real-time*.
   - Mendukung tambah, edit, hapus, simpan, muat, dan reset aturan tanda tangan (`signature_rules.json`).

2. **02 Pindah File & Folder Excel (`mapping.xlsx`)**
   - Membaca `mapping.xlsx` langsung via `openpyxl` (mulai baris 2, Kolom A: nama file/folder, Kolom B: folder tujuan, Kolom C: jenis `file` atau `folder` dengan deteksi otomatis bila kosong) tanpa perlu Microsoft Excel terinstal.
   - Dilengkapi tombol **Download Mockup** (`mapping_mockup.xlsx`), pencarian otomatis `mapping.xlsx` ke folder induk, pelindung pemindahan sirkular, preview status sebelum pindah, serta ringkasan hasil nyata (*Total Baris*, *Dipindahkan*, *Tidak Ditemukan*, *Kesalahan*).

3. **03 Export Daftar File (`folderlist.txt`, `filelist.txt`, `folder_file_list.txt`)**
   - Menghasilkan daftar teks berformat **UTF-8** dari satu folder target dengan panel preview bertab dan tombol salin teks sebelum export.

4. **04 Mapping by Logic (Tanpa Excel)**
   - **Mode 1:** Membuat folder invoice otomatis (`PJI-{PT}-{BULAN}物资结算开票资料`) dari file bulanan mentah lewat **Tabel Alias Kode -> PT** + Regex cadangan, memindahkan file bulanan (`MOVE`), lalu otomatis menyalin (`COPY`) file tetap (konsinyasi, NPWP, dll.) dari 1, 2, 3, atau lebih jalur folder sumber (termasuk jalur jaringan UNC).
   - **Mode 2:** Memindai subfolder yang sudah ada via patokan Regex dan menyisipkan file master yang cocok.
   - **Prioritas Kode Majemuk (Tier 1):** Alias yang mengandung pemisah seperti `RIM-IWIP -> RIM`, `LTL-IWIP -> LTL`, atau `PJI-MXZ-26001 -> TEK` otomatis diprioritaskan di atas kode tunggal seperti `IWIP`.
   - **Bulk Upload Excel & Download Mockup:** Mendukung **Download Mockup** (`alias_rules_mockup.xlsx`) dan **Bulk Upload Excel** pada Tabel Alias, dengan *rewrite* otomatis jika terdapat kode duplikat.

5. **Auto-Update & Cek Versi**
   - Pengecekan rilis terbaru ke GitHub Releases secara otomatis saat aplikasi dibuka maupun manual lewat tombol **Cek Update**.
   - Menggunakan sertifikat sistem Windows (`truststore` + `certifi`) serta web fallback tanpa batas rate-limit API, dan mendukung peluncuran installer NSIS (`-setup.exe`) maupun Inno Setup (`_Setup.exe`).

---

## Cara Install (Untuk Pengguna Umum, Tanpa Python)

Pengguna biasa **tidak perlu menginstal Python, Node.js, library apa pun, ataupun Microsoft Excel**.

### File Installer
- **Dari halaman GitHub Releases:** `PDF._1.2.2_x64-setup.exe` di https://github.com/AeNzs/PDFKit/releases
- **Hasil build lokal:** `src-tauri\target\release\bundle\nsis\PDF整理工具_1.2.2_x64-setup.exe`
- **Kebutuhan sistem:** Windows 10 / Windows 11 (64-bit)

### Langkah Instalasi
1. Unduh atau salin file installer **`PDF._1.2.2_x64-setup.exe`** (atau `PDF整理工具_1.2.2_x64-setup.exe`).
2. Klik dua kali file installer tersebut.
   - Jika muncul jendela biru **Windows Defender SmartScreen** (*"Windows protected your PC"*), klik **More info** lalu klik **Run anyway**.
3. Ikuti wizard instalasi sampai selesai lalu buka **`PDF整理工具`** dari Desktop atau Start Menu.

### Lokasi Konfigurasi & Cara Uninstall
- **Konfigurasi tersimpan otomatis di `%APPDATA%\PDF整理工具\`:**
  - `signature_rules.json` (aturan tanda tangan Modul 01)
  - `pdf_sign_settings.json` (lokasi Folder Gambar TTD terakhir)
  - `logic_mapper_rules.json` (jalur sumber & Tabel Alias Modul 04)
- **Cara uninstall:** buka **Windows Settings -> Apps -> Installed apps**, cari **`PDF整理工具`**, lalu klik **Uninstall**.

---

## Menjalankan dari Source Code (Untuk Developer)

Kebutuhan: **Python 3.11+ (64-bit)**, **Node.js 20+**, dan **Rust / Cargo** (untuk Tauri v2).

### 1. Mode Development Tauri + React + Python Sidecar
```powershell
git clone https://github.com/AeNzs/PDFKit.git
cd PDFKit

python -m venv .venv
.\.venv\Scripts\pip.exe install -r requirements.txt

npm install
npm run tauri dev
```

### 2. Menjalankan UI PySide6 (Legacy)
```powershell
.\.venv\Scripts\python.exe app.py
```

---

## Build Ulang Installer (`PDF整理工具_1.2.2_x64-setup.exe`)

Untuk mengompilasi Python sidecar `.exe` (`src-tauri\binaries\pdfkit-backend-x86_64-pc-windows-msvc.exe`) dan mem-build bundle installer NSIS Tauri v2:

```powershell
.\packaging\build_tauri.bat
```

Hasil build tersedia di:
- Installer NSIS: `src-tauri\target\release\bundle\nsis\PDF整理工具_1.2.2_x64-setup.exe`
- Aplikasi & Sidecar Release: `src-tauri\target\release\pdfkit.exe` dan `src-tauri\target\release\pdfkit-backend.exe`

*(Untuk skrip build versi PySide6 + Inno Setup 6 lama, tersedia di `.\packaging\build_exe.bat`.)*

---

## Struktur Proyek

```text
PDF整理工具/
├── backend/                     # Python NDJSON-RPC sidecar server
│   └── sidecar_server.py
├── core/                        # Mesin logika Python & kamus multibahasa
│   ├── i18n.py
│   ├── pdf_sign.py
│   ├── file_mover.py
│   ├── list_exporter.py
│   ├── logic_mapper.py
│   ├── updater.py
│   └── version.py
├── src/                         # Antarmuka React + TypeScript + Tailwind CSS
│   ├── App.tsx
│   ├── index.css
│   ├── components/              # TitleBar, Sidebar, AccordionCard, DropZoneInput, Modals
│   ├── views/                   # 4 tampilan modul kerja (01 - 04)
│   ├── lib/                     # Bridge IPC Tauri & kamus i18n frontend
│   └── types/
├── src-tauri/                   # Host Rust Tauri v2 & manajer proses sidecar
│   ├── Cargo.toml
│   ├── tauri.conf.json
│   └── src/
├── ui/                          # Antarmuka PySide6 (legacy parity)
├── assets/                      # Logo aplikasi (PNG & ICO)
├── public/                      # Aset statis frontend Vite
├── packaging/                   # Skrip build Tauri, PyInstaller, dan Inno Setup
│   ├── build_tauri.bat
│   ├── build_exe.bat
│   ├── installer.iss
│   └── make_icon.py
├── app.py                       # Entry point PySide6 legacy
├── DESIGN.md                    # Panduan sistem desain Aqua-Mint & aturan antislop-ui
├── LICENSE-APACHE               # Lisensi Apache 2.0
└── LICENSE-MIT                  # Lisensi MIT
```

---

## Lisensi / License

Proyek ini dirilis di bawah lisensi ganda (**Apache-2.0 OR MIT**). Anda dapat memilih salah satu lisensi berikut:

- [Apache License, Version 2.0](LICENSE-APACHE)
- [MIT License](LICENSE-MIT)
