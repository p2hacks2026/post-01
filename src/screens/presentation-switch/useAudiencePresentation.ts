import type { AudiencePresentation } from "@shared/presentation";
import { client } from "../../api";
import { usePresentationLookup } from "./usePresentationLookup";

async function loadPresentation(joinCode: string): Promise<AudiencePresentation | null> {
  const res = await client.api.join[":joinCode"].$get({ param: { joinCode } });
  if (res.status === 404) return null;
  if (res.status !== 200) throw new Error(`GET join failed: ${res.status}`);
  return res.json();
}

export function useAudiencePresentation(joinCode: string) {
  return usePresentationLookup(joinCode, loadPresentation);
}
