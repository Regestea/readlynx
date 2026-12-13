import { existsSync, readFileSync, writeFileSync } from "node:fs";

const version = process.argv[2];
if (!version) {
  console.error("Usage: node set-version.mjs <version>");
  process.exit(1);
}

const packageJson = new URL("../../package.json", import.meta.url);
const parsed = JSON.parse(readFileSync(packageJson, "utf8"));
parsed.version = version;
writeFileSync(packageJson, JSON.stringify(parsed, null, 2) + "\n");
console.log(`package.json version set to ${version}`);

// The Flatpak metainfo ships a release entry per published version; keep it
// in step with package.json so the bundle's AppStream metadata is accurate.
const metainfo = new URL("../../packaging/flatpak/io.github.regestea.ReadLynx.metainfo.xml", import.meta.url);
if (existsSync(metainfo)) {
  const today = new Date().toISOString().slice(0, 10);
  const xml = readFileSync(metainfo, "utf8");
  const updated = xml.replace(
    /<release version="[^"]*" date="[^"]*"\/>/,
    `<release version="${version}" date="${today}"/>`,
  );
  if (updated === xml) {
    console.error("set-version: no <release .../> entry found in the Flatpak metainfo");
    process.exit(1);
  }
  writeFileSync(metainfo, updated);
  console.log(`metainfo release set to ${version} (${today})`);
}