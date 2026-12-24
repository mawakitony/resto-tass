const SCENES = [1, 2, 3, 4, 5];
const CAPTIONS = [
  [{ text: "Manger", key: true, punct: "," }],
  [{ text: "boire", key: true, punct: "," }],
  [{ text: "danser", key: true, punct: "," }],
  [{ text: "jouer", key: true, punct: "," }],
  [{ text: "et" }, { text: "fêter", key: true, punct: "," }, { text: "sous" }, { text: "le" }, { text: "même" }, { text: "toit." }],
];

const params = new URLSearchParams(location.search);
const mode = params.get("mode") === "social" ? "social" : "hero";
const width = Number(params.get("w") || (mode === "social" ? 1080 : 720));
const height = Number(params.get("h") || (mode === "social" ? 1920 : 900));

document.body.classList.add(mode);
const stage = document.getElementById("stage");
stage.style.width = `${width}px`;
stage.style.height = `${height}px`;

const shots = [...document.querySelectorAll(".shot")];
const wipe = document.querySelector(".wipe");
gsap.set(wipe, { x: -width * 1.1 });

const dust = document.querySelector(".dust");
const motes = [];
for (let i = 0; i < 20; i += 1) {
  const mote = document.createElement("span");
  mote.className = "mote";
  const x = 28 + ((i * 17) % 44);
  const y = 8 + ((i * 13) % 52);
  mote.style.left = `${x}%`;
  mote.style.top = `${y}%`;
  dust.appendChild(mote);
  motes.push(mote);
}

const captionSets = [...document.querySelectorAll(".captions")];
const end = document.getElementById("end");
end.querySelector(".logo").src = "/logo-dark.webp";

const shotDur = mode === "social" ? 3.85 : 2.8;
const fade = 0.45;
const endDur = mode === "social" ? 2.5 : 0;
const step = shotDur - fade;

function cameraTween(tl, camera, at, dur) {
  tl.fromTo(camera, { scale: 1, yPercent: 0 }, { scale: 1.08, yPercent: -2, duration: dur, ease: "none" }, at);
}

function lightOn(tl, at) {
  const cone = document.querySelector("#stage > .cone");
  tl.fromTo(cone, { opacity: 0 }, { opacity: 1, duration: 0.4, ease: "power1.out" }, at);
  tl.to(cone, { opacity: 0.82, duration: 0.12, ease: "none" }, at + 0.4);
  tl.to(cone, { opacity: 1, duration: 0.16, ease: "none" }, at + 0.52);
}

const tl = gsap.timeline({ paused: true });

gsap.set(shots[0], { opacity: 1 });
gsap.set(".dust", { opacity: 0 });
tl.set(".dust", { opacity: 1 }, 0.05);
cameraTween(tl, shots[0].querySelector(".camera"), 0, shotDur);
lightOn(tl, 0);

motes.forEach((mote, index) => {
  const drift = 10 + (index % 5) * 3;
  tl.fromTo(
    mote,
    { y: 0, opacity: 0.12 },
    { y: -drift, opacity: 0.32, duration: 2.4 + (index % 4) * 0.3, ease: "sine.inOut", yoyo: true, repeat: 8 },
    (index % 6) * 0.15
  );
});

tl.to(".garland", { opacity: 0.55, duration: 1.6, ease: "sine.inOut", yoyo: true, repeat: 12 }, 0);

function showCaption(index, at) {
  if (mode !== "social") return;
  const captions = captionSets[index];
  captions.replaceChildren();
  CAPTIONS[index].forEach((part) => {
    const span = document.createElement("span");
    span.className = "word";
    if (part.key) {
      const key = document.createElement("span");
      key.className = "key";
      key.textContent = part.text;
      span.appendChild(key);
      if (part.punct) span.append(part.punct);
    } else {
      span.textContent = part.text;
    }
    captions.appendChild(span);
  });
  const words = [...captions.children];
  tl.set(words, { opacity: 0, y: 20 }, at);
  tl.to(words, { opacity: 1, y: 0, duration: 0.35, stagger: 0.08, ease: "power2.out" }, at + 0.15);
  tl.to(words, { opacity: 0, duration: 0.25, ease: "power1.in" }, at + shotDur - fade - 0.2);
}

showCaption(0, 0);

for (let i = 1; i < SCENES.length; i += 1) {
  const at = i * step;
  const incoming = shots[i];
  const outgoing = shots[i - 1];
  tl.set(incoming.querySelector(".camera"), { scale: 1, yPercent: 0 }, at);
  tl.set(incoming, { opacity: 0 }, at);
  cameraTween(tl, incoming.querySelector(".camera"), at, shotDur);
  tl.to(outgoing, { opacity: 0, duration: fade, ease: "power1.inOut" }, at);
  tl.to(incoming, { opacity: 1, duration: fade, ease: "power1.inOut" }, at);
  lightOn(tl, at);
  showCaption(i, at);

  if (i % 2 === 1) {
    tl.fromTo(".flash", { opacity: 0 }, { opacity: 0.85, duration: 0.08, ease: "none" }, at);
    tl.to(".flash", { opacity: 0, duration: 0.17, ease: "power1.out" }, at + 0.08);
  } else {
    tl.fromTo(wipe, { x: -width * 1.1 }, { x: 0, duration: 0.22, ease: "power1.in" }, at);
    tl.to(wipe, { x: width * 1.1, duration: 0.28, ease: "power1.out" }, at + 0.22);
  }
}

const afterScenes = SCENES.length * step + fade;

if (mode === "hero") {
  const at = afterScenes - fade;
  const incoming = shots[0];
  const outgoing = shots[SCENES.length - 1];
  tl.set(incoming.querySelector(".camera"), { scale: 1, yPercent: 0 }, at);
  tl.to(outgoing, { opacity: 0, duration: fade, ease: "power1.inOut" }, at);
  tl.to(incoming, { opacity: 1, duration: fade, ease: "power1.inOut" }, at);
  tl.to("#stage > .cone", { opacity: 0, duration: fade, ease: "none" }, at);
  tl.to(".dust", { opacity: 0, duration: fade, ease: "none" }, at);
  tl.to(".garland", { opacity: 0.35, duration: fade, ease: "none" }, at);
  const settle = afterScenes - 1 / 30;
  tl.set(".flash", { opacity: 0 }, settle);
  tl.set(wipe, { x: -width * 1.1 }, settle);
  tl.set("#stage > .cone", { opacity: 0 }, settle);
  tl.set(".dust", { opacity: 0 }, settle);
  tl.set(".garland", { opacity: 0.35 }, settle);
  tl.set(incoming.querySelector(".camera"), { scale: 1, yPercent: 0 }, settle);
  tl.set(outgoing, { opacity: 0 }, settle);
  tl.set(incoming, { opacity: 1 }, settle);
} else {
  const at = afterScenes;
  tl.set(end, { display: "block" }, at);
  tl.to([".shot", ".captions", "#stage > .cone", ".dust", ".garland"], { opacity: 0, duration: 0.35 }, at);
  tl.to(end, { opacity: 1, duration: 0.35 }, at);
  tl.fromTo(end.querySelector(".cone"), { opacity: 0 }, { opacity: 1, duration: 0.4 }, at + 0.2);
  tl.fromTo(end.querySelector(".logo"), { opacity: 0 }, { opacity: 1, duration: 0.45 }, at + 0.35);
  tl.fromTo(end.querySelector(".line"), { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.4 }, at + 0.7);
}

const duration = mode === "social" ? afterScenes + endDur : afterScenes;
window.__heroMotion = {
  duration,
  fps: 30,
  seek(time) {
    tl.time(Math.min(time, duration), false);
  },
};
