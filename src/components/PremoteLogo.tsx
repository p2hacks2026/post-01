import premoteLogoDark from "./premote-logo-dark.svg";
import premoteLogoLight from "./premote-logo-light.svg";

const LOGOS = { light: premoteLogoLight, dark: premoteLogoDark };

export function PremoteLogo({ tone }: { tone: keyof typeof LOGOS }) {
  // Figma のロゴは 128px で行の高さ 1.2 の文字なので、置いた場所の文字の大きさに合わせて 1.2em にする
  return <img src={LOGOS[tone]} alt="Premote" className="h-[1.2em]" />;
}
