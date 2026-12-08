import { SidebarLayout } from "../../components/SidebarLayout";

export function PresentationSetupScreen() {
  return (
    <SidebarLayout contentClassName="flex p-12">
      {/* justify-center で中央に置くと、画面の高さが足りないときに上にはみ出した分へスクロールできない */}
      <div className="m-auto flex w-full max-w-5xl flex-col gap-8">
        {/* PDF を取り込む前とあとで下の行が動かないよう、中身がなくても 16:9 の高さを取る */}
        <div className="aspect-video" />
        <div className="flex gap-10">
          <div className="h-40 min-w-0 flex-1 rounded-lg bg-neutral-200" />
          <div className="size-40 shrink-0" />
        </div>
      </div>
    </SidebarLayout>
  );
}
