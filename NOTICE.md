# Source provenance

Art UI uses the public [Macro revision 8d27174a72](https://github.com/macro-inc/macro/tree/8d27174a725df4d697d1ea607f7533f270637d39) as its design baseline. This project is independent of Macro and Vercel.

The palette data in `src/palettes.ts` was adapted on 13 December 2026 from Macro's [light](https://github.com/macro-inc/macro/blob/8d27174a725df4d697d1ea607f7533f270637d39/apps/web/src/features/theme/themes/macro-light.ts) and [dark](https://github.com/macro-inc/macro/blob/8d27174a725df4d697d1ea607f7533f270637d39/apps/web/src/features/theme/themes/macro-dark.ts) themes and [stylesheet](https://github.com/macro-inc/macro/blob/8d27174a725df4d697d1ea607f7533f270637d39/apps/web/src/index.css). The data uses namespaced variables, shared assignments, and scoped control materials. The upstream license is included in [LICENSE.txt](LICENSE.txt).

The 13 December 2026 capture also includes Macro component sources, gallery examples, CSS, theme data, icons and rule extracts. See the [skill notice](skills/art-ui/NOTICE.md) for their provenance and notices. Art UI adapts the selection styles, theme variables and icon weight rules for scoped UI SDK parts. The original source locations and checksums are in `skills/art-ui/data/files.jsonl`. Extraction scripts are in `scripts/`.

Vercel [UI SDK](https://github.com/vercel-labs/ui) provides the runtime behaviors through the Apache-2.0 licensed `@ui-sdk/core` package.

The React renderer uses @ui-sdk/react. The React stylesheet adapts @ui-sdk/core/web.css (0.1.0-beta.25) with scoped selectors, typography, colors, shape and focus changes. See UI-SDK-LICENSE.txt for the Apache 2.0 license.
