import { gunzipSync } from "node:zlib";
import fs from "node:fs";
import path from "node:path";

export const UA = "TheAlums/1.0 (+https://thealums.com)";

export function parseCsv(text) {
  if (!text || !String(text).trim()) return [];
  const rows = [];
  let row = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          cur += '"';
          i++;
        } else inQuotes = false;
      } else cur += c;
    } else if (c === '"') inQuotes = true;
    else if (c === ",") {
      row.push(cur);
      cur = "";
    } else if (c === "\n") {
      row.push(cur.replace(/\r$/, ""));
      rows.push(row);
      row = [];
      cur = "";
    } else cur += c;
  }
  if (cur.length || row.length) {
    row.push(cur.replace(/\r$/, ""));
    rows.push(row);
  }
  const header = rows.shift();
  if (!header) return [];
  return rows
    .filter((r) => r.some((cell) => cell && cell.trim()))
    .map((r) => Object.fromEntries(header.map((h, i) => [h, r[i] ?? ""])));
}

export async function downloadToCache(url, cacheDir, retries = 4) {
  const name = url.split("/").pop() || "download";
  const dest = path.join(cacheDir, name);
  if (fs.existsSync(dest) && fs.statSync(dest).size > 0) {
    const cached = fs.readFileSync(dest);
    if (url.endsWith(".gz") && cached.length < 512) {
      throw new Error(`tiny gzip ${url} (${cached.length} bytes)`);
    }
    return cached;
  }
  let lastErr;
  for (let attempt = 0; attempt < retries; attempt++) {
    try {
      const res = await fetch(url, { headers: { accept: "*/*", "user-agent": UA }, redirect: "follow" });
      if (!res.ok) throw new Error(`${res.status} ${url}`);
      const buf = Buffer.from(await res.arrayBuffer());
      if (url.endsWith(".gz") && buf.length < 512) {
        fs.mkdirSync(cacheDir, { recursive: true });
        fs.writeFileSync(dest, buf);
        throw new Error(`tiny gzip ${url} (${buf.length} bytes)`);
      }
      if (url.endsWith(".gz") && buf.length > 2 && buf[0] === 0x1f && buf[1] === 0x8b) {
        try {
          gunzipSync(buf);
        } catch {
          throw new Error(`truncated gzip ${url} (${buf.length} bytes)`);
        }
      }
      fs.mkdirSync(cacheDir, { recursive: true });
      fs.writeFileSync(dest, buf);
      return buf;
    } catch (err) {
      lastErr = err;
      if (String(err.message).includes("tiny gzip")) throw err;
      const wait = 4 * 2 ** attempt * 1000;
      console.warn(`retry ${attempt + 1}/${retries} ${url}: ${err.message}`);
      await new Promise((r) => setTimeout(r, wait));
    }
  }
  throw lastErr;
}

export function textFromDownload(url, buf) {
  if (url.endsWith(".gz")) return gunzipSync(buf).toString("utf8");
  return buf.toString("utf8");
}

export function cachePath(url, cacheDir) {
  return path.join(cacheDir, url.split("/").pop() || "download");
}

/** Download if missing; do not load the whole file into memory. */
export async function ensureCached(url, cacheDir) {
  const dest = cachePath(url, cacheDir);
  if (fs.existsSync(dest) && fs.statSync(dest).size > 512) return dest;
  await downloadToCache(url, cacheDir);
  return dest;
}

/** Stream a CSV (optionally gzipped on disk) without holding every row. */
export async function forEachCsvFile(filePath, onRow) {
  const { createReadStream } = await import("node:fs");
  const { createGunzip } = await import("node:zlib");
  const stream = filePath.endsWith(".gz") ? createReadStream(filePath).pipe(createGunzip()) : createReadStream(filePath);
  await forEachCsvStream(stream, onRow);
}

export function forEachCsvStream(stream, onRow) {
  return new Promise((resolve, reject) => {
    let header = null;
    let row = [];
    let cur = "";
    let inQuotes = false;
    stream.on("data", (chunk) => {
      const text = chunk.toString("utf8");
      for (let i = 0; i < text.length; i++) {
        const c = text[i];
        if (inQuotes) {
          if (c === '"') {
            if (text[i + 1] === '"') {
              cur += '"';
              i++;
            } else inQuotes = false;
          } else cur += c;
        } else if (c === '"') inQuotes = true;
        else if (c === ",") {
          row.push(cur);
          cur = "";
        } else if (c === "\n") {
          row.push(cur.replace(/\r$/, ""));
          cur = "";
          if (!header) header = row;
          else if (row.some((cell) => cell && cell.trim())) {
            onRow(Object.fromEntries(header.map((h, idx) => [h, row[idx] ?? ""])));
          }
          row = [];
        } else cur += c;
      }
    });
    stream.on("error", reject);
    stream.on("end", () => {
      if (cur.length || row.length) {
        row.push(cur.replace(/\r$/, ""));
        if (!header) header = row;
        else if (row.some((cell) => cell && cell.trim())) {
          onRow(Object.fromEntries(header.map((h, idx) => [h, row[idx] ?? ""])));
        }
      }
      resolve();
    });
  });
}
