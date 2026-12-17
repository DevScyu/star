import { hash } from "./hash";
import type { Collector, Outcome } from "./types";

interface GPUAdapterLike {
  info?: Record<string, string>;
  features: Set<string>;
  limits: Record<string, number>;
}

type GPUNavigator = Navigator & {
  gpu?: { requestAdapter: () => Promise<GPUAdapterLike | null> };
};

export const firefox = "mozInnerScreenX" in window;

const untouched = (
  pixels: ArrayLike<number>,
  width: number,
  height: number,
  columns: number,
  expected: number[],
) => {
  for (let row = 0; row < height; row++) {
    for (let column = 0; column < columns; column++) {
      const offset = (row * width + column) * 4;
      const altered = expected.some(
        (channel, index) => pixels[offset + index] !== channel,
      );

      if (altered) return false;
    }
  }

  return true;
};

const render = (draw: (context: CanvasRenderingContext2D) => void) => {
  const canvas = document.createElement("canvas");
  canvas.width = 240;
  canvas.height = 60;

  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return null;

  context.fillStyle = "rgb(250, 128, 20)";
  context.fillRect(0, 0, 240, 60);
  draw(context);

  const pixels = context.getImageData(0, 0, 240, 60).data;
  return {
    hash: hash(pixels),
    clean: untouched(pixels, 240, 60, 40, [250, 128, 20, 255]),
  };
};

const drawText = (context: CanvasRenderingContext2D) => {
  context.textBaseline = "alphabetic";
  context.fillStyle = "#069";
  context.font = '15px "Times New Roman", serif';
  context.fillText("Cwm fjordbank gly \u{1F603}", 50, 22);

  context.fillStyle = "rgba(102, 204, 0, 0.7)";
  context.font = "16px Arial, sans-serif";
  context.fillText("Cwm fjordbank gly \u{1F603}", 52, 46);
};

const drawGeometry = (context: CanvasRenderingContext2D) => {
  context.globalCompositeOperation = "multiply";

  const circles: [string, number, number][] = [
    ["#f2f", 90, 28],
    ["#2ff", 120, 28],
    ["#ff2", 105, 42],
  ];

  for (const [color, x, y] of circles) {
    context.fillStyle = color;
    context.beginPath();
    context.arc(x, y, 20, 0, Math.PI * 2, true);
    context.closePath();
    context.fill();
  }

  context.fillStyle = "#f9c";
  context.beginPath();
  context.arc(190, 30, 25, 0, Math.PI * 2, true);
  context.arc(190, 30, 12, 0, Math.PI * 2, true);
  context.fill("evenodd");
};

const webglContext = () => {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;

  return canvas.getContext("webgl", {
    preserveDrawingBuffer: true,
    antialias: false,
  });
};

const parameter = (
  gl: WebGLRenderingContext | WebGL2RenderingContext,
  name: string,
) => {
  const value = gl.getParameter(gl[name as keyof typeof gl] as number);

  return ArrayBuffer.isView(value)
    ? Array.from(value as Float32Array)
    : (value ?? null);
};

const compile = (gl: WebGLRenderingContext, body: string) => {
  const program = gl.createProgram();
  const sources: [number, string][] = [
    [
      gl.VERTEX_SHADER,
      "attribute vec2 p; varying vec2 v; void main() { v = p; gl_Position = vec4(p, 0.0, 1.0); }",
    ],
    [
      gl.FRAGMENT_SHADER,
      `#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\nvarying vec2 v; void main() { ${body} }`,
    ],
  ];

  for (const [type, source] of sources) {
    const shader = gl.createShader(type);
    if (!shader) return null;

    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }

  gl.linkProgram(program);
  return gl.getProgramParameter(program, gl.LINK_STATUS) ? program : null;
};

const draw = (
  gl: WebGLRenderingContext,
  program: WebGLProgram,
  vertices: number[],
) => {
  gl.viewport(0, 0, 64, 64);
  gl.clearColor(0.2, 0.4, 0.6, 1);
  gl.clear(gl.COLOR_BUFFER_BIT);

  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.STATIC_DRAW);

  const location = gl.getAttribLocation(program, "p");
  gl.enableVertexAttribArray(location);
  gl.vertexAttribPointer(location, 2, gl.FLOAT, false, 0, 0);
  gl.drawArrays(gl.TRIANGLES, 0, 3);

  const pixels = new Uint8Array(64 * 64 * 4);
  gl.readPixels(0, 0, 64, 64, gl.RGBA, gl.UNSIGNED_BYTE, pixels);

  return pixels;
};

export const graphics: Record<string, Collector> = {
  canvas: () => {
    const first = render(drawText);
    const second = render(drawText);
    const geometry = render(drawGeometry);

    if (!first || !second || !geometry) return { value: null };

    const value = { text: first.hash, geometry: geometry.hash };
    if (!first.clean || !geometry.clean) {
      return { value, status: "noised" };
    }

    if (first.hash !== second.hash) {
      return { value, status: "noised" };
    }

    return { value };
  },

  webgl: (context) => {
    const gl = webglContext();
    if (!gl) return { value: null };

    const debug = firefox ? null : gl.getExtension("WEBGL_debug_renderer_info");
    const renderer = gl.getParameter(gl.RENDERER);
    const vendor = gl.getParameter(gl.VENDOR);

    const anisotropy = gl.getExtension("EXT_texture_filter_anisotropic");

    for (const name of [
      "WEBGL_compressed_texture_s3tc",
      "WEBGL_compressed_texture_s3tc_srgb",
      "WEBGL_compressed_texture_etc",
      "WEBGL_compressed_texture_etc1",
      "WEBGL_compressed_texture_astc",
      "WEBGL_compressed_texture_pvrtc",
      "EXT_texture_compression_bptc",
      "EXT_texture_compression_rgtc",
    ]) {
      gl.getExtension(name);
    }

    const webgl2 = document.createElement("canvas").getContext("webgl2");

    const parameters = Object.fromEntries(
      [
        "MAX_TEXTURE_SIZE",
        "MAX_CUBE_MAP_TEXTURE_SIZE",
        "MAX_RENDERBUFFER_SIZE",
        "MAX_VERTEX_ATTRIBS",
        "MAX_VERTEX_UNIFORM_VECTORS",
        "MAX_VARYING_VECTORS",
        "MAX_FRAGMENT_UNIFORM_VECTORS",
        "MAX_TEXTURE_IMAGE_UNITS",
        "MAX_VERTEX_TEXTURE_IMAGE_UNITS",
        "MAX_COMBINED_TEXTURE_IMAGE_UNITS",
        "MAX_VIEWPORT_DIMS",
        "ALIASED_LINE_WIDTH_RANGE",
        "ALIASED_POINT_SIZE_RANGE",
        "SUBPIXEL_BITS",
        "DEPTH_BITS",
        "STENCIL_BITS",
      ].map((name) => [name.toLowerCase(), parameter(gl, name)]),
    );

    parameters.max_anisotropy = anisotropy
      ? gl.getParameter(anisotropy.MAX_TEXTURE_MAX_ANISOTROPY_EXT)
      : null;

    parameters.compressed_formats = Array.from(
      gl.getParameter(gl.COMPRESSED_TEXTURE_FORMATS) as Uint32Array,
    ).sort((first, second) => first - second);

    parameters.webgl2 = webgl2
      ? Object.fromEntries(
          [
            "MAX_3D_TEXTURE_SIZE",
            "MAX_ARRAY_TEXTURE_LAYERS",
            "MAX_COLOR_ATTACHMENTS",
            "MAX_DRAW_BUFFERS",
            "MAX_SAMPLES",
            "MAX_UNIFORM_BUFFER_BINDINGS",
            "MAX_UNIFORM_BLOCK_SIZE",
            "MAX_COMBINED_UNIFORM_BLOCKS",
            "MAX_VERTEX_UNIFORM_COMPONENTS",
            "MAX_FRAGMENT_UNIFORM_COMPONENTS",
            "MAX_COMBINED_VERTEX_UNIFORM_COMPONENTS",
            "MAX_COMBINED_FRAGMENT_UNIFORM_COMPONENTS",
            "MAX_VARYING_COMPONENTS",
            "MAX_VERTEX_OUTPUT_COMPONENTS",
            "MAX_FRAGMENT_INPUT_COMPONENTS",
            "MAX_TRANSFORM_FEEDBACK_INTERLEAVED_COMPONENTS",
            "MAX_ELEMENT_INDEX",
            "MAX_ELEMENTS_VERTICES",
            "MAX_ELEMENTS_INDICES",
            "MAX_TEXTURE_LOD_BIAS",
            "MIN_PROGRAM_TEXEL_OFFSET",
            "MAX_PROGRAM_TEXEL_OFFSET",
            "UNIFORM_BUFFER_OFFSET_ALIGNMENT",
          ].map((name) => [name.toLowerCase(), parameter(webgl2, name)]),
        )
      : null;

    const precision = Object.fromEntries(
      ["VERTEX_SHADER", "FRAGMENT_SHADER"].flatMap((shader) =>
        [
          "LOW_FLOAT",
          "MEDIUM_FLOAT",
          "HIGH_FLOAT",
          "LOW_INT",
          "MEDIUM_INT",
          "HIGH_INT",
        ].map((kind) => {
          const format = gl.getShaderPrecisionFormat(
            gl[shader as keyof WebGLRenderingContext] as number,
            gl[kind as keyof WebGLRenderingContext] as number,
          );

          return [
            `${shader}_${kind}`.toLowerCase(),
            format
              ? [format.rangeMin, format.rangeMax, format.precision]
              : null,
          ];
        }),
      ),
    );

    const value = {
      vendor,
      renderer,
      version: gl.getParameter(gl.VERSION),
      shading_language: gl.getParameter(gl.SHADING_LANGUAGE_VERSION),
      unmasked_vendor: debug
        ? gl.getParameter(debug.UNMASKED_VENDOR_WEBGL)
        : vendor,
      unmasked_renderer: debug
        ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL)
        : renderer,
      parameters,
      precision,
      extensions: (gl.getSupportedExtensions() ?? []).sort(),
    };

    if (context.resistFingerprinting) {
      return {
        value,
        status: "spoofed",
      };
    }

    return { value };
  },

  webgl_render: () => {
    const gl = webglContext();
    if (!gl) return { value: null };

    const scene = compile(
      gl,
      "gl_FragColor = vec4(fract(sin(dot(v, vec2(12.9898, 78.233))) * 43758.5453), v.x * 0.5 + 0.5, cos(v.y * 7.0) * 0.5 + 0.5, 1.0);",
    );

    const math = compile(
      gl,
      "float t = (v.x + 1.0) * 3.14159 + (v.y + 1.0) * 0.37; gl_FragColor = vec4(fract(exp(t) * 1013.0 + log(t + 0.0013) * 997.0), fract(tan(t * 1.7) * 991.0), fract(pow(t, 2.71) * 983.0 + atan(t, 0.3) * 977.0), 1.0);",
    );

    if (!scene || !math) {
      return {
        value: null,
        status: "error",
      };
    }

    const triangle = [-0.5, -0.9, 0.9, -0.9, 0.2, 0.9];
    const fullscreen = [-1, -1, 3, -1, -1, 3];

    const first = draw(gl, scene, triangle);
    const second = draw(gl, scene, triangle);
    const precise = [draw(gl, math, fullscreen), draw(gl, math, fullscreen)];

    const value = { scene: hash(first), math: hash(precise[0]) };

    if (!untouched(first, 64, 64, 12, [51, 102, 153, 255])) {
      return { value, status: "noised" };
    }

    if (value.scene !== hash(second) || value.math !== hash(precise[1])) {
      return { value, status: "noised" };
    }

    return { value };
  },

  webgpu: async () => {
    const gpu = (navigator as GPUNavigator).gpu;
    if (!gpu) return { value: null };

    const adapter = await gpu.requestAdapter();
    if (!adapter) return { value: null };

    return {
      value: {
        vendor: adapter.info?.vendor ?? null,
        architecture: adapter.info?.architecture ?? null,
        device: adapter.info?.device ?? null,
        description: adapter.info?.description ?? null,
        features: [...adapter.features].sort(),
        limits: Object.fromEntries(
          [
            "maxTextureDimension2D",
            "maxTextureArrayLayers",
            "maxBindGroups",
            "maxBufferSize",
            "maxStorageBufferBindingSize",
            "maxUniformBufferBindingSize",
            "maxComputeWorkgroupSizeX",
            "maxComputeInvocationsPerWorkgroup",
            "maxComputeWorkgroupStorageSize",
          ].map((name) => [name, adapter.limits[name] ?? null]),
        ),
      },
    };
  },
};
