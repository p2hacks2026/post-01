import { IconPlayerPlay } from "@tabler/icons-react";

export function HelloScreen({ message }: { message: string }) {
  return (
    <h1>
      <IconPlayerPlay className="size-8 text-blue-600" />
      {message}
    </h1>
  );
}
