import { contextBridge, ipcRenderer, webUtils } from "electron";
import type { ControlInfo, Settings } from "./control";
import type { CaptionRequest, SilenceRequest, TrackRequest, UpdateStatus } from "./main";

const api = {
  pickMedia: (): Promise<string[]> => ipcRenderer.invoke("media:pick"),
  probeMedia: (file: string) => ipcRenderer.invoke("media:probe", file),
  mediaExtras: (item: unknown): Promise<{ filmstrip?: string; filmstripFrames?: number; waveform?: number[] }> => ipcRenderer.invoke("media:extras", item),
  pathForFile: (file: File) => webUtils.getPathForFile(file),
  saveProject: (project: unknown, filePath?: string): Promise<string | undefined> => ipcRenderer.invoke("project:save", project, filePath),
  openProject: (filePath?: string) => ipcRenderer.invoke("project:open", filePath),
  pendingProject: (): Promise<string | undefined> => ipcRenderer.invoke("project:pending"),
  autosave: (project: unknown) => ipcRenderer.invoke("project:autosave", project),
  recover: () => ipcRenderer.invoke("project:recover"),
  pickExportPath: (name: string, format: string): Promise<string | undefined> => ipcRenderer.invoke("export:pickPath", name, format),
  encoders: (): Promise<string[]> => ipcRenderer.invoke("export:encoders"),
  startExport: (project: unknown, settings: unknown, texts: Record<string, { w: number; h: number; frames: { png: string; from: number; to: number }[] }>, outPath: string) =>
    ipcRenderer.invoke("export:start", project, settings, texts, outPath),
  cancelExport: () => ipcRenderer.invoke("export:cancel"),
  showItem: (p: string) => ipcRenderer.invoke("shell:showItem", p),
  onExportProgress: (fn: (v: number) => void) => {
    const h = (_e: unknown, v: number) => fn(v);
    ipcRenderer.on("export:progress", h);
    return () => {
      ipcRenderer.removeListener("export:progress", h);
    };
  },
  onOpenExternal: (fn: (file: string) => void) => {
    ipcRenderer.on("project:openExternal", (_e, f: string) => fn(f));
  },
  pendingMedia: (): Promise<string[]> => ipcRenderer.invoke("media:pending"),
  needsProxy: (item: unknown): Promise<boolean> => ipcRenderer.invoke("media:needsProxy", item),
  makeProxy: (file: string): Promise<string> => ipcRenderer.invoke("media:makeProxy", file),
  freezeFrame: (file: string, time: number): Promise<string> => ipcRenderer.invoke("media:freeze", file, time),
  reverseRange: (file: string, start: number, length: number, hasAudio: boolean): Promise<string> => ipcRenderer.invoke("media:reverse", file, start, length, hasAudio),
  savePng: (name: string, dataUrl: string): Promise<string> => ipcRenderer.invoke("asset:savePng", name, dataUrl),
  generateSound: (id: string): Promise<string> => ipcRenderer.invoke("sound:generate", id),
  packDownloaded: (kind: "sfx" | "lut"): Promise<string[]> => ipcRenderer.invoke("pack:downloaded", kind),
  packDownload: (kind: "sfx" | "lut", id: string): Promise<string> => ipcRenderer.invoke("pack:download", kind, id),
  packPreview: (kind: "sfx" | "lut", id: string): Promise<Uint8Array> => ipcRenderer.invoke("pack:preview", kind, id),
  pickCube: (): Promise<string | undefined> => ipcRenderer.invoke("cube:pick"),
  readCube: (file: string): Promise<{ size: number; data: Float32Array } | undefined> => ipcRenderer.invoke("cube:read", file),
  onImportExternal: (fn: (files: string[]) => void) => {
    ipcRenderer.on("media:importExternal", (_e, f: string[]) => fn(f));
  },
  onUpdateStatus: (fn: (s: UpdateStatus) => void) => {
    const h = (_e: unknown, s: UpdateStatus) => fn(s);
    ipcRenderer.on("update:status", h);
    return () => {
      ipcRenderer.removeListener("update:status", h);
    };
  },
  installUpdate: () => ipcRenderer.invoke("update:install"),
  captionModels: (): Promise<string[]> => ipcRenderer.invoke("caption:models"),
  downloadCaptionModel: (url: string, file: string, size: number): Promise<void> => ipcRenderer.invoke("caption:download", url, file, size),
  runCaption: (req: CaptionRequest): Promise<string> => ipcRenderer.invoke("caption:run", req),
  cancelCaption: () => ipcRenderer.invoke("caption:cancel"),
  saveSrt: (srt: string, name: string): Promise<string | undefined> => ipcRenderer.invoke("caption:saveSrt", srt, name),
  writeText: (file: string, text: string): Promise<void> => ipcRenderer.invoke("file:writeText", file, text),
  onCaptionProgress: (fn: (p: { phase: "download" | "run"; v: number }) => void) => {
    const h = (_e: unknown, p: { phase: "download" | "run"; v: number }) => fn(p);
    ipcRenderer.on("caption:progress", h);
    return () => {
      ipcRenderer.removeListener("caption:progress", h);
    };
  },
  detectSilence: (req: SilenceRequest): Promise<{ start: number; end: number }[]> => ipcRenderer.invoke("silence:detect", req),
  mlRead: (name: "yunet.onnx" | "ort.wasm"): Promise<Uint8Array> => ipcRenderer.invoke("ml:read", name),
  grabFrame: (file: string, time: number): Promise<Uint8Array> => ipcRenderer.invoke("frame:grab", file, time),
  trackRegion: (req: TrackRequest): Promise<{ boxes: { x: number; y: number; w: number; h: number }[]; lostAt?: number }> => ipcRenderer.invoke("track:run", req),
  onTrackProgress: (fn: (v: number) => void) => {
    const h = (_e: unknown, v: number) => fn(v);
    ipcRenderer.on("track:progress", h);
    return () => {
      ipcRenderer.removeListener("track:progress", h);
    };
  },
  checkUpdate: (): Promise<{ state: "dev" | "latest" } | { state: "available"; version: string } | { state: "error"; message: string }> => ipcRenderer.invoke("update:check"),
  openLicense: (key: string): Promise<string> => ipcRenderer.invoke("license:open", key),
  // 외부 제어(MCP): 설정과 등록 정보, 메인이 보내는 명령을 렌더러 처리기(src/editor/control.ts)로 연결
  getSettings: (): Promise<Settings> => ipcRenderer.invoke("settings:get"),
  setSettings: (patch: Partial<Settings>): Promise<Settings> => ipcRenderer.invoke("settings:set", patch),
  controlInfo: (): Promise<ControlInfo> => ipcRenderer.invoke("control:info"),
  registerClaude: (): Promise<{ ok: boolean; message: string }> => ipcRenderer.invoke("control:register"),
  onControl: (fn: (name: string, args: unknown) => unknown) => {
    ipcRenderer.on("control:call", async (_e, id: string, name: string, args: unknown) => {
      try {
        ipcRenderer.send("control:reply", id, { ok: true, result: (await fn(name, args)) ?? null });
      } catch (e) {
        ipcRenderer.send("control:reply", id, { ok: false, error: (e as Error).message ?? String(e) });
      }
    });
  },
};

contextBridge.exposeInMainWorld("zapcut", api);
export type ZapcutApi = typeof api;
