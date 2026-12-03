export type PluginManifest = Record<string, unknown>;

export function manifestObject(value: unknown): PluginManifest {
  return value !== null && typeof value === "object" && !Array.isArray(value) ? value as PluginManifest : {};
}

export function isPluginLibrary(filename: string): boolean {
  const dot = filename.lastIndexOf(".");
  return dot > 0 && ["so", "dylib", "dll"].includes(filename.slice(dot + 1).toLowerCase());
}

function packageName(filename: string): string {
  return isPluginLibrary(filename) ? filename.slice(0, filename.lastIndexOf(".")) : filename.replace(/\.exe$/i, "");
}

export function setPluginFile(manifest: PluginManifest, filename: string, previous?: string): PluginManifest {
  const pi = { ...manifestObject(manifest.pi) };
  const path = `./${filename}`;
  const previousPath = previous === undefined ? undefined : `./${previous}`;
  let extensions = Array.isArray(pi.extensions) ? pi.extensions : [];
  const native = Array.isArray(pi.native) ? pi.native.map(manifestObject) : [];
  const previousCommand = native.findIndex((entry) => previousPath !== undefined && entry.command === previousPath);

  if (previous !== undefined && isPluginLibrary(previous) && filename !== previous) {
    extensions = extensions.filter((entry) => entry !== previousPath);
    if (extensions.length) pi.extensions = extensions;
    else delete pi.extensions;
  }
  if (isPluginLibrary(filename)) {
    if (!extensions.includes(path) && !extensions.includes(filename)) pi.extensions = [...extensions, path];
    if (previousCommand >= 0) {
      native.splice(previousCommand, 1);
      if (native.length) pi.native = native;
      else delete pi.native;
    }
  } else if (previousCommand >= 0) {
    native[previousCommand] = { ...native[previousCommand], command: path };
    pi.native = native;
  } else if (!native.some((entry) => entry.command === path || entry.command === filename)) {
    pi.native = [...native, { command: path }];
  }

  const name = !manifest.name || (previous !== undefined && manifest.name === packageName(previous))
    ? packageName(filename) : manifest.name;
  return { ...manifest, name, pi };
}
