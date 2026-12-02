import { decodeJwt } from "./jwt";

// Build a token in the test (the signature isn't checked by decodeJwt)
const base64url = (object) =>
  btoa(JSON.stringify(object)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

describe("decodeJwt", () => {
  it("decodes the header and payload", () => {
    const token = `${base64url({ alg: "HS256" })}.${base64url({ sub: "1", role: "teacher" })}.sig`;

    expect(decodeJwt(token)).toEqual({
      header: { alg: "HS256" },
      payload: { sub: "1", role: "teacher" },
    });
  });

  it("returns null for a missing token", () => {
    expect(decodeJwt(null)).toBeNull();
  });

  it("returns null instead of throwing for garbage", () => {
    expect(decodeJwt("abc.def.ghi")).toBeNull();
  });
});
