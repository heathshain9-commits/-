import { z } from "zod";

export const trackNames = {
  design: "设计与体验",
  hci: "人机交互",
  ai: "人工智能",
} as const;
export const statusNames = {
  open: "招募入口可用",
  rolling: "长期招募",
  verify: "需确认名额",
  closed: "已结束",
} as const;
export const audienceNames = {
  undergraduate: "接受本科生",
  conditional: "在读可商议",
  internal: "仅限本校",
  graduate: "限硕博",
  unknown: "学历未注明",
} as const;
export const kindNames = {
  research: "科研实习",
  ra: "科研助理",
  lab: "课题组招募",
  applied: "研发与应用实习",
} as const;
export const workModeNames = {
  remote: "线上实习",
  onsite: "线下实习",
  hybrid: "混合办公",
  unknown: "方式待确认",
} as const;
export const fitNames = {
  strong: "优先投递",
  possible: "值得尝试",
  stretch: "有一定门槛",
  ineligible: "资格不符",
  unreviewed: "待评估",
} as const;

const short = z.string().trim().min(1).max(110);
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(value => {
  const parsed = new Date(value);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
});
const sourceUrl = z.string().url().max(600).refine(value => {
  const url = new URL(value);
  return url.protocol === "https:" && !url.username && !url.password;
}, "Use an HTTPS source or application link");

export const entrySchema = z.object({
  title: short,
  institution: short,
  cities: z.array(short).min(1).max(8),
  track: z.enum(["design", "hci", "ai"]),
  kind: z.enum(["research", "ra", "lab", "applied"]),
  audience: z.enum(["undergraduate", "conditional", "internal", "graduate", "unknown"]),
  status: z.enum(["open", "rolling", "verify", "closed"]),
  description: z.string().trim().min(1).max(320),
  eligibility: z.string().trim().min(1).max(240),
  tags: z.array(z.string().trim().min(1).max(24)).max(7),
  published: day.nullable(),
  deadline: day.nullable(),
  source: z.object({
    name: short,
    url: sourceUrl,
    type: z.enum(["official", "third-party"]),
  }),
  application: sourceUrl.nullable(),
  workMode: z.enum(["remote", "onsite", "hybrid", "unknown"]).default("unknown"),
  workModeEvidence: z.string().trim().min(1).max(180).optional(),
  profileFit: z.enum(["strong", "possible", "stretch", "ineligible", "unreviewed"]).default("unreviewed"),
  matchNote: z.string().trim().min(1).max(220).optional(),
}).strict().superRefine((entry, context) => {
  if (entry.workMode !== "unknown" && !entry.workModeEvidence) {
    context.addIssue({ code: "custom", path: ["workModeEvidence"], message: "A confirmed work mode requires source evidence." });
  }
  if (entry.profileFit !== "unreviewed" && !entry.matchNote) {
    context.addIssue({ code: "custom", path: ["matchNote"], message: "A fit assessment requires a reason." });
  }
});

export const refreshSchema = z.object({
  note: z.string().trim().min(1).max(240),
  jobs: z.array(entrySchema).max(35),
}).strict();

export type Entry = z.infer<typeof entrySchema>;
export type Opportunity = Entry & { key: string; firstSeen: string; checkedAt: string };
export type Feed = {
  opportunities: Opportunity[];
  latest: { day: string; checkedAt: string; note: string } | null;
};

export function shanghaiDay(value = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Shanghai" }).format(value);
}

export function statusOf(entry: Entry, today: string): Entry["status"] {
  return entry.deadline && entry.deadline < today ? "closed" : entry.status;
}

export function fitOf(entry: Entry): Entry["profileFit"] {
  return entry.audience === "graduate" || entry.audience === "internal" ? "ineligible" : entry.profileFit;
}

const fitRank = { strong: 4, possible: 3, stretch: 2, unreviewed: 1, ineligible: 0 };

export function compareFit(left: Entry, right: Entry) {
  return fitRank[fitOf(right)] - fitRank[fitOf(left)];
}

export function keyOf(entry: Entry) {
  const normalize = (value: string) => value.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
  return [entry.institution, entry.title].map(normalize).join(":");
}
