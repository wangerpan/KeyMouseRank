import packageInfo from "../../package.json" with { type: "json" };

export const appVersion = packageInfo.version;

export function isNewerRelease(tag: string, current = appVersion): boolean {
  const remote = tag.trim().replace(/^v/i, "");
  if (!/^\d+\.\d+\.\d+$/.test(remote)) return false;
  const local = current.split(".").map(Number);
  for (const [index, value] of remote.split(".").map(Number).entries()) {
    if (value !== local[index]) return value > local[index];
  }
  return false;
}
