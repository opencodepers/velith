// Types for data modules that scripts/build_playground.mjs fills from the
// repository at bundle build time. They do not exist on disk at runtime.

declare module "virtual:velith-stdlib" {
  export const STDLIB_SOURCES: Record<string, string>;
}

declare module "virtual:velith-presets" {
  export const PRESETS: Array<{
    id: string;
    name: string;
    description: string;
    entry: string;
    files: Array<{ name: string; source: string }>;
  }>;
}
