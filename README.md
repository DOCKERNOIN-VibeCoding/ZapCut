# 짭컷 (ZapCut)

오프라인 Windows 데스크톱 동영상 편집기. 한국어 UI가 기본이며, 프로그램 화면에는 ZapCut으로 표시됩니다.
CapCut 데스크톱의 **관찰 가능한 동작**(화면 배치, 단축키, 편집 규칙)을 참고해 독립적으로 구현했습니다.
CapCut의 코드와 에셋은 사용하지 않습니다. 자세한 내용은 [docs/cleanroom/SPEC.ko.md](docs/cleanroom/SPEC.ko.md)를 보세요.

## 설치

[GitHub Releases](https://github.com/DOCKERNOIN-VibeCoding/ZapCut/releases)에서 `ZapCut-Setup-<버전>.exe`를 받아 실행합니다. 서명되지 않은 프로그램이라 Windows SmartScreen 경고가 나올 수 있습니다(추가 정보 → 실행). FFmpeg가 함께 들어 있어 따로 설치할 필요가 없습니다.

설치한 뒤에는 프로그램을 켤 때마다 새 버전을 확인합니다. 새 버전이 있으면 내려받아 두고 상단바에 "설치하고 재시작" 버튼을 보여 줍니다. 버튼을 누르지 않으면 프로그램을 끌 때 설치됩니다.

## 지금 되는 기능 (v1.2)

**편집 기본 (1단계)**
- 새 프로젝트 창: 화면 비율(16:9·9:16·1:1·4:3·3:4·21:9·첫 소스에 맞춤), 해상도(480p~4K), 프레임 속도를 먼저 정하고 시작
- 미디어 가져오기(버튼, 끌어 놓기, 탐색기 "연결 프로그램"), 썸네일, 필름스트립, 파형, HEVC 등은 자동 프록시. 큰 파일도 정보·썸네일만 읽으면 바로 쓸 수 있고 필름스트립·파형은 뒤에서 채움. 폰 세로 사진의 회전 정보(EXIF)를 따름
- 다중 트랙 타임라인: 메인 트랙 자석, 스냅, 이동/트림/분할(Ctrl+B), Q/W, 복사/붙여넣기, 트랙 잠금(옮기기·삭제·자르기 막음)·숨김·음소거, 실행취소. 재생헤드는 위쪽 시간 띠에서만 옮기고, 클립·사각형 선택·시간 띠를 끌다 가장자리에 닿으면 자동 스크롤
- 배속 0.1~10배(음높이 유지), 볼륨 0~200%, 페이드, `.zapcut` 저장/자동 복구

**CapCut식 기능 (2단계)**
- 전환 25종, 효과 37종(효과 트랙: 옛날 영사기·무성영화·8mm·먼지 스크래치·빛 샘·브라운관 포함), 조정 레이어
- 필터 86종(필터 탭에서 고른 클립 화면으로 미리 보기) + 조정 13항목 + 외부 .cube LUT
- **필요할 때 내려받는 라이브러리**: 실제 녹음 효과음 108종(Kenney·Freesound, CC0, 미리 듣기 가능)과 필름 LUT 34종(RawTherapee 필름 시뮬레이션 등, CC BY-SA 4.0 외). 설치 용량을 늘리지 않도록 목록만 들어 있고 처음 쓸 때 하나씩 받으며, 출처를 함께 표시합니다
- 키프레임(위치·크기·회전·불투명도·볼륨, 이징 5종), 등장/퇴장/반복 애니메이션 41종
- 마스크(선형·거울·원·사각), 크로마키 배경 제거, 블렌드 모드 9종, 자르기, 반전, 캔버스 블러
- **가리기와 따라가기**: 마스크 키프레임, 화면 일부만 모자이크·블러·단색으로 가리기, 영역이 영상 속 대상을 따라가는 객체 추적, 얼굴 자동 찾기(YuNet, 이 PC에서만 처리)
- 정지 화면, 역재생
- 텍스트: 그라데이션·그림자·네온·박스, 타자기 효과, 텍스트 템플릿 31종
- **타이틀 템플릿 16종**: 여러 레이어(텍스트·도형)가 시간차로 등장하는 제목. 글자 단위 애니메이션, 무작위 문자 해독, 선 그리기, 날짜 자동 입력 ([명세](docs/cleanroom/TITLE-TEMPLATES.ko.md))
- 번들 글꼴 Pretendard · Bebas Neue · Pacifico, Windows에 설치된 글꼴 전체
- **자동 캡션**: 말소리를 받아 적어 자막 클립으로 (whisper.cpp, 이 PC에서 처리, 모델은 처음 쓸 때 내려받음). 자막 목록에서 바로 수정, SRT 내보내기
- **무음 구간 잘라내기**: 말소리 사이 빈 구간을 찾아 타임라인에 미리 보여 준 뒤, 모든 트랙(영상·소리·자막)에서 잘라내고 뒤를 당겨 붙임 (기준 음량·최소 길이·앞뒤 여유 조절, Ctrl+Z로 한 번에 되돌림)
- 직접 그린 스티커 56종, FFmpeg로 합성하는 효과음 18종·배경음악 5종
- **영상 템플릿 16종**: 가져온 사진·영상을 슬롯에 넣고 전환·필터·카메라 움직임·텍스트·효과·스티커·음악을 한 번에 적용

**편집 편의와 Claude 연동 (v1.2)**
- **클립 우클릭 메뉴**: 타임라인 클립을 우클릭하면 분할·복사·붙여넣기·삭제, 오디오 분리, 음소거, 속도, 정지 화면, 역재생, 자동 캡션을 바로 실행 (여러 클립을 고른 채 우클릭하면 전부에 적용)
- **오디오 분리**: 영상 클립의 소리를 같은 위치의 오디오 클립으로 떼어 오디오 트랙에 놓고 원래 클립은 음소거 (우클릭 메뉴, 타임라인 도구 막대, 속성 패널 '오디오' 탭)
- **여러 클립 일괄 편집**: Ctrl+A(전체), Ctrl+클릭, 트랙 빈 곳에서 끌어 그린 사각형으로 여러 클립을 고르면 속성 패널에서 배속·크기·위치·조정·전환·텍스트 스타일 등을 한 번에 바꿈. 고른 클립 중 하나를 끌면 함께 옮겨짐(자석 켠 메인 트랙 클립은 제외). 자동 캡션도 "선택한 클립" 또는 "모든 클립"을 골라 실행
- **글자 단위 색·크기**: 텍스트 상자에서 글자를 드래그해 고르면 그 글자만 색과 크기를 바꿈 ("엽떡매니아"에서 "엽떡"만 빨갛게)
- **포맷 변환**: 상단 메뉴 **포맷 변환**으로 16:9 롱폼을 9:16 숏폼·1:1 등으로 바꿈. 가운데 또는 얼굴(YuNet) 기준으로 양옆을 잘라 꽉 채우거나, 1:1까지만 자르고 여백은 흐린 원본으로 채움. 텍스트·타이틀은 화면 폭 안에 들어오게 줄임
- **Claude로 조종하기(MCP)**: 외부 제어를 켜면 Claude가 미디어 가져오기·편집·자막·포맷 변환·내보내기를 대신함 ([아래 설명](#claude로-조종하기-mcp))

**미리보기와 내보내기가 같은 결과**
- 미리보기는 WebGL로 합성하고, 내보내기는 FFmpeg 필터 그래프로 렌더링합니다. 색(3D LUT), 움직임(수식), 마스크(수식)는 같은 데이터를 공유하고, 전환·효과는 실측으로 맞췄습니다.
- 내보내기: MP4/MOV(H.264+AAC), 480p~4K, 24~60fps, GPU 인코딩(NVENC/QSV/AMF) 자동 선택

## 단축키

| 키 | 동작 | 키 | 동작 |
| --- | --- | --- | --- |
| Space | 재생/정지 | Ctrl+B | 분할 |
| Delete | 삭제 | Q / W | 왼쪽 / 오른쪽 삭제 |
| ← / → (Shift: 1초) | 1프레임 이동 | ↑ / ↓ | 이전 / 다음 편집점 |
| Ctrl+Z / Ctrl+Shift+Z | 실행취소 / 다시실행 | Ctrl+C / V | 복사 / 붙여넣기 |
| Ctrl+휠, Ctrl+= / - | 타임라인 확대/축소 | N | 스냅 켜기/끄기 |
| Ctrl+I | 미디어 가져오기 | Ctrl+E | 내보내기 |
| Ctrl+A | 전체 선택 | Ctrl+클릭, 트랙 빈 곳에서 끌기 | 여러 개 선택 |
| Ctrl+S / Ctrl+Shift+S | 저장 / 다른 이름으로 저장 | Ctrl+O | 열기 |

## Claude로 조종하기 (MCP)

Claude Code나 Claude Desktop 같은 MCP 클라이언트가 실행 중인 ZapCut을 조종할 수 있습니다. 창이 그대로 열려 있어서 Claude가 하는 편집을 바로 보고 Ctrl+Z로 되돌릴 수 있습니다.

1. ZapCut 정보 창(상단 로고 클릭)에서 **외부 제어(MCP) 허용**을 켭니다. 기본은 꺼짐이고, 켜면 이 PC 안에서만 연결할 수 있는 통로(127.0.0.1의 임의 포트 + 토큰)가 열립니다.
2. Claude에 등록합니다. 방법은 두 가지입니다.
   - **Claude에 바로 등록** 버튼: ZapCut이 Claude Code와 Claude 데스크톱 앱(채팅)을 찾아 둘 다 등록합니다. PATH에 `claude`가 잡혀 있지 않아도 되고, 데스크톱 앱 설정 파일의 다른 내용은 그대로 둡니다. 등록 뒤 Claude를 완전히 종료했다가 다시 켜야 합니다.
   - **복사** 버튼으로 등록 명령을 복사해 Claude Code(또는 터미널)에 붙여 넣습니다. 이 명령은 Claude Code에만 등록됩니다. 모양은 다음과 같습니다.
   ```
   claude mcp add zapcut -s user -e ELECTRON_RUN_AS_NODE=1 -- "C:\Program Files\ZapCut\ZapCut.exe" "C:\Program Files\ZapCut\resources\mcp\zapcut-mcp.cjs"
   ```
   Claude Desktop 등 설정 파일을 쓰는 클라이언트는 **JSON** 버튼으로 복사한 내용을 `mcpServers`에 넣습니다. 브리지는 앱 안의 Node로 실행되므로 Node를 따로 설치할 필요가 없습니다. ZapCut이 꺼져 있으면 브리지가 자동으로 켭니다.
3. Claude에게 말로 시킵니다. 예: "이 폴더의 영상 세 개를 이어 붙이고 제목을 넣어 쇼츠용 9:16으로 내보내 줘".

도구: `get_state`(상태) · `new_project` · `set_project` · `reframe`(포맷 변환: 비율·기준(가운데/얼굴)·자르기(꽉 채우기/1:1+여백)·블러) · `open_project` · `save_project` · `import_media`(경로나 http URL) · `add_to_timeline` · `add_text` · `add_title` · `add_text_template` · `add_sticker` · `add_sound`(효과음·배경음악, 끝까지 채우기, 내려받는 효과음은 자동으로 받음) · `add_effect` · `apply_template`(영상 템플릿) · `caption`(자동 캡션) · `export_srt` · `cut_silence`(무음 잘라내기) · `keep_ranges`(고른 구간만 남기고 모든 트랙을 당겨 붙이기: 하이라이트) · `list_library`(타이틀·전환·필터·효과·애니메이션·스티커·소리·필름 LUT·템플릿 id) · `update_clip`(필름 LUT는 `lut{id}`) · `split_clip` · `delete_clips` · `detach_audio`(영상의 소리를 오디오 트랙으로 분리) · `select` · `set_playhead` · `undo`/`redo` · `screenshot`(미리보기 캡처, Claude가 결과를 눈으로 확인) · `export`/`export_status`/`cancel_export` · `app_info` · `recipes`(응용법).

- **응용법**: 여러 도구를 이어 쓰는 요청(예: "OOO 이야기한 부분만 하이라이트로 30초")의 처리 순서와 사용자에게 미리 알릴 한계를 [electron/mcp-recipes.md](electron/mcp-recipes.md)에 적어 두었습니다. 설치본에는 `resources\mcp\mcp-recipes.md`로 들어가고, Claude는 `recipes` 도구로 읽습니다. 서버 안내문(instructions)이 복잡한 요청 전에 이 문서를 읽으라고 알려 주므로, 연결된 Claude는 따로 설정하지 않아도 응용법을 씁니다.

- 앱을 처음 켤 때 "복구할까요?" 같은 확인 창이 떠 있으면 먼저 답해야 Claude의 명령이 처리됩니다.
- MCP 클라이언트 없이 스크립트에서 쓰려면 같은 파일을 명령줄로 부릅니다: `ZapCut.exe --mcp call get_state`, `… call export '{"path":"C:\\out.mp4"}'`, `… call screenshot --out shot.png` (`tools`는 도구 목록). 결과는 JSON으로 출력됩니다.
- `ZapCut.exe --mcp`로도 브리지를 실행할 수 있습니다. 다만 VS Code 안의 터미널처럼 `ELECTRON_RUN_AS_NODE=1`이 설정된 환경에서는 위의 등록 명령 형태(스크립트 경로 지정)를 쓰세요.

## 개발

```powershell
npm install
npm run dev          # 개발 모드 (Vite + Electron, 핫 리로드)
npm test             # 단위 테스트 + 실제 ffmpeg 내보내기 통합 테스트
npm run typecheck
npm run mcp:build    # MCP 브리지(dist-electron/mcp.cjs)만 다시 묶기 (npm run build에 포함)
node scripts/mcp-smoke.mjs   # 실행 중인 앱(외부 제어 켬)에 MCP로 붙어 가져오기→편집→내보내기까지 확인
npm run dist:win     # release/ZapCut-Setup-<버전>.exe 생성 (PATH의 ffmpeg를 번들)
```

### 기능을 추가·변경할 때: MCP 안내도 함께 고치기

연결된 Claude는 소스 코드를 보지 않고, MCP로 전달되는 안내만 보고 ZapCut을 씁니다. 사용자가 쓸 수 있는 기능을 추가하거나 바꾸면 **같은 커밋에서** 아래도 함께 고칩니다. 빠뜨리면 그 기능은 Claude에게 없는 것과 같습니다.

| 어디 | 무엇을 |
| --- | --- |
| [electron/mcpTools.ts](electron/mcpTools.ts) | 도구 추가·변경: 이름(snake_case)·설명·입력 스키마. 설명에 언제 쓰는지, 단위, 다른 도구와의 순서를 적습니다. 처리기는 [src/editor/control.ts](src/editor/control.ts)의 `handlers`(또는 `main: true`면 `electron/control.ts`) |
| [electron/mcp.ts](electron/mcp.ts)의 `INSTRUCTIONS` | 서버 안내문. 모든 연결에 자동으로 전달됩니다. 기본 흐름이나 단위·트랙 규칙이 바뀌면 고칩니다. 길면 클라이언트가 잘라 버리므로 짧게 유지하고, 자세한 내용은 응용법으로 보냅니다 |
| [electron/mcp-recipes.md](electron/mcp-recipes.md) | 응용법. 새 기능을 다른 도구와 이어 쓰는 방법, 사용자에게 미리 알릴 한계를 추가합니다 |
| README "Claude로 조종하기"의 도구 목록, [docs/ZapCut_Claude_연결_가이드.md](docs/ZapCut_Claude_연결_가이드.md) | 사람이 읽는 문서 |

확인: `npm test`(도구마다 처리기가 있는지 검사), `npm run mcp:build` 뒤 `node dist-electron/mcp.cjs tools`로 목록에 보이는지, `… call recipes`로 응용법이 나오는지 봅니다.

### 새 버전 배포

1. `package.json`의 `version`(자동 업데이트가 비교하는 값)과 `displayVersion`(화면 표시)을 올립니다.
2. `gh release create v<버전> --draft --title "ZapCut v<버전>"` — 임시 릴리스(draft)를 먼저 만듭니다. 없는 상태에서 올리면 electron-builder가 파일을 동시에 올리다 임시 릴리스를 두 개 만들고 파일이 나뉘어 들어갑니다.
3. `$env:GH_TOKEN = (gh auth token); npm run release` — 빌드한 뒤 설치 파일, `latest.yml`, `.blockmap`을 그 임시 릴리스에 올립니다. 토큰은 이 셸에만 두고 파일에 저장하지 않습니다.
4. GitHub Releases에서 파일 3개가 다 있는지 확인하고 Publish합니다. 이때부터 설치된 프로그램들이 새 버전을 받습니다.

- VS Code 확장 같은 일부 환경에는 `ELECTRON_RUN_AS_NODE=1`이 설정되어 있습니다. 이 경우 Electron이 Node로 실행되므로 변수를 해제한 뒤 실행하세요.
- 화면 확인 자동화: `ZAPCUT_SCREENSHOT=out.png`를 지정하면 로드 후 화면을 PNG로 저장하고 종료합니다. 명령줄 인자로 미디어 경로를 주면 자동으로 가져오고, `ZAPCUT_SCREENSHOT_JS`로 캡처 전에 앱을 조작할 수 있습니다(`window.__zapcutStore` 등).

### 브랜치

- `main`: 검증을 마친 버전
- `dev/v1.2`: v1.2 개발 브랜치 (다음 버전은 `dev/v1.3`)

### 구조

| 경로 | 내용 |
| --- | --- |
| `src/core/` | 데이터 모델, 타임라인 연산, 수식 해석기, 모션·색·마스크·효과·전환, FFmpeg 내보내기 계획 |
| `src/preview/` | WebGL 미리보기 합성기와 셰이더, 프레임 빌더 |
| `src/library/` | 스티커·효과음·텍스트 템플릿·영상 템플릿 |
| `src/editor/` | 상태 저장소(실행취소·제스처·키프레임), 비동기 동작(템플릿·스티커·소리·정지 화면·역재생), 외부 제어 명령 처리기(`control.ts`) |
| `src/components/` | 상단바, 리소스 패널, 플레이어, 속성 패널, 타임라인, 내보내기 창 |
| `electron/` | 메인 프로세스(미디어 프로토콜, ffprobe/ffmpeg, 저장, 내보내기, 자동 업데이트), 프리로드, 외부 제어 채널(`control.ts`)과 MCP 브리지(`mcp.ts`·`mcpTools.ts`) |
| `tests/` | vitest 테스트 |
| `docs/cleanroom/` | 기능 명세서와 단계별 로드맵 |
| `REA/` | 리버스엔지니어링 도구(morluto/rea). 저장소에는 포함하지 않으며 별도로 받습니다 |

## 로드맵

3~4단계(스피드 램핑, 자동 자막, TTS, 노이즈 제거, AI 배경 제거 등)는
[SPEC.ko.md §4](docs/cleanroom/SPEC.ko.md)에 정리되어 있습니다.

## 후원

짭컷이 쓸 만했다면 [개발자에게 맥주 한 잔](https://buymeacoffee.com/dockernoin) 사 주세요 (Buy Me a Beer · $3). 프로그램의 정보 창(상단 로고 클릭)에도 같은 버튼이 있습니다.

## 라이선스

Copyright © 2026 DOCKERNOIN

짭컷 소스: MIT. 번들된 FFmpeg: GPL v3 (gyan.dev full build). 번들 글꼴 Pretendard·Bebas Neue·Pacifico: SIL OFL 1.1 (`licenses/fonts`).
프로그램의 정보 창(상단 로고 클릭)에서 포함된 오픈 소스와 라이선스 전문을 볼 수 있습니다. 런타임 의존성 라이선스 목록은 빌드할 때 `scripts/collect-licenses.mjs`가 만듭니다.

CapCut은 해당 소유자의 상표입니다. 짭컷(ZapCut)은 CapCut 및 그 개발사와 관련이 없는 독립 프로젝트입니다.
