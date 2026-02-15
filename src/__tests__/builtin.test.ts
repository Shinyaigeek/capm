import { lstat, mkdtemp, readFile, rm, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  SELF_DEV_SKILL_NAME,
  builtinSkillSrc,
  builtinStorePath,
  installBuiltinSelfDev,
  uninstallBuiltinSelfDev,
} from "../builtin.js";

let root: string;

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), "capm-test-"));
});

afterEach(async () => {
  await rm(root, { recursive: true, force: true });
});

describe("builtinSkillSrc", () => {
  it("returns a path that exists and contains skill.md", async () => {
    const src = builtinSkillSrc();
    const s = await stat(src);
    expect(s.isDirectory()).toBe(true);

    const content = await readFile(join(src, "skill.md"), "utf8");
    expect(content).toContain("capm Self-Development Skill");
  });
});

describe("builtinStorePath", () => {
  it("returns .capm/store/_builtin/capm-self-development-skill under root", () => {
    expect(builtinStorePath("/project")).toBe(
      "/project/.capm/store/_builtin/capm-self-development-skill",
    );
  });
});

describe("installBuiltinSelfDev", () => {
  it("copies skill to store and creates a symlink", async () => {
    await installBuiltinSelfDev(root);

    // Store should contain skill.md
    const storeDest = builtinStorePath(root);
    const storeContent = await readFile(join(storeDest, "skill.md"), "utf8");
    expect(storeContent).toContain("capm Self-Development Skill");

    // Symlink should exist at .claude/skills/capm-self-development-skill
    const linkPath = join(root, ".claude", "skills", SELF_DEV_SKILL_NAME);
    const linkStat = await lstat(linkPath);
    expect(linkStat.isSymbolicLink()).toBe(true);

    // Should be readable through the symlink
    const linkedContent = await readFile(join(linkPath, "skill.md"), "utf8");
    expect(linkedContent).toContain("capm Self-Development Skill");
  });

  it("is idempotent — can be called multiple times", async () => {
    await installBuiltinSelfDev(root);
    await installBuiltinSelfDev(root);

    const linkPath = join(root, ".claude", "skills", SELF_DEV_SKILL_NAME);
    const linkStat = await lstat(linkPath);
    expect(linkStat.isSymbolicLink()).toBe(true);
  });
});

describe("uninstallBuiltinSelfDev", () => {
  it("removes symlink and store entry", async () => {
    await installBuiltinSelfDev(root);

    const linkPath = join(root, ".claude", "skills", SELF_DEV_SKILL_NAME);
    expect((await lstat(linkPath)).isSymbolicLink()).toBe(true);

    await uninstallBuiltinSelfDev(root);

    // Symlink should be gone
    await expect(lstat(linkPath)).rejects.toThrow();

    // Store should be gone
    const storeDest = builtinStorePath(root);
    await expect(stat(storeDest)).rejects.toThrow();
  });

  it("does not throw when nothing is installed", async () => {
    await expect(uninstallBuiltinSelfDev(root)).resolves.not.toThrow();
  });
});
