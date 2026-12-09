import type { Exclamation } from "@shared/exclamation";
import type { ExclamationKindId } from "@shared/exclamation-kinds";
import { type ComponentProps, type ReactNode, useLayoutEffect, useRef, useState } from "react";
import { ExclamationKindIcon, exclamationKindColorClass } from "./ExclamationKindIcon";
import { type MarkerPlacement, placeMarker } from "./marker-placement";

type Props = {
  position: Exclamation["position"];
  kind: ExclamationKindId;
  // アイコンの横に出す吹き出しか入力欄。出さないときは null
  panel: ReactNode;
  // 渡すと、アイコンと点を押せるボタンにする
  button?: Omit<ComponentProps<"button">, "type" | "className" | "children">;
};

// スライドと同じ大きさの層の中に置く。点の中心が position の割合の位置に来る
export function ExclamationMarker({ position, kind, panel, button }: Props) {
  const anchorRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [placement, setPlacement] = useState<MarkerPlacement>({
    iconBelow: false,
    panelLeft: false,
  });
  // 吹き出しと入力欄の幅は出したあとで変わらないので、出したとき、位置が変わったとき、画面の大きさが変わったときに測る。
  // 画面の高さだけが変わってもスライドの大きさが変わるので、resize のたびに測る
  const panelShown = panel !== null;
  useLayoutEffect(() => {
    const measure = () => {
      if (anchorRef.current === null) return;
      const anchor = anchorRef.current.getBoundingClientRect();
      const next = placeMarker(
        { x: anchor.left, y: anchor.top },
        panelRef.current?.offsetWidth ?? 0,
        document.documentElement.clientWidth,
      );
      setPlacement((prev) =>
        prev.iconBelow === next.iconBelow && prev.panelLeft === next.panelLeft ? prev : next,
      );
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [position.x, position.y, panelShown]);

  const iconClassName = `absolute -left-7.5 flex w-15 items-center gap-3 ${exclamationKindColorClass(kind)} ${
    placement.iconBelow ? "-top-1.5 flex-col-reverse" : "-top-[78px] flex-col"
  }`;
  const icon = (
    <>
      <span className="flex size-15 items-center justify-center rounded-[10px] bg-current">
        <ExclamationKindIcon kind={kind} className="h-auto w-10" />
      </span>
      <span className="size-3 rounded-full bg-current" />
    </>
  );

  return (
    <div
      ref={anchorRef}
      className={`absolute size-0 drop-shadow-[0_4px_2px_rgb(0_0_0/0.25)] ${panelShown ? "z-10" : ""}`}
      style={{ left: `${position.x * 100}%`, top: `${position.y * 100}%` }}
    >
      {button === undefined ? (
        <div className={iconClassName}>{icon}</div>
      ) : (
        <button type="button" className={iconClassName} {...button}>
          {icon}
        </button>
      )}
      {panelShown && (
        <div
          ref={panelRef}
          className={`absolute ${placement.panelLeft ? "right-[50px]" : "left-[50px]"} ${
            placement.iconBelow ? "top-[18px]" : "-top-[78px]"
          }`}
        >
          {panel}
        </div>
      )}
    </div>
  );
}
