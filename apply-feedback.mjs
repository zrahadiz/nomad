#!/usr/bin/env node
// Usage: node apply-feedback.mjs <dir-or-files...> [--dry]
// Replaces `Alert.alert(` with `feedback.alert(`, adds the import,
// and removes `Alert` from the react-native import when it is no longer used.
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
      if (["node_modules", ".git"].includes(f)) continue;
      walk(path.join(p, f));
    }
  } else if (
    /\.tsx?$/.test(p) &&
    !p.endsWith("feedback.ts") &&
    !p.endsWith("feedback-provider.tsx")
  )
    files.push(p);
};
targets.forEach(walk);

let changed = 0,
  calls = 0;
for (const file of files) {
  let src = fs.readFileSync(file, "utf8");
  const count = (src.match(/\bAlert\.alert\(/g) || []).length;
  if (!count) continue;

  let out = src.replace(/\bAlert\.alert\(/g, "feedback.alert(");

  // Remove `Alert` from the react-native import when nothing else uses it.
  if (
    !/\bAlert\b/.test(
      out.replace(/import\s*\{[^}]*\}\s*from\s*"react-native";/, ""),
    )
  ) {
    out = out.replace(
      /import\s*\{([^}]*)\}\s*from\s*"react-native";/,
      (all, names) => {
        const list = names
          .split(",")
          .map((s) => s.trim())
          .filter((s) => s && s !== "Alert");
        return `import {\n  ${list.join(",\n  ")},\n} from "react-native";`;
      },
    );
  }

  // Add the import after the last top-level import statement.
  if (!out.includes('from "@/lib/helper/feedback"')) {
    const imports = [
      ...out.matchAll(/^import[\s\S]*?from\s+["'][^"']+["'];?\s*$/gm),
    ];
    const last = imports[imports.length - 1];
    const at = last ? last.index + last[0].length : 0;
    out =
      out.slice(0, at) +
      '\nimport { feedback } from "@/lib/helper/feedback";' +
      out.slice(at);
  }

  calls += count;
  changed++;
  console.log(`${dry ? "[dry] " : ""}${count} call(s)  ${file}`);
  if (!dry) fs.writeFileSync(file, out);
}
console.log(
  `\n${dry ? "[dry run] " : ""}${calls} Alert.alert call(s) in ${changed} file(s)`,
);
