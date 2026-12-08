import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fireEvent, fn, userEvent, within } from "storybook/test";
import { CommentScreen } from "./CommentScreen";
import { MOCK_FEW_EXCLAMATIONS, MOCK_PILED_EXCLAMATIONS, mockSend } from "./mock-exclamations";
// スライドの画像を返すルート（#86）ができるまでの代わり。Figma のコメント画面にあるスライドを WebP にした
import mockSlideUrl from "./mock-slide.webp";

const meta = {
  component: CommentScreen,
  parameters: { layout: "fullscreen" },
  args: {
    slideImageUrl: mockSlideUrl,
    exclamations: MOCK_FEW_EXCLAMATIONS,
    onSend: fn(mockSend),
    onInputOpenChange: fn(),
  },
} satisfies Meta<typeof CommentScreen>;

export default meta;

type Story = StoryObj<typeof meta>;

// スライド上の割合の位置を押して入力の枠を出し、文章を書く
async function openInput(canvasElement: HTMLElement, x: number, y: number, text: string) {
  const canvas = within(canvasElement);
  const layer = (await canvas.findByAltText("スライド")).nextElementSibling!;
  const rect = layer.getBoundingClientRect();
  await fireEvent.click(layer, {
    clientX: rect.left + rect.width * x,
    clientY: rect.top + rect.height * y,
  });
  const input = canvas.getByRole("textbox", { name: "コメント" });
  await expect(input).toHaveFocus();
  if (text !== "") await userEvent.type(input, text);
  return canvas;
}

export const NoExclamations: Story = {
  args: { exclamations: [] },
};

export const FewExclamations: Story = {};

export const PiledExclamations: Story = {
  args: { exclamations: MOCK_PILED_EXCLAMATIONS },
};

export const InputOpen: Story = {
  play: async ({ canvasElement }) => {
    await openInput(canvasElement, 0.65, 0.3, "この視点はなかった！");
  },
};

export const InputNearRightEdge: Story = {
  play: async ({ canvasElement }) => {
    await openInput(canvasElement, 0.95, 0.4, "右端の近く");
  },
};

export const InputNearTopEdge: Story = {
  play: async ({ canvasElement }) => {
    await openInput(canvasElement, 0.3, 0.02, "上端の近く");
  },
};

export const Sending: Story = {
  args: { onSend: fn(() => new Promise(() => {})) },
  play: async ({ canvasElement, args }) => {
    const canvas = await openInput(canvasElement, 0.65, 0.3, "送信中");
    await userEvent.keyboard("{Enter}");
    await expect(args.onSend).toHaveBeenCalledWith({
      position: expect.anything(),
      kind: "wa",
      text: "送信中",
    });
    await expect(canvas.getByRole("button", { name: "送信" })).toBeDisabled();
    await expect(canvas.getByRole("textbox", { name: "コメント" })).toHaveAttribute("readonly");
  },
};

export const SendFailed: Story = {
  args: { onSend: fn(() => Promise.reject(new Error("送信に失敗した"))) },
  play: async ({ canvasElement }) => {
    const canvas = await openInput(canvasElement, 0.65, 0.3, "失敗する文章");
    await userEvent.click(canvas.getByRole("button", { name: "送信" }));
    await expect(await canvas.findByRole("alert")).toHaveTextContent("送信できませんでした");
    await expect(canvas.getByRole("textbox", { name: "コメント" })).toHaveValue("失敗する文章");
  },
};
