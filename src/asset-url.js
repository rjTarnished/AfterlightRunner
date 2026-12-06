export function assetUrl(path) {
  return globalThis.afterlightAssetUrl?.(path) ?? path;
}
