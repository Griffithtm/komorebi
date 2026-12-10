# Design System: Komorebi
**Implementation:** Komorebi Prototype V3.

## 1. Visual Theme & Atmosphere
Quiet Japanese study desk, warm paper, matcha ink, generous space. Balanced density (5), gentle asymmetry (5), restrained motion (3). Original identity: 木漏れ日 / Komorebi, sunlight through leaves. Product copy is Vietnamese; Japanese content retains Japanese glyphs. All progress values are labeled sample data. HanziCozy (https://hanzicozy.today/) informed the approachable learning tone only.

## 2. Color Palette & Roles
- Warm Paper (#F7F6F0): application canvas.
- Porcelain (#FFFFFF): elevated content surface.
- Matcha Ink (#355E45): primary action, selected navigation, focus ring.
- Sage Wash (#E8EEE3): secondary learning surfaces and quiet progress backgrounds.
- Deep Olive (#273B30): text and headings.
- Muted Moss (#667268): supporting text.
- Paper Edge (#DDE2D8): structural borders.
- Sakura Wash (#F3E3E0): subtle decorative accent, never primary text.
- Clay Error (#A33E34): validation and destructive controls with text labels.
- Harvest (#80601F): pending review and warning text on pale cream.

| Role | Accent | Soft background |
| --- | --- | --- |
| Guest | Olive #4B5940 | #ECEFE5 |
| Learner | Matcha #355E45 | #E8EEE3 |
| Teacher | Blue #285479 | #E7EFF6 |
| Content Manager | Plum #634570 | #F1EAF4 |
| Admin | Burgundy #773E52 | #F5E9ED |

Apply the role accent to primary actions, the active navigation item and the visible role label. Keep success, warning and error colors consistent across roles.

## 3. Typography Rules
Geist for Vietnamese interface, Noto Sans JP for Japanese, sans-serif fallback; monospace for IDs and timers. Self-hosted WOFF2 preferred; CSS uses optional Google Fonts and local fallback. Display 40px/1.2, page title 30px/1.25, section 20px/1.4, body 15–16px/1.65, metadata 12px. Japanese study glyphs 52–120px. Ruby supports furigana. No Inter, generic serif, or pure black.

## 4. Component Stylings
- Buttons: softly rounded (12px), minimum 44px height, solid role accent for primary, border for secondary and text for tertiary. Destructive actions use Clay Error.
- Cards: rounded 20px, 1px paper border, whisper shadow 0 6px 24px rgba(39,59,48,.035). Elevation indicates distinct study areas. Tables use dividers.
- Inputs and selects: visible labels, rounded 10px, white background, border and adjacent helper/error text. Selects keep native keyboard behavior and use a shared chevron. Use a 3px focus outline in the role accent.
- Badges: sage pills for level; warm pending labels; error text accompanies red.
- Dialogs: native modal focus containment, heading and description, cancel and explicit confirm; Escape closes.
- Navigation: selected item has sage fill and dark matcha icon. All items have names, never color alone.
- Learning: large Japanese glyph, subtle paper writing grid, clear session progress, answer choices as full-width touch targets, correct and incorrect feedback with words.
- States: skeleton loading, composed empty content with recovery action, inline errors, live status success, disabled controls, destructive confirmation, unauthorized home link.

## 5. Layout Principles
8px base rhythm with 4/8/12/16/24/32/48/64px scale. Desktop sidebar 240px, main padding 32–48px, content maximum 1280px. Keep the workspace and account in the existing header. The workspace control hides or restores the sidebar and gives the content the available width. Learning overview uses a 1.7:1 grid. Japanese illustration uses code-native SVG with no external assets.

## 6. Motion & Interaction
160–240ms transform/opacity transitions. Subtle floating leaf only on hero, reduced-motion removes animation. No perpetual attention demands on study controls. This adapts taste-design to the user's calm learning direction. No layout animation or custom cursor.

## 7. Responsive & Accessibility
Below 768px all content grids become single column; navigation becomes a compact menu. Minimum 360px viewport. Tables scroll internally. Maintain visible keyboard focus, semantic landmarks, headings, labels, live regions, 44px targets, readable text contrast; charts include text values. Respect prefers-reduced-motion. Never trap users in a session; explicit exit or confirmation.

## 8. Reusable Components & Variants
Page header, navigation item, card, badge, progress bar, empty panel, dialog, form field, answer option, writing pad, notification row, status table, review node. Shared CSS tokens apply to every product and review screen. Review workspace has broader graph canvas but shares tokens.

## 9. Validation & Anti-patterns
Google DESIGN.md CLI not found on PATH; CLI validation unavailable. Structure follows installed design-md format plus required extensions. No copied branding, unsupported garden/flashcards, neon, excessive gradients, emoji icons, or invented unlabeled usage metrics. Mock content is explicitly identified. Skill typography/motion constraints were adapted for Japanese glyph coverage, accessibility and the requested soft natural palette.
