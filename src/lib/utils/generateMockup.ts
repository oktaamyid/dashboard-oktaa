export type MockupPreset = "none" | "browser" | "laptop" | "phone";

interface Point {
  x: number;
  y: number;
}

interface TemplateConfig {
  src: string;
  quad: [Point, Point, Point, Point]; // [tl, tr, br, bl]
}

const CANVAS_WIDTH = 1920;
const CANVAS_HEIGHT = 1080;
const MESH_STEPS = 24;

const TEMPLATES: Record<Exclude<MockupPreset, "none">, TemplateConfig> = {
  browser: {
    src: "/mockups/browser.png",
    quad: [
      { x: 500, y: 230 },
      { x: 1529, y: 130 },
      { x: 1417, y: 976 },
      { x: 379, y: 910 },
    ],
  },
  laptop: {
    src: "/mockups/laptop.png",
    quad: [
      { x: 422, y: 266 },
      { x: 1104, y: -3 },
      { x: 1081, y: 480 },
      { x: 437, y: 771 },
    ],
  },
  phone: {
    src: "/mockups/phone.png",
    quad: [
      { x: 933, y: 22 },
      { x: 1346, y: 119 },
      { x: 970, y: 1028 },
      { x: 538, y: 947 },
    ],
  },
};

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

function expandTriangle(
  p0: Point,
  p1: Point,
  p2: Point,
  amount = 0.45
): [Point, Point, Point] {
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
  const destWidth =
    (Math.hypot(tr.x - tl.x, tr.y - tl.y) + Math.hypot(br.x - bl.x, br.y - bl.y)) / 2;
  const destHeight =
    (Math.hypot(bl.x - tl.x, bl.y - tl.y) + Math.hypot(br.x - tr.x, br.y - tr.y)) / 2;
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

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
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
 * Generates a photorealistic transparent 1920x1080 PNG mockup file by warping
 * the uploaded screenshot behind a real device cutout template.
 * Returns the original File unchanged when preset is "none".
 */
export async function generateMockupFile(
  file: File,
  preset: MockupPreset
): Promise<File> {
  if (preset === "none") {
    return file;
  }

  const template = TEMPLATES[preset];
  const [screenshotImg, templateImg] = await Promise.all([
    loadImageFromFile(file),
    loadImage(template.src),
  ]);

  const canvas = document.createElement("canvas");
  canvas.width = CANVAS_WIDTH;
  canvas.height = CANVAS_HEIGHT;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return file;
  }

  ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  const [tl, tr, br, bl] = template.quad;

  // Draw warped screenshot clipped inside the screen quad (underneath the bezel)
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(tl.x, tl.y);
  ctx.lineTo(tr.x, tr.y);
  ctx.lineTo(br.x, br.y);
  ctx.lineTo(bl.x, bl.y);
  ctx.closePath();
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.clip();
  drawPerspectiveImage(ctx, screenshotImg, tl, tr, br, bl);
  ctx.restore();

  // Composite the photorealistic device frame & notch on top
  ctx.drawImage(templateImg, 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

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
