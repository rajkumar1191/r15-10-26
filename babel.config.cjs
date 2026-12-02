// Used ONLY by Jest (babel-jest). Vite does not use Babel.
// Jest runs in Node, which doesn't understand JSX or every ESM feature, so
// Babel converts test + source files before Jest runs them.

// `import.meta` only exists in ES modules, but Jest runs CommonJS.
// react-router reads import.meta.hot and our store reads import.meta.env.DEV,
// so in tests replace `import.meta` with a plain object.
const importMetaForJest = () => ({
  visitor: {
    MetaProperty(path) {
      if (path.node.meta.name === "import" && path.node.property.name === "meta") {
        path.replaceWithSourceString('({ env: { DEV: false, MODE: "test" } })');
      }
    },
  },
});

module.exports = {
  presets: [
    ["@babel/preset-env", { targets: { node: "current" } }],
    ["@babel/preset-react", { runtime: "automatic" }], // no "import React" needed
  ],
  plugins: [importMetaForJest],
};
