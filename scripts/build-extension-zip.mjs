// Packs `extension/` into web/public/extension/road-to-toeic-extension.zip, the file the in-app guide offers.
// Runs before `dev` and `build` (npm scripts), so the download always matches the folder. The zip is gitignored.
// No dependency: files are stored uncompressed, which keeps the writer to a few lines.
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { crc32 } from 'node:zlib';

const ROOT = path.resolve(import.meta.dirname, '..');
const SOURCE = path.join(ROOT, 'extension');
const OUTPUT = path.join(ROOT, 'web', 'public', 'extension', 'road-to-toeic-extension.zip');
const FOLDER = 'road-to-toeic-extension'; // the folder the learner gets after unzipping
const SKIP = ['README.md'];

export function buildExtensionZip() {
  const files = listFiles(SOURCE)
    .filter((file) => !SKIP.includes(file))
    .map((file) => ({ name: `${FOLDER}/${file}`, data: readFileSync(path.join(SOURCE, file)) }));
  return writeZip(files);
}

function writeZip(files) {
  const parts = [];
  const directory = [];
  let offset = 0;
  for (const { name, data } of files) {
    const nameBytes = Buffer.from(name);
    const checksum = crc32(data);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4); // version needed
    local.writeUInt16LE(0x0800, 6); // file names are UTF-8
    local.writeUInt32LE(checksum, 14);
    local.writeUInt32LE(data.length, 18); // compressed size = size (stored)
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(nameBytes.length, 26);
    parts.push(local, nameBytes, data);

    const entry = Buffer.alloc(46);
    entry.writeUInt32LE(0x02014b50, 0);
    entry.writeUInt16LE(20, 4);
    entry.writeUInt16LE(20, 6);
    entry.writeUInt16LE(0x0800, 8);
    entry.writeUInt32LE(checksum, 16);
    entry.writeUInt32LE(data.length, 20);
    entry.writeUInt32LE(data.length, 24);
    entry.writeUInt16LE(nameBytes.length, 28);
    entry.writeUInt32LE(offset, 42);
    directory.push(entry, nameBytes);
    offset += local.length + nameBytes.length + data.length;
  }
  const directoryBytes = Buffer.concat(directory);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(files.length, 8);
  end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(directoryBytes.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...parts, directoryBytes, end]);
}

function listFiles(dir, prefix = '') {
  return readdirSync(path.join(dir, prefix), { withFileTypes: true }).flatMap((entry) => (
    entry.isDirectory() ? listFiles(dir, `${prefix}${entry.name}/`) : [`${prefix}${entry.name}`]
  ));
}

if (import.meta.url === `file://${process.argv[1]}`) {
  mkdirSync(path.dirname(OUTPUT), { recursive: true });
  const zip = buildExtensionZip();
  writeFileSync(OUTPUT, zip);
  console.log(`✓ ${path.relative(ROOT, OUTPUT)} (${Math.round(zip.length / 1024)} KB)`);
}
