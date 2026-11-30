// HTTP Basic wants base64 of the UTF-8 bytes. Written out here rather than
// pulled in, because it is twenty lines and the phone needs nothing else.
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

function bytesOf(text: string): number[] {
  const bytes: number[] = [];
  for (const ch of text) {
    const c = ch.codePointAt(0) ?? 0;
    if (c < 0x80) bytes.push(c);
    else if (c < 0x800) bytes.push(0xc0 | (c >> 6), 0x80 | (c & 63));
    else if (c < 0x10000) bytes.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
    else bytes.push(0xf0 | (c >> 18), 0x80 | ((c >> 12) & 63), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
  }
  return bytes;
}

export function toBase64(text: string): string {
  const b = bytesOf(text);
  let out = '';
  for (let i = 0; i < b.length; i += 3) {
    const three = (b[i] << 16) | ((b[i + 1] ?? 0) << 8) | (b[i + 2] ?? 0);
    out += LETTERS[(three >> 18) & 63] + LETTERS[(three >> 12) & 63];
    out += i + 1 < b.length ? LETTERS[(three >> 6) & 63] : '=';
    out += i + 2 < b.length ? LETTERS[three & 63] : '=';
  }
  return out;
}
