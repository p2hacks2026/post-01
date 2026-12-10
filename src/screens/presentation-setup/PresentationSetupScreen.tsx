import { IconExternalLink } from "@tabler/icons-react";
import { useState } from "react";
import { SidebarLayout } from "../../components/SidebarLayout";
import { CopyJoinLinkButton } from "../../features/presentation-links/CopyJoinLinkButton";
import { type ImportError, PdfDropZone } from "./PdfDropZone";
import { type PresentationNames, SettingsCard } from "./SettingsCard";
import { setupButtonClass } from "./setup-button";
import { SlideList } from "./SlideList";
import { StartButton } from "./StartButton";

export type Slide = { thumbnailUrl: string; imageUrl: string; script: string };

type BeforeImportProps = {
  view: "before-import";
  importing: boolean;
  importError?: ImportError;
  onFileSelect: (file: File) => void;
  onRetryUpload?: () => void;
};

type PreparedProps = {
  view: "prepared";
  slides: readonly Slide[];
  joinUrl: string;
  scriptSaveFailed: boolean;
  starting?: boolean;
  startFailed?: boolean;
  onScriptChange: (slideIndex: number, script: string) => void;
  onOpenDisplay: () => void;
  onCopyJoinLinkFailed: () => void;
  onStart: () => void;
};

export type PresentationSetupScreenProps = {
  names: PresentationNames;
  onNamesSave: (names: PresentationNames) => Promise<boolean>;
} & (BeforeImportProps | PreparedProps);

export function PresentationSetupScreen(props: PresentationSetupScreenProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);

  const header = (
    <div className="flex min-w-0 flex-1 items-center gap-2 px-3">
      <div className="flex min-w-0 flex-1 flex-col gap-1 font-bold">
        <p className="min-h-lh truncate text-xl">{props.names.presentationName}</p>
        <p className="truncate text-dark-text-muted">{props.names.presenterName}</p>
      </div>
      <SettingsCard
        names={props.names}
        presentationNameRequired={props.view === "prepared"}
        onSave={props.onNamesSave}
      />
    </div>
  );

  if (props.view === "before-import") {
    return (
      <SidebarLayout
        tone="dark"
        initialSidebarWidth={280}
        header={header}
        sidebar={null}
        contentClassName="flex p-12"
      >
        <div className="mx-auto w-full max-w-255">
          <PdfDropZone
            importing={props.importing}
            importError={props.importError}
            onFileSelect={props.onFileSelect}
            onRetryUpload={props.onRetryUpload}
          />
        </div>
      </SidebarLayout>
    );
  }

  const { slides, onScriptChange } = props;
  const selectedSlide = slides[selectedIndex];
  return (
    <SidebarLayout
      tone="dark"
      initialSidebarWidth={280}
      header={header}
      sidebar={
        <SlideList
          thumbnailUrls={slides.map((slide) => slide.thumbnailUrl)}
          selectedIndex={selectedIndex}
          onSelect={setSelectedIndex}
        />
      }
      contentClassName="flex p-12"
    >
      {/* justify-center で中央に置くと、画面の高さが足りないときに上にはみ出した分へスクロールできない */}
      <div className="m-auto flex w-full max-w-255 flex-col gap-8">
        <div className="aspect-video border border-dark-border">
          {selectedSlide && (
            <img
              src={selectedSlide.imageUrl}
              alt={`スライド ${selectedIndex + 1}`}
              className="size-full object-contain"
            />
          )}
        </div>
        <div className="flex items-center gap-8">
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            {selectedSlide && (
              <textarea
                aria-label={`スライド ${selectedIndex + 1} の台本`}
                value={selectedSlide.script}
                readOnly={props.starting}
                onChange={(event) => onScriptChange(selectedIndex, event.target.value)}
                className="h-34 w-full resize-none rounded-xl border border-dark-border bg-dark-surface p-6 text-xl/[1.4] font-bold tracking-[0.08em]"
              />
            )}
            {props.scriptSaveFailed && (
              <p role="alert" className="text-sm font-bold text-primary">
                台本を保存できませんでした
              </p>
            )}
            {props.startFailed && (
              <p role="alert" className="text-sm font-bold text-primary">
                発表を開始できませんでした。もう一度お試しください
              </p>
            )}
          </div>
          <div className="flex w-41 shrink-0 flex-col gap-2">
            <StartButton disabled={props.starting ?? false} onStart={props.onStart} />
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
      </div>
    </SidebarLayout>
  );
}
