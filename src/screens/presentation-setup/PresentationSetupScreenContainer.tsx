import type { PresenterPresentation } from "@shared/presentation";
import { presentationNameFromFilename } from "@shared/presentation-name";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { client } from "../../api";
import { useNotice } from "../../components/Notice";
import { openDisplayWindow } from "../../features/display-window/open-display-window";
import { joinUrl } from "../../features/presentation-links/join-url";
import { loadPresenterPresentation } from "../presentation-switch/usePresenterPresentation";
import { handOver, handoverFor } from "./handover";
import type { SlideUpload } from "./import-pdf";
import type { ImportProgress } from "./import-progress";
import { SlideImport } from "./import-slides";
import { readLastPresenterToken, saveLastPresenterToken } from "./last-presentation";
import { IMPORT_ERROR_MESSAGES, type ImportError, RETRY_LABELS } from "./PdfDropZone";
import { PresentationSetupScreen, type RenderedSlide } from "./PresentationSetupScreen";
import { preloadSlides, shownSlideIndex } from "./preload-slides";
import { RenderedSlides, slidesWhileReplacing } from "./rendered-slides";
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
  // 切り替える部分が、準備中になってから引いた発表
  presentation: PresenterPresentation;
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

function useRenderedSlides() {
  const [slides, setSlides] = useState<RenderedSlide[]>([]);
  const [rendered] = useState(() => new RenderedSlides(setSlides));
  useEffect(() => () => rendered.clear(), [rendered]);
  return { slides, add: rendered.add, clear: rendered.clear };
}

function useSelection(initial: number) {
  const [selectedIndex, setSelectedIndex] = useState(initial);
  // 画像の読み込みを待ったあとは、その間に選び直した番号を ref から読む
  const latest = useRef(initial);
  const select = (index: number) => {
    latest.current = index;
    setSelectedIndex(index);
  };
  return { selectedIndex, select, latest };
}

function ImportScreen({ onCreated, onRestore }: BeforeImportProps) {
  const restorable = useRestorablePresenterToken();
  const [importing, setImporting] = useState(false);
  const [progress, setProgress] = useState<ImportProgress>();
  const [error, setError] = useState<ImportError>();
  // 取り込みの途中で設定した値も保存できるよう、保存するときは ref から読む
  const [names, setNames] = useState<PresentationNames>({
    presentationName: "",
    presenterName: "",
  });
  const namesRef = useRef(names);
  const rendered = useRenderedSlides();
  const selection = useSelection(0);
  const sidebarRef = useRef<HTMLDivElement>(null);
  const [slideImport] = useState(() => new SlideImport());
  useEffect(() => () => slideImport.stop(), [slideImport]);

  const importPdf = (file?: File) =>
    slideImport.run(file, {
      addPage: rendered.add,
      discardPages: () => {
        rendered.clear();
        selection.select(0);
      },
      showImporting: () => {
        setImporting(true);
        setProgress(undefined);
        setError(undefined);
      },
      showProgress: setProgress,
      showError: (reason) => {
        setImporting(false);
        setProgress(undefined);
        setError(reason);
      },
      open: async (upload, signal) => {
        saveLastPresenterToken(upload.presenterToken);
        if (!(await saveNamesEnteredBeforeImport(upload))) return "names-save-failed";
        const presentation = await loadPresenterPresentation(upload.presenterToken, signal);
        if (!presentation) return "open-failed";
        await preloadSlides(presentation.slides, () => selection.latest.current, signal);
        signal.throwIfAborted();
        handOver({
          presenterToken: upload.presenterToken,
          presentation,
          selectedIndex: selection.latest.current,
          sidebarScrollTop: sidebarRef.current?.scrollTop ?? 0,
        });
        await onCreated(upload.presenterToken);
        return undefined;
      },
    });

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
      selectedIndex={selection.selectedIndex}
      onSelect={selection.select}
      sidebarRef={sidebarRef}
      importing={importing}
      importProgress={progress}
      pages={rendered.slides}
      importError={error}
      onFileSelect={(file) => void importPdf(file)}
      onRetryUpload={error && RETRY_LABELS[error] ? () => void importPdf() : undefined}
      onRestore={
        restorable === null
          ? undefined
          : () => {
              if (!importing) onRestore(restorable);
            }
      }
    />
  );
}

function PreparedScreen({ presenterToken, presentation, onDisplayOpen }: PreparedProps) {
  const started = presentation.startedAt !== null;
  const openDisplay = () => onDisplayOpen(openDisplayWindow(presentation.joinCode));
  const [slides, setSlides] = useState(presentation.slides);
  const replacement = useRenderedSlides();
  const shownSlides = slidesWhileReplacing(slides, replacement.slides);
  const [handover] = useState(() => handoverFor(presenterToken));
  const selection = useSelection(handover?.selectedIndex ?? 0);
  const sidebarRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (handover && sidebarRef.current) sidebarRef.current.scrollTop = handover.sidebarScrollTop;
  }, [handover]);
  const [names, setNames] = useState<PresentationNames>({
    presentationName: presentation.presentationName,
    presenterName: presentation.presenterName,
  });
  const [scriptSaveFailed, setScriptSaveFailed] = useState(false);
  const [starting, setStarting] = useState(false);
  const startingRef = useRef(false);
  const [replacing, setReplacing] = useState(false);
  const [replaceProgress, setReplaceProgress] = useState<ImportProgress>();
  const [reloadFailed, setReloadFailed] = useState(false);
  const notice = useNotice();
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
    if (startingRef.current) return;
    startingRef.current = true;
    openDisplay();
    setStarting(true);
    try {
      if (!(await autosave.flush())) return;
      const operation = started ? "resume" : "start";
      const response = await client.api.presenter[":presenterToken"][operation].$post({
        param: { presenterToken },
      });
      if (response.status !== 200) showStartFailure();
    } catch {
      showStartFailure();
    } finally {
      startingRef.current = false;
      setStarting(false);
    }
  }

  function showStartFailure() {
    notice.show(
      started ? "発表に戻れませんでした" : "発表を開始できませんでした。もう一度お試しください",
    );
  }

  async function replacePdf(file: File) {
    if (replaceRequest.current) return;
    const controller = new AbortController();
    replaceRequest.current = controller;
    setReplacing(true);
    setReplaceProgress(undefined);
    try {
      if (!(await saveScriptsBeforeReplace(controller.signal))) return;
      await replaceSlides(presenterToken, file, controller.signal, {
        addPage: replacement.add,
        showProgress: setReplaceProgress,
        reload: () => reloadSlides(controller.signal),
        restore: () => restoreSlides(controller.signal),
        notify: notice.show,
      });
    } finally {
      replaceRequest.current = null;
      if (!controller.signal.aborted) {
        setReplacing(false);
        setReplaceProgress(undefined);
      }
    }
  }

  // 差し替えたあとは引き直したスライドで入力欄を置き換えるので、保存していない台本を残したまま差し替えない。
  // 残すと、入力欄と保存される台本が食い違い、なくなったページの台本は保存できずに開始も通らなくなる
  async function saveScriptsBeforeReplace(signal: AbortSignal) {
    const saved = await autosave.flush();
    if (!saved && !signal.aborted) {
      notice.show("台本を保存できなかったため、PDFを差し替えられませんでした");
    }
    return saved;
  }

  async function restoreSlides(signal: AbortSignal) {
    await preloadSlides(slides, () => selection.latest.current, signal).catch(() => {});
    if (signal.aborted) return;
    selection.select(shownSlideIndex(selection.latest.current, slides.length));
    replacement.clear();
  }

  // サーバーでは差し替えが終わっているので、引き直せなくても差し替えの失敗とは出さない。
  // 画面には前のスライドが残り、新しいページ数を超える台本は保存できないので、引き直せるまで台本の入力と開始を止める
  async function reloadSlides(signal: AbortSignal) {
    try {
      const result = await loadPresenterPresentation(presenterToken, signal);
      if (!result) throw new Error("発表が見つかりません");
      const next = result.slides;
      await preloadSlides(next, () => selection.latest.current, signal);
      if (signal.aborted) return;
      selection.select(shownSlideIndex(selection.latest.current, next.length));
      setSlides(next);
      setReloadFailed(false);
      replacement.clear();
    } catch {
      if (signal.aborted) return;
      setReloadFailed(true);
      await restoreSlides(signal);
    }
  }

  return (
    <PresentationSetupScreen
      view="prepared"
      names={names}
      onNamesSave={async (newNames) => {
        const saved = await saveNames(presenterToken, newNames).catch(() => false);
        if (saved) setNames(newNames);
        return saved;
      }}
      selectedIndex={selection.selectedIndex}
      onSelect={selection.select}
      sidebarRef={sidebarRef}
      slides={shownSlides}
      joinUrl={joinUrl(presentation.joinCode)}
      onOpenDisplay={openDisplay}
      onCopyJoinLinkFailed={() => notice.show("参加リンクをコピーできませんでした")}
      scriptSaveFailed={scriptSaveFailed}
      started={started}
      hasExclamations={presentation.hasExclamations}
      starting={starting}
      replacing={replacing}
      replaceProgress={replaceProgress}
      reloadFailed={reloadFailed}
      onScriptChange={(index, script) => {
        setSlides((current) =>
          current.map((slide, i) => (i === index ? { ...slide, script } : slide)),
        );
        autosave.edit(index + 1, script);
      }}
      onStart={start}
      onPdfReplace={(file) => void replacePdf(file)}
      onPdfReject={(reason) => notice.show(IMPORT_ERROR_MESSAGES[reason])}
    />
  );
}
