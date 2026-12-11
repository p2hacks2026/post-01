import type { PresenterPresentation } from "@shared/presentation";
import { presentationNameFromFilename } from "@shared/presentation-name";
import { useEffect, useRef, useState } from "react";
import { client } from "../../api";
import { Notice, useNoticeMessage } from "../../components/Notice";
import { openDisplayWindow } from "../../features/display-window/open-display-window";
import { joinUrl } from "../../features/presentation-links/join-url";
import type { SlidePage, SlideUpload } from "./import-pdf";
import { readLastPresenterToken, saveLastPresenterToken } from "./last-presentation";
import { IMPORT_ERROR_MESSAGES, type ImportError } from "./PdfDropZone";
import { PresentationSetupScreen } from "./PresentationSetupScreen";
import { replaceSlides } from "./replace-slides";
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

function revokeAll(urls: string[]) {
  for (const url of urls.splice(0)) URL.revokeObjectURL(url);
}

// 描き終えたページを、サーバーに置く前から画面に出せる URL にして持つ
function useRenderedSlides() {
  const [slides, setSlides] = useState<{ thumbnailUrl: string; imageUrl: string }[]>([]);
  const urls = useRef<string[]>([]);
  useEffect(() => {
    const created = urls.current;
    return () => revokeAll(created);
  }, []);
  return {
    slides,
    add: (page: SlidePage) => {
      const slide = {
        thumbnailUrl: URL.createObjectURL(page.thumbnail),
        imageUrl: URL.createObjectURL(page.image),
      };
      urls.current.push(slide.thumbnailUrl, slide.imageUrl);
      setSlides((current) => [...current, slide]);
    },
    clear: () => {
      revokeAll(urls.current);
      setSlides([]);
    },
  };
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
  const rendered = useRenderedSlides();
  // 画像の送信を再試行する間も描画を続けるので、中断は選んだファイルごとに持つ
  const selection = useRef<AbortController | null>(null);
  const running = useRef(false);
  const pending = useRef<SlideUpload | null>(null);
  useEffect(() => () => selection.current?.abort(), []);

  async function importPdf(file?: File) {
    if (running.current) return;
    if (file) {
      selection.current?.abort();
      selection.current = new AbortController();
      pending.current = null;
      rendered.clear();
    }
    const controller = selection.current;
    if (!controller) return;
    running.current = true;
    setImporting(true);
    setError(undefined);
    try {
      // PDF.js はトップでファイルが選ばれたときにだけ読み込む。
      const { preparePresentation, uploadSlides } = await import("./import-pdf");
      if (file) {
        const result = await preparePresentation(file, controller.signal, rendered.add);
        if (!result.ok) {
          rendered.clear();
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
        rendered.clear();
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
      if (!controller.signal.aborted) {
        if (!pending.current) rendered.clear();
        setError(pending.current ? "upload-failed" : "failed");
      }
    } finally {
      running.current = false;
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
      thumbnailUrls={rendered.slides.map((slide) => slide.thumbnailUrl)}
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
  const replacement = useRenderedSlides();
  // 台本は差し替え後も同じ番号のスライドに引き継がれるので、描き終えたページにも番号で付ける
  const shownSlides =
    replacement.slides.length > 0
      ? replacement.slides.map((slide, index) => ({
          ...slide,
          script: slides[index]?.script ?? "",
        }))
      : slides;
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
      await replaceSlides(presenterToken, file, controller.signal, {
        addPage: replacement.add,
        discardPages: replacement.clear,
        notify: setNotice,
        reload: () => reloadSlides(controller.signal),
      });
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
        slides={shownSlides}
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
