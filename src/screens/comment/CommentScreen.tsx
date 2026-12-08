import { EXCLAMATION_KINDS, type ExclamationKindId } from "@shared/exclamation-kinds";
import { useState } from "react";
import { CommentSlide } from "./CommentSlide";
import { KindBar } from "./KindBar";
import type { SlidePosition } from "./slide-position";

type Props = {
  slideImageUrl: string;
  onSlidePress: (position: SlidePosition) => void;
  kindBarDisabled: boolean;
};

export function CommentScreen({ slideImageUrl, onSlidePress, kindBarDisabled }: Props) {
  const [selectedKind, setSelectedKind] = useState<ExclamationKindId>(EXCLAMATION_KINDS[0].id);

  return (
    <main className="flex h-dvh items-center justify-center overflow-hidden bg-dark-bg p-6 text-dark-text">
      {/*
        スライドの幅は、画面の幅、max-w-5xl、画面の高さから決まる幅のうち一番狭いものにする。
        10rem は上下の p-6、スライドと種類のバーの間の gap-12、種類のバーの h-16 を足した高さで、これらを変えたら合わせる
      */}
      <div className="flex w-[min(100%,var(--container-5xl),(100dvh_-_10rem)*16/9)] flex-col gap-12">
        <CommentSlide imageUrl={slideImageUrl} onPress={onSlidePress} />
        <KindBar value={selectedKind} onValueChange={setSelectedKind} disabled={kindBarDisabled} />
      </div>
    </main>
  );
}
