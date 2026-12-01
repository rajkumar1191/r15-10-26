// Read the header and payload of a JWT in the browser.
// This only DECODES (base64url -> JSON); it does not verify the signature.
// Use it for display (name, role, expiry), never to make security decisions.
const decodePart = (part) =>
  JSON.parse(atob(part.replace(/-/g, "+").replace(/_/g, "/")));

export function decodeJwt(token) {
  if (!token) return null;
  try {
    const [header, payload] = token.split(".");
    return { header: decodePart(header), payload: decodePart(payload) };
  } catch {
    return null;
  }
}
