import nextTs from "eslint-config-next/typescript";
import prettier from "eslint-config-prettier/flat";
import hooks from "eslint-plugin-react-hooks";

const config = [
  { ignores: ["**/dist/**"] },
  ...nextTs,
  hooks.configs.flat.recommended,
  prettier,
  {
    // A name that opens with _ is one taken out on purpose.
    rules: {
      "@typescript-eslint/no-unused-vars": [
        "warn",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
      ],
    },
  },
  {
    // These parts are public and work in any React app, so they can't reach
    // into a private repository or use one framework's own components.
    files: ["src/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["**/apps/**", "@/*"],
              message: "The parts can't import from a site that uses them.",
            },
            {
              group: ["next", "next/*", "node:*"],
              message: "The parts run in any React app.",
            },
          ],
        },
      ],
    },
  },
];

export default config;
