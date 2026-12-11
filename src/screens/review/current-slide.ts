// スクロールで位置を合わせたまとまりの上端は、線と小数点以下でずれることがある
const TOLERANCE = 1;

// 上端が線より上にある最後のまとまりを、いま見ているスライドとする。どれも線より下なら null
export function currentSlideIndex(sectionTops: readonly number[], line: number): number | null {
  let current: number | null = null;
  for (const [index, top] of sectionTops.entries()) {
    if (top > line + TOLERANCE) break;
    current = index;
  }
  return current;
}
