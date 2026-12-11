import type { PresenterPresentation } from "@shared/presentation";
import { client } from "../../api";
import { usePresentationLookup } from "./usePresentationLookup";

export async function loadPresenterPresentation(
  presenterToken: string,
): Promise<PresenterPresentation | null> {
  const res = await client.api.presenter[":presenterToken"].$get({ param: { presenterToken } });
  if (res.status === 404) return null;
  if (res.status !== 200) throw new Error(`GET presenter failed: ${res.status}`);
  return res.json();
}

export function usePresenterPresentation(presenterToken: string) {
  return usePresentationLookup(presenterToken, loadPresenterPresentation);
}
