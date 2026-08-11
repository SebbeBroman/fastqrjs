export type PackageSize = {
  name: string;
  version: string;
  /** Unpacked size of the package itself (bytes). */
  selfSize: number;
  /** Estimated unpacked size including transitive dependencies (bytes). */
  totalSize: number;
  dependencyCount: number;
  url: string;
};

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} kB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
