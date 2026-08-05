export type PackageSize = {
  name: string;
  version: string;
  /** Unpacked size of the package itself (bytes) */
  selfSize: number;
  /** Unpacked size including transitive deps (bytes) */
  totalSize: number;
  dependencyCount: number;
  source: "npmx" | "npm";
  note?: string;
  url: string;
};

type NpmxInstallSize = {
  package: string;
  version: string;
  selfSize: number;
  totalSize: number;
  dependencyCount: number;
};

function npmxPageUrl(name: string): string {
  return `https://npmx.dev/package/${name}`;
}

/** Prefer same-origin Vite proxy in dev; fall back to direct npmx URL. */
function npmxApiUrls(name: string): string[] {
  const path = `/api/registry/install-size/${encodeURIComponent(name)}`;
  return [`/api/npmx${path}`, `https://npmx.dev${path}`];
}

async function fetchNpmxInstallSize(name: string): Promise<PackageSize | null> {
  for (const url of npmxApiUrls(name)) {
    try {
      const res = await fetch(url);
      if (!res.ok) continue;
      const data = (await res.json()) as NpmxInstallSize;
      if (
        typeof data.selfSize !== "number" ||
        typeof data.totalSize !== "number"
      ) {
        continue;
      }
      return {
        name: data.package ?? name,
        version: data.version,
        selfSize: data.selfSize,
        totalSize: data.totalSize,
        dependencyCount: data.dependencyCount ?? 0,
        source: "npmx",
        url: npmxPageUrl(name),
      };
    } catch {
      // try next URL / fall through
    }
  }
  return null;
}

/** Same self-size metric as npmx when the API is unreachable (CORS / offline). */
async function fetchNpmUnpackedSize(name: string): Promise<PackageSize> {
  const res = await fetch(`https://registry.npmjs.org/${name}/latest`);
  if (!res.ok) throw new Error(`npm registry ${res.status} for ${name}`);
  const data = (await res.json()) as {
    version: string;
    dist?: { unpackedSize?: number };
  };
  const selfSize = data.dist?.unpackedSize ?? 0;
  return {
    name,
    version: data.version,
    selfSize,
    totalSize: selfSize,
    dependencyCount: 0,
    source: "npm",
    note: "npm unpacked size (npmx unreachable from this origin)",
    url: npmxPageUrl(name),
  };
}

export async function fetchPackageSizes(
  names: string[] = ["fastqrjs", "qrcode", "qr-code-styling"],
): Promise<PackageSize[]> {
  const fromNpmx = await Promise.all(names.map((name) => fetchNpmxInstallSize(name)));
  // Prefer a single source for every card so comparisons stay fair.
  if (fromNpmx.every((pkg): pkg is PackageSize => pkg !== null)) {
    return fromNpmx;
  }
  return Promise.all(names.map((name) => fetchNpmUnpackedSize(name)));
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} kB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
