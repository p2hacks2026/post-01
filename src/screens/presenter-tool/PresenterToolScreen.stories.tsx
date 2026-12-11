import type { Meta, StoryObj } from "@storybook/react-vite";
import { EXCLAMATION_KINDS, type ExclamationKindId } from "@shared/exclamation-kinds";
import { useState } from "react";
import { expect, fn, spyOn, waitFor, within } from "storybook/test";
import { useNotice, usePersistentNotice } from "../../components/Notice";
import { slideNumberAfter } from "../../features/display-window/slide-keys";
import { wholeTextWords } from "../../features/exclamation/stories/whole-text-words";
import { countWords } from "../../features/exclamation/word-cloud";
import { WordCloud } from "../../features/exclamation/WordCloud";
import { ConnectionLostNotice } from "../../features/sync/ConnectionLostNotice";
import { PresenterToolScreen, type PresenterToolScreenProps } from "./PresenterToolScreen";
import type { RecentExclamation } from "./RecentExclamations";
import currentImageUrl from "./stories/current-slide.webp";
import nextImageUrl from "./stories/next-slide.webp";

const script =
  '例えば、小さくなる日本で日本の高齢者率は上がり続け、人口に占める割合は3割近くなっていますほかにも昨年の死亡者数のうち8割が高齢者だったり、65歳以上の約五人に一人が認知症になるという推計が出るなど、\n大切な人と突然話せなくなる"もしも"は、誰にでも訪れうる問題になっています';

const slides = Array.from({ length: 16 }, (_, index) => ({
  imageUrl: index % 2 === 1 ? currentImageUrl : nextImageUrl,
  script: index === 3 ? script : `スライド ${index + 1} の台本です。`,
}));

const recent: RecentExclamation[] = [
  {
    id: "3",
    slideNumber: 4,
    kind: "wa",
    username: "びっくりくん",
    presentationTime: "0:12",
    text: "プロセの完成度ではない",
  },
  {
    id: "2",
    slideNumber: 4,
    kind: "wa",
    username: "お兄さん",
    presentationTime: "0:12",
    text: "ガチで何を言っているの？？？",
  },
  {
    id: "1",
    slideNumber: 3,
    kind: "naruhodo",
    username: "おじさん",
    presentationTime: "0:10",
    text: "可愛くなれて嬉しいナ😍",
  },
];

// デザインのフレームの言葉を、件数の差が大きさに出るように送ったときの「！」
const cloudExclamations = (
  [
    ["おじかわいい", 12, "wa"],
    ["完成度高い", 5, "naruhodo"],
    ["おじ変身", 5, "atsui"],
    ["なぜおじさん", 2, "kininaru"],
    ["おもしろい", 1, "omoshiroi"],
  ] satisfies [string, number, ExclamationKindId][]
).flatMap(([text, count, kind], textIndex) =>
  Array.from({ length: count }, (_, i) => ({
    id: `${textIndex}-${i}`,
    slideNumber: (i % 4) + 1,
    position: { x: 0.5, y: 0.5 },
    kind,
    text,
    username: null,
    sentAt: textIndex * 100 + i,
  })),
);
const cloudWords = countWords(cloudExclamations, wholeTextWords(cloudExclamations));

// 合成のイベントでは Chrome がフォーカスの移し方を見分けないので、:focus-visible を指定して移す
function moveFocus(element: HTMLElement, by: "tab" | "mouse") {
  element.blur();
  element.focus({ focusVisible: by === "tab" });
}

function InteractiveScreen(props: PresenterToolScreenProps) {
  const [currentSlide, setCurrentSlide] = useState(props.currentSlide);
  const [elapsedTime, setElapsedTime] = useState(props.elapsedTime);
  return (
    <PresenterToolScreen
      {...props}
      currentSlide={currentSlide}
      elapsedTime={elapsedTime}
      onSwitchSlide={(step) => {
        props.onSwitchSlide(step);
        setCurrentSlide(slideNumberAfter(step, currentSlide, props.slides.length) ?? currentSlide);
      }}
      onStartTimer={() => {
        props.onStartTimer();
        setElapsedTime("0:00");
      }}
      onResetTimer={() => {
        props.onResetTimer();
        setElapsedTime(null);
      }}
    />
  );
}

const meta = {
  component: PresenterToolScreen,
  parameters: { layout: "fullscreen" },
  args: {
    slides,
    currentSlide: 4,
    exclamations: recent,
    elapsedTime: "0:12",
    joinUrl: "https://example.com/join/123456",
    wordCloud: <WordCloud words={cloudWords} variant="presenterTool" />,
    onSwitchSlide: fn(),
    onOpenDisplay: fn(),
    onCopyJoinLinkFailed: fn(),
    onStartTimer: fn(),
    onResetTimer: fn(),
    onEnd: fn(),
  },
  render: (args) => (
    <InteractiveScreen key={`${args.currentSlide}/${args.elapsedTime}`} {...args} />
  ),
} satisfies Meta<typeof PresenterToolScreen>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Running: Story = {};

export const BeforeStart: Story = {
  args: { elapsedTime: null },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "発表計測スタート" })).toBeVisible();
    await expect(canvas.queryByRole("timer")).not.toBeInTheDocument();
    await expect(canvas.getByRole("button", { name: "参加リンクをコピー" })).toBeVisible();
    await expect(canvas.getByRole("button", { name: "終了" })).toBeVisible();
    await expect(canvas.getByRole("button", { name: "発表メニュー" })).toBeVisible();
  },
};

export const TimerNotLoaded: Story = { args: { elapsedTime: undefined } };

export const LastSlide: Story = {
  args: { currentSlide: slides.length, exclamations: [] },
  play: async ({ canvas, userEvent, args }) => {
    await expect(canvas.getByText("最後のスライドです")).toBeVisible();
    await expect(canvas.getByRole("button", { name: "次のスライド" })).toBeDisabled();
    const end = canvas.getByRole("button", { name: "終了" });
    end.focus();
    await userEvent.keyboard("{ArrowRight}{ArrowDown}[Space]{PageDown}{End}");
    end.blur();
    await userEvent.keyboard("{Enter}");
    await userEvent.click(canvas.getByRole("button", { name: "次のスライドへ進む" }));
    await expect(args.onSwitchSlide).toHaveBeenCalledTimes(7);
    await expect(
      canvas.getByRole("img", { name: `現在のスライド ${slides.length}` }),
    ).toBeVisible();
    await expect(canvas.queryByRole("alertdialog")).not.toBeInTheDocument();
  },
};

export const NoExclamations: Story = {
  args: {
    exclamations: [],
    wordCloud: (
      <WordCloud words={[]} variant="presenterTool" emptyText="コメントはまだありません" />
    ),
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("「！」はまだありません")).toBeVisible();
    await expect(canvas.getByText("コメントはまだありません")).toBeVisible();
  },
};

export const ManyExclamations: Story = {
  args: {
    exclamations: Array.from({ length: 24 }, (_, i) => ({
      id: String(i),
      slideNumber: Math.max(1, 4 - Math.floor(i / 6)),
      kind: EXCLAMATION_KINDS[i % EXCLAMATION_KINDS.length]!.id,
      username: i % 3 === 0 ? null : "聴取者",
      presentationTime: i < 13 ? `0:${String(12 - i).padStart(2, "0")}` : "開始前",
      text: `スライドを見て届いたコメント ${24 - i}`,
    })),
  },
};

export const MenuOpen: Story = {
  play: async ({ canvas, canvasElement, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "発表メニュー" }));
    await expect(await within(canvasElement.ownerDocument.body).findByRole("menu")).toBeVisible();
  },
};

export const EndConfirmation: Story = {
  play: async ({ canvas, canvasElement, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "終了" }));
    const dialog = await within(canvasElement.ownerDocument.body).findByRole("alertdialog", {
      name: "発表を終了しますか？",
    });
    await expect(dialog).toHaveAccessibleDescription("終了すると、発表を再開できません");
  },
};

// 知らせはサーバーにつなぐ部分が出すので、画面と並べて見た目を確かめる
export const ConnectionLost: Story = {
  render: (args) => (
    <>
      <InteractiveScreen {...args} />
      <ConnectionLostNotice status="reconnecting" />
    </>
  ),
};

function OperationFailedNotice() {
  usePersistentNotice("スライドを切り替えられませんでした");
  return null;
}

export const OperationFailed: Story = {
  render: (args) => (
    <>
      <InteractiveScreen {...args} />
      <OperationFailedNotice />
    </>
  ),
};

export const JoinLinkCopied: Story = {
  play: async ({ canvas, userEvent }) => {
    spyOn(navigator.clipboard, "writeText").mockResolvedValue();
    await userEvent.click(canvas.getByRole("button", { name: "参加リンクをコピー" }));
    await expect(canvas.getByRole("status")).toHaveTextContent("参加リンクをコピーしました");
  },
};

function ScreenWithCopyFailedNotice(props: PresenterToolScreenProps) {
  const notice = useNotice();
  return (
    <InteractiveScreen
      {...props}
      onCopyJoinLinkFailed={() => {
        props.onCopyJoinLinkFailed();
        notice.show("参加リンクをコピーできませんでした");
      }}
    />
  );
}

export const JoinLinkCopyFailed: Story = {
  render: (args) => <ScreenWithCopyFailedNotice {...args} />,
  play: async ({ canvas, canvasElement, userEvent, args }) => {
    spyOn(navigator.clipboard, "writeText").mockRejectedValue(new Error("denied"));
    await userEvent.click(canvas.getByRole("button", { name: "参加リンクをコピー" }));
    await expect(args.onCopyJoinLinkFailed).toHaveBeenCalledOnce();
    // 知らせは画面の外のポータルに、透明から出てくる
    const notice = await within(canvasElement.ownerDocument.body).findByText(
      "参加リンクをコピーできませんでした",
    );
    await waitFor(() => expect(notice).toBeVisible());
  },
};

// Enter のほかのキーはフォーカスのあるボタンを押さず、Enter は Tab で移したボタンを押してスライドを切り替えないことを確かめる
export const SlideNavigation: Story = {
  args: { currentSlide: 1, exclamations: [], elapsedTime: null },
  play: async ({ canvas, canvasElement, userEvent, args }) => {
    const shows = async (slideNumber: number) =>
      expect(
        await canvas.findByRole("img", { name: `現在のスライド ${slideNumber}` }),
      ).toBeVisible();
    await expect(canvas.getByRole("button", { name: "前のスライド" })).toBeDisabled();
    const start = canvas.getByRole("button", { name: "発表計測スタート" });
    start.focus();
    await userEvent.keyboard("{ArrowLeft}{ArrowUp}{PageUp}{Home}");
    await shows(1);
    await userEvent.keyboard("[Space]");
    await shows(2);
    await expect(args.onStartTimer).not.toHaveBeenCalled();
    start.blur();
    await userEvent.keyboard("{Enter}");
    await shows(3);
    await userEvent.keyboard("{ArrowRight}");
    await shows(4);
    await userEvent.keyboard("{ArrowDown}");
    await shows(5);
    await userEvent.keyboard("{PageDown}");
    await shows(6);
    await userEvent.keyboard("{End}");
    await shows(slides.length);
    await userEvent.keyboard("{ArrowLeft}");
    await shows(slides.length - 1);
    await userEvent.keyboard("{ArrowUp}");
    await shows(slides.length - 2);
    await userEvent.keyboard("{PageUp}");
    await shows(slides.length - 3);
    await userEvent.keyboard("{Home}");
    await shows(1);
    await userEvent.click(canvas.getByRole("button", { name: "次のスライドへ進む" }));
    await shows(2);
    await userEvent.click(canvas.getByRole("button", { name: "次のスライド" }));
    await shows(3);
    await userEvent.click(canvas.getByRole("button", { name: "前のスライド" }));
    await shows(2);
    moveFocus(canvas.getByRole("button", { name: "次のスライド" }), "tab");
    await userEvent.keyboard("{Enter}");
    await shows(3);
    await expect(args.onSwitchSlide).toHaveBeenCalledTimes(18);
    await expect(args.onStartTimer).not.toHaveBeenCalled();

    moveFocus(start, "tab");
    await userEvent.keyboard("{Enter}");
    await expect(args.onStartTimer).toHaveBeenCalledOnce();
    await expect(await canvas.findByRole("timer")).toHaveTextContent("0:00");
    const body = within(canvasElement.ownerDocument.body);
    const menu = canvas.getByRole("button", { name: "発表メニュー" });
    moveFocus(menu, "tab");
    await userEvent.keyboard("{Enter}");
    await expect(await body.findByRole("menu")).toBeVisible();
    await userEvent.keyboard("{ArrowDown}{ArrowRight}{End}{Escape}");
    await expect(body.queryByRole("menu")).not.toBeInTheDocument();
    await shows(3);
    await expect(args.onSwitchSlide).toHaveBeenCalledTimes(18);
    await userEvent.click(menu);
    await userEvent.click(await body.findByRole("menuitem", { name: "発表をやり直す" }));
    await expect(args.onResetTimer).toHaveBeenCalledOnce();
    await expect(await canvas.findByRole("button", { name: "発表計測スタート" })).toBeVisible();

    const end = canvas.getByRole("button", { name: "終了" });
    moveFocus(end, "tab");
    await userEvent.keyboard("{Enter}");
    (await body.findByRole("button", { name: "キャンセル" })).focus();
    await userEvent.keyboard("{Enter}");
    await expect(body.queryByRole("alertdialog")).not.toBeInTheDocument();
    await expect(args.onEnd).not.toHaveBeenCalled();
    await shows(3);
    await expect(args.onSwitchSlide).toHaveBeenCalledTimes(18);
    await userEvent.click(end);
    await userEvent.click(await body.findByRole("button", { name: "発表を終了" }));
    await expect(args.onEnd).toHaveBeenCalledOnce();
  },
};

// マウスで押したボタンにフォーカスが残っていても、Enter は次のスライドに切り替える
export const EnterAfterClickingButton: Story = {
  play: async ({ canvas, userEvent, args }) => {
    const previous = canvas.getByRole("button", { name: "前のスライド" });
    await userEvent.click(previous);
    moveFocus(previous, "mouse");
    await expect(await canvas.findByRole("img", { name: "現在のスライド 3" })).toBeVisible();
    await userEvent.keyboard("{Enter}");
    await expect(await canvas.findByRole("img", { name: "現在のスライド 4" })).toBeVisible();

    const writeText = spyOn(navigator.clipboard, "writeText").mockResolvedValue();
    moveFocus(canvas.getByRole("button", { name: "参加リンクをコピー" }), "mouse");
    await userEvent.keyboard("{Enter}");
    await expect(await canvas.findByRole("img", { name: "現在のスライド 5" })).toBeVisible();
    await expect(args.onSwitchSlide).toHaveBeenLastCalledWith("next");
    await expect(writeText).not.toHaveBeenCalled();
  },
};

// Tab でフォーカスを移したボタンは Enter で押され、スライドは切り替わらない
export const EnterOnTabFocusedButton: Story = {
  play: async ({ canvas, canvasElement, userEvent, args }) => {
    moveFocus(canvas.getByRole("button", { name: "前のスライド" }), "tab");
    await userEvent.keyboard("{Enter}");
    await expect(await canvas.findByRole("img", { name: "現在のスライド 3" })).toBeVisible();

    moveFocus(canvas.getByRole("button", { name: "終了" }), "tab");
    await userEvent.keyboard("{Enter}");
    await expect(
      await within(canvasElement.ownerDocument.body).findByRole("alertdialog"),
    ).toBeVisible();
    await expect(args.onSwitchSlide).toHaveBeenCalledOnce();
    await expect(args.onSwitchSlide).toHaveBeenLastCalledWith("previous");
  },
};
