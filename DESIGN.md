# RYOSUKE KONDO — Portfolio Design Reference

> An editorial portfolio for RYOSUKE KONDO, presenting reporting and photographs of war and everyday life. A dark forest canvas, ivory serif headlines, and muted gold accents support the stories and images.

**Theme:** dark

This document includes the original visual reference and the current approved decisions below. **The current canvas controls visible content and layout. `docs/microcms.md` and `docs/data-contract.md` must follow it; historical typography and CSS examples do not override current decisions.** Canvas design changes do not imply that the Astro site or CMS integration has been implemented.

## Current approved specification

Design-review screens must not display production notes such as 仮原稿, レイアウト確認用, 表示サンプル or リンク先未設定. Keep provisional provenance and unavailable destinations in non-visible node context and documentation instead. This does not approve the copy for publication or configure missing links. Functional empty/error states remain part of the UI.

- Japanese: keep Noto Serif JP. Latin headings: Playfair Display. Latin buttons (including filled page-navigation buttons), body, ordinary links, navigation, metadata, brand utility text and copyright: default serif typeface, represented by Noto Serif on the canvas. No italic text. Website headings (hero, page/section headings, profile name and article/report titles) use Bold (700) on PC and SP; body text, navigation and buttons keep their existing weight.
- Navigation and desktop footer: Vision / Reports / Gallery / About / Contact. Both desktop and mobile footers are borderless. The mobile footer contains copyright only; navigation remains in the mobile header menu. Mobile menu items show English destination names only, without Japanese supplementary descriptions. Omit the menu's bottom journalist-identity block and its divider; retain the top header wordmark and close control. Contact is a separate page with no form. Every header destination (Vision, Reports, Gallery, About, Contact) has a shared Page Return / Device component immediately before its footer: left-aligned ← Back to Home text link to `/`, including archive empty states, on PC and mobile. Reuse Text Link back states, 16px regular Noto Serif and a 44px target. Source-owned spacing is 48px top / 120px sides on desktop and 32px top / 24px sides on mobile. Do not add a self-return on Home or duplicate the existing article/404 recovery navigation.
- Homepage: photograph-backed hero with `View Vision →`, latest image-based reports, and selected-photo slideshow. Standardize its primary navigation labels to View Vision / View Reports / View Gallery, without All; arrows remain separate shared-component elements. No standalone Vision or About section, section subtitles/descriptions, or homepage region filters. About remains accessible from navigation and footer.
- Reports and Gallery archives: select country, then a city belonging to that country. Locations come from the shared locations API. Reports and Gallery omit the top rule above their filters on PC/SP and empty states; retain select underlines, the result/list divider and row separators. Do not place extra cross-archive transition links below Reports or Gallery lists, including empty states; the shared navigation already provides access.
- Gallery archive pagination: shared numbered controls below the photograph list on PC and SP, with 44px targets, regular default-serif labels, an ivory current-page state, gold hover/focus and disabled boundary arrows. Provisional page size is 6 photos; current 3-photo samples show page 1 with both arrows disabled. The component board includes a clearly identified multi-page UI example, not invented photo records. Hide pagination for zero results, preserve location filters when paging, and reset to page 1 when filters change. CMS/Astro pagination remains unimplemented.
- Report metadata: assigned category, country/city, and publication date. There is no series/serial-number field in the CMS design. Unconfirmed categories are omitted.
- Gallery is independent of Reports. Use gallery title/photo/location/takenDate/photoAlt; do not add a separate note block; do not infer a report link or shooting date from an article. Unknown shooting dates are omitted.
- Homepage slideshow selection: additional design field `profile.featuredPhotos` referencing gallery records in selected order. Manual controls, no autoplay; PC and SP share the same chosen photos. In the homepage slideshow, omit visible descriptions and place location on the left and verified capture date on the right below the photograph. Omit unknown dates without substituting article publication dates, and preserve the supplied date precision. Keep image alternative text. Gallery archive descriptions are unchanged.
- Image descriptions: additional design fields `reports.eyecatchAlt`, `reports.eyecatchCaption`, and `gallery.photoAlt`. CMS fields are registered and verified against local definitions; site data migration remains unimplemented.
- Shared components are the style source. Page instances override content, images, destinations and state, not common heights or typography. Review PC and SP after editing the source component.
- Every page-navigation button includes a separate, component-owned directional arrow. Filled Button states use a trailing → for forward navigation. Back navigation uses a leading ← in shared Text Link states; unused left-arrow filled-button parts have been removed. The 404 recovery action is a background-free text link reading ← Back to Home, using shared Text Link back-direction states rather than the filled Button component. Instance labels contain only the wording, not the arrow. Preserve this across PC/SP and button states. Filter reset, menu and slideshow controls are actions, not page-navigation buttons.
- Shared page headings contain the route name only, without duplicate subtitles, descriptions or eyebrow labels. Article title/metadata and 404 guidance remain distinct. Article headings include a compact, left-aligned ← Back to Reports link on PC and SP. Use shared Article Back Link states and a shared placement component: 12px regular default serif, a separate left arrow, 44px touch target and gold hover/focus. Keep article titles centered and do not override shared link styles on page instances. Article endings reuse the same compact Article Back Navigation component as the upper link, with a left arrow and 12px regular default serif instead of a filled button. Omit the extra View Gallery destination.
- Vision currently contains a single heading and two paragraphs through shared Vision Draft PC/SP variants. The copy is user-requested and provisional; provenance is in non-visible context. The CMS contract is profile.visionTitle plus plain-text profile.visionBody. Do not add separate introduction, principles, photographs or in-content CTA blocks absent from the current canvas. Replace sample copy before publication; missing production copy uses the existing pending notice.
- Contact contains only Email, LinkedIn and X rows through shared Contact Channel/Contact Channels components. Map them to profile.contactEmail/linkedinUrl/xUrl. Destinations remain unconfigured; do not invent addresses or add an inquiry note, form or extra CTA. Hide missing channels in production and show the pending notice if all are missing.
- About contains the role, name and career paragraph once, mapped to profile.role/name/career. There is no portrait, timeline or additional achievements section. Profile Name remains 32px desktop and 24px mobile, Playfair Display Bold, 1.4 line height and restrained tracking (−0.6px / −0.3px).
- CMS audit of saved design.pen (2026-12-13): homepage copy maps to profile.heroTitle/heroIntroduction; Vision gets its own visionTitle; article prose uses the existing reports.content field (some canvas context still says reports.body). No standalone article lead/external destination, Gallery note or media-logo feature is present. The canvas itself was not modified. Saved references and PC/SP content structure were inspected; rendered appearance was not verified because pen.dev MCP access was unavailable.


See [the display data contract](docs/data-contract.md) for exact field mappings, missing-data behavior, and the separation from the legacy fixed-data implementation. Current reporting covers Ukraine, with Lviv, Kyiv, and Kharkiv as known cities; do not invent reporting locations or classify Saltivka as a separate city.

## Tokens — Colors

| Name | Value | Token | Role |

|------|-------|-------|------|

| Forest Dark | `#101311` | `--bg` | Page canvas, all section backgrounds — the dark green-tinted ground used by the current site |

| Ivory Ink | `#e6e8df` | `--ink` | Primary text, filled buttons, all iconography, form labels. The dominant non-canvas color — drives every typographic and interactive element |

| Forest Dark Reverse | `#101311` | `--reverse-ink` | Text color inside filled ivory buttons, reverse-fill surfaces, and form input contrast. Used sparingly as the counter-tone to Ivory Ink |

| Sage Gray | `#a5ada3` | `--muted` | Muted helper text, secondary metadata, subdued form placeholder tones. The muted neutral that softens Ivory Ink for non-primary copy |

| Forest Line | `#3b433b` | `--line` | Section dividers, borders, and hairline rules |

| Muted Gold | `#c9ad74` | `--accent` | Gold accent for outlined action borders, linked labels, and lightweight interactive emphasis. |

## Reference Typography — current fonts are specified above

### Copernicus — Copernicus carries the entire voice — it is a high-contrast transitional serif whose terminals and sharp serifs make 70–90px display sizes feel literary rather than decorative. The signature move is its aggressive negative tracking: -0.092em at 90px tightens the headline into a near-solid mass of type, which against the dark forest ground reads as a printed editorial pull-quote, not a SaaS H1. Body sizes (15–18px) sit at near-normal tracking, so the tension between tight display and loose running text mirrors a magazine spread. · `--font-copernicus`

- **Substitute:** Playfair Display (display), Lora (body), or any high-contrast transitional serif — Source Serif Pro as a free fallback

- **Weights:** 400, 700

- **Sizes:** 11, 14, 15, 16, 18, 25, 30, 40, 48, 60, 70, 80, 90

- **Line height:** 0.84, 1.00, 1.04, 1.05, 1.08, 1.10, 1.15, 1.17, 1.20, 1.21, 1.27, 1.28, 1.30

- **Letter spacing:** -0.092em at 90px display, scaling to -0.047em at 30px, -0.010em at 16px body, 0em at 14px and below

- **OpenType features:** `"liga" on, "kern" on`

- **Role:** Copernicus carries the entire voice — it is a high-contrast transitional serif whose terminals and sharp serifs make 70–90px display sizes feel literary rather than decorative. The signature move is its aggressive negative tracking: -0.092em at 90px tightens the headline into a near-solid mass of type, which against the dark forest ground reads as a printed editorial pull-quote, not a SaaS H1. Body sizes (15–18px) sit at near-normal tracking, so the tension between tight display and loose running text mirrors a magazine spread.

### Helvetica — A vestigial system-font presence — appears only in minor utility spots (small labels, icons-in-text). Not a typographic voice; effectively a fallback safety net. · `--font-helvetica`

- **Substitute:** system-ui, -apple-system, Helvetica, Arial, sans-serif

- **Weights:** 400

- **Sizes:** 15

- **Line height:** 1.50

- **Letter spacing:** 0.0070em

- **Role:** A vestigial system-font presence — appears only in minor utility spots (small labels, icons-in-text). Not a typographic voice; effectively a fallback safety net.

### Type Scale

| Role | Family | Weight | Size | Line Height | Letter Spacing | Token |

|------|--------|--------|------|-------------|----------------|-------|

| nano | — | — | 11px | 1.3 | 0px | `--text-nano` |

| caption | — | — | 14px | 1.3 | 0px | `--text-caption` |

| body | — | — | 16px | 1.27 | -0.16px | `--text-body` |

| body-lg | — | — | 18px | 1.21 | -0.216px | `--text-body-lg` |

| subheading | — | — | 25px | 1.15 | -0.875px | `--text-subheading` |

| heading | — | — | 40px | 1.08 | -2px | `--text-heading` |

| heading-lg | — | — | 48px | 1.05 | -2.69px | `--text-heading-lg` |

| heading-xl | — | — | 60px | 1.04 | -3.78px | `--text-heading-xl` |

| display | — | — | 70px | 1 | -4.83px | `--text-display` |

| display-lg | — | — | 90px | 0.84 | -8.28px | `--text-display-lg` |

## Tokens — Spacing & Shapes

**Base unit:** 4px

**Density:** comfortable

### Spacing Scale

| Name | Value | Token |

|------|-------|-------|

| 4 | 4px | `--spacing-4` |

| 8 | 8px | `--spacing-8` |

| 12 | 12px | `--spacing-12` |

| 16 | 16px | `--spacing-16` |

| 20 | 20px | `--spacing-20` |

| 24 | 24px | `--spacing-24` |

| 32 | 32px | `--spacing-32` |

| 36 | 36px | `--spacing-36` |

| 40 | 40px | `--spacing-40` |

| 60 | 60px | `--spacing-60` |

| 80 | 80px | `--spacing-80` |

| 100 | 100px | `--spacing-100` |

| 120 | 120px | `--spacing-120` |

| 140 | 140px | `--spacing-140` |

| 188 | 188px | `--spacing-188` |

| 220 | 220px | `--spacing-220` |

### Border Radius

| Element | Value |

|---------|-------|

| tags | 0px |

| inputs | 0px |

| buttons | 0px |

| largeSurface | 40px |

### Layout

- **Page max-width:** 1200px

- **Section gap:** 80-120px

- **Card padding:** 30px

- **Element gap:** 15px

## Components

### Filled Ivory CTA Button

**Role:** Primary navigation such as 'View Vision →', 'View Reports →', and 'View Gallery →'.

Solid #e6e8df background, #101311 text, upright default serif type at 15px 400 (Noto Serif on the canvas for Latin, Noto Serif JP for Japanese), 12px vertical and 20px horizontal padding, square corners. Minimum height 44px. Hover uses a subtle opacity shift; keyboard focus uses a 2px Muted Gold outline. No shadows, movement, or italics.

### Dependent Country / Region Select

**Role:** Archive filtering for Reports and Gallery; not used on the homepage.

Separate country and region selectors with labels, transparent backgrounds, 52px controls, 12px horizontal inset, and a Forest Line bottom rule. Use upright Noto Serif JP. Hover accents the rule in Muted Gold; focus uses a 2px gold outline. Country selection determines the available cities. A country change resets the region to all regions; disable region selection until a country is selected. Do not use region tabs or invent country options.

### Inline Link

**Role:** In-prose hyperlinks — for related reports, the vision page, and profile or contact information

Use upright 15–18px text, underline, and a 44px minimum target where presented as a standalone control. The shared text-link component uses Ivory Ink by default and Muted Gold on hover, with a visible gold focus outline. Internal navigation uses →; external links use ↗. Filter-reset actions use the Text Button component rather than a navigation link.

### Bottom-Border Text Input

**Role:** Form fields — name, email, and message, if a contact form is introduced

No background, no surrounding box. A single 1px #3b433b bottom border defines the field. Label sits above the input in Copernicus 14–15px 400 #e6e8df with an asterisk for required fields. Placeholder text in #a5ada3 at the same size. Focus state deepens the bottom border to ~2px or shifts it to #c9ad74 — no outline glow, no floating label animation.

### Radio Option Row

**Role:** Single-select inquiry options, if a contact form needs them

Custom circular radio: 18px outer ring, 1px #3b433b border, #c9ad74 fill on the inner dot when selected. Label sits to the right in Copernicus 15px 400 #e6e8df. No background highlight on the row, no card wrapper — the radio is the only visual unit.

### Navigation Bar

**Role:** Top-of-page site navigation

Full-width Forest Dark, no shadow. RYOSUKE KONDO is left-aligned, with Vision / Reports / Gallery / About / Contact navigation on desktop. Do not add a separate Contact CTA that duplicates the menu link. Use the shared Header components: 88px desktop, 72px mobile. Navigation and menu controls have 44px targets; a hairline Forest Line rule sits below.

### Hairline Divider Rule

**Role:** Structural separator between content sections; do not add a footer divider

1px solid #3b433b, full-width or content-width. The only structural line in the system — replaces borders, card edges, and section transitions that other systems would draw with shadows or backgrounds.

### Large Media Surface

**Role:** Large-format field photographs accompanying reports and the photo archive

Use field photographs on the Forest Dark canvas with no cast shadow. Include location and report context in captions. The retained large-surface radius token is ~40px; it is available for a large media container without requiring rounded photographs throughout the site.

### Footer Column Block

**Role:** Vision / Reports / Gallery / About / Contact links.

Place copyright on the left and compact navigation on the right within the same main row. Desktop navigation inherits the Header's typography and 32px gap, with matching page gutters and right edge; do not distribute links into equal-width columns. On mobile, display copyright only and omit footer navigation; keep navigation in the header menu. On desktop, align the copyright's 44px row with the navigation links. Do not display a footer statement or tagline below copyright. Use shared Navigation Link instances with 44px targets. Do not add a top hairline or other footer border on desktop or mobile. Do not add unprovided social profiles or combine About and Contact.

### Social Link Badge

**Role:** Links to verified public profiles, when provided

Small circular outline (~32px diameter, 1px #3b433b border), icon centered inside in #e6e8df. No fill, no background — the circle is implied only by the stroke.

## Do's and Don'ts

### Do

- Use Playfair Display for Latin headings. Use the default serif typeface (Noto Serif on the canvas) for Latin buttons, body copy, ordinary links, navigation, metadata and action controls. Keep Noto Serif JP for Japanese. Preserve readable line heights and shared touch-target sizes.

- Use #101311 (Forest Dark) as the canvas for every section; do not introduce white, cool gray, or any other background tone.

- Reserve #c9ad74 (Muted Gold) exclusively for active states, in-prose links, and the active tab — never use it for fills, large surfaces, or decorative accents.

- Apply aggressive negative tracking to all display sizes (≥40px): at minimum -0.047em, scaling to -0.092em at 90px. Body sizes (15–18px) stay at near-zero tracking.

- Use the Filled Ivory CTA Button with square corners and upright labels; use shared default/hover/focus/disabled states and the Text Link or Text Button pattern for secondary actions.

- Separate sections and structure pages with 1px #3b433b hairline rules rather than borders, shadows, or background tints.

- Center key editorial blocks (hero, section headings, body paragraphs) at a 1200px max-width with generous 80–120px section gaps.

### Don't

- Do not add drop shadows, glows, or any box-shadow value to cards, buttons, or floating elements — the system is flat by design.

- Do not use border-radius on buttons, inputs, badges, or tags — keep them at 0px. The 40px radius is reserved for large media surfaces.

- Do not introduce a second accent color or a second gold shade — Muted Gold is the only chromatic note in the system.

- Current website headings use Bold (700), with Playfair Display for Latin and Noto Serif JP for Japanese. This overrides the original Copernicus 400 reference; do not apply heading weight to body text, navigation or buttons.

- Do not apply Playfair Display to Latin buttons, body copy, ordinary links, navigation, metadata or copyright. Those roles use the default serif typeface, including both the label and separate arrow in filled page-navigation buttons.

- Do not wrap content in cards with backgrounds, borders, or padding blocks — let type sit directly on the Forest Dark canvas.

- Do not use white as a page or section background — retain the dark Forest Dark canvas.

## Surfaces

| Level | Name | Value | Purpose |

|-------|------|-------|---------|

| 1 | Forest Dark | `#101311` | Page canvas — the single base surface for the entire site |

| 2 | Ivory Ink | `#e6e8df` | Filled button surface and inverted text background |

| 3 | Forest Dark Reverse | `#101311` | Reverse-fill elements (button labels, form field text) on Ivory Ink |

## Elevation

The system intentionally avoids all box-shadows and z-axis elevation. Depth is communicated exclusively through the dark Forest Dark canvas against Ivory Ink type and a single hairline rule. A filled ivory button reads as 'pressed' through color contrast alone, not through a drop shadow — a deliberate editorial choice that keeps every page on a single typographic plane.

## Imagery

Field photography is central to the portfolio. Use photographs from the reporting itself, with accurate captions and meaningful alternative text. Present people, streets, and everyday scenes in their reporting context. Avoid decorative product mockups, stock imagery, or invented scenes. Reports and Gallery reference the same locations API but remain independent content records. Do not assign photographs to places they do not depict, derive shooting dates from publication dates, or infer photo-to-report relationships from shared image files.

## Layout

Center content within ~1200px on Forest Dark. The homepage hero uses a reporting photograph as its background, a dark overlay, centered type and `View Vision →`; photograph context sits inside its bottom edge. Follow with large Reports / Gallery headings, without subtitles or descriptions. Do not add a homepage About section; retain the separate About page and navigation/footer links. Reports use side-by-side image-and-text linked rows on desktop. On mobile, show an uncropped photograph across the full row width, followed by location/publication date, an 18px title and the read-article action. Keep each entire item a single link and let its height follow its content. Gallery on the homepage is a manual selected-photo slideshow, while the Gallery archive remains a vertical photo collection. Use the shared five-destination Header and Footer components. Avoid card grids, sidebars, shadows and decorative surfaces.

The mobile shared component uses a 342×179px image at the 390px canvas size, preserving the supplied 1280×670px photographs with `contain`. Image fills in `.pen` couple the asset URL and fit mode as one atomic value, so per-article image-content overrides retain the source component's `contain` policy; layout and dimensions remain on the shared component, with no instance height overrides. For the eventual website migration, use full-width images with natural height (`height: auto`), not a fixed-height crop. This canvas change does not implement that migration.

## Component library organization

Keep the component library in separate, top-aligned category boards above the website screens, rather than one long vertical frame. Move original nodes; do not duplicate/detach source components or change page styling just to rearrange previews. Device and slideshow variants are shown side by side where space permits.

| Board | Root ID |
| --- | --- |
| Foundations & Behavior | `xAKNY` |
| Controls | `Jgdz4` |
| Filters & Pagination | `WfR7x` |
| Report Rows & Archive | `C4LXGp` |
| Shared Layout | `Ujdc0` |
| Gallery Slideshow | `W35QZc` |
| Page Content | `F506x` |
| Article Rich Text | `kDPAO` |

`xAKNY` now contains foundations, behavior, inventory and data-contract notes only. It is not the container for all components. The reorganization preserves existing component IDs and all 25 website/menu previews without rendering changes.

## Article rich-text specimen — design only

The article “警報の鳴らない特別な昼下がり” has a user-requested provisional body on PC and SP, identified as a fixture in non-visible context and documentation rather than on-screen disclaimers. Shared `Article Rich Text / Device` variants demonstrate H2–H6, paragraphs and line breaks, strong/underline/strikethrough, links, a full-ratio image and caption, blockquote, nested unordered and ordered lists, a semantic table, horizontal rule, inline/preformatted code and an inert media-embed placeholder. H1 remains the article title. Other article manuscripts remain pending.

Use an 840px desktop reading column with 18px Japanese body text and 16px body text on mobile; body line height is 1.95. Ordered and unordered lists use a tighter 1.6 line height and 8px item gap on both PC and mobile, with nested indentation preserved; keep paragraph and heading spacing unchanged. Headings are Bold; no italics. Code has the explicit technical-type exception IBM Plex Mono. Keep meaningful image alt text and table column headings. The mobile sample table fits the reading column; wider real tables and code must be handled without clipping. Real HTML must flow inline for text marks, validate link URLs, sanitize output and allowlist embeds. This is a visual fixture, not verified reporting, a real interview, a live video, or implemented microCMS HTML rendering; replace provisional content before publication.

## Agent Prompt Guide

**Quick Color Reference**

- text: #e6e8df (Ivory Ink)

- background: #101311 (Forest Dark)

- border: #3b433b (hairline rules only)

- accent: #c9ad74 (Muted Gold — links, active tab, radio dot)

- muted text: #a5ada3 (Sage Gray)

- primary action: #e6e8df (filled action)

**Example Component Prompts**

1. *Hero block*: reporting photograph background with a dark overlay, upright Noto Serif JP headline and Japanese body, default serif identity text (Noto Serif on the canvas), and the shared `View Vision →` button with the default serif typeface. Center the content; place country/city context inside the photograph's bottom edge. Use article eyecatch/location fields, not a series field.

2. *Archive filtering*: use the shared country and region Select components. Populate them from published locations. On country change, reset region; update the selected location and result count. No homepage filter and no independent city/country lists in article records.

3. *Bottom-border text input*: Label above in 14px Copernicus 400 #e6e8df with required asterisk, then a transparent input with a 1px #3b433b bottom border only, 15px Copernicus placeholder text in #a5ada3. No box, no background, no rounded corners.

4. *Inline link inside a body paragraph*: A 15–18px Copernicus body sentence in #e6e8df with a single word wrapped in #c9ad74 underline — color and underline are the only differentiators from the surrounding text.

5. *Field photograph section*: Forest Dark canvas, a field photograph with its location and report caption, no shadow, aligned to the shared header/footer content width (up to 1200px), centered, with 80–120px of empty Forest Dark above and below.

## Editorial Direction

Use the rhythm of an editorial publication: large serif headlines, readable report text, generous whitespace, and fine divider rules. Let the reporting and photographs establish the subject. Navigation and labels should describe the portfolio's reports, field archive, vision, and profile rather than a software product or advertising service.

## Historical CSS Token Examples — not the current implementation

### CSS Custom Properties

\`\`\`css

:root {

  /* Colors */

  --bg: #101311;

  --ink: #e6e8df;

  --reverse-ink: #101311;

  --muted: #a5ada3;

  --accent: #c9ad74;

  --line: #3b433b;

  /* Typography — Font Families */

  --font-copernicus: 'Copernicus', ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;

  --font-helvetica: 'Helvetica', ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;

  /* Typography — Scale */

  --text-nano: 11px;

  --leading-nano: 1.3;

  --tracking-nano: 0px;

  --text-caption: 14px;

  --leading-caption: 1.3;

  --tracking-caption: 0px;

  --text-body: 16px;

  --leading-body: 1.27;

  --tracking-body: -0.16px;

  --text-body-lg: 18px;

  --leading-body-lg: 1.21;

  --tracking-body-lg: -0.216px;

  --text-subheading: 25px;

  --leading-subheading: 1.15;

  --tracking-subheading: -0.875px;

  --text-heading: 40px;

  --leading-heading: 1.08;

  --tracking-heading: -2px;

  --text-heading-lg: 48px;

  --leading-heading-lg: 1.05;

  --tracking-heading-lg: -2.69px;

  --text-heading-xl: 60px;

  --leading-heading-xl: 1.04;

  --tracking-heading-xl: -3.78px;

  --text-display: 70px;

  --leading-display: 1;

  --tracking-display: -4.83px;

  --text-display-lg: 90px;

  --leading-display-lg: 0.84;

  --tracking-display-lg: -8.28px;

  /* Typography — Weights */

  --font-weight-regular: 400;

  --font-weight-bold: 700;

  /* Spacing */

  --spacing-unit: 4px;

  --spacing-4: 4px;

  --spacing-8: 8px;

  --spacing-12: 12px;

  --spacing-16: 16px;

  --spacing-20: 20px;

  --spacing-24: 24px;

  --spacing-32: 32px;

  --spacing-36: 36px;

  --spacing-40: 40px;

  --spacing-60: 60px;

  --spacing-80: 80px;

  --spacing-100: 100px;

  --spacing-120: 120px;

  --spacing-140: 140px;

  --spacing-188: 188px;

  --spacing-220: 220px;

  /* Layout */

  --page-max-width: 1200px;

  --section-gap: 80-120px;

  --card-padding: 30px;

  --element-gap: 15px;

  /* Border Radius */

  --radius-3xl: 40px;

  /* Named Radii */

  --radius-tags: 0px;

  --radius-inputs: 0px;

  --radius-buttons: 0px;

  --radius-largesurface: 40px;

  /* Surfaces */

  --surface-background: #101311;

  --surface-ink: #e6e8df;

  --surface-reverse: #101311;

}

\`\`\`

### Tailwind v4

\`\`\`css

@theme {

  /* Colors */

  --color-background: #101311;

  --color-ink: #e6e8df;

  --color-reverse-ink: #101311;

  --color-muted: #a5ada3;

  --color-accent: #c9ad74;

  --color-line: #3b433b;

  /* Typography */

  --font-copernicus: 'Copernicus', ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;

  --font-helvetica: 'Helvetica', ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;

  /* Typography — Scale */

  --text-nano: 11px;

  --leading-nano: 1.3;

  --tracking-nano: 0px;

  --text-caption: 14px;

  --leading-caption: 1.3;

  --tracking-caption: 0px;

  --text-body: 16px;

  --leading-body: 1.27;

  --tracking-body: -0.16px;

  --text-body-lg: 18px;

  --leading-body-lg: 1.21;

  --tracking-body-lg: -0.216px;

  --text-subheading: 25px;

  --leading-subheading: 1.15;

  --tracking-subheading: -0.875px;

  --text-heading: 40px;

  --leading-heading: 1.08;

  --tracking-heading: -2px;

  --text-heading-lg: 48px;

  --leading-heading-lg: 1.05;

  --tracking-heading-lg: -2.69px;

  --text-heading-xl: 60px;

  --leading-heading-xl: 1.04;

  --tracking-heading-xl: -3.78px;

  --text-display: 70px;

  --leading-display: 1;

  --tracking-display: -4.83px;

  --text-display-lg: 90px;

  --leading-display-lg: 0.84;

  --tracking-display-lg: -8.28px;

  /* Spacing */

  --spacing-4: 4px;

  --spacing-8: 8px;

  --spacing-12: 12px;

  --spacing-16: 16px;

  --spacing-20: 20px;

  --spacing-24: 24px;

  --spacing-32: 32px;

  --spacing-36: 36px;

  --spacing-40: 40px;

  --spacing-60: 60px;

  --spacing-80: 80px;

  --spacing-100: 100px;

  --spacing-120: 120px;

  --spacing-140: 140px;

  --spacing-188: 188px;

  --spacing-220: 220px;

  /* Border Radius */

  --radius-3xl: 40px;

}

\`\`\`
