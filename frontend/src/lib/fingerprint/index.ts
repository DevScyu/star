import { audio } from "./audio";
import { environment } from "./environment";
import { detectContext, probe, protections } from "./findings";
import { graphics } from "./graphics";
import { text } from "./text";
import type { Collector, Context, Payload, Signal } from "./types";

export type * from "./types";

class TimeoutError extends Error {}

const withTimeout = <T>(promise: Promise<T>, milliseconds: number) =>
  new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new TimeoutError()), milliseconds);

    promise.then(resolve, reject).finally(() => clearTimeout(timer));
  });

const run = async (collector: Collector, context: Context): Promise<Signal> => {
  try {
    const outcome = await withTimeout(
      Promise.resolve(collector(context)),
      3000,
    );
    const missing = outcome.value === null || outcome.value === undefined;

    return {
      value: outcome.value ?? null,
      status: outcome.status ?? (missing ? "unsupported" : "ok"),
    };
  } catch (error) {
    return {
      value: null,
      status: error instanceof TimeoutError ? "timeout" : "error",
    };
  }
};

export const collect = async (): Promise<Payload> => {
  const context = await detectContext();
  const pending = probe(context);
  const collectors = { ...graphics, ...audio, ...text, ...environment };

  const entries = await Promise.all(
    Object.entries(collectors).map(
      async ([name, collector]) =>
        [name, await run(collector, context)] as const,
    ),
  );
  const signals: Record<string, Signal> = Object.fromEntries(entries);

  return {
    signals,
    findings: {
      ...(await pending),
      protections: protections(context, signals),
    },
  };
};
