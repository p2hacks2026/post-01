import { Dialog } from "@base-ui/react/dialog";
import { IconPointerFilled } from "@tabler/icons-react";
import { type CSSProperties, useId, useLayoutEffect, useRef, useState } from "react";

type Rect = { left: number; top: number; width: number; height: number };

// 明るくする部品。名前はコメント画面の部品に付けた data-onboarding の値で、明るくする範囲を部品より広げる幅と、その角の丸みを持つ
const TARGETS = {
  // 「現在のスライド」の枠まで明るくする
  slide: { padding: 4, radius: 0 },
  "kind-bar": { padding: 6, radius: 30 },
  input: { padding: 8, radius: 16 },
  reaction: { padding: 6, radius: 12 },
};

type Target = keyof typeof TARGETS;

// ポインターの先を置く場所。明るくする範囲の左上を 0、右下を 1 とする
type PointerSpot = { target: Target; x: number; y: number };

type Step = {
  text: string;
  pointer: PointerSpot;
  // あると、この部品も明るくし、ポインターをここから pointer までくり返し動かす
  pointerFrom?: PointerSpot;
  placeCard: (spot: Rect) => CSSProperties;
};

const CARD_GAP = 12;

const SLIDE_POINT: PointerSpot = { target: "slide", x: 0.6, y: 0.4 };
const INPUT_POINT: PointerSpot = { target: "input", x: 0.45, y: 0.5 };

function insideBottom(spot: Rect): CSSProperties {
  return {
    left: spot.left + spot.width / 2,
    top: spot.top + spot.height - 24,
    translate: "-50% -100%",
  };
}

const STEPS: Step[] = [
  {
    text: "スライドの「！」な部分をクリックすると、その場所にリアクションできます",
    pointer: SLIDE_POINT,
    placeCard: insideBottom,
  },
  {
    text: "「！」の種類はここで選択できます",
    pointer: { target: "kind-bar", x: 0.25, y: 0.5 },
    placeCard: (spot) => ({
      left: spot.left + spot.width / 2,
      top: spot.top - CARD_GAP,
      translate: "-50% -100%",
    }),
  },
  {
    text: "コメントを入力して送信できます",
    pointer: INPUT_POINT,
    placeCard: (spot) => ({
      left: spot.left + spot.width,
      top: spot.top - CARD_GAP,
      translate: "-100% -100%",
    }),
  },
  {
    text: "コメントを打ってからスライドの「！」な点をクリックすると、コメント付きのリアクションもできます",
    pointer: SLIDE_POINT,
    pointerFrom: INPUT_POINT,
    placeCard: insideBottom,
  },
  {
    text: "他の人のコメントにも「！」を送り、発表を楽しんでください！",
    pointer: { target: "reaction", x: 0.5, y: 0.5 },
    placeCard: (spot) => ({
      left: spot.left - CARD_GAP,
      top: spot.top + spot.height / 2,
      translate: "-100% -50%",
    }),
  },
];

// 同じ値の部品がいくつもあるときは、最後のものを明るくする。コメント欄は下端を追うので、最後のコメントが見えている
function spotOf(target: Target): Rect | null {
  const element = [...document.querySelectorAll(`[data-onboarding="${target}"]`)].at(-1);
  if (element === undefined) return null;
  const rect = element.getBoundingClientRect();
  const { padding } = TARGETS[target];
  return {
    left: rect.left - padding,
    top: rect.top - padding,
    width: rect.width + padding * 2,
    height: rect.height + padding * 2,
  };
}

type ShownStep = {
  step: Step;
  spot: Rect;
  // ポインターを動かし始める部品の範囲。動かさないステップでは null
  fromSpot: Rect | null;
};

// コメントがまだないときのように、部品が画面にないステップは説明しない
function measureSteps(): ShownStep[] {
  return STEPS.flatMap((step) => {
    const spot = spotOf(step.pointer.target);
    const fromSpot = step.pointerFrom ? spotOf(step.pointerFrom.target) : null;
    if (spot === null || (step.pointerFrom && fromSpot === null)) return [];
    return [{ step, spot, fromSpot }];
  });
}

function pointOf(spot: Rect, pointer: PointerSpot) {
  return { x: spot.left + spot.width * pointer.x, y: spot.top + spot.height * pointer.y };
}

const HOLE_CLASS = "transition-[x,y,width,height,rx] duration-200 motion-reduce:transition-none";

// CSS の x / y / rx を扱わないブラウザーでも穴が開くよう、位置と大きさは属性で渡す
function holeRect(spot: Rect, target: Target) {
  return {
    x: spot.left,
    y: spot.top,
    width: spot.width,
    height: spot.height,
    rx: TARGETS[target].radius,
  };
}

// 出している間だけマウントする
export function CommentOnboarding({ onClose }: { onClose: () => void }) {
  const [stepIndex, setStepIndex] = useState(0);
  const [shownSteps, setShownSteps] = useState<ShownStep[]>([]);
  const nextButtonRef = useRef<HTMLButtonElement>(null);
  const maskId = useId();

  // ステップが進むたびに測り直し、その間に届いたコメントで動いた部品の位置に合わせる
  useLayoutEffect(() => {
    const measure = () => setShownSteps(measureSteps());
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [stepIndex]);

  const shown = shownSteps[stepIndex];
  if (shown === undefined) return null;
  const { step, spot, fromSpot } = shown;
  const last = stepIndex === shownSteps.length - 1;

  function next() {
    if (last) onClose();
    else setStepIndex(stepIndex + 1);
  }

  const holes = [{ key: "pointer", rect: holeRect(spot, step.pointer.target) }];
  const pointerPoint = pointOf(spot, step.pointer);
  let dragOffset: { x: number; y: number } | null = null;
  if (step.pointerFrom && fromSpot !== null) {
    holes.push({ key: "pointer-from", rect: holeRect(fromSpot, step.pointerFrom.target) });
    const fromPoint = pointOf(fromSpot, step.pointerFrom);
    dragOffset = { x: fromPoint.x - pointerPoint.x, y: fromPoint.y - pointerPoint.y };
  }

  return (
    <Dialog.Root
      open
      // 外を押したときは閉じずに次へ進めるので、Base UI には閉じさせない
      disablePointerDismissal
      onOpenChange={(nextOpen) => {
        if (!nextOpen) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Backdrop onClick={next} className="fixed inset-0 z-40" />
        <svg aria-hidden="true" className="pointer-events-none fixed inset-0 z-40 size-full">
          <mask id={maskId}>
            <rect width="100%" height="100%" fill="white" />
            {holes.map((hole) => (
              <rect key={hole.key} fill="black" {...hole.rect} className={HOLE_CLASS} />
            ))}
          </mask>
          <rect width="100%" height="100%" mask={`url(#${maskId})`} className="fill-black/65" />
          {holes.map((hole) => (
            <rect
              key={hole.key}
              {...hole.rect}
              className={`fill-none stroke-dark-text/80 stroke-2 ${HOLE_CLASS}`}
            />
          ))}
        </svg>
        <span
          aria-hidden="true"
          // 動かすステップに入るたびに、アニメーションを最初から再生する
          key={dragOffset === null ? "still" : stepIndex}
          style={
            {
              left: pointerPoint.x,
              top: pointerPoint.y,
              "--onboarding-drag-x": `${dragOffset?.x ?? 0}px`,
              "--onboarding-drag-y": `${dragOffset?.y ?? 0}px`,
            } as CSSProperties
          }
          className={`pointer-events-none fixed z-40 motion-reduce:animate-none motion-reduce:transition-none ${
            dragOffset === null ? "transition-[left,top] duration-200" : "animate-onboarding-drag"
          }`}
        >
          <span className="absolute -top-2 -left-2 size-6 animate-ping rounded-full bg-primary motion-reduce:animate-none" />
          <IconPointerFilled className="relative size-8 stroke-dark-text stroke-[1.5] text-dark-bg drop-shadow-[0_2px_4px_rgb(0_0_0/0.6)]" />
        </span>
        <Dialog.Popup
          initialFocus={nextButtonRef}
          style={step.placeCard(spot)}
          className="fixed z-40 flex w-72 max-w-[calc(100%-2rem)] flex-col gap-3 rounded-xl border border-dark-border bg-dark-surface p-4 text-dark-text antialiased shadow-[0_8px_24px_rgb(0_0_0/0.5)]"
        >
          <Dialog.Title className="text-sm/relaxed font-bold">{step.text}</Dialog.Title>
          <div className="flex items-center gap-3 text-sm">
            <span className="text-light-border tabular-nums">
              {stepIndex + 1} / {shownSteps.length}
            </span>
            {!last && (
              <Dialog.Close className="ml-auto cursor-pointer rounded-md px-2 py-1 text-light-border hover:text-dark-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-secondary">
                スキップ
              </Dialog.Close>
            )}
            <button
              ref={nextButtonRef}
              type="button"
              onClick={next}
              className={`${last ? "ml-auto" : ""} cursor-pointer rounded-lg bg-primary px-4 py-1.5 font-bold hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-secondary`}
            >
              {last ? "はじめる" : "次へ"}
            </button>
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
