import type { Meta, StoryObj } from "@storybook/react-vite";
import { ConnectionLostNotice } from "./ConnectionLostNotice";

const meta = {
  component: ConnectionLostNotice,
  parameters: { layout: "fullscreen" },
  argTypes: {
    status: { control: "radio", options: ["connecting", "open", "reconnecting"] },
  },
} satisfies Meta<typeof ConnectionLostNotice>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Reconnecting: Story = { args: { status: "reconnecting" } };

export const Open: Story = { args: { status: "open" } };
