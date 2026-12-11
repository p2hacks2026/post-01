import type { PresenterPresentation } from "@shared/presentation";
import { presentationNameFromFilename } from "@shared/presentation-name";
import { useEffect, useRef, useState } from "react";
import { client } from "../../api";
import { Notice, useNoticeMessage } from "../../components/Notice";
import { openDisplayWindow } from "../../features/display-window/open-display-window";
import { joinUrl } from "../../features/presentation-links/join-url";
import type { SlideUpload } from "./import-pdf";
import { readLastPresenterToken, saveLastPresenterToken } from "./last-presentation";
import { IMPORT_ERROR_MESSAGES, type ImportError } from "./PdfDropZone";
import { PresentationSetupScreen } from "./PresentationSetupScreen";
import { ScriptAutosave } from "./script-autosave";
import type { PresentationNames } from "./SettingsCard";

type BeforeImportProps = {
  view: "before-import";
  onCreated: (presenterToken: string) => Promise<void>;
  onRestore: (presenterToken: string) => void;
};
type PreparedProps = {
  view: "prepared";
  presenterToken: string;
  onDisplayOpen: (opened: boolean) => void;
  presentation: Pick<
    PresenterPresentation,
    "joinCode" | "presentationName" | "presenterName" | "slides"
  >;
};

async function saveNames(presenterToken: string, names: PresentationNames) {
  const response = await client.api.presenter[":presenterToken"].names.$put({
    param: { presenterToken },
    json: names,
  });
  return response.status === 204;
}

export function PresentationSetupScreenContainer(props: BeforeImportProps | PreparedProps) {
  if (props.view === "before-import") return <ImportScreen {...props} />;
  return <PreparedScreen key={props.presenterToken} {...props} />;
}

// 記録した発表が見つからないときだけ null を返す。引けなかったときは、見つからないと決められないので返す
function useRestorablePresenterToken() {
  const [restorable, setRestorable] = useState<string | null>(null);
  useEffect(() => {
    const saved = readLastPresenterToken();
    if (saved === null) return;
    let ignore = false;
    void client.api.presenter[":presenterToken"]
      .$get({ param: { presenterToken: saved } })
      .catch(() => null)
      .then((response) => {
        if (!ignore && response?.status !== 404) setRestorable(saved);
      });
    return () => {
      ignore = true;
    };
  }, []);
  return restorable;
}

function ImportScreen({ onCreated, onRestore }: BeforeImportProps) {
  const restorable = useRestorablePresenterToken();
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState<ImportError>();
  // 取り込みの途中で設定した値も保存できるよう、保存するときは ref から読む
  const [names, setNames] = useState<PresentationNames>({
    presentationName: "",
    presenterName: "",
  });
  const namesRef = useRef(names);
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
      // PDF.js は発表を作る前の表示でファイルが選ばれたときにだけ読み込む。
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
      saveLastPresenterToken(pending.current.presenterToken);
      if (!(await saveNamesEnteredBeforeImport(pending.current))) {
        if (!controller.signal.aborted) setError("names-save-failed");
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

  // 何も入力していなければ、発表を作ったときの値のままにする。
  // 発表名だけが空のときは、発表を作ったときと同じくファイル名から作った発表名を送る
  async function saveNamesEnteredBeforeImport(upload: SlideUpload) {
    const { presentationName, presenterName } = namesRef.current;
    if (presentationName === "" && presenterName === "") return true;
    return saveNames(upload.presenterToken, {
      presentationName: presentationName || presentationNameFromFilename(upload.filename),
      presenterName,
    }).catch(() => false);
  }

  return (
    <PresentationSetupScreen
      view="before-import"
      names={names}
      onNamesSave={async (newNames) => {
        namesRef.current = newNames;
        setNames(newNames);
        return true;
      }}
      importing={importing}
      importError={error}
      onFileSelect={importPdf}
      onRetryUpload={
        error === "upload-failed" || error === "names-save-failed"
          ? () => void importPdf()
          : undefined
      }
      onRestore={restorable === null ? undefined : () => onRestore(restorable)}
    />
  );
}

function PreparedScreen({ presenterToken, presentation, onDisplayOpen }: PreparedProps) {
  const openDisplay = () => onDisplayOpen(openDisplayWindow(presentation.joinCode));
  const [slides, setSlides] = useState(presentation.slides);
  const [names, setNames] = useState<PresentationNames>({
    presentationName: presentation.presentationName,
    presenterName: presentation.presenterName,
  });
  const [scriptSaveFailed, setScriptSaveFailed] = useState(false);
  const [starting, setStarting] = useState(false);
  const [startFailed, setStartFailed] = useState(false);
  const [replacing, setReplacing] = useState(false);
  const [reloadFailed, setReloadFailed] = useState(false);
  const [notice, setNotice] = useNoticeMessage();
  const replaceRequest = useRef<AbortController | null>(null);
  useEffect(() => () => replaceRequest.current?.abort(), []);
  const [autosave] = useState(
    () =>
      new ScriptAutosave(async (slideNumber, script) => {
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
    openDisplay();
    setStarting(true);
    setStartFailed(false);
    try {
      if (!(await autosave.flush())) return;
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

  async function replacePdf(file: File) {
    if (replaceRequest.current) return;
    const controller = new AbortController();
    replaceRequest.current = controller;
    setReplacing(true);
    try {
      if (!(await saveScriptsBeforeReplace(controller.signal))) return;
      const { prepareReplacement, uploadSlides } = await import("./import-pdf");
      const prepared = await prepareReplacement(presenterToken, file, controller.signal);
      const uploaded = prepared.ok
        ? await uploadSlides(prepared.upload, controller.signal)
        : prepared;
      if (!uploaded.ok) {
        setNotice(replaceErrorMessage(uploaded.reason));
        return;
      }
      await reloadSlides(controller.signal);
    } catch {
      if (!controller.signal.aborted) setNotice(replaceErrorMessage("failed"));
    } finally {
      replaceRequest.current = null;
      if (!controller.signal.aborted) setReplacing(false);
    }
  }

  // 差し替えたあとは引き直したスライドで入力欄を置き換えるので、保存していない台本を残したまま差し替えない。
  // 残すと、入力欄と保存される台本が食い違い、なくなったページの台本は保存できずに開始も通らなくなる
  async function saveScriptsBeforeReplace(signal: AbortSignal) {
    const saved = await autosave.flush();
    if (!saved && !signal.aborted) {
      setNotice("台本を保存できなかったため、PDFを差し替えられませんでした");
    }
    return saved;
  }

  // サーバーでは差し替えが終わっているので、引き直せなくても差し替えの失敗とは出さない。
  // 画面には前のスライドが残り、新しいページ数を超える台本は保存できないので、引き直せるまで台本の入力と開始を止める
  async function reloadSlides(signal: AbortSignal) {
    try {
      const response = await client.api.presenter[":presenterToken"].$get(
        { param: { presenterToken } },
        { init: { signal } },
      );
      if (response.status !== 200) throw new Error("Presentation reload failed");
      setSlides((await response.json()).slides);
      setReloadFailed(false);
    } catch {
      if (!signal.aborted) setReloadFailed(true);
    }
  }

  return (
    <>
      <PresentationSetupScreen
        view="prepared"
        names={names}
        onNamesSave={async (newNames) => {
          const saved = await saveNames(presenterToken, newNames).catch(() => false);
          if (saved) setNames(newNames);
          return saved;
        }}
        slides={slides}
        joinUrl={joinUrl(presentation.joinCode)}
        onOpenDisplay={openDisplay}
        onCopyJoinLinkFailed={() => setNotice("参加リンクをコピーできませんでした")}
        scriptSaveFailed={scriptSaveFailed}
        starting={starting}
        startFailed={startFailed}
        replacing={replacing}
        reloadFailed={reloadFailed}
        onScriptChange={(index, script) => {
          setSlides((current) =>
            current.map((slide, i) => (i === index ? { ...slide, script } : slide)),
          );
          autosave.edit(index + 1, script);
        }}
        onStart={start}
        onPdfReplace={(file) => void replacePdf(file)}
        onPdfReject={(reason) => setNotice(IMPORT_ERROR_MESSAGES[reason])}
      />
      {notice !== null && <Notice>{notice}</Notice>}
    </>
  );
}

function replaceErrorMessage(reason: ImportError) {
  return reason === "failed"
    ? "PDFを差し替えられませんでした。もう一度お試しください"
    : IMPORT_ERROR_MESSAGES[reason];
}
