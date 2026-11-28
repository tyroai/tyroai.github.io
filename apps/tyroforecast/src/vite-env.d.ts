/// <reference types="vite/client" />

// Derleme anında vite.config.ts → define ile gömülüyor (GITHUB_SHA'nın ilk 12
// karakteri ya da yerel derleme zaman damgası). dist/version.json'daki
// "version" alanıyla aynı değer; yeni yayın kontrolü bu ikisini karşılaştırıyor.
declare const __APP_VERSION__: string
