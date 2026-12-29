# DESIGN.md: Waresuite (仓套件)

> Design direction and visual system for **Waresuite / 仓套件** (`v1.2.7`).
> Tauri v2 + React 19 + TypeScript + Vite + Tailwind CSS + Python Sidecar.

---

## 1. Product Identity & Mood

- **Product:** Cross-module Windows desktop document workbench uniting 8 daily PDF, Excel, and file-batch tools under 3 grouped workflows (*PDF & Signing*, *File Organizer*, *File Utilities*), plus unified Settings (Theme Presets, Language, Google AI Studio, About & Updates).
- **Audience:** Office and operations staff handling Indonesian, Simplified Chinese, and English document batches daily.
- **Visual Direction:** 6 distinct curated pastel accent presets (**Aqua Mint** default, **Rose Coral**, **Warm Amber**, **Emerald Sage**, **Soft Lavender**, **Warm Charcoal**) paired with high-contrast slate surfaces via CSS variables (`data-accent`), `rounded-xl` / `rounded-2xl` geometry, minimalist frameless custom titlebar, collapsible navigation rail, browser-style tool tabs, and `grid-rows` accordion cards keeping primary forms above the fold.
- **Identity Anchors:**
  - Custom app logo (`/applogo.png` / `src-tauri/icons/icon.ico`) in the frameless titlebar and Windows installer/window icon.
  - Minimalist sidebar footer housing unified **Settings** (Appearance & Accent Color Presets, Language, Google AI Studio Model, About & Updates + GitHub/IG links) and version label.
  - Functional Home launcher featuring **Pinned Tools**, **Recent Workspaces** (1-click open with folder auto-fill), and all grouped workflows.
  - Theme mode (`Light | Dark`), accent preset, and interface language (`ID | 中文 | EN`) configured inside Settings and automatically persisted in `localStorage`.

---

## 2. Antislop Liveliness Dials

| Dial | Value | Meaning in This App |
|---|---|---|
| **ENERGY** | **2 (Balanced)** | Approachable pastel Aqua-Mint highlights lift calm slate workspaces without neon visual noise. |
| **RHYTHM** | **2 (Balanced)** | Compact above-the-fold primary form card paired with collapsed-by-default accordion panels for secondary configs and logs/previews (auto-expanded on Preview/Run). |
| **MOTION** | **2 (60fps Functional Transitions)** | Smooth `transition-all duration-200 ease-out` across sidebar width (`w-64` <-> `w-[72px]`), sliding language pill, `grid-rows-[0fr]` -> `grid-rows-[1fr]` accordions, and inline switches. Respects `prefers-reduced-motion`. |

---

## 3. Color System (`src/index.css`)

Palette stays strictly anchored to neutral slate surfaces + Aqua-Mint tokens (`#85D1DB`, `#B3EBF2`, `#B6F2D1`, `#C9FDF2`) with verified WCAG AA contrast (`>= 4.5:1`). Glassmorphism (`backdrop-blur-xs`) is strictly capped (`R-10`) to modal backdrop overlays; all app surfaces, titlebar, dropdowns, and inner modal dialogs remain solid high-contrast surfaces. Active sidebar selection uses Soft Ice Cyan fill + dark ring without a left decorative stripe.

### Light Mode (Default)

| Role | Token / Hex | Text Contrast Rule |
|---|---|---|
| Base Canvas | `#F8FAFC` | `#0F172A` primary ink, `#475569` muted ink |
| Elevated Card Surface | `#FFFFFF` | Hairline border `#E2E8F0` |
| **Primary Accent / Active Pill** | `#85D1DB` (Teal Aqua) | Pair with dark slate `#0F172A` text (11.3:1) |
| **Secondary Accent / Active Nav** | `#B3EBF2` (Soft Ice Cyan) | Pair with `#0F172A` bold text (14.3:1) |
| **Success / Completed / Badge** | `#B6F2D1` (Mint Green) | Pair with deep emerald `#064E3B` text (8.4:1) |
| **Card Tint / Hover Surface** | `#C9FDF2` at 30–50% opacity | Used on dropzone hover, subtle banners, active menu items |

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

- **Frameless TitleBar (`src/components/TitleBar.tsx`):** Solid `h-12` draggable titlebar with logo, active module breadcrumb, sliding-pill `ID | 中文 | EN` switcher, Light/Dark toggle, manual Update check, and Minimize/Maximize/Close controls.
- **Collapsible Sidebar (`src/components/Sidebar.tsx`):** Smooth `w-64` <-> `w-[72px]` transition housing 3 accordion workflow groups (`PDF & Signing`, `File Organizer`, `File Utilities`), clean `#B3EBF2` active item highlight, global `AI Model` configuration button, and social links.
- **Browser-Style Workspace Tabs (`src/components/TabBar.tsx`):** Persistent Home launcher tab plus closeable tool tabs.
- **Accordion Cards (`src/components/AccordionCard.tsx`):** Secondary panels and output logs default to collapsed or compact state (`grid-rows-[0fr]` -> `grid-rows-[1fr]`), auto-expanding when `Preview` or `Execute` runs.
- **Interactive Controls:** Unified drag-and-drop `DropZoneInput`, clipboard-ready `PasteMappingTable`, accessible `ToggleSwitch`, and solid-card modals (`SignaturePreviewModal`, `RuleEditorModals`, `ContractFieldModal`, `CustomPaperLayoutModal`, `AiSettingsModal`, `UpdateModal`) with `Escape` close support and `aria-label` accessibility attributes.
