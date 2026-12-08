import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import electron from "vite-plugin-electron/simple";

// Electron 메인/프리로드는 CommonJS(.cjs)로 빌드한다 (package.json이 "type": "module"이므로).
// 메인은 lib 모드, 프리로드는 rollup input 모드로 빌드되므로 각각 형식을 지정한다.
// electron-updater는 묶지 않고 설치본의 node_modules에서 불러온다
// 플러그인 기본값 formats: ["es"]가 우리 값과 합쳐져(["es","cjs"]) 두 결과가 같은 main.cjs에 덮어써지므로,
// 합쳐진 뒤 cjs 하나만 남긴다 (개발 모드에서 ESM main.cjs가 남아 "import 문" 오류가 나던 원인)
const mainCjs = {
  build: { lib: { entry: "electron/main.ts", formats: ["cjs" as const], fileName: () => "main.cjs" }, rollupOptions: { external: ["electron-updater"] } },
  plugins: [{ name: "main-cjs-only", config: (c: { build?: { lib?: unknown } }) => void (c.build?.lib && ((c.build.lib as { formats: string[] }).formats = ["cjs"])) }],
};
const preloadCjs = { build: { rollupOptions: { output: { format: "cjs" as const, entryFileNames: "[name].cjs", inlineDynamicImports: true } } } };

export default defineConfig({
  base: "./",
  plugins: [
    react(),
    electron({
      main: { entry: "electron/main.ts", vite: mainCjs },
      preload: { input: "electron/preload.ts", vite: preloadCjs },
    }),
  ],
  server: { watch: { ignored: ["**/REA/**", "**/release/**"] } },
  optimizeDeps: { entries: ["index.html"] },
});
