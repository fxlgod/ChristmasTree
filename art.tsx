import { useEffect, useRef } from "react";
import QR from "qrcode";
export const themes = ["经典绿", "冰雪白", "梦幻粉", "星空蓝"];
import { extras, messages } from "./gifts";
export const kinds = messages.map((row) => row[0]);
export const invite =
  "来给我的圣诞树挂上一份祝福吧！平安夜，我会亲手拆开每一份来自你们的惊喜。";
export type Tree = {
  revision: number;
  design?: Design;
  id: string;
  name: string;
  motto: string;
  theme: number;
  mine: boolean;
  items: {
    id: string;
    kind: number;
    reported?: number;
    known?: number;
    blocked?: string | null;
  }[];
};
const icons = [
  '<path fill="url(#g)" d="M32 5 40 22 59 25 45 39 49 58 32 49 15 58 19 39 5 25 24 22Z"/><path fill="#fff6b3" stroke="none" d="M32 8V34L8 26 25 24Z"/>',
  '<circle cx="32" cy="51" r="7" fill="#da7623"/><path fill="url(#g)" d="M9 49 Q17 42 16 30C16 6 48 6 48 30Q47 42 55 49Z"/><path stroke="#be2328" stroke-width="5" d="M16 41H48"/>',
  '<circle cx="32" cy="35" r="23" fill="url(#r)"/><path fill="none" stroke-width="4" d="m11 30 10 8 11-8 11 8 10-8"/><ellipse cx="23" cy="22" rx="5" ry="3" fill="white"/>',
  '<g stroke="#abf7ff" stroke-width="5" stroke-linecap="round">' +
    [0, 60, 120, 180, 240, 300]
      .map(
        (a) =>
          '<path transform="rotate(' +
          a +
          ' 32 32)" d="M32 32V7 M24 12L32 20 40 12" fill="none"/>',
      )
      .join("") +
    "</g>",
  '<g transform="rotate(-35 32 32)"><path fill="url(#r)" d="M21 32 5 19V45ZM43 32 59 19V45Z"/><circle cx="32" cy="32" r="15" fill="#fff"/><path stroke="#eb3949" stroke-width="6" d="M26 21V43M37 21V43"/></g>',
  '<path fill="url(#r)" d="M9 23H55V55H9Z"/><path fill="url(#g)" d="M27 23H37V55H27ZM32 23C2 22 20-4 32 23C44-4 62 22 32 23Z"/><path stroke-width="4" d="M9 31H55"/>',
];
export const ornaments = icons
  .concat(extras)
  .map(
    (x) =>
      "data:image/svg+xml;charset=utf-8," +
      encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 64 64"><defs><radialGradient id="g" cx=".35" cy=".3" r=".75"><stop stop-color="#ffffab"/><stop offset="1" stop-color="#ef910a"/></radialGradient><radialGradient id="r" cx=".35" cy=".3" r=".75"><stop stop-color="#ff8274"/><stop offset="1" stop-color="#bc0729"/></radialGradient></defs><g stroke="#fff2b6" stroke-width="2" stroke-linejoin="round"><circle cx="32" cy="9" r="4" fill="#e7ad44"/>' +
          x +
          "</g></svg>",
      ),
  );
export const slots = [
  [49, 42],
  [32, 59],
  [67, 56],
  [48, 73],
  [58, 29],
  [21, 72],
  [78, 74],
  [40, 30],
  [54, 57],
  [32, 44],
  [66, 43],
  [18, 60],
  [82, 62],
  [34, 76],
  [62, 75],
];
async function load(src: string) {
  const img = new Image();
  img.src = src;
  await img.decode();
  return img;
}
const pine = load("./tree.webp");
const trees = new Map<number, HTMLCanvasElement>();
async function paint(theme: number) {
  const image = await pine;
  if (trees.has(theme)) return trees.get(theme)!;
  const c = document.createElement("canvas");
  c.width = image.width;
  c.height = image.height;
  const ctx = c.getContext("2d")!;
  ctx.drawImage(image, 0, 0);
  if (theme) {
    const pixels = ctx.getImageData(0, 0, c.width, c.height),
      d = pixels.data;
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i],
        g = d[i + 1],
        b = d[i + 2];
      if (!d[i + 3] || r > g * 1.35 || g < b || g - b < 5) continue;
      const l = (r + g) / 2;
      const palette =
        theme === 1
          ? [l * 1.2 + 65, l * 1.14 + 79, l + 104]
          : theme === 2
            ? [l * 1.28 + 72, l + 12, l * 1.12 + 50]
            : [l * 0.65, l * 1.13, l * 1.45 + 45];
      const a = Math.min(1, (g - b) / 25, (g * 1.35 - r) / 25);
      for (let j = 0; j < 3; j++) d[i + j] += (palette[j] - d[i + j]) * a;
    }
    ctx.putImageData(pixels, 0, 0);
  }
  trees.set(theme, c);
  return c;
}
export function Pine({ theme }: { theme: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let active = true;
    paint(theme).then((c) => {
      if (active) {
        const el = ref.current!;
        el.width = c.width;
        el.height = c.height;
        el.getContext("2d")!.drawImage(c, 0, 0);
      }
    });
    return () => {
      active = false;
    };
  }, [theme]);
  return <canvas ref={ref} role="img" aria-label={themes[theme] + "圣诞树"} />;
}
export async function poster(
  tree: Tree,
  url: string,
  style: number,
  page: number,
  photos = false,
) {
  const [sky, fir, ...gifts] = await Promise.all([
    load(background(tree.design?.scene ?? 0)),
    tree.design ? renderTree(tree.design, photos) : paint(tree.theme),
    ...tree.items
      .slice(page * 15, page * 15 + 15)
      .map((p) => load(ornaments[p.kind])),
  ]);
  await document.fonts.load('60px "Great Vibes"');
  const canvas = document.createElement("canvas");
  canvas.width = 1440;
  canvas.height = 2160;
  const c = canvas.getContext("2d")!;
  c.fillStyle = ["#06183a", "#621834", "#104640"][style];
  c.fillRect(0, 0, 1440, 2160);
  c.globalAlpha = style ? 0.38 : 1;
  c.drawImage(
    sky,
    [2, 3].includes(tree.design?.scene ?? 0) ? -130 : -720,
    0,
    2880,
    1670,
  );
  const shade = c.createLinearGradient(0, 0, 0, 650);
  shade.addColorStop(0, "#031431ec");
  shade.addColorStop(1, "#03143100");
  c.fillStyle = shade;
  c.fillRect(0, 0, 1440, 650);
  c.globalAlpha = 1;
  c.fillStyle = "#fff6df";
  for (let i = 0; i < 165; i++) {
    c.beginPath();
    c.arc(Math.random() * 1440, Math.random() * 1510, Math.random() * 4, 0, 7);
    c.fill();
  }
  const line = (
    s: string,
    y: number,
    font: string,
    color = "#fff2cd",
    x = 720,
    w = 1260,
  ) => {
    c.textAlign = "center";
    c.font = font;
    c.fillStyle = color;
    c.fillText(s, x, y, w);
  };
  line("Merry Christmas", 175, '116px "Great Vibes"');
  line(tree.name + " 的圣诞树", 320, "bold 94px serif");
  c.drawImage(fir, 240, 395, 960, 1200);
  tree.items
    .slice(page * 15, page * 15 + 15)
    .forEach(({ kind }, i) =>
      c.drawImage(
        gifts[i],
        240 + slots[i][0] * 9.6 - 62,
        395 + slots[i][1] * 12 - 62,
        124,
        124,
      ),
    );
  c.fillStyle = "#fff8e9";
  c.fillRect(0, 1630, 1440, 530);
  const ink = ["#132c52", "#842443", "#105044"][style];
  line("圣诞不失约", 1760, "bold 66px serif", ink, 542);
  [invite.slice(0, 15), invite.slice(15, 28), invite.slice(28)].forEach(
    (s, i) => line(s, 1860 + i * 72, "46px sans-serif", ink, 542, 910),
  );
  const qr = await QR.toCanvas(url, {
    width: 360,
    margin: 4,
    errorCorrectionLevel: "M",
    color: { dark: ink },
  });
  c.drawImage(qr, 1010, 1710);
  c.strokeStyle = "#eab96e";
  c.lineWidth = 4;
  c.strokeRect(32, 32, 1376, 2096);
  return canvas.toDataURL("image/png");
}
export function Snow() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = ref.current!,
      c = el.getContext("2d")!,
      media = matchMedia("(prefers-reduced-motion: reduce)");
    const flakes = Array.from({ length: innerWidth > 800 ? 155 : 66 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: Math.random() ** 3 * 2.6 + 0.55,
    }));
    let frame = 0,
      last = 0;
    function draw(t: number) {
      if (t - last > 32 || !t) {
        last = t;
        if (el.width !== innerWidth || el.height !== innerHeight) {
          el.width = innerWidth;
          el.height = innerHeight;
        }
        c.clearRect(0, 0, el.width, el.height);
        flakes.forEach(({ x, y, r }) => {
          c.beginPath();
          c.fillStyle = "rgba(255,255,255," + (0.32 + x * 0.55) + ")";
          c.arc(
            x * el.width + 13 * Math.sin(t / 2600 + y * 16),
            (y * el.height + t * (r + 1) * 0.012) % el.height,
            r,
            0,
            7,
          );
          c.fill();
        });
      }
      if (!media.matches) frame = requestAnimationFrame(draw);
    }
    function reset() {
      cancelAnimationFrame(frame);
      draw(0);
    }
    reset();
    media.addListener(reset);
    return () => {
      cancelAnimationFrame(frame);
      media.removeListener(reset);
    };
  }, []);
  return <canvas className="snow" ref={ref} />;
}
export function chimes() {
  const ctx = new AudioContext();
  let i = 0;
  const tune = [
    4, 4, 4, -1, 4, 4, 4, -1, 4, 7, 0, 2, 4, -1, -1, -1, 5, 5, 5, 5, 5, 4, 4, 4,
    4, 2, 2, 4, 2, -1, 7, -1,
  ];
  function note() {
    const n = tune[i++ % tune.length];
    if (n < 0) return;
    for (const harmonic of [1, 2, 3]) {
      const osc = ctx.createOscillator(),
        gain = ctx.createGain(),
        t = ctx.currentTime;
      osc.frequency.value = 392 * Math.pow(2, n / 12) * harmonic;
      gain.gain.setValueAtTime(0.055 / harmonic, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.6 / harmonic);
      osc.connect(gain).connect(ctx.destination);
      osc.start();
      osc.stop(t + 1.7);
    }
  }
  note();
  const timer = setInterval(note, 395);
  return () => {
    clearInterval(timer);
    void ctx.close();
  };
}

export const scenes = [
  "雪夜小镇",
  "冬日海边",
  "壁炉小屋",
  "林间木屋",
  "极光雪原",
];
export const background = (i: number) =>
  i ? "./scene" + (i - 1) + ".webp" : "./night.webp";
export type Piece = {
  kind: number;
  x: number;
  y: number;
  size: number;
  hue: number;
  frame: number;
  photo?: string;
};
export type Design = {
  scene: number;
  theme: number;
  colors: string[];
  top: number;
  base: number;
  light: string;
  power: number;
  pattern: number;
  blink: number;
  parts: Piece[];
};
export function initial(theme: number): Design {
  return {
    scene: 0,
    theme,
    colors: ["#8ad9ec", "#e88ac2", "#7753ca"],
    top: 0,
    base: 1,
    light: "#ffd063",
    power: 82,
    pattern: 0,
    blink: 1,
    parts: [
      [24, 50, 27],
      [2, 38, 36],
      [1, 60, 38],
      [3, 47, 49],
      [24, 21, 52],
      [2, 68, 49],
      [16, 39, 65],
      [1, 75, 64],
      [2, 25, 77],
      [24, 61, 76],
      [3, 82, 79],
      [0, 49, 84],
    ].map(([kind, x, y]) => ({
      kind,
      x,
      y,
      hue: 0,
      size: kind === 24 ? 16 : 10,
      frame: 0,
    })),
  };
}
let blank: Promise<HTMLImageElement> | undefined;
let cached: { key: string; canvas: HTMLCanvasElement } | undefined;
async function foliage(d: Design) {
  const key = d.theme + ":" + d.colors.join("");
  if (cached?.key === key) return cached.canvas;
  const image = await (blank ??= load("./scene4.webp"));
  const canvas = document.createElement("canvas");
  canvas.width = 960;
  canvas.height = 1200;
  const c = canvas.getContext("2d")!;
  c.drawImage(image, 45, 92, 870, 1065);
  if (d.theme) {
    const colors =
      d.theme < 4
        ? Array(3).fill(["", "#def6ff", "#ff89b2", "#5296ff"][d.theme])
        : d.theme === 4
          ? Array(3).fill(d.colors[0])
          : d.colors;
    const rgb = colors.map((s: string) =>
      [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16)),
    );
    const px = c.getImageData(0, 0, 960, 1050),
      a = px.data;
    for (let i = 0; i < a.length; i += 4) {
      if (!a[i + 3]) continue;
      const lum = a[i] * 0.3 + a[i + 1] * 0.6 + a[i + 2] * 0.1,
        t = Math.min(
          1.999,
          Math.max(
            0,
            (i / 3840 - 100) / 450 + 0.18 * Math.sin(((i / 4) % 960) / 160),
          ),
        ),
        k = Math.floor(t);
      for (let j = 0; j < 3; j++) {
        const col = rgb[k][j] * (1 - t + k) + rgb[k + 1][j] * (t - k);
        a[i + j] =
          lum * 0.23 + col * (0.18 + lum / 163) + Math.max(0, lum - 145) * 1.32;
      }
    }
    c.putImageData(px, 0, 0);
  }
  cached = { key, canvas };
  return canvas;
}
const images = new Map<number, Promise<HTMLImageElement>>();
function icon(i: number) {
  if (!images.has(i)) images.set(i, load(ornaments[i]));
  return images.get(i)!;
}
export function bulbs(d: Design) {
  return Array.from({ length: 5 }, (_, r) => {
    const n = 7 + 3 * r;
    return Array.from({ length: n }, (_, i) => {
      const t = i / (n - 1);
      return [
        50 + (t - 0.5) * (22 + r * 13),
        21 +
          r * 13 +
          (d.pattern === 0
            ? 5 * Math.sin(Math.PI * t)
            : d.pattern === 1
              ? 9 * t
              : 3 * Math.sin(4 * Math.PI * t)),
      ];
    });
  });
}
function picture(
  c: CanvasRenderingContext2D,
  img: HTMLImageElement,
  f: number,
  s: number,
) {
  c.save();
  c.scale(s / 100, s / 100);
  c.beginPath();
  if (f === 1) c.arc(0, 0, 46, 0, 7);
  else if (f === 2 || f === 3) {
    const n = f === 2 ? 5 : 12;
    for (let i = 0; i < n * 2; i++) {
      const a = (i * Math.PI) / n - Math.PI / 2,
        r = i % 2 ? (f === 2 ? 31 : 36) : 48;
      c.lineTo(r * Math.cos(a), r * Math.sin(a));
    }
    c.closePath();
  } else c.rect(-44, -44, 88, f === 0 ? 80 : 88);
  c.shadowColor = "#271329";
  c.shadowBlur = 10;
  c.strokeStyle = f === 4 ? "#c92942" : f === 0 ? "#fffaf2" : "#ffda80";
  c.lineWidth = 10;
  c.stroke();
  c.shadowBlur = 0;
  if (f === 0) {
    c.fillStyle = "#fffaf2";
    c.fillRect(-49, 35, 98, 14);
  }
  if (f === 4) {
    c.setLineDash([4, 4]);
    c.strokeStyle = "#fff";
    c.lineWidth = 3;
    c.stroke();
  }
  c.clip();
  c.drawImage(img, -50, -50, 100, 100);
  c.restore();
}
export async function renderTree(d: Design, photos = true) {
  const canvas = document.createElement("canvas");
  canvas.width = 960;
  canvas.height = 1200;
  const c = canvas.getContext("2d")!;
  c.drawImage(await foliage(d), 0, 0);
  const parts = d.parts.filter((p) => photos || !p.photo);
  const stamp = (kind: number, x: number, y: number, size: number) =>
    parts.push({ kind, x, y, size, hue: 0, frame: 0 });
  if (d.top < 4) stamp([0, 24, 3, 18][d.top], 50, 9, 22);
  if (d.base) {
    stamp(5, 28, 90, 21);
    stamp([0, 5, 17, 8][d.base], 69, 89, 25);
    stamp(5, 48, 93, 17);
  }
  c.globalAlpha = d.power / 100;
  c.strokeStyle = "#a96b21";
  c.lineWidth = 3;
  for (const row of bulbs(d)) {
    c.beginPath();
    row.forEach(([x, y]) => c.lineTo(x * 9.6, y * 12));
    c.stroke();
    for (const [x, y] of row) {
      const a = x * 9.6,
        b = y * 12,
        g = c.createRadialGradient(a, b, 0, a, b, 32);
      g.addColorStop(0, "#ffffff");
      g.addColorStop(0.2, d.light);
      g.addColorStop(1, d.light + "00");
      c.fillStyle = g;
      c.fillRect(a - 32, b - 32, 64, 64);
      c.fillStyle = "#ffffda";
      c.beginPath();
      c.arc(a, b, 5, 0, 7);
      c.fill();
    }
  }
  c.globalAlpha = 1;
  const imgs = await Promise.all(
    parts.map((p) => (p.photo ? load(p.photo) : icon(p.kind))),
  );
  parts.forEach((p, i) => {
    c.save();
    c.translate(p.x * 9.6, p.y * 12);
    const s = p.size * 9.6;
    if (p.photo) picture(c, imgs[i], p.frame, s);
    else {
      c.shadowColor = "#24150799";
      c.shadowBlur = 9;
      c.shadowOffsetY = 5;
      if (p.hue) {
        const tmp = document.createElement("canvas");
        tmp.width = tmp.height = 192;
        const ctx = tmp.getContext("2d")!;
        ctx.drawImage(imgs[i], 0, 0, 192, 192);
        const pixels = ctx.getImageData(0, 0, 192, 192),
          q = pixels.data;
        const a = (p.hue * Math.PI) / 180,
          cs = Math.cos(a),
          sn = Math.sin(a) / Math.sqrt(3);
        for (let j = 0; j < q.length; j += 4) {
          const r = q[j],
            g = q[j + 1],
            b = q[j + 2],
            l = ((r + g + b) / 3) * (1 - cs);
          q[j] = l + cs * r + sn * (b - g);
          q[j + 1] = l + cs * g + sn * (r - b);
          q[j + 2] = l + cs * b + sn * (g - r);
        }
        ctx.putImageData(pixels, 0, 0);
        c.drawImage(tmp, -s / 2, -s / 2, s, s);
      } else c.drawImage(imgs[i], -s / 2, -s / 2, s, s);
    }
    c.restore();
  });
  return canvas;
}
export function Styled({ design: d }: { design: Design }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let live = true;
    const frame = requestAnimationFrame(() => {
      renderTree(d).then((c) => {
        if (live) {
          const el = ref.current!;
          el.width = 960;
          el.height = 1200;
          el.getContext("2d")!.drawImage(c, 0, 0);
        }
      });
    });
    return () => {
      live = false;
      cancelAnimationFrame(frame);
    };
  }, [d]);
  return (
    <>
      <canvas ref={ref} width="960" height="1200" aria-label="定制圣诞树" />
      {d.blink > 0 && d.power > 0 && (
        <div className="bulbs" style={{ opacity: d.power / 100 }}>
          {bulbs(d)
            .flat()
            .filter((_, i) => i % 3 === 0)
            .map(([x, y], i) => (
              <b
                key={i}
                style={{
                  left: x + "%",
                  top: y + "%",
                  background: d.light,
                  color: d.light,
                  animationDelay: -(d.blink === 1 ? i * 1.37 : i * 0.16) + "s",
                }}
              />
            ))}
        </div>
      )}
    </>
  );
}
