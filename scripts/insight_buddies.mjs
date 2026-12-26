// Share only read-only labels and character introductions with the two weekly views.
import { readFileSync, writeFileSync } from "node:fs";
const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");
const labels = Object.create(null);
for (const [id, key] of Object.entries(JSON.parse(read("Characters/roster.json")))) {
  const role = JSON.parse(read("Characters/roles/" + id + "/character.json"));
  if (role.key !== key || role.id !== id || labels[key]) throw Error("Invalid character label " + id);
  const {zh, en, hello, line} = role;
  labels[key] = {id, zh, en, hello, line};
}
const target = "Windows/src/studio/insightBuddies.json";
const output = JSON.stringify(labels, null, 2) + "\n";
if (process.argv.includes("--check")) {
  if (read(target) !== output) throw Error("Refresh the weekly character labels with node scripts/insight_buddies.mjs");
} else {
  writeFileSync(new URL("../" + target, import.meta.url), output);
}
