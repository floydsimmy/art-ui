import test from "node:test";
import assert from "node:assert/strict";
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  readlinkSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, isAbsolute, join } from "node:path";
import { pathToFileURL } from "node:url";

const roles = ["art_content", "art_critique", "art_direction", "art_ux"];

async function fixture(t) {
  const root = realpathSync(mkdtempSync(join(tmpdir(), "art-ui install-")));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const skill = join(root, "node_modules", "art-ui", "skills", "art-ui");
  const module = join(skill, "scripts", "install.mjs");
  mkdirSync(dirname(module), { recursive: true });
  mkdirSync(join(skill, "agents"));
  copyFileSync(new URL("../skills/art-ui/scripts/install.mjs", import.meta.url), module);
  writeFileSync(join(skill, "SKILL.md"), "# Art UI");
  for (const role of roles) {
    writeFileSync(join(skill, "agents", role + ".toml"), `name = "${role}"\n`);
  }
  const { installDesignAgents } = await import(pathToFileURL(module));
  return {
    root,
    skill,
    agents: join(root, ".codex", "agents"),
    link: join(root, ".agents", "skills", "art-ui"),
    install: () => installDesignAgents(root),
  };
}

test("install links the packaged skill and leaves matching files untouched on repeat", async (t) => {
  const { root, skill, agents, link, install } = await fixture(t);
  assert.deepEqual(readdirSync(root), ["node_modules"]);
  const first = install();
  assert.equal(first.installed.length, 5);
  assert.deepEqual(first.unchanged, []);
  assert.equal(isAbsolute(readlinkSync(link)), false);
  assert.equal(realpathSync(link), skill);
  assert.deepEqual(
    readdirSync(agents).sort(),
    roles.map((role) => role + ".toml"),
  );
  for (const role of roles) {
    assert.equal(readFileSync(join(agents, role + ".toml"), "utf8"), `name = "${role}"\n`);
  }
  assert.deepEqual(install(), { installed: [], unchanged: first.installed });
});

test("a conflict in the last role leaves the entire project configuration intact", async (t) => {
  const { root, agents, install } = await fixture(t);
  mkdirSync(agents, { recursive: true });
  const custom = join(agents, "art_critique.toml");
  writeFileSync(custom, "custom");
  assert.throws(install, /art_critique\.toml/);
  assert.equal(readFileSync(custom, "utf8"), "custom");
  assert.deepEqual(readdirSync(agents), ["art_critique.toml"]);
  assert.equal(existsSync(join(root, ".agents")), false);
});

test("install preserves an existing project skill", async (t) => {
  const { root, link, install } = await fixture(t);
  mkdirSync(link, { recursive: true });
  writeFileSync(join(link, "SKILL.md"), "user edition");
  assert.throws(install, /Existing skill/);
  assert.equal(readFileSync(join(link, "SKILL.md"), "utf8"), "user edition");
  assert.equal(existsSync(join(root, ".codex")), false);
});

test("install rejects linked configuration paths and agent files", async (t) => {
  const { root, agents, link, install } = await fixture(t);
  const outside = mkdtempSync(join(tmpdir(), "art-ui-other-"));
  t.after(() => rmSync(outside, { recursive: true, force: true }));
  for (const target of [dirname(agents), agents, dirname(dirname(link)), dirname(link), link]) {
    mkdirSync(dirname(target), { recursive: true });
    symlinkSync(outside, target, "dir");
    assert.throws(install, /symlinks|Existing skill/);
    assert.equal(readlinkSync(target), outside);
    rmSync(target);
  }
  assert.deepEqual(readdirSync(outside), []);
  mkdirSync(agents, { recursive: true });
  const external = join(outside, "ux.toml");
  writeFileSync(external, 'name = "art_ux"\n');
  symlinkSync(external, join(agents, "art_ux.toml"));
  assert.throws(install, /art_ux\.toml/);
  assert.equal(readFileSync(external, "utf8"), 'name = "art_ux"\n');
  assert.equal(existsSync(link), false);
});
