import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fireEvent, fn } from "storybook/test";
import { CommentInputBar } from "./CommentInputBar";

const meta = {
  component: CommentInputBar,
  decorators: [
    (Story) => (
      <div className="w-[368px] rounded-xl bg-dark-surface p-4">
        <Story />
      </div>
    ),
  ],
  args: {
    kindId: "wa",
    value: "",
    onChange: fn(),
    onSubmit: fn(),
    sending: false,
    failed: false,
  },
} satisfies Meta<typeof CommentInputBar>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Empty: Story = {};

export const ComposingWa: Story = {
  args: {
    kindId: "wa",
    value: "コメントコメント",
  },
};

export const ComposingAtsui: Story = {
  args: {
    kindId: "atsui",
    value: "コメントコメント",
  },
};

export const ComposingNaruhodo: Story = {
  args: {
    kindId: "naruhodo",
    value: "コメントコメント",
  },
};

export const ComposingOmoshiroi: Story = {
  args: {
    kindId: "omoshiroi",
    value: "めちゃくちゃ面白い！",
  },
};

export const MaxLength: Story = {
  args: {
    kindId: "atsui",
    value: "あ".repeat(100),
  },
};

export const Sending: Story = {
  args: {
    value: "送信中のコメント",
    sending: true,
  },
};

export const Failed: Story = {
  args: {
    value: "失敗したコメント",
    failed: true,
  },
};

function InteractiveBar({ onSubmit }: { onSubmit: (text: string) => void }) {
  const [value, setValue] = useState("");
  return (
    <CommentInputBar
      kindId="wa"
      value={value}
      onChange={setValue}
      onSubmit={() => {
        onSubmit(value);
        setValue("");
      }}
    />
  );
}

export const Interactive: Story = {
  render: (args) => (
    <InteractiveBar
      onSubmit={() => {
        args.onSubmit();
      }}
    />
  ),
  play: async ({ canvas, userEvent, args }) => {
    const input = canvas.getByRole("textbox", { name: "コメント" });
    const send = canvas.getByRole("button", { name: "送信" });

    await expect(send).toBeDisabled();
    await userEvent.click(input);
    await fireEvent.change(input, { target: { value: "こんにちは" } });
    await expect(send).toBeEnabled();

    // 日本語変換中の Enter では送らない
    await fireEvent.keyDown(input, { key: "Enter", keyCode: 229 });
    await expect(args.onSubmit).not.toHaveBeenCalled();

    // 通常の Enter で送り、入力欄にフォーカスが残る
    await fireEvent.keyDown(input, { key: "Enter" });
    await expect(args.onSubmit).toHaveBeenCalledTimes(1);
    await expect(input).toHaveFocus();

    // 送信ボタンで送っても入力欄にフォーカスが残る
    await fireEvent.change(input, { target: { value: "2件目" } });
    await userEvent.click(send);
    await expect(args.onSubmit).toHaveBeenCalledTimes(2);
    await expect(input).toHaveFocus();

    // Esc でフォーカスが外れる
    await fireEvent.keyDown(input, { key: "Escape" });
    await expect(input).not.toHaveFocus();
  },
};
