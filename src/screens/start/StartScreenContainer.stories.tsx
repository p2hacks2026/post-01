import type { Meta, StoryObj } from "@storybook/react-vite";
import { StartScreenContainer } from "./StartScreenContainer";

// Controls で state と joinCode を変えて、出し分けを確かめる。参加の記録は localStorage に残る
const meta = {
  component: StartScreenContainer,
  parameters: { layout: "fullscreen" },
  args: { joinCode: "ABC123" },
  argTypes: { state: { control: "inline-radio", options: ["preparing", "presenting"] } },
} satisfies Meta<typeof StartScreenContainer>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Preparing: Story = {
  args: { state: "preparing" },
};

export const Presenting: Story = {
  args: { state: "presenting" },
};
