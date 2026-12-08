import type { Meta, StoryObj } from "@storybook/react-vite";
import { PresentationSetupScreen } from "./PresentationSetupScreen";

const meta = {
  component: PresentationSetupScreen,
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof PresentationSetupScreen>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
