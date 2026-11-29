import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // src/ui ist das unverändert übernommene Bausteine-Kit aus n.Org (docs/design-transfer/kit). Zwei neuere
  // Regeln schlagen dort an; das Kit bleibt wie im Original, damit Updates des Pakets einspielbar bleiben.
  { files: ["src/ui/**"], rules: { "react-hooks/set-state-in-effect": "off", "react-hooks/refs": "off" } },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
