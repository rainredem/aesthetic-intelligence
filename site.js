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

const plates = [...document.querySelectorAll(".plate")];
const tripPanel = document.querySelector(".trip-object");
const tripButtons = [...document.querySelectorAll(".trip-controls button")];
const reading = document.querySelector(".trip-reading");
const captions = plates.map(plate => plate.querySelector("p").cloneNode(true));
reading.replaceChildren(...captions);
const compact = matchMedia("(max-width:980px)");
let readingIndex = -1;

function ease(value) {
  const x = Math.max(0, Math.min(1, value));
  return x*x*(3-2*x);
}

function turnWings(position) {
  const left = motion.matches ? 1 : ease((position - .035) / .86);
  const right = motion.matches ? 1 : ease((position - 1.07) / .87);
  const center = motion.matches ? 1 : ease((position - 1.97) / .46);
  tripPanel.style.setProperty("--left-angle", (180 * (1-left)).toFixed(2) + "deg");
  tripPanel.style.setProperty("--right-angle", (-180 * (1-right)).toFixed(2) + "deg");
  tripPanel.style.setProperty("--center-ink", center.toFixed(3));
  const index = position >= 2.28 ? 2 : position >= 1.56 ? 1 : 0;
  if (index !== readingIndex) {
    captions.forEach((caption, i) => { caption.hidden = i !== index; });
    readingIndex = index;
  }
  tripButtons.forEach((button, i) => {
    button.setAttribute("aria-pressed", String(i === index && (compact.matches || position >= .45)));
    button.setAttribute("aria-controls", compact.matches ? "trip-reading" : plates[i].id);
    const open = [left,right,center][i] > .5;
    plates[i].setAttribute("aria-hidden", String(compact.matches || !open));
  });
}
reading.id = "trip-reading";
const selectNote = makeTabs(document.querySelector(".notes"));
makeTabs(document.querySelector(".files"));

function scrollSequence(section, stages, show, continuous = false) {
  const content = section.querySelector(".pin");
  let step = 0, top = 0, current = -1;
  function set(stage) {
    if (stage !== current) { current = stage; show(stage); }
  }
  function update() {
    if (!step) return;
    const distance = (top - section.getBoundingClientRect().top) / step;
    set(Math.min(stages, Math.max(0, continuous ? distance : Math.round(distance))));
  }
  function measure() {
    const height = Math.ceil(content.getBoundingClientRect().height);
    step = !motion.matches && height < innerHeight - 12 ? Math.min(350, Math.round(innerHeight * .42)) : 0;
    top = Math.min(40, Math.max(0, (innerHeight-height)/2));
    section.style.setProperty("--height", height + "px");
    section.style.setProperty("--travel", stages * step + "px");
    section.style.setProperty("--top", top + "px");
    section.classList.toggle("pinned", !!step);
    if (continuous && !step) show(current);
    update();
  }
  function seek(stage) {
    if (step) {
      window.scrollTo({top:window.scrollY+section.getBoundingClientRect().top-top+stage*step, behavior:continuous ? "smooth" : "instant"});
      if (continuous) return;
    }
    set(stage);
  }
  set(0);
  new ResizeObserver(measure).observe(content);
  window.addEventListener("resize", measure);
  motion.addEventListener("change", measure);
  measure();
  return {update, seek, isPinned:()=>!!step};
}
const trip = scrollSequence(document.querySelector(".trip"), 3, turnWings, true);
const guide = scrollSequence(document.querySelector(".guide"), 1, selectNote);
tripButtons.forEach((button, i) => button.addEventListener("click", () => trip.seek(i+1)));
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
