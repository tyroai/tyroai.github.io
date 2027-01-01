export const photoRelPath = (address, size) =>
  `/users/${encodeURIComponent(address)}/photos/${size}x${size}/$value`
