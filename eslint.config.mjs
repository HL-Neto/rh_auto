import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";

const eslintConfig = defineConfig([
  ...nextVitals,
  {
    // Cada tela importa o CSS herdado do site antigo, e essas folhas têm regras
    // conflitantes (body, .sidebar, .btn...). A navegação entre telas é de
    // propósito um carregamento completo (<a href> / location.href), para que o
    // CSS de uma tela nunca vaze para a outra; <Link> e router.push mantêm o
    // CSS anterior na página.
    rules: {
      "@next/next/no-html-link-for-pages": "off",
      "@next/next/no-location-assign-relative-destination": "off",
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
