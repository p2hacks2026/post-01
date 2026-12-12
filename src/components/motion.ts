// 時間とイージングは発表メニュー（PresenterActions.tsx）と同じ値。transition-* と一緒に使う
export const motionClass =
  "duration-[160ms] ease-[cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:transition-none";

// Base UI の Dialog と AlertDialog の Backdrop と Popup に付ける
export const dialogBackdropClass = `fixed inset-0 bg-black/50 transition-opacity ${motionClass} data-ending-style:opacity-0 data-starting-style:opacity-0`;

// Popup は -translate-1/2 で中央に置くので、大きさは translate と別のプロパティの scale で変える
export const dialogPopupMotionClass = `transition-[opacity,scale] ${motionClass} data-ending-style:scale-[0.97] data-ending-style:opacity-0 data-starting-style:scale-[0.97] data-starting-style:opacity-0`;

// ボタンの hover で変わる枠の色、背景の色、明るさに付ける
export const hoverMotionClass = `transition-[border-color,background-color,filter] ${motionClass}`;
