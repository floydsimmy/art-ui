# Source provenance

Art UI uses the public [Macro revision 8d27174a72](https://github.com/macro-inc/macro/tree/8d27174a725df4d697d1ea607f7533f270637d39) as its design baseline. This project is independent of Macro and Vercel.

The palette data in `src/palettes.ts` was adapted on 13 December 2026 from Macro's [light](https://github.com/macro-inc/macro/blob/8d27174a725df4d697d1ea607f7533f270637d39/apps/web/src/features/theme/themes/macro-light.ts) and [dark](https://github.com/macro-inc/macro/blob/8d27174a725df4d697d1ea607f7533f270637d39/apps/web/src/features/theme/themes/macro-dark.ts) themes and [stylesheet](https://github.com/macro-inc/macro/blob/8d27174a725df4d697d1ea607f7533f270637d39/apps/web/src/index.css). The data uses namespaced variables, shared assignments, and scoped control materials. The upstream license is included in [MACRO-LICENSE.txt](MACRO-LICENSE.txt).

Vercel [UI SDK](https://github.com/vercel-labs/ui) provides the runtime behaviors through the Apache-2.0 licensed `@ui-sdk/core` package.
