import { useState, useRef, useEffect } from "react";
import { Undo2, RotateCcw, Trash2, Camera, Check } from "lucide-react";
import {
  type Tree,
  type Design,
  type Piece,
  scenes,
  Styled,
  background,
  themes,
  initial,
  ornaments,
  kinds,
  slots,
} from "./art";
const frames = ["拍立得", "圆形", "星形", "雪花", "贺卡"];
function Range({
  title,
  value,
  set,
  min = 0,
  max = 100,
}: {
  title: string;
  value: number;
  set: (n: number) => void;
  min?: number;
  max?: number;
}) {
  return (
    <label className="slider">
      {title}
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => set(+e.target.value)}
      />
      <small>{value}</small>
    </label>
  );
}
function Options({
  labels,
  value,
  set,
}: {
  labels: string[];
  value: number;
  set: (i: number) => void;
}) {
  return (
    <div className="options">
      {labels.map((s, i) => (
        <button key={s} aria-pressed={value === i} onClick={() => set(i)}>
          {s}
        </button>
      ))}
    </div>
  );
}
function Crop({ add }: { add: (s: string) => void }) {
  const [img, load] = useState<HTMLImageElement>(),
    [x, X] = useState(50),
    [y, Y] = useState(50),
    [zoom, Z] = useState(100),
    [msg, error] = useState("");
  const c = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (!img) return;
    const side = (Math.min(img.width, img.height) * 100) / zoom;
    const ctx = c.current!.getContext("2d")!;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, 256, 256);
    ctx.drawImage(
      img,
      ((img.width - side) * x) / 100,
      ((img.height - side) * y) / 100,
      side,
      side,
      0,
      0,
      256,
      256,
    );
  }, [img, x, y, zoom]);
  return (
    <div className="crop">
      <p>
        仅在本机裁剪。保存装扮后，所有拿到链接的人都能看到并保存树上的照片。请勿上传隐私照片或未经同意的他人照片。
      </p>
      <label className="file">
        <Camera size={18} />
        选择照片
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            e.target.value = "";
            error("");
            load(undefined);
            if (file.size > 5242880)
              return error("仅限 5 MB 内的 JPG、PNG 或 WebP");
            let url = "";
            try {
              const bytes = new Uint8Array(
                await file.slice(0, 12).arrayBuffer(),
              );
              const sig = String.fromCharCode(...bytes);
              const type = sig.startsWith("\xff\xd8\xff")
                ? "image/jpeg"
                : sig.startsWith("\x89PNG\r\n\x1a\n")
                  ? "image/png"
                  : sig.startsWith("RIFF") && sig.slice(8) === "WEBP"
                    ? "image/webp"
                    : "";
              if (!type) return error("仅限 5 MB 内的 JPG、PNG 或 WebP");
              url = URL.createObjectURL(file.slice(0, file.size, type));
              const pic = new Image();
              pic.src = url;
              await pic.decode();
              if (pic.width * pic.height > 20000000)
                return error("照片请控制在 2000 万像素内");
              X(50);
              Y(50);
              Z(100);
              load(pic);
            } catch {
              error("无法读取照片，请重新选择");
            } finally {
              URL.revokeObjectURL(url);
            }
          }}
        />
      </label>
      <small>每棵树 3 张 · 单张不超过 5 MB</small>
      {msg && <p role="alert">{msg}</p>}
      {img && (
        <>
          <canvas ref={c} width="256" height="256" />
          <Range title="缩放" min={100} max={350} value={zoom} set={Z} />
          <Range title="左右" value={x} set={X} />
          <Range title="上下" value={y} set={Y} />
          <button
            className="file"
            onClick={() => {
              for (const quality of [0.87, 0.72, 0.55, 0.38]) {
                const data = c.current!.toDataURL("image/jpeg", quality);
                if (data.length <= 48000) {
                  add(data);
                  load(undefined);
                  return;
                }
              }
              error("照片细节过多，请换一张照片");
            }}
          >
            使用裁剪结果
          </button>
        </>
      )}
    </div>
  );
}
export function Studio({
  tree,
  save,
  busy,
}: {
  tree: Tree;
  save: (d: Design, v: number) => void;
  busy: boolean;
}) {
  const [start] = useState(tree),
    [d, set] = useState(() => tree.design ?? initial(tree.theme)),
    [tab, T] = useState(0),
    [sel, S] = useState(-1),
    [history, H] = useState<Design[]>([]),
    [friends, F] = useState(false);
  const drag = useRef<{ x: number; y: number; p: Piece } | null>(null);
  const p = d.parts[sel];
  function remember() {
    H((h) => [...h.slice(-39), d]);
  }
  function update(v: Partial<Design>, record = true) {
    if (record) remember();
    set({ ...d, ...v });
  }
  function part(v: Partial<Piece>, record = true) {
    update(
      {
        parts: d.parts.map((item, i) => (i === sel ? { ...item, ...v } : item)),
      },
      record,
    );
  }
  function add(kind: number, photo?: string) {
    const n = d.parts.length;
    update({
      parts: [
        ...d.parts,
        {
          kind,
          size: photo ? 25 : 13,
          x: 50 + ((n % 3) - 1) * 13,
          y: 42 + (n % 5) * 7,
          hue: 0,
          frame: 0,
          photo,
        },
      ],
    });
    S(n);
  }
  const switchTab = (i: number) => {
    T(i);
    S(-1);
  };
  const active = p && (tab === 2 || tab === 4);
  return (
    <div className="studio">
      <div className="worktop">
        <h2>装扮我的树</h2>
        <button
          disabled={!history.length}
          onClick={() => {
            set(history.at(-1)!);
            H(history.slice(0, -1));
            S(-1);
          }}
        >
          <Undo2 />
          撤销
        </button>
        <button
          onClick={() => {
            remember();
            set(initial(start.theme));
            S(-1);
          }}
        >
          <RotateCcw />
          恢复默认
        </button>
        <button
          className="primary"
          disabled={busy}
          onClick={() => save(d, start.revision)}
        >
          <Check />
          保存装扮
        </button>
      </div>
      <div
        className="vista"
        style={{ backgroundImage: "url(" + background(d.scene) + ")" }}
      >
        <div className="board">
          <Styled design={d} />
          {friends &&
            tree.items
              .slice(0, 15)
              .map((v, i) => (
                <img
                  className="ghost"
                  key={v.id}
                  src={ornaments[v.kind]}
                  style={{ left: slots[i][0] + "%", top: slots[i][1] + "%" }}
                />
              ))}
          {d.parts.map((v, i) => (
            <button
              key={i}
              className="hit"
              aria-label={"移动" + (v.photo ? "照片" : kinds[v.kind]) + (i + 1)}
              aria-pressed={sel === i}
              style={{ width: v.size + "%", left: v.x + "%", top: v.y + "%" }}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                drag.current = { x: e.clientX, y: e.clientY, p: v };
                remember();
                S(i);
                T(v.photo ? 4 : 2);
              }}
              onPointerMove={(e) => {
                const a = drag.current;
                if (!a || !e.currentTarget.hasPointerCapture(e.pointerId))
                  return;
                const r =
                  e.currentTarget.parentElement!.getBoundingClientRect();
                const bound = (n: number) =>
                  Math.min(94, Math.max(6, Math.round(n)));
                part(
                  {
                    x: bound(a.p.x + ((e.clientX - a.x) * 100) / r.width),
                    y: bound(a.p.y + ((e.clientY - a.y) * 100) / r.height),
                  },
                  false,
                );
              }}
              onLostPointerCapture={() => (drag.current = null)}
              onClick={() => {
                S(i);
                T(v.photo ? 4 : 2);
              }}
            />
          ))}
        </div>
        {tree.items.length > 0 && (
          <button className="compare" onClick={() => F(!friends)}>
            {friends ? "隐藏好友挂件" : "预览好友挂件"}
          </button>
        )}
      </div>
      <div className="tools">
        <Options
          labels={["场景", "树形", "挂件", "彩灯", "照片"]}
          value={tab}
          set={switchTab}
        />
        <div className="shelf" key={tab}>
          {tab === 0 && (
            <>
              <h3>今夜，在哪里过圣诞？</h3>
              <div className="places">
                {scenes.map((s, i) => (
                  <button
                    key={s}
                    aria-pressed={d.scene === i}
                    onClick={() => update({ scene: i })}
                  >
                    <img src={background(i)} alt="" />
                    {s}
                  </button>
                ))}
              </div>
            </>
          )}
          {tab === 1 && (
            <>
              <h3>枝叶配色</h3>
              <Options
                labels={[...themes, "自由配色", "彩虹渐变"]}
                value={d.theme}
                set={(theme) => update({ theme })}
              />
              {d.theme >= 4 && (
                <div className="row">
                  {d.colors.slice(0, d.theme === 4 ? 1 : 3).map((v, i) => (
                    <input
                      key={i}
                      aria-label={"树色" + i}
                      type="color"
                      value={v}
                      onChange={(e) =>
                        update({
                          colors: d.colors.map((c, k) =>
                            k === i ? e.target.value : c,
                          ),
                        })
                      }
                    />
                  ))}
                </div>
              )}
              <h3>树顶</h3>
              <Options
                labels={["金星", "丝带", "雪花", "月亮", "留空"]}
                value={d.top}
                set={(top) => update({ top })}
              />
              <h3>树下</h3>
              <Options
                labels={["留空", "礼物堆", "雪人", "小熊"]}
                value={d.base}
                set={(base) => update({ base })}
              />
            </>
          )}
          {active && (
            <>
              <div className="row">
                <strong>{p.photo ? "照片" : kinds[p.kind]}</strong>
                <button onClick={() => S(-1)}>完成调整</button>
                <button
                  className="danger"
                  onClick={() => {
                    update({ parts: d.parts.filter((_, i) => i !== sel) });
                    S(-1);
                  }}
                >
                  <Trash2 />
                  移除
                </button>
              </div>
              <Range
                title="大小"
                min={6}
                max={32}
                value={p.size}
                set={(size) => part({ size })}
              />
              {p.photo ? (
                <Options
                  labels={frames}
                  value={p.frame}
                  set={(frame) => part({ frame })}
                />
              ) : (
                <Range
                  title="色相"
                  value={p.hue}
                  max={360}
                  set={(hue) => part({ hue })}
                />
              )}
            </>
          )}
          {tab === 2 && (
            <>
              <h3>
                {active ? "替换所选样式" : "点选添加，再拖动到枝头"} ·{" "}
                {d.parts.length}/40
              </h3>
              <div className="palette">
                {ornaments.map((src, i) => (
                  <button
                    disabled={!active && d.parts.length >= 40}
                    aria-label={kinds[i]}
                    key={i}
                    onClick={() => (active ? part({ kind: i }) : add(i))}
                  >
                    <img src={src} alt="" />
                  </button>
                ))}
              </div>
            </>
          )}
          {tab === 3 && (
            <>
              <h3>灯光颜色</h3>
              <input
                aria-label="灯光颜色"
                type="color"
                value={d.light}
                onChange={(e) => update({ light: e.target.value })}
              />
              <Range
                title="亮度"
                value={d.power}
                set={(power) => update({ power })}
              />
              <h3>灯串排列</h3>
              <Options
                labels={["弧线", "斜绕", "波浪"]}
                value={d.pattern}
                set={(pattern) => update({ pattern })}
              />
              <h3>闪烁节奏</h3>
              <Options
                labels={["常亮", "星闪", "流光"]}
                value={d.blink}
                set={(blink) => update({ blink })}
              />
            </>
          )}
          {tab === 4 &&
            (!active ? (
              d.parts.filter((v) => v.photo).length >= 3 ||
              d.parts.length >= 40 ? (
                <p>已达上限，请先移除一件装饰。</p>
              ) : (
                <Crop add={(s) => add(0, s)} />
              )
            ) : (
              <p>
                拖动照片调整位置。保存后照片将公开展示。选择「完成调整」可继续添加。
              </p>
            ))}
        </div>
      </div>
    </div>
  );
}
