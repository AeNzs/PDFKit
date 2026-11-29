# DESIGN.md: PDF整理工具

> Design direction and visual system for **PDF整理工具** (`v1.2.1`, watermark `by 许开能`).
> Source of truth for UI work alongside `antislop` and `antislop-ui`.

---

## 1. Product Identity & Mood

- **Product:** Windows desktop document utility combining 4 daily office workflows (PDF Split & Signature, Excel File/Folder Mover, Directory List Exporter, Logic-Based Auto Mapping).
- **Audience:** Office & operations staff working daily with bilingual (Indonesian / Simplified Chinese) and English PDF/Excel invoice batches on Windows 10/11.
- **Visual Direction:** Smooth, native-feeling **Windows Fluent / C# WinUI 3** desktop workbench. Calm, readable, high-density without feeling cramped or robotic.
- **Identity Anchors:**
  - Custom app mark (`assets/applogo.png` / `assets/applogo.ico`) placed in the top-left brand block and window icon.
  - Persistent `by 许开能` attribution: stamp in the sidebar footer and subtle diagonal/corner watermark inside data tables (`WatermarkTableWidget`, alpha `22/255`).
  - Live multilingual switcher (`ID | 中文 | EN`) and Light/Dark theme toggle in the top utility bar.

---

## 2. Antislop Liveliness Dials

| Dial | Value | Meaning in This App |
|---|---|---|
| **ENERGY** | **1 (Calm)** | Focused utility workbench. Clean neutral surfaces let tables, paths, and PDF previews carry visual weight without competing for attention. |
| **RHYTHM** | **2 (Balanced)** | Consistent top-to-bottom workflow grammar (inputs card -> rule/preview workspace -> action bar & log), varied per module to fit the real task (e.g., split two-column preview in Module 03, tabbed rule manager in Module 04, interactive canvas modal in Module 01). |
| **MOTION** | **1 (Hover & Functional Feedback)** | Crisp hover/pressed/focus states on all controls, plus a single 150ms `OutCubic` sidebar collapse animation (`228px` <-> `74px`). Zero endless loops, pulses, or decorative bounce animations. |

---

## 3. Color System (`ui/theme.py`)

Active palette stays within neutral surfaces + **1 deliberate accent color** (Fluent Cobalt Blue) + semantic status tokens (`success`, `warning`, `error`). No gradients, no neon, no glow, no glassmorphism.

### Light Mode (Default)

| Role | Token | Hex | Purpose |
|---|---|---|---|
| App Canvas | `canvas` | `#F4F6F9` | Soft cool-neutral backdrop behind elevated white cards |
| Sidebar Rail | `rail` | `#ECEFF4` | Subtle tonal separation for left NavigationView |
| Card / Input Surface | `surface` | `#FFFFFF` | Primary interactive foreground surface |
| Secondary Surface | `surface_alt` | `#F7F9FC` | Table headers, status banner, segmented control track |
| Hover / Pressed | `hover` / `pressed` | `#EEF2F7` / `#E2E8F0` | Tactile state feedback on buttons, nav items, rows |
| Borders | `border` / `border_strong` / `border_bottom` | `#E1E6EF` / `#CBD3DF` / `#D5DCE6` | Crisp hairline strokes with slightly firmer bottom edge for Fluent depth |
| Primary / Muted Text | `text` / `text_muted` | `#1A1F29` / `#525D70` | High-contrast readable ink (WCAG AA compliant) |
| **Accent (Key Action)** | `accent` / `accent_hover` / `accent_pressed` | `#0F6CBD` / `#115EA3` / `#0C4B85` | Primary CTA button, segmented active fill |
| Accent Text / Indicator | `accent_fg` | `#0F6CBD` | Active nav/tab text & indicator, tinted button text, focus ring (WCAG AA >= 4.5:1) |
| Accent Soft Tint | `accent_soft` / `table_select` | `#EBF3FC` / `#E5F0FA` | Secondary tinted buttons (`TintedButton`), selected table rows |
| Semantic Status | `success` / `warning` / `error` | `#107C41` / `#9A5B00` / `#C42B1C` | Real execution feedback only (done, warning, error) |

### Dark Mode

| Role | Token | Hex | Purpose |
|---|---|---|---|
| App Canvas | `canvas` | `#16191F` | Low-glare deep slate backdrop |
| Sidebar Rail | `rail` | `#1B1F27` | Distinct navigation plane |
| Card / Input Surface | `surface` | `#222731` | Elevated card & table plane |
| Secondary Surface | `surface_alt` | `#282E3A` | Subtle contrast for headers and segmented controls |
| Hover / Pressed | `hover` / `pressed` | `#2E3543` / `#363E4E` | Clear interactive feedback in dark mode |
| Borders | `border` / `border_strong` / `border_bottom` | `#303746` / `#434C5E` / `#12151A` | Clean dark hairline definition |
| Primary / Muted Text | `text` / `text_muted` | `#F2F5F9` / `#A3AEC0` | High legibility without harsh pure white |
| **Accent (Key Action)** | `accent` / `accent_hover` / `accent_pressed` | `#1975C5` / `#2486DB` / `#135D9E` | Primary CTA button, segmented active fill |
| Accent Text / Indicator | `accent_fg` | `#6CB6FF` | High-contrast dark-mode accent text, active markers, focus ring (WCAG AA >= 4.5:1) |
| Accent Soft Tint | `accent_soft` / `table_select` | `#1C2E42` / `#1E344B` | Tinted controls and row selection |
| Semantic Status | `success` / `warning` / `error` | `#4ADE80` / `#FBBF24` / `#F87171` | High-contrast dark-mode status cues |

---

## 4. Typography

- **Primary UI Font Stack:** `"Segoe UI Variable Text", "Segoe UI", "Microsoft YaHei UI", sans-serif`
  - Native Windows 11/10 Latin clarity paired with crisp Simplified Chinese (`微软雅黑`) fallback for bilingual filenames and labels.
- **Monospace Stack (Paths & Logs only):** `"Consolas", "Microsoft YaHei UI", monospace` at `12px` for `DropPathEdit[mono="true"]` and `QPlainTextEdit` execution logs.
- **Type Scale:**
  - `PageTitle`: `19px`, weight `700`
  - `BrandTitle`: `16px`, weight `700`
  - `SectionTitle`: `13px`, weight `600`
  - Body / Buttons / Inputs: `13px`, weight `400` / `500` / `600`
  - `FieldLabel` / `PageDesc` / Table Header / Status Banner: `12px`
  - `BrandSubtitle` / `NavSection`: `11px`

---

## 5. Layout, Spacing & Radius Scale

- **Window Geometry:** Default `1160 x 780`, minimum `900 x 640`.
- **Shell Structure (`ui/main_window.py`):**
  - Left collapsible NavigationView (`228px` expanded, `74px` collapsed with numbered short labels `01`..`04` and tooltips).
  - Top utility bar (`TopBar`, padding `20px 10px`) holding active module title, segmented language switch (`ID | 中文 | EN`), theme toggle, and manual update checker.
  - Main `QStackedWidget` workspace hosting the 4 task modules.
- **Border Radius Hierarchy (no blanket pill shapes):**
  - `8px`: Cards (`#Card`), tables (`QTableWidget`), tab panes, scroll areas, log consoles.
  - `7px`: Segmented language container (`#SegmentedBox`).
  - `6px`: Standard buttons, primary buttons, tinted buttons, inputs, comboboxes, nav items, status banners, watermark stamp.
  - `5px`: Inner segmented language buttons (`#LangButton`), list items.
  - `3px`: Slim `6px`-tall progress bar (`QProgressBar`).
- **Spacing:** `14px`-`20px` outer shell padding, `8px`-`12px` control spacing, `34px` default table row height (`WatermarkTableWidget`).

---

## 6. Component & State Rules

- **Button Hierarchy (3 deliberate tiers):**
  1. `#PrimaryButton` (solid Cobalt Blue): 1 primary execution action per screen (e.g., `Jalankan Split + TTD`, `Pindahkan Item`, `Export File .txt`, `Jalankan Mapping`, `Terapkan ke Aturan`).
  2. `#TintedButton` (soft accent tint): high-value helper action (e.g., `Preview Posisi TTD`, `Bulk Upload Excel`).
  3. Default `QPushButton` (neutral surface + crisp border): browse, preview, mockup download, edit/delete, clear log.
- **Tables (`WatermarkTableWidget`):** Horizontal row dividers only (`setShowGrid(False)`), alternating subtle row shading, hover highlight, custom `by 许开能` viewport watermark.
- **Inputs (`DropPathEdit` / `PathPickerRow`):** Fluent bottom-accent focus underline (`border-bottom: 2px solid accent`), drag-and-drop file/folder support, monospace path display.
- **Tabs (`QTabBar`):** Fluent pivot underline (`2.5px solid accent` on selected tab) instead of boxed legacy tabs.
- **Required States:**
  - **Empty State (`#EmptyHint`):** Explains what is missing and names the exact next action (e.g., select folder + click Preview or Download Mockup).
  - **Working / Loading State:** Disabled action buttons during background `WorkerThread` jobs, live progress bar, streaming log output.
  - **Error / Done State:** `#StatusBanner[state="error"]` and `[state="done"]` with explicit error detail and recovery guidance.
- **Accessibility & Affordance:**
  - `Qt.PointingHandCursor` on all interactive buttons.
  - Visible `:focus` borders (`2px solid accent`, or `2px solid text` on `#PrimaryButton`) on every focusable control.
  - Both Light and Dark modes tested across all 4 tabs and dialogs.
- **Copywriting Rules:**
  - Zero em dash (`—`) characters anywhere in UI copy or manuals.
  - Zero decorative emoji in headings, buttons, or table labels.
  - Specific action-verb labels (no generic "Get Started" / "Submit").

---

## 7. Written Decision Reasons (Antislop R-31)

- **Why Fluent Cobalt Blue (`#0F6CBD`) on cool neutral (`#F4F6F9`)?** Matches native Windows 11 / C# WinUI 3 expectations for a Windows office tool, keeps long document sessions comfortable, and makes primary actions unmistakable.
- **Why Light default with full Dark toggle?** Office PDF/Excel verification happens mostly in bright workspaces, while a working Dark mode supports low-light use without forcing a "tech dark" default.
- **Why `Segoe UI Variable Text` + `Microsoft YaHei UI` + `Consolas`?** Delivers native Windows clarity for mixed Indonesian, Chinese, and English text, while keeping file paths and regex patterns scannable in monospace.
- **Why `6px` / `8px` radii with bottom-edge borders instead of drop shadows?** Qt stylesheets render clean crisp borders without blurry heavy shadows, reproducing WinUI 3's subtle surface elevation cleanly at any DPI.
- **Why collapsible sidebar with `3px` left accent bar on active item?** The left stripe marks real navigation state (current active module) and survives collapse to `01`-`04` compact mode while maximizing horizontal table space.
- **Why no dashboard stat cards or charts?** Users open this tool to execute file/PDF jobs immediately; fabricated or decorative summary cards would waste vertical space needed for rule tables and previews.
