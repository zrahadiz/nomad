const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");
const ts = require("typescript");

const themeFile = path.join(__dirname, "../src/constants/theme.ts");
const themeModule = { exports: {} };
const javascript = ts.transpile(fs.readFileSync(themeFile, "utf8"), {
  module: ts.ModuleKind.CommonJS,
});
vm.runInNewContext(javascript, {
  exports: themeModule.exports,
  module: themeModule,
});

function luminance(hex) {
  const channels = [1, 3, 5].map((offset) => {
    const value = parseInt(hex.slice(offset, offset + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

function contrast(foreground, background) {
  const values = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
  return (values[0] + 0.05) / (values[1] + 0.05);
}

for (const accent of themeModule.exports.workspaceAccents) {
  test(`${accent.key} workspace colors meet text contrast requirements`, () => {
    for (const [foreground, background] of [
      [accent.onAccent, accent.accent],
      [accent.onAccent, accent.accentDark],
      [accent.accentDark, accent.accentLight],
    ]) {
      const ratio = contrast(foreground, background);
      assert.ok(ratio >= 4.5, `${foreground} on ${background}: ${ratio.toFixed(2)}:1`);
    }
  });
}
