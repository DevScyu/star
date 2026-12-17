import type { Collector } from "./types";

const renderAudio = async (
  length: number,
  build: (context: OfflineAudioContext) => void,
) => {
  const context = new OfflineAudioContext(1, length, 44100);
  build(context);

  const buffer = await context.startRendering();
  return buffer.getChannelData(0);
};

const oscillate = (context: OfflineAudioContext) => {
  const oscillator = context.createOscillator();
  oscillator.type = "triangle";
  oscillator.frequency.value = 10000;

  const compressor = context.createDynamicsCompressor();
  compressor.threshold.value = -50;
  compressor.knee.value = 40;
  compressor.ratio.value = 12;
  compressor.attack.value = 0;
  compressor.release.value = 0.25;

  oscillator.connect(compressor);
  compressor.connect(context.destination);
  oscillator.start(0);
};

const sum = (samples: Float32Array) => {
  let total = 0;
  for (let index = 4500; index < samples.length; index++) {
    total += Math.abs(samples[index]);
  }

  return total;
};

export const audio: Record<string, Collector> = {
  audio: async () => {
    if (typeof OfflineAudioContext === "undefined") return { value: null };

    const first = sum(await renderAudio(5000, oscillate));
    const second = sum(await renderAudio(5000, oscillate));

    const probe = await renderAudio(256, (context) => {
      const source = context.createConstantSource();
      source.offset.value = 0.5;
      source.connect(context.destination);
      source.start(0);
    });

    if (probe.some((sample) => sample !== 0.5)) {
      return {
        value: first,
        status: "noised",
      };
    }

    if (first !== second) {
      return {
        value: first,
        status: "noised",
      };
    }

    return { value: first };
  },
};
