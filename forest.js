const $ = (s) => document.querySelector(s),
  scene = $(".scene"),
  copy = $("article");
const chapters = [
  ["霧嶺", "Stillness", "天光越過山脊，霧還留在林間。"],
  ["暮色", "Afterglow", "最後一縷暖光，沿著樹梢退去。"],
  ["星河", "Nocturne", "夜深了，群山讓出整片星空。"],
];
const reduced = matchMedia("(prefers-reduced-motion:reduce)").matches;
let W,
  H,
  seed,
  progress = 0,
  chapter = -1,
  paused = reduced,
  mx = 0,
  mouse = 0,
  t = 0,
  last = 0;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
function layer() {
  let c = document.createElement("canvas");
  scene.append(c);
  return c.getContext("2d");
}
const sky = layer(),
  hills = Array.from({ length: 7 }, layer),
  air = layer();
function pine(c, x, y, h) {
  c.beginPath();
  c.moveTo(x, y - h);
  for (let side of [1, -1]) {
    for (let i = 1; i < 25; i++) {
      let a = i / 25,
        b = h * a * (0.07 + 0.13 * rand());
      c.lineTo(x + side * b, y - h + a * h * 0.94);
      c.lineTo(x + side * b * 0.35, y - h + a * h * 0.86);
    }
    c.lineTo(x, y + h * 0.04);
    c.lineTo(x, y - h);
  }
  c.fill();
}
function build() {
  W = innerWidth * 1.1;
  H = innerHeight;
  let d = Math.min(devicePixelRatio, 1.6);
  seed = 173;
  for (let c of [sky, ...hills, air]) {
    c.canvas.width = W * d;
    c.canvas.height = H * d;
    c.scale(d, d);
  }
  hills.forEach((c, j) => {
    const knots = Array.from({ length: 10 }, (_, i) =>
      Array.from({ length: 8 * 2 ** i }, rand),
    );
    function ridge(x) {
      let u = x / W;
      let noise = knots.reduce((sum, k, i) => {
        let a = u * (k.length - 2),
          b = Math.floor(a),
          f = a - b;
        return sum + (k[b] * (1 - f) + k[b + 1] * f - 0.5) * 0.095 * 0.58 ** i;
      }, 0);
      return (
        H *
        (0.31 +
          j * 0.081 +
          noise +
          0.087 * Math.sin(5 * u + j * 2.5) +
          0.055 * Math.sin(9 * u + j * 0.72) -
          (j > 3 ? 0.19 * Math.pow(Math.abs(2 * u - 1), 2) : 0))
      );
    }
    let grad = c.createLinearGradient(
      0,
      H * (0.32 + j * 0.081),
      0,
      H * (0.57 + j * 0.081),
    );
    grad.addColorStop(
      0,
      [
        "#a68b73",
        "#947e6c",
        "#53615c",
        "#314b49",
        "#18393b",
        "#0e2b2e",
        "#071c20",
      ][j],
    );
    grad.addColorStop(1, j < 5 ? "#ffe2bf" : "#06171b");
    c.fillStyle = grad;
    c.beginPath();
    c.moveTo(0, H);
    for (let x = 0; x < W; x++) c.lineTo(x, ridge(x));
    c.lineTo(W, H);
    c.fill();
    if (j >= 2)
      for (let x = 0; x < W; x += 0.5 + rand() * j * 0.7) {
        let h = H * 0.005 * 1.93 ** (j - 2) * (0.3 + rand());
        pine(c, x, ridge(x) + h * 0.1, h);
      }
    if (j === 6)
      for (let i = 0; i < 90; i++) {
        let x = W * (i % 2 ? rand() * 0.24 : 1 - rand() * 0.2);
        pine(
          c,
          x,
          H * 1.04,
          H * (0.14 + rand() * 0.37) * (1 - Math.min(x / W, 1 - x / W) * 3),
        );
      }
  });
  render();
}
const palettes = [
  ["#91b1b1", "#ffd4a1", "#fff0c6"],
  ["#55516d", "#f38861", "#ffba79"],
  ["#071028", "#263d62", "#898da1"],
];
function render() {
  let p = progress,
    j = Math.min(1, Math.floor(p)),
    f = p - j;
  let g = sky.createLinearGradient(0, 0, 0, H * 0.55);
  for (let i = 0; i < 3; i++) {
    let a = parseInt(palettes[j][i].slice(1), 16),
      b = parseInt(palettes[j + 1][i].slice(1), 16);
    g.addColorStop(
      [0, 0.64, 1][i],
      "rgb(" +
        [16, 8, 0]
          .map((k) => ((a >> k) & 255) * (1 - f) + ((b >> k) & 255) * f)
          .join(",") +
        ")",
    );
  }
  sky.fillStyle = g;
  sky.fillRect(0, 0, W, H);
  seed = 71;
  if (p > 1)
    for (let i = 0; i < 450; i++) {
      sky.fillStyle = "rgba(255,255,255," + (p - 1) * rand() + ")";
      sky.fillRect(rand() * W, rand() * H * 0.49, 1.5, 1.5);
    }
  let sx = W * (0.5 + 0.15 * Math.sin(p * 1.57)),
    sy = H * (0.22 + 0.15 * Math.sin(p * 1.57)),
    r = Math.min(W, H) * 0.053;
  sky.shadowBlur = 55;
  sky.shadowColor = "#fff3b5";
  sky.fillStyle = "#fff9de";
  sky.beginPath();
  sky.arc(sx, sy, r * (1 - 0.23 * p), 0, 7);
  sky.fill();
  sky.shadowBlur = 0;
  hills.forEach((c, i) => {
    let s = c.canvas.style;
    s.transform =
      "translate(" +
      mouse * (i + 1) * 0.51 +
      "%," +
      -p * (i + 1) * 0.78 +
      "%) scale(" +
      (1 + p * (i + 1) * 0.028) +
      ")";
    s.transformOrigin = "50% 65%";
    s.opacity = Math.min(1, 0.43 + i * 0.1);
  });
  scene.style.background = "#07161e";
  scene.style.filter = "brightness(" + (1 - 0.13 * p) + ")";
  $("header").style.color = p > 0.64 ? "#fff9ec" : "#162f30";
  $(".line").style.setProperty("--w", p * 50 + "%");
  let n = Math.round(p);
  if (n !== chapter) {
    chapter = n;
    const [a, b, c] = chapters[n];
    copy.innerHTML =
      '<div class="enter"><h2>' +
      a +
      "</h2><h1>" +
      b +
      "</h1><p>" +
      c +
      "</p></div>";
    $("#scroll").textContent = n === 2 ? "BACK TO TOP" : "SCROLL";
    document
      .querySelectorAll(".pages button")
      .forEach((b, i) => b.classList.toggle("current", i === n));
  }
}
function wind() {
  air.clearRect(0, 0, W, H);
  seed = 977;
  air.fillStyle = "rgba(7,24,62," + Math.max(0, progress - 1) * 0.58 + ")";
  air.fillRect(0, 0, W, H);
  for (let i = 0; i < 94; i++) {
    let x = (rand() * W + t * (3 + rand() * 11)) % W,
      y = rand() * H + 12 * Math.sin(t + rand() * 14);
    air.fillStyle = "rgba(255,242,192," + (0.15 + rand() * 0.6) + ")";
    air.beginPath();
    air.arc(x, y, 0.4 + rand() * 1.6, 0, 7);
    air.fill();
  }
  air.strokeStyle = "#213536";
  air.lineWidth = 1.4;
  for (let i = 0; i < 8; i++) {
    let x = ((W * 0.28 + t * 13 + rand() * W * 0.13) % (W + 180)) - 90,
      y = H * (0.17 + rand() * 0.1) + 8 * Math.sin(t + i),
      s = 3 + rand() * 6,
      b = s * Math.sin(t * 3 + i) * 0.58;
    air.beginPath();
    air.moveTo(x - s, y - b);
    air.quadraticCurveTo(x - s * 0.5, y - 4, x, y);
    air.quadraticCurveTo(x + s * 0.5, y - 4, x + s, y - b);
    air.stroke();
  }
}
function loop(now) {
  if (now - last > 30) {
    if (!paused) t += Math.min(60, now - last) / 1000;
    let target = Math.min(
      2,
      Math.max(
        0,
        (2 * scrollY) / (document.documentElement.scrollHeight - innerHeight),
      ),
    );
    if (Math.abs(target - progress) > 0.0001 || Math.abs(mx - mouse) > 0.001) {
      progress += (target - progress) * (reduced ? 1 : 0.18);
      mouse += (mx - mouse) * 0.085;
      render();
    }
    wind();
    last = now;
  }
  requestAnimationFrame(loop);
}
onpointermove = (e) => {
  if (!paused) mx = (e.clientX / innerWidth) * 2 - 1;
};
onresize = () => {
  build();
  wind();
};
function menuOpen(v) {
  document.body.classList.toggle("open", v);
  $("#menu").setAttribute("aria-expanded", v);
}
function go(n) {
  menuOpen(false);
  scrollTo({
    top: ((document.documentElement.scrollHeight - innerHeight) * n) / 2,
    behavior: reduced ? "instant" : "smooth",
  });
}
$(".brand").onclick = (e) => {
  e.preventDefault();
  go(0);
};
$("#menu").onclick = () => menuOpen(!document.body.classList.contains("open"));
onkeydown = (e) => {
  if (e.key === "Escape") menuOpen(false);
};
chapters.forEach(([a, b], i) => {
  let btn = document.createElement("button");
  btn.innerHTML = b + "<small>" + a + "</small>";
  $("nav").append(btn);
  btn.onclick = document.querySelectorAll(".pages button")[i].onclick = () =>
    go(i);
});
$("#scroll").onclick = () => go((chapter + 1) % 3);
function motion() {
  $("#motion").textContent = paused ? "▷　PLAY" : "Ⅱ　PAUSE";
}
$("#motion").onclick = () => {
  paused = !paused;
  motion();
};
function setupSound() {
  const audio = new AudioContext();
  let buffer = audio.createBuffer(1, audio.sampleRate * 6, audio.sampleRate),
    data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  let src = audio.createBufferSource(),
    filter = audio.createBiquadFilter(),
    gain = audio.createGain();
  src.buffer = buffer;
  src.loop = true;
  filter.frequency.value = 540;
  gain.gain.value = 0.14;
  src.connect(filter).connect(gain).connect(audio.destination);
  src.start();
  let wave = audio.createOscillator(),
    amp = audio.createGain();
  wave.frequency.value = 0.11;
  amp.gain.value = 210;
  wave.connect(amp).connect(filter.frequency);
  wave.start();
  const button = $("#sound");
  let enabled = true;
  function start(event) {
    if (
      enabled &&
      audio.state === "suspended" &&
      !button.contains(event?.target ?? null)
    ) {
      audio.resume().catch(() => {});
    }
  }
  for (const type of ["pointerup", "keydown", "click"])
    addEventListener(type, start, true);
  button.onclick = () => {
    enabled = !enabled;
    button.textContent = "▥　SOUND " + (enabled ? "ON" : "OFF");
    button.setAttribute("aria-pressed", String(enabled));
    if (enabled) audio.resume();
    else audio.suspend();
  };
  start();
}
motion();
build();
wind();
requestAnimationFrame(loop);
setupSound();
