export function Placeholder({ name }: { name: string }) {
  return (
    <main className="min-h-dvh bg-light-bg p-4 text-light-text">
      <p>{name}（仮）</p>
    </main>
  );
}
