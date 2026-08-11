import { maxSatisfying } from "semver";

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

type NpmManifest = {
  name?: string;
  version: string;
  dependencies?: Record<string, string>;
  optionalDependencies?: Record<string, string>;
  os?: string[];
  cpu?: string[];
  libc?: string[];
  dist?: { unpackedSize?: number };
};

type NpmPackument = {
  name: string;
  "dist-tags": Record<string, string>;
  versions: Record<string, NpmManifest>;
};

type DependencyRequest = {
  name: string;
  range: string;
  optional: boolean;
};

type ResolvedPackage = {
  name: string;
  manifest: NpmManifest;
};

type CachedSize = {
  expiresAt: number;
  value: PackageSize;
};

const REGISTRY = "https://registry.npmjs.org";
const CACHE_PREFIX = "fastqrjs:install-size:v2";
const CACHE_TTL_MS = 60 * 60 * 1000;
const PACKUMENT_TTL_MS = 5 * 60 * 1000;
const RESOLVER_CONCURRENCY = 8;
const TARGET_PLATFORM = { os: "linux", cpu: "x64", libc: "glibc" } as const;

// All cards share packument requests, including requests already in flight.
const packuments = new Map<
  string,
  { expiresAt: number; promise: Promise<NpmPackument | null> }
>();

function registryUrl(name: string): string {
  return `${REGISTRY}/${name.replace("/", "%2f")}`;
}

function npmPageUrl(name: string): string {
  return `https://www.npmjs.com/package/${name}`;
}

async function fetchPackument(name: string): Promise<NpmPackument | null> {
  const existing = packuments.get(name);
  if (existing && existing.expiresAt > Date.now()) return existing.promise;

  const request = fetch(registryUrl(name), {
    headers: { Accept: "application/vnd.npm.install-v1+json" },
  })
    .then(async (response) => {
      if (response.status === 404) return null;
      if (!response.ok) {
        throw new Error(`npm registry ${response.status} for ${name}`);
      }
      return (await response.json()) as NpmPackument;
    })
    .catch((error) => {
      // Let a later refresh retry transient failures.
      packuments.delete(name);
      throw error;
    });

  packuments.set(name, {
    expiresAt: Date.now() + PACKUMENT_TTL_MS,
    promise: request,
  });
  return request;
}

function parseAlias(name: string, range: string): { name: string; range: string } {
  if (!range.startsWith("npm:")) return { name, range };

  const alias = range.slice(4);
  const separator = alias.lastIndexOf("@");
  if (separator > 0) {
    return { name: alias.slice(0, separator), range: alias.slice(separator + 1) };
  }
  return { name: alias, range: "latest" };
}

function isRegistryRange(range: string): boolean {
  return !/^(?:file:|link:|workspace:|https?:|git(?:\+|:)|github:|\.\.?\/)/.test(
    range,
  );
}

function selectVersion(packument: NpmPackument, range: string): string | null {
  if (packument.versions[range]) return range;
  if (packument["dist-tags"][range]) return packument["dist-tags"][range];
  return maxSatisfying(Object.keys(packument.versions), range, {
    includePrerelease: false,
  });
}

async function resolveDependency(
  request: DependencyRequest,
): Promise<ResolvedPackage | null> {
  if (!isRegistryRange(request.range)) return null;

  const target = parseAlias(request.name, request.range);
  const packument = await fetchPackument(target.name);
  if (!packument) return null;

  let version: string | null;
  try {
    version = selectVersion(packument, target.range || "latest");
  } catch {
    return null;
  }
  if (!version) return null;

  const manifest = packument.versions[version];
  return manifest ? { name: target.name, manifest } : null;
}

function matchesConstraint(values: string[] | undefined, target: string): boolean {
  if (!values?.length) return true;
  const excluded = values.includes(`!${target}`);
  if (excluded) return false;
  const positive = values.filter((value) => !value.startsWith("!"));
  return positive.length === 0 || positive.includes(target);
}

function supportsTarget(manifest: NpmManifest): boolean {
  return (
    matchesConstraint(manifest.os, TARGET_PLATFORM.os) &&
    matchesConstraint(manifest.cpu, TARGET_PLATFORM.cpu) &&
    matchesConstraint(manifest.libc, TARGET_PLATFORM.libc)
  );
}

async function mapConcurrent<T, U>(
  values: T[],
  worker: (value: T) => Promise<U>,
): Promise<U[]> {
  const results = new Array<U>(values.length);
  let cursor = 0;

  async function run(): Promise<void> {
    while (cursor < values.length) {
      const index = cursor++;
      results[index] = await worker(values[index]);
    }
  }

  await Promise.all(
    Array.from(
      { length: Math.min(RESOLVER_CONCURRENCY, values.length) },
      () => run(),
    ),
  );
  return results;
}

function readCached(name: string, version: string): PackageSize | null {
  if (typeof localStorage === "undefined") return null;
  const key = `${CACHE_PREFIX}:${name}@${version}`;
  try {
    const cached = JSON.parse(localStorage.getItem(key) ?? "null") as CachedSize | null;
    if (cached?.expiresAt && cached.expiresAt > Date.now()) return cached.value;
    localStorage.removeItem(key);
  } catch {
    localStorage.removeItem(key);
  }
  return null;
}

function writeCached(value: PackageSize): void {
  if (typeof localStorage === "undefined") return;
  const key = `${CACHE_PREFIX}:${value.name}@${value.version}`;
  try {
    localStorage.setItem(
      key,
      JSON.stringify({ expiresAt: Date.now() + CACHE_TTL_MS, value }),
    );
  } catch {
    // Private browsing and full storage should not prevent live calculation.
  }
}

async function calculatePackageSize(name: string): Promise<PackageSize> {
  const rootPackument = await fetchPackument(name);
  if (!rootPackument) throw new Error(`${name} was not found on npm`);
  const latest = rootPackument["dist-tags"].latest;
  if (!latest) throw new Error(`${name} has no latest release on npm`);

  const cached = readCached(name, latest);
  if (cached) return cached;

  const seen = new Set<string>();
  const resolved: ResolvedPackage[] = [];
  let pending: DependencyRequest[] = [{ name, range: latest, optional: false }];

  while (pending.length) {
    const layer = pending.filter((request) => !seen.has(request.name));
    layer.forEach((request) => seen.add(request.name));

    const layerResults = await mapConcurrent(layer, async (request) => {
      const result = await resolveDependency(request);
      if (request.optional && result && !supportsTarget(result.manifest)) return null;
      return result;
    });

    const next = new Map<string, DependencyRequest>();
    for (const pkg of layerResults) {
      if (!pkg) continue;
      resolved.push(pkg);

      const optional = pkg.manifest.optionalDependencies ?? {};
      const dependencies = {
        ...(pkg.manifest.dependencies ?? {}),
        ...optional,
      };
      for (const [dependencyName, range] of Object.entries(dependencies)) {
        if (seen.has(dependencyName)) continue;
        const isOptional = Object.hasOwn(optional, dependencyName);
        const queued = next.get(dependencyName);
        if (!queued || (queued.optional && !isOptional)) {
          next.set(dependencyName, {
            name: dependencyName,
            range,
            optional: isOptional,
          });
        }
      }
    }
    pending = [...next.values()];
  }

  const root = resolved[0]?.manifest;
  if (!root || root.version !== latest) {
    throw new Error(`Could not resolve ${name}@${latest} from npm`);
  }

  const value: PackageSize = {
    name,
    version: latest,
    selfSize: root.dist?.unpackedSize ?? 0,
    totalSize: resolved.reduce(
      (total, pkg) => total + (pkg.manifest.dist?.unpackedSize ?? 0),
      0,
    ),
    dependencyCount: Math.max(0, resolved.length - 1),
    url: npmPageUrl(name),
  };
  writeCached(value);
  return value;
}

/** Calculate current install-size estimates entirely from public npm metadata. */
export async function fetchPackageSizes(
  names: string[] = ["fastqrjs", "qrcode", "qr-code-styling"],
): Promise<PackageSize[]> {
  return Promise.all(names.map((name) => calculatePackageSize(name)));
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} kB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
