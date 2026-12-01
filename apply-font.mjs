#!/usr/bin/env node
// Usage: node apply-font.mjs <dir-or-files...> [--dry]
// Replaces `fontWeight: typography.weight.X` with `fontFamily: fonts.<body|display>.X`
// and adds `fonts` to the "@/constants/theme" import.
// A style block that also has fontSize xl / xxl / xxxl (or a number >= 24) uses the display font.
import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
const dry = args.includes("--dry");
const targets = args.filter((a) => a !== "--dry");
if (!targets.length) {
  console.error("Pass a folder or files.");
  process.exit(1);
}

const files = [];
const walk = (p) => {
  const st = fs.statSync(p);
  if (st.isDirectory()) {
    for (const f of fs.readdirSync(p)) {
      if (["node_modules", ".git", "brand"].includes(f)) continue;
      walk(path.join(p, f));
    }
  } else if (/\.tsx?$/.test(p) && !p.endsWith("theme.ts")) files.push(p);
};
targets.forEach(walk);

const WEIGHT =
  /^(\s*)fontWeight:\s*typography\.weight\.(regular|medium|semibold|bold)(,?)\s*$/;
const SIZE = /fontSize:\s*(typography\.size\.(xl|xxl|xxxl)|(\d+))/;
const isBig = (line) => {
  const m = line.match(SIZE);
  if (!m) return false;
  return Boolean(m[2]) || (m[3] && Number(m[3]) >= 24);
};

let changedFiles = 0,
  replaced = 0,
  display = 0;
for (const file of files) {
  const src = fs.readFileSync(file, "utf8");
  if (!src.includes("typography.weight.")) continue;
  const lines = src.split("\n");
  // style blocks are small; look at a window of nearby lines for a big fontSize
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(WEIGHT);
    if (!m) continue;
    let big = false;
    for (let j = i - 1; j >= 0 && i - j <= 8; j--) {
      if (
        /^\s*[\w$]+:\s*\{\s*$/.test(lines[j]) ||
        /^\s*\},?\s*$/.test(lines[j])
      )
        break;
      if (isBig(lines[j])) big = true;
    }
    for (let j = i + 1; j < lines.length && j - i <= 8; j++) {
      if (/^\s*\},?\s*$/.test(lines[j])) break;
      if (isBig(lines[j])) big = true;
    }
    let w = m[2];
    let group = "body";
    if (big && w !== "regular") {
      group = "display";
      display++;
      if (w === "semibold" || w === "bold") w = "bold";
    }
    lines[i] = `${m[1]}fontFamily: fonts.${group}.${w},`;
    replaced++;
  }
  let out = lines.join("\n");
  // add `fonts` to the theme import
  out = out.replace(
    /import\s*\{([^}]*)\}\s*from\s*"@\/constants\/theme";/,
    (all, names) => {
      const list = names
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      if (!list.includes("fonts")) list.push("fonts");
      list.sort((a, b) => a.localeCompare(b));
      return `import { ${list.join(", ")} } from "@/constants/theme";`;
    },
  );
  if (out !== src) {
    changedFiles++;
    if (!dry) fs.writeFileSync(file, out);
  }
}
console.log(
  `${dry ? "[dry run] " : ""}${replaced} fontWeight lines -> fontFamily (${display} display) in ${changedFiles} files`,
);
console.log(
  "Tip: if `typography` is no longer used in a file, remove it from the import (eslint no-unused-vars will tell you).",
);
