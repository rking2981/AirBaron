import { contextBridge } from "electron";

// Expose safe APIs to the renderer here as the app grows.
// e.g. contextBridge.exposeInMainWorld("api", { ... })
contextBridge.exposeInMainWorld("airBaron", {
  version: process.env.npm_package_version ?? "0.1.0",
});
