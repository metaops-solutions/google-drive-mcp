/**
 * Server-side filesystem access for tools that take a local path
 * (uploadFile/uploadPdfWithSplit localPath, insertLocalImage, downloadFile).
 *
 * Over a remote transport the caller does not own this machine's disk, so a
 * path argument only lets them read or write the server's own files, e.g. the
 * service-account key named by GOOGLE_APPLICATION_CREDENTIALS. Remote
 * deployments set GOOGLE_DRIVE_MCP_DISABLE_LOCAL_FILES=true; clients then send
 * content inline (uploadFile's contentBase64) instead.
 */
const TRUTHY = new Set(['1', 'true', 'yes', 'on']);

export function localFilesDisabled(env: NodeJS.ProcessEnv = process.env): boolean {
  return TRUTHY.has((env.GOOGLE_DRIVE_MCP_DISABLE_LOCAL_FILES ?? '').trim().toLowerCase());
}

export const LOCAL_FILES_DISABLED_MESSAGE =
  'Local file paths are disabled on this server (GOOGLE_DRIVE_MCP_DISABLE_LOCAL_FILES). ' +
  'It runs remotely and cannot read or write files on your machine; send file content inline instead (uploadFile: contentBase64).';

/** Returns the refusal message when local paths are disabled, else undefined. */
export function localFilesDenied(env: NodeJS.ProcessEnv = process.env): string | undefined {
  return localFilesDisabled(env) ? LOCAL_FILES_DISABLED_MESSAGE : undefined;
}

/** Throws when local paths are disabled. For code paths that report errors by throwing. */
export function assertLocalFilesAllowed(env: NodeJS.ProcessEnv = process.env): void {
  const denied = localFilesDenied(env);
  if (denied) throw new Error(denied);
}
