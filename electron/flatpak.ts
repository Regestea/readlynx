import fs from "node:fs";

/** True when this process runs inside a Flatpak sandbox.
 *
 * Two independent signals, either enough:
 *  - `FLATPAK_ID` is exported by the runtime into every sandboxed process;
 *  - `/.flatpak-info` is the runtime's own descriptor file, which no wrapper
 *    can strip.
 *
 * Only Linux ever reports true — Windows and macOS builds never pay for the
 * check. The answer is cached because it cannot change while the process is
 * alive and the updater consults it on every check. */
let cached: boolean | null = null;

export function isFlatpak(): boolean {
  if (process.platform !== "linux") return false;
  if (cached === null) {
    cached = Boolean(process.env.FLATPAK_ID) || fs.existsSync("/.flatpak-info");
  }
  return cached;
}
