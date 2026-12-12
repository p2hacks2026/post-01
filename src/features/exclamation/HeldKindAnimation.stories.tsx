import { EXCLAMATION_KINDS } from "@shared/exclamation-kinds";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useEffect, useState } from "react";
import { HeldKindAnimation } from "./HeldKindAnimation";
import { heldAnimationDurationMs } from "./held-playback";
import {
  ANIMATION_DOT_CENTER,
  ANIMATION_SQUARE_WIDTH,
  EXCLAMATION_KIND_ANIMATIONS,
} from "./kind-animations";

const HOLD_MS = 3000;
const SCALE = 52 / ANIMATION_SQUARE_WIDTH;

// 6種類を並べ、終わるたびに置き直して、揺れ方をくり返し見られるようにする
function AllKinds() {
  const [round, setRound] = useState(0);
  useEffect(() => {
    const longest = Math.max(
      ...EXCLAMATION_KINDS.map(({ id }) => heldAnimationDurationMs(id, HOLD_MS)),
    );
    const timer = setTimeout(() => setRound(round + 1), longest + 800);
    return () => clearTimeout(timer);
  }, [round]);
  return (
    <div className="flex flex-wrap gap-4 bg-[#f0f0f0] p-6">
      {EXCLAMATION_KINDS.map(({ id, name }) => {
        const { w, h } = EXCLAMATION_KIND_ANIMATIONS[id];
        return (
          <div key={id} className="relative h-[200px] w-[160px]">
            <span className="absolute top-0 left-0 text-xs text-[#8a8a8a]">{name}</span>
            <HeldKindAnimation
              key={round}
              kind={id}
              holdMs={HOLD_MS}
              style={{
                position: "absolute",
                left: 80 - ANIMATION_DOT_CENTER.x * SCALE,
                top: 170 - ANIMATION_DOT_CENTER.y * SCALE,
                width: w * SCALE,
                height: h * SCALE,
              }}
            />
          </div>
        );
      })}
    </div>
  );
}

const meta = { component: AllKinds } satisfies Meta<typeof AllKinds>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
