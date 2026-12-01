"use strict";

const motion = matchMedia("(prefers-reduced-motion: reduce)");
document.documentElement.classList.add("js");

function makeTabs(group) {
  const bar = group.querySelector("[data-tabs]");
  const buttons = [...bar.children];
  bar.setAttribute("role", "tablist");
  bar.setAttribute("aria-label", group.closest("section").querySelector("h2").textContent);
  function select(index) {
    buttons.forEach((button, i) => {
      const panel = document.getElementById(button.getAttribute("aria-controls"));
      panel.hidden = i !== index;
      panel.setAttribute("role", "tabpanel");
      button.setAttribute("aria-selected", String(i === index));
      button.tabIndex = i === index ? 0 : -1;
    });
  }
  buttons.forEach((button, i) => {
    button.setAttribute("role", "tab");
    button.addEventListener("click", () => {
      select(i);
      if (group.classList.contains("notes")) guide.seek(i);
    });
    button.addEventListener("keydown", event => {
      const next = {ArrowRight:(i + 1) % buttons.length, ArrowLeft:(i + buttons.length - 1) % buttons.length, Home:0, End:buttons.length - 1}[event.key];
      if (next === undefined) return;
      event.preventDefault();
      buttons[next].focus({preventScroll:true});
      buttons[next].click();
    });
  });
  select(0);
  return select;
}

const leaves = [...document.querySelectorAll(".leaf")];
function unfold(count) {
  leaves.forEach((leaf, index) => {
    const open = index < count;
    leaf.classList.toggle("open", open);
    leaf.querySelector("button").setAttribute("aria-expanded", String(open));
    leaf.querySelector(".leaf-copy").setAttribute("aria-hidden", String(!open));
  });
}
const selectNote = makeTabs(document.querySelector(".notes"));
makeTabs(document.querySelector(".files"));

function scrollSequence(section, stages, show, allowPin) {
  const content = section.querySelector(".pin");
  let step = 0, top = 0, current = -1;
  function set(stage) {
    if (stage !== current) { current = stage; show(stage); }
  }
  function update() {
    if (step) set(Math.min(stages, Math.max(0, Math.round((top-section.getBoundingClientRect().top)/step))));
  }
  function measure() {
    const height = Math.ceil(content.getBoundingClientRect().height);
    step = allowPin() && !motion.matches && height < innerHeight - 12 ? Math.min(350, Math.round(innerHeight * .42)) : 0;
    top = Math.min(40, Math.max(0, (innerHeight-height)/2));
    section.style.setProperty("--height", height + "px");
    section.style.setProperty("--travel", stages * step + "px");
    section.style.setProperty("--top", top + "px");
    section.classList.toggle("pinned", !!step);
    update();
  }
  function seek(stage) {
    if (step) window.scrollTo({top:window.scrollY+section.getBoundingClientRect().top-top+stage*step, behavior:"instant"});
    set(stage);
  }
  set(0);
  new ResizeObserver(measure).observe(content);
  window.addEventListener("resize", measure);
  motion.addEventListener("change", measure);
  measure();
  return {update, seek, isPinned:()=>!!step};
}
const trip = scrollSequence(document.querySelector(".trip"), 3, unfold, () => innerWidth > 700);
const guide = scrollSequence(document.querySelector(".guide"), 1, selectNote, () => true);
leaves.forEach((leaf, index) => {
  leaf.querySelector("button").addEventListener("click", () => {
    trip.seek(leaf.classList.contains("open") ? index : index+1);
  });
});
// On narrow or short viewports each shutter opens as its panel reaches the reader.
const observer = new IntersectionObserver(entries => {
  if (trip.isPinned() || motion.matches) return;
  for (const entry of entries) {
    if (entry.isIntersecting) {
      const index = leaves.indexOf(entry.target);
      if (!entry.target.classList.contains("open")) trip.seek(index+1);
    }
  }
}, {rootMargin:"0px 0px -24% 0px",threshold:.4});
leaves.forEach(leaf => observer.observe(leaf));
let pending = false;
window.addEventListener("scroll", () => {
  if (pending) return;
  pending = true;
  requestAnimationFrame(() => {pending=false; trip.update(); guide.update();});
}, {passive:true});

const player = document.querySelector("#player");
function play(event) {
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  let video = player.querySelector("iframe");
  if (!video) {
    video = document.createElement("iframe");
    video.title = "Бесплатная лекция";
    video.src = "https://www.youtube-nocookie.com/embed/VIEFjathTMc?autoplay=1&playsinline=1";
    video.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
    video.referrerPolicy = "strict-origin-when-cross-origin";
    video.allowFullscreen = true;
    player.replaceChildren(video);
  }
  video.focus();
}
document.querySelector(".poster").addEventListener("click", play);
document.querySelector(".watch").addEventListener("click", play);

const plans = document.querySelector("#plans");
const dialog = document.querySelector("#subscription");
plans.addEventListener("submit", event => {
  event.preventDefault();
  const choice = plans.querySelector("input:checked").closest("label");
  document.querySelector("#chosen").textContent = choice.querySelector(".term").textContent + " · " + choice.querySelector("strong").textContent;
  dialog.showModal();
});
dialog.addEventListener("click", event => {
  if (event.target !== dialog) return;
  const box = dialog.getBoundingClientRect();
  if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) dialog.close();
});
