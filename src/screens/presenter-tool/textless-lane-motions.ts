// left は transform を除いたチップの左端、offset はいま translateX で動いている量
export type TextlessChipLayout = {
  id: string;
  left: number;
  offset: number;
  count: number;
};

export type TextlessChipPrevious = {
  left: number;
  count: number;
};

// from は、新しい位置から見た、動かし始める位置（常に負＝右方向への移動）
export type TextlessChipMotion =
  | { id: string; kind: "enter" }
  | { id: string; kind: "bump" }
  | { id: string; kind: "slide"; from: number };

export function textlessLaneMotions(
  previous: ReadonlyMap<string, TextlessChipPrevious>,
  chips: readonly TextlessChipLayout[],
): TextlessChipMotion[] {
  return chips.flatMap((chip): TextlessChipMotion[] => {
    const before = previous.get(chip.id);
    if (before === undefined) return [{ id: chip.id, kind: "enter" }];
    if (chip.count > before.count) return [{ id: chip.id, kind: "bump" }];
    // 右方向へ移動した既存要素だけ滑らかに押し流す（左へ戻る動きは付けない）
    if (before.left - chip.left < -0.5) {
      const from = before.left + chip.offset - chip.left;
      if (from < -0.5) return [{ id: chip.id, kind: "slide", from }];
    }
    return [];
  });
}
