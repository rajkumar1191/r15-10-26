// Runs before each test file (see jest.config.js -> setupFilesAfterEnv)
import { TextDecoder, TextEncoder } from "node:util";

// Extra matchers for DOM nodes:
//   expect(button).toBeInTheDocument(), toBeDisabled(), toHaveValue("x") ...
import "@testing-library/jest-dom";

// jsdom (the fake browser) is missing a few browser APIs that react-router
// uses. Borrow Node's versions.
Object.assign(globalThis, { TextEncoder, TextDecoder });
