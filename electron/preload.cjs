const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("readlynx", {
  /** Custom title bar controls (`titleBarStyle: "hidden"`). `close` runs the
   *  main process's save-flush handshake, same as the OS close button. */
  windowControls: {
    minimize: () => ipcRenderer.invoke("window:minimize"),
    toggleMaximize: () => ipcRenderer.invoke("window:toggle-maximize"),
    close: () => ipcRenderer.invoke("window:close"),
    isMaximized: () => ipcRenderer.invoke("window:is-maximized"),
    /** What this window is for: the shell, or a reader showing one book. Pulled
     *  once on mount so a reader window never paints the shell first. */
    getContext: () => ipcRenderer.invoke("window:get-context"),
    /** Opens a book in its own window. Ignored by a reader window. */
    openBook: (bookId) => ipcRenderer.invoke("window:open-book", bookId),
    onMaximizedChanged: (callback) => {
      const listener = (_event, maximized) => callback(maximized);
      ipcRenderer.on("window:maximized-changed", listener);
      return () => ipcRenderer.removeListener("window:maximized-changed", listener);
    },
    /** Applies one interface scale (percent) to every open window — the shell
     *  and all readers zoom together. Persistence rides `db.updateAppSettings`. */
    setUiScale: (percent) => ipcRenderer.invoke("ui:set-scale", percent),
  },
  exportPdf: (options) => ipcRenderer.invoke("export-pdf", options),
  onPrepareClose: (callback) => {
    const listener = () => callback();
    ipcRenderer.on("app:prepare-close", listener);
    return () => ipcRenderer.removeListener("app:prepare-close", listener);
  },
  notifyReadyToClose: () => ipcRenderer.send("app:ready-to-close"),
  onHttpLog: (callback) => {
    const listener = (_event, payload) => callback(payload);
    ipcRenderer.on("http:log", listener);
    return () => ipcRenderer.removeListener("http:log", listener);
  },
  readFileBytes: (filePath) => ipcRenderer.invoke("fs:read-bytes", filePath),
  readCoverDataUrl: (relativePath) => ipcRenderer.invoke("cover:read-data-url", relativePath),
  pickFile: (options) => ipcRenderer.invoke("fs:pick-file", options),
  importSource: (options) => ipcRenderer.invoke("fs:import-source", options),
  fileIdentity: (sourcePath) => ipcRenderer.invoke("fs:file-identity", sourcePath),
  deleteStoredSource: (storedPath) => ipcRenderer.invoke("fs:delete-stored-source", storedPath),
  /** OS "Open with" delivery: pushed while running, pulled on cold start. */
  onOpenFile: (callback) => {
    const listener = (_event, filePath) => callback(filePath);
    ipcRenderer.on("app:open-file", listener);
    return () => ipcRenderer.removeListener("app:open-file", listener);
  },
  getPendingFile: () => ipcRenderer.invoke("app:get-pending-file"),
  captureRect: (rect) => ipcRenderer.invoke("fs:capture-rect", rect),
  backup: {
    create: () => ipcRenderer.invoke("backup:create"),
    restore: () => ipcRenderer.invoke("backup:restore"),
  },
  translationImages: {
    save: (payload) => ipcRenderer.invoke("translation-images:save", payload),
    delete: (payload) => ipcRenderer.invoke("translation-images:delete", payload),
    deleteAllForBook: (bookId) => ipcRenderer.invoke("translation-images:delete-all-for-book", bookId),
  },
  ocr: {
    getInfo: () => ipcRenderer.invoke("ocr:get-info"),
    downloadModel: (lang) => ipcRenderer.invoke("ocr:download-model", lang),
    deleteModel: (lang) => ipcRenderer.invoke("ocr:delete-model", lang),
    recognize: (payload) => ipcRenderer.invoke("ocr:recognize", payload),
    onDownloadProgress: (callback) => {
      const listener = (_event, data) => callback(data);
      ipcRenderer.on("ocr:download-progress", listener);
      return () => ipcRenderer.removeListener("ocr:download-progress", listener);
    },
    onRecognizeProgress: (callback) => {
      const listener = (_event, data) => callback(data);
      ipcRenderer.on("ocr:recognize-progress", listener);
      return () => ipcRenderer.removeListener("ocr:recognize-progress", listener);
    },
  },
  db: {
    createBook: () => ipcRenderer.invoke("db:create-book"),
    createTranslatedBook: (payload) => ipcRenderer.invoke("db:create-translated-book", payload),
    createReadingBook: (payload) => ipcRenderer.invoke("db:create-reading-book", payload),
    findBookBySourceHash: (fileHash, fileSize) =>
      ipcRenderer.invoke("db:find-book-by-source-hash", { fileHash, fileSize }),
    uniqueBookTitle: (base) => ipcRenderer.invoke("db:book-unique-title", base),
    updateBookOriginalPath: (bookId, originalPath) =>
      ipcRenderer.invoke("db:update-book-original-path", { bookId, originalPath }),
    saveDocument: (payload) => ipcRenderer.invoke("db:save-document", payload),
    listBooks: () => ipcRenderer.invoke("db:list-books"),
    getBook: (bookId) => ipcRenderer.invoke("db:get-book", bookId),
    deleteBook: (bookId) => ipcRenderer.invoke("db:delete-book", bookId),
    updateBook: (payload) => ipcRenderer.invoke("db:update-book", payload),
    setBookPinned: (bookId, pinned) =>
      ipcRenderer.invoke("db:set-book-pinned", { bookId, pinned }),
    setBookTemporary: (bookId, temporary) =>
      ipcRenderer.invoke("db:set-book-temporary", { bookId, temporary }),
    getAppSettings: () => ipcRenderer.invoke("db:get-app-settings"),
    updateAppSettings: (patch) => ipcRenderer.invoke("db:update-app-settings", patch),
    listAiModels: () => ipcRenderer.invoke("db:ai-models-list"),
    createAiModel: (model) => ipcRenderer.invoke("db:ai-model-create", model),
    updateAiModel: (model) => ipcRenderer.invoke("db:ai-model-update", model),
    deleteAiModel: (id) => ipcRenderer.invoke("db:ai-model-delete", id),
    setDefaultAiModel: (id) => ipcRenderer.invoke("db:ai-model-set-default", id),
    getReadingState: (bookId) => ipcRenderer.invoke("db:reading-state-get", bookId),
    updateReadingState: (bookId, state) =>
      ipcRenderer.invoke("db:reading-state-update", { bookId, ...state }),
    markReadingStateOpened: (bookId) => ipcRenderer.invoke("db:reading-state-mark-opened", bookId),
    finalizeReadingState: (bookId) => ipcRenderer.invoke("db:reading-state-finalize", bookId),
    appendReadingEvent: (bookId, startedAt, endedAt) =>
      ipcRenderer.invoke("db:reading-state-add-time", { bookId, startedAt, endedAt }),
    listReadingProgress: () => ipcRenderer.invoke("db:reading-progress-list"),
    getWeekReadingEvents: () => ipcRenderer.invoke("db:reading-events-week"),
    getDailyGoal: () => ipcRenderer.invoke("db:reading-goal-get"),
    setDailyGoal: (minutes) => ipcRenderer.invoke("db:reading-goal-set", { minutes }),
    getReaderSettings: (bookId, viewer) =>
      ipcRenderer.invoke("db:reader-settings-get", { bookId, viewer }),
    updateReaderSettings: (bookId, viewer, settings) =>
      ipcRenderer.invoke("db:reader-settings-update", { bookId, viewer, ...settings }),
    getReaderDefaults: (viewer) =>
      ipcRenderer.invoke("db:reader-defaults-get", { viewer }),
    listReaderDefaults: () => ipcRenderer.invoke("db:reader-defaults-list"),
    updateReaderDefaults: (viewer, settings) =>
      ipcRenderer.invoke("db:reader-defaults-update", { viewer, ...settings }),
    getTranslations: (options) => ipcRenderer.invoke("db:translation-get", options),
    getTranslationUnits: (bookId) => ipcRenderer.invoke("db:translation-units", bookId),
    putTranslation: (translation) => ipcRenderer.invoke("db:translation-put", translation),
    deleteTranslations: (options) => ipcRenderer.invoke("db:translation-delete", options),
    listCustomInstructions: () => ipcRenderer.invoke("db:custom-instructions-list"),
    createCustomInstruction: (instruction) =>
      ipcRenderer.invoke("db:custom-instruction-create", instruction),
    updateCustomInstruction: (instruction) =>
      ipcRenderer.invoke("db:custom-instruction-update", instruction),
    deleteCustomInstruction: (id) =>
      ipcRenderer.invoke("db:custom-instruction-delete", id),
    listRendererCleanupEvents: () => ipcRenderer.invoke("db:cleanup-list-renderer"),
    ackCleanupEvents: (ids) => ipcRenderer.invoke("db:cleanup-ack", ids),
  },
  ai: {
    testConnection: (input) => ipcRenderer.invoke("ai:test", input),
    listGeminiModels: (apiKey) => ipcRenderer.invoke("ai:list-gemini-models", apiKey),
    chat: (payload) => ipcRenderer.invoke("ai:chat", payload),
    structured: (payload) => ipcRenderer.invoke("ai:structured", payload),
    cancel: (requestId) => ipcRenderer.invoke("ai:cancel", requestId),
    onRateLimitRetry: (callback) => {
      const listener = (_event, data) => callback(data);
      ipcRenderer.on("ai:rate-limit-retry", listener);
      return () => ipcRenderer.removeListener("ai:rate-limit-retry", listener);
    },
  },
  translate: {
    /** Free Google Translate web endpoint (no API key). Runs in the main
     *  process so the renderer never hits Google directly (no CORS). */
    google: (payload) => ipcRenderer.invoke("translate:google", payload),
  },
  systemFonts: {
    list: () => ipcRenderer.invoke("fonts:list"),
  },
  clipboard: {
    writeText: (text) => ipcRenderer.invoke("clipboard:write-text", text),
  },
  updater: {
    /** Why self-update is off in this build — `"dev"`, `"flatpak"`, or null
     *  when the running build can install its own updates. Needs no network. */
    disabledReason: () => ipcRenderer.invoke("updater:disabled-reason"),
    check: () => ipcRenderer.invoke("updater:check"),
    /** Downloads, verifies and installs the build the last check picked. Takes
     * no arguments on purpose: the target is decided in the main process. */
    install: () => ipcRenderer.invoke("updater:install"),
    cancel: () => ipcRenderer.invoke("updater:cancel"),
    openReleases: () => ipcRenderer.invoke("updater:open-releases"),
    openLink: (url) => ipcRenderer.invoke("updater:open-link", url),
    onProgress: (callback) => {
      const listener = (_event, data) => callback(data);
      ipcRenderer.on("updater:progress", listener);
      return () => ipcRenderer.removeListener("updater:progress", listener);
    },
  },
});
