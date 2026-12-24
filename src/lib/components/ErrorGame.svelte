<script lang="ts">
  import { t } from "#lib/i18n.svelte.ts";
  import { unlockTheme } from "#lib/unlockTheme.ts";
  import { onMount } from "svelte";

  const HEIGHT = 216;
  const GROUND = 184;
  const SNAIL_X = 28;
  const SNAIL_SIZE = 36;
  const GRAVITY = 0.62;
  const JUMP_VELOCITY = 10.6;
  const JUMP_CUT = 0.45;
  const COYOTE_MS = 90;
  const BUFFER_MS = 120;
  const START_SPEED = 4.6;
  const MAX_SPEED = 13;
  const STEP = 1000 / 60;

  interface Obstacle {
    x: number;
    w: number;
    h: number;
    dots: number;
  }

  interface Pebble {
    x: number;
    y: number;
    w: number;
  }

  type Colors = Record<
    "fg" | "muted" | "primary" | "border" | "input" | "card",
    string
  >;

  const SNAIL_PATHS = [
    "M2 13a6 6 0 1 0 12 0 4 4 0 1 0-8 0 2 2 0 0 0 4 0",
    "M2 21h12c4.4 0 8-3.6 8-8V7a2 2 0 1 0-4 0v6",
    "M18 3 19.1 5.2",
    "M22 3 20.9 5.2",
  ];

  let canvas = $state<HTMLCanvasElement>();
  let wrapper = $state<HTMLDivElement>();
  let phase = $state("idle");
  let milestone = $state(false);
  let score = $state(0);
  let best = $state(0);
  let newBest = $state(false);

  let width = 384;
  let ctx: CanvasRenderingContext2D;
  let snailPaths: Path2D[] = [];
  let colors = {} as Colors;
  let frame = 0;
  let accumulator = 0;
  let lastTime = 0;

  let y = 0;
  let prevY = 0;
  let vy = 0;
  let grounded = true;
  let lastGrounded = 0;
  let jumpQueued = -Infinity;
  let squash = 0;
  let speed = START_SPEED;
  let distance = 0;
  let clock = 0;
  let renderClock = 0;
  let shake = 0;
  let flash = 0;
  let nextGap = 0;
  let obstacles: Obstacle[] = [];
  let trail: { x: number; life: number }[] = [];
  let pebbles: Pebble[] = [];

  const reducedMotion =
    typeof matchMedia !== "undefined" &&
    matchMedia("(prefers-reduced-motion: reduce)").matches;

  function readColors() {
    const style = getComputedStyle(document.documentElement);
    const get = (name: string) => style.getPropertyValue(name).trim();
    colors = {
      fg: get("--theme-foreground"),
      muted: get("--theme-muted"),
      primary: get("--theme-primary"),
      border: get("--theme-border"),
      input: get("--theme-input"),
      card: get("--theme-card"),
    };
  }

  function resize() {
    if (!canvas || !wrapper) return;
    width = Math.max(240, Math.round(wrapper.clientWidth));
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(HEIGHT * dpr);
    canvas.style.height = HEIGHT + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (pebbles.length === 0) seedScenery();
    draw();
  }

  function seedScenery() {
    pebbles = Array.from({ length: 24 }, () => ({
      x: Math.random() * 1200,
      y: GROUND + 6 + Math.random() * 18,
      w: 2 + Math.random() * 6,
    }));
  }

  function reset() {
    y = 0;
    prevY = 0;
    vy = 0;
    grounded = true;
    lastGrounded = 0;
    jumpQueued = -Infinity;
    squash = 0;
    speed = START_SPEED;
    distance = 0;
    clock = 0;
    shake = 0;
    flash = 0;
    trail = [];
    obstacles = [];
    nextGap = width * 0.75;
    score = 0;
    newBest = false;
  }

  function start() {
    reset();
    phase = "playing";
    lastTime = 0;
    accumulator = 0;
  }

  function press() {
    unlockTheme("Snail");
    if (phase === "over") {
      if (clock - overAt < 350) return;
      start();
    } else if (phase === "idle") {
      start();
    }
    jumpQueued = clock;
  }

  function release() {
    if (phase === "playing" && !grounded && vy > 0) vy *= JUMP_CUT;
  }

  let overAt = 0;

  function spawn() {
    const roll = Math.random();
    const tall = speed > 6 && roll < 0.3;
    const pair = speed > 7.5 && roll > 0.78;
    const count = pair ? 2 : 1;
    const h = tall ? 40 : 28 + Math.random() * 6;
    const w = tall ? 26 : 30 + Math.random() * 10;
    for (let i = 0; i < count; i++) {
      obstacles.push({
        x: width + 10 + i * (w + 4),
        w,
        h: i === 1 ? 26 : h,
        dots: 2 + Math.floor(Math.random() * 2),
      });
    }
    const minGap = 170 + speed * 16;
    nextGap = minGap + Math.random() * (140 + speed * 6);
  }

  function update() {
    clock += STEP;
    flash = Math.max(0, flash - STEP);
    shake = Math.max(0, shake - STEP);
    squash *= 0.82;
    if (milestone !== flash > 0) milestone = flash > 0;

    prevY = y;
    if (phase !== "playing") return;

    speed = Math.min(MAX_SPEED, START_SPEED + distance / 2600);
    distance += speed;
    const nextScore = Math.floor(distance / 18);
    if (Math.floor(nextScore / 100) > Math.floor(score / 100)) flash = 600;
    score = nextScore;

    const canJump = grounded || clock - lastGrounded <= COYOTE_MS;
    if (clock - jumpQueued <= BUFFER_MS && canJump) {
      vy = JUMP_VELOCITY;
      grounded = false;
      lastGrounded = -Infinity;
      jumpQueued = -Infinity;
      squash = -0.22;
    }

    if (!grounded) {
      vy -= GRAVITY;
      y += vy;
      if (y <= 0) {
        y = 0;
        vy = 0;
        grounded = true;
        squash = 0.28;
      }
    }
    if (grounded) lastGrounded = clock;

    if (grounded && frame % 3 === 0) {
      trail.push({ x: SNAIL_X + 4, life: 1 });
    }
    for (const t of trail) {
      t.x -= speed;
      t.life -= 0.012;
    }
    trail = trail.filter((t) => t.life > 0 && t.x > -10);

    for (const o of obstacles) o.x -= speed;
    obstacles = obstacles.filter((o) => o.x + o.w > -20);
    const last = obstacles[obstacles.length - 1];
    if (!last || width - (last.x + last.w) >= nextGap) spawn();

    const unit = SNAIL_SIZE / 24;
    const base = GROUND - y - unit;
    const hitCircles = [
      { x: SNAIL_X + 10 * unit, y: base - 8 * unit, r: 7.2 * unit },
      { x: SNAIL_X + 20 * unit, y: base - 12 * unit, r: 2.4 * unit },
      { x: SNAIL_X + 18.5 * unit, y: base - 4 * unit, r: 3 * unit },
    ];
    for (const o of obstacles) {
      const left = o.x + 2;
      const right = o.x + o.w - 2;
      const top = GROUND - o.h + 2;
      for (const c of hitCircles) {
        const nx = Math.max(left, Math.min(c.x, right));
        const ny = Math.max(top, Math.min(c.y, GROUND));
        if ((c.x - nx) ** 2 + (c.y - ny) ** 2 < c.r * c.r) {
          die();
          return;
        }
      }
    }
  }

  function die() {
    phase = "over";
    overAt = clock;
    shake = reducedMotion ? 0 : 260;
    if (score > best) {
      best = score;
      newBest = score > 0;
      try {
        localStorage.setItem("snailHighScore", String(best));
      } catch {}
    }
  }

  function roundRect(x: number, yy: number, w: number, h: number, r: number) {
    ctx.beginPath();
    ctx.roundRect(x, yy, w, h, r);
  }

  function drawWindow(o: Obstacle, shift: number) {
    const top = GROUND - o.h;
    const x = o.x + shift;
    ctx.lineWidth = 2;
    ctx.strokeStyle = colors.fg;
    ctx.fillStyle = colors.card;
    roundRect(x, top, o.w, o.h, 5);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, top + 9);
    ctx.lineTo(x + o.w, top + 9);
    ctx.stroke();
    ctx.fillStyle = colors.fg;
    for (let i = 0; i < o.dots; i++) {
      ctx.beginPath();
      ctx.arc(x + 5.5 + i * 4.5, top + 4.8, 1.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.lineWidth = 2;
    const mx = x + o.w / 2;
    const my = top + 9 + (o.h - 9) / 2;
    ctx.beginPath();
    ctx.moveTo(mx - 4, my - 4);
    ctx.lineTo(mx + 4, my + 4);
    ctx.moveTo(mx + 4, my - 4);
    ctx.lineTo(mx - 4, my + 4);
    ctx.stroke();
  }

  function drawSnail(drawY: number) {
    const scale = SNAIL_SIZE / 24;
    const crawl =
      phase === "playing" && grounded && !reducedMotion
        ? Math.sin(renderClock / 70) * 0.04
        : 0;
    const sx = 1 + squash + crawl;
    const sy = 1 - squash - crawl;
    ctx.save();
    ctx.translate(SNAIL_X + SNAIL_SIZE / 2, GROUND - drawY - scale);
    ctx.scale(sx, sy);
    if (!grounded) ctx.rotate(Math.max(-0.25, Math.min(0.25, -vy * 0.025)));
    ctx.translate(-SNAIL_SIZE / 2, -21 * scale);
    ctx.scale(scale, scale);
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.fillStyle = colors.card;
    ctx.beginPath();
    ctx.arc(10, 13, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = colors.fg;
    ctx.stroke();
    for (const p of snailPaths) ctx.stroke(p);
    ctx.restore();
  }

  function draw(alpha = 1) {
    if (!ctx) return;
    renderClock = clock + alpha * STEP;
    ctx.save();
    ctx.clearRect(0, 0, width, HEIGHT);
    if (shake > 0) {
      const k = (shake / 260) * 3;
      ctx.translate((Math.random() - 0.5) * k, (Math.random() - 0.5) * k);
    }

    const shift = phase === "playing" ? speed * (1 - alpha) : 0;
    const scroll = distance - shift;

    ctx.strokeStyle = colors.input;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, GROUND + 1);
    ctx.lineTo(width, GROUND + 1);
    ctx.stroke();

    ctx.strokeStyle = colors.border;
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    for (const p of pebbles) {
      const x = (((p.x - scroll) % 1200) + 1200) % 1200;
      if (x > width + 10) continue;
      ctx.beginPath();
      ctx.moveTo(x, p.y);
      ctx.lineTo(x + p.w, p.y);
      ctx.stroke();
    }

    ctx.fillStyle = colors.primary;
    for (const t of trail) {
      ctx.globalAlpha = t.life * 0.35;
      ctx.beginPath();
      ctx.ellipse(t.x + shift, GROUND - 0.5, 3, 1.4, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    for (const o of obstacles) drawWindow(o, shift);
    drawSnail(prevY + (y - prevY) * alpha);
    ctx.restore();
  }

  function loop(time: number) {
    if (!lastTime) lastTime = time;
    accumulator += Math.min(100, time - lastTime);
    lastTime = time;
    while (accumulator >= STEP) {
      update();
      accumulator -= STEP;
      frame++;
    }
    if (frame % 30 === 0) readColors();
    draw(accumulator / STEP);
    raf = requestAnimationFrame(loop);
  }

  let raf = 0;

  const JUMP_KEYS = ["Space", "ArrowUp", "KeyW"];

  function handleKeydown(event: KeyboardEvent) {
    if (!JUMP_KEYS.includes(event.code)) return;
    const target = event.target;
    if (target instanceof HTMLElement && target.closest("input, textarea"))
      return;
    if (event.code !== "KeyW") event.preventDefault();
    if (!event.repeat) press();
  }

  function handleKeyup(event: KeyboardEvent) {
    if (JUMP_KEYS.includes(event.code)) release();
  }

  function handleVisibility() {
    lastTime = 0;
    accumulator = 0;
  }

  onMount(() => {
    if (!canvas || !wrapper) return;
    ctx = canvas.getContext("2d")!;
    snailPaths = SNAIL_PATHS.map((d) => new Path2D(d));
    try {
      best = parseInt(localStorage.getItem("snailHighScore") ?? "0", 10) || 0;
    } catch {}
    readColors();
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(wrapper);
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
    };
  });
</script>

<svelte:window onkeydown={handleKeydown} onkeyup={handleKeyup} />
<svelte:document onvisibilitychange={handleVisibility} />

<div bind:this={wrapper} class="relative w-full max-w-xl select-none">
  <canvas
    bind:this={canvas}
    class="block w-full touch-none cursor-pointer"
    aria-label={t("errors.snailRunnerPressSpaceOr")}
    onpointerdown={(e) => {
      e.preventDefault();
      press();
    }}
    onpointerup={release}
    onpointercancel={release}
  ></canvas>

  <div
    class="pointer-events-none absolute top-1 right-2 flex gap-4 text-sm tabular-nums"
  >
    {#if best > 0}
      <span>{t("errorGame.best", { score: best })}</span>
    {/if}
    {#if phase !== "idle"}
      <span
        class={[
          "font-medium transition-opacity",
          phase === "playing" &&
            score > 0 &&
            score % 100 < 6 &&
            "animate-pulse",
        ]}
      >
        {score}
      </span>
    {/if}
  </div>

  {#if phase !== "playing"}
    <div
      class="pointer-events-none absolute inset-x-0 top-0 bottom-8 flex flex-col items-center justify-center gap-0.5 text-sm"
    >
      {#if phase === "over"}
        <p class="font-medium">
          {newBest
            ? t("errorGame.newBest", { score })
            : t("errorGame.score", { score })}
        </p>
      {/if}
      <p class="text-muted">
        <span class="hidden sm:inline">
          {phase === "over"
            ? t("errorGame.pressToRetry")
            : t("errorGame.pressToStart")}
        </span>
        <span class="sm:hidden">
          {phase === "over"
            ? t("errorGame.tapToRetry")
            : t("errorGame.tapToStart")}
        </span>
      </p>
    </div>
  {/if}
</div>
