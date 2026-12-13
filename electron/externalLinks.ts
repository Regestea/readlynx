import { shell, type BrowserWindow } from "electron";

/** Protocols a document link is allowed to leave the app with. `file:` and
 *  `javascript:` are deliberately absent: PDF annotations, EPUB anchors and
 *  Markdown links are user content, and content must never be able to reach
 *  the disk or hand executable code to the OS. */
const EXTERNAL_PROTOCOLS = new Set(["http:", "https:", "mailto:"]);

/** What a click on `rawUrl` means for `win`.
 *
 *  - `open`: the link leads out of the app, so the OS takes it over.
 *  - `block`: the link must not be followed at all (a `file:` target — see
 *    `classify`), and no application should be launched for it either.
 *  - `ignore`: the URL is the app's own, or on a scheme the app owns
 *    (`about:`/`blob:` for chapter iframes, `readlynx-*:` for covers), so the
 *    navigation is none of this module's business. */
type LinkAction = "open" | "block" | "ignore";

/** What a navigation or popup to `rawUrl` should do for `win`, plus the URL
 *  itself once it is known to parse (the only kind `open` ever hands out). */
function classify(win: BrowserWindow, rawUrl: string): { action: LinkAction; url: URL | null } {
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    return { action: "ignore", url: null };
  }
  let current: URL;
  try {
    current = new URL(win.webContents.getURL());
  } catch {
    // No page URL yet — the window's own first load, which must never be
    // intercepted — and no origin to judge a web link against anyway.
    return { action: "ignore", url: null };
  }
  if (!EXTERNAL_PROTOCOLS.has(url.protocol)) {
    // A `file:` link would swap the reader for whatever it names (and, in a
    // crafted book, hand the OS a file to open). The app itself only reaches
    // `file:` through `loadFile`, which is programmatic and raises no event.
    return { action: url.protocol === "file:" ? "block" : "ignore", url };
  }
  if (url.protocol === "mailto:") return { action: "open", url };
  // Compared by origin, not by string prefix: a packaged build runs from
  // `file:`, whose origin is the opaque `null`, so every http(s) link counts
  // as outgoing; in dev the window lives on `http://localhost:5173`, so a
  // Vite reload or an in-app URL is recognised as ours and left alone.
  return { action: url.origin !== current.origin ? "open" : "ignore", url };
}

/** Routes a clicked `rawUrl`: opens it in the system default browser when it
 *  leads out of the app, drops it when the OS must not see it, and reports
 *  whether the caller still has to cancel the click or navigation itself —
 *  everything this module decided not to `ignore` needs swallowing. */
function routeDocumentLink(win: BrowserWindow, rawUrl: string): boolean {
  const { action, url } = classify(win, rawUrl);
  if (action === "open" && url) void shell.openExternal(url.toString()).catch(() => {});
  return action !== "ignore";
}

/** Sends every link a document offers — a PDF URI annotation, an EPUB anchor,
 *  a Markdown `<a target="_blank">` — to the system browser instead of
 *  inside the app. Two doors cover the ways a click can arrive:
 *
 *  - `setWindowOpenHandler` catches `target="_blank"` / `window.open`, which
 *    is how all three viewers mark their external links. Without it Chromium
 *    hands the request to Electron, which opens a bare second app window on
 *    the page — no preload, no title bar.
 *  - `will-frame-navigate` catches links that navigate in place: an EPUB
 *    chapter iframe, or a PDF annotation rendered without a target. It fires
 *    for the main frame and every subframe alike, and is cancelled only when
 *    `routeDocumentLink` says so, so the shell's own navigation (Vite's
 *    reloads in dev) is never mistaken for a document link.
 *
 *  The popup door denies everything: the app opens its own windows from the
 *  main process (`window:open-book`), so a `window.open` here is always a
 *  document link, and anything else would be a window the app never built. */
export function guardDocumentLinks(win: BrowserWindow): void {
  win.webContents.setWindowOpenHandler(({ url }) => {
    routeDocumentLink(win, url);
    return { action: "deny" };
  });

  win.webContents.on("will-frame-navigate", (event) => {
    if (routeDocumentLink(win, event.url)) event.preventDefault();
  });
}
