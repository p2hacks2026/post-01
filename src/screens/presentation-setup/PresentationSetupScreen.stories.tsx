import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn, screen, waitFor, within } from "storybook/test";
import {
  PresentationSetupScreen,
  type PresentationSetupScreenProps,
  type Slide,
} from "./PresentationSetupScreen";
import type { PresentationNames } from "./SettingsCard";

// 本物のスライドの画像は R2 にある WebP。stories では番号を書いた SVG で代える
function mockSlides(count: number): Slide[] {
  return Array.from({ length: count }, (_, index) => {
    const imageUrl = `data:image/svg+xml,${encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900"><rect width="1600" height="900" fill="#d9d9d9"/><text x="800" y="480" font-size="120" text-anchor="middle" fill="#4b4b4b">スライド ${index + 1}</text></svg>`,
    )}`;
    return {
      thumbnailUrl: imageUrl,
      imageUrl,
      script: index === 0 ? "" : `スライド ${index + 1} の台本です。\n改行もできます。`,
    };
  });
}

// 台本を書き換えたら slides も書き換え、入力した文字が入力欄に残るようにする。
// useArgs で args を書き換えると反映が非同期になり、速く打つと文字が抜ける。
// 発表名と発表者名も、onNamesSave が true を返したら画面の左上に出す
function ScreenWithScriptState(props: PresentationSetupScreenProps) {
  const [selectedIndex, setSelectedIndex] = useState(props.selectedIndex);
  const [slides, setSlides] = useState(props.view === "prepared" ? props.slides : undefined);
  const [names, setNames] = useState(props.names);
  const { onNamesSave } = props;
  const sharedProps = {
    selectedIndex,
    onSelect: setSelectedIndex,
    names,
    onNamesSave: async (newNames: PresentationNames) => {
      const saved = await onNamesSave(newNames);
      if (saved) setNames(newNames);
      return saved;
    },
  };
  if (props.view === "before-import" || slides === undefined) {
    return <PresentationSetupScreen {...props} {...sharedProps} />;
  }
  const { onScriptChange } = props;
  return (
    <PresentationSetupScreen
      {...props}
      {...sharedProps}
      slides={slides}
      onScriptChange={(slideIndex: number, script: string) => {
        onScriptChange(slideIndex, script);
        setSlides((current) =>
          current?.map((slide, index) => (index === slideIndex ? { ...slide, script } : slide)),
        );
      }}
    />
  );
}

const meta = {
  component: PresentationSetupScreen,
  parameters: { layout: "fullscreen" },
  render: (args) => <ScreenWithScriptState {...args} />,
} satisfies Meta<typeof PresentationSetupScreen>;

export default meta;

type Story = StoryObj<typeof meta>;

const emptyNames: PresentationNames = { presentationName: "", presenterName: "" };

const listArgs = { selectedIndex: 0, onSelect: fn(), sidebarRef: null };
const partialProgress = { total: 17, rendered: 15, uploaded: 10 };

const beforeImportArgs = {
  ...listArgs,
  view: "before-import" as const,
  names: emptyNames,
  onNamesSave: fn(async () => true),
  importing: false,
  pages: [],
  onFileSelect: fn(),
};

export const BeforeImport: Story = { args: beforeImportArgs };

export const Restorable: Story = { args: { ...beforeImportArgs, onRestore: fn() } };

export const Importing: Story = {
  args: {
    ...beforeImportArgs,
    importing: true,
    importProgress: { total: 40, rendered: 0, uploaded: 0 },
    onRestore: fn(),
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "前の発表を復元" })).toBeDisabled();
    await expect(canvas.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "0");
  },
};

export const ImportingWithPages: Story = {
  args: {
    ...beforeImportArgs,
    importing: true,
    importProgress: partialProgress,
    pages: mockSlides(partialProgress.rendered),
    onRestore: fn(),
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "前の発表を復元" })).toBeDisabled();
    await expect(
      canvas.getByRole("progressbar", { name: "PDF を取り込んでいます" }),
    ).toHaveAttribute("aria-valuenow", "73");
    await expect(canvas.getByText("画像作成 15 / 17 ・ 画像送信 10 / 17")).toBeVisible();
  },
};

export const ImportingCompleted: Story = {
  args: {
    ...beforeImportArgs,
    importing: true,
    importProgress: { total: 9, rendered: 9, uploaded: 9 },
    pages: mockSlides(9),
    onRestore: fn(),
  },
};

export const NotPdf: Story = { args: { ...beforeImportArgs, importError: "not-pdf" } };

export const TooLarge: Story = { args: { ...beforeImportArgs, importError: "too-large" } };

export const UnsupportedBrowser: Story = {
  args: { ...beforeImportArgs, importError: "unsupported-browser" },
};

export const ImportFailed: Story = { args: { ...beforeImportArgs, importError: "failed" } };

export const UploadFailed: Story = {
  args: {
    ...beforeImportArgs,
    pages: mockSlides(3),
    importError: "upload-failed",
    onRetryUpload: fn(),
  },
};

export const NamesSaveFailedAfterImport: Story = {
  args: {
    ...beforeImportArgs,
    pages: mockSlides(3),
    importError: "names-save-failed",
    onRetryUpload: fn(),
  },
};

export const OpenFailed: Story = {
  args: {
    ...beforeImportArgs,
    pages: mockSlides(3),
    importError: "open-failed",
    onRetryUpload: fn(),
  },
};

// 発表名の初期値は、PDF のファイル名から .pdf を外した値
const preparedArgs = {
  ...listArgs,
  view: "prepared" as const,
  names: { presentationName: "P2HACKS2026_発表資料", presenterName: "" },
  onNamesSave: fn(async () => true),
  slides: mockSlides(9),
  joinUrl: "https://example.com/join/abc123",
  scriptSaveFailed: false,
  started: false,
  hasExclamations: false,
  onScriptChange: fn(),
  onOpenDisplay: fn(),
  onCopyJoinLinkFailed: fn(),
  onStart: fn(),
  replacing: false,
  reloadFailed: false,
  onPdfReplace: fn(),
  onPdfReject: fn(),
};

export const Prepared: Story = { args: preparedArgs };

export const DescenderNames: Story = {
  args: {
    ...preparedArgs,
    names: { presentationName: "gjpqy の発表", presenterName: "jpqy 太郎" },
  },
};

export const LongDescenderNames: Story = {
  args: {
    ...preparedArgs,
    names: {
      presentationName: "Typography の happy query をjpqyで試す長い発表名",
      presenterName: "Jiggly Puppy Query 太郎 gjpqy",
    },
  },
};

export const OneSlide: Story = {
  args: { ...preparedArgs, slides: mockSlides(1) },
};

export const ManySlides: Story = {
  args: { ...preparedArgs, slides: mockSlides(60) },
};

export const ScriptSaveFailed: Story = {
  args: { ...preparedArgs, scriptSaveFailed: true },
};

export const Starting: Story = {
  args: { ...preparedArgs, starting: true },
  play: async ({ canvas, canvasElement }) => {
    const start = canvas.getByRole("button", { name: "開始中" });
    await expect(start).toBeDisabled();
    await expect(start).toHaveAttribute("aria-busy", "true");
    await expect(getComputedStyle(start).opacity).toBe("0.7");
    await expect(
      within(canvasElement.ownerDocument.body).queryByRole("alertdialog"),
    ).not.toBeInTheDocument();
  },
};

export const Resuming: Story = {
  args: { ...preparedArgs, started: true, hasExclamations: true, starting: true },
  play: async ({ canvas, canvasElement }) => {
    const start = canvas.getByRole("button", { name: "開始中" });
    await expect(start).toBeDisabled();
    await expect(start).toHaveAttribute("aria-busy", "true");
    await expect(getComputedStyle(start).opacity).toBe("0.7");
    await expect(
      within(canvasElement.ownerDocument.body).queryByRole("alertdialog"),
    ).not.toBeInTheDocument();
  },
};

export const ReplacingStart: Story = {
  args: {
    ...preparedArgs,
    replacing: true,
    replaceProgress: { total: 40, rendered: 0, uploaded: 0 },
  },
};

export const Replacing: Story = {
  args: {
    ...preparedArgs,
    selectedIndex: 1,
    slides: mockSlides(partialProgress.rendered),
    replacing: true,
    replaceProgress: partialProgress,
  },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("textbox")).not.toBeInTheDocument();
    await expect(canvas.getByText("差し替え中は台本を編集できません")).toBeVisible();
    await expect(
      canvas.getByRole("progressbar", { name: "PDF を差し替えています" }),
    ).toHaveAttribute("aria-valuenow", "73");
    await expect(canvas.getByText("画像作成 15 / 17 ・ 画像送信 10 / 17")).toBeVisible();
  },
};

export const ReplacingCompleted: Story = {
  args: {
    ...preparedArgs,
    selectedIndex: 1,
    replacing: true,
    replaceProgress: { total: 9, rendered: 9, uploaded: 9 },
  },
};

export const ReloadFailedAfterReplace: Story = { args: { ...preparedArgs, reloadFailed: true } };

export const ReplaceConfirmation: Story = {
  args: preparedArgs,
  play: async ({ canvasElement, userEvent }) => {
    const input = canvasElement.querySelector<HTMLInputElement>('input[type="file"]');
    if (!input) throw new Error("file input not found");
    await userEvent.upload(
      input,
      new File(["%PDF-1.4"], "slides.pdf", { type: "application/pdf" }),
    );
    await within(canvasElement.ownerDocument.body).findByRole("alertdialog", {
      name: "PDFを差し替えますか？",
    });
  },
};

export const ReplaceRejectedNotPdf: Story = {
  args: preparedArgs,
  play: async ({ canvasElement, userEvent }) => {
    const input = canvasElement.querySelector<HTMLInputElement>('input[type="file"]');
    if (!input) throw new Error("file input not found");
    await userEvent.upload(input, new File(["hello"], "notes.pdf", { type: "application/pdf" }));
    await waitFor(() => expect(preparedArgs.onPdfReject).toHaveBeenCalledWith("not-pdf"));
    await expect(
      within(canvasElement.ownerDocument.body).queryByRole("alertdialog"),
    ).not.toBeInTheDocument();
  },
};

export const StartConfirmation: Story = {
  args: preparedArgs,
  play: async ({ canvas, canvasElement, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "発表を開始" }));
    const dialog = await within(canvasElement.ownerDocument.body).findByRole("alertdialog", {
      name: "発表を開始しますか？",
    });
    await expect(dialog).toHaveAccessibleDescription("発表画面を別のウィンドウで開きます");
  },
};

// 発表中から準備に戻り、「！」が届いている発表
export const ReturnedToPreparing: Story = {
  args: { ...preparedArgs, started: true, hasExclamations: true },
  play: async ({ canvas, canvasElement, userEvent }) => {
    await expect(canvas.queryByRole("button", { name: "発表を開始" })).not.toBeInTheDocument();
    await expect(canvas.getByRole("button", { name: "PDFを差し替える" })).toBeDisabled();
    await expect(canvas.getByText(/「！」が届いた発表では/)).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "発表に戻る" }));
    const dialog = await within(canvasElement.ownerDocument.body).findByRole("alertdialog", {
      name: "発表に戻りますか？",
    });
    await expect(dialog).toHaveAccessibleDescription("最後に出していたスライドから続けます");
  },
};

export const SettingsOpen: Story = {
  args: beforeImportArgs,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "設定" }));
  },
};

export const SettingsSaved: Story = {
  args: preparedArgs,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "設定" }));
    // カードは body の直下に Portal で出るので、canvas ではなく screen から探す
    await userEvent.clear(screen.getByLabelText("スライドタイトル"));
    await userEvent.type(screen.getByLabelText("スライドタイトル"), "P2HACKS2026");
    await userEvent.type(screen.getByLabelText("ユーザーネーム"), "FUtureNova");
    await userEvent.click(screen.getByRole("button", { name: "設定" }));
  },
};

export const SettingsSaveFailed: Story = {
  args: { ...preparedArgs, onNamesSave: fn(async () => false) },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "設定" }));
    await userEvent.click(screen.getByRole("button", { name: "設定" }));
  },
};

export const SettingsEmptyPresentationName: Story = {
  args: preparedArgs,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "設定" }));
    await userEvent.clear(screen.getByLabelText("スライドタイトル"));
    await userEvent.click(screen.getByRole("button", { name: "設定" }));
  },
};
