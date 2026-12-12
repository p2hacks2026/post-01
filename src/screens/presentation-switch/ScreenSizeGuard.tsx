import { Activity, type ReactNode, useSyncExternalStore } from "react";
import { SmallScreenNotice } from "../../components/SmallScreenNotice";

// 小さい表示領域でも使えるようになった画面は、その行だけ false にする。
const restrictSmallScreen = {
  entry: true,
  "presentation-setup": true,
  "presenter-tool": true,
  projection: true,
  start: true,
  comment: true,
  "presenter-review": true,
  "audience-review": true,
  fallback: true,
};

const smallViewport = "(width < 600px), (height < 600px)";

function subscribe(onChange: () => void) {
  const media = window.matchMedia(smallViewport);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

function isSmallViewport() {
  return window.matchMedia(smallViewport).matches;
}

export function ScreenSizeGuard({
  screen,
  children,
}: {
  screen: keyof typeof restrictSmallScreen;
  children: ReactNode;
}) {
  const small = useSyncExternalStore(subscribe, isSmallViewport, () => false);
  const restricted = small && restrictSmallScreen[screen];
  return (
    <>
      {restricted && <SmallScreenNotice />}
      <Activity mode={restricted ? "hidden" : "visible"}>{children}</Activity>
    </>
  );
}
