import type { PresenterPresentation } from "@shared/presentation";

type Handover = {
  presenterToken: string;
  presentation: PresenterPresentation;
  selectedIndex: number;
  sidebarScrollTop: number;
};

let handover: Handover | null = null;

export function handOver(next: Handover) {
  handover = next;
}

export function handoverFor(presenterToken: string) {
  return handover?.presenterToken === presenterToken ? handover : null;
}

export function clearHandover() {
  handover = null;
}
