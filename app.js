"use strict";

const canvas = document.querySelector("#universe");
const ctx = canvas.getContext("2d");
const gravityInput = document.querySelector("#gravity");
const countInput = document.querySelector("#count");
const gravityValue = document.querySelector("#gravityValue");
const countValue = document.querySelector("#countValue");
const stats = document.querySelector("#stats");
const pauseButton = document.querySelector("#pause");

const palette = ["#f8fafc", "#93c5fd", "#c4b5fd", "#f9a8d4", "#fde68a", "#67e8f9"];
const pointer = { x: innerWidth / 2, y: innerHeight / 2, active: false };
let width = 0;
let height = 0;
let dpr = 1;
let particles = [];
let backgroundStars = [];
let paused = false;
let lastTime = performance.now();
let fps = 60;

function random(min, max) {
  return min + Math.random() * (max - min);
}

function makeParticle(x = random(0, width), y = random(0, height)) {
  const angle = random(0, Math.PI * 2);
  const speed = random(0.08, 0.75);
  return {
    x,
    y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    radius: random(0.7, 2.6),
    color: palette[Math.floor(Math.random() * palette.length)],
    twinkle: random(0, Math.PI * 2),
  };
}

function resize() {
  dpr = Math.min(devicePixelRatio || 1, 2);
  width = innerWidth;
  height = innerHeight;
  canvas.width = Math.floor(width * dpr);
  canvas.height = Math.floor(height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  backgroundStars = Array.from({ length: Math.floor(width * height / 9000) }, () => ({
    x: random(0, width),
    y: random(0, height),
    radius: random(0.3, 1.3),
    alpha: random(0.15, 0.8),
  }));
}

function reset() {
  particles = Array.from({ length: Number(countInput.value) }, () => makeParticle());
  paintBackground(1);
}

function paintBackground(alpha) {
  ctx.fillStyle = `rgba(3, 7, 18, ${alpha})`;
  ctx.fillRect(0, 0, width, height);

  for (const star of backgroundStars) {
    ctx.globalAlpha = star.alpha;
    ctx.fillStyle = "#e0e7ff";
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function supernova(x = random(width * 0.25, width * 0.75), y = random(height * 0.25, height * 0.75)) {
  for (let i = 0; i < 90; i += 1) {
    const particle = makeParticle(x, y);
    const angle = random(0, Math.PI * 2);
    const speed = random(1.2, 7.5);
    particle.vx = Math.cos(angle) * speed;
    particle.vy = Math.sin(angle) * speed;
    particle.radius = random(1, 3.4);
    particles.push(particle);
  }

  // Keep the universe lively without letting it grow forever.
  const limit = Number(countInput.value) + 360;
  if (particles.length > limit) particles.splice(0, particles.length - limit);
}

function step(now) {
  const delta = Math.min((now - lastTime) / 16.667, 2.5);
  lastTime = now;
  fps = fps * 0.92 + (1000 / Math.max(now - (step.previous || now - 16), 1)) * 0.08;
  step.previous = now;

  if (!paused) {
    paintBackground(0.22);

    const gravity = Number(gravityInput.value);
    const attractor = pointer.active
      ? pointer
      : { x: width / 2, y: height / 2 };

    for (const particle of particles) {
      const dx = attractor.x - particle.x;
      const dy = attractor.y - particle.y;
      const distanceSquared = dx * dx + dy * dy + 900;
      const distance = Math.sqrt(distanceSquared);
      const force = (gravity * 42) / distanceSquared;

      // A little sideways force turns falling stars into orbits.
      particle.vx += (dx / distance) * force * delta + (-dy / distance) * force * 0.34 * delta;
      particle.vy += (dy / distance) * force * delta + (dx / distance) * force * 0.34 * delta;
      particle.vx *= 0.999;
      particle.vy *= 0.999;
      particle.x += particle.vx * delta;
      particle.y += particle.vy * delta;
      particle.twinkle += 0.035 * delta;

      if (particle.x < -30) particle.x = width + 30;
      if (particle.x > width + 30) particle.x = -30;
      if (particle.y < -30) particle.y = height + 30;
      if (particle.y > height + 30) particle.y = -30;

      const glow = particle.radius * (2.6 + Math.sin(particle.twinkle) * 0.7);
      ctx.globalAlpha = 0.18;
      ctx.fillStyle = particle.color;
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, glow, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalAlpha = 0.95;
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.globalAlpha = 1;
    stats.textContent = `${particles.length} כוכבים · ${Math.round(fps)} FPS`;
  }

  requestAnimationFrame(step);
}

function syncLabels() {
  gravityValue.textContent = Number(gravityInput.value).toFixed(1);
  countValue.textContent = countInput.value;
}

function setPaused(value) {
  paused = value;
  pauseButton.textContent = paused ? "▶️ המשך" : "⏸️ עצור";
  pauseButton.setAttribute("aria-pressed", String(paused));
}

canvas.addEventListener("pointermove", (event) => {
  pointer.x = event.clientX;
  pointer.y = event.clientY;
  pointer.active = true;
});
canvas.addEventListener("pointerleave", () => { pointer.active = false; });
canvas.addEventListener("pointerdown", (event) => supernova(event.clientX, event.clientY));

gravityInput.addEventListener("input", syncLabels);
countInput.addEventListener("input", () => {
  syncLabels();
  const wanted = Number(countInput.value);
  while (particles.length < wanted) particles.push(makeParticle());
  if (particles.length > wanted) particles.length = wanted;
});

document.querySelector("#supernova").addEventListener("click", () => supernova());
document.querySelector("#reset").addEventListener("click", reset);
pauseButton.addEventListener("click", () => setPaused(!paused));

addEventListener("keydown", (event) => {
  if (event.code === "Space") {
    event.preventDefault();
    setPaused(!paused);
  } else if (event.key.toLowerCase() === "s") {
    supernova();
  } else if (event.key.toLowerCase() === "r") {
    reset();
  }
});

addEventListener("resize", () => {
  resize();
  paintBackground(1);
});

resize();
syncLabels();
reset();
supernova(width / 2, height / 2);
requestAnimationFrame(step);
