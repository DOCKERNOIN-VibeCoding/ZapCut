// 필터 탭 미리보기: 실제 클립 화면(썸네일)에 색 필터·시각 효과를 적용한 작은 그림을 만든다.
// 색 필터는 미리보기·내보내기와 같은 LUT 계산을, 시각 효과는 미리보기와 같은 셰이더(EFFECT_FS)를 쓴다.
import { applyLook, bakeLut, findFilter, sampleCube, type CubeLut } from "../core/color";
import { defaultParams, duoColor, findEffect } from "../core/effects";
import { EFFECT_FS, FULL_VS } from "./shaders";

export const THUMB_W = 192;
export const THUMB_H = 108;

/** 이미지를 THUMB 크기로 꽉 채워(cover) 그린 캔버스 */
export async function loadThumbSource(url: string): Promise<HTMLCanvasElement> {
  const img = new Image();
  img.crossOrigin = "anonymous";
  img.src = url;
  await img.decode();
  const cv = document.createElement("canvas");
  cv.width = THUMB_W;
  cv.height = THUMB_H;
  const s = Math.max(THUMB_W / img.naturalWidth, THUMB_H / img.naturalHeight);
  const [w, h] = [img.naturalWidth * s, img.naturalHeight * s];
  cv.getContext("2d")!.drawImage(img, (THUMB_W - w) / 2, (THUMB_H - h) / 2, w, h);
  return cv;
}

/** 작은 화면의 모든 픽셀에 LUT를 적용한 그림 */
function lutImage(src: HTMLCanvasElement, lut?: CubeLut): string {
  const cv = document.createElement("canvas");
  cv.width = src.width;
  cv.height = src.height;
  const ctx = cv.getContext("2d")!;
  ctx.drawImage(src, 0, 0);
  if (lut) {
    const im = ctx.getImageData(0, 0, cv.width, cv.height);
    const d = im.data;
    for (let i = 0; i < d.length; i += 4) {
      const o = sampleCube(lut, [d[i] / 255, d[i + 1] / 255, d[i + 2] / 255]);
      d[i] = o[0] * 255;
      d[i + 1] = o[1] * 255;
      d[i + 2] = o[2] * 255;
    }
    ctx.putImageData(im, 0, 0);
  }
  return cv.toDataURL("image/jpeg", 0.85);
}

/** 색 필터 프리셋 적용 (강도 1) */
export function colorThumb(src: HTMLCanvasElement, presetId: string): string {
  const preset = findFilter(presetId);
  return lutImage(src, preset && bakeLut((c) => applyLook(c, preset.look), 17));
}

/** 내려받는 LUT의 작은 미리보기 LUT(9×9×9, base64 RGB uint8) 적용 */
export function lutThumb(src: HTMLCanvasElement, preview: string): string {
  const bytes = Uint8Array.from(atob(preview), (ch) => ch.charCodeAt(0));
  return lutImage(src, { size: Math.round(Math.cbrt(bytes.length / 3)), data: Float32Array.from(bytes, (b) => b / 255) });
}

let gl: WebGL2RenderingContext | null | undefined;
let prog: WebGLProgram | undefined;

function effectGl() {
  if (gl !== undefined) return gl;
  const cv = document.createElement("canvas");
  cv.width = THUMB_W;
  cv.height = THUMB_H;
  gl = cv.getContext("webgl2", { preserveDrawingBuffer: true });
  if (!gl) return gl;
  const sh = (type: number, srcText: string) => {
    const s = gl!.createShader(type)!;
    gl!.shaderSource(s, srcText);
    gl!.compileShader(s);
    return s;
  };
  prog = gl.createProgram()!;
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, FULL_VS));
  gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, EFFECT_FS));
  gl.bindAttribLocation(prog, 0, "a_pos");
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    gl = null;
    return gl;
  }
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  return gl;
}

/** 시각 효과(효과 카탈로그) 적용. 1.2초 지점 모습. WebGL을 쓸 수 없으면 원본 */
export function effectThumb(src: HTMLCanvasElement, effectId: string): string {
  const def = findEffect(effectId);
  const g = effectGl();
  if (!def || !g || !prog) return src.toDataURL("image/jpeg", 0.85);
  const prm = defaultParams(def);
  g.viewport(0, 0, THUMB_W, THUMB_H);
  g.useProgram(prog);
  const tex = g.createTexture();
  g.activeTexture(g.TEXTURE0);
  g.bindTexture(g.TEXTURE_2D, tex);
  g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR);
  g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR);
  g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE);
  g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
  g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, src);
  const u = (n: string) => g.getUniformLocation(prog!, n);
  g.uniform1i(u("u_tex"), 0);
  g.uniform1i(u("u_aux"), 0);
  g.uniform1i(u("u_kind"), def.kind);
  g.uniform2f(u("u_res"), THUMB_W, THUMB_H);
  g.uniform1f(u("u_t"), 1.2);
  g.uniform1f(u("u_a"), prm.strength ?? prm.size ?? prm.brightness ?? 0);
  g.uniform1f(u("u_b"), prm.speed ?? prm.levels ?? 0);
  g.uniform1f(u("u_D"), 3);
  // 작은 그림에서도 선·티끌이 보이도록 크기 비율을 키운다
  g.uniform1f(u("u_k"), 0.35);
  g.uniform1f(u("u_flipY"), 1);
  const col = duoColor(prm.hue ?? 0);
  g.uniform3f(u("u_col"), col[0], col[1], col[2]);
  g.drawArrays(g.TRIANGLES, 0, 6);
  g.deleteTexture(tex);
  return (g.canvas as HTMLCanvasElement).toDataURL("image/jpeg", 0.85);
}
