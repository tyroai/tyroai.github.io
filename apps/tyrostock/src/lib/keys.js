// Kısayolların yazılışı: Mac'te ⌘K, öteki sistemlerde Ctrl K
const MAC = /mac|iphone|ipad/i.test(navigator.userAgentData?.platform || navigator.platform || navigator.userAgent);
export const keys = (k) => (MAC ? `⌘${k}` : `Ctrl ${k}`);
