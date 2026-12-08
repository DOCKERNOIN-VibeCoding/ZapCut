import { Download, Loader2, Play, Plus, Square } from "lucide-react";
import { useEffect, useState } from "react";
import { addSound } from "../editor/actions";
import { previewSound, usePacks } from "../editor/packs";
import { packCategories, packCredit, PACKS } from "../library/packs";
import { SOUNDS, type SoundCategory } from "../library/sounds";

const BUILTIN = "기본";

interface Row {
  id: string;
  name: string;
  duration: number;
  category: string;
  credit?: string; // 내려받는 효과음의 출처
}

/** 효과음·배경음악 목록. 효과음에는 내려받는 효과음(출처 표시, 미리 듣기·내려받기 버튼)이 함께 나온다 */
export function SoundList({ kind }: { kind: SoundCategory }) {
  const sfx = kind === "효과음";
  const [active, setActive] = useState("전체");
  const downloaded = usePacks((s) => s.downloaded.sfx);
  const downloading = usePacks((s) => s.downloading);
  const playing = usePacks((s) => s.playing);
  useEffect(() => {
    if (sfx) usePacks.getState().refresh("sfx");
  }, [sfx]);

  const builtin: Row[] = SOUNDS.filter((s) => s.category === kind).map((s) => ({ id: s.id, name: s.name, duration: s.duration, category: BUILTIN }));
  const pack: Row[] = sfx ? PACKS.sfx.map((x) => ({ id: x.id, name: x.name, duration: x.duration ?? 0, category: x.category, credit: packCredit(x) })) : [];
  const rows = [...pack, ...builtin].filter((r) => active === "전체" || r.category === active);
  const categories = sfx && pack.length ? ["전체", ...packCategories("sfx"), BUILTIN] : [];

  return (
    <div className="sound-list">
      {categories.length > 0 && (
        <div className="cat-chips">
          {categories.map((c) => (
            <button key={c} className={`chip ${active === c ? "on" : ""}`} onClick={() => setActive(c)}>
              {c}
            </button>
          ))}
        </div>
      )}
      {rows.map((r) => {
        const ready = !r.credit || downloaded.includes(r.id);
        const busy = downloading.includes(`sfx/${r.id}`);
        return (
          <div key={r.id} className="sound-row" title={r.credit ? `출처: ${r.credit}` : "ZapCut이 직접 합성한 소리"}>
            <button className="icon-btn small" title={playing === r.id ? "멈춤" : "미리 듣기"} onClick={() => preview(r)}>
              {playing === r.id ? <Square size={12} /> : <Play size={13} />}
            </button>
            <span className="sound-name">
              {r.name}
              <small className="sound-src">{r.credit ?? "ZapCut 합성"}</small>
            </span>
            <span className="muted small">{r.duration.toFixed(1)}초</span>
            {busy ? (
              <span className="icon-btn small" title="내려받는 중">
                <Loader2 size={14} className="spin" />
              </span>
            ) : ready ? (
              <button className="icon-btn small" title="재생헤드 위치에 추가" onClick={() => addSound(r.id)}>
                <Plus size={15} />
              </button>
            ) : (
              <button className="icon-btn small" title="내려받기 (받은 뒤 + 로 추가)" onClick={() => usePacks.getState().download("sfx", r.id)}>
                <Download size={14} />
              </button>
            )}
          </div>
        );
      })}
      <p className="muted small">
        {sfx
          ? "내려받는 효과음은 처음 쓸 때 한 번만 받습니다(인터넷 필요). 모두 CC0(퍼블릭 도메인)로 자유롭게 쓸 수 있으며 출처를 함께 표시합니다. ‘기본’ 소리는 ZapCut이 직접 합성합니다."
          : "모든 소리는 ZapCut이 직접 합성합니다. 처음 추가할 때 한 번 만들어집니다."}
      </p>
    </div>
  );
}

async function preview(r: Row) {
  // 합성 소리는 만들어 둔 파일, 내려받는 효과음은 받아 둔 파일(없으면 저장 없이 받아서) 재생
  if (!r.credit) return previewSound(r.id, await window.zapcut.generateSound(r.id));
  const file = usePacks.getState().downloaded.sfx.includes(r.id) ? await window.zapcut.packDownload("sfx", r.id) : undefined;
  return previewSound(r.id, file);
}
