/**
 * Returns true only for absolute http(s) URLs. Listing data will eventually
 * come from third-party job APIs, so links are validated before rendering to
 * block `javascript:` and other unsafe schemes.
 * @param {string} url
 * @returns {boolean}
 */
export function isSafeHttpUrl(url) {
  if (typeof url !== 'string') return false;
  try {
    const { protocol } = new URL(url);
    return protocol === 'https:' || protocol === 'http:';
  } catch {
    return false;
  }
}
