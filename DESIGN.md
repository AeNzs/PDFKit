# DESIGN.md: PDF整理工具

> Design direction and visual system for **PDF整理工具** (`v1.2.2`, watermark `by 许开能`).
> Tauri v2 + React + Vite + Tailwind CSS + Lucide Icons + Python Sidecar.

---

## 1. Product Identity & Mood

- **Product:** Cross-module Windows desktop document workbench combining 4 daily PDF & Excel workflows (01 PDF Split & TTD, 02 Excel File/Folder Mover, 03 Directory List Exporter, 04 Logic-Based Auto Mapping).
- **Audience:** Office & operations staff handling Indonesian / Simplified Chinese / English invoice batches daily.
- **Visual Direction:** Crisp pastel **Aqua-Mint** accents paired with high-contrast slate surfaces, `rounded-xl` / `rounded-2xl` geometry, frameless custom titlebar, collapsible navigation rail, and `grid-rows` accordion cards keeping primary forms above the fold.
- **Identity Anchors:**
  - Custom app logo (`/applogo.png` / `assets/applogo.ico`) in the frameless titlebar and Windows installer/window icon.
  - Persistent `by 许开能` badge in the sidebar footer and subtle watermark inside result/rule tables.
  - Animated sliding-pill language switcher (`ID | 中文 | EN`) and Light/Dark toggle in the custom titlebar.

---

## 2. Antislop Liveliness Dials

| Dial | Value | Meaning in This App |
|---|---|---|
| **ENERGY** | **2 (Balanced)** | Approachable pastel Aqua-Mint highlights lift calm slate workspaces without neon visual noise. |
| **RHYTHM** | **2 (Balanced)** | Compact above-the-fold primary form card paired with collapsed-by-default accordion panels for secondary configs and logs/previews (auto-expanded on Preview/Run). |
| **MOTION** | **2 (60fps Functional Transitions)** | Smooth `transition-all duration-200 ease-out` across sidebar width (`w-64` <-> `w-[72px]`), sliding language pill, `grid-rows-[0fr]` -> `grid-rows-[1fr]` accordions, and inline switches. Respects `prefers-reduced-motion`. |

---

## 3. Color System (`src/index.css`)

Palette stays strictly anchored to neutral slate surfaces + Aqua-Mint tokens (`#85D1DB`, `#B3EBF2`, `#B6F2D1`, `#C9FDF2`) with verified WCAG AA contrast (`>= 4.5:1`). Glassmorphism (`backdrop-blur`) is capped to modal overlays and custom titlebar; subtle glow in Dark Mode is capped to primary CTAs and active toggles.

### Light Mode (Default)

| Role | Token / Hex | Text Contrast Rule |
|---|---|---|
| Base Canvas | `#F8FAFC` | `#0F172A` primary ink, `#475569` muted ink |
| Elevated Card Surface | `#FFFFFF` | Hairline border `#E2E8F0` |
| **Primary Accent / Active Pill** | `#85D1DB` (Teal Aqua) | Pair with dark slate `#0F172A` text (11.3:1) |
| **Secondary Accent / Active Nav** | `#B3EBF2` (Soft Ice Cyan) | Pair with `#0F172A` text + dark accent bar (14.3:1) |
| **Success / Completed / Badge** | `#B6F2D1` (Mint Green) | Pair with deep emerald `#064E3B` text (8.4:1) |
| **Card Tint / Hover / Glass** | `#C9FDF2` at 30–50% opacity | Used on dropzone hover, subtle banners, modal highlights |

### Dark Mode (`html.dark`)

| Role | Token / Hex | Purpose |
|---|---|---|
| Base Canvas | `#0B1114` | Deep slate-teal background |
| Elevated Card Surface | `#111A1E` | Clean dark slate-teal card plane |
| Borders | `#1E2D33` | Subtle dark teal hairline border |
| Text Ink | `#F1F8FA` / `#94B4BC` | Razor-sharp primary & muted slate-cyan ink |
| Glowing Accents (Focal only) | `#85D1DB` / `#B6F2D1` | Primary CTA button, active toggle track, active sidebar ring |

---

## 4. Layout & Interactive Controls

- **Frameless TitleBar (`src/components/TitleBar.tsx`):** `h-12` draggable titlebar with logo, active module breadcrumb, sliding-pill `ID | 中文 | EN` switcher, Light/Dark toggle, manual Update check, and Minimize/Maximize/Close controls.
- **Collapsible Sidebar (`src/components/Sidebar.tsx`):** Smooth `w-64` <-> `w-[72px]` transition housing modules `01`–`04` with Lucide icons, active `#B3EBF2` highlight, and `by 许开能` badge.
- **Accordion Cards (`src/components/AccordionCard.tsx`):** Secondary panels (*Signature Rules*, *Source Folder Paths & Alias Table*) and output panels (*Preview & Logs*) default to **collapsed** on load (`grid-rows-[0fr]`), auto-expanding (`grid-rows-[1fr]`) when `Preview` or `Jalankan` runs.
- **Interactive Controls:**
  - Drag-and-drop `DropZoneInput` supporting Option A in Module 01 (`mode="pdf_any"`: 1 unified PDF/Folder dropzone + `[File]` and `[Folder]` buttons).
  - Accessible `ToggleSwitch` controls for inline rule enable/disable and `Hanya TTD` mode.
  - Glassmorphism `SignaturePreviewModal`, `RuleEditorModals`, and `UpdateModal` (`Escape` to close).
