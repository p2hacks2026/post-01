import { IconArrowBack, IconExternalLink } from "@tabler/icons-react";
import { type ReactNode, type Ref } from "react";
import { SidebarLayout } from "../../components/SidebarLayout";
import type { PdfFileRejection } from "../../features/pdf/validatePdfFile";
import { CopyJoinLinkButton } from "../../features/presentation-links/CopyJoinLinkButton";
import { ScreenSizeGuard } from "../presentation-switch/ScreenSizeGuard";
import type { ImportProgress } from "./import-progress";
import { type ImportError, PdfDropZone } from "./PdfDropZone";
import { PdfReplaceButton } from "./PdfReplaceButton";
import { shownSlideIndex } from "./preload-slides";
import { type PresentationNames, SettingsCard } from "./SettingsCard";
import { setupButtonClass } from "./setup-button";
import { SlideList } from "./SlideList";
import { StartButton } from "./StartButton";

export type RenderedSlide = { thumbnailUrl: string; imageUrl: string };
export type Slide = RenderedSlide & { script: string };

type BeforeImportProps = {
  view: "before-import";
  importing: boolean;
  importProgress?: ImportProgress;
  pages: readonly RenderedSlide[];
  importError?: ImportError;
  onFileSelect: (file: File) => void;
  onRetryUpload?: () => void;
  // 復元できる発表がないときは渡さない。渡さないとボタンを出さない
  onRestore?: () => void;
};

type PreparedProps = {
  view: "prepared";
  slides: readonly Slide[];
  joinUrl: string;
  scriptSaveFailed: boolean;
  // 一度開始した発表では、開始ボタンの代わりに「発表に戻る」を出し、onStart で発表に戻す
  started: boolean;
  // 「！」が届いた発表では、PDF を差し替えられない
  hasExclamations: boolean;
  starting?: boolean;
  replacing: boolean;
  replaceProgress?: ImportProgress;
  reloadFailed: boolean;
  onScriptChange: (slideIndex: number, script: string) => void;
  onOpenDisplay: () => void;
  onCopyJoinLinkFailed: () => void;
  onStart: () => void;
  onPdfReplace: (file: File) => void;
  onPdfReject: (reason: PdfFileRejection) => void;
};

export type PresentationSetupScreenProps = {
  names: PresentationNames;
  onNamesSave: (names: PresentationNames) => Promise<boolean>;
  selectedIndex: number;
  onSelect: (index: number) => void;
  sidebarRef: Ref<HTMLDivElement>;
} & (BeforeImportProps | PreparedProps);

function SidebarFooter({ children }: { children: ReactNode }) {
  return <div className="border-t border-dark-border px-6 py-4">{children}</div>;
}

function SlideStage({
  imageUrl,
  slideNumber,
  children,
}: {
  imageUrl: string | undefined;
  slideNumber: number;
  children: ReactNode;
}) {
  return (
    // justify-center で中央に置くと、画面の高さが足りないときに上にはみ出した分へスクロールできない
    <div className="m-auto flex w-full max-w-255 flex-col gap-8">
      <div className="aspect-video border border-dark-border">
        {imageUrl && (
          <img
            src={imageUrl}
            alt={`スライド ${slideNumber}`}
            className="size-full object-contain"
          />
        )}
      </div>
      {children}
    </div>
  );
}

export function PresentationSetupScreen(props: PresentationSetupScreenProps) {
  return (
    <ScreenSizeGuard screen="presentation-setup">
      <SetupView {...props} />
    </ScreenSizeGuard>
  );
}

function SetupView(props: PresentationSetupScreenProps) {
  const header = (
    // 下の線の 2px を上にも空け、線を含めた帯の上下中央にそろえる
    <div className="flex min-w-0 flex-1 items-center gap-2 self-stretch px-3 pt-0.5">
      {/* truncate の overflow: hidden では、g や y の下が行の高さからはみ出して切れる */}
      <div
        className={`flex min-w-0 flex-1 flex-col gap-2 font-bold *:overflow-x-clip *:text-ellipsis *:whitespace-nowrap ${props.names.presenterName ? "self-start pt-1.5" : ""}`}
      >
        <p className="min-h-lh text-xl/6">{props.names.presentationName}</p>
        {props.names.presenterName && (
          <p className="text-base/5 text-dark-text-muted">{props.names.presenterName}</p>
        )}
      </div>
      <SettingsCard
        names={props.names}
        presentationNameRequired={props.view === "prepared"}
        onSave={props.onNamesSave}
      />
    </div>
  );

  if (props.view === "before-import") {
    const page = props.pages[props.selectedIndex];
    const variant = page ? "below-slide" : "drop-area";
    const controls = props.importing ? (
      <PdfDropZone variant={variant} operation="importing" progress={props.importProgress} />
    ) : (
      <PdfDropZone
        variant={variant}
        operation="selecting"
        importError={props.importError}
        onFileSelect={props.onFileSelect}
        onRetryUpload={props.onRetryUpload}
      />
    );
    return (
      <SidebarLayout
        tone="dark"
        headerSize="tall"
        initialSidebarWidth={280}
        header={header}
        sidebar={
          <SlideList
            thumbnailUrls={props.pages.map((slide) => slide.thumbnailUrl)}
            selectedIndex={props.selectedIndex}
            onSelect={props.onSelect}
          />
        }
        sidebarRef={props.sidebarRef}
        sidebarFooter={
          props.onRestore && (
            <SidebarFooter>
              <button
                type="button"
                disabled={props.importing}
                className={`${setupButtonClass} w-full`}
                onClick={props.onRestore}
              >
                <IconArrowBack aria-hidden="true" className="size-5.5" />
                <span className="flex-1 text-center">前の発表を復元</span>
              </button>
            </SidebarFooter>
          )
        }
        contentClassName="flex p-12"
      >
        {page ? (
          // ここで止めないと、取り込み中に置いたファイルをブラウザが開いて画面から離れる
          <div
            className="flex flex-1"
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => event.preventDefault()}
          >
            <SlideStage imageUrl={page.imageUrl} slideNumber={props.selectedIndex + 1}>
              {controls}
            </SlideStage>
          </div>
        ) : (
          <div className="mx-auto w-full max-w-255">{controls}</div>
        )}
      </SidebarLayout>
    );
  }

  const { slides, onScriptChange } = props;
  // PDF を差し替えてページ数が減ったら、選んでいた番号のスライドがないので最後のスライドを選ぶ
  const selectedIndex = shownSlideIndex(props.selectedIndex, slides.length);
  const selectedSlide = slides[selectedIndex];
  const busy = (props.starting ?? false) || props.replacing || props.reloadFailed;
  return (
    <SidebarLayout
      tone="dark"
      headerSize="tall"
      initialSidebarWidth={280}
      header={header}
      sidebar={
        <SlideList
          thumbnailUrls={slides.map((slide) => slide.thumbnailUrl)}
          selectedIndex={selectedIndex}
          onSelect={props.onSelect}
        />
      }
      sidebarRef={props.sidebarRef}
      sidebarFooter={
        <SidebarFooter>
          <PdfReplaceButton
            replacing={props.replacing}
            progress={props.replaceProgress}
            disabled={props.starting ?? false}
            locked={props.hasExclamations}
            onReplace={props.onPdfReplace}
            onReject={props.onPdfReject}
          />
        </SidebarFooter>
      }
      contentClassName="flex p-12"
    >
      <SlideStage imageUrl={selectedSlide?.imageUrl} slideNumber={selectedIndex + 1}>
        <div className="flex items-start gap-8">
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            {props.replacing ? (
              <PdfDropZone
                variant="below-slide"
                operation="replacing"
                progress={props.replaceProgress}
              />
            ) : (
              selectedSlide && (
                <textarea
                  aria-label={`スライド ${selectedIndex + 1} の台本`}
                  value={selectedSlide.script}
                  readOnly={busy}
                  onChange={(event) => onScriptChange(selectedIndex, event.target.value)}
                  className="h-34 w-full resize-none rounded-xl border border-dark-border bg-dark-surface p-6 text-xl/[1.4] font-bold tracking-[0.08em] read-only:cursor-not-allowed read-only:opacity-60"
                />
              )
            )}
            {props.scriptSaveFailed && (
              <p role="alert" className="text-sm font-bold text-primary">
                台本を保存できませんでした
              </p>
            )}
            {props.reloadFailed && (
              <p role="alert" className="text-sm font-bold text-primary">
                PDFを差し替えました。ページを再読み込みしてください
              </p>
            )}
          </div>
          <div className="flex w-41 shrink-0 flex-col gap-2">
            <StartButton
              started={props.started}
              disabled={busy}
              starting={props.starting ?? false}
              onStart={props.onStart}
            />
            <CopyJoinLinkButton
              joinUrl={props.joinUrl}
              className={`${setupButtonClass} w-full`}
              onCopyFailed={props.onCopyJoinLinkFailed}
            />
            <button
              type="button"
              className={`${setupButtonClass} w-full`}
              onClick={props.onOpenDisplay}
            >
              <IconExternalLink aria-hidden="true" className="size-5.5" />
              発表画面を開く
            </button>
          </div>
        </div>
      </SlideStage>
    </SidebarLayout>
  );
}
