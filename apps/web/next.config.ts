import type { NextConfig } from "next";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

function loadEnvFile(file: string, overwrite: boolean) {
  if (!existsSync(file)) return;
  for (const raw of readFileSync(file, "utf8").split("\n")) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const i = line.indexOf("=");
    if (i < 0) continue;
    const key = line.slice(0, i);
    const value = line.slice(i + 1);
    if (overwrite || !process.env[key]) process.env[key] = value;
  }
}

const webDir = process.cwd();
loadEnvFile(resolve(webDir, "../../.env"), false);
loadEnvFile(resolve(webDir, ".env.local"), true);

const nextConfig: NextConfig = {
  output: "standalone",
  env: {
    NEXT_PUBLIC_USE_DB: process.env.NEXT_PUBLIC_USE_DB ?? "",
  },
  redirects() {
    return [{ source: "/t", destination: "/today", permanent: false }];
  },
};

export default nextConfig;
