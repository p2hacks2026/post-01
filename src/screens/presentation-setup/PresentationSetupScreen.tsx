import { IconPresentation } from "@tabler/icons-react";
import { type ReactNode, useState } from "react";
import { CopyJoinLinkButton } from "../../features/presentation-links/CopyJoinLinkButton";
import { openDisplayWindow } from "../../features/presentation-links/open-display-window";
import { type ImportError, PdfDropZone } from "./PdfDropZone";
import { type PresentationNames, SettingsCard } from "./SettingsCard";
import { SlideList } from "./SlideList";
import { StartButton } from "./StartButton";

const LEFT_COLUMN_MIN_WIDTH = 200;
const LEFT_COLUMN_MAX_WIDTH = 480;
const LEFT_COLUMN_KEY_STEP = 16;

const linkButtonClass =
  "flex h-10 w-full cursor-pointer items-center justify-center gap-2.5 rounded-[7px] border border-light-border bg-white p-2 font-bold text-light-text hover:border-light-text focus-visible:outline-2 focus-visible:outline-secondary";

function clampLeftColumnWidth(width: number) {
  return Math.min(LEFT_COLUMN_MAX_WIDTH, Math.max(LEFT_COLUMN_MIN_WIDTH, width));
}

export type Slide = { thumbnailUrl: string; imageUrl: string; script: string };

// slides がないときは PDF を取り込む前、あるときは準備中の発表として描く
export type PresentationSetupScreenProps = {
  names: PresentationNames;
  onNamesSave: (names: PresentationNames) => Promise<boolean>;
} & (
  | {
      slides?: undefined;
      importing: boolean;
      importError?: ImportError;
      onFileSelect: (file: File) => void;
      onRetryUpload?: () => void;
    }
  | {
      slides: readonly Slide[];
      joinUrl: string;
      displayUrl: string;
      scriptSaveFailed: boolean;
      starting?: boolean;
      startFailed?: boolean;
      onScriptChange: (slideIndex: number, script: string) => void;
      onStart: () => void;
    }
);

export function PresentationSetupScreen(props: PresentationSetupScreenProps) {
  const [leftColumnWidth, setLeftColumnWidth] = useState(280);
  const [selectedIndex, setSelectedIndex] = useState(0);

  let slideList: ReactNode = null;
  let links: ReactNode = null;
  let slideArea: ReactNode;
  let script: ReactNode = null;
  let scriptSaveFailed = false;
  let onStart: (() => void) | undefined;
  if (props.slides === undefined) {
    slideArea = (
      <PdfDropZone
        importing={props.importing}
        importError={props.importError}
        onFileSelect={props.onFileSelect}
        onRetryUpload={props.onRetryUpload}
      />
    );
  } else {
    const { slides, onScriptChange } = props;
    const selectedSlide = slides[selectedIndex];
    slideList = (
      <SlideList
        thumbnailUrls={slides.map((slide) => slide.thumbnailUrl)}
        selectedIndex={selectedIndex}
        onSelect={setSelectedIndex}
      />
    );
    slideArea = selectedSlide && (
      <img
        src={selectedSlide.imageUrl}
        alt={`スライド ${selectedIndex + 1}`}
        className="size-full rounded-[10px] object-contain shadow-sm"
      />
    );
    script = selectedSlide && (
      <textarea
        aria-label={`スライド ${selectedIndex + 1} の台本`}
        value={selectedSlide.script}
        readOnly={props.starting}
        onChange={(event) => onScriptChange(selectedIndex, event.target.value)}
        className="size-full resize-none bg-transparent px-6 py-4 text-xl leading-snug font-bold tracking-wider text-[#4b4b4b]"
      />
    );
    // TODO: 参加リンクのコピーボタンと「発表画面を開く」ボタンは Figma にないので、仮に左の列の下に置いている。
    // デザインが決まったら、置く場所と見た目を合わせる
    links = (
      <div className="flex shrink-0 flex-col gap-2 border-t border-primary p-4">
        <CopyJoinLinkButton joinUrl={props.joinUrl} className={linkButtonClass} />
        <button
          type="button"
          className={linkButtonClass}
          onClick={() => openDisplayWindow(props.displayUrl)}
        >
          <IconPresentation aria-hidden="true" className="size-5.5" />
          発表画面を開く
        </button>
      </div>
    );
    scriptSaveFailed = props.scriptSaveFailed;
    onStart = props.starting ? undefined : props.onStart;
  }

  return (
    <main className="flex h-dvh bg-light-bg text-light-text">
      <div
        className="relative flex shrink-0 flex-col border-r border-primary"
        style={{ width: leftColumnWidth }}
      >
        <div className="flex h-16 shrink-0 items-center gap-1 border-b border-primary px-6">
          <div className="min-w-0 flex-1 font-bold">
            <p className="min-h-lh truncate text-xl text-black">{props.names.presentationName}</p>
            <p className="truncate text-[#5c5c5c]">{props.names.presenterName}</p>
          </div>
          <SettingsCard
            names={props.names}
            presentationNameRequired={props.slides !== undefined}
            onSave={props.onNamesSave}
          />
        </div>
        <div className="flex-1 overflow-y-auto">{slideList}</div>
        {links}
        <div
          // hr は lint が操作できない要素として扱い、tabIndex とハンドラーを付けられない
          // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role
          role="separator"
          aria-orientation="vertical"
          aria-label="スライドの一覧の幅"
          aria-valuenow={leftColumnWidth}
          aria-valuemin={LEFT_COLUMN_MIN_WIDTH}
          aria-valuemax={LEFT_COLUMN_MAX_WIDTH}
          tabIndex={0}
          className="absolute inset-y-0 -right-2 z-10 flex w-4 cursor-col-resize touch-none items-center justify-between"
          onPointerDown={(event) => event.currentTarget.setPointerCapture(event.pointerId)}
          onPointerMove={(event) => {
            // 左の列は画面の左端から始まるので、ポインターの x がそのまま列の幅になる
            if (event.currentTarget.hasPointerCapture(event.pointerId)) {
              setLeftColumnWidth(clampLeftColumnWidth(event.clientX));
            }
          }}
          onKeyDown={(event) => {
            if (event.key === "ArrowLeft") {
              setLeftColumnWidth((width) => clampLeftColumnWidth(width - LEFT_COLUMN_KEY_STEP));
            } else if (event.key === "ArrowRight") {
              setLeftColumnWidth((width) => clampLeftColumnWidth(width + LEFT_COLUMN_KEY_STEP));
            }
          }}
        >
          <span className="h-11 w-1 bg-light-border" />
          <span className="h-11 w-1 bg-light-border" />
        </div>
      </div>
      <div className="flex flex-1 overflow-y-auto p-12">
        {/* justify-center で中央に置くと、画面の高さが足りないときに上にはみ出した分へスクロールできない */}
        <div className="m-auto flex w-full max-w-5xl flex-col gap-8">
          {/* PDF を取り込む前とあとで下の行が動かないよう、中身がなくても 16:9 の高さを取る */}
          <div className="aspect-video">{slideArea}</div>
          <div className="flex gap-10">
            <div className="flex h-40 min-w-0 flex-1 flex-col gap-1">
              <div className="min-h-0 flex-1 rounded-lg bg-neutral-200">{script}</div>
              {scriptSaveFailed && (
                <p role="alert" className="text-sm font-bold text-primary">
                  台本を保存できませんでした
                </p>
              )}
              {props.slides && props.startFailed && (
                <p role="alert" className="text-sm font-bold text-primary">
                  発表を開始できませんでした。もう一度お試しください
                </p>
              )}
            </div>
            <StartButton onStart={onStart} />
          </div>
        </div>
      </div>
    </main>
  );
}
