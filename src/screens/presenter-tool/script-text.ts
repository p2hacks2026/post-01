export function hasScriptText(script: string | undefined): script is string {
  return Boolean(script?.trim());
}
