// MCP 도구 목록: 이름·설명·입력 스키마. 브리지(electron/mcp.ts)가 Claude에 등록하고,
// 처리는 렌더러(src/editor/control.ts)의 같은 이름 처리기 또는 메인(electron/control.ts, main: true)이 한다.
import { z } from "zod";

export interface ToolDef {
  title: string;
  description: string;
  schema: Record<string, z.ZodType>;
  main?: boolean; // 메인 프로세스가 처리
  readOnly?: boolean; // 상태를 바꾸지 않음
  local?: boolean; // 브리지가 앱에 묻지 않고 바로 답함
}

const id = z.string().min(1);
const time = z.number().min(0).describe("초");

export const TOOLS: Record<string, ToolDef> = {
  get_state: {
    title: "상태 보기",
    description:
      "현재 프로젝트 요약: 캔버스 크기·fps·길이, 미디어 목록, 트랙과 클립(id·시작·길이·종류), 재생헤드·선택·진행 중 작업. 작업 전에 먼저 부른다. full=true면 클립의 모든 속성을 포함한다.",
    schema: { full: z.boolean().optional().describe("클립 전체 속성 포함") },
    readOnly: true,
  },
  get_clip: {
    title: "클립 보기",
    description: "클립 하나의 모든 속성(transform, text, crop, filter, keyframes 등)과 트랙 id.",
    schema: { id },
    readOnly: true,
  },
  new_project: {
    title: "새 프로젝트",
    description: "새 프로젝트를 만든다(지금 열린 프로젝트의 저장하지 않은 변경은 사라진다). ratio+short로 정하거나 width/height를 직접 준다.",
    schema: {
      name: z.string().optional(),
      ratio: z.enum(["16:9", "9:16", "1:1", "4:3", "3:4", "21:9"]).optional().describe("화면 비율 (기본 16:9)"),
      short: z.number().int().optional().describe("짧은 변 해상도: 480·720·1080·1440·2160 (기본 1080)"),
      width: z.number().int().optional(),
      height: z.number().int().optional(),
      fps: z.number().optional().describe("기본 30"),
    },
  },
  set_project: {
    title: "프로젝트 속성",
    description: "이름·캔버스 크기·fps·배경색을 바꾼다. 클립 위치는 캔버스 비율 기준이므로 캔버스 크기를 바꿔도 상대 배치는 유지된다.",
    schema: {
      name: z.string().optional(),
      width: z.number().int().optional(),
      height: z.number().int().optional(),
      fps: z.number().optional(),
      background: z.string().optional().describe("#rrggbb"),
    },
  },
  reframe: {
    title: "포맷 변환",
    description:
      "캔버스 비율을 바꾸고 메인 트랙의 영상·사진을 새 비율에 맞게 자른다 (16:9 롱폼 → 9:16 숏폼·1:1 등). ratio+short 또는 width/height. anchor: center(가운데) | face(YuNet 얼굴 찾기로 인물을 가운데에, 못 찾은 클립은 가운데). fit: fill(새 비율로 잘라 화면을 가득 채움) | box(1:1까지만 자르고 남는 위아래·양옆은 비움. 대상이 1:1이거나 가로형이면 fill과 같음). blur: box에서 빈 곳을 흐린 원본으로 채움(false면 배경색). 텍스트·타이틀은 새 캔버스 폭의 90% 안에 들어오게 줄인다. 겹친(메인 트랙이 아닌) 영상·스티커는 그대로 둔다. undo로 되돌릴 수 있고, 끝나면 screenshot으로 구도를 확인한다. 여러 포맷을 뽑으려면 포맷마다 reframe→export→undo를 반복하거나 save_project로 따로 저장한다.",
    schema: {
      ratio: z.enum(["16:9", "9:16", "1:1", "4:3", "3:4", "21:9"]).optional(),
      short: z.number().int().optional().describe("짧은 변 해상도: 480·720·1080·1440·2160 (기본: 지금 프로젝트의 짧은 변)"),
      width: z.number().int().optional(),
      height: z.number().int().optional(),
      anchor: z.enum(["center", "face"]).optional().describe("기본 center"),
      fit: z.enum(["fill", "box"]).optional().describe("기본 fill"),
      blur: z.boolean().optional().describe("기본 true"),
    },
  },
  open_project: {
    title: "프로젝트 열기",
    description: ".zapcut 파일을 연다. 찾을 수 없는 미디어 경로 목록(missing)을 함께 돌려준다.",
    schema: { path: z.string() },
  },
  save_project: {
    title: "프로젝트 저장",
    description: ".zapcut 파일로 저장한다. path를 생략하면 현재 파일에 저장(처음 저장이면 path 필수).",
    schema: { path: z.string().optional() },
  },
  import_media: {
    title: "미디어 가져오기",
    description: "영상·사진·소리 파일을 미디어 라이브러리에 넣고 media id를 돌려준다. 로컬 경로 또는 http(s) URL(내려받아 저장). 타임라인에 올리려면 add_to_timeline.",
    schema: { paths: z.array(z.string()).min(1), names: z.array(z.string()).optional().describe("표시 이름(paths와 같은 순서)") },
  },
  add_to_timeline: {
    title: "타임라인에 올리기",
    description: "미디어를 클립으로 타임라인에 놓고 clip id를 돌려준다. start 생략 시 재생헤드 위치, append=true면 메인 트랙 끝에 이어 붙인다. 영상·사진은 메인 트랙, 소리는 오디오 트랙에 놓인다.",
    schema: { media_id: id, start: time.optional(), append: z.boolean().optional(), track_id: z.string().optional() },
  },
  add_text: {
    title: "텍스트 추가",
    description:
      "텍스트 클립을 추가한다. style은 TextStyle 일부: fontFamily, fontSize(1080p 기준 px, 기본 96), color, color2(그라데이션), bold, italic, align, strokeColor, strokeWidth, background, bgRadius, shadowColor, shadowBlur, shadowX, shadowY, glow, letterSpacing, lineHeight, runs(글자 범위별 색·크기: [{start,end,color?,fontSize?}], content의 UTF-16 인덱스). 애니메이션 id는 list_library(animations).",
    schema: {
      content: z.string(),
      start: time.optional(),
      duration: z.number().positive().optional().describe("기본 3초"),
      style: z.record(z.string(), z.unknown()).optional(),
      x: z.number().optional().describe("가로 위치: 캔버스 너비 비율(0 가운데, ±0.5 끝)"),
      y: z.number().optional().describe("세로 위치: 캔버스 높이 비율(음수 위)"),
      scale: z.number().positive().optional(),
      anim_in: z.string().optional(),
      anim_out: z.string().optional(),
      anim_loop: z.string().optional(),
    },
  },
  add_title: {
    title: "타이틀 템플릿 추가",
    description: "여러 레이어가 시간차로 등장하는 타이틀을 추가한다. template_id와 텍스트 레이어 목록은 list_library(titles). texts는 텍스트 레이어 순서대로 바꿀 내용.",
    schema: {
      template_id: id,
      start: time.optional(),
      duration: z.number().positive().optional(),
      texts: z.array(z.string()).optional(),
      y: z.number().optional().describe("세로 위치(기본: 템플릿 값)"),
    },
  },
  add_text_template: {
    title: "텍스트 템플릿 추가",
    description: "스타일·애니메이션이 정해진 텍스트 템플릿(list_library text_templates)으로 텍스트 클립을 추가한다. content로 내용을 바꾼다.",
    schema: { template_id: id, content: z.string().optional(), start: time.optional(), duration: z.number().positive().optional(), x: z.number().optional(), y: z.number().optional() },
  },
  add_sticker: {
    title: "스티커 추가",
    description: "스티커(list_library stickers)를 새 트랙에 올린다. x, y는 캔버스 중심 기준 비율, scale은 캔버스 대비 크기(기본 0.35). loop는 반복 애니메이션 id(list_library animations).",
    schema: {
      id,
      start: time.optional(),
      duration: z.number().positive().optional().describe("기본 3초"),
      x: z.number().optional(),
      y: z.number().optional(),
      scale: z.number().positive().optional(),
      loop: z.string().optional(),
    },
  },
  add_sound: {
    title: "효과음·배경음악 추가",
    description: "라이브러리 소리(list_library sounds)를 오디오 트랙에 놓는다. ZapCut 합성 소리는 FFmpeg로 만들고, 실제 녹음 효과음(category가 \"효과음/…\", source 표시, CC0)은 처음 쓸 때 인터넷에서 한 번 내려받는다. fill=true면 start부터 프로젝트 끝까지 이어 붙이고 끝에서 페이드 아웃(배경음악용, 기본 볼륨 0.6).",
    schema: {
      id,
      start: time.optional(),
      duration: z.number().positive().optional().describe("소리 길이보다 길 수 없음"),
      volume: z.number().min(0).max(2).optional(),
      fill: z.boolean().optional(),
      fade_out: z.number().min(0).optional().describe("초"),
    },
  },
  add_effect: {
    title: "효과 추가",
    description: "화면 효과(list_library effects)를 효과 트랙에 놓는다. 옛날 영사기(projector)·무성영화·8mm·먼지 스크래치·빛 샘·브라운관 같은 질감 효과도 여기서 넣는다. 아래 화면 전체에 적용되며 params로 세기 등을 바꾼다(기본값은 list_library effects의 params). 일부만 가리려면 update_clip으로 mask를 준다.",
    schema: { id, start: time.optional(), duration: z.number().positive().optional().describe("기본 3초"), params: z.record(z.string(), z.number()).optional() },
  },
  apply_template: {
    title: "영상 템플릿 적용",
    description:
      "영상 템플릿(list_library templates)으로 타임라인을 새로 구성한다: 미디어를 슬롯에 순서대로 넣고 전환·필터·카메라·텍스트·효과·스티커·음악을 붙인다. 캔버스 비율이 템플릿 비율로 바뀐다. 기존 타임라인은 지워지며(undo로 복구) media_ids를 생략하면 가져온 영상·사진 전부를 가져온 순서대로 쓴다.",
    schema: { id, media_ids: z.array(z.string()).optional() },
  },
  caption: {
    title: "자동 캡션",
    description:
      "소리 있는 클립의 말소리를 받아 적어 자막 클립(caption=true, 맨 위 자막 트랙)으로 만든다. 이 PC에서 whisper로 처리하며 처음 한 번 모델을 내려받는다(small 190MB, large 574MB). clip_ids 생략 시 소리 있는 클립 전부. 자막 내용은 update_clip(text.content)으로 고치고 export_srt로 SRT 저장. 길이에 따라 수 분 걸릴 수 있다.",
    schema: {
      clip_ids: z.array(id).optional(),
      language: z.enum(["ko", "en", "ja", "zh", "auto"]).optional().describe("기본 ko"),
      model: z.enum(["small", "large"]).optional().describe("기본 large"),
      download_model: z.boolean().optional().describe("모델이 없으면 내려받음 (기본 true)"),
    },
  },
  export_srt: { title: "SRT 저장", description: "자막(자동 캡션) 클립을 SRT 파일로 저장한다.", schema: { path: z.string().describe(".srt 경로") } },
  cut_silence: {
    title: "무음 잘라내기",
    description:
      "말소리 사이의 빈 구간을 찾아 모든 트랙(영상·소리·자막)에서 잘라내고 뒤를 당겨 붙인다(인터뷰·브이로그 템포 정리). clip_ids 생략 시 메인 트랙의 소리 있는 영상이 기준. apply=false면 잘라낼 구간만 돌려준다(타임라인에 빨간 띠로 표시). 자동 캡션 뒤에 쓰면 자막도 같이 정리된다.",
    schema: {
      clip_ids: z.array(id).optional(),
      noise_db: z.number().optional().describe("기준 음량 dB, 기본 -35"),
      min_dur: z.number().positive().optional().describe("최소 무음 길이 초, 기본 0.6"),
      pad: z.number().min(0).optional().describe("말 앞뒤 여유 초, 기본 0.15"),
      apply: z.boolean().optional().describe("기본 true"),
    },
  },
  list_library: {
    title: "라이브러리 목록",
    description:
      "id 목록: titles(타이틀 템플릿), text_templates, transitions(전환), filters, effects, animations(등장·퇴장·반복), stickers, sounds(효과음·배경음악, 내려받는 효과음은 source·license·downloaded 포함), luts(내려받는 필름 LUT), templates(영상 템플릿), fonts(번들 글꼴).",
    schema: { kind: z.enum(["titles", "text_templates", "transitions", "filters", "effects", "animations", "stickers", "sounds", "luts", "templates", "fonts"]) },
    readOnly: true,
  },
  update_clip: {
    title: "클립 수정",
    description:
      "클립 속성을 바꾼다. patch 키: start(이동), track_id(다른 트랙으로), duration, in(원본 시작), speed(0.1~10), volume(0~2), muted, fadeIn, fadeOut, transform{x,y,scale,rotation,opacity}, adjust{brightness,contrast,saturation,exposure,temperature,tint,highlights,shadows,vibrance,fade,hue,sharpen,vignette: -1~1}, text{TextStyle}, crop{l,t,r,b: 0~0.9}, canvas{type: none|color|blur, color, blur}, filter{id,intensity}, lut{id(list_library luts),intensity}(처음 쓸 때 내려받음, null이면 제거), transition{id,duration}, animIn/animOut/animLoop{id,duration}, flipH, flipV, blend, chroma, mask, keyframes. 중첩 객체는 기존 값과 합쳐진다.",
    schema: { id, patch: z.record(z.string(), z.unknown()) },
  },
  delete_clips: {
    title: "클립 삭제",
    description: "클립들을 지운다. 메인 트랙은 자석이 켜져 있으면 뒤 클립이 당겨진다.",
    schema: { ids: z.array(id).min(1) },
  },
  keep_ranges: {
    title: "구간만 남기기",
    description:
      "ranges(타임라인 시간) 구간만 남기고 나머지를 모든 트랙(영상·소리·자막·텍스트)에서 잘라낸 뒤 당겨 붙인다. 하이라이트 추출·특정 내용만 남기기용. 남는 구간은 타임라인 순서대로 이어지고 겹친 구간은 합쳐진다. 한 번의 undo로 되돌린다. 구간은 caption 결과의 start/end로 정하고, 문장이 잘리지 않게 앞뒤 0.2초쯤 여유를 둔다. split_clip+delete_clips로 지우면 자막이 제자리에 남아 어긋나므로 이 도구를 쓴다.",
    schema: { ranges: z.array(z.object({ start: time, end: time })).min(1).describe("남길 구간 [{start, end}] (초)") },
  },
  detach_audio: {
    title: "오디오 분리",
    description:
      "영상 클립의 소리를 떼어 같은 위치·구간·속도·볼륨의 오디오 클립으로 오디오 트랙에 놓고, 원래 영상 클립은 음소거한다. 소리만 따로 옮기거나 자르거나 볼륨·페이드를 조절할 때 쓴다. 소리가 없거나 이미 음소거된 클립은 건너뛴다. 분리한 오디오는 영상 클립과 묶이지 않으므로, 이후 메인 트랙 클립을 옮기거나 지우면 따로 맞춰야 한다(구간 정리는 keep_ranges·cut_silence가 모든 트랙을 함께 자른다).",
    schema: { ids: z.array(id).min(1).describe("영상 클립 id") },
  },
  split_clip: {
    title: "클립 분할",
    description: "클립을 time(타임라인 시간)에서 둘로 나누고 오른쪽 조각의 id를 돌려준다.",
    schema: { id, time },
  },
  set_playhead: { title: "재생헤드 이동", description: "재생헤드(미리보기 시점)를 옮긴다.", schema: { time } },
  select: { title: "선택", description: "클립을 선택한다(빈 배열이면 선택 해제). 선택 상자가 미리보기에 표시된다.", schema: { ids: z.array(z.string()) } },
  undo: { title: "실행 취소", description: "마지막 편집을 되돌린다.", schema: {} },
  redo: { title: "다시 실행", description: "되돌린 편집을 다시 적용한다.", schema: {} },
  screenshot: {
    title: "화면 캡처",
    description: "미리보기(또는 창 전체)를 PNG 이미지로 돌려준다. time을 주면 그 시점으로 재생헤드를 옮긴 뒤 찍는다. 자막 위치·크롭·색을 눈으로 확인할 때 쓴다.",
    schema: { time: time.optional(), region: z.enum(["preview", "window"]).optional().describe("기본 preview") },
    main: true,
    readOnly: true,
  },
  export: {
    title: "내보내기",
    description:
      "MP4/MOV로 렌더링한다. resolution은 짧은 변 등급(480·720·1080·1440·2160, 기본: 프로젝트에 가장 가까운 등급). encoder 생략 시 GPU 인코더가 있으면 자동 선택하고 실패하면 CPU로 재시도. 기본은 끝날 때까지 기다리며(수 분 가능), wait=false면 바로 돌아오고 export_status로 확인한다.",
    schema: {
      path: z.string().describe("출력 파일 경로(.mp4 또는 .mov)"),
      resolution: z.number().int().optional(),
      fps: z.number().optional(),
      quality: z.enum(["high", "medium", "low"]).optional(),
      encoder: z.enum(["libx264", "h264_nvenc", "h264_qsv", "h264_amf"]).optional(),
      format: z.enum(["mp4", "mov"]).optional(),
      wait: z.boolean().optional().describe("기본 true"),
    },
  },
  export_status: { title: "내보내기 상태", description: "진행 중인 내보내기의 진행률(0~1)과 결과.", schema: {}, readOnly: true },
  cancel_export: { title: "내보내기 취소", description: "진행 중인 내보내기를 멈춘다.", schema: {} },
  recipes: {
    title: "응용법",
    description:
      "여러 도구를 이어 쓰는 요청의 처리 방법(특정 내용 하이라이트, 목표 길이 맞추기, 템포 정리+자막, 숏폼·여러 포맷, 소제목, 사진 모음)과 사용자에게 미리 알릴 한계. 여러 단계 편집이나 처리 방법이 애매한 요청은 시작 전에 먼저 읽는다.",
    schema: {},
    readOnly: true,
    local: true,
  },
  app_info: { title: "앱 정보", description: "ZapCut 버전과 경로.", schema: {}, main: true, readOnly: true },
};
