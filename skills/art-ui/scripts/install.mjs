import { lstatSync, mkdirSync, readFileSync, realpathSync, symlinkSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const skill = fileURLToPath(new URL("../", import.meta.url));
const roles = ["art_ux", "art_content", "art_direction", "art_critique"];

export function installDesignAgents(projectRoot) {
  const root = realpathSync(projectRoot);
  const source = realpathSync(skill);
  const link = join(root, ".agents", "skills", "art-ui");
  const agents = join(root, ".codex", "agents");
  const installed = [];
  const unchanged = [];
  const directories = [];
  const files = [];

  // Check every destination before creating anything. Never follow a project
  // config directory symlink into a personal or shared configuration.
  for (const path of [dirname(agents), agents, dirname(dirname(link)), dirname(link)]) {
    const stat = lstatSync(path, { throwIfNoEntry: false });
    if (!stat) directories.push(path);
    else if (!stat.isDirectory()) throw new Error(`Expected a directory without symlinks at ${path}`);
  }

  const prior = lstatSync(link, { throwIfNoEntry: false });
  if (prior) {
    if (!prior.isSymbolicLink() || realpathSync(link) !== source) {
      throw new Error(`Existing skill at ${link} conflicts with ${source}`);
    }
    unchanged.push(relative(root, link));
  }

  if (!lstatSync(join(source, "SKILL.md")).isFile() || !lstatSync(join(source, "agents")).isDirectory()) {
    throw new Error(`Invalid Art UI skill at ${source}`);
  }
  for (const name of roles) {
    const from = join(source, "agents", name + ".toml");
    const path = join(agents, name + ".toml");
    if (!lstatSync(from).isFile()) throw new Error(`Expected a regular agent definition at ${from}`);
    const data = readFileSync(from);
    const stat = lstatSync(path, { throwIfNoEntry: false });
    if (!stat) files.push({ path, data });
    else if (stat.isFile() && readFileSync(path).equals(data)) unchanged.push(relative(root, path));
    else throw new Error(`Refusing to replace an existing agent at ${path}`);
  }

  for (const path of directories) mkdirSync(path);
  if (!prior) {
    symlinkSync(relative(dirname(link), source), link, "dir");
    installed.push(relative(root, link));
  }
  for (const { path, data } of files) {
    writeFileSync(path, data, { flag: "wx" });
    installed.push(relative(root, path));
  }
  return { installed, unchanged };
}
