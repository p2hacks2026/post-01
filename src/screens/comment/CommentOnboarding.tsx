import { Dialog } from "@base-ui/react/dialog";
import { IconPointerFilled } from "@tabler/icons-react";
import { type CSSProperties, useLayoutEffect, useRef, useState } from "react";

type Rect = { left: number; top: number; width: number; height: number };

type Step = {
  // 明るくする部品。コメント画面の部品に付けた data-onboarding の値
  target: string;
  text: string;
  // 明るくする範囲を部品より広げる幅と、その角の丸み
  padding: number;
  radius: number;
  // ポインターの先を置く場所。明るくする範囲の左上を 0、右下を 1 とする
  pointer: { x: number; y: number };
  placeCard: (spot: Rect) => CSSProperties;
};

const CARD_GAP = 12;

const STEPS: Step[] = [
  {
    target: "slide",
    text: "スライドをクリックすると、その場所にリアクションを置けます",
    padding: 0,
    radius: 0,
    pointer: { x: 0.6, y: 0.4 },
    placeCard: (spot) => ({
      left: spot.left + spot.width / 2,
      top: spot.top + spot.height - 24,
      translate: "-50% -100%",
    }),
  },
  {
    target: "kind-bar",
    text: "リアクションの種類はここで選べます",
    padding: 6,
    radius: 30,
    pointer: { x: 0.25, y: 0.5 },
    placeCard: (spot) => ({
      left: spot.left + spot.width / 2,
      top: spot.top - CARD_GAP,
      translate: "-50% -100%",
    }),
  },
  {
    target: "input",
    text: "文字を入力して Enter で送信できます",
    padding: 8,
    radius: 16,
    pointer: { x: 0.45, y: 0.5 },
    placeCard: (spot) => ({
      left: spot.left + spot.width,
      top: spot.top - CARD_GAP,
      translate: "-100% -100%",
    }),
  },
  {
    target: "reaction",
    text: "コメントにも、ここからリアクションを付けられます",
    padding: 6,
    radius: 12,
    pointer: { x: 0.5, y: 0.5 },
    placeCard: (spot) => ({
      left: spot.left - CARD_GAP,
      top: spot.top + spot.height / 2,
      translate: "-100% -50%",
    }),
  },
];

// 同じ値の部品がいくつもあるときは、最後のものを明るくする。コメント欄は下端を追うので、最後のコメントが見えている
function spotOf(step: Step): Rect | null {
  const element = [...document.querySelectorAll(`[data-onboarding="${step.target}"]`)].at(-1);
  if (element === undefined) return null;
  const rect = element.getBoundingClientRect();
  return {
    left: rect.left - step.padding,
    top: rect.top - step.padding,
    width: rect.width + step.padding * 2,
    height: rect.height + step.padding * 2,
  };
}

type ShownStep = { step: Step; spot: Rect };

// コメントがまだないときのように、部品が画面にないステップは説明しない
function measureSteps(): ShownStep[] {
  return STEPS.flatMap((step) => {
    const spot = spotOf(step);
    return spot === null ? [] : [{ step, spot }];
  });
}

export function CommentOnboarding({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [stepIndex, setStepIndex] = useState(0);
  const [shownSteps, setShownSteps] = useState<ShownStep[]>([]);
  const nextButtonRef = useRef<HTMLButtonElement>(null);

  useLayoutEffect(() => {
    if (!open) return;
    const measure = () => setShownSteps(measureSteps());
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [open]);

  const shown = shownSteps[stepIndex];
  if (shown === undefined) return null;
  const { step, spot } = shown;
  const last = stepIndex === shownSteps.length - 1;

  function next() {
    if (last) onClose();
    else setStepIndex(stepIndex + 1);
  }

  return (
    <Dialog.Root
      open={open}
      // 外を押したときは閉じずに次へ進めるので、Base UI には閉じさせない
      disablePointerDismissal
      onOpenChange={(nextOpen) => {
        if (!nextOpen) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Backdrop onClick={next} className="fixed inset-0 z-40" />
        <div
          aria-hidden="true"
          style={{ ...spot, borderRadius: step.radius }}
          className="pointer-events-none fixed z-40 shadow-[0_0_0_200vmax_rgb(0_0_0/0.65)] ring-2 ring-dark-text/80 transition-[left,top,width,height,border-radius] duration-200 motion-reduce:transition-none"
        />
        <span
          aria-hidden="true"
          style={{
            left: spot.left + spot.width * step.pointer.x,
            top: spot.top + spot.height * step.pointer.y,
          }}
          className="pointer-events-none fixed z-40 transition-[left,top] duration-200 motion-reduce:transition-none"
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
