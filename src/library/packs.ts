/**
 * 필요할 때 내려받는 라이브러리 (효과음·LUT).
 * 설치 파일에는 목록만 들어 있고, 파일은 ZapCut GitHub 릴리스(PACK_RELEASE 태그)에 올려 둔 것을 하나씩 받는다.
 * 모두 재배포가 허용된 라이선스(CC0 등)이며 출처를 함께 표시한다.
 * 목록(packs/*.json)을 바꾸면 같은 이름의 파일을 해당 릴리스에 올려야 한다.
 */
import lutPack from "./packs/lut.json";
import sfxPack from "./packs/sfx.json";

export type PackKind = "sfx" | "lut";

export interface PackItem {
  id: string;
  name: string; // 한국어 표시 이름
  category: string;
  file: string; // 릴리스에 올린 파일 이름
  bytes: number;
  sha256: string;
  duration?: number; // 효과음 길이(초)
  source: string; // 출처 프로젝트·사이트 이름
  author?: string;
  url: string; // 원본 페이지
  license: string; // SPDX 표기 (CC0-1.0 등)
  license_url?: string;
  preview?: string; // LUT: 9×9×9 미리보기 (r가 가장 빠른 순서, RGB uint8, base64) — 받기 전 썸네일용
}

export const PACK_REPO = "DOCKERNOIN-VibeCoding/ZapCut";
export const PACK_RELEASE: Record<PackKind, string> = { sfx: "sfx-v1", lut: "lut-v1" };
export const PACKS: Record<PackKind, PackItem[]> = { sfx: sfxPack as PackItem[], lut: lutPack as PackItem[] };

export const packUrl = (kind: PackKind, item: PackItem) => `https://github.com/${PACK_REPO}/releases/download/${PACK_RELEASE[kind]}/${encodeURIComponent(item.file)}`;
export const findPackItem = (kind: PackKind, id: string) => PACKS[kind].find((x) => x.id === id);
export const packCategories = (kind: PackKind) => [...new Set(PACKS[kind].map((x) => x.category))];
/** 출처 표시: "Kenney" / "Freesound · 작성자" */
export const packCredit = (x: PackItem) => (x.author && x.author !== x.source ? `${x.source} · ${x.author}` : x.source);
