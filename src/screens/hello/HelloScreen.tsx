export function HelloScreen({ message }: { message: string }) {
  return (
    <main className="min-h-dvh bg-light-bg text-light-text">
      <h1 className="text-primary">{message}</h1>
    </main>
  );
}
