import type { PresenterSlide } from "@shared/presentation";
import { useEffect, useRef, useState } from "react";
import { client } from "../../api";
import type { SlideUpload } from "./import-pdf";
import type { ImportError } from "./PdfDropZone";
import { PresentationSetupScreen } from "./PresentationSetupScreen";
import { ScriptAutosave } from "./script-autosave";

type TopProps = { onCreated: (presenterToken: string) => Promise<void> };
type PreparedProps = { presenterToken: string; slides: PresenterSlide[] };

export function PresentationSetupScreenContainer(props: TopProps | PreparedProps) {
  if ("onCreated" in props) return <ImportScreen {...props} />;
  return <PreparedScreen key={props.presenterToken} {...props} />;
}

function ImportScreen({ onCreated }: TopProps) {
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState<ImportError>();
  const request = useRef<AbortController | null>(null);
  const pending = useRef<SlideUpload | null>(null);
  useEffect(() => () => request.current?.abort(), []);

  async function importPdf(file?: File) {
    if (request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setImporting(true);
    setError(undefined);
    try {
      // PDF.js はトップでファイルが選ばれたときにだけ読み込む。
      const { preparePresentation, uploadSlides } = await import("./import-pdf");
      if (file) {
        pending.current = null;
        const result = await preparePresentation(file, controller.signal);
        if (!result.ok) {
          setError(result.reason);
          return;
        }
        pending.current = result.upload;
      }
      if (!pending.current) return;
      const uploaded = await uploadSlides(pending.current, controller.signal);
      controller.signal.throwIfAborted();
      if (!uploaded.ok) {
        pending.current = null;
        setError(uploaded.reason);
        return;
      }
      await onCreated(pending.current.presenterToken);
    } catch {
      if (!controller.signal.aborted) setError(pending.current ? "upload-failed" : "failed");
    } finally {
      request.current = null;
      if (!controller.signal.aborted) setImporting(false);
    }
  }

  return (
    <PresentationSetupScreen
      importing={importing}
      importError={error}
      onFileSelect={importPdf}
      onRetryUpload={error === "upload-failed" ? () => void importPdf() : undefined}
    />
  );
}

function PreparedScreen({ presenterToken, slides: initialSlides }: PreparedProps) {
  const [slides, setSlides] = useState(initialSlides);
  const [scriptSaveFailed, setScriptSaveFailed] = useState(false);
  const [starting, setStarting] = useState(false);
  const [startFailed, setStartFailed] = useState(false);
  const [autosave] = useState(
    () =>
      new ScriptAutosave(async (slideNumber, script) => {
        // TODO(#84, #143): 台本を D1 に保存する実装が入ったら、再読み込みして確かめる。
        const response = await client.api.presenter[":presenterToken"].scripts[":slideNumber"].$put(
          {
            param: { presenterToken, slideNumber: String(slideNumber) },
            json: { script },
          },
        );
        if (response.status !== 204) throw new Error("Script save failed");
      }, setScriptSaveFailed),
  );
  useEffect(
    () => () => {
      void autosave.flush();
    },
    [autosave],
  );

  async function start() {
    if (starting) return;
    setStarting(true);
    setStartFailed(false);
    try {
      if (!(await autosave.flush())) return;
      // TODO(#52, #143): 開始の実装後、state_changed で PresenterSwitch が切り替わることを確かめる。
      const response = await client.api.presenter[":presenterToken"].start.$post({
        param: { presenterToken },
      });
      if (response.status !== 200) setStartFailed(true);
    } catch {
      setStartFailed(true);
    } finally {
      setStarting(false);
    }
  }

  return (
    <PresentationSetupScreen
      slides={slides}
      scriptSaveFailed={scriptSaveFailed}
      starting={starting}
      startFailed={startFailed}
      onScriptChange={(index, script) => {
        setSlides((current) =>
          current.map((slide, i) => (i === index ? { ...slide, script } : slide)),
        );
        autosave.edit(index + 1, script);
      }}
      onStart={start}
    />
  );
}
