// 효과 위에 마우스를 올리면 그 효과를 입혀 움직이는 모습을 띄운다.
// 타임라인에서 고른 영상/사진 클립이 있으면 그 화면에, 없으면 견본 그림에 입힌다.
// 편집 미리보기와 같은 합성기(Compositor)로 그리므로 실제 결과와 같다.
import { useEffect, useRef, useState } from "react";
import { defaultParams, findEffect } from "../core/effects";
import { clipEnd, clipFromMedia, effectClip, findClip, newProject, newTrack } from "../core/timeline";
import type { MediaItem, Project } from "../core/types";
import { mediaUrl, useEditor } from "../editor/store";
import { Compositor } from "../preview/compositor";
import { frameAt } from "../preview/frame";

const W = 640; // 그리는 크기 (화면에는 CSS로 줄여 보인다)
const H = 360;
const LOOP = 3; // 효과 클립 길이 = 되풀이 주기(초)
const SAMPLE_ID = "fx-sample";

/** 그림을 W×H에 꽉 채워(cover) 그린 캔버스 */
function coverCanvas(src: CanvasImageSource, sw: number, sh: number) {
  const cv = document.createElement("canvas");
  cv.width = W;
  cv.height = H;
  const s = Math.max(W / sw, H / sh);
  cv.getContext("2d")!.drawImage(src, (W - sw * s) / 2, (H - sh * s) / 2, sw * s, sh * s);
  return cv;
}

/** 고른 영상/사진 클립의 원본과 장면 시각 (재생헤드가 클립 안이면 그 장면, 아니면 첫 장면) */
function selectedSource() {
  const s = useEditor.getState();
  const clip = s.selection.map((id) => findClip(s.project, id)?.clip).find((c) => c?.kind === "video" || c?.kind === "image");
  const m = clip && s.project.media.find((x) => x.id === clip.mediaId);
  if (!clip || !m) return undefined;
  const inside = s.playhead >= clip.start && s.playhead < clipEnd(clip);
  const time = Math.max(0, Math.min(clip.in + (inside ? (s.playhead - clip.start) * clip.speed : 0), m.duration - 0.05));
  const url = mediaUrl(m.kind === "video" && m.proxy ? m.proxy : m.path);
  return { key: `${m.id}@${m.kind === "video" ? time.toFixed(2) : 0}`, url, video: m.kind === "video", time };
}

const frames = new Map<string, Promise<HTMLCanvasElement | undefined>>();

/** 영상이면 그 시각의 장면, 사진이면 그림 (한 번 읽은 것은 기억) */
function grabFrame(src: NonNullable<ReturnType<typeof selectedSource>>) {
  let job = frames.get(src.key);
  if (job) return job;
  job = (async () => {
    if (!src.video) {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.src = src.url;
      await img.decode();
      return coverCanvas(img, img.naturalWidth, img.naturalHeight);
    }
    const v = document.createElement("video");
    v.crossOrigin = "anonymous";
    v.muted = true;
    v.preload = "auto";
    const ready = (ev: "loadeddata" | "seeked") => new Promise((res, rej) => ((v[`on${ev}`] = res), (v.onerror = rej)));
    v.src = src.url;
    await ready("loadeddata");
    v.currentTime = src.time;
    await ready("seeked");
    const cv = coverCanvas(v, v.videoWidth, v.videoHeight);
    v.removeAttribute("src");
    v.load();
    return cv;
  })().catch(() => undefined);
  if (frames.size > 8) frames.clear();
  frames.set(src.key, job);
  return job;
}

let sample: HTMLCanvasElement | undefined;

/** 견본 그림: 하늘·해·산·나무·집 (색·윤곽·밝기 차이가 고루 있어 효과가 잘 보인다) */
function sampleImage() {
  if (sample) return sample;
  const cv = document.createElement("canvas");
  cv.width = W;
  cv.height = H;
  const g = cv.getContext("2d")!;
  const sky = g.createLinearGradient(0, 0, 0, 260);
  sky.addColorStop(0, "#2f64a8");
  sky.addColorStop(0.65, "#8fb4d8");
  sky.addColorStop(1, "#f3c08a");
  g.fillStyle = sky;
  g.fillRect(0, 0, W, H);
  const sun = g.createRadialGradient(470, 140, 10, 470, 140, 90);
  sun.addColorStop(0, "#fff6d0");
  sun.addColorStop(0.35, "#ffd27a");
  sun.addColorStop(1, "rgba(255,200,120,0)");
  g.fillStyle = sun;
  g.fillRect(380, 50, 180, 180);
  g.fillStyle = "rgba(255,255,255,0.85)";
  for (const [x, y, s] of [[110, 70, 1], [250, 45, 0.7], [560, 60, 0.8]]) {
    g.beginPath();
    g.ellipse(x, y, 46 * s, 14 * s, 0, 0, Math.PI * 2);
    g.ellipse(x + 26 * s, y - 10 * s, 30 * s, 16 * s, 0, 0, Math.PI * 2);
    g.fill();
  }
  const ridge = (pts: number[][], color: string) => {
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(0, H);
    for (const [x, y] of pts) g.lineTo(x, y);
    g.lineTo(W, H);
    g.fill();
  };
  ridge([[0, 200], [90, 140], [170, 190], [260, 120], [360, 200], [450, 160], [540, 210], [640, 150]], "#6d7fa6");
  ridge([[0, 240], [120, 190], [220, 235], [330, 185], [430, 240], [530, 200], [640, 245]], "#3e5b6e");
  const ground = g.createLinearGradient(0, 255, 0, H);
  ground.addColorStop(0, "#5c9a4c");
  ground.addColorStop(1, "#2c5a2a");
  g.fillStyle = ground;
  g.fillRect(0, 255, W, H - 255);
  // 집
  g.fillStyle = "#f1ece2";
  g.fillRect(380, 250, 110, 70);
  g.fillStyle = "#c2412f";
  g.beginPath();
  g.moveTo(368, 252);
  g.lineTo(435, 205);
  g.lineTo(502, 252);
  g.fill();
  g.fillStyle = "#4a3426";
  g.fillRect(445, 280, 24, 40);
  g.fillStyle = "#7cc4f0";
  g.fillRect(398, 272, 30, 22);
  // 나무
  for (const [x, s] of [[70, 1], [130, 0.8], [250, 1.15], [570, 0.9]]) {
    g.fillStyle = "#5a3d24";
    g.fillRect(x - 5 * s, 300 - 10 * s, 10 * s, 34 * s);
    g.fillStyle = "#1f5f35";
    g.beginPath();
    g.moveTo(x - 32 * s, 300 - 6 * s);
    g.lineTo(x, 300 - 90 * s);
    g.lineTo(x + 32 * s, 300 - 6 * s);
    g.fill();
  }
  return (sample = cv);
}

/** 그림 한 장 + 그 위 효과 클립 하나로 된 프로젝트. mediaId가 바뀌면 합성기가 새 그림을 올린다 */
function sampleProject(effectId: string, mediaId: string): Project | undefined {
  const def = findEffect(effectId);
  if (!def) return undefined;
  const media: MediaItem = { id: mediaId, kind: "image", path: "", name: "견본", duration: 0, width: W, height: H, fps: 30, hasAudio: false };
  const p = newProject("효과 미리 보기", { width: W, height: H });
  const main = { ...p.tracks[0], clips: [{ ...clipFromMedia(media, 0), duration: LOOP }] };
  const fx = { ...newTrack("effect"), clips: [effectClip(0, "effect", { id: def.id, params: defaultParams(def) }, LOOP)] };
  return { ...p, media: [media], tracks: [fx, main] };
}

function EffectHover({ id, anchor }: { id?: string; anchor?: DOMRect }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const comp = useRef<Compositor | null>(null);
  const [failed, setFailed] = useState(false);
  // 실제로 그리기 시작한 효과와 화면 종류 (고른 클립 장면을 읽는 동안에는 띄우지 않는다)
  const [drawn, setDrawn] = useState<{ id: string; clip: boolean }>();

  // 탭을 떠나면 WebGL 문맥을 돌려준다
  useEffect(() => () => void comp.current?.gl.getExtension("WEBGL_lose_context")?.loseContext(), []);

  useEffect(() => {
    if (!id || !canvas.current) return;
    if (!comp.current) {
      try {
        comp.current = new Compositor(canvas.current);
      } catch {
        setFailed(true);
        return;
      }
    }
    const c = comp.current;
    c.resize(W, H);
    let raf = 0;
    let alive = true;
    const pick = selectedSource();
    (pick ? grabFrame(pick) : Promise.resolve(undefined)).then((frame) => {
      const mediaId = frame ? `fx-${pick!.key}` : SAMPLE_ID;
      const p = alive && sampleProject(id, mediaId);
      if (!p) return;
      const src = frame ?? sampleImage();
      c.prune(new Set(), new Set([mediaId]));
      setDrawn({ id, clip: !!frame });
      const start = performance.now();
      const tick = () => {
        c.render(frameAt(p, ((performance.now() - start) / 1000) % LOOP), p.background, () => src);
        raf = requestAnimationFrame(tick);
      };
      tick();
    });
    return () => {
      alive = false;
      cancelAnimationFrame(raf);
    };
  }, [id]);

  const show = !!(id && anchor && !failed && drawn?.id === id);
  // 자료 패널 바로 오른쪽(플레이어 위)에 띄워 목록을 가리지 않는다. 위아래는 창 안으로
  const bh = 216 + 40;
  const left = anchor ? anchor.right + 8 : 0;
  const top = anchor ? Math.min(Math.max(8, anchor.top + anchor.height / 2 - bh / 2), window.innerHeight - bh - 8) : 0;
  return (
    <div className="fx-hover" style={{ display: show ? "block" : "none", left, top }}>
      <canvas ref={canvas} />
      <div className="fx-hover-name">
        {id && findEffect(id)?.name} <span className="muted small">{drawn?.clip ? "고른 클립 화면" : "견본 화면"} · {LOOP}초 되풀이</span>
      </div>
    </div>
  );
}

/** 효과 버튼에 붙일 마우스 처리(bind)와 띄울 미리 보기(preview) */
export function useEffectHover() {
  const [hover, setHover] = useState<{ id: string; rect: DOMRect }>();
  const bind = (id: string) => ({
    onMouseEnter: (e: React.MouseEvent<HTMLElement>) => {
      const btn = e.currentTarget.getBoundingClientRect();
      const panel = e.currentTarget.closest(".resource-panel")?.getBoundingClientRect();
      // 세로 위치는 버튼, 가로 위치는 패널 오른쪽 끝
      setHover({ id, rect: panel ? new DOMRect(btn.x, btn.y, panel.right - btn.x, btn.height) : btn });
    },
    onMouseLeave: () => setHover(undefined),
  });
  return { bind, preview: <EffectHover id={hover?.id} anchor={hover?.rect} /> };
}
