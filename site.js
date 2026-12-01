"use strict";

// Keep the full articles in reading order when scripts are unavailable.
const sequences = [...document.querySelectorAll("[data-sequence]")].map(section => {
  const leaves = [...section.querySelectorAll("[data-leaf]")];
  const controls = [...section.querySelectorAll(".sequence-controls button")];
  const pinned = section.querySelector(".pinned");
  let current = -1;
  let step = 0;
  let top = 0;

  function show(index) {
    if (index === current) return;
    current = index;
    leaves.forEach((leaf, i) => {
      leaf.classList.toggle("current", i === index);
      leaf.classList.toggle("passed", i < index);
      leaf.inert = i !== index;
      leaf.setAttribute("aria-hidden", String(i !== index));
      controls[i].setAttribute("aria-pressed", String(i === index));
    });
  }

  function followScroll() {
    if (!step) return;
    const position = (top - section.getBoundingClientRect().top) / step;
    show(Math.max(0, Math.min(leaves.length - 1, Math.round(position))));
  }

  function measure() {
    const height = Math.ceil(pinned.getBoundingClientRect().height);
    const available = document.documentElement.clientHeight;
    // Let the heading scroll out on shorter screens while the full panel stays in view.
    const firstControlOrPanel = section.querySelector(".wings, .bookmarks");
    const headerSpace = firstControlOrPanel.getBoundingClientRect().top - pinned.getBoundingClientRect().top;
    const canPin = height - headerSpace + 20 < available && !reducedMotion.matches;
    step = canPin ? Math.min(540, Math.round(available * .57)) : 0;
    top = height + 12 > available ? available - height - 8 : Math.min(44, (available - height) / 2);
    section.style.setProperty("--pin-height", height + "px");
    section.style.setProperty("--pin-top", top + "px");
    section.style.setProperty("--travel", step * (leaves.length - 1) + "px");
    section.classList.toggle("scrolling", canPin);
    followScroll();
  }

  controls.forEach((button, index) => {
    button.addEventListener("click", () => {
      if (step) {
        const start = window.scrollY + section.getBoundingClientRect().top - top;
        window.scrollTo({top: start + index * step, behavior: "instant"});
      }
      show(index);
    });
  });
  section.classList.add("enhanced");
  show(0);
  return {pinned, measure, followScroll};
});

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
function measureAll() { sequences.forEach(sequence => sequence.measure()); }
const sizeObserver = new ResizeObserver(measureAll);
sequences.forEach(sequence => sizeObserver.observe(sequence.pinned));
window.addEventListener("resize", measureAll);
reducedMotion.addEventListener("change", measureAll);
document.fonts.ready.then(measureAll);
measureAll();

let framePending = false;
window.addEventListener("scroll", () => {
  if (framePending) return;
  framePending = true;
  requestAnimationFrame(() => {
    framePending = false;
    sequences.forEach(sequence => sequence.followScroll());
  });
}, {passive: true});

const player = document.querySelector("#player");
player.querySelector("a").addEventListener("click", event => {
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  const video = document.createElement("iframe");
  video.src = "https://www.youtube-nocookie.com/embed/VIEFjathTMc?autoplay=1&playsinline=1";
  video.title = "Бесплатная лекция";
  video.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
  video.referrerPolicy = "strict-origin-when-cross-origin";
  video.allowFullscreen = true;
  player.replaceChildren(video);
  video.focus();
});
