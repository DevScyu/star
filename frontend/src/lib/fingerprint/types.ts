export type Status =
  "ok" | "noised" | "spoofed" | "unsupported" | "error" | "timeout";

export interface Signal {
  value: unknown;
  status: Status;
}

export interface Outcome {
  value: unknown;
  status?: Status;
}

export interface Context {
  brave: boolean;
  resistFingerprinting: boolean;
}

export type Collector = (context: Context) => Outcome | Promise<Outcome>;

export interface Findings {
  automation: string[];
  tampering: string[];
  inconsistencies: string[];
  protections: string[];
}

export interface Payload {
  signals: Record<string, Signal>;
  findings: Findings;
}
