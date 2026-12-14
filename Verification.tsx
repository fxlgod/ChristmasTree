import { useEffect, useRef, useState } from "react";
export function visitor() {
  let v = localStorage.getItem("christmas-visitor");
  if (!v) {
    v = Array.from(crypto.getRandomValues(new Uint8Array(24)), (x) =>
      x.toString(16).padStart(2, "0"),
    ).join("");
    localStorage.setItem("christmas-visitor", v);
  }
  return v;
}
export type Challenge = { local?: boolean; sitekey?: string; binding?: string };
type Widget = {
  render: (el: HTMLElement, config: object) => string;
  remove: (id: string) => void;
};
export function Verify({
  challenge,
  load,
}: {
  challenge: Challenge;
  load: () => Promise<{ image: string }>;
}) {
  const [image, picture] = useState(""),
    [issue, message] = useState(""),
    [again, reload] = useState(0);
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let live = true,
      handle: string | undefined;
    const w = window as Window & { turnstile?: Widget };
    message("");
    picture("");
    if (challenge.local) {
      load()
        .then((x) => {
          if (live) picture(x.image);
        })
        .catch((e) => {
          if (live) message(e.message);
        });
      return () => {
        live = false;
      };
    }
    const render = () => {
      if (live && w.turnstile)
        handle = w.turnstile.render(host.current!, {
          sitekey: challenge.sitekey,
          action: "send",
          cData: challenge.binding,
          size: "flexible",
          "error-callback": () => message("验证失败，请刷新验证"),
        });
    };
    const script = document.createElement("script");
    if (w.turnstile) render();
    else {
      script.src =
        "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
      script.onload = render;
      script.onerror = () => message("验证加载失败，请检查网络");
      document.head.append(script);
    }
    return () => {
      live = false;
      if (handle) w.turnstile!.remove(handle);
      script.remove();
    };
  }, [challenge, again]);
  return (
    <div>
      {challenge.local ? (
        <label>
          请输入图中的五位数字
          {image && (
            <img style={{ display: "block" }} src={image} alt="数字验证码" />
          )}
          <input
            key={again}
            autoComplete="off"
            name="answer"
            inputMode="numeric"
            required
            pattern="[0-9]{5}"
          />
        </label>
      ) : (
        <div ref={host} />
      )}
      {issue && <p role="alert">{issue}</p>}
      <button type="button" onClick={() => reload(again + 1)}>
        刷新验证
      </button>
    </div>
  );
}
