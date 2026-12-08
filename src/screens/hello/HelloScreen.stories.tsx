import type { Meta, StoryObj } from "@storybook/react-vite";
import { HelloScreen } from "./HelloScreen";

const meta = {
  component: HelloScreen,
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof HelloScreen>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: { message: "Hello World" },
};
