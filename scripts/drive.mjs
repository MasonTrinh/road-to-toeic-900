// Crawls a public Google Drive folder without an API key. Drive's folder page
// comes as rendered HTML: each item is a <tr data-id="..."> with an aria-label
// like "<name> <type> Shared". We parse that directly.

const FOLDER_URL = (id) => `https://drive.google.com/drive/folders/${id}`;
const DOWNLOAD_URL = (id) =>
  `https://drive.usercontent.google.com/download?id=${id}&export=download`;

const UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';

/** Extracts the folder id from the common forms of a Drive link. */
export function parseFolderId(input) {
  const m =
    input.match(/\/folders\/([-\w]{10,})/) ||
    input.match(/[?&]id=([-\w]{10,})/) ||
    input.match(/^([-\w]{25,})$/);
  if (!m) throw new Error(`Không nhận ra folder id từ: ${input}`);
  return m[1];
}

async function fetchText(url) {
  const res = await fetch(url, { headers: { 'user-agent': UA } });
  if (!res.ok) throw new Error(`GET ${url} -> ${res.status}`);
  return res.text();
}

// An aria-label looks like "DAY 1.pdf PDF Shared" / "AUDIO DAY 1 Shared folder".
// Strip the metadata suffix to get the name, and tell folder from file.
function readLabel(label) {
  // Only "folder" at the END of the label counts: an album cover file named
  // "Folder.jpg" (Windows creates it when copying music) starts with that word.
  const isFolder = /\bfolder\s*$/i.test(label);
  const stripped = label
    .replace(/\s*Shared\s*folder\s*$/i, '')
    .replace(/\s*folder\s*$/i, '')
    .replace(/\s*Shared\s*$/i, '');
  // The type Drive appends to the label is the only clue when the name has no
  // extension ("DAY 2 - tài liệu" is a PDF), so keep it.
  const kind = stripped.match(/\s+(PDF|Audio|Video|Image|PNG|JPEG|MP3|Text)\s*$/i);
  const name = (kind ? stripped.slice(0, kind.index) : stripped).trim();
  return { name, isFolder, kind: kind ? kind[1].toUpperCase() : null };
}

/** Direct items of one folder. */
export async function listFolder(folderId) {
  const html = await fetchText(FOLDER_URL(folderId));
  const rowRe = /<tr[^>]*data-id="([^"]+)"[^>]*data-target="[^"]*"/g;
  const items = [];
  const seen = new Set();
  let m;
  while ((m = rowRe.exec(html))) {
    const id = m[1];
    if (id === folderId || seen.has(id)) continue;
    seen.add(id);
    // The aria-label is in the same row; Drive rows are long, so scan a wide window.
    const window = html.slice(m.index, m.index + 12000);
    const label = window.match(/aria-label="([^"]+)"/);
    if (!label) continue;
    const { name, isFolder, kind } = readLabel(label[1]);
    items.push({ id, name, kind, type: isFolder ? 'folder' : 'file' });
  }
  return items;
}

/** Walks recursively and returns a folder/file tree. */
export async function walkFolder(folderId, name = '') {
  const children = await listFolder(folderId);
  const out = [];
  for (const item of children) {
    if (item.type === 'folder') {
      out.push({ ...item, children: await walkFolder(item.id, item.name) });
    } else {
      out.push(item);
    }
  }
  return out;
}

/** Downloads a Drive file to destPath. Returns `{ realName, bytes }`; realName is Drive's file name. */
export async function downloadFile(fileId, destPath, fs) {
  const res = await fetch(DOWNLOAD_URL(fileId), { headers: { 'user-agent': UA } });
  if (!res.ok) throw new Error(`Tải ${fileId} lỗi: ${res.status}`);
  const disposition = res.headers.get('content-disposition') || '';
  const named = disposition.match(/filename="([^"]+)"/);
  const buf = Buffer.from(await res.arrayBuffer());
  await fs.writeFile(destPath, buf);
  return { realName: named ? named[1] : null, bytes: buf.length };
}
