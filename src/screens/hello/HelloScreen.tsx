import { IconPlayerPlay } from "@tabler/icons-react";

export function HelloScreen({ message }: { message: string }) {
  return (
    <main className="min-h-dvh bg-light-bg text-light-text">
      <h1 className="text-primary">
        <IconPlayerPlay className="size-8 text-secondary" />
        {message}
      </h1>
    </main>
  );
}
