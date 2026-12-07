const columns = 50;
const rows = 30;
const spring = 0.025;
const damping = 0.93;
const spread = 0.18;
const step = 1000 / 60;

function startMembrane(section: HTMLElement, canvas: HTMLCanvasElement) {
  const context = canvas.getContext("2d");
  if (!context) return;
  const ctx = context;

  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const events = new AbortController();
  const options = { signal: events.signal };
  let pointer: { x: number; y: number } | undefined;
  let impulse: typeof pointer;
  let pressed = false;
  let frame = 0;
  let previous = 0;
  let vertices: ReturnType<typeof makeVertices> = [];

  function makeVertices(width: number, height: number) {
    const cx = width / 2;
    const cy = height / 2;
    const maxDist = Math.hypot(cx, cy);
    return Array.from({ length: columns * rows }, (_, index) => {
      const col = index % columns;
      const row = Math.floor(index / columns);
      const x = (col * width) / (columns - 1);
      const y = (row * height) / (rows - 1);
      const center =
        (1 - Math.min(1, (Math.hypot(x - cx, y - cy) / maxDist) * 1.4)) ** 1.5;
      const ellipse =
        ((x - cx) / (width * 0.35)) ** 2 + ((y - cy) / (height * 0.35)) ** 2;
      const r = 130 + 115 * center;
      const g = 130 + 105 * center;
      const b = 140 + 70 * center;
      return {
        col,
        row,
        x,
        y,
        restX: x,
        restY: y,
        vx: 0,
        vy: 0,
        z: 0,
        vz: 0,
        screenY: y,
        center,
        dim: 1 - Math.max(0, 1 - ellipse) * 0.7,
        r,
        g,
        b,
        color: `rgb(${r} ${g} ${b})`,
      };
    });
  }

  function update(time: number) {
    const source = impulse ?? pointer;
    const strong = pressed || impulse !== undefined;
    const radius = strong ? 200 : 130;
    for (const vertex of vertices) {
      if (source) {
        const dx = vertex.x - source.x;
        const dy = vertex.y - source.y;
        const distance = Math.hypot(dx, dy);
        if (distance < radius) {
          const force = (1 - distance / radius) * (strong ? 30 : 15);
          const direction = (force * 0.12) / (distance || 1);
          vertex.vx += dx * direction;
          vertex.vy += dy * direction;
          vertex.vz += force * 0.4;
        }
      }
      const breathe =
        Math.sin(time * 0.6 + vertex.col * 0.15 + vertex.row * 0.12) * 2;
      vertex.vx = (vertex.vx + (vertex.restX - vertex.x) * spring) * damping;
      vertex.vy = (vertex.vy + (vertex.restY - vertex.y) * spring) * damping;
      vertex.vz =
        (vertex.vz + (breathe - vertex.z) * 0.002 - vertex.z * spring * 1.5) *
        damping;
      vertex.x += vertex.vx;
      vertex.y += vertex.vy;
      vertex.z += vertex.vz;
      vertex.screenY = vertex.y - vertex.z * 0.3;
    }
    impulse = undefined;

    // Read only the updated depth, so propagation is independent of iteration order.
    for (const [index, vertex] of vertices.entries()) {
      const { col, row, z } = vertex;
      if (col > 0) vertex.vz += (vertices[index - 1].z - z) * spread;
      if (col < columns - 1) vertex.vz += (vertices[index + 1].z - z) * spread;
      if (row > 0) vertex.vz += (vertices[index - columns].z - z) * spread;
      if (row < rows - 1)
        vertex.vz += (vertices[index + columns].z - z) * spread;
    }
  }

  function draw(context: CanvasRenderingContext2D) {
    context.clearRect(0, 0, section.clientWidth, section.clientHeight);
    context.beginPath();
    for (const [index, vertex] of vertices.entries()) {
      const { col, row, x, screenY } = vertex;
      if (col < columns - 1) {
        const right = vertices[index + 1];
        context.moveTo(x, screenY);
        context.lineTo(right.x, right.screenY);
      }
      if (row < rows - 1) {
        const below = vertices[index + columns];
        context.moveTo(x, screenY);
        context.lineTo(below.x, below.screenY);
      }
    }
    context.strokeStyle = "rgb(255 255 255 / 1.8%)";
    context.lineWidth = 0.5;
    context.stroke();

    for (const {
      x,
      y,
      screenY,
      restX,
      restY,
      z,
      center,
      dim,
      r,
      g,
      b,
      color,
    } of vertices) {
      const displacement = Math.hypot(x - restX, y - restY, z);
      const active = displacement > 0.5 ? displacement * 0.05 : 0;
      const radius = 1 + center + active;
      const alpha =
        Math.max(0.06 + center * 0.18, Math.min(0.9, active)) *
        (pointer ? dim : 1);
      const warm = Math.min(1, Math.max(0, displacement - 3) / 14);
      context.fillStyle = warm
        ? `rgb(${r + (255 - r) * warm} ${g + (252 - g) * warm} ${b + (245 - b) * warm})`
        : color;
      if (displacement > 1.5 || center > 0.4) {
        context.globalAlpha = alpha * 0.12;
        context.beginPath();
        context.arc(x, screenY, radius + 6, 0, 2 * Math.PI);
        context.fill();
      }
      context.globalAlpha = alpha;
      context.beginPath();
      context.arc(x, screenY, radius, 0, 2 * Math.PI);
      context.fill();
    }
    context.globalAlpha = 1;
  }

  function animate(now: number) {
    if (now - previous >= step - 1) {
      update(now / 1000);
      previous = now - (Math.max(0, now - previous - step) % step);
      draw(ctx);
    }
    frame = requestAnimationFrame(animate);
  }

  function reset() {
    cancelAnimationFrame(frame);
    impulse = undefined;
    const width = section.clientWidth;
    const height = section.clientHeight;
    if (!width || !height) return;
    const dpr = devicePixelRatio;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
    vertices = makeVertices(width, height);
    draw(ctx);
    if (!motion.matches) frame = requestAnimationFrame(animate);
  }

  function move(event: PointerEvent) {
    if (event.pointerType === "touch" && !pressed) return;
    const bounds = section.getBoundingClientRect();
    pointer = { x: event.clientX - bounds.left, y: event.clientY - bounds.top };
  }

  function leave() {
    pointer = undefined;
    pressed = false;
  }

  section.addEventListener("pointermove", move, options);
  section.addEventListener("pointerleave", leave, options);
  section.addEventListener(
    "pointerdown",
    event => {
      if (!event.isPrimary || event.button !== 0) return;
      pressed = true;
      move(event);
      impulse = pointer;
    },
    options
  );
  window.addEventListener(
    "pointerup",
    event => {
      if (!event.isPrimary) return;
      pressed = false;
      if (event.pointerType === "touch") leave();
    },
    options
  );
  window.addEventListener("pointercancel", leave, options);
  window.addEventListener("blur", leave, options);
  window.addEventListener("resize", reset, options);
  motion.addEventListener("change", reset, options);
  window.addEventListener(
    "pagehide",
    () => {
      cancelAnimationFrame(frame);
      events.abort();
    },
    { once: true }
  );
  reset();
}

const section = document.querySelector<HTMLElement>("[data-membrane]");
const canvas = section?.querySelector("canvas");
if (section && canvas) {
  startMembrane(section, canvas);
  window.addEventListener("pageshow", event => {
    if (event.persisted) startMembrane(section, canvas);
  });
}
