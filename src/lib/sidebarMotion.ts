import { tick } from "svelte";

const DURATION = 220;
const EASING = "cubic-bezier(0.2, 0.8, 0.2, 1)";

let running: Animation[] = [];

function measure(scroller: HTMLElement) {
  const tops = new Map<string, number>();
  for (const el of scroller.querySelectorAll<HTMLElement>("[data-slide]")) {
    tops.set(el.dataset.slide!, el.getBoundingClientRect().top);
  }
  return tops;
}

export function compareSections(
  before: Map<string, number>,
  after: Map<string, number>,
) {
  const moved = new Set<string>();
  const added = new Set<string>();
  for (const [id, section] of after) {
    const previous = before.get(id);
    if (previous === undefined) added.add(id);
    else if (previous !== section) moved.add(id);
  }
  const removed = [...before.keys()].some((id) => !after.has(id));
  return { moved, added, changed: removed || moved.size + added.size > 0 };
}

export async function slideRows(
  scroller: HTMLElement,
  moved: Set<string>,
  added: Set<string>,
) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const before = measure(scroller);
  await tick();

  running.forEach((animation) => animation.cancel());
  running = [];

  const view = scroller.getBoundingClientRect();
  if (view.height === 0) return;

  const isVisible = (top: number, height: number) =>
    top < view.bottom && top + height > view.top;

  const rows = [...scroller.querySelectorAll<HTMLElement>("[data-slide]")].map(
    (el) => ({ el, rect: el.getBoundingClientRect() }),
  );

  for (const { el, rect } of rows) {
    const id = el.dataset.slide!;
    const from = before.get(id);

    if (from === undefined) {
      const start: Keyframe = { opacity: 0 };
      const end: Keyframe = { opacity: 1 };
      if (added.has(id)) {
        start.clipPath = "inset(0 0 100% 0)";
        end.clipPath = "inset(0)";
      }
      running.push(
        el.animate([start, end], { duration: DURATION, easing: EASING }),
      );
      continue;
    }

    if (from === rect.top) continue;
    if (!isVisible(from, rect.height) && !isVisible(rect.top, rect.height))
      continue;

    const start: Keyframe = { transform: `translateY(${from - rect.top}px)` };
    const end: Keyframe = { transform: "none" };
    if (moved.has(id)) {
      start.zIndex = end.zIndex = 1;
      start.backgroundColor = "var(--color-card)";
    }
    running.push(
      el.animate([start, end], { duration: DURATION, easing: EASING }),
    );
  }

  if (document.hidden) pauseSlide();
}

function pauseSlide() {
  for (const animation of running) {
    if (animation.playState === "running") animation.pause();
  }
}

function resumeSlide() {
  for (const animation of running) {
    if (animation.playState === "paused") animation.play();
  }
}

export function handleSlideVisibility() {
  if (document.hidden) pauseSlide();
  else resumeSlide();
}

export function slideDisclosure(
  list: HTMLElement,
  below: HTMLElement,
  open: boolean,
) {
  const { marginTop } = getComputedStyle(list);
  const height = list.offsetHeight + parseFloat(marginTop);
  const easing = "cubic-bezier(0.3, 0, 0.1, 1)";
  const animate = (el: HTMLElement, frames: Keyframe[], easing: string) =>
    el.animate(open ? frames : frames.toReversed(), {
      duration: 240,
      easing,
      fill: "both",
    });

  return [
    animate(
      below,
      [{ transform: `translateY(${-height}px)` }, { transform: "none" }],
      easing,
    ),
    animate(
      list,
      [{ clipPath: "inset(0 0 100% 0)" }, { clipPath: "inset(0)" }],
      easing,
    ),
    animate(
      list,
      [
        { opacity: 0 },
        { opacity: 0, offset: open ? 0.2 : 0.6 },
        { opacity: 1 },
      ],
      "linear",
    ),
  ];
}
