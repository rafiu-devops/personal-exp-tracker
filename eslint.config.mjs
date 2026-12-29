import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "coverage/**",
  ]),
  {
    rules: {
      // Our effects intentionally synchronise React state with external systems
      // (localStorage, matchMedia, Firebase auth, syncing forms from props).
      // This React Compiler heuristic flags those legitimate patterns.
      "react-hooks/set-state-in-effect": "off",

      // Enforce the clay primitive layer: third-party UI component libraries
      // are not allowed; screens must use the clay primitives from
      // @/components/clay (re-exported via @/components/ui for now).
      "no-restricted-imports": [
        "error",
        {
          paths: [
            { name: "@radix-ui/*", message: "Use clay primitives from @/components/clay instead of third-party UI component libraries." },
            { name: "@mui/*", message: "Use clay primitives from @/components/clay instead of third-party UI component libraries." },
            { name: "@headlessui/*", message: "Use clay primitives from @/components/clay instead of third-party UI component libraries." },
            { name: "@shadcn/ui", message: "Use clay primitives from @/components/clay instead of third-party UI component libraries." },
          ],
        },
      ],
    },
  },
]);

export default eslintConfig;
