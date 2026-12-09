import { useEffect, useRef, useState } from "react";
import { importPdf } from "./importPdf";
import type { ImportError } from "./PdfDropZone";
import { PresentationSetupScreen } from "./PresentationSetupScreen";
import { type PresenterPresentation, putScript, startPresentation } from "./presenterApi";
import { createScriptSaver } from "./scriptSaver";

const SCRIPT_SAVE_DELAY_MS = 1000;

// presentation がないときは PDF を取り込む前、あるときは準備中の発表として動く
export type PresentationSetupScreenContainerProps =
  | { presentation?: undefined; onCreated: (presenterToken: string) => void }
  | {
      presenterToken: string;
      presentation: PresenterPresentation;
      onStarted: () => void;
    };

export function PresentationSetupScreenContainer(props: PresentationSetupScreenContainerProps) {
  if (props.presentation === undefined) return <ImportContainer onCreated={props.onCreated} />;
  return (
    <PreparingContainer
      // 別の発表に移ったときに、前の発表の台本の保存を引き継がない
      key={props.presenterToken}
      presenterToken={props.presenterToken}
      presentation={props.presentation}
      onStarted={props.onStarted}
    />
  );
}

function ImportContainer({ onCreated }: { onCreated: (presenterToken: string) => void }) {
  const [importing, setImporting] = useState(false);
  const [importError, setImportError] = useState<ImportError>();
  const importRef = useRef<AbortController>(null);

  useEffect(() => () => importRef.current?.abort(), []);

  return (
    <PresentationSetupScreen
      importing={importing}
      importError={importError}
      onFileSelect={async (file) => {
        if (importRef.current) return;
        const controller = new AbortController();
        importRef.current = controller;
        setImporting(true);
        setImportError(undefined);
        const result = await importPdf(file, controller.signal);
        if (controller.signal.aborted) return;
        if (result.ok) {
          onCreated(result.presenterToken);
          return;
        }
        importRef.current = null;
        setImporting(false);
        setImportError(result.reason);
      }}
    />
  );
}

function PreparingContainer({
  presenterToken,
  presentation,
  onStarted,
}: {
  presenterToken: string;
  presentation: PresenterPresentation;
  onStarted: () => void;
}) {
  const [scripts, setScripts] = useState(() => presentation.slides.map((slide) => slide.script));
  const [scriptSaveFailed, setScriptSaveFailed] = useState(false);
  const [saver] = useState(() =>
    createScriptSaver({
      save: (slideIndex, script) => putScript(presenterToken, slideIndex + 1, script),
      delayMs: SCRIPT_SAVE_DELAY_MS,
      onFailedChange: setScriptSaveFailed,
    }),
  );
  const startingRef = useRef(false);

  // 画面を離れるときに、入力が止まるのを待っている台本を送る
  useEffect(() => () => void saver.flush(), [saver]);

  return (
    <PresentationSetupScreen
      slides={presentation.slides.map((slide, index) => ({
        imageUrl: slide.imageUrl,
        script: scripts[index] ?? "",
      }))}
      scriptSaveFailed={scriptSaveFailed}
      onScriptChange={(slideIndex, script) => {
        setScripts((current) => current.with(slideIndex, script));
        saver.change(slideIndex, script);
      }}
      onStart={async () => {
        if (startingRef.current) return;
        startingRef.current = true;
        // 開始したあとは台本を保存できないので、保存を待っている台本を先に送る。保存できなければ開始しない
        try {
          if (!(await saver.flush())) throw new Error("script_save_failed");
          await startPresentation(presenterToken);
          onStarted();
        } catch {
          // 開始に失敗したことを出す欄は表示する部分にまだないので、もう一度押せるようにだけする
          startingRef.current = false;
        }
      }}
    />
  );
}
