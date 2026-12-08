// 설치본에 들어가는 런타임 의존성의 라이선스를 licenses/THIRD-PARTY-NOTICES.txt 하나로 모은다.
// (빌드할 때마다 만들어 node_modules와 어긋나지 않게 한다. FFmpeg·Electron·글꼴은 따로 들어간다)
import { execSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const out = path.join(root, "licenses", "THIRD-PARTY-NOTICES.txt");

const dirs = execSync("npm ls --omit=dev --all --parseable", { cwd: root, encoding: "utf8" })
  .split(/\r?\n/)
  .filter((d) => d && path.resolve(d) !== root && !/[\\/]@types[\\/]/.test(d));
// MCP 브리지(dist-electron/mcp.cjs)에 묶여 들어간 개발 의존성 (scripts/build-mcp.mjs가 적어 둔다)
const bundled = path.join(root, "dist-electron", "mcp-packages.json");
if (existsSync(bundled)) dirs.push(...JSON.parse(readFileSync(bundled, "utf8")));

const seen = new Set();
const parts = [];
for (const dir of [...new Set(dirs)].sort()) {
  const pkg = JSON.parse(readFileSync(path.join(dir, "package.json"), "utf8"));
  const id = `${pkg.name}@${pkg.version}`;
  if (seen.has(id)) continue;
  seen.add(id);
  const file = readdirSync(dir).find((f) => /^(licen[sc]e|copying)(\.(md|txt))?$/i.test(f));
  const text = file ? readFileSync(path.join(dir, file), "utf8").trim() : `(라이선스 파일 없음 — package.json: ${pkg.license ?? "미기재"})`;
  parts.push(`${"=".repeat(72)}\n${id} — ${pkg.license ?? ""}\n${pkg.homepage ?? ""}\n${"=".repeat(72)}\n\n${text}\n`);
}

if (!existsSync(path.dirname(out))) mkdirSync(path.dirname(out), { recursive: true });
writeFileSync(out, `ZapCut에 포함된 오픈 소스 소프트웨어 (${parts.length}개)\n\n${parts.join("\n")}`, "utf8");
console.log(`licenses: ${parts.length}개 패키지 → ${path.relative(root, out)}`);

// 필요할 때 내려받는 효과음·LUT의 출처 (src/library/packs/*.json에서 만든다. 파일은 설치본에 없고 GitHub 릴리스에서 받는다)
const LICENSE_URL = { "CC0-1.0": "https://creativecommons.org/publicdomain/zero/1.0/", "CC-BY-4.0": "https://creativecommons.org/licenses/by/4.0/", "CC-BY-SA-4.0": "https://creativecommons.org/licenses/by-sa/4.0/" };
const packOut = path.join(root, "licenses", "DOWNLOADS-NOTICES.txt");
const lines = [
  "ZapCut에서 필요할 때 내려받는 효과음·필름 LUT의 출처와 라이선스",
  "",
  "이 파일들은 설치 파일에 들어 있지 않고, 처음 쓸 때 ZapCut GitHub 릴리스(sfx-v1, lut-v1)에서 하나씩 받습니다.",
  "ZapCut이 길이를 다듬고 음량을 맞추거나(효과음), 33포인트 .cube로 변환·리샘플링(LUT)한 것입니다.",
  "CC BY-SA 4.0 LUT는 변환한 파일도 같은 CC BY-SA 4.0으로 배포합니다. 필름 이름은 어떤 필름을 흉내 냈는지 설명할 뿐이며 상표권자와 관계없습니다.",
  "",
];
for (const [kind, title] of [["sfx", "효과음"], ["lut", "필름 LUT"]]) {
  const items = JSON.parse(readFileSync(path.join(root, "src", "library", "packs", `${kind}.json`), "utf8"));
  if (!items.length) continue;
  lines.push("=".repeat(72), `${title} (${items.length}개)`, "=".repeat(72), "");
  for (const x of items) lines.push(`${x.name} [${x.id}] — ${x.source}${x.author && x.author !== x.source ? `, ${x.author}` : ""} — ${x.license} (${LICENSE_URL[x.license] ?? x.license_url ?? ""})`, `  ${x.url}`);
  lines.push("");
}
writeFileSync(packOut, lines.join("\n"), "utf8");
console.log(`licenses: 내려받는 라이브러리 출처 → ${path.relative(root, packOut)}`);
