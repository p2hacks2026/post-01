export function presenterPath(presenterToken: string): string {
  return `/presenter/${presenterToken}`;
}

export function joinPath(joinCode: string): string {
  return `/join/${joinCode}`;
}

export function screenPath(joinCode: string): string {
  return `/screen/${joinCode}`;
}
