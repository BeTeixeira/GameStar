// Testes do app (Jest). Rode com: npx jest
// Sem script "test" no package.json de propósito: os scripts entram no fingerprint do
// EAS, e mudar o fingerprint impediria o EAS Update de chegar no APK atual.
module.exports = {
  preset: "jest-expo",
  roots: ["<rootDir>/__tests__"],
};
