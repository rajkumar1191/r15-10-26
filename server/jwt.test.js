/** @jest-environment node */
// ^ this file tests server code, so it runs in plain Node instead of jsdom

import { signJwt, verifyJwt } from "./jwt";

const SECRET = "test-secret";

describe("signJwt / verifyJwt", () => {
  // Runs after every test in this describe block (also beforeEach,
  // beforeAll, afterAll exist)
  afterEach(() => {
    jest.useRealTimers();
  });

  it("creates a token with three parts", () => {
    const token = signJwt({ sub: "1" }, SECRET, 60);
    expect(token.split(".")).toHaveLength(3);
  });

  it("returns the payload plus iat and exp for a valid token", () => {
    const token = signJwt({ sub: "1", role: "admin" }, SECRET, 60);

    const claims = verifyJwt(token, SECRET);

    // toMatchObject: the object contains at least these properties
    expect(claims).toMatchObject({ sub: "1", role: "admin" });
    expect(claims.exp - claims.iat).toBe(60);
  });

  it("rejects a token signed with another secret", () => {
    const token = signJwt({ sub: "1" }, "other-secret", 60);
    // toThrow: wrap the call in a function so Jest can catch the error
    expect(() => verifyJwt(token, SECRET)).toThrow("Invalid signature");
  });

  it("rejects a token whose payload was changed", () => {
    const [header, , signature] = signJwt({ role: "student" }, SECRET, 60).split(".");
    const fakePayload = Buffer.from(JSON.stringify({ role: "admin", exp: 9999999999 })).toString("base64url");

    expect(() => verifyJwt(`${header}.${fakePayload}.${signature}`, SECRET)).toThrow(
      "Invalid signature",
    );
  });

  it("rejects malformed tokens", () => {
    expect(() => verifyJwt("not-a-jwt", SECRET)).toThrow("Malformed token");
    expect(() => verifyJwt(undefined, SECRET)).toThrow("Malformed token");
  });

  it("rejects an expired token", () => {
    // Fake timers: control Date.now() instead of really waiting 60 seconds
    jest.useFakeTimers();
    jest.setSystemTime(new Date("2026-01-01T10:00:00Z"));
    const token = signJwt({ sub: "1" }, SECRET, 60);

    jest.setSystemTime(new Date("2026-01-01T10:00:59Z"));
    expect(() => verifyJwt(token, SECRET)).not.toThrow();

    jest.setSystemTime(new Date("2026-01-01T10:01:00Z"));
    expect(() => verifyJwt(token, SECRET)).toThrow("Token expired");
  });
});
