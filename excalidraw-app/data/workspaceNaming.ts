export const DEFAULT_WORKSPACE_NAME = "Untitled Workspace";

export function resolveWorkspaceName(
  rawName: string,
  existingNames: readonly string[],
): string {
  const trimmed = rawName.trim();
  if (trimmed) {
    return trimmed;
  }

  const normalizedExisting = new Set(
    existingNames.map((name) => name.trim().toLowerCase()),
  );

  if (!normalizedExisting.has(DEFAULT_WORKSPACE_NAME.toLowerCase())) {
    return DEFAULT_WORKSPACE_NAME;
  }

  let suffix = 2;
  while (
    normalizedExisting.has(`${DEFAULT_WORKSPACE_NAME} ${suffix}`.toLowerCase())
  ) {
    suffix += 1;
  }

  return `${DEFAULT_WORKSPACE_NAME} ${suffix}`;
}
