export type MockupPreset = "none" | "browser" | "laptop" | "phone";

interface Point {
  x: number;
  y: number;
}

const CANVAS_WIDTH = 1600;
const CANVAS_HEIGHT = 1000;
const MESH_STEPS = 24;

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function bilerpPoint(
  tl: Point,
  tr: Point,
  br: Point,
  bl: Point,
  u: number,
  v: number
): Point {
  const topX = lerp(tl.x, tr.x, u);
  const topY = lerp(tl.y, tr.y, u);
  const botX = lerp(bl.x, br.x, u);
  const botY = lerp(bl.y, br.y, u);
  return {
    x: lerp(topX, botX, v),
    y: lerp(topY, botY, v),
  };
}

function expandTriangle(p0: Point, p1: Point, p2: Point, amount = 0.45): [Point, Point, Point] {
  const cx = (p0.x + p1.x + p2.x) / 3;
  const cy = (p0.y + p1.y + p2.y) / 3;
  const expand = (p: Point): Point => {
    const dx = p.x - cx;
    const dy = p.y - cy;
    const len = Math.hypot(dx, dy) || 1;
    return { x: p.x + (dx / len) * amount, y: p.y + (dy / len) * amount };
  };
  return [expand(p0), expand(p1), expand(p2)];
}

/**
 * Draws a single textured triangle from source (u,v) coordinates onto destination (x,y)
 * using an affine transform.
 */
function drawTexturedTriangle(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  sx0: number,
  sy0: number,
  sx1: number,
  sy1: number,
  sx2: number,
  sy2: number,
  d0: Point,
  d1: Point,
  d2: Point
) {
  const denom = sx0 * (sy1 - sy2) - sy0 * (sx1 - sx2) + (sx1 * sy2 - sx2 * sy1);
  if (Math.abs(denom) < 1e-6) return;

  const a = (d0.x * (sy1 - sy2) - sy0 * (d1.x - d2.x) + (d1.x * sy2 - d2.x * sy1)) / denom;
  const b = (d0.y * (sy1 - sy2) - sy0 * (d1.y - d2.y) + (d1.y * sy2 - d2.y * sy1)) / denom;
  const c = (sx0 * (d1.x - d2.x) - d0.x * (sx1 - sx2) + (sx1 * d2.x - sx2 * d1.x)) / denom;
  const d = (sx0 * (d1.y - d2.y) - d0.y * (sx1 - sx2) + (sx1 * d2.y - sx2 * d1.y)) / denom;
  const e =
    (sx0 * (sy1 * d2.x - sy2 * d1.x) -
      sy0 * (sx1 * d2.x - sx2 * d1.x) +
      d0.x * (sx1 * sy2 - sx2 * sy1)) /
    denom;
  const f =
    (sx0 * (sy1 * d2.y - sy2 * d1.y) -
      sy0 * (sx1 * d2.y - sx2 * d1.y) +
      d0.y * (sx1 * sy2 - sx2 * sy1)) /
    denom;

  const [e0, e1, e2] = expandTriangle(d0, d1, d2);

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(e0.x, e0.y);
  ctx.lineTo(e1.x, e1.y);
  ctx.lineTo(e2.x, e2.y);
  ctx.closePath();
  ctx.clip();
  ctx.transform(a, b, c, d, e, f);
  ctx.drawImage(img, 0, 0);
  ctx.restore();
}

/**
 * Warps a source image (cropped from top-center to match target aspect ratio)
 * onto an arbitrary quadrilateral defined by [tl, tr, br, bl].
 */
function drawPerspectiveImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  tl: Point,
  tr: Point,
  br: Point,
  bl: Point
) {
  const destWidth = (Math.hypot(tr.x - tl.x, tr.y - tl.y) + Math.hypot(br.x - bl.x, br.y - bl.y)) / 2;
  const destHeight = (Math.hypot(bl.x - tl.x, bl.y - tl.y) + Math.hypot(br.x - tr.x, br.y - tr.y)) / 2;
  const targetRatio = destWidth / destHeight;
  const imgRatio = img.naturalWidth / img.naturalHeight;

  let sx = 0;
  let sy = 0;
  let sw = img.naturalWidth;
  let sh = img.naturalHeight;

  if (imgRatio > targetRatio) {
    // Source is wider: crop left/right evenly
    sw = img.naturalHeight * targetRatio;
    sx = (img.naturalWidth - sw) / 2;
  } else {
    // Source is taller: keep top (hero/navbar) visible
    sh = img.naturalWidth / targetRatio;
    sy = 0;
  }

  for (let iy = 0; iy < MESH_STEPS; iy++) {
    const v0 = iy / MESH_STEPS;
    const v1 = (iy + 1) / MESH_STEPS;
    const imgY0 = sy + v0 * sh;
    const imgY1 = sy + v1 * sh;

    for (let ix = 0; ix < MESH_STEPS; ix++) {
      const u0 = ix / MESH_STEPS;
      const u1 = (ix + 1) / MESH_STEPS;
      const imgX0 = sx + u0 * sw;
      const imgX1 = sx + u1 * sw;

      const p00 = bilerpPoint(tl, tr, br, bl, u0, v0);
      const p10 = bilerpPoint(tl, tr, br, bl, u1, v0);
      const p11 = bilerpPoint(tl, tr, br, bl, u1, v1);
      const p01 = bilerpPoint(tl, tr, br, bl, u0, v1);

      drawTexturedTriangle(ctx, img, imgX0, imgY0, imgX1, imgY0, imgX1, imgY1, p00, p10, p11);
      drawTexturedTriangle(ctx, img, imgX0, imgY0, imgX1, imgY1, imgX0, imgY1, p00, p11, p01);
    }
  }
}

function traceRoundedQuad(
  ctx: CanvasRenderingContext2D,
  tl: Point,
  tr: Point,
  br: Point,
  bl: Point,
  radius: number
) {
  const pts = [tl, tr, br, bl];
  ctx.beginPath();
  for (let i = 0; i < 4; i++) {
    const prev = pts[(i + 3) % 4];
    const curr = pts[i];
    const next = pts[(i + 1) % 4];

    const vPrevX = prev.x - curr.x;
    const vPrevY = prev.y - curr.y;
    const lenPrev = Math.hypot(vPrevX, vPrevY) || 1;
    const rPrev = Math.min(radius, lenPrev / 3);

    const vNextX = next.x - curr.x;
    const vNextY = next.y - curr.y;
    const lenNext = Math.hypot(vNextX, vNextY) || 1;
    const rNext = Math.min(radius, lenNext / 3);

    const startX = curr.x + (vPrevX / lenPrev) * rPrev;
    const startY = curr.y + (vPrevY / lenPrev) * rPrev;
    const endX = curr.x + (vNextX / lenNext) * rNext;
    const endY = curr.y + (vNextY / lenNext) * rNext;

    if (i === 0) {
      ctx.moveTo(startX, startY);
    } else {
      ctx.lineTo(startX, startY);
    }
    ctx.quadraticCurveTo(curr.x, curr.y, endX, endY);
  }
  ctx.closePath();
}

function fillQuad(ctx: CanvasRenderingContext2D, pts: Point[], fillStyle: string | CanvasGradient) {
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) {
    ctx.lineTo(pts[i].x, pts[i].y);
  }
  ctx.closePath();
  ctx.fillStyle = fillStyle;
  ctx.fill();
}

function renderBrowserMockup(ctx: CanvasRenderingContext2D, img: HTMLImageElement) {
  const frameTL: Point = { x: 240, y: 120 };
  const frameTR: Point = { x: 1365, y: 60 };
  const frameBR: Point = { x: 1320, y: 920 };
  const frameBL: Point = { x: 270, y: 865 };

  // Drop shadow
  ctx.save();
  ctx.shadowColor = "rgba(0, 0, 0, 0.42)";
  ctx.shadowBlur = 48;
  ctx.shadowOffsetX = -10;
  ctx.shadowOffsetY = 26;
  traceRoundedQuad(ctx, frameTL, frameTR, frameBR, frameBL, 22);
  ctx.fillStyle = "#1c1e22";
  ctx.fill();
  ctx.restore();

  // Outer bezel gradient
  const bezelGrad = ctx.createLinearGradient(frameTL.x, frameTL.y, frameBR.x, frameBR.y);
  bezelGrad.addColorStop(0, "#2c2f36");
  bezelGrad.addColorStop(1, "#181a1e");
  traceRoundedQuad(ctx, frameTL, frameTR, frameBR, frameBL, 22);
  ctx.fillStyle = bezelGrad;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
  ctx.stroke();

  // Traffic lights & address bar on top bar
  const dotY0 = bilerpPoint(frameTL, frameTR, frameBR, frameBL, 0.032, 0.028);
  const dotY1 = bilerpPoint(frameTL, frameTR, frameBR, frameBL, 0.052, 0.028);
  const dotY2 = bilerpPoint(frameTL, frameTR, frameBR, frameBL, 0.072, 0.028);
  const dotColors = ["#ff5f56", "#ffbd2e", "#27c93f"];
  [dotY0, dotY1, dotY2].forEach((pt, idx) => {
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 6.5, 0, Math.PI * 2);
    ctx.fillStyle = dotColors[idx];
    ctx.fill();
  });

  // Address bar pill
  const barTL = bilerpPoint(frameTL, frameTR, frameBR, frameBL, 0.34, 0.016);
  const barTR = bilerpPoint(frameTL, frameTR, frameBR, frameBL, 0.72, 0.016);
  const barBR = bilerpPoint(frameTL, frameTR, frameBR, frameBL, 0.72, 0.042);
  const barBL = bilerpPoint(frameTL, frameTR, frameBR, frameBL, 0.34, 0.042);
  traceRoundedQuad(ctx, barTL, barTR, barBR, barBL, 8);
  ctx.fillStyle = "rgba(255, 255, 255, 0.08)";
  ctx.fill();

  // Screen viewport quad
  const scrTL = bilerpPoint(frameTL, frameTR, frameBR, frameBL, 0.008, 0.058);
  const scrTR = bilerpPoint(frameTL, frameTR, frameBR, frameBL, 0.992, 0.058);
  const scrBR = bilerpPoint(frameTL, frameTR, frameBR, frameBL, 0.992, 0.988);
  const scrBL = bilerpPoint(frameTL, frameTR, frameBR, frameBL, 0.008, 0.988);

  ctx.save();
  traceRoundedQuad(ctx, scrTL, scrTR, scrBR, scrBL, 12);
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.clip();
  drawPerspectiveImage(ctx, img, scrTL, scrTR, scrBR, scrBL);
  ctx.restore();
}

function renderLaptopMockup(ctx: CanvasRenderingContext2D, img: HTMLImageElement) {
  // Soft shadow under base
  ctx.save();
  ctx.shadowColor = "rgba(0, 0, 0, 0.35)";
  ctx.shadowBlur = 42;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 22;
  fillQuad(
    ctx,
    [
      { x: 365, y: 655 },
      { x: 965, y: 500 },
      { x: 1280, y: 690 },
      { x: 675, y: 925 },
    ],
    "rgba(0,0,0,0.2)"
  );
  ctx.restore();

  // Lid outer silver frame
  const lidTL: Point = { x: 335, y: 150 };
  const lidTR: Point = { x: 960, y: 38 };
  const lidBR: Point = { x: 970, y: 495 };
  const lidBL: Point = { x: 358, y: 652 };

  const lidGrad = ctx.createLinearGradient(lidTL.x, lidTL.y, lidBR.x, lidBR.y);
  lidGrad.addColorStop(0, "#d7dade");
  lidGrad.addColorStop(1, "#9ea3ab");
  traceRoundedQuad(ctx, lidTL, lidTR, lidBR, lidBL, 18);
  ctx.fillStyle = lidGrad;
  ctx.fill();

  // Inner black screen bezel
  const bezTL = bilerpPoint(lidTL, lidTR, lidBR, lidBL, 0.014, 0.016);
  const bezTR = bilerpPoint(lidTL, lidTR, lidBR, lidBL, 0.988, 0.016);
  const bezBR = bilerpPoint(lidTL, lidTR, lidBR, lidBL, 0.988, 0.982);
  const bezBL = bilerpPoint(lidTL, lidTR, lidBR, lidBL, 0.014, 0.982);
  traceRoundedQuad(ctx, bezTL, bezTR, bezBR, bezBL, 12);
  ctx.fillStyle = "#111214";
  ctx.fill();

  // Screen quad
  const scrTL = bilerpPoint(bezTL, bezTR, bezBR, bezBL, 0.02, 0.036);
  const scrTR = bilerpPoint(bezTL, bezTR, bezBR, bezBL, 0.98, 0.036);
  const scrBR = bilerpPoint(bezTL, bezTR, bezBR, bezBL, 0.98, 0.96);
  const scrBL = bilerpPoint(bezTL, bezTR, bezBR, bezBL, 0.02, 0.96);

  ctx.save();
  traceRoundedQuad(ctx, scrTL, scrTR, scrBR, scrBL, 6);
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.clip();
  drawPerspectiveImage(ctx, img, scrTL, scrTR, scrBR, scrBL);
  ctx.restore();

  // Camera notch
  const notchTL = bilerpPoint(bezTL, bezTR, bezBR, bezBL, 0.45, 0.02);
  const notchTR = bilerpPoint(bezTL, bezTR, bezBR, bezBL, 0.55, 0.02);
  const notchBR = bilerpPoint(bezTL, bezTR, bezBR, bezBL, 0.55, 0.056);
  const notchBL = bilerpPoint(bezTL, bezTR, bezBR, bezBL, 0.45, 0.056);
  fillQuad(ctx, [notchTL, notchTR, notchBR, notchBL], "#111214");

  // Keyboard base deck
  const baseTL: Point = { x: 358, y: 652 };
  const baseTR: Point = { x: 970, y: 495 };
  const baseBR: Point = { x: 1295, y: 688 };
  const baseBL: Point = { x: 670, y: 925 };

  // 3D base side lip (thickness)
  const lipOffset = 18;
  fillQuad(
    ctx,
    [
      baseBL,
      baseBR,
      { x: baseBR.x - 4, y: baseBR.y + lipOffset },
      { x: baseBL.x, y: baseBL.y + lipOffset },
    ],
    "#8e939b"
  );
  fillQuad(
    ctx,
    [
      baseTL,
      baseBL,
      { x: baseBL.x, y: baseBL.y + lipOffset },
      { x: baseTL.x + 2, y: baseTL.y + lipOffset },
    ],
    "#a5aab2"
  );

  // Base top aluminum surface
  const baseGrad = ctx.createLinearGradient(baseTL.x, baseTL.y, baseBR.x, baseBR.y);
  baseGrad.addColorStop(0, "#cfd3d8");
  baseGrad.addColorStop(0.5, "#e2e5ea");
  baseGrad.addColorStop(1, "#bfc4cb");
  traceRoundedQuad(ctx, baseTL, baseTR, baseBR, baseBL, 16);
  ctx.fillStyle = baseGrad;
  ctx.fill();

  // Hinge strip
  const hingeTL = bilerpPoint(baseTL, baseTR, baseBR, baseBL, 0.08, 0.01);
  const hingeTR = bilerpPoint(baseTL, baseTR, baseBR, baseBL, 0.92, 0.01);
  const hingeBR = bilerpPoint(baseTL, baseTR, baseBR, baseBL, 0.92, 0.045);
  const hingeBL = bilerpPoint(baseTL, baseTR, baseBR, baseBL, 0.08, 0.045);
  fillQuad(ctx, [hingeTL, hingeTR, hingeBR, hingeBL], "#1a1b1e");

  // Keyboard well
  const kbTL = bilerpPoint(baseTL, baseTR, baseBR, baseBL, 0.1, 0.12);
  const kbTR = bilerpPoint(baseTL, baseTR, baseBR, baseBL, 0.9, 0.12);
  const kbBR = bilerpPoint(baseTL, baseTR, baseBR, baseBL, 0.9, 0.56);
  const kbBL = bilerpPoint(baseTL, baseTR, baseBR, baseBL, 0.1, 0.56);
  traceRoundedQuad(ctx, kbTL, kbTR, kbBR, kbBL, 6);
  ctx.fillStyle = "#222428";
  ctx.fill();

  // Subtle keycap grid lines
  ctx.strokeStyle = "rgba(255, 255, 255, 0.09)";
  ctx.lineWidth = 1.5;
  for (let r = 1; r < 6; r++) {
    const t = r / 6;
    const pL = bilerpPoint(kbTL, kbTR, kbBR, kbBL, 0, t);
    const pR = bilerpPoint(kbTL, kbTR, kbBR, kbBL, 1, t);
    ctx.beginPath();
    ctx.moveTo(pL.x, pL.y);
    ctx.lineTo(pR.x, pR.y);
    ctx.stroke();
  }
  for (let c = 1; c < 14; c++) {
    const t = c / 14;
    const pT = bilerpPoint(kbTL, kbTR, kbBR, kbBL, t, 0);
    const pB = bilerpPoint(kbTL, kbTR, kbBR, kbBL, t, 1);
    ctx.beginPath();
    ctx.moveTo(pT.x, pT.y);
    ctx.lineTo(pB.x, pB.y);
    ctx.stroke();
  }

  // Trackpad
  const tpTL = bilerpPoint(baseTL, baseTR, baseBR, baseBL, 0.32, 0.63);
  const tpTR = bilerpPoint(baseTL, baseTR, baseBR, baseBL, 0.68, 0.63);
  const tpBR = bilerpPoint(baseTL, baseTR, baseBR, baseBL, 0.68, 0.92);
  const tpBL = bilerpPoint(baseTL, baseTR, baseBR, baseBL, 0.32, 0.92);
  traceRoundedQuad(ctx, tpTL, tpTR, tpBR, tpBL, 8);
  ctx.fillStyle = "rgba(0, 0, 0, 0.07)";
  ctx.fill();
  ctx.strokeStyle = "rgba(0, 0, 0, 0.14)";
  ctx.lineWidth = 1.2;
  ctx.stroke();
}

function renderPhoneMockup(ctx: CanvasRenderingContext2D, img: HTMLImageElement) {
  const outerTL: Point = { x: 645, y: 65 };
  const outerTR: Point = { x: 1090, y: 120 };
  const outerBR: Point = { x: 940, y: 930 };
  const outerBL: Point = { x: 495, y: 850 };

  // 3D metallic side depth on right & bottom
  const depthX = 18;
  const depthY = 10;
  ctx.save();
  ctx.shadowColor = "rgba(0, 0, 0, 0.42)";
  ctx.shadowBlur = 44;
  ctx.shadowOffsetX = 16;
  ctx.shadowOffsetY = 24;
  traceRoundedQuad(
    ctx,
    { x: outerTL.x + depthX, y: outerTL.y + depthY },
    { x: outerTR.x + depthX, y: outerTR.y + depthY },
    { x: outerBR.x + depthX, y: outerBR.y + depthY },
    { x: outerBL.x + depthX, y: outerBL.y + depthY },
    44
  );
  ctx.fillStyle = "#1a281d";
  ctx.fill();
  ctx.restore();

  // Phone front body
  const bodyGrad = ctx.createLinearGradient(outerTL.x, outerTL.y, outerBR.x, outerBR.y);
  bodyGrad.addColorStop(0, "#2f4433");
  bodyGrad.addColorStop(1, "#162118");
  traceRoundedQuad(ctx, outerTL, outerTR, outerBR, outerBL, 44);
  ctx.fillStyle = bodyGrad;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = "rgba(255, 255, 255, 0.16)";
  ctx.stroke();

  // Inner black bezel
  const bezTL = bilerpPoint(outerTL, outerTR, outerBR, outerBL, 0.032, 0.018);
  const bezTR = bilerpPoint(outerTL, outerTR, outerBR, outerBL, 0.968, 0.018);
  const bezBR = bilerpPoint(outerTL, outerTR, outerBR, outerBL, 0.968, 0.982);
  const bezBL = bilerpPoint(outerTL, outerTR, outerBR, outerBL, 0.032, 0.982);
  traceRoundedQuad(ctx, bezTL, bezTR, bezBR, bezBL, 38);
  ctx.fillStyle = "#0b0c0d";
  ctx.fill();

  // Screen quad
  const scrTL = bilerpPoint(bezTL, bezTR, bezBR, bezBL, 0.035, 0.02);
  const scrTR = bilerpPoint(bezTL, bezTR, bezBR, bezBL, 0.965, 0.02);
  const scrBR = bilerpPoint(bezTL, bezTR, bezBR, bezBL, 0.965, 0.98);
  const scrBL = bilerpPoint(bezTL, bezTR, bezBR, bezBL, 0.035, 0.98);

  ctx.save();
  traceRoundedQuad(ctx, scrTL, scrTR, scrBR, scrBL, 32);
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.clip();
  drawPerspectiveImage(ctx, img, scrTL, scrTR, scrBR, scrBL);

  // Dynamic Island pill
  const islTL = bilerpPoint(scrTL, scrTR, scrBR, scrBL, 0.36, 0.022);
  const islTR = bilerpPoint(scrTL, scrTR, scrBR, scrBL, 0.64, 0.022);
  const islBR = bilerpPoint(scrTL, scrTR, scrBR, scrBL, 0.64, 0.052);
  const islBL = bilerpPoint(scrTL, scrTR, scrBR, scrBL, 0.36, 0.052);
  traceRoundedQuad(ctx, islTL, islTR, islBR, islBL, 10);
  ctx.fillStyle = "#0b0c0d";
  ctx.fill();
  ctx.restore();
}

function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = (err) => {
      URL.revokeObjectURL(url);
      reject(err);
    };
    img.src = url;
  });
}

/**
 * Generates a transparent 1600x1000 PNG mockup file from a raw screenshot File.
 * Returns the original File unchanged when preset is "none".
 */
export async function generateMockupFile(
  file: File,
  preset: MockupPreset
): Promise<File> {
  if (preset === "none") {
    return file;
  }

  const img = await loadImageFromFile(file);
  const canvas = document.createElement("canvas");
  canvas.width = CANVAS_WIDTH;
  canvas.height = CANVAS_HEIGHT;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return file;
  }

  ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  if (preset === "browser") {
    renderBrowserMockup(ctx, img);
  } else if (preset === "laptop") {
    renderLaptopMockup(ctx, img);
  } else if (preset === "phone") {
    renderPhoneMockup(ctx, img);
  }

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/png", 1)
  );
  if (!blob) {
    return file;
  }

  const baseName = file.name.replace(/\.[^/.]+$/, "");
  return new File([blob], `${baseName}-${preset}-mockup.png`, {
    type: "image/png",
  });
}
