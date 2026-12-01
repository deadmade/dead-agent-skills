// Writes every tool binary, sha256-checked, into the Claude package that carries it (.claude-plugin/<plugin>/libexec/).
// Codex's packages (.agents/plugins/) are left alone: its binaries come from the installer.
// Usage, from the repository root after the build: node scripts/place-binaries.mjs <dist>
import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gunzipSync, inflateRawSync } from 'node:zlib';
import { sha256Matches, sha256Of } from '../tools/installer/core/binaries.ts';
import { TOOLS, resolveTool } from '../tools/installer/core/tools.ts';

async function fetchBytes(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status} ${res.statusText} for ${url}`);
  return Buffer.from(await res.arrayBuffer());
}

// dist: this release's archives with their .sha256 sidecars; root: the folder holding .claude-plugin/. Returns the
// written paths, relative to root.
export async function placeBinaries({ dist, root, tools = TOOLS, download = fetchBytes }) {
  const written = [];
  for (const [name, tool] of Object.entries(tools.tools)) {
    if (!tool.plugin) continue;
    const dir = join(root, '.claude-plugin', tool.plugin);
    if (!existsSync(dir)) throw new Error(`${name}: no Claude package at ${dir}`);
    for (const key of Object.keys(tools.targets)) {
      const [platform, arch] = key.split('-');
      // No version: a release tool's archive is read from dist by its file name, never from its URL.
      const asset = resolveTool(name, platform, arch, '', tools);
      if (!asset) throw new Error(`${name}: no pinned asset for ${key}`);
      const bytes = tool.source === 'release' ? fromDist(dist, asset) : await downloaded(name, asset, download);
      const binary = asset.raw ? bytes : asset.file.endsWith('.zip') ? fromZip(bytes, asset) : fromTar(bytes, asset);
      mkdirSync(join(dir, 'libexec'), { recursive: true });
      const file = join(dir, 'libexec', platform === 'win32' ? `${name}.exe` : name);
      writeFileSync(file, binary);
      if (platform !== 'win32') chmodSync(file, 0o755);
      written.push(relative(root, file));
    }
  }
  return written;
}

function fromDist(dist, asset) {
  const file = join(dist, asset.file);
  if (!existsSync(file)) throw new Error(`${asset.file} is missing from ${dist}`);
  const bytes = readFileSync(file);
  if (!sha256Matches(bytes, sha256Of(readFileSync(`${file}.sha256`, 'utf8'))))
    throw new Error(`${asset.file}: checksum mismatch with its .sha256`);
  return bytes;
}

async function downloaded(name, asset, download) {
  let bytes;
  for (let tries = 1; ; tries++) {
    try {
      bytes = await download(asset.url);
      break;
    } catch (e) {
      if (tries === 3) throw new Error(`${name}: ${asset.url} failed 3 times: ${e.message}`);
    }
  }
  if (!sha256Matches(bytes, asset.digest)) throw new Error(`${name}: ${asset.file} doesn't match its pinned sha256`);
  return bytes;
}

// asset.exe in a .tar.gz: ustar names with their prefix, GNU long names (L); pax headers (x, g) are skipped.
function fromTar(gz, asset) {
  const tar = gunzipSync(gz);
  const text = (from, length) => tar.toString('utf8', from, from + length).replace(/\0.*$/s, '');
  let longName;
  for (let at = 0; at + 512 <= tar.length && tar[at] !== 0;) {
    const size = parseInt(text(at + 124, 12).trim(), 8);
    if (Number.isNaN(size)) break;
    const type = text(at + 156, 1);
    const body = tar.subarray(at + 512, at + 512 + size);
    // Only POSIX ustar ("ustar\0") has a prefix field; GNU's magic is "ustar  ".
    const prefix = text(at + 257, 6) === 'ustar' ? text(at + 345, 155) : '';
    const name = longName ?? (prefix ? `${prefix}/${text(at, 100)}` : text(at, 100));
    longName = type === 'L' ? body.toString('utf8').replace(/\0.*$/s, '') : undefined;
    if ((type === '0' || type === '') && name.replace(/^\.\//, '') === asset.exe) return body;
    at += 512 + Math.ceil(size / 512) * 512;
  }
  throw new Error(`${asset.file} holds no ${asset.exe}`);
}

// asset.exe in a .zip, through its central directory: stored or deflate entries only.
function fromZip(zip, asset) {
  const end = zip.lastIndexOf(Buffer.from('PK\x05\x06', 'latin1'));
  if (end < 0) throw new Error(`${asset.file} is not a zip`);
  const count = zip.readUInt16LE(end + 10);
  let at = zip.readUInt32LE(end + 16);
  if (count === 0xffff || at === 0xffffffff) throw new Error(`${asset.file} is a zip64, which isn't supported`);
  for (let i = 0; i < count; i++) {
    if (zip.readUInt32LE(at) !== 0x02014b50) throw new Error(`${asset.file} has a broken central directory`);
    const flags = zip.readUInt16LE(at + 8);
    const method = zip.readUInt16LE(at + 10);
    const size = zip.readUInt32LE(at + 20);
    const local = zip.readUInt32LE(at + 42);
    const nameLength = zip.readUInt16LE(at + 28);
    const name = zip.toString('utf8', at + 46, at + 46 + nameLength);
    at += 46 + nameLength + zip.readUInt16LE(at + 30) + zip.readUInt16LE(at + 32);
    if (name !== asset.exe) continue;
    if (flags & 1) throw new Error(`${asset.file}: ${name} is encrypted`);
    if (size === 0xffffffff || local === 0xffffffff) throw new Error(`${asset.file} is a zip64, which isn't supported`);
    const start = local + 30 + zip.readUInt16LE(local + 26) + zip.readUInt16LE(local + 28);
    const data = zip.subarray(start, start + size);
    if (method === 0) return data;
    if (method === 8) return inflateRawSync(data);
    throw new Error(`${asset.file}: ${name} uses zip method ${method}, which isn't supported`);
  }
  throw new Error(`${asset.file} holds no ${asset.exe}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (!process.argv[2]) {
    console.error('usage: node scripts/place-binaries.mjs <dist>');
    process.exit(2);
  }
  for (const path of await placeBinaries({ dist: process.argv[2], root: process.cwd() })) console.log(path);
}
