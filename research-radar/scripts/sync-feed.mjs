import { readFile, rename, writeFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";

const source = "https://research-radar-cn.leafycrayon2.chatgpt.site/api/opportunities";
const output = fileURLToPath(new URL("../data/opportunities.json", import.meta.url));
const response = await fetch(source, {
  headers: { Accept: "application/json" },
  redirect: "error",
  signal: AbortSignal.timeout(30000),
});
if (!response.ok || !response.headers.get("content-type")?.includes("application/json")) {
  throw new Error(`无法读取核验结果，HTTP ${response.status}`);
}

const { opportunities, latest } = await response.json();
if (!Array.isArray(opportunities) || !opportunities.length || !latest?.day || !Number.isFinite(Date.parse(latest.checkedAt)) || typeof latest.note !== "string") {
  throw new Error("来源没有返回完整岗位和核验日期");
}

const keys = new Set();
for (const row of opportunities) {
  if (!row.key || keys.has(row.key) || !row.institution || !row.title ||
      (row.profileFit && row.profileFit !== "unreviewed" && !row.matchNote) ||
      !Array.isArray(row.cities) || !Array.isArray(row.tags) ||
      !["remote", "onsite", "hybrid", "unknown"].includes(row.workMode)) {
    throw new Error("岗位字段缺失或标识重复");
  }
  for (const link of [row.source?.url, row.application].filter(Boolean)) {
    const url = new URL(link);
    if (url.protocol !== "https:" || url.username || url.password) {
      throw new Error("岗位包含无效来源链接");
    }
  }
  keys.add(row.key);
}

const snapshot = JSON.stringify({ opportunities, latest }, null, 2) + "\n";
let previous;
try {
  previous = await readFile(output, "utf8");
} catch (error) {
  if (error.code !== "ENOENT") throw error;
}
if (previous && Date.parse(JSON.parse(previous).latest.checkedAt) > Date.parse(latest.checkedAt)) {
  throw new Error("已保存的核验时间晚于来源，本次停止同步");
}
if (previous !== snapshot) {
  const temporary = output + "." + randomUUID() + ".tmp";
  await writeFile(temporary, snapshot);
  await rename(temporary, output);
}
console.log(`${latest.day} · ${opportunities.length} 条岗位 · ${previous === snapshot ? "已是最新" : "已同步"}`);
