import { useState, useEffect, useRef, useCallback } from "react";
import { createRoot } from "react-dom/client";
import {
  Music2,
  Volume2,
  X,
  TreePine,
  Gift,
  Copy,
  Download,
  Share2,
  RefreshCw,
  Mail,
  KeyRound,
  Sparkles,
  ChevronRight,
  BookOpen,
  LockKeyhole,
  Send,
  Settings2,
} from "lucide-react";
import "@fontsource/great-vibes/latin.css";
import "@fontsource/ma-shan-zheng";
import "./style.css";
import "./studio.css";
import { Studio } from "./Studio";
import { messages } from "./gifts";
import { Styled, background, scenes } from "./art";
import {
  Pine,
  Snow,
  slots,
  kinds,
  themes,
  ornaments,
  chimes,
  poster,
  invite,
  type Tree,
} from "./art";
const id = new URLSearchParams(location.search).get("tree");
const home = location.href.split(/[?#]/)[0];
const url = (key: string) => home + "?tree=" + key;
const endpoint = import.meta.env.VITE_API_URL || "";
const prefix = "eve:";
const saved = () =>
  Object.keys(localStorage)
    .filter((k) => k.startsWith(prefix))
    .map((k) => k.slice(prefix.length));
import { visitor, Verify, type Challenge } from "./Verification";
type NetworkCheck = {
  name: string;
  ok: boolean;
  ms: number;
  detail: string;
};
const readActions = new Set(["time", "tree", "read", "blocks", "export"]);
const requestTimeout = 6000;
class ApiFailure extends Error {
  constructor(
    message: string,
    readonly status?: number,
    readonly network = false,
    readonly retryable = false,
    readonly challenge?: Challenge,
  ) {
    super(message);
  }
}
async function api(
  action: string,
  data: Record<string, unknown> = {},
  token = id ? localStorage.getItem(prefix + id) : null,
) {
  const init: RequestInit =
    action === "time"
      ? { cache: "no-store" }
      : {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: "Bearer " + token } : {}),
          },
          body: JSON.stringify({ id, ...data }),
        };
  const attempts = readActions.has(action) ? 3 : 1;
  for (let attempt = 0; attempt < attempts; attempt++) {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), requestTimeout);
    try {
      const res = await fetch(endpoint + "/api/" + action, {
        ...init,
        signal: controller.signal,
      });
      let json: any;
      try {
        json = await res.json();
      } catch {
        if (controller.signal.aborted) throw new DOMException("timeout", "AbortError");
        throw new ApiFailure("Pages API 返回了无法识别的响应。", res.status);
      }
      if (!res.ok) {
        const failure = new ApiFailure(
          typeof json.error === "string" ? json.error : `Pages API 返回 HTTP ${res.status}`,
          res.status,
          res.status >= 500,
          [502, 503, 504].includes(res.status),
          json.challenge as Challenge | undefined,
        );
        if (attempt + 1 < attempts && failure.retryable) {
          await new Promise((resolve) => setTimeout(resolve, attempt ? 1200 : 500));
          continue;
        }
        throw failure;
      }
      return json;
    } catch (e) {
      const failure =
        e instanceof ApiFailure
          ? e
          : controller.signal.aborted || (e instanceof DOMException && e.name === "AbortError")
            ? new ApiFailure(
                `Pages API 请求超时（${requestTimeout / 1000} 秒）。当前内容仍保留；请切换到手机移动数据后再试。`,
                undefined,
                true,
                true,
              )
            : new ApiFailure(
                "无法连接 Pages API。当前内容仍保留；请切换到手机移动数据后重试。",
                undefined,
                true,
                true,
              );
      if (attempt + 1 < attempts && failure.retryable) {
        await new Promise((resolve) => setTimeout(resolve, attempt ? 1200 : 500));
        continue;
      }
      if (attempts > 1 && failure.network)
        throw new ApiFailure(
          failure.message + `（已尝试 ${attempt + 1} 次）。`,
          failure.status,
          true,
          false,
          failure.challenge,
        );
      if (action === "create" && failure.network)
        throw new ApiFailure(
          failure.message + "服务端可能已收到创建请求；本次重试会复用请求编号。",
          failure.status,
          true,
          false,
          failure.challenge,
        );
      if (action === "send" && failure.network)
        throw new ApiFailure(
          failure.message + "相同访客对同一树重复发送的内容会被服务器拦截。",
          failure.status,
          true,
          false,
          failure.challenge,
        );
      throw failure;
    } finally {
      clearTimeout(timer);
    }
  }
  throw new ApiFailure("Pages API 暂时不可用。", undefined, true);
}
function Countdown({ stamp }: { stamp: number }) {
  const [now, set] = useState(Date.now());
  useEffect(() => {
    const timer = setInterval(() => set(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const left = Math.max(0, Math.ceil((stamp - now) / 1000));
  return (
    <section className="count">
      <small>距离平安夜拆信还有</small>
      <div>
        {[
          Math.floor(left / 86400),
          Math.floor(left / 3600) % 24,
          Math.floor(left / 60) % 60,
          left % 60,
        ].map((v, i) => (
          <span key={i}>
            {String(v).padStart(2, "0")}
            <em>{"天时分秒"[i]}</em>
          </span>
        ))}
      </div>
    </section>
  );
}
function Modal({
  close,
  children,
}: {
  close: () => void;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current!.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      <button className="exit" aria-label="关闭" onClick={close}>
        <X />
      </button>
      {children}
    </dialog>
  );
}
function App() {
  const [challenge, verify] = useState<Challenge>(),
    [batch, mark] = useState<string[]>([]),
    [picking, pick] = useState(false),
    [blocks, updateBlocks] = useState<{ ref: string }[]>([]);
  const [photos, include] = useState(false),
    [letter, write] = useState(""),
    [quiet, reduce] = useState(localStorage.getItem("still") === "1"),
    [place, visit] = useState(0);
  const current = useRef<Tree | undefined>(undefined);
  useEffect(() => {
    document.body.classList.toggle("still", quiet);
    localStorage.setItem("still", quiet ? "1" : "0");
  }, [quiet]);
  const [tree, setTree] = useState<Tree>(),
    [stamp, setStamp] = useState<number>(),
    [open, setOpen] = useState(false);
  const [panel, show] = useState(""),
    [error, warn] = useState(""),
    [status, notice] = useState(""),
    [busy, wait] = useState(false);
  const [theme, tint] = useState(0),
    [kind, choose] = useState(0),
    [anon, hide] = useState(false),
    [page, flip] = useState(0),
    [wid, select] = useState("");
  const [wish, read] = useState<{ body: string; author: string }>(),
    [style, color] = useState(0),
    [png, preview] = useState(""),
    [seed, regen] = useState(0);
  const [sync, problem] = useState(""),
    [music, play] = useState(false),
    [code, setCode] = useState("");
  const [checks, setChecks] = useState<NetworkCheck[]>(),
    [checking, setChecking] = useState(false);
  const timer = useRef<number>(0),
    version = useRef(0),
    refreshing = useRef(false),
    checkingRef = useRef(false),
    lastCheck = useRef(0),
    createAttempt = useRef<{ requestId: string; token: string } | null>(null),
    busyRef = useRef(false);
  const diagnoseNetwork = useCallback(async (force = false) => {
    if (checkingRef.current || (!force && Date.now() - lastCheck.current < 30000))
      return;
    checkingRef.current = true;
    lastCheck.current = Date.now();
    setChecking(true);
    const checkFetch = async (
      name: string,
      target: string,
      method: "GET" | "HEAD",
    ): Promise<NetworkCheck> => {
      const started = performance.now();
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), requestTimeout);
      try {
        const response = await fetch(target, {
          method,
          cache: "no-store",
          signal: controller.signal,
        });
        return {
          name,
          ok: response.ok,
          ms: Math.round(performance.now() - started),
          detail: `HTTP ${response.status}`,
        };
      } catch {
        return {
          name,
          ok: false,
          ms: Math.round(performance.now() - started),
          detail: controller.signal.aborted ? "连接超时" : "无法建立连接",
        };
      } finally {
        clearTimeout(timeout);
      }
    };
    const checkTurnstile = (): Promise<NetworkCheck> =>
      new Promise((resolve) => {
        const started = performance.now();
        const w = window as Window & { turnstile?: unknown };
        if (w.turnstile) {
          resolve({ name: "Turnstile", ok: true, ms: 0, detail: "脚本已加载" });
          return;
        }
        const script = document.createElement("script");
        script.async = true;
        script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
        let settled = false;
        const finish = (ok: boolean, detail: string) => {
          if (settled) return;
          settled = true;
          clearTimeout(timeout);
          script.remove();
          resolve({ name: "Turnstile", ok, ms: Math.round(performance.now() - started), detail });
        };
        const timeout = window.setTimeout(() => finish(false, "连接超时"), requestTimeout);
        script.onload = () => finish(true, "脚本已加载");
        script.onerror = () => finish(false, "无法加载验证脚本");
        document.head.append(script);
      });
    try {
      const page = new URL(location.pathname, location.origin).href;
      const result = await Promise.all([
        checkFetch("GitHub Pages", page, "HEAD"),
        checkFetch("Pages API", endpoint + "/api/time", "GET"),
        checkTurnstile(),
      ]);
      setChecks(result);
    } finally {
      checkingRef.current = false;
      setChecking(false);
    }
  }, []);
  function toast(s: string) {
    notice(s);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => notice(""), 3500);
  }
  function modal(s = "") {
    if (s === "share") include(false);
    if (s === "send") {
      write("");
      verify(undefined);
      visitor();
    }
    if (s === "list") {
      mark([]);
      pick(false);
    }
    warn("");
    notice("");
    show(s);
  }
  async function act(work: () => Promise<void>) {
    if (busyRef.current) return;
    busyRef.current = true;
    wait(true);
    warn("");
    try {
      await work();
    } catch (e) {
      if (e instanceof ApiFailure && e.network) void diagnoseNetwork();
      if (e instanceof Error && "challenge" in e)
        verify(e.challenge as Challenge | undefined);
      warn((e as Error).message);
    } finally {
      busyRef.current = false;
      wait(false);
    }
  }
  async function refresh() {
    if (refreshing.current) return false;
    refreshing.current = true;
    const v = ++version.current;
    const last = current.current;
    try {
      const t = await api(id ? "tree" : "time", { revision: last?.revision });
      if (last && last.revision === t.revision) t.design = last.design;
      if (v !== version.current) return;
      problem("");
      setStamp(Date.now() + t.unlock - t.now);
      setOpen(t.open);
      if (id) {
        current.current = t;
        setTree(t);
        flip((p) => Math.min(p, Math.max(0, Math.ceil(t.items.length / 15) - 1)));
      }
      return true;
    } finally {
      refreshing.current = false;
    }
  }
  useEffect(() => {
    const interval = id ? 6000 : 30000;
    let active = true,
      inFlight = false,
      delay = interval,
      handle = 0;
    const schedule = () => {
      if (active) handle = window.setTimeout(() => void poll(), delay);
    };
    const poll = async () => {
      if (!active || inFlight) return;
      if (document.hidden) {
        schedule();
        return;
      }
      inFlight = true;
      try {
        if (await refresh()) delay = interval;
      } catch (e) {
        if (!(e instanceof Error)) throw e;
        problem(e.message);
        if (e instanceof ApiFailure && e.network) void diagnoseNetwork();
        delay = Math.min(60000, Math.max(interval, delay * 2));
      } finally {
        inFlight = false;
        schedule();
      }
    };
    const visible = () => {
      if (document.hidden || inFlight) return;
      clearTimeout(handle);
      delay = interval;
      void poll();
    };
    void poll();
    document.addEventListener("visibilitychange", visible);
    return () => {
      active = false;
      clearTimeout(handle);
      document.removeEventListener("visibilitychange", visible);
    };
  }, [diagnoseNetwork]);
  useEffect(() => {
    if (!stamp || open) return;
    const h = setTimeout(
      () =>
        refresh().catch((e) => {
          problem(e.message);
          if (e instanceof ApiFailure && e.network) void diagnoseNetwork();
        }),
      Math.min(2147483647, Math.max(500, stamp - Date.now() + 100)),
    );
    return () => clearTimeout(h);
  }, [stamp, open, diagnoseNetwork]);
  useEffect(() => {
    if (music) return chimes();
  }, [music]);
  useEffect(() => {
    if (tree && location.hash === "#share") {
      history.replaceState(null, "", url(tree.id));
      modal("share");
    }
  }, [tree]);
  const signature = JSON.stringify(tree?.items);
  useEffect(() => {
    if (panel !== "share" || !tree) return;
    let live = true;
    preview("");
    poster(tree, url(tree.id), style, page, photos)
      .then((src) => {
        if (live) preview(src);
      })
      .catch((e) => {
        if (live) warn(e.message);
      });
    return () => {
      live = false;
    };
  }, [panel, style, seed, signature, page, photos, tree?.revision]);
  async function copy(value: string) {
    try {
      await navigator.clipboard.writeText(value);
      toast("已复制");
    } catch {
      warn("浏览器未允许复制，请长按或选中文本手动复制");
    }
  }
  const scene = tree?.design?.scene ?? place;
  const mine = tree?.mine;
  const key = () => id + "." + localStorage.getItem(prefix + id);
  const items = tree?.items.slice(page * 15, page * 15 + 15);
  function openItem(item: string) {
    select(item);
    read(undefined);
    modal("item");
    if (mine && open)
      void act(async () => read(await api("read", { wid: item })));
  }
  const mainButton = !id ? (
    <button className="primary" onClick={() => modal("create")}>
      <TreePine />
      创建我的圣诞树
      <ChevronRight />
    </button>
  ) : (
    tree && (
      <button
        className="primary"
        onClick={() => modal(mine ? "share" : "send")}
      >
        {mine ? <Share2 /> : <Gift />}
        {mine ? "邀请好友" : "挂上祝福"}
        <ChevronRight />
      </button>
    )
  );
  return (
    <>
      {scene > 0 && (
        <div
          key={scene}
          className={"setting env" + scene}
          style={{ backgroundImage: "url(" + background(scene) + ")" }}
        />
      )}
      {!quiet && <Snow />}
      <header>
        <a className="brand" href={home}>
          <svg
            viewBox="0 0 40 46"
            width="36"
            fill="none"
            stroke="#ffe0a1"
            strokeWidth="2"
            strokeLinejoin="round"
          >
            <path
              fill="#f6c464"
              d="M20 1l2 5 5 1-4 4 1 5-4-3-5 3 1-5-4-4 6-1Z"
            />
            <path d="M15 15 8 24h6L5 33h7L3 41h34l-9-8h7l-9-9h6l-7-9M20 41v5" />
          </svg>
          圣诞不失约
        </a>
        <nav>
          <button
            className="round motion"
            aria-label="减少动态效果"
            title="减少动态效果"
            aria-pressed={quiet}
            onClick={() => reduce(!quiet)}
          >
            {quiet ? "▷" : "Ⅱ"}
          </button>
          <button
            aria-label={music ? "关闭音乐" : "开启音乐"}
            className="round"
            onClick={() => play(!music)}
          >
            {music ? <Volume2 /> : <Music2 />}
          </button>
          <button onClick={() => modal("guide")}>
            <BookOpen />
            玩法说明
          </button>
          <button className="outline" onClick={() => modal("recover")}>
            <TreePine />
            我的树
          </button>
        </nav>
      </header>
      {checks && (
        <aside className="network-diagnostics" role="status">
          <strong>网络连接检查</strong>
          <ul>
            {checks.map((check) => (
              <li key={check.name} data-ok={check.ok}>
                {check.ok ? "✓" : "!"} {check.name}：{check.detail} · {check.ms} ms
              </li>
            ))}
          </ul>
          {checks.some((check) => !check.ok) && (
            <p>部分网络服务无法连接。请尝试切换到手机移动数据后重试。</p>
          )}
          <button disabled={checking} onClick={() => void diagnoseNetwork(true)}>
            {checking ? "正在检查…" : "重新检查连接"}
          </button>
        </aside>
      )}
      <main className={id ? "personal" : ""}>
        <div className="copy">
          <div className="script">Merry Christmas</div>
          <h1>
            {!id
              ? "圣诞不失约"
              : tree
                ? tree.name + "的圣诞树"
                : sync
                  ? sync.includes("找不到这棵树")
                    ? "未找到圣诞树"
                    : "圣诞树暂时无法显示"
                  : "正在寻找圣诞树…"}
          </h1>
          {!id ? (
            <p>
              种下一棵圣诞树，邀请好友挂上祝福
              <br />
              平安夜，一起拆开这份温暖的惊喜
            </p>
          ) : (
            tree && (
              <>
                <p>{tree.motto || invite}</p>
                <div className="total">
                  <Mail />
                  已挂上 {tree.items.length} 份祝福
                </div>
              </>
            )
          )}
          {mainButton}
          {!id && (
            <div className="travel">
              {scenes.map((s, i) => (
                <button
                  key={s}
                  title={s}
                  aria-label={s}
                  aria-pressed={place === i}
                  onClick={() => visit(i)}
                  style={{ backgroundImage: "url(" + background(i) + ")" }}
                />
              ))}
            </div>
          )}
          {mine && (
            <div>
              <button className="decorate" onClick={() => modal("studio")}>
                <Sparkles />
                装扮我的树
              </button>
            </div>
          )}
          {tree && (
            <div className="row actions">
              <button onClick={() => modal(mine ? "manage" : "share")}>
                {mine ? <Settings2 /> : <Share2 />}
                {mine ? "管理我的树" : "分享这棵树"}
              </button>
              <button onClick={() => modal("list")}>
                <Mail />
                祝福列表{tree.items.some((w) => w.reported) ? " · 有举报" : ""}
              </button>
            </div>
          )}
          {sync && (
            <div role="alert">
              {sync} <a href={home}>返回首页</a>{" "}
              {sync.includes("连接") || sync.includes("超时") ? (
                <button onClick={() => void diagnoseNetwork(true)}>检查连接</button>
              ) : null}
            </div>
          )}
          {open ? (
            <section className="count">
              <small>
                {mine ? "点击挂件，拆开祝福" : "平安夜已到，圣诞快乐"}
              </small>
            </section>
          ) : (
            stamp && <Countdown stamp={stamp} />
          )}
        </div>
        <div className="stage">
          <div className="fir">
            {tree?.design ? (
              <Styled design={tree.design} />
            ) : (
              <>
                <Pine theme={tree?.theme ?? 0} />
                <div className="glow" />
                {[
                  [50, 7],
                  [41, 34],
                  [64, 31],
                  [28, 42],
                  [52, 52],
                  [71, 47],
                  [20, 58],
                  [41, 62],
                  [53, 58],
                  [72, 71],
                  [87, 69],
                  [38, 79],
                  [57, 20],
                  [45, 17],
                ].map(([x, y], i) => (
                  <i
                    key={i}
                    style={{
                      left: x + "%",
                      top: y + "%",
                      animationDelay: -i * 0.57 + "s",
                    }}
                  />
                ))}
              </>
            )}
            {items?.map((item, i) => (
              <button
                className="charm"
                key={item.id}
                aria-label={"祝福 " + (page * 15 + i + 1)}
                style={{ left: slots[i][0] + "%", top: slots[i][1] + "%" }}
                onClick={() => openItem(item.id)}
              >
                <img src={ornaments[item.kind]} alt="" />
              </button>
            ))}
          </div>
          {tree && tree.items.length > 15 && (
            <div className="pager">
              <button disabled={!page} onClick={() => flip(page - 1)}>
                上一组
              </button>
              {page + 1} / {Math.ceil(tree.items.length / 15)}
              <button
                disabled={(page + 1) * 15 >= tree.items.length}
                onClick={() => flip(page + 1)}
              >
                下一组
              </button>
            </div>
          )}
        </div>
      </main>
      {panel && (
        <Modal
          close={() => {
            if (!busy) {
              if (panel === "created") location.assign(url(code.split(".")[0]));
              else modal();
            }
          }}
        >
          {panel === "studio" && tree && mine && (
            <Studio
              tree={tree}
              busy={busy}
              save={(design, revision) =>
                act(async () => {
                  const result = await api("design", { design, revision });
                  version.current++;
                  current.current = {
                    ...tree,
                    design,
                    revision: result.revision,
                  };
                  setTree(current.current);
                  modal();
                  toast("装扮已保存");
                })
              }
            />
          )}
          {panel === "guide" && (
            <>
              <h2>相约平安夜</h2>
              <h3>❶ 种下圣诞树</h3>
              <p>
                选一个喜欢的颜色，写下公开寄语。请把恢复码单独保存在安全的地方。
              </p>
              <h3>❷ 邀请朋友</h3>
              <p>
                发出链接或海报。朋友无需注册，可以署名或匿名挂上祝福。发光的小挂件可以点击。
              </p>
              <h3>❸ 拆开祝福</h3>
              <p>
                北京时间 2026 年 12 月 24 日 20:00
                起，只有树主人能拆信和导出。圣诞节后依然可以回来。
              </p>
              <button className="primary" onClick={() => modal()}>
                知道了
              </button>
            </>
          )}
          {panel === "create" && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const data = Object.fromEntries(new FormData(e.currentTarget));
                void act(async () => {
                  if (!createAttempt.current) {
                    createAttempt.current = {
                      requestId: crypto.randomUUID(),
                      token: Array.from(
                        crypto.getRandomValues(new Uint8Array(24)),
                        (n) => n.toString(16).padStart(2, "0"),
                      ).join(""),
                    };
                  }
                  const attempt = createAttempt.current;
                  const { id: createdId } = await api(
                    "create",
                    { ...data, theme, requestId: attempt.requestId },
                    attempt.token,
                  );
                  createAttempt.current = null;
                  setCode(createdId + "." + attempt.token);
                  modal("created");
                  try {
                    localStorage.setItem(prefix + createdId, attempt.token);
                  } catch {
                    warn(
                      "此浏览器未保存身份，请先复制恢复码，到允许本地存储的浏览器恢复。",
                    );
                  }
                });
              }}
            >
              <h2>种下我的圣诞树</h2>
              <label>
                你的昵称
                <input
                  name="name"
                  required
                  maxLength={16}
                  placeholder="朋友们怎么称呼你？"
                />
              </label>
              <label>
                圣诞寄语 · 公开可见
                <textarea
                  name="motto"
                  maxLength={80}
                  placeholder="愿这个冬天，有雪也有你。"
                />
              </label>
              <label>选择树的颜色</label>
              <div className="choices">
                {themes.map((s, i) => (
                  <button
                    key={s}
                    type="button"
                    aria-label={s}
                    aria-pressed={theme === i}
                    onClick={() => tint(i)}
                  >
                    <Pine theme={i} />
                    {s}
                  </button>
                ))}
              </div>
              <button className="primary" disabled={busy}>
                <Sparkles />
                种下圣诞树
              </button>
            </form>
          )}
          {(panel === "created" || panel === "manage") && (
            <>
              <h2>{panel === "created" ? "圣诞树种好啦" : "管理我的树"}</h2>
              <p>
                请私下保存恢复码。换设备或清除缓存后，在「我的树」输入它即可恢复权限。持码人可以读信和删树，切勿分享。
              </p>
              <textarea
                aria-label="恢复码"
                readOnly
                value={panel === "created" ? code : key()}
                onFocus={(e) => e.target.select()}
              />
              <button onClick={() => copy(panel === "created" ? code : key())}>
                <Copy />
                复制恢复码
              </button>
              {panel === "created" ? (
                <button
                  className="primary"
                  onClick={() =>
                    location.assign(url(code.split(".")[0]) + "#share")
                  }
                >
                  进入分享页
                </button>
              ) : (
                <>
                  <button
                    className="primary"
                    disabled={!open || busy}
                    onClick={() =>
                      act(async () => {
                        const data = await api("export");
                        const a = document.createElement("a");
                        a.download = "圣诞祝福.json";
                        a.href = URL.createObjectURL(
                          new Blob([JSON.stringify(data, null, 2)], {
                            type: "application/json",
                          }),
                        );
                        a.click();
                        setTimeout(() => URL.revokeObjectURL(a.href), 30000);
                      })
                    }
                  >
                    <Download />
                    {open ? "导出祝福" : "拆信后可导出"}
                  </button>
                  <div className="row">
                    <button
                      onClick={() => {
                        localStorage.removeItem(prefix + id);
                        location.reload();
                      }}
                    >
                      退出管理
                    </button>
                    <button className="danger" onClick={() => modal("delete")}>
                      删除圣诞树
                    </button>
                  </div>
                </>
              )}
            </>
          )}
          {panel === "recover" && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const [treeId, token, ...extra] = String(
                  new FormData(e.currentTarget).get("code"),
                )
                  .trim()
                  .split(".");
                void act(async () => {
                  if (
                    extra.length ||
                    !/^[a-f0-9-]{36}$/.test(treeId) ||
                    !/^[a-f0-9]{48}$/.test(token)
                  )
                    throw Error("恢复码格式不正确");
                  const t = await api("tree", { id: treeId }, token);
                  if (!t.mine) throw Error("恢复码不正确");
                  localStorage.setItem(prefix + treeId, token);
                  location.assign(url(treeId));
                  if (id === treeId) location.reload();
                });
              }}
            >
              <h2>我的圣诞树</h2>
              {saved().map((k, i) => (
                <a className="saved" key={k} href={url(k)}>
                  我的树 {i + 1} · {k.slice(0, 8)} ›
                </a>
              ))}
              <label>
                在此设备恢复管理权限
                <textarea name="code" required placeholder="粘贴完整恢复码" />
              </label>
              <button disabled={busy} className="primary">
                <KeyRound />
                恢复我的树
              </button>
              <button type="button" onClick={() => modal("create")}>
                种一棵新树
              </button>
            </form>
          )}
          {panel === "share" && tree && (
            <>
              <h2>邀请好友挂祝福</h2>
              {tree.design?.parts.some((p) => p.photo) && (
                <label className="check">
                  <input
                    type="checkbox"
                    checked={photos}
                    onChange={(e) => {
                      preview("");
                      include(e.target.checked);
                    }}
                  />
                  在海报中展示公开照片
                </label>
              )}
              <div className="poster">
                {png ? <img src={png} alt="圣诞分享海报" /> : "绘制中…"}
              </div>
              <div className="row styles">
                {["雪夜", "莓红", "松绿"].map((s, i) => (
                  <button
                    key={s}
                    aria-pressed={i === style}
                    onClick={() => color(i)}
                  >
                    {s}
                  </button>
                ))}
                <button aria-label="重新生成" onClick={() => regen(seed + 1)}>
                  <RefreshCw />
                </button>
              </div>
              <a
                className="primary"
                aria-disabled={!png}
                download="圣诞不失约.png"
                href={png || undefined}
              >
                <Download />
                保存高清海报
              </a>
              <div className="row">
                <button onClick={() => copy(url(tree.id))}>
                  <Copy />
                  复制链接
                </button>
                <button
                  onClick={() =>
                    act(async () => {
                      if (!navigator.share) {
                        await copy(url(tree.id));
                        notice("此处不支持系统分享，可复制链接或长按保存海报");
                        return;
                      }
                      try {
                        await navigator.share({
                          title: "圣诞不失约",
                          text: invite,
                          url: url(tree.id),
                        });
                      } catch (e) {
                        if ((e as Error).name !== "AbortError")
                          warn("无法分享，请复制链接或长按保存海报");
                      }
                    })
                  }
                >
                  <Share2 />
                  系统分享
                </button>
              </div>
              <input
                aria-label="专属链接"
                readOnly
                value={url(tree.id)}
                onFocus={(e) => e.target.select()}
              />
              <small>
                {import.meta.env.DEV && location.hostname === "127.0.0.1"
                  ? "本地预览 · 链接和二维码仅本机可用"
                  : "可长按保存海报，分享到喜欢的平台"}
              </small>
            </>
          )}
          {panel === "send" && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const data = Object.fromEntries(new FormData(e.currentTarget));
                void act(async () => {
                  const { wid } = await api("send", {
                    visitor: visitor(),
                    body: data.body,
                    answer: data.answer ?? data["cf-turnstile-response"],
                    kind,
                    author: anon ? "" : data.author,
                  });
                  modal();
                  toast("祝福已挂上，等树主人拆开！");
                  const t = await api("tree");
                  version.current++;
                  current.current = t;
                  setTree(t);
                  flip(
                    Math.max(
                      0,
                      Math.floor(
                        t.items.findIndex((w: { id: string }) => w.id === wid) /
                          15,
                      ),
                    ),
                  );
                  document
                    .querySelector(".fir")!
                    .scrollIntoView({ block: "nearest" });
                });
              }}
            >
              <h2>挂上一份祝福</h2>
              <div className="choices gifts shop">
                {kinds.map((s, i) => (
                  <button
                    type="button"
                    key={s}
                    aria-pressed={kind === i}
                    onClick={() => choose(i)}
                  >
                    <img src={ornaments[i]} alt="" />
                    {s}
                  </button>
                ))}
              </div>
              <div>
                <span className="meaning">
                  {kinds[kind]} · {messages[kind][1]}{" "}
                  <small>点选填入，可自由修改</small>
                </span>
                {messages[kind].slice(2).map((s) => (
                  <button
                    className="suggest"
                    key={s}
                    type="button"
                    onClick={() => write(s)}
                  >
                    {s}
                  </button>
                ))}
              </div>
              <label>
                写给树主人
                <textarea
                  value={letter}
                  onChange={(e) => write(e.target.value)}
                  required
                  name="body"
                  maxLength={300}
                  placeholder="只有树主人能拆开这封信…"
                />
              </label>
              <label className="check">
                <input
                  type="checkbox"
                  checked={anon}
                  onChange={(e) => hide(e.target.checked)}
                />
                匿名送出
              </label>
              {!anon && (
                <input
                  aria-label="署名"
                  name="author"
                  required
                  maxLength={16}
                  placeholder="你的署名"
                />
              )}
              {challenge && (
                <Verify
                  challenge={challenge}
                  load={() => api("captcha", { visitor: visitor() }, null)}
                  onConnectionIssue={diagnoseNetwork}
                />
              )}
              <button className="primary" disabled={busy}>
                <Send />
                确认挂上
              </button>
            </form>
          )}
          {panel === "list" && tree && (
            <>
              <h2>{tree.items.length} 份祝福</h2>
              {mine && (
                <div className="row">
                  <button
                    onClick={() => {
                      pick(!picking);
                      mark([]);
                    }}
                  >
                    {picking ? "取消选择" : "批量管理"}
                  </button>
                  {picking ? (
                    <button
                      className="danger"
                      disabled={!batch.length}
                      onClick={() => modal("bulk")}
                    >
                      删除选中 ({batch.length})
                    </button>
                  ) : (
                    <button
                      onClick={() =>
                        act(async () => {
                          updateBlocks(await api("blocks"));
                          modal("blocks");
                        })
                      }
                    >
                      黑名单
                    </button>
                  )}
                </div>
              )}
              {!tree.items.length && <p>还没有挂件，分享给朋友吧。</p>}
              <div className="choices gifts">
                {tree.items.map((it, i) => (
                  <button
                    key={it.id}
                    aria-pressed={picking ? batch.includes(it.id) : undefined}
                    disabled={
                      picking && batch.length >= 50 && !batch.includes(it.id)
                    }
                    onClick={() =>
                      picking
                        ? mark(
                            batch.includes(it.id)
                              ? batch.filter((x) => x !== it.id)
                              : [...batch, it.id],
                          )
                        : openItem(it.id)
                    }
                  >
                    <img src={ornaments[it.kind]} alt="" />
                    {i + 1}
                    {it.reported ? " · 被举报" : ""}
                  </button>
                ))}
              </div>
            </>
          )}
          {panel === "blocks" && (
            <>
              <h2>这棵树的黑名单</h2>
              {!blocks.length && <p>还没有拉黑的访客。</p>}
              {blocks.map((b) => (
                <div className="row" key={b.ref}>
                  访客 {b.ref.slice(0, 8)}
                  <button
                    disabled={busy}
                    onClick={() =>
                      act(async () => {
                        await api("unblock", { ref: b.ref });
                        updateBlocks(blocks.filter((x) => x.ref !== b.ref));
                        await refresh();
                      })
                    }
                  >
                    解除拉黑
                  </button>
                </div>
              ))}
            </>
          )}
          {panel === "block" && (
            <>
              <h2>拉黑这位访客？</h2>
              <p>
                阻止该访客标识继续给这棵树留言。已有留言将保留，可在祝福列表中批量删除。更换浏览器可能改变标识。
              </p>
              <button
                className="primary"
                disabled={busy}
                onClick={() =>
                  act(async () => {
                    await api("block", { wid });
                    modal();
                    toast("已拉黑该访客");
                    await refresh();
                  })
                }
              >
                确认拉黑
              </button>
            </>
          )}
          {panel === "bulk" && (
            <>
              <h2>删除选中的 {batch.length} 封信？</h2>
              <p>选中的留言及挂件将永久删除，无法撤销。</p>
              <button
                className="primary"
                disabled={busy}
                onClick={() =>
                  act(async () => {
                    const r = await api("bulk", { ids: batch });
                    modal();
                    toast("已删除 " + r.deleted + " 封信");
                    await refresh();
                  })
                }
              >
                确认批量删除
              </button>
            </>
          )}
          {panel === "item" && (
            <>
              <h2>{mine && open ? "给你的信" : "一封密封的信"}</h2>
              {wish ? (
                <article>
                  {wish.body}
                  <p>来自 {wish.author || "匿名好友"}</p>
                </article>
              ) : (
                <p>
                  <LockKeyhole />{" "}
                  {!mine
                    ? "只有树主人能拆开祝福"
                    : open
                      ? "正在拆信…"
                      : "北京时间 12 月 24 日 20:00 开启"}
                </p>
              )}
              {mine &&
                tree?.items.find((it) => it.id === wid)?.reported === 1 && (
                  <button
                    disabled={!open || busy}
                    onClick={() =>
                      act(async () => {
                        await api("dismiss", { wid });
                        modal();
                        await refresh();
                      })
                    }
                  >
                    {open ? "已审核，保留此信" : "此挂件已被举报"}
                  </button>
                )}
              <div className="row">
                <button
                  disabled={busy}
                  onClick={() =>
                    act(async () => {
                      await api("report", { wid });
                      modal();
                      toast("举报已记录，等待审核");
                    })
                  }
                >
                  举报挂件
                </button>
                {mine && (
                  <>
                    {tree?.items.find((i) => i.id === wid)?.known === 1 && (
                      <button
                        disabled={
                          !!tree.items.find((i) => i.id === wid)?.blocked
                        }
                        onClick={() => modal("block")}
                      >
                        {tree.items.find((i) => i.id === wid)?.blocked
                          ? "已拉黑"
                          : "拉黑访客"}
                      </button>
                    )}
                    <button className="danger" onClick={() => modal("remove")}>
                      删除留言
                    </button>
                  </>
                )}
              </div>
            </>
          )}
          {(panel === "remove" || panel === "delete") && (
            <>
              <h2>确认永久删除？</h2>
              <p>
                {panel === "delete"
                  ? "整棵树和所有留言都将删除。"
                  : "这份祝福和挂件将被移除。"}
                此操作无法撤销。
              </p>
              <button
                className="primary"
                disabled={busy}
                onClick={() =>
                  act(async () => {
                    await api(panel, { wid });
                    if (panel === "delete") {
                      localStorage.removeItem(prefix + id);
                      location.assign(home);
                    } else {
                      modal();
                      await refresh();
                    }
                  })
                }
              >
                确认删除
              </button>
            </>
          )}
          {error && <p role="alert">{error}</p>}
          {status && <output>{status}</output>}
        </Modal>
      )}
      {!panel && (status || error) && <output>{error || status}</output>}
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
