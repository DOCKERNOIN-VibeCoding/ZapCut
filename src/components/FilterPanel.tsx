import { Download, Loader2, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { FILTER_CATEGORIES, FILTER_PRESETS, presetSwatch } from "../core/color";
import { findEffect, VISUAL_FILTERS } from "../core/effects";
import { clipEnd, findClip } from "../core/timeline";
import { usePacks } from "../editor/packs";
import { mediaUrl, useEditor } from "../editor/store";
import { packCredit, PACKS } from "../library/packs";
import { colorThumb, effectThumb, loadThumbSource, lutThumb } from "../preview/thumbs";
import { useEffectHover } from "./EffectHover";

const VISUAL = "시각 효과";
const LUT = "필름 LUT";

interface Item {
  id: string; // 색 필터 id ("" = 원본), 효과 id, 내려받는 LUT id
  name: string;
  category: string;
  fx?: boolean;
  lut?: boolean;
}
const ITEMS: Item[] = [
  { id: "", name: "원본", category: "" },
  ...FILTER_PRESETS.map((f) => ({ id: f.id, name: f.name, category: f.category })),
  ...VISUAL_FILTERS.map((id) => ({ id, name: findEffect(id)!.name, category: VISUAL, fx: true })),
  ...PACKS.lut.map((x) => ({ id: x.id, name: x.name, category: LUT, lut: true })),
];
const CATEGORIES = ["전체", VISUAL, ...(PACKS.lut.length ? [LUT] : []), ...FILTER_CATEGORIES];
const ORIGINAL_SWATCH = "linear-gradient(135deg,#e8b48a 30%,#4f8fd6 30% 55%,#5fae6a 55% 80%,#30303a 80%)";
const key = (it: Item) => (it.fx ? `fx:${it.id}` : it.lut ? `lut:${it.id}` : it.id);
const lutItem = (id: string) => PACKS.lut.find((x) => x.id === id)!;

/** 미리보기 그림에 쓸 화면: 고른 영상/사진 클립, 없으면 가져온 첫 영상/사진의 썸네일 */
function useThumbSource() {
  return useEditor((s) => {
    const sel = s.selection.map((id) => findClip(s.project, id)?.clip).find((c) => c?.kind === "video" || c?.kind === "image");
    const visual = s.project.media.filter((m) => !m.sticker && (m.kind === "video" || m.kind === "image") && m.thumbnail);
    return (visual.find((m) => m.id === sel?.mediaId) ?? visual[0])?.thumbnail;
  });
}

/** 썸네일을 조금씩 나눠 만든다 (패널이 멈추지 않게) */
function useThumbs(src: string | undefined) {
  const [thumbs, setThumbs] = useState<Record<string, string>>({});
  useEffect(() => {
    setThumbs({});
    if (!src) return;
    let alive = true;
    (async () => {
      const cv = await loadThumbSource(mediaUrl(src)).catch(() => undefined);
      for (let i = 0; cv && alive && i < ITEMS.length; i += 6) {
        const batch: Record<string, string> = {};
        for (const it of ITEMS.slice(i, i + 6)) batch[key(it)] = it.fx ? effectThumb(cv, it.id) : it.lut ? lutThumb(cv, lutItem(it.id).preview!) : colorThumb(cv, it.id);
        if (!alive) return;
        setThumbs((t) => ({ ...t, ...batch }));
        await new Promise((r) => setTimeout(r, 0));
      }
    })();
    return () => {
      alive = false;
    };
  }, [src]);
  return thumbs;
}

export function FilterPanel() {
  const [active, setActive] = useState("전체");
  const thumbs = useThumbs(useThumbSource());
  const lutReady = usePacks((s) => s.downloaded.lut);
  const busy = usePacks((s) => s.downloading);
  const fxHover = useEffectHover();
  useEffect(() => {
    usePacks.getState().refresh("lut");
  }, []);
  const shown = active === "전체" ? ITEMS : ITEMS.filter((it) => it.category === active);

  /** 색 필터·LUT를 적용할 클립 (영상/사진/조정 레이어) */
  const colorTargets = () => {
    const s = useEditor.getState();
    const targets = s.selection.filter((cid) => {
      const k = findClip(s.project, cid)?.clip.kind;
      return k === "video" || k === "image" || k === "adjust";
    });
    if (!targets.length) s.notify("필터를 적용할 영상/사진/조정 클립을 먼저 선택하세요");
    return targets;
  };
  const applyFilter = (id: string) => {
    const s = useEditor.getState();
    const targets = colorTargets();
    if (!targets.length) return;
    s.commit((p) => ({ ...p, tracks: p.tracks.map((t) => ({ ...t, clips: t.clips.map((c) => (targets.includes(c.id) ? { ...c, filter: id ? { id, intensity: c.filter?.intensity ?? 1 } : undefined } : c)) })) }));
  };
  /** 내려받는 LUT: 받아서(처음 한 번) 클립의 LUT로 넣는다. 속성 패널 ‘조정’ 탭의 LUT 강도로 조절 */
  const applyLut = async (id: string) => {
    const targets = colorTargets();
    if (!targets.length) return;
    const file = await usePacks.getState().download("lut", id);
    if (!file) return;
    if (!(await window.zapcut.readCube(file))) return useEditor.getState().notify("LUT 파일을 읽을 수 없습니다", "error");
    const name = lutItem(id).name;
    useEditor.getState().commit((p) => ({ ...p, tracks: p.tracks.map((t) => ({ ...t, clips: t.clips.map((c) => (targets.includes(c.id) ? { ...c, lut: { path: file, name, intensity: c.lut?.intensity ?? 1 } } : c)) })) }));
  };
  /** 시각 효과: 고른 클립들의 구간(없으면 재생헤드부터 3초)에 효과 클립을 놓는다 */
  const applyVisual = (id: string) => {
    const s = useEditor.getState();
    const clips = s.selection.map((cid) => findClip(s.project, cid)?.clip).filter((c) => c && c.kind !== "effect" && c.kind !== "adjust" && c.kind !== "audio");
    if (!clips.length) return s.addEffect(id);
    const start = Math.min(...clips.map((c) => c!.start));
    s.addEffect(id, undefined, { start, duration: Math.max(...clips.map((c) => clipEnd(c!))) - start });
  };

  return (
    <>
      <p className="muted small">색 필터와 필름 LUT는 고른 영상/사진(또는 조정 레이어)에 적용되고, 강도는 속성 패널의 ‘조정’ 탭에서 바꿉니다. 필름 LUT는 처음 쓸 때 한 번 내려받습니다. ‘시각 효과’는 고른 클립 구간(없으면 재생헤드부터 3초)의 효과 트랙에 놓여 그 아래 화면 전체에 적용됩니다.</p>
      <div className="cat-chips">
        {CATEGORIES.map((c) => (
          <button key={c} className={`chip ${active === c ? "on" : ""}`} onClick={() => setActive(c)}>
            {c}
          </button>
        ))}
      </div>
      <div className="preset-grid">
        {shown.map((it) => {
          const img = thumbs[key(it)];
          const preset = !it.fx && it.id ? FILTER_PRESETS.find((f) => f.id === it.id) : undefined;
          const lut = it.lut ? lutItem(it.id) : undefined;
          const title = it.fx ? "효과 트랙에 놓기" : lut ? `${lut.category} · 출처: ${packCredit(lut)} (${lut.license})${lutReady.includes(it.id) ? "" : "\n누르면 내려받아 적용합니다"}` : undefined;
          return (
            <button key={key(it)} className="filter-preset" onClick={() => (it.fx ? applyVisual(it.id) : it.lut ? applyLut(it.id) : applyFilter(it.id))} title={title} {...(it.fx ? fxHover.bind(it.id) : {})}>
              <span className="swatch" style={{ background: img ? `center / cover url("${img}")` : preset ? presetSwatch(preset) : it.fx || it.lut ? "var(--panel-3)" : ORIGINAL_SWATCH }}>
                {it.fx && <Sparkles size={13} className="swatch-badge" />}
                {it.lut && busy.includes(`lut/${it.id}`) && <Loader2 size={13} className="swatch-badge spin" />}
                {it.lut && !busy.includes(`lut/${it.id}`) && !lutReady.includes(it.id) && <Download size={13} className="swatch-badge" />}
              </span>
              <small>{it.name}</small>
            </button>
          );
        })}
      </div>
      {fxHover.preview}
    </>
  );
}
