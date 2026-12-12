import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { EntryScreen } from "../entry/EntryScreen";
import { ScreenSizeGuard } from "./ScreenSizeGuard";

const meta = {
  component: ScreenSizeGuard,
  parameters: {
    layout: "fullscreen",
    viewport: {
      options: {
        figma: { name: "Figma (500×900)", styles: { width: "500px", height: "900px" } },
      },
    },
  },
  args: {
    screen: "entry",
    children: <EntryScreen notFound={false} onCodeChange={fn()} onJoin={fn()} onPresent={fn()} />,
  },
} satisfies Meta<typeof ScreenSizeGuard>;

export default meta;

export const SmallViewport: StoryObj<typeof meta> = {
  globals: { viewport: { value: "figma" } },
};
