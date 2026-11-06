import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      // Photos stay plain <img>: they're couples' uploads on a storage host
      // each instance only knows at runtime (S3_PUBLIC_URL), which next/image
      // would need at build time, and they're already shrunk to ≤1200px JPEG
      // on upload (src/lib/image.ts). Below-the-fold ones use loading="lazy".
      "@next/next/no-img-element": "off",
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Vendored Claude Code skills (third-party scripts, not app code).
    ".claude/**",
  ]),
]);

export default eslintConfig;
