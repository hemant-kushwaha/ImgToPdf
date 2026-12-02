const FALLBACK = "document";
const MAX_LENGTH = 100;
const FORBIDDEN = new Set(["/", "\\", ":", "*", "?", '"', "<", ">", "|"]);

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

function isControl(code: number): boolean {
  return code < 0x20 || code === 0x7f;
}

export function defaultFileName(date: Date): string {
  return `${FALLBACK}-${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function cleanFileName(input: string): string {
  let name = Array.from(input)
    .filter((char) => !isControl(char.charCodeAt(0)) && !FORBIDDEN.has(char))
    .join("")
    .replace(/\s+/g, " ")
    .trim();
  name = name
    .replace(/\.pdf$/i, "")
    .replace(/^\.+/, "")
    .trim();
  name = Array.from(name).slice(0, MAX_LENGTH).join("").trim();
  if (name === "") name = FALLBACK;
  return `${name}.pdf`;
}
