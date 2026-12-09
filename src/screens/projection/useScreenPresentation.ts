import type { ScreenPresentation } from "@shared/presentation";
import { client } from "../../api";
import { usePresentationLookup } from "../presentation-switch/usePresentationLookup";

async function loadPresentation(joinCode: string): Promise<ScreenPresentation | null> {
  const res = await client.api.screen[":joinCode"].$get({ param: { joinCode } });
  if (res.status === 404) return null;
  if (res.status !== 200) throw new Error(`GET screen failed: ${res.status}`);
  return res.json();
}

export function useScreenPresentation(joinCode: string) {
  return usePresentationLookup(joinCode, loadPresentation);
}
