import { useEffect, useMemo, useState } from "react";
import {
  ArrowDown, ArrowRight, ArrowUpRight, Bookmark, Building2, CalendarDays, ChevronDown,
  Clock3, ExternalLink, Globe2, GraduationCap, MapPin, Monitor, Radar as RadarIcon,
  RefreshCw, Search, SlidersHorizontal, X,
} from "lucide-react";
import {
  audienceNames, compareFit, fitNames, fitOf, kindNames, shanghaiDay, statusNames, statusOf, trackNames, workModeNames,
  type Feed, type Opportunity,
} from "./model";

const priorityCities = ["南京", "上海", "苏州", "杭州", "深圳", "北京", "天津"];
const localKey = "research-radar-saved-v1";
const tabs = [
  ["all", "全部方向"],
  ...Object.entries(trackNames),
] as const;
const trackLetters = { design: "UX", hci: "HCI", ai: "AI" };
const modes = Object.entries(workModeNames) as [Opportunity["workMode"], string][];
const dateOnly = (day: string) => day.replaceAll("-", ".");

function SelectFilter({ label, value, onChange, children }: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  children: React.ReactNode;
}) {
  return <label className="select-filter">
    <span>{label}</span>
    <select aria-label={label} value={value} onChange={event => onChange(event.target.value)}>
      {children}
    </select>
    <ChevronDown size={14} aria-hidden="true" />
  </label>;
}

function RadarArt() {
  return <div className="radar-art" aria-hidden="true">
    <div className="radar-orbit orbit-outer" />
    <div className="radar-orbit orbit-mid" />
    <div className="radar-orbit orbit-inner" />
    <div className="radar-cross radar-cross-v" />
    <div className="radar-cross radar-cross-h" />
    <div className="radar-sweep" />
    <div className="radar-beam" />
    <i className="radar-dot dot-center" />
    <i className="radar-dot dot-top" />
    <i className="radar-dot dot-bottom" />
    <i className="radar-dot dot-left" />
    <span className="radar-label label-hci">HCI</span>
    <span className="radar-label label-ux">UX</span>
    <span className="radar-label label-ai">AI</span>
  </div>;
}

function OpportunityCard({ job, saved, onSave, today }: {
  job: Opportunity; saved: boolean; onSave: () => void; today: string;
}) {
  const [expanded, setExpanded] = useState(false);
  const status = statusOf(job, today);
  const fit = fitOf(job);
  return <article className="job">
    <div className={`tile tile-${job.track}`} aria-hidden="true">{trackLetters[job.track]}</div>
    <div className="job-main">
      <div className="job-meta">
        <span className={`status status-${status}`}><i />{statusNames[status]}</span>
        <span>{kindNames[job.kind]}</span>
        <span className={`mode-badge mode-${job.workMode}`}>{workModeNames[job.workMode]}</span>
      </div>
      <h3>{job.title}</h3>
      <div className="institution">{job.institution}</div>
      <div className="job-facts">
        <span><MapPin size={14} />{job.workMode === "remote" ? "团队 · " : ""}{job.cities.join(" / ")}</span>
        <span><GraduationCap size={16} />{audienceNames[job.audience]}</span>
        {job.deadline && <span><CalendarDays size={14} />截止 {dateOnly(job.deadline)}</span>}
      </div>
      <p className="job-description">{job.description}</p>
      {job.matchNote && <div className="fit-summary">
        <strong className={`fit-tag fit-${fit}`}>{fitNames[fit]}</strong>
        <span>{job.matchNote}</span>
      </div>}
      <div className="tags">{job.tags.map(tag => <span key={tag}>{tag}</span>)}</div>
      {expanded && <div className="job-detail">
        <strong>申请要求</strong>
        <p>{job.eligibility}</p>
        {job.workModeEvidence && <p className="mode-evidence">办公方式 · {job.workModeEvidence}</p>}
        <small>{job.published ? `公告日期 ${dateOnly(job.published)}　·　` : ""}{job.deadline ? "" : "截止日期未公布　·　"}{job.source.type === "official" ? "一手来源" : "第三方来源"} <a href={job.source.url} target="_blank" rel="noreferrer">{job.source.name}</a></small>
      </div>}
    </div>
    <div className="job-actions">
      <button className={`icon-button ${saved ? "is-saved" : ""}`} onClick={onSave} aria-pressed={saved} aria-label={saved ? "取消收藏" : "收藏岗位"} title={saved ? "取消收藏" : "收藏岗位"}><Bookmark size={19} fill={saved ? "currentColor" : "none"} /></button>
      <div className="job-links">
        <button className="detail-button" type="button" onClick={() => setExpanded(!expanded)} aria-expanded={expanded}>{expanded ? "收起要求" : "申请要求"}<ChevronDown className={expanded ? "rotate" : ""} size={14} /></button>
        <a className="original" href={status === "closed" ? job.source.url : job.application || job.source.url} target="_blank" rel="noreferrer">
          {status === "closed" || !job.application ? "查看来源" : "投递入口"} <ArrowUpRight size={15} />
        </a>
      </div>
    </div>
  </article>;
}

export default function Radar({ feed }: { feed: Feed }) {
  const [query, setQuery] = useState("");
  const [mode, setMode] = useState<Opportunity["workMode"] | "all">("remote");
  const [track, setTrack] = useState("all");
  const [city, setCity] = useState("all");
  const [audience, setAudience] = useState("all");
  const [kind, setKind] = useState("all");
  const [status, setStatus] = useState("current");
  const [sort, setSort] = useState("fit");
  const [savedOnly, setSavedOnly] = useState(false);
  const [saved, setSaved] = useState<string[]>([]);
  const today = shanghaiDay();
  const todayLabel = feed.latest?.day;

  useEffect(() => {
    try {
      const data = JSON.parse(localStorage.getItem(localKey) ?? "[]");
      if (Array.isArray(data)) setSaved(data.filter(key => typeof key === "string"));
    } catch {}
  }, []);

  const bookmarked = new Set(saved);
  function toggleSave(key: string) {
    const next = bookmarked.has(key) ? saved.filter(item => item !== key) : [...saved, key];
    setSaved(next);
    try { localStorage.setItem(localKey, JSON.stringify(next)); } catch {}
  }

  function reset() {
    setQuery(""); setTrack("all"); setCity("all"); setAudience("all"); setKind("all"); setStatus("current");
  }
  function showAllOpportunities() {
    reset(); setMode("remote"); setSavedOnly(false); setSort("fit");
  }
  function chooseMode(value: Opportunity["workMode"] | "all") {
    setMode(value);
    setCity("all");
  }

  const opportunities = feed.opportunities;
  const inMode = opportunities.filter(job => mode === "all" || job.workMode === mode);
  const cities = [...new Set(inMode.flatMap(job => job.cities))].sort((left, right) => {
    const index = (value: string) => priorityCities.includes(value) ? priorityCities.indexOf(value) : priorityCities.length;
    return index(left) - index(right) || left.localeCompare(right, "zh-CN");
  });
  const current = opportunities.filter(job => statusOf(job, today) !== "closed");
  const modeCounts = Object.fromEntries(modes.map(([id]) => [id, current.filter(job => job.workMode === id).length]));
  const visible = useMemo(() => {
    const words = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
    const weight = (job: Opportunity) => {
      let score = job.track === "hci" ? 24 : job.track === "design" ? 21 : 8;
      if (job.track === "hci" && job.kind === "lab") score += 8;
      if (job.kind === "ra") score += 7;
      if (job.source.type === "official") score += 4;
      if (job.workMode !== "remote" && job.cities.some(name => ["南京", "上海", "苏州", "杭州"].includes(name))) score += 4;
      if (job.audience === "undergraduate") score += 4;
      if (job.status === "open" || job.status === "rolling") score += 2;
      return score;
    };
    const recent = (left: Opportunity, right: Opportunity) => (right.published || right.firstSeen).localeCompare(left.published || left.firstSeen);
    return opportunities.filter(job => {
      const jobStatus = statusOf(job, today);
      const terms = [job.title, job.institution, ...job.cities, workModeNames[job.workMode], trackNames[job.track], trackLetters[job.track], job.description, job.eligibility, ...job.tags].join(" ").toLowerCase();
      return (!savedOnly || saved.includes(job.key))
        && (mode === "all" || job.workMode === mode)
        && (track === "all" || job.track === track)
        && (city === "all" || job.cities.includes(city))
        && (audience === "all" || job.audience === audience || (audience === "undergraduate" && job.audience === "conditional"))
        && (kind === "all" || job.kind === kind)
        && (status === "all" || (status === "current" ? jobStatus !== "closed" : jobStatus === status))
        && words.every(word => terms.includes(word));
    }).sort((left, right) => sort === "recent" ? recent(left, right) :
      sort === "deadline" ? (left.deadline ?? "9999").localeCompare(right.deadline ?? "9999") || recent(left, right) :
      Number(statusOf(left, today) === "closed") - Number(statusOf(right, today) === "closed")
        || compareFit(left, right) || weight(right) - weight(left) || recent(left, right));
  }, [opportunities, mode, query, track, city, audience, kind, status, sort, savedOnly, saved, today]);

  return <>
    <header className="topbar">
      <div className="topbar-inner">
        <a className="brand" href="#" aria-label="研习雷达首页" onClick={showAllOpportunities}>
          <span className="brand-icon"><RadarIcon size={23} /></span><strong>研习雷达</strong>
        </a>
        <nav className="nav">
          <a href="#opportunities" className={!savedOnly ? "nav-active" : ""} onClick={showAllOpportunities}>机会库</a>
          <a href="#opportunities" className={savedOnly ? "nav-active" : ""} onClick={() => { reset(); setMode("all"); setStatus("all"); setSavedOnly(true); }}><Bookmark size={16} />我的收藏 {saved.length > 0 && <span>{saved.length}</span>}</a>
        </nav>
        <div className="nav-region"><Globe2 size={16} /> 中国境内</div>
      </div>
    </header>
    <main className="shell">
      <section className="hero">
        <div className="hero-content">
          <div className="hero-kicker"><span /> 国内科研机会</div>
          <h1>国内科研实习<br />机会雷达<span>。</span></h1>
          <p>追踪国内交互设计、人机交互与人工智能方向的实习。<br className="desktop-break" />按办公方式查找，优先查看与你简历匹配的岗位。</p>
          <a href="#opportunities" className="hero-button" onClick={showAllOpportunities}>看线上机会 <ArrowDown size={17} /></a>
        </div>
        <RadarArt />
      </section>

      <section className="metrics" aria-label="机会库概况">
        <a className="metric metric-link" href="#opportunities" onClick={showAllOpportunities}><span className="metric-icon"><Monitor size={20} /></span><div><strong>{modeCounts.remote}</strong><span>线上 · 未标记结束</span></div></a>
        <a className="metric metric-link" href="#opportunities" onClick={() => { showAllOpportunities(); chooseMode("onsite"); }}><span className="metric-icon"><Building2 size={21} /></span><div><strong>{modeCounts.onsite}</strong><span>线下 · 未标记结束</span></div></a>
        <div className="metric"><span className="metric-icon"><RefreshCw size={18} /></span><div><strong className="metric-date">{todayLabel ? dateOnly(todayLabel) : "—"}</strong><span>最近核验 · 北京时间</span></div></div>
      </section>

      <section className="content-grid" id="opportunities">
        <div className="workspace">
          <div className="section-heading">
            <div><h2>{savedOnly ? "我的收藏" : "实习机会"}</h2><p>{savedOnly ? "收藏保存在当前浏览器，可随时回看。" : "线上和线下分开查看，按简历匹配度排序。"}</p></div>
          </div>
          <div className="modes" aria-label="办公方式">
            {savedOnly && <button type="button" aria-pressed={mode === "all"} onClick={() => chooseMode("all")}>全部方式</button>}
            {modes.map(([id, label]) => <button key={id} type="button" aria-pressed={mode === id} onClick={() => chooseMode(id)}>
              {label}{!savedOnly && <span>{modeCounts[id]}</span>}
            </button>)}
          </div>
          <div className="tracks" aria-label="研究方向">
            {tabs.map(([id, name]) => <button key={id} type="button" onClick={() => setTrack(id)} aria-pressed={track === id}>{name}</button>)}
          </div>
          <form className="search" role="search" onSubmit={event => event.preventDefault()}>
            <Search size={20} />
            <input value={query} onChange={event => setQuery(event.target.value)} aria-label="搜索机会" placeholder="搜索岗位、机构或关键词，如 AI Agent" />
            {query && <button type="button" className="clear-query" aria-label="清空搜索" onClick={() => setQuery("")}><X size={17} /></button>}
          </form>
          <div className="filters">
            <SlidersHorizontal size={17} aria-hidden="true" />
            <SelectFilter label="城市" value={city} onChange={setCity}><option value="all">全部</option>{cities.map(name => <option key={name}>{name}</option>)}</SelectFilter>
            <SelectFilter label="学历" value={audience} onChange={setAudience}><option value="all">全部</option><option value="undergraduate">本科可申／可商议</option><option value="graduate">限硕博</option><option value="internal">仅限本校</option><option value="unknown">未注明</option></SelectFilter>
            <SelectFilter label="类型" value={kind} onChange={setKind}><option value="all">全部</option>{Object.entries(kindNames).map(([id, name]) => <option key={id} value={id}>{name}</option>)}</SelectFilter>
            <SelectFilter label="状态" value={status} onChange={setStatus}><option value="current">未结束</option><option value="all">全部状态</option>{Object.entries(statusNames).map(([id, name]) => <option key={id} value={id}>{name}</option>)}</SelectFilter>
          </div>
          <div className="results-bar"><span aria-live="polite">共 <b>{visible.length}</b> 条机会</span><SelectFilter label="排序" value={sort} onChange={setSort}><option value="fit">简历匹配</option><option value="recent">发布时间</option><option value="deadline">截止日期</option></SelectFilter></div>
          <div className="jobs">
            {visible.map(job => <OpportunityCard key={job.key} job={job} today={today} saved={bookmarked.has(job.key)} onSave={() => toggleSave(job.key)} />)}
            {!visible.length && <div className="empty"><Search size={23} /><h3>{savedOnly && !saved.length ? "还没有收藏" : "没有符合条件的机会"}</h3><p>{savedOnly && !saved.length ? "在岗位卡片上点击书签，即可加入收藏。" : "可以清除筛选，或切换办公方式。"}</p><button onClick={() => { if (savedOnly && !saved.length) showAllOpportunities(); else { reset(); if (savedOnly) setStatus("all"); } }}>重置筛选 <ArrowRight size={16} /></button></div>}
          </div>
        </div>
        <aside className="aside">
          {cities.length > 0 && <div className="side-card">
            <div className="side-title"><MapPin size={18} /><h2>{mode === "remote" ? "团队所在城市" : "按城市找"}</h2></div>
            <div className="city-list">
              {cities.map(name => <button key={name} type="button" aria-pressed={city === name} onClick={() => setCity(city === name ? "all" : name)}>
                <span>{name}</span><span>{inMode.filter(job => statusOf(job, today) !== "closed" && job.cities.includes(name)).length}</span>
              </button>)}
            </div>
          </div>}
          <div className="side-card update-card">
            <div className="side-title"><Clock3 size={18} /><h2>更新记录</h2></div>
            <strong>{todayLabel ? dateOnly(todayLabel) : "等待首次核验"}</strong>
            <p>{feed.latest?.note}</p>
          </div>
          <div className="side-card source-card">
            <div className="side-title"><ExternalLink size={17} /><h2>投递优先级</h2></div>
            <p>参考艺术与科技本科背景、交互原型、用户研究和 AI 辅助网页原型。学历、到岗和必备技能会影响排序。</p>
            <p>“需确认名额”表示已找到招募公告，但当前名额未确认。时间和资格以来源页面为准。</p>
          </div>
        </aside>
      </section>
      <footer><span>研习雷达</span><span>交互设计 / HCI / AI · 中国境内</span></footer>
    </main>
  </>;
}
