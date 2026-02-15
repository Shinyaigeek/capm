import { existsSync } from "node:fs";
import { cp, mkdir, rm, stat } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { link, unlinkPackage } from "./linker.js";

export const SELF_DEV_SKILL_NAME = "capm-self-development-skill";

/**
 * Find the package root by walking up from a starting directory
 * until we find a directory containing package.json.
 * Works from both src/builtin.ts (vitest) and dist/src/builtin.js (runtime).
 */
function findPackageRoot(startDir: string): string {
  let dir = startDir;
  while (dir !== dirname(dir)) {
    if (existsSync(join(dir, "package.json"))) {
      return dir;
    }
    dir = dirname(dir);
  }
  throw new Error("Could not find capm package root");
}

/**
 * Resolve the path to the bundled skill source directory.
 */
export function builtinSkillSrc(): string {
  const thisDir = dirname(fileURLToPath(import.meta.url));
  const pkgRoot = findPackageRoot(thisDir);
  return join(pkgRoot, "skills", SELF_DEV_SKILL_NAME);
}

/**
 * Store path for the builtin skill: .capm/store/_builtin/capm-self-development-skill
 */
export function builtinStorePath(root: string): string {
  return join(root, ".capm", "store", "_builtin", SELF_DEV_SKILL_NAME);
}

/**
 * Install the built-in self-development skill.
 * Copies from the bundled source into the store and creates a symlink.
 */
export async function installBuiltinSelfDev(root: string): Promise<void> {
  const src = builtinSkillSrc();
  const dest = builtinStorePath(root);

  await mkdir(dest, { recursive: true });
  await rm(dest, { recursive: true, force: true });
  await cp(src, dest, { recursive: true });

  await link(root, "skill", SELF_DEV_SKILL_NAME, dest);
}

/**
 * Uninstall the built-in self-development skill.
 * Removes the symlink and the store entry.
 */
export async function uninstallBuiltinSelfDev(root: string): Promise<void> {
  const dest = builtinStorePath(root);
  await unlinkPackage(root, "skill", SELF_DEV_SKILL_NAME, dest);

  try {
    await stat(dest);
    await rm(dest, { recursive: true, force: true });
  } catch (err: unknown) {
    if ((err as NodeJS.ErrnoException).code !== "ENOENT") throw err;
  }
}
