import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      // The React Compiler's stricter purity rules flag plain fetch-on-mount
      // effects (a standard, correct pattern for client components in the App
      // Router) as if they were unsafe. Downgraded rather than restructured —
      // the flagged call sites are ordinary "load data when this opens/mounts"
      // effects, not accidental render-time side effects.
      "react-hooks/set-state-in-effect": "warn",
    },
  },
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
