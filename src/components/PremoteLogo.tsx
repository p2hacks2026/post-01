import PremoteLogoDark from "./premote-logo-dark.svg?react";
import PremoteLogoLight from "./premote-logo-light.svg?react";

const LOGOS = { light: PremoteLogoLight, dark: PremoteLogoDark };

export function PremoteLogo({ tone }: { tone: keyof typeof LOGOS }) {
  const Logo = LOGOS[tone];
  // Figma のロゴは 128px で行の高さ 1.2 の文字なので、置いた場所の文字の大きさに合わせて 1.2em にする
  return <Logo height="1.2em" />;
}
