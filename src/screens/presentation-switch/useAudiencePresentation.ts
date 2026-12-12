import type { AudiencePresentation } from "@shared/presentation";
import { useCallback, useRef, useState } from "react";
import { client } from "../../api";
import { usePresentationLookup } from "./usePresentationLookup";

async function loadPresentation(joinCode: string): Promise<AudiencePresentation | null> {
  const res = await client.api.join[":joinCode"].$get({ param: { joinCode } });
  if (res.status === 404) return null;
  if (res.status !== 200) throw new Error(`GET join failed: ${res.status}`);
  return res.json();
}

export function useAudiencePresentation(joinCode: string) {
  const [maxShownSlide, setMaxShownSlide] = useState(0);
  // 引き直しが完了するまでは前の履歴を表示する。応答待ちの間に届く番号も落とさない。
  const reading = useRef<{ max: number } | null>(null);
  const load = useCallback(async (code: string) => {
    const read = { max: 0 };
    reading.current = read;
    const presentation = await loadPresentation(code);
    if (reading.current === read && presentation !== null) {
      setMaxShownSlide(Math.max(presentation.maxShownSlide, read.max));
      reading.current = null;
    }
    return presentation;
  }, []);
  const observeSlide = useCallback((slide: number) => {
    if (reading.current) reading.current.max = Math.max(reading.current.max, slide);
    setMaxShownSlide((previous) => Math.max(previous, slide));
  }, []);
  const lookup = usePresentationLookup(joinCode, load);
  return { ...lookup, maxShownSlide, observeSlide };
}
