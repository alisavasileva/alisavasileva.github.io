// WebGL shaders for the /new background.
//
// First the base image is warped like paper moved around on a scanner while
// it scans (see `scanWarp`), driven by time and the mouse, and a bigger
// scanner defect either follows the mouse's x or sweeps across on a loop
// (see `scanDefect`). Then it is
// composited as three layers, like a Photoshop document (bottom to top,
// normal blend):
//   1. vibrance + saturation, 100%
//   2. threshold, 15%
//   3. gradient map, 17%, shifted towards the bottom-right by `shift` px
// The canvas only shows the area all three layers cover.
// Finally, on sub pages, everything washes out to a pale, contrasty
// monochrome that darkens towards the sides.

export interface BackgroundSettings {
  vibrance: boolean
  threshold: boolean
  gradientMap: boolean
  /** Layer 3's offset towards the bottom-right, in CSS px on screen. */
  shift: number
  /** Scanner warp on/off, and its strength (1 = default). */
  warp: boolean
  warpAmount: number
  /** Sweeping scanner defect on/off, its width (CSS px), seconds per pass. */
  defect: boolean
  defectWidth: number
  defectLoop: number
  /** Defect strength (1 = default). */
  defectStrength: number
  /** Defect follows the mouse's x instead of looping across. */
  defectFollow: boolean
  /** Washed-out view: contrast (1 = none) and how dark the sides go (0–1). */
  washContrast: number
  washVignette: number
  /** Layers drift gently around their values; amount is ± fraction (0.2 = ±20%). */
  breathe: boolean
  breatheAmount: number
  /** The home page's cyan scribbles, drawn into the canvas so they warp too. */
  scribbles: boolean
}

// Breathing: each layer's strength drifts as the sum of a sine and a cosine
// with its own periods (seconds) and phases. The periods are chosen so no two
// share a common rhythm, so the layers never line up and the mix keeps
// shifting without an obvious repeat.
export const BREATHE = {
  vibrance: { periods: [9.7, 23.3], phase: 0 },
  threshold: { periods: [7.1, 17.9], phase: 2.1 },
  gradient: { periods: [12.9, 29.3], phase: 4.4 },
} as const

/** −1…1: a slow, irregular wave for one layer at `time` seconds. */
export function breatheWave(
  { periods, phase }: { periods: readonly number[]; phase: number },
  time: number,
): number {
  const [a, b] = periods
  return (
    0.6 * Math.sin((Math.PI * 2 * time) / a + phase) +
    0.4 * Math.cos((Math.PI * 2 * time) / b + phase * 1.7)
  )
}

// Settings matched to the Photoshop dialogs.
export const LAYER_SETTINGS = {
  vibrance: 0.89, // Vibrance +89
  saturation: 1.0, // Saturation +100
  threshold: 123 / 255, // Threshold Level 123
  thresholdOpacity: 0.15,
  gradientFrom: [0.12, 0.89, 0.9], // cyan
  gradientTo: [1.0, 0.16, 0.95], // magenta
  gradientOpacity: 0.17,
  // Washed out (sub pages): monochrome, with the darkest tone at this much
  // ink in the centre, rising to washInkEdge at the sides, where the paper
  // itself also greys by washPaperEdge.
  washInk: 0.18,
  washInkEdge: 0.5,
  washPaperEdge: 0.12,
  // The scribbles' stroke colour in the Figma file (#36FFEC).
  scribbleColor: [0x36 / 255, 1.0, 0xec / 255],
} as const

export const vertexShader = `
attribute vec2 a_position;
varying vec2 v_uv;

void main() {
  v_uv = a_position * 0.5 + 0.5;
  gl_Position = vec4(a_position, 0.0, 1.0);
}
`

export const fragmentShader = `
precision highp float;

varying vec2 v_uv;

uniform sampler2D u_image;
uniform vec2 u_imageSize;  // image px
uniform vec2 u_canvasSize; // device px
uniform float u_scale;     // device px per image px
uniform float u_shift;     // layer 3 offset, image px

uniform bool u_warpOn;
uniform float u_warpAmount;
uniform float u_time;        // seconds
uniform vec2 u_mouse;        // image px (smoothed)
uniform vec2 u_mouseVel;     // image px per second (smoothed)
uniform float u_mouseActive; // 0–1, fades out when the pointer leaves

uniform bool u_defectOn;
uniform float u_defectX;     // band centre, image px
uniform float u_defectWidth; // image px
uniform float u_defectStrength;
uniform float u_defectDir;   // travel direction: 1 = right, -1 = left, 0 = still

uniform bool u_vibranceOn;
uniform bool u_thresholdOn;
uniform bool u_gradientOn;

uniform float u_vibrance;
uniform float u_saturation;
uniform float u_threshold;
uniform float u_thresholdOpacity;
uniform vec3 u_gradientFrom;
uniform vec3 u_gradientTo;
uniform float u_gradientOpacity;

uniform float u_wash;    // 0 = full colour, 1 = washed out
uniform float u_washInk;
uniform float u_washInkEdge;
uniform float u_washPaperEdge;
uniform float u_washContrast;
uniform float u_washVignette;

// Scribbles: line art (alpha only) laid out over the screen like the page's
// other overlays, but drawn here so the warp and defect move it with the paper.
uniform sampler2D u_scribbles;
uniform vec2 u_scribbleOrigin;    // device px, from the canvas's top-left
uniform vec2 u_scribbleSize;      // device px
uniform vec3 u_scribbleColor;
uniform float u_scribbleOpacity;  // 0 = hidden

float luma(vec3 c) {
  return dot(c, vec3(0.299, 0.587, 0.114));
}

// Vibrance boosts muted colours more than already-saturated ones;
// saturation then pushes every colour away from grey equally.
vec3 vibrance(vec3 c) {
  float sat = max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b));
  c = mix(vec3(luma(c)), c, 1.0 + u_vibrance * (1.0 - sat));
  c = mix(vec3(luma(c)), c, 1.0 + u_saturation);
  return clamp(c, 0.0, 1.0);
}

// ── Scanner warp ──────────────────────────────────────────────────────────
// A flatbed scanner reads the paper one row at a time as the sensor travels
// down the page. Moving the paper during the scan:
//   · along the scan direction → rows read repeatedly (stretched streaks)
//     or skipped (squashed); uneven across columns, so edges go wavy
//   · sideways → rows shifted left/right (shear, jagged edges)
// The mouse is a hand on the paper: near it the warp is stronger, moving it
// rolls the stretch bands, and dragging pulls the image along with it.

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

const float TAU = 6.28318530718;

// Sum of three sines with weights adding to 1, each divided by its frequency,
// so d/dv of (strength · stretch) never exceeds strength. Keeping strength < 1
// means rows stretch and squash but never fold back on themselves.
float stretch(float v, float phase, float l1, float l2, float l3) {
  float w1 = TAU / l1;
  float w2 = TAU / l2;
  float w3 = TAU / l3;
  return 0.55 * sin(v * w1 + phase + 1.3) / w1
       + 0.30 * sin(v * w2 - phase * 1.7 + 4.1) / w2
       + 0.15 * sin(v * w3 + phase * 2.3) / w3;
}

vec2 scanWarp(vec2 p) {
  float t = u_time;
  vec2 toMouse = p - u_mouse;
  float d2 = dot(toMouse, toMouse);
  float near = u_mouseActive * exp(-d2 / (2.0 * 200.0 * 200.0));
  float reach = u_mouseActive * exp(-d2 / (2.0 * 260.0 * 260.0));

  // Paper slid along the scan direction: stretch/squash rows, harder in some
  // column zones than others.
  float colZone = smoothstep(0.35, 0.8, noise(vec2(p.x / 260.0, t * 0.03)));
  float a = min(u_warpAmount * 0.85 * colZone + 0.6 * near, 0.95);
  float dy = a * stretch(p.y, t * 0.12 + u_mouse.y * 0.003, 900.0, 340.0, 120.0);

  // Paper slid sideways: stretch/squash along rows in some row zones, plus a
  // jagged per-row jitter where the paper caught.
  float rowZone = smoothstep(0.45, 0.85, noise(vec2(p.y / 180.0 + 37.0, t * 0.04)));
  float b = min(u_warpAmount * 0.6 * rowZone + 0.4 * near, 0.9);
  float dx = b * stretch(p.x, t * 0.09 + u_mouse.x * 0.003, 700.0, 260.0, 90.0);
  dx += u_warpAmount * rowZone * 10.0 * (noise(vec2(p.y / 14.0, t * 0.5)) - 0.5);

  // Dragging: content near the pointer is pulled along with its movement.
  vec2 drag = u_mouseVel * 0.18 * reach;
  float dragLen = length(drag);
  if (dragLen > 150.0) drag *= 150.0 / dragLen;

  return p - vec2(dx, dy) - drag;
}

// ── Scanner defect ────────────────────────────────────────────────────────
// A band where the scanner grabbed the paper: the sensor sticks on a row, so
// the image turns into long vertical streaks, gets dragged along with the
// band's travel, and goes dark in the middle. A fading smear trails behind it,
// as long as it's moving. 's' is the already-warped sample position; 'm' returns
// how strongly the defect applies at 'p' (0–1), used to darken the colour.
vec2 scanDefect(vec2 p, vec2 s, out float m) {
  float t = u_time;
  float halfW = u_defectWidth * 0.5;

  // Wobbly edges: the grabbed strip isn't ruler-straight.
  float wobble = (noise(vec2(p.y / 160.0, t * 0.4)) - 0.5) * u_defectWidth * 0.6;
  float dx = p.x - u_defectX + wobble; // > 0 right of the band, < 0 left

  float core = 1.0 - smoothstep(halfW * 0.35, halfW, abs(dx));
  float trail = u_defectWidth * 1.5;
  float tailLeft = dx < 0.0 ? exp(dx / trail) : 0.0;
  float tailRight = dx > 0.0 ? exp(-dx / trail) : 0.0;
  float tail = 0.45 * (max(u_defectDir, 0.0) * tailLeft + max(-u_defectDir, 0.0) * tailRight);
  m = clamp(max(core, tail) * u_defectStrength, 0.0, 1.0);
  if (m < 0.001) return s;

  // Sensor stuck on a row that varies slowly across the band → streaks.
  float hold = u_imageSize.y * noise(vec2(p.x / 70.0, t * 0.15 + 9.0));
  s.y = mix(s.y, hold, m * 0.85);
  // Dragged along with the band's travel.
  s.x -= m * u_defectWidth * 0.35 * u_defectDir;
  return s;
}

// Where to sample the base image for screen point 'p' (image px), with the
// warp and defect applied. 'defect' returns the defect strength there.
vec2 scan(vec2 p, out float defect) {
  defect = 0.0;
  vec2 s = u_warpOn ? scanWarp(p) : p;
  if (u_defectOn) s = scanDefect(p, s, defect);
  return s;
}

// Darken the defect's core, with fine vertical streak texture.
vec3 scanShade(vec3 c, vec2 p, float defect) {
  if (defect <= 0.0) return c;
  float streaks = 0.8 + 0.2 * noise(vec2(p.x / 2.5, p.y / 600.0));
  return c * mix(1.0, 0.3 * streaks, defect * 0.8);
}

vec3 sampleAt(vec2 imagePx) {
  return texture2D(u_image, imagePx / u_imageSize).rgb;
}

void main() {
  // Screen position in device px, y down.
  vec2 q = vec2(v_uv.x, 1.0 - v_uv.y) * u_canvasSize;

  // Layers 1–2 cover the image [0, size]; layer 3 covers [shift, size + shift].
  // Their overlap [shift, size] is cover-fitted to the canvas, centred.
  vec2 overlapSize = u_imageSize - u_shift;
  vec2 p = vec2(u_shift) + overlapSize * 0.5 + (q - u_canvasSize * 0.5) / u_scale;

  float defect;
  vec2 s = scan(p, defect);
  vec3 original = scanShade(sampleAt(s), p, defect);
  vec3 c = u_vibranceOn ? vibrance(original) : original;

  if (u_thresholdOn) {
    vec3 layer = vec3(step(u_threshold, luma(original)));
    c = mix(c, layer, u_thresholdOpacity);
  }

  if (u_gradientOn) {
    vec2 p3 = p - u_shift;
    float defect3;
    vec3 shifted = scanShade(sampleAt(scan(p3, defect3)), p3, defect3);
    vec3 layer = mix(u_gradientFrom, u_gradientTo, luma(shifted));
    c = mix(c, layer, u_gradientOpacity);
  }

  if (u_scribbleOpacity > 0.0) {
    // On top of the filtered layers, so they keep their colour, but sampled
    // where the warp and defect moved this bit of paper (the image's
    // displacement s - p, converted to screen px), and shaded by the defect.
    vec2 uv = (q + (s - p) * u_scale - u_scribbleOrigin) / u_scribbleSize;
    if (uv.x >= 0.0 && uv.y >= 0.0 && uv.x <= 1.0 && uv.y <= 1.0) {
      float a = texture2D(u_scribbles, uv).a * u_scribbleOpacity;
      c = mix(c, scanShade(u_scribbleColor, p, defect), a);
    }
  }

  if (u_wash > 0.0) {
    // Contrast: stretch tones around mid-grey.
    float g = clamp((luma(c) - 0.5) * u_washContrast + 0.5, 0.0, 1.0);
    // Vignette: 0 in the middle → 1 at the edges, weighted towards the sides.
    vec2 fromCentre = (q / u_canvasSize - 0.5) * vec2(1.0, 0.7);
    float edge = smoothstep(0.15, 0.6, length(fromCentre)) * u_washVignette;
    float ink = mix(u_washInk, u_washInkEdge, edge);
    float paper = 1.0 - u_washPaperEdge * edge;
    vec3 washed = vec3(paper * (1.0 - (1.0 - g) * ink));
    c = mix(c, washed, u_wash);
  }

  gl_FragColor = vec4(c, 1.0);
}
`

/**
 * Cover-fit the three layers' overlap to the canvas. The overlap shrinks as
 * the shift grows, which changes the scale, which changes how many image px
 * the on-screen shift is — so solve for both together.
 * All lengths in device px except the returned `shift` (image px).
 */
export function fitOverlap(
  imageW: number,
  imageH: number,
  canvasW: number,
  canvasH: number,
  shiftDevicePx: number,
): { scale: number; shift: number } {
  // Width fills the canvas: scale = canvasW / (imageW - shift), and
  // shift = shiftDevicePx / scale  ⇒  shift = shiftDevicePx·imageW / (canvasW + shiftDevicePx)
  let shift = (shiftDevicePx * imageW) / (canvasW + shiftDevicePx)
  let scale = canvasW / (imageW - shift)
  if (scale * (imageH - shift) < canvasH) {
    // Not tall enough: height fills the canvas instead.
    shift = (shiftDevicePx * imageH) / (canvasH + shiftDevicePx)
    scale = canvasH / (imageH - shift)
  }
  return { scale, shift }
}
