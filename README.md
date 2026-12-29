# Waresuite / 仓套件 (`v1.2.7`)

Aplikasi desktop Windows berbasis **Tauri v2 + React + Vite + Tailwind CSS + Lucide Icons** yang ditenagai mesin **Python Sidecar**. Seluruh alur kerja dokumen kantor harian (PDF, Excel, kontrak, audit kelengkapan folder, hingga penataan massal) digabung dalam satu ruang kerja multibahasa (**Bahasa Indonesia**, **简体中文**, **English**), lengkap dengan:

- **Sidebar Dropdown 3 Grup + Mode Ciut:** Mengelompokkan **8 modul kerja** secara rapi dalam 3 kategori (*PDF & Tanda Tangan*, *Penataan File*, *Utilitas File*).
- **Browser-Style Keep-Alive Tabs & Home Dashboard:** Buka beberapa modul bersamaan sebagai tab tanpa kehilangan input/hasil, disertai dashboard **Home** dengan *Pinned Tools*, *Recent Workspaces*, dan chip pengaturan cepat.
- **Pengaturan Terpadu & Kustomisasi Tampilan:** Pilih **6 preset aksen warna** (WCAG AA), **4 font offline** (*Plus Jakarta Sans* dibundel lokal), **3 ukuran teks**, **Mode Terang / Gelap**, dan **3 bahasa murni** (`ID` | `中文` | `EN`) dari modal Pengaturan di footer sidebar.
- **In-App Auto-Updater (Tauri v2):** Pengecekan, pengunduhan bertanda tangan (`.sig`), dan instalasi rilis terbaru langsung dari tab *Tentang & Update*.

---

## Pembaruan Utama v1.2.7

- **AI Formatting 17 Kategori (`Kode Kategori` `BJA`–`BLA`):** Prompt default AI kini otomatis mengelompokkan barang ke dalam 17 kategori standar (`BJA`–`BLA`, default `BJA` untuk item lain) dan menampilkan hasilnya pada kolom **`Kode Kategori`** di urutan paling depan sebelum `No Kerja` (total 9 kolom di `Hasil_Rekap_Bersih`).
- **Custom Prompt AI (Export Default & Import `.txt`):** Di menu **Pengaturan -> AI Model**, kini tersedia editor Custom Prompt lengkap dengan tombol ikon export default prompt (`1x1`) dan tombol import `.txt`. Jika dikosongkan, aplikasi otomatis memakai default prompt 17 kategori dan tetap menjaga skema output JSON.
- **Logo Aplikasi Baru:** Ikon aplikasi diperbarui pada TitleBar, favicon web, `.exe`, serta installer Windows.
- **Sidecar Lebih Ringan (Tanpa `PIL`/`PIL\_avif`):** Menghapus bundel `Pillow` yang tidak terpakai pada sidecar PyInstaller agar ukuran installer lebih kecil, penggunaan `%TEMP%` lebih hemat, dan terhindar dari kendala ekstraksi `_avif.pyd`.

## Pembaruan Utama v1.2.6

- **Update agar PC kentang lebih lancar (Optimasi Memori Backend):** Ekstraktor kontrak kini memakai streaming `openpyxl` (`read_only=True`) + parser *sparse* (menghemat RAM hingga >18x pada file Excel dengan puluhan ribu sel kosong berformat), pembersihan cache internal PyMuPDF (`store_shrink(100)` + `gc.collect()`), serta penguncian antrean job berat agar RAM tidak menumpuk saat proses paralel.
- **Perbaikan Deteksi Header Kontrak:** Mencegah baris paragraf/klausul kontrak yang di-merge penuh (seperti Pasal 2 ayat 8 berisi `"No. Kontrak"` dan `"物品名称"`) terdeteksi keliru sebagai header tabel kedua.
- **Diagnostik Sidecar Lebih Jelas:** Jika proses sidecar Python berhenti mendadak, error kini menampilkan `exit code` dan cuplikan `stderr` terakhir secara akurat.

## Pembaruan Utama v1.2.5

- **Background Auto-Download Updater (Tauri v2):** Saat rilis baru tersedia, paket installer bertanda tangan (`.sig`) otomatis diunduh diam-diam di latar belakang; pengguna cukup menekan **Ya, Install** dari kartu konfirmasi kanan bawah, tombol pintas di footer sidebar, atau tab *Tentang & Update*.
- **Gemini AI Auto-Retry & Batch 45:** Permintaan `AI Formatting` kini melakukan retry otomatis (`2 dtk -> 5 dtk -> 10 dtk`) untuk error sementara (`HTTP 429/500/502/503/504` dan timeout) dengan dukungan header `Retry-After`, serta ukuran batch dinaikkan dari `25` menjadi `45` baris per request.

## Pembaruan Utama v1.2.4

- **Excel ke PDF (WPS `DISPIMG` Hybrid + Zoom Preview):** Gambar/logo WPS yang tertanam via formula `=DISPIMG(...)` / `=_xlfn.DISPIMG(...)` otomatis diekstrak secara read-only lalu dirender presisi via COM (`Shapes.AddPicture`), tanpa mengubah file `.xlsx` asli. Preview cetak kini mendukung zoom hingga **300%**, toggle **Pas Layar / 100%**, serta `Ctrl + Scroll`.
- **Ekstrak Data Kontrak (AI / Offline Formatting + Addendum + Baris Kuning):** Mendukung **AI Formatting** (Google AI Studio + pengecekan model/kuota) dan **Offline Formatting**, fitur **Abaikan Baris Kuning** (RGB/theme fill detection), serta resolusi otomatis tabel **Addendum** agar data item terbaru menggantikan item kontrak awal.
- **Bulk Rename File & Folder:** Ubah nama massal kini mencakup **file maupun folder**, baik melalui **Tabel Copas** maupun **Mode Cepat**.
- **Antarmuka Minimalis & Tema Dinamis:** Titlebar ringkas, 6 palet warna yang dapat disesuaikan, font offline, ukuran teks, dan pembersihan kode legacy.

---

## Fitur Utama (8 Modul)

### Grup 1: PDF & Tanda Tangan

1. **PDF Split & TTD (Split PDF + Tanda Tangan Otomatis)**
   - **Tabel Copas Langsung + Layar Penuh:** Isi daftar pisah halaman (Kata Kunci & Nama File Output) langsung dengan salin-tempel massal dari Excel (`mapping.xlsx` tidak lagi wajib) atau impor dari Excel.
   - **Mode Hanya TTD (*Toggle Switch*):** Menonaktifkan fitur split untuk langsung menandatangani 1 file PDF maupun seluruh PDF dalam 1 folder ke `Folder Output\Signed\`.
   - **Brankas Gambar TTD Bawaan (*Signature Vault*):** Simpan dan pilih gambar tanda tangan langsung di dalam aplikasi (`%APPDATA%\PDF整理工具\signatures\`) tanpa perlu mengatur folder gambar eksternal lagi.
   - **Preview & Drag-Resize Presisi:** Tampilkan halaman PDF asli, geser kotak TTD dengan garis bantu *crosshair*, ubah ukuran lewat **4 sudut** dengan opsi **Kunci Rasio Aspek** (tahan `Shift` untuk bebas sementara), atau geser presisi via keyboard **Panah** (`1 pt` / `Shift+Panah` `5 pt`).

2. **Excel ke PDF (*Print Driver* Live Preview)**
   - Mengonversi 1 file Excel maupun seluruh folder (`.xlsx` / `.xls` / `.xlsm`) ke PDF menggunakan **Microsoft Excel / WPS COM** atau fallback otomatis berbasis `openpyxl` + `PyMuPDF`, lengkap dengan dukungan **WPS `DISPIMG`** otomatis.
   - **Live Print Preview, Zoom hingga 300% & Pengaturan Lengkap:** Pilih orientasi (*Portrait/Landscape*), skala (*Fit Width / Fit 1 Page / Custom %*), margin (mm), perataan, garis grid, serta zoom interaktif sebelum mencetak.
   - **Layout Kertas Kustom Tersimpan:** Buat, edit, dan simpan ukuran kertas khusus beserta preferensi margin/skala ke `%APPDATA%\PDF整理工具\excel_custom_layouts.json`.

### Grup 2: Penataan File

3. **Pindah File & Folder (`File Mover`)**
   - Gunakan **Tabel Copas** (Nama File/Folder, Folder Tujuan, Jenis `auto`/`file`/`folder`) dengan **deteksi otomatis di disk** (*real-time badge* File / Folder / Tidak Ada) atau impor dari `mapping.xlsx` & **Download Mockup**.
   - Dilengkapi tombol **Batalkan Pindah (`Undo`)** untuk mengembalikan file/folder yang terlanjur dipindah dalam batch terakhir.

4. **Mapping by Logic (`Logic Mapper`)**
   - **Mode 1 & Mode 2:** Buat folder invoice otomatis (`PJI-{PT}-{BULAN}物资结算开票资料`) dari file mentah lewat **Tabel Alias Kode -> PT** + Regex cadangan lalu salin file master (konsinyasi, NPWP, dll.) dari multi-jalur sumber, atau pindai subfolder yang sudah ada.
   - **Filter & Sortir Alias + Prioritas Majemuk (Tier 1):** Cari, filter status aktif/nonaktif, sortir kode/PT, dukung prioritas kode majemuk (`RIM-IWIP -> RIM`, `LTL-IWIP -> LTL`), **Bulk Upload Excel**, **Download Mockup**, serta tombol **Batalkan Aksi (`Undo`)**.

5. **Gabung Folder (`Folder Merger`)**
   - Pilih beberapa folder sumber sekaligus (bisa pilih banyak folder di dialog atau seret folder berurutan) untuk digabung ke 1 folder tujuan.
   - **Filter Ekstensi Dinamis:** Pindai otomatis semua ekstensi di folder sumber (`.pdf`, `.xlsx`, `.txt`, dll.) agar pengguna bisa memilih ekstensi tertentu saja, lengkap dengan pilihan `Copy` / `Move` serta penanganan bentrok (`Rename otomatis` / `Lewati` / `Timpa`).

### Grup 3: Utilitas File

6. **Alat Audit & Daftar (`Audit Kelengkapan` & Ekspor Daftar)**
   - **Audit Kelengkapan Folder (`核查工具`):** Periksa apakah tiap subfolder memiliki semua dokumen wajib menggunakan aturan terstruktur yang tersimpan otomatis (`audit_rules.json`) dengan dukungan **Label Kolom**, **Kata Kunci OR (`|`)**, **Filter Ekstensi** (mis. `.pdf` vs `.xlsx`), dan **Kata Pengecualian (`!`)** agar dokumen berawalan sama seperti `销售出库` tidak tertukar dengan `双签`.
   - **Daftar File & Folder:** Buat `folderlist.txt`, `filelist.txt`, dan `folder_file_list.txt`.
   - **Dropdown Export (`Excel .xlsx` / `TXT .txt`):** Ekspor laporan multi-sheet Excel terformat (`Daftar_Folder`, `Daftar_File`, `Daftar_Folder_File`, `Audit_Kelengkapan`) atau file `.txt`.

7. **Bulk Rename (`File & Folder`)**
   - **Mode Tabel Copas:** Tempel 2 kolom dari Excel (`Nama Lama` -> `Nama Baru`), dukung **file maupun folder** serta scan subfolder, pertahankan ekstensi untuk file, deteksi bentrok/duplikat, dan **Undo**.
   - **Mode Cepat (*Quick Pattern*):** Ubah nama file/folder massal tanpa tabel dengan **Cari & Ganti teks**, **Prefix/Suffix**, **Ubah Huruf** (`UPPER`/`lower`/`Title`), **Filter Ekstensi**, serta **Penomoran Berurut**.

8. **Ekstrak Data Kontrak (`Contract Extractor`)**
   - Ekstrak rincian item barang, metadata dokumen (`No Kontrak / PO`, `Supplier / Penjual`, `Pembeli`, `Tanggal Kontrak`), dan kode PT pemilik dari kumpulan file PO / Kontrak (`.xlsx`) menjadi 1 workbook rekap terformat (`Hasil_Rekap_Kontrak` + `Log_Error_Status`).
   - Dilengkapi dropdown **Formatting** (**AI Formatting** via Google AI Studio maupun **Offline Formatting**), opsi **Abaikan Baris Kuning**, serta deteksi tabel **Addendum** agar item perubahan menggantikan data lama secara otomatis.
   - Mendukung kustomisasi kolom (`Kolom Tabel`, `Info Dokumen`, `Regex Nama File`, `Nama File`), inspeksi struktur sampel, pemindaian subfolder/multi-sheet (melewati sheet tersembunyi), deduplikasi otomatis, serta migrasi otomatis aturan (`contract_extractor_config.json`).

### Auto-Update & Cek Versi
- Mendukung pengecekan, unduhan bertanda tangan, dan pembaruan in-app langsung ke GitHub Releases via **Tauri v2 Updater** (`latest.json` + `.sig`) dengan fallback web jika diperlukan.

---

## Cara Install (Untuk Pengguna Umum, Tanpa Python)

Pengguna biasa **tidak perlu menginstal Python, Node.js, library apa pun, ataupun Microsoft Excel** (Microsoft Excel / WPS hanya opsional untuk rendering COM di fitur Excel ke PDF).

### File Installer
- **Dari halaman GitHub Releases:** `Waresuite_1.2.7_x64-setup.exe` (NSIS) atau `Waresuite_1.2.7_x64_en-US.msi` (MSI) di https://github.com/AeNzs/PDFKit/releases
- **Hasil build lokal:**
  - `src-tauri\target\release\bundle\nsis\Waresuite_1.2.7_x64-setup.exe`
  - `src-tauri\target\release\bundle\msi\Waresuite_1.2.7_x64_en-US.msi`
- **Kebutuhan sistem:** Windows 10 / Windows 11 (64-bit)

### Langkah Instalasi
1. Unduh file installer **`Waresuite_1.2.7_x64-setup.exe`** (disarankan) atau `.msi`.
2. Klik dua kali file installer tersebut.
   - Jika muncul jendela biru **Windows Defender SmartScreen** (*"Windows protected your PC"*), klik **More info** lalu klik **Run anyway**.
3. Ikuti wizard instalasi sampai selesai lalu buka **`Waresuite`** dari Desktop atau Start Menu.

### Lokasi Konfigurasi & Cara Uninstall
- **Konfigurasi tersimpan otomatis di `%APPDATA%\PDF整理工具\`** (jalur lama dipertahankan demi kompatibilitas upgrade):
  - `signature_rules.json` (aturan tanda tangan)
  - `pdf_sign_settings.json` (pengaturan modul PDF & TTD)
  - `signatures/` (brankas gambar TTD tersimpan)
  - `logic_mapper_rules.json` (jalur sumber & Tabel Alias Mapping by Logic)
  - `excel_custom_layouts.json` (layout kertas kustom Excel ke PDF)
  - `contract_extractor_config.json` (aturan kolom & kata kunci Ekstrak Data Kontrak)
  - `audit_rules.json` (aturan dokumen wajib Audit Kelengkapan Folder)
- **Cara uninstall:** buka **Windows Settings -> Apps -> Installed apps**, cari **`Waresuite`**, lalu klik **Uninstall**.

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

---

## Build Ulang Installer (`Waresuite_1.2.7_x64-setup.exe`)

Untuk mengompilasi Python sidecar `.exe` (`src-tauri\binaries\pdfkit-backend-x86_64-pc-windows-msvc.exe`), mem-build bundle installer NSIS & MSI Tauri v2, serta menghasilkan manifest updater `latest.json`:

```powershell
.\packaging\build_tauri.bat
```

Hasil build tersedia di:
- Installer NSIS: `src-tauri\target\release\bundle\nsis\Waresuite_1.2.7_x64-setup.exe`
- Manifest & Tanda Tangan Updater: `src-tauri\target\release\bundle\nsis\latest.json` & `.sig`
- Installer MSI: `src-tauri\target\release\bundle\msi\Waresuite_1.2.7_x64_en-US.msi`
- Aplikasi Release: `src-tauri\target\release\pdfkit.exe`

---

## Struktur Proyek

```text
PDFKit/
├── backend/                     # Python NDJSON-RPC sidecar server
│   └── sidecar_server.py
├── core/                        # Mesin logika Python
│   ├── ai_helper.py
│   ├── bulk_renamer.py
│   ├── contract_extractor.py
│   ├── contract_formatter.py
│   ├── excel_to_pdf.py
│   ├── file_mover.py
│   ├── folder_merger.py
│   ├── list_exporter.py
│   ├── logic_mapper.py
│   ├── pdf_sign.py
│   ├── updater.py
│   └── version.py
├── src/                         # Antarmuka React + TypeScript + Tailwind CSS
│   ├── App.tsx
│   ├── index.css
│   ├── main.tsx
│   ├── components/              # TitleBar, Sidebar, TabBar, SettingsModal, Modals
│   ├── views/                   # HomeView + 8 modul kerja
│   ├── lib/                     # Bridge IPC, appPrefs, recentPaths, i18n
│   └── types/
├── src-tauri/                   # Host Rust Tauri v2, plugin updater & manajer sidecar
│   ├── Cargo.toml
│   ├── tauri.conf.json
│   ├── icons/                   # Ikon aplikasi PNG & ICO untuk build Tauri
│   └── src/
├── public/                      # Aset statis frontend Vite (termasuk applogo.png)
├── tests/                       # Tes unit & regresi memori/AI
├── packaging/                   # Skrip build Tauri, updater latest.json & ikon
│   ├── build_tauri.bat
│   ├── generate_latest_json.py
│   └── make_icon.py
├── DESIGN.md                    # Panduan sistem desain & aturan antislop-ui
├── LICENSE-APACHE               # Lisensi Apache 2.0
└── LICENSE-MIT                  # Lisensi MIT
```

---

## Lisensi / License

Proyek ini dirilis di bawah lisensi ganda (**Apache-2.0 OR MIT**). Anda dapat memilih salah satu lisensi berikut:

- [Apache License, Version 2.0](LICENSE-APACHE)
- [MIT License](LICENSE-MIT)
