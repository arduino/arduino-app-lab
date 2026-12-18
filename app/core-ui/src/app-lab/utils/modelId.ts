// `id_decoded` is the plain id `app.yaml` holds; `id` is opaque and travels
// back on a path or in a brick request exactly as it arrived.
export function plainModelId(model: {
  id: string;
  id_decoded?: string;
}): string {
  return model.id_decoded || model.id;
}

// The opaque form a current daemon gives a plain id: base64url, unpadded.
export function encodeModelId(plainId: string): string {
  const binary = String.fromCharCode(...new TextEncoder().encode(plainId));
  return btoa(binary)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}
