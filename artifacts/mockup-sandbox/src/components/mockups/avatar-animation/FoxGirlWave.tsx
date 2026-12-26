import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";

// Test: the single transparent avatar is bent on a fine mesh, so no cut-out parts
// (and therefore no holes) are needed. All coordinates are in the 1024px artwork.
const SIZE = 1024;
const CELLS = 72;
const DURATION = 2; // seconds

const clamp = (v: number) => Math.min(1, Math.max(0, v));
/** 0 at a, 1 at b, smooth in between (a may be larger than b). */
const ramp = (a: number, b: number, v: number) => {
  const x = clamp((v - a) / (b - a));
  return x * x * (3 - 2 * x);
};
/** Progress 0..1 of the time window [from, to]. */
const span = (t: number, from: number, to: number) => clamp((t - from) / (to - from));

function rotate(x: number, y: number, px: number, py: number, angle: number) {
  const c = Math.cos(angle), s = Math.sin(angle);
  return [px + (x - px) * c - (y - py) * s, py + (x - px) * s + (y - py) * c];
}

// Paw and forearm are their own layer, so waving never drags the cheek fur.
const ELBOW: [number, number] = [318, 548];
const PAW_OUTLINE = [[170, 395], [255, 398], [280, 428], [298, 436], [311, 444], [318, 456], [317, 480], [312, 496], [326, 508], [345, 525], [340, 570], [300, 580], [262, 545], [170, 525]];

function splitLayers(image: HTMLImageElement) {
  const layer = () => {
    const c = document.createElement("canvas");
    c.width = c.height = SIZE;
    return [c, c.getContext("2d")!] as const;
  };
  const outline = (ctx: CanvasRenderingContext2D) => {
    ctx.beginPath();
    PAW_OUTLINE.forEach(([x, y]) => ctx.lineTo(x, y));
    ctx.closePath();
  };
  const [body, b] = layer();
  b.drawImage(image, 0, 0, SIZE, SIZE);
  b.globalCompositeOperation = "destination-out";
  outline(b);
  b.fill();
  // Keep the elbow underneath so no gap opens at the joint.
  b.globalCompositeOperation = "source-over";
  b.save();
  b.beginPath();
  b.arc(ELBOW[0], ELBOW[1], 30, 0, Math.PI * 2);
  b.clip();
  b.drawImage(image, 0, 0, SIZE, SIZE);
  b.restore();
  const [paw, p] = layer();
  outline(p);
  p.clip();
  p.drawImage(image, 0, 0, SIZE, SIZE);
  return [body, paw];
}

function pose(x: number, y: number, t: number, isPaw: boolean): [number, number] {
  let X = x, Y = y;
  const move = (w: number, px: number, py: number, angle: number) => {
    if (w <= 0 || angle === 0) return;
    const [nx, ny] = rotate(X, Y, px, py, angle);
    X += (nx - X) * w;
    Y += (ny - Y) * w;
  };

  // Waving paw: two waves around the elbow.
  if (isPaw) {
    const waveT = span(t, 0.45, 1.65);
    const wave = Math.sin(waveT * Math.PI * 4) * Math.sin(waveT * Math.PI) * 0.34;
    move(1, ELBOW[0], ELBOW[1], wave);
  }

  // Tail wags from the hip; the hand in front of it stays still.
  const wag = Math.sin(span(t, 0.2, 1.9) * Math.PI * 6) * Math.sin(span(t, 0.2, 1.9) * Math.PI) * 0.17;
  const tail = ramp(585, 790, x) * ramp(575, 640, y) * ramp(55, 120, Math.hypot(x - 645, y - 660));
  if (!isPaw) move(tail, 545, 790, wag);

  // Happy head tilt.
  const tilt = Math.sin(span(t, 0.5, 1.8) * Math.PI) * 0.055;
  const head = ramp(505, 420, y) * ramp(285, 345, x + Math.max(0, 400 - y) * 2);
  if (!isPaw) move(head, 490, 480, tilt);

  // Ears flick twice.
  const flick = Math.sin(span(t, 0.95, 1.5) * Math.PI * 4) * 0.16;
  move(ramp(235, 130, y) * ramp(470, 420, x), 400, 225, -flick);
  move(ramp(240, 135, y) * ramp(525, 575, x), 610, 235, flick);

  // Little joy hop with anticipation and soft landing.
  const hop = Math.sin(span(t, 0.16, 0.56) * Math.PI) * 58;
  const squash =
    Math.sin(span(t, 0, 0.16) * Math.PI) * 0.06 -
    Math.sin(span(t, 0.16, 0.42) * Math.PI) * 0.045 +
    Math.sin(span(t, 0.56, 0.78) * Math.PI) * 0.055;
  const foot = 925;
  X = 512 + (X - 512) * (1 + squash * 0.7);
  Y = foot + (Y - foot) * (1 - squash) - hop;
  return [X, Y];
}

function createRenderer(canvas: HTMLCanvasElement, image: HTMLImageElement) {
  const gl = canvas.getContext("webgl", { premultipliedAlpha: true, preserveDrawingBuffer: true });
  if (!gl) return null;
  const shader = (type: number, source: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, source);
    gl.compileShader(s);
    return s;
  };
  const program = gl.createProgram()!;
  gl.attachShader(program, shader(gl.VERTEX_SHADER,
    "attribute vec2 p; attribute vec2 uv; varying vec2 v; void main(){v=uv; gl_Position=vec4(p/512.0*vec2(1.0,-1.0)+vec2(-1.0,1.0),0.0,1.0);}"));
  gl.attachShader(program, shader(gl.FRAGMENT_SHADER,
    "precision mediump float; uniform sampler2D s; varying vec2 v; void main(){gl_FragColor=texture2D(s,v);}"));
  gl.linkProgram(program);
  gl.useProgram(program);

  const uv: number[] = [], rest: [number, number][] = [], index: number[] = [];
  for (let j = 0; j <= CELLS; j++)
    for (let i = 0; i <= CELLS; i++) {
      uv.push(i / CELLS, j / CELLS);
      rest.push([(i / CELLS) * SIZE, (j / CELLS) * SIZE]);
    }
  for (let j = 0; j < CELLS; j++)
    for (let i = 0; i < CELLS; i++) {
      const a = j * (CELLS + 1) + i, b = a + CELLS + 1;
      index.push(a, a + 1, b, a + 1, b + 1, b);
    }

  const attribute = (name: string, buffer: WebGLBuffer) => {
    const location = gl.getAttribLocation(program, name);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.enableVertexAttribArray(location);
    gl.vertexAttribPointer(location, 2, gl.FLOAT, false, 0, 0);
  };
  const uvBuffer = gl.createBuffer()!, positions = gl.createBuffer()!;
  gl.bindBuffer(gl.ARRAY_BUFFER, uvBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(uv), gl.STATIC_DRAW);
  attribute("uv", uvBuffer);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(index), gl.STATIC_DRAW);

  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const textures = splitLayers(image).map((source) => {
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return texture;
  });

  return (t: number) => {
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT);
    textures.forEach((texture, layer) => {
      const data = new Float32Array(rest.length * 2);
      rest.forEach(([x, y], i) => data.set(pose(x, y, t, layer === 1), i * 2));
      gl.bindBuffer(gl.ARRAY_BUFFER, positions);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
      attribute("p", positions);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.drawElements(gl.TRIANGLES, index.length, gl.UNSIGNED_SHORT, 0);
    });
  };
}

export function FoxGirlWave() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawRef = useRef<((t: number) => void) | null>(null);
  const frameRef = useRef(0);
  const [slow, setSlow] = useState(false);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState(false);

  const play = useCallback((speed: number) => {
    cancelAnimationFrame(frameRef.current);
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(DURATION, ((now - start) / 1000) * speed);
      drawRef.current?.(t);
      if (t < DURATION) frameRef.current = requestAnimationFrame(tick);
    };
    frameRef.current = requestAnimationFrame(tick);
  }, []);

  useEffect(() => {
    const image = new Image();
    let cancelled = false;
    let timer = 0;
    const scrub = (event: Event) => {
      cancelAnimationFrame(frameRef.current);
      drawRef.current?.((event as CustomEvent<number>).detail);
    };
    window.addEventListener("avatar-export-frame", scrub);
    image.onload = () => {
      if (cancelled || !canvasRef.current) return;
      drawRef.current = createRenderer(canvasRef.current, image);
      if (!drawRef.current) { setError(true); return; }
      setReady(true);
      canvasRef.current.dataset.ready = "true";
      const still = new URLSearchParams(location.search).get("t");
      drawRef.current?.(still ? Number(still) : 0);
      // Play once, after the avatar has finished loading.
      if (!still && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) timer = window.setTimeout(() => play(1), 500);
    };
    image.onerror = () => { if (!cancelled) setError(true); };
    image.src = "/__mockup/images/fox-girl.webp";
    return () => {
      cancelled = true;
      clearTimeout(timer);
      cancelAnimationFrame(frameRef.current);
      window.removeEventListener("avatar-export-frame", scrub);
    };
  }, [play]);

  const button: CSSProperties = {
    flex: 1, padding: "13px 0", borderRadius: 14, border: "1px solid rgba(255,255,255,.25)",
    background: "rgba(20,30,50,.85)", color: "#fff", fontWeight: 800, fontSize: 15, cursor: "pointer",
  };

  return (
    <div style={{ minHeight: "100dvh", background: "#0f1a2e", display: "flex", justifyContent: "center", fontFamily: "Nunito, system-ui, sans-serif" }}>
      <div style={{ width: "100%", maxWidth: 390, padding: 16 }}>
        <div style={{ color: "#c6d9ed", fontSize: 12, fontWeight: 800, letterSpacing: ".08em", marginBottom: 12 }}>FUCHSMÄDCHEN · TRANSPARENTER EXPORT</div>
        <div style={{ position: "relative", borderRadius: 24, overflow: "hidden", aspectRatio: "1", backgroundColor: "#d9e2ec", backgroundImage: "conic-gradient(#aebdcd 25%, transparent 0 50%, #aebdcd 0 75%, transparent 0)", backgroundSize: "28px 28px" }}>
          <canvas ref={canvasRef} width={SIZE} height={SIZE} aria-label="Fuchsmädchen winkt" onClick={() => play(slow ? 0.35 : 1)}
            style={{ position: "absolute", inset: 0, width: "100%", height: "100%", cursor: "pointer" }} />
          {!ready && <div role="status" style={{ position: "absolute", inset: 0, display: "grid", placeContent: "center", color: "#24394f" }}>{error ? <button onClick={() => location.reload()}>Erneut laden</button> : "Avatar wird geladen …"}</div>}
        </div>
        <div style={{ display: "flex", gap: 10, marginTop: 14 }}>
          <button disabled={!ready} style={button} onClick={() => { setSlow(false); play(1); }}>Nochmal abspielen</button>
          <button disabled={!ready} style={button} onClick={() => { setSlow(true); play(0.35); }}>Zeitlupe</button>
        </div>
        <a href="/__mockup/images/fox-girl-wave-transparent.webp" download="fuchsmaedchen-animation-transparent.webp" style={{ ...button, display: "block", textAlign: "center", textDecoration: "none", marginTop: 12, background: "#b9e9ed", color: "#14323f", border: 0 }}>Animation herunterladen</a>
        <p style={{ color: "#b1c1d5", fontSize: 13, lineHeight: 1.65 }}>Animierte WebP · 512 × 512 px · 2 Sekunden · einmalig<br />Das Schachbrett zeigt die Transparenz und ist nicht in der Datei enthalten. Kein Name, kein Rahmen, kein Hintergrund.</p>
        <p style={{ color: "#9fb0c8", fontSize: 12 }}>Nur eine Testvorschau – noch nicht im Dashboard eingebaut.</p>
      </div>
    </div>
  );
}
