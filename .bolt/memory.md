# Project memory

## Product intent & audience

- Arabic-language (RTL) tools/preview app: home page with header (theme toggle), welcome card, settings side menu (language & appearance), and a grid of tool cards that route to full tool pages.
- Tools are routed client-side in App.tsx via a `path` state (e.g. `/tools/design/wallpaper` or any path ending in `/wallpaper`); tool pages render instead of the home page while Header, SideMenu, and Footer remain mounted.
- User supplies source files externally and asks them to be integrated and previewed; missing pieces are inferred from surrounding code.

## Brand personality & voice

- Arabic-facing interface, full RTL layout; copy in Arabic with English translations maintained in parallel.
- Assistant communicates with the user in Arabic.

## Visual design & UX direction

- Dark/light theme toggle persisted across sessions; Tailwind class-based dark mode.
- Home layout: header with theme toggle, centered welcome card, settings side menu (language, appearance), and a card grid of tools.
- WallpaperCreator tool: color palette + custom color picker (with hue slider and eye-dropper), solid/linear/radial gradient styles, preset sizes plus custom width/height with a size range slider, preview, download (incl. PDF export), palette section, loading/error/close/back states.
- Custom icon module (not lucide-react) is used for app icons (back arrow, check, chevron, close); keep icons in sync with usage.

## Decisions, constraints & rationale

- Stack: Vite + React (JSX), Tailwind v3 (not v4) — v4-style CSS was adapted to v3. Path alias `@/` → `./src` already configured in vite.config.ts and tsconfig.json.
- Project modules: App.tsx, index.css, main.tsx, Preview.tsx, ToolCard component, custom icons file, shims/ directory for translation bindings, WallpaperCreator.tsx and DownloadButtons.tsx under src/components/.
- Shims provide a local translation system (replacing `next-intl` imports from user-supplied components); supports interpolation parameters (e.g. `sizeRange`) and bilingual (AR/EN) keys, including color names. Wallpaper keys: preview, download, downloadTitle, scale, loading, close, error, palette, customColor, style, solid, linear, radial, size, showAll, back, primaryColor, secondaryColor, pickerLabel, hueLabel, eyeDropper, customSize, width, height, sizeRange.
- PDF export in DownloadButtons was enabled by adding the required library, since WallpaperCreator exposes a PDF download option.
- Duplicate `.txt` copies of source files were removed; treat `.txt` duplicates as noise.
- Do not override user-supplied file content; only adapt for tooling versions or missing dependencies (with a note to the user).
- Build must pass type-checking; missing components/exports referenced by user files are created to match expected design.

## Open questions & assumptions

- Uploaded files are treated as the source of truth; future uploads may replace them.
- Assumed custom icon file is authoritative for icons unless user requests lucide-react.
- Assumed user-supplied components may import libraries not in the stack (e.g. next-intl); the pattern is to redirect such imports to local shims rather than installing the original libraries.