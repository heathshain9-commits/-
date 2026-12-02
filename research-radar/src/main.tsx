import { createRoot } from "react-dom/client";
import Radar from "./Radar";
import { entrySchema, keyOf, type Feed, type Opportunity } from "./model";

const root = createRoot(document.getElementById("radar")!);

function readRecord(row: Opportunity): Opportunity {
  const { key, firstSeen, checkedAt, ...candidate } = row;
  const entry = entrySchema.parse(candidate);
  if (key !== keyOf(entry) || typeof firstSeen !== "string" || typeof checkedAt !== "string") {
    throw new Error("岗位标识不完整");
  }
  return { ...entry, key, firstSeen, checkedAt };
}

async function loadRadar() {
  try {
    const response = await fetch("./data/opportunities.json", { cache: "no-cache" });
    if (!response.ok) throw new Error("读取岗位失败");
    const data: Feed = await response.json();
    if (!Array.isArray(data.opportunities) || typeof data.latest?.note !== "string" || typeof data.latest.day !== "string") {
      throw new Error("核验记录不完整");
    }
    const feed = { latest: data.latest, opportunities: data.opportunities.map(readRecord) };
    root.render(<Radar feed={feed} />);
  } catch {
    root.render(<main className="shell" role="alert">
      <h1>研习雷达</h1>
      <p>岗位数据暂时未能加载，请检查网络后重试。</p>
      <button className="detail-button" type="button" onClick={loadRadar}>重新加载</button>
    </main>);
  }
}

void loadRadar();
