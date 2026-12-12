// top は transform を除いた行の上端、offset はいま transform で動いている量
export type RowLayout = { id: string; top: number; offset: number };

// from は、新しい位置から見た、動かし始める位置
export type RowMotion = { id: string; kind: "enter" } | { id: string; kind: "move"; from: number };

export function rowMotions(
  previousTops: ReadonlyMap<string, number>,
  rows: readonly RowLayout[],
): RowMotion[] {
  return rows.flatMap((row): RowMotion[] => {
    const before = previousTops.get(row.id);
    if (before === undefined) return [{ id: row.id, kind: "enter" }];
    // 位置が変わっていない行は、動いている途中でもそのまま続ける
    if (Math.abs(before - row.top) < 0.5) return [];
    return [{ id: row.id, kind: "move", from: before + row.offset - row.top }];
  });
}
