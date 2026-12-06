import js from "@eslint/js";
import globals from "globals";
import prettier from "eslint-config-prettier";

export default [
  { ignores: ["dist/", "node_modules/", "coverage/", "chrome-extension/vendor/"] },
  js.configs.recommended,
  {
    languageOptions: {
      globals: { ...globals.browser, ...globals.webextensions, ...globals.node },
    },
    rules: {
      "no-unused-vars": ["warn", { argsIgnorePattern: "^_" }],
      eqeqeq: ["error", "smart"],
      "prefer-const": "warn",
      "no-console": "off",
    },
  },
  {
    // The classic service worker loads shared.js through importScripts.
    files: ["chrome-extension/background.js"],
    languageOptions: {
      globals: {
        ...globals.serviceworker,
        isTripoGlbUrl: "readonly",
        tripoProjectIdFromDetailUrl: "readonly",
        tripoProjectIdFromUrl: "readonly",
      },
    },
  },
  {
    // The manifest loads shared.js before content.js.
    files: ["chrome-extension/content.js"],
    languageOptions: {
      globals: {
        isTripoGlbUrl: "readonly",
        tripoFileStem: "readonly",
        tripoLibraryProject: "readonly",
        tripoProjectIdFromUrl: "readonly",
      },
    },
  },
  {
    // The popup loads its classic helper scripts before popup.js.
    files: ["chrome-extension/popup.js"],
    languageOptions: {
      globals: {
        isTripoGlbUrl: "readonly",
        tripoFileStem: "readonly",
        tripoModelMatchesStem: "readonly",
        tripoProjectIdFromUrl: "readonly",
        meshportModelKind: "readonly",
        meshportModelFromZip: "readonly",
        MESHPORT_MAX_FILE_BYTES: "readonly",
        MeshportExportTools: "readonly",
        MeshportLibraryFilter: "readonly",
        MeshportExportQueue: "readonly",
      },
    },
  },
  {
    files: ["test/**/*", "**/*.test.js", "**/*.spec.js", "**/*.test.mjs", "**/*.spec.mjs"],
    languageOptions: { globals: globals.node },
  },
  {
    // Puppeteer evaluate callbacks execute in the extension popup context.
    files: ["tools/e2e.mjs"],
    languageOptions: {
      globals: {
        thumbnailCache: "writable",
        THUMB_KEY: "readonly",
        MeshportExportTools: "readonly",
        currentModelEntries: "writable",
        QUEUE_STORAGE_KEY: "readonly",
        showView: "readonly",
        renderMeshyEmpty: "readonly",
        setStatus: "readonly",
      },
    },
  },
  prettier,
];
