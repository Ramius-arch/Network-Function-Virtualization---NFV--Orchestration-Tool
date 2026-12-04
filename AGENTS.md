# Atomic NFV Orchestration - Project Rules & Design Contract

This workspace rule enforces the visual, UX, and engineering standards for the Atomic NFV Orchestration platform.

## Visual Direction & Signal-to-Noise Discipline

- **Aesthetic Family:** Restrained enterprise infrastructure (Linear / Cloudflare / Dieter Rams industrial hardware). Matte surfaces, 1px hairline structure, generous whitespace, high signal-to-noise ratio.
- **Color System (Locked):**
  - Cool neutral carbon base in dark mode (`#090A0C` canvas, `#111317` surface, `#171A21` elevated, `#222630` border) and crisp studio neutral in light mode (`#F6F7F9` canvas, `#FFFFFF` surface, `#EEF0F4` elevated, `#DCE0E8` border).
  - Single functional brand accent: desaturated Cobalt (`#3B82F6` dark / `#2563EB` light).
  - Semantic status colors strictly reserved for real state: healthy (`#22C55E`), warning/standby (`#F59E0B`), fault/destructive (`#EF4444`).
  - **Banned:** Purple/violet/cyan AI gradients, blurred background glow blobs, animated laser border beams, glassmorphism soup, pure `#000000` canvas, and OS emojis in UI chrome.
- **Typography:**
  - `Geist` for display and UI text; `Geist Mono` for metrics, IPs, CIDRs, and operational logs.
  - Minimum readable size `12px` (`text-xs`) for metadata and `14px` (`text-sm`) for controls. Always apply `tabular-nums` to numeric readouts.
  - Sentence case for headings and buttons. Never use sci-fi `ALL_CAPS_SNAKE_CASE` button labels.
  - **Zero em-dashes (`—`)** in visible UI strings; use hyphens, colons, or crisp sentence breaks.
- **Icons:** Use `lucide-react` exclusively with standardized `strokeWidth={1.75}`. Never mix icon packs or raw emoji icons.

## Motion & Interactivity Guardrails

- Animate only GPU-composited properties (`transform`, `opacity`). Never use `transition: all`.
- Never bind React `useState` to `mousemove` or `scroll` events; use Framer Motion `useMotionValue` + `useSpring` + `useTransform`.
- Honor `prefers-reduced-motion` across all animations and cursor-tracking effects.
- Gate hover lifts behind `@media (hover: hover) and (pointer: fine)` and provide crisp `:active` press feedback (`scale(0.97)`) and `focus-visible` rings.
- Keep all landing-page CTAs single-intent (no duplicate buttons doing the same action in the same viewport) and avoid third-party multi-megabyte WebGL embeds when a native spring-physics visual delivers faster LCP and cleaner brand fit.

## Architecture & Verification Gates

- Keep `OrchestrationContext` as the single client source of truth across Overview, Topology, Monitoring, Provisioning, and Operations so every mutation updates all views consistently.
- Normalize telemetry throughput into consistent numeric `Mbps` on a dedicated secondary chart axis separate from `0-100%` CPU/Memory utilization.
- Before considering any change complete, verify `npm run lint-all`, `npm run test-all`, `npm run build-all`, and inspect rendered desktop/tablet/mobile breakpoints locally with zero console errors.
