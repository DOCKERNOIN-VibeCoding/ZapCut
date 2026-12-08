// 내려받는 라이브러리(효과음·LUT)의 받음/받는 중 상태와 미리 듣기
import { create } from "zustand";
import { findPackItem, type PackKind } from "../library/packs";
import { mediaUrl, useEditor } from "./store";

interface PackState {
  downloaded: Record<PackKind, string[]>;
  downloading: string[]; // "kind/id"
  playing?: string; // 미리 듣는 효과음 id
  refresh: (kind: PackKind) => Promise<void>;
  /** 받아서 파일 경로를 돌려준다 (이미 있으면 바로). 실패하면 알림 후 undefined */
  download: (kind: PackKind, id: string) => Promise<string | undefined>;
}

export const usePacks = create<PackState>((set, get) => ({
  downloaded: { sfx: [], lut: [] },
  downloading: [],
  refresh: async (kind) => {
    const ids = await window.zapcut.packDownloaded(kind);
    set((s) => ({ downloaded: { ...s.downloaded, [kind]: ids } }));
  },
  download: async (kind, id) => {
    const key = `${kind}/${id}`;
    set((s) => ({ downloading: [...s.downloading, key] }));
    try {
      const file = await window.zapcut.packDownload(kind, id);
      if (!get().downloaded[kind].includes(id)) set((s) => ({ downloaded: { ...s.downloaded, [kind]: [...s.downloaded[kind], id] } }));
      return file;
    } catch (e) {
      useEditor.getState().notify(`${findPackItem(kind, id)?.name ?? id} 내려받기 실패: ${(e as Error).message}`, "error");
      return undefined;
    } finally {
      set((s) => ({ downloading: s.downloading.filter((k) => k !== key) }));
    }
  },
}));

let audio: HTMLAudioElement | undefined;
let blobUrl: string | undefined;

export function stopPreview() {
  audio?.pause();
  if (blobUrl) URL.revokeObjectURL(blobUrl);
  audio = blobUrl = undefined;
  usePacks.setState({ playing: undefined });
}

/** 소리 미리 듣기. file이 있으면 그 파일을, 없으면 내려받는 효과음을 저장하지 않고 듣는다. 같은 것을 다시 누르면 멈춤 */
export async function previewSound(id: string, file?: string) {
  const again = usePacks.getState().playing === id;
  stopPreview();
  if (again) return;
  usePacks.setState({ playing: id });
  try {
    let src = file && mediaUrl(file);
    if (!src) {
      const bytes = await window.zapcut.packPreview("sfx", id);
      if (usePacks.getState().playing !== id) return;
      src = blobUrl = URL.createObjectURL(new Blob([bytes as BlobPart], { type: "audio/ogg" }));
    }
    audio = new Audio(src);
    audio.onended = () => usePacks.getState().playing === id && stopPreview();
    await audio.play();
  } catch (e) {
    if (usePacks.getState().playing === id) stopPreview();
    useEditor.getState().notify(`미리 듣기 실패: ${(e as Error).message}`, "error");
  }
}
