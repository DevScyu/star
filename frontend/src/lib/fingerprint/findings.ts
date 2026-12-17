import { timezoneName } from "./environment";
import { firefox } from "./graphics";
import type { Context, Findings, Signal } from "./types";

type WorkerReport = Record<string, string | number>;

const nativePattern = /\{\s*\[native code\]\s*\}\s*$/;

export const detectContext = async (): Promise<Context> => {
  const brave = (
    navigator as Navigator & { brave?: { isBrave: () => Promise<boolean> } }
  ).brave;

  const utc = ["UTC", "Etc/UTC", "Atlantic/Reykjavik"].includes(timezoneName());

  return {
    brave: brave ? await brave.isBrave().catch(() => false) : false,
    resistFingerprinting:
      firefox && utc && new Date().getTimezoneOffset() === 0,
  };
};

const automation = async () => {
  const codes: string[] = [];

  if (navigator.webdriver) codes.push("webdriver");
  if (/headless/i.test(navigator.userAgent)) codes.push("headless_user_agent");

  const globals = [
    "__playwright__binding__",
    "__pwInitScripts",
    "__puppeteer_evaluation_script__",
    "_phantom",
    "callPhantom",
    "__nightmare",
    "domAutomation",
    "domAutomationController",
    "__selenium_unwrapped",
    "__webdriver_evaluate",
    "__driver_evaluate",
    "__webdriver_script_fn",
    "__fxdriver_unwrapped",
    "_Selenium_IDE_Recorder",
    "__lastWatirAlert",
    "Cypress",
  ];

  const names = [
    ...Object.getOwnPropertyNames(window),
    ...Object.getOwnPropertyNames(document),
  ];

  const marked = ["webdriver", "selenium", "driver"].some((attribute) =>
    document.documentElement.hasAttribute(attribute),
  );

  const injected =
    globals.some((name) => name in window) ||
    names.some((name) => /^\$?(cdc|wdc)_/.test(name));

  if (marked || injected) codes.push("automation_globals");

  let serialized = false;
  const probe = new Error();

  Object.defineProperty(probe, "stack", {
    get: () => {
      serialized = true;
      return "";
    },
  });

  console.debug(probe);
  if (serialized) codes.push("devtools_protocol");

  if (
    typeof Notification !== "undefined" &&
    Notification.permission === "denied"
  ) {
    const state = await navigator.permissions
      .query({ name: "notifications" })
      .then((status) => status.state)
      .catch(() => null);

    if (state === "prompt") codes.push("permissions_mismatch");
  }

  if (outerWidth === 0 && outerHeight === 0) codes.push("zero_outer_size");

  return codes;
};

const workerReport = () =>
  new Promise<WorkerReport | null>((resolve) => {
    try {
      const worker = new Worker(new URL("./worker.ts", import.meta.url), {
        type: "module",
      });

      const finish = (report: WorkerReport | null) => {
        worker.terminate();
        resolve(report);
      };

      const timer = setTimeout(() => finish(null), 1500);
      worker.onmessage = (event) => {
        clearTimeout(timer);
        finish(event.data);
      };

      worker.onerror = () => {
        clearTimeout(timer);
        finish(null);
      };
    } catch {
      resolve(null);
    }
  });

const tampering = async (context: Context) => {
  const codes: string[] = [];

  const frame = document.createElement("iframe");
  frame.style.display = "none";
  document.body.append(frame);

  const realm = frame.contentWindow as (Window & typeof globalThis) | null;
  const toString = Function.prototype.toString;
  const inspect = realm?.Function.prototype.toString ?? toString;

  const getters: [object, string[]][] = [
    [
      Navigator.prototype,
      [
        "userAgent",
        "platform",
        "hardwareConcurrency",
        "languages",
        "webdriver",
        "plugins",
        "maxTouchPoints",
        "vendor",
      ],
    ],
    [Screen.prototype, ["width", "height", "colorDepth", "availWidth"]],
  ];

  const methods: [object, string[]][] = [
    [HTMLCanvasElement.prototype, ["toDataURL", "getContext"]],
    [
      CanvasRenderingContext2D.prototype,
      ["getImageData", "measureText", "fillText"],
    ],
    [WebGLRenderingContext.prototype, ["getParameter", "readPixels"]],
    [AudioBuffer.prototype, ["getChannelData"]],
    [OfflineAudioContext.prototype, ["startRendering"]],
    [Date.prototype, ["getTimezoneOffset"]],
    [Intl.DateTimeFormat.prototype, ["resolvedOptions"]],
    [Element.prototype, ["getBoundingClientRect"]],
  ];

  const accessors = getters.flatMap(([prototype, names]) =>
    names.map((name) => Object.getOwnPropertyDescriptor(prototype, name)?.get),
  );

  const functions = [
    ...accessors,
    ...methods.flatMap(([prototype, names]) =>
      names.map(
        (name) => Object.getOwnPropertyDescriptor(prototype, name)?.value,
      ),
    ),
  ].filter(
    (candidate): candidate is () => unknown => typeof candidate === "function",
  );

  const ownSource = toString.call(toString);
  if (!nativePattern.test(ownSource) || inspect.call(toString) !== ownSource) {
    codes.push("tostring_tampered");
  }

  if (
    functions.some((candidate) => !nativePattern.test(inspect.call(candidate)))
  ) {
    codes.push("native_tampered");
  }

  const acceptsForeign = accessors.some((getter) => {
    if (!getter) return false;

    try {
      getter.call({});
      return true;
    } catch {
      return false;
    }
  });

  if (acceptsForeign) codes.push("illegal_invocation");

  const overridden = [
    ...Object.getOwnPropertyNames(navigator),
    ...Object.getOwnPropertyNames(screen),
  ].filter((name) => name !== "brave");

  if (overridden.length > 0) codes.push("own_properties");

  const foreignChain =
    Object.getPrototypeOf(navigator) !== Navigator.prototype ||
    Object.getPrototypeOf(screen) !== Screen.prototype;

  if (foreignChain) codes.push("prototype_chain");

  const page = {
    user_agent: navigator.userAgent,
    platform: navigator.platform,
    hardware_concurrency: navigator.hardwareConcurrency,
    languages: [...navigator.languages].join(","),
    timezone: timezoneName(),
  };

  const compared = Object.keys(page).filter(
    (key) => !(context.brave && key === "hardware_concurrency"),
  ) as (keyof typeof page)[];

  if (realm) {
    const framed = {
      user_agent: realm.navigator.userAgent,
      platform: realm.navigator.platform,
      hardware_concurrency: realm.navigator.hardwareConcurrency,
      languages: [...realm.navigator.languages].join(","),
      timezone: realm.Intl.DateTimeFormat().resolvedOptions().timeZone,
    };

    if (compared.some((key) => framed[key] !== page[key])) {
      codes.push("iframe_mismatch");
    }
  }

  frame.remove();

  const desktopMode =
    navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1;
  const workerCompared = compared.filter(
    (key) => !(desktopMode && (key === "user_agent" || key === "platform")),
  );

  const report = await workerReport();
  if (report && workerCompared.some((key) => report[key] !== page[key])) {
    codes.push("worker_mismatch");
  }

  return codes;
};

const inconsistencies = (context: Context) => {
  const codes: string[] = [];

  const oversized =
    outerWidth > screen.width + 100 || outerHeight > screen.height + 100;

  if (oversized && !context.resistFingerprinting) {
    codes.push("screen_smaller_window");
  }

  try {
    const label =
      new Intl.DateTimeFormat("en-US", {
        timeZone: timezoneName(),
        timeZoneName: "longOffset",
      })
        .formatToParts(new Date())
        .find((part) => part.type === "timeZoneName")?.value ?? "";

    const match = /GMT([+-])(\d{2}):(\d{2})/.exec(label);
    const minutes = match ? Number(match[2]) * 60 + Number(match[3]) : 0;
    const expected = match?.[1] === "+" ? -minutes : minutes;

    if (expected !== new Date().getTimezoneOffset()) {
      codes.push("timezone_offset_mismatch");
    }
  } catch {
    return codes;
  }

  return codes;
};

export const probe = async (context: Context) => {
  const [automationCodes, tamperingCodes] = await Promise.all([
    automation(),
    tampering(context),
  ]);

  return {
    automation: automationCodes,
    tampering: tamperingCodes,
    inconsistencies: inconsistencies(context),
  };
};

export const protections = (
  context: Context,
  signals: Record<string, Signal>,
): Findings["protections"] => {
  const detected: [boolean, string][] = [
    [context.brave, "brave"],
    [context.resistFingerprinting, "firefox_resist_fingerprinting"],
    [signals.canvas?.status === "noised", "canvas_noise"],
    [signals.audio?.status === "noised", "audio_noise"],
    [signals.webgl_render?.status === "noised", "webgl_noise"],
  ];

  return detected.filter(([active]) => active).map(([, code]) => code);
};
