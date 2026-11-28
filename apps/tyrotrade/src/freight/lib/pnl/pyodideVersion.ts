/**
 * Tarayıcıdaki Python'un (Pyodide) sürümü — `package.json`daki `pyodide` bağımlılığıyla AYNI
 * olmak zorunda; `scripts/prepare-pyodide.mjs` ikisini karşılaştırır, ayrışırsa derleme durur.
 * Dosyalar `/pyodide/v<sürüm>/` altından verilir, yani adres sürümle değişir ve önbellek kalıcıdır.
 */
export const PYODIDE_VERSION = "314.0.7";
