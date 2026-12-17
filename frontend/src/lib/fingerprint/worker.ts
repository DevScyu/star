const scope = self as unknown as { postMessage: (message: unknown) => void };

scope.postMessage({
  user_agent: navigator.userAgent,
  platform: navigator.platform,
  hardware_concurrency: navigator.hardwareConcurrency,
  languages: [...navigator.languages].join(","),
  timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
});
