// Jest configuration (Module 14)
export default {
  // jsdom = a fake browser (document, window) inside Node, so components can
  // render without opening a real browser. Single files can switch back to
  // Node with a /** @jest-environment node */ comment at the top.
  testEnvironment: "jsdom",

  // Runs before every test file: adds matchers like toBeInTheDocument()
  setupFilesAfterEnv: ["<rootDir>/src/test/setupTests.js"],

  // Jest can't import CSS. CSS modules return their class names as strings;
  // plain .css imports become an empty object.
  moduleNameMapper: {
    "\\.css$": "identity-obj-proxy",
  },

  // Babel converts .js / .jsx / .mjs files (Jest's default skips .mjs)
  transform: {
    "\\.(m?js|jsx)$": "babel-jest",
  },

  // node_modules are not transformed by default. react-router and its
  // dependencies (@remix-run/route-pattern, cookie-es) ship ESM only, so let
  // Babel transform them too.
  transformIgnorePatterns: [
    "[\\\\/]node_modules[\\\\/](?!(react-router|@remix-run|cookie-es)[\\\\/])",
  ],

  // Where tests live: *.test.js / *.test.jsx under src/ and server/
  roots: ["<rootDir>/src", "<rootDir>/server"],
  testMatch: ["**/*.test.{js,jsx}"], //abc.test.js, abc.test.jsx

  // npm run test:coverage -> which lines are tested
  collectCoverageFrom: ["src/**/*.{js,jsx}", "!src/main.jsx", "!src/test/**"],
};
