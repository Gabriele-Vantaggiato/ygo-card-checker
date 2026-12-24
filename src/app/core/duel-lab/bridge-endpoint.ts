// The isolated development preview has its own bridge; production and normal development use 4219.
export function duelBridgeUrl(): string {
  const preview =
    typeof location !== 'undefined' &&
    location.hostname === '127.0.0.1' &&
    location.port === '4220';
  return 'http://127.0.0.1:' + (preview ? '4221' : '4219');
}
