"use client";

import { useEffect, useState } from "react";
import {
  ArrowLeft, ArrowRight, ArrowUpRight, AlertTriangle, CheckCircle2,
  ChevronDown, Eye, Loader2, MessageCircle, Plus, ShieldCheck, Sparkles,
  Sun, TrendingUp, Wallet, Users,
} from "lucide-react";
import type { CampaignPlan, PredictionRange, Creator } from "@/types/campaign";
import type { CampaignGoal } from "@/lib/goal-schema";
import { parseBudget } from "@/lib/budget";
import "./campaign.css";
import {
  Compass,
  // Keep all your other existing imports
} from "lucide-react";

const SAMPLE_GOAL = "Launch a sunscreen for college students in India with a budget of ₹10 lakh.";
const NO_BUDGET_GOAL = "Launch a sunscreen for college students in India.";
const COLORS = ["#285a46", "#79a58b", "#c67c5d", "#b6a56b", "#6c8990"];

type ExtractedGoal = CampaignGoal & { budget_inr: number | null };
type GoalResponse = {
  status: "ready" | "clarification_required";
  goal: ExtractedGoal;
  question?: string;
  source?: string;
  notice?: string;
};
type ReviewMessage = { question: string; answer: string[] };

const money = (value: number) => new Intl.NumberFormat("en-IN", {
  style: "currency", currency: "INR", maximumFractionDigits: 0,
}).format(value);
const number = (value: number) => value.toLocaleString("en-IN");

function PredictionBar({ prediction, dark = false }: { prediction: PredictionRange; dark?: boolean }) {
  const position = prediction.p90 > prediction.p10
    ? Math.max(0, Math.min(100, (prediction.p50 - prediction.p10) / (prediction.p90 - prediction.p10) * 100))
    : 50;
  return (
    <div className={"cc-range" + (dark ? " cc-range-dark" : "")}>
      <div className="cc-range-labels">
        <div><span>Downside · P10</span><strong>{number(prediction.p10)}</strong></div>
        <div><span>Median · P50</span><strong>{number(prediction.p50)}</strong></div>
        <div><span>Upside · P90</span><strong>{number(prediction.p90)}</strong></div>
      </div>
      <div className="cc-range-track" role="img" aria-label={`P10 ${number(prediction.p10)}, P50 ${number(prediction.p50)}, P90 ${number(prediction.p90)}`}>
        <span style={{ left: position + "%" }} />
      </div>
    </div>
  );
}

function Risk({ level }: { level: string }) {
  return <span className={`cc-pill cc-risk-${level}`}><i />{level} risk</span>;
}

function GoalDetails({ result }: { result: GoalResponse }) {
  const g = result.goal;
  const details = [
    ["Product", g.product], ["Audience", g.target_audience], ["Location", g.geography],
    ["Budget", g.budget_inr === null ? "Not specified" : money(g.budget_inr)], ["Objective", g.objective],
  ];
  return (
    <>
      <dl className="cc-details">
        {details.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value || "Not specified"}</dd></div>)}
      </dl>
      {!!g.preferred_topics?.length && <div className="cc-topics"><span>Suggested topics</span><div>{g.preferred_topics.map((topic, i) => <span key={i} className="cc-pill">{topic}</span>)}</div></div>}
      {!!g.avoid_topics?.length && <div className="cc-topics"><span>Topics to avoid</span><div>{g.avoid_topics.map((topic, i) => <span key={i} className="cc-pill cc-risk-medium">{topic}</span>)}</div></div>}
    </>
  );
}

function CreatorCard({ creator, index, open, onToggle }: { creator: Creator; index: number; open: boolean; onToggle: () => void }) {
  return (
    <article className="cc-creator cc-card">
      <div className="cc-creator-top">
        <div className="cc-creator-id">
          <div className="cc-avatar" style={{ background: COLORS[index % COLORS.length] }}><Users size={20} /></div>
          <div><h4>{creator.creator_id}</h4><p>{creator.platform} · {creator.posts} {creator.posts === 1 ? "post" : "posts"}</p></div>
        </div>
        <div className="cc-creator-cost"><strong>{money(creator.allocated_budget)}</strong><span>{money(creator.cost_per_post)} / post</span></div>
      </div>
      <div className="cc-pills"><Risk level={creator.risk_level} /><span className="cc-pill">Brand fit: {creator.brand_fit}</span></div>
      <PredictionBar prediction={creator.expected_views} />
      <button className="cc-disclosure" type="button" onClick={onToggle} aria-expanded={open} aria-controls={`reason-${creator.creator_id}`}>
        Why this creator? <ChevronDown size={17} className={open ? "cc-rotated" : ""} />
      </button>
      {open && <div className="cc-reason" id={`reason-${creator.creator_id}`}>
        <p>{creator.reason}</p>
        {creator.flags.map((flag, i) => <p key={i} className="cc-flag"><AlertTriangle size={14} />{flag}</p>)}
      </div>}
    </article>
  );
}

function BudgetCard({ plan }: { plan: CampaignPlan }) {
  const s = plan.campaign_summary;
  const pct = s.total_budget > 0 ? Math.max(0, Math.min(100, s.allocated_budget / s.total_budget * 100)) : 0;
  return (
    <section className="cc-card cc-budget">
      <div className="cc-card-title"><Wallet size={20} /><h3>Where your budget goes</h3></div>
      <div className="cc-budget-main"><strong>{money(s.allocated_budget)}</strong><span>of {money(s.total_budget)}</span></div>
      <div className="cc-budget-track" role="img" aria-label={`${pct.toFixed(0)} percent of budget allocated`}>
        {plan.creators.map((creator, i) => <span key={creator.creator_id} style={{ background: COLORS[i % COLORS.length], width: (s.total_budget > 0 ? Math.max(0, creator.allocated_budget / s.total_budget * 100) : 0) + "%" }} />)}
      </div>
      <div className="cc-budget-legend">
        {plan.creators.map((creator, i) => <div key={creator.creator_id}><span><i style={{ background: COLORS[i % COLORS.length] }} />{creator.creator_id}</span><strong>{money(creator.allocated_budget)}</strong></div>)}
        <div><span><i className="cc-reserve-dot" />Unallocated</span><strong>{money(s.remaining_budget)}</strong></div>
      </div>
    </section>
  );
}

function AgentCards({ plan }: { plan: CampaignPlan }) {
  const { trend_scout: scout, campaign_auditor: auditor } = plan.agent_insights;
  return (
    <div className="cc-agent-grid">
      <section className="cc-card cc-agent">
        <div className="cc-card-title"><span className="cc-agent-icon"><TrendingUp size={20} /></span><h3>Trend Scout</h3></div>
        <strong className="cc-agent-value">{scout.trend}</strong><p>{scout.reason}</p>
        <small>{scout.data_label}</small>
      </section>
      <section className="cc-card cc-agent">
        <div className="cc-card-title"><span className="cc-agent-icon cc-agent-icon-warm"><ShieldCheck size={20} /></span><h3>Campaign Auditor</h3></div>
        <Risk level={auditor.overall_risk} />
        {auditor.warnings.length === 0 && <p>No warnings are listed in this sample.</p>}
        {auditor.warnings.map((warning, i) => <div className="cc-warning" key={i}><strong>{warning.creator_id} · {warning.severity}</strong><p>{warning.message}</p></div>)}
        <small>{auditor.data_label}</small>
      </section>
    </div>
  );
}

function StrategyCards({ plan }: { plan: CampaignPlan }) {
  const s = plan.campaign_summary;
  const alternatives = [
    { strategy: plan.strategy, allocated_budget: s.allocated_budget, remaining_budget: s.remaining_budget,
      expected_views: s.expected_views, risk_level: plan.agent_insights.campaign_auditor.overall_risk,
      description: "Current recommended sample plan." },
    ...plan.alternatives,
  ];
  const order = ["safe", "balanced", "bold"];
  alternatives.sort((a, b) => order.indexOf(a.strategy) - order.indexOf(b.strategy));
  return (
    <section id="strategies" className="cc-section">
      <div className="cc-section-heading"><h3>Different ways to spend</h3><p>Compare simulated strategy summaries. Full alternative allocations are not available yet.</p></div>
      <div className="cc-strategies">
        {alternatives.map((a) => <article key={a.strategy} className={"cc-card cc-strategy" + (a.strategy === plan.strategy ? " cc-strategy-active" : "")}>
          <div className="cc-strategy-heading"><h4>{a.strategy}</h4>{a.strategy === plan.strategy && <span className="cc-pill cc-selected"><CheckCircle2 size={13} /> Current</span>}</div>
          <p>{a.description}</p><strong className="cc-strategy-number">{number(a.expected_views.p50)}</strong><small>Median predicted views</small>
          <PredictionBar prediction={a.expected_views} />
          <dl><div><dt>Spend</dt><dd>{money(a.allocated_budget)}</dd></div><div><dt>Remaining</dt><dd>{money(a.remaining_budget)}</dd></div></dl>
          <Risk level={a.risk_level} />
        </article>)}
      </div>
    </section>
  );
}

export default function Home() {
  const [goal, setGoal] = useState("");
  const [plan, setPlan] = useState<CampaignPlan | null>(null);
  const [landingSample, setLandingSample] = useState<CampaignPlan | null>(null);
  const [goalResult, setGoalResult] = useState<GoalResponse | null>(null);
  const [clarificationAnswer, setClarificationAnswer] = useState("");
  const [loading, setLoading] = useState(false);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [error, setError] = useState("");
  const [expanded, setExpanded] = useState<string[]>([]);
  const [approved, setApproved] = useState(false);
  const [reviews, setReviews] = useState<ReviewMessage[]>([]);
  const busy = loading || previewLoading;

  // The home-page preview reads the same fixed fixture as the plan screen.
  // No goal or AI request is made until the user submits the form.
  useEffect(() => {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 10000);
    async function readSample() {
      try {
        const response = await fetch("/api/plan", { cache: "no-store", signal: controller.signal });
        if (!response.ok) return;
        const sample: CampaignPlan = await response.json();
        if (sample?.campaign_summary?.expected_views && sample.dataset_info &&
            Array.isArray(sample.creators) && sample.agent_insights?.campaign_auditor &&
            !controller.signal.aborted) setLandingSample(sample);
      } catch {
        // Preview is optional; the actual campaign form remains usable.
      } finally {
        window.clearTimeout(timeout);
      }
    }
    void readSample();
    return () => { window.clearTimeout(timeout); controller.abort(); };
  }, []);

  function updateGoal(value: string) {
    setGoal(value); setGoalResult(null); setClarificationAnswer(""); setError("");
  }

  async function generatePlan() {
    if (!goal.trim() || busy) return;
    setLoading(true); setError(""); setGoalResult(null); setClarificationAnswer("");
    try {
      const response = await fetch("/api/goal", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ goal: goal.trim() }), signal: AbortSignal.timeout(15000),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to understand campaign.");
      if (!data.goal || !["ready", "clarification_required"].includes(data.status)) throw new Error("Unexpected goal response. Please try again.");
      setGoalResult(data as GoalResponse);
    } catch (err) {
      setError(err instanceof Error && (err.name === "TimeoutError" || err.name === "AbortError")
        ? "Goal understanding took too long. Please try again."
        : err instanceof Error ? err.message : "Something went wrong.");
    } finally { setLoading(false); }
  }

  function submitClarification() {
    if (busy || goalResult?.status !== "clarification_required") return;
    const budget = parseBudget(clarificationAnswer);
    if (budget === null) { setError("Please enter a valid INR budget, such as ₹10 lakh or 600000."); return; }
    setError("");
    setGoalResult({ ...goalResult, status: "ready", question: undefined,
      goal: { ...goalResult.goal, budget_text: clarificationAnswer.trim(), budget_inr: budget } });
    setClarificationAnswer("");
  }

  async function previewPlan() {
    if (busy || goalResult?.status !== "ready") return;
    setPreviewLoading(true); setError("");
    try {
      const response = await fetch("/api/plan", { cache: "no-store", signal: AbortSignal.timeout(15000) });
      if (!response.ok) throw new Error("Unable to load the sample plan.");
      const data: CampaignPlan = await response.json();
      if (!data?.campaign_summary || !Array.isArray(data.creators) || !data.agent_insights || !data.dataset_info || !Array.isArray(data.alternatives) || !Array.isArray(data.tradeoffs)) throw new Error("Unexpected sample plan format.");
      setPlan(data); setApproved(false); setExpanded([]); setReviews([]);
      window.scrollTo({ top: 0, behavior: "instant" });
    } catch (err) { setError(err instanceof Error ? err.message : "Something went wrong."); }
    finally { setPreviewLoading(false); }
  }

  function toggleCreator(id: string) {
    setExpanded(previous => previous.includes(id) ? previous.filter(item => item !== id) : [...previous, id]);
  }

  function backToGoal() {
    setPlan(null); setApproved(false); setExpanded([]); setReviews([]); setError("");
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function resetCampaign() {
    backToGoal(); setGoal(""); setGoalResult(null); setClarificationAnswer("");
  }

  function review(kind: "creators" | "budget" | "risk") {
    if (!plan) return;
    const s = plan.campaign_summary;
    const audit = plan.agent_insights.campaign_auditor;
    const message: ReviewMessage = kind === "creators"
      ? { question: "Why these creators?", answer: plan.creators.map(c => `${c.creator_id}: ${c.reason}`) }
      : kind === "budget"
        ? { question: "Where does the budget go?", answer: [`${money(s.allocated_budget)} is allocated and ${money(s.remaining_budget)} remains unallocated in the sample plan.`, ...plan.tradeoffs] }
        : { question: "What are the risks?", answer: [`The sample auditor reports ${audit.overall_risk} overall risk.`, ...audit.warnings.map(w => `${w.creator_id}: ${w.message}`)] };
    setReviews(previous => [...previous, message]);
  }

  const summary = plan?.campaign_summary;
  return (
    <main className="cc">
      <header className={"cc-header" + (!plan ? " cc-header-home" : "")}>
        <button type="button" disabled={busy} className="cc-brand" onClick={resetCampaign} aria-label="Campaign Copilot — start a new campaign">
          <span className="cc-logo"><Compass size={28} strokeWidth={1.7} /></span>
          <span><strong>campaign<span>.</span></strong><small>copilot</small></span>
        </button>
        <div className="cc-header-actions">
          {!plan && <>
            <a className="cc-home-nav" href="#campaign-goal">Campaign planner</a>
            <a className="cc-home-nav" href="#sample-preview">Sample plan</a>
            <a className="cc-button cc-button-primary" href="#campaign-goal">Get started <ArrowUpRight size={16} /></a>
          </>}
          {plan && <>
            <button type="button" className="cc-button cc-button-quiet" onClick={backToGoal}><ArrowLeft size={16} /> Edit goal</button>
            <button type="button" className="cc-button cc-button-outline" onClick={resetCampaign}><Plus size={17} /> New campaign</button>
            <button type="button" className="cc-button cc-button-primary" disabled={approved} onClick={() => setApproved(true)}><CheckCircle2 size={17} /> {approved ? "Sample approved" : "Approve sample"}</button>
          </>}
        </div>
      </header>

      {!plan && <div className="cc-landing">
        <section className="cc-hero cc-home-hero">
          <div className="cc-hero-copy">
            <h1>Better campaigns.<br /> <em>Smarter spending.</em></h1>
            <p>Find creators that fit your brand, see what your budget can achieve, and plan your next campaign with confidence.</p>
            <a href="#campaign-goal" className="cc-button cc-button-primary cc-home-cta">Plan my campaign <ArrowRight size={18} /></a>
            <div className="cc-hero-points"><span><Users size={16} /> Creator fit</span><span><Eye size={16} /> Predicted reach</span><span><ShieldCheck size={16} /> Risk awareness</span></div>
          </div>
          <div className="cc-home-stage">
            <div className="cc-home-window">
              <div className="cc-window-bar">
                <span><span className="cc-window-logo"><Compass size={19} strokeWidth={1.8} /></span><strong>Campaign Copilot</strong></span>
                <span className="cc-mode"><i /> Prototype mode</span>
              </div>
              <div className="cc-window-grid">
          <div id="campaign-goal" className="cc-start cc-card">
            <div className="cc-start-title"><div className="cc-spark"><Sparkles size={23} /></div><div><h2>Let&apos;s plan your campaign.</h2><p>Tell me your goal in your own words.</p></div></div>
            <form onSubmit={event => { event.preventDefault(); void generatePlan(); }}>
              <label htmlFor="goal" className="cc-label">Campaign goal</label>
              <textarea id="goal" value={goal} disabled={busy} maxLength={4000} onChange={event => updateGoal(event.target.value)} placeholder="I'm launching a sunscreen for college students in India..." />
              <div className="cc-compose-footer"><span>Include a budget if you have one.</span><button type="submit" className="cc-button cc-button-primary" disabled={busy || !goal.trim()}>{loading ? <><Loader2 size={17} className="cc-spin" /> Understanding…</> : <>Build my campaign <ArrowRight size={17} /></>}</button></div>
            </form>
            <div className="cc-examples">
              <p>Try an example</p>
              <button type="button" disabled={busy} onClick={() => updateGoal(SAMPLE_GOAL)}><span className="cc-example-icon"><Sun size={19} /></span><span><strong>Launch a sunscreen</strong><small>College students · ₹10 lakh</small></span><ArrowUpRight size={16} /></button>
              <button type="button" disabled={busy} onClick={() => updateGoal(NO_BUDGET_GOAL)}><span className="cc-example-icon cc-example-warm"><Wallet size={19} /></span><span><strong>Start without a budget</strong><small>Let the copilot ask you first</small></span><ArrowUpRight size={16} /></button>
            </div>
            <p className="cc-small">Goal understanding uses AI with a rule-based fallback. The planner currently serves a fixed simulated example.</p>
            {goalResult && (goalResult.source === "rule_based" || goalResult.notice) && <div className="cc-notice" role="status"><AlertTriangle size={17} /><span><strong>Rule-based mode</strong><br />{goalResult.notice || "AI goal understanding is unavailable. A local parser was used; some details may be missing."}</span></div>}
            {goalResult?.status === "clarification_required" && <section className="cc-result">
              <h3><MessageCircle size={19} /> One quick question</h3>
              <p>{goalResult.question || "What is your total campaign budget in INR?"}</p>
              <form className="cc-clarification" onSubmit={event => { event.preventDefault(); submitClarification(); }}>
                <input aria-label="Campaign budget" value={clarificationAnswer} disabled={busy} onChange={event => { setClarificationAnswer(event.target.value); setError(""); }} placeholder="e.g. ₹10 lakh" />
                <button className="cc-button cc-button-primary" disabled={busy || !clarificationAnswer.trim()} type="submit">Continue <ArrowRight size={16} /></button>
              </form>
            </section>}
            {goalResult?.status === "ready" && <section className="cc-result">
              <h3><CheckCircle2 size={19} /> Here&apos;s what I understood</h3>
              <GoalDetails result={goalResult} />
              <p className="cc-notice-text">The live planner is not connected. The preview below is a fixed ₹10 lakh sunscreen campaign, not a plan recalculated for your goal.</p>
              <button type="button" onClick={() => void previewPlan()} className="cc-button cc-button-primary cc-full" disabled={busy}>{previewLoading ? <><Loader2 size={17} className="cc-spin" /> Loading sample…</> : <>Preview sample plan <ArrowRight size={17} /></>}</button>
            </section>}
            {error && <p className="cc-error" role="alert">{error}</p>}
          </div>
          <section className="cc-home-preview" id="sample-preview" aria-label="Sample plan preview">
            <div className="cc-preview-head"><div><h2>See the bigger picture.</h2><p>Preview of a fixed sample campaign</p></div><span className="cc-pill cc-risk-medium">SIMULATED</span></div>
            {landingSample ? <>
              <div className="cc-preview-impact">
                <div><Eye size={17} /><span>Predicted median reach (views)</span></div>
                <strong>{number(landingSample.campaign_summary.expected_views.p50)}</strong>
                <PredictionBar prediction={landingSample.campaign_summary.expected_views} dark />
              </div>
              <div className="cc-preview-metrics">
                <div><span>Budget allocated</span><strong>{money(landingSample.campaign_summary.allocated_budget)}</strong></div>
                <div><span>Selected creators</span><strong>{landingSample.campaign_summary.creator_count}</strong></div>
              </div>
              <div className="cc-preview-creators">
                <div className="cc-preview-subtitle"><h3>Recommended creators</h3><span>{landingSample.campaign_summary.total_posts} posts</span></div>
                {landingSample.creators.slice(0, 3).map((creator, index) => <div className="cc-preview-creator" key={creator.creator_id}>
                  <span className="cc-preview-avatar" style={{ background: COLORS[index % COLORS.length] }}><Users size={15} /></span>
                  <div><strong>{creator.creator_id}</strong><small>{creator.platform}</small></div>
                  <Risk level={creator.risk_level} /><strong>{money(creator.allocated_budget)}</strong>
                </div>)}
              </div>
              <p className="cc-preview-note">Fixed example only, not predictions personalised to your campaign.</p>
            </> : <div className="cc-preview-unavailable">
              <p>Once a sample plan is available, you&apos;ll be able to see its budget, predicted views and creator recommendations here.</p>
              <div><Eye size={19} /><span>Downside, median and upside estimates</span></div>
              <div><Wallet size={19} /><span>Allocation and remaining budget</span></div>
              <div><ShieldCheck size={19} /><span>Creator risks and campaign trade-offs</span></div>
            </div>}
          </section>
              </div>
            </div>
          </div>
        </section>
        <footer className="cc-landing-footer"><span>Campaign Copilot · Spend It Right</span><span>Estimates, not guarantees.</span></footer>
      </div>}

      {plan && summary && <div className="cc-workspace">
        <aside className="cc-sidebar cc-card" aria-label="Campaign review">
          <div className="cc-sidebar-head"><span className="cc-agent-icon"><MessageCircle size={21} /></span><div><h2>Your copilot</h2><p>Campaign review</p></div></div>
          <div className="cc-sidebar-scroll">
            <span className="cc-chat-label">You · requested goal</span><div className="cc-user-message">{goal}</div>
            {goalResult && <details className="cc-brief"><summary>Extracted campaign brief <ChevronDown size={15} /></summary><GoalDetails result={goalResult} /></details>}
            {goalResult?.source === "rule_based" && <p className="cc-small">Goal interpreted with the rule-based fallback.</p>}
            <div className="cc-assistant-message"><span className="cc-chat-label"><Sparkles size={15} /> Copilot</span><p>Here is our team&apos;s simulated example. It includes {summary.creator_count} creators, {summary.total_posts} posts and {money(summary.remaining_budget)} unallocated. It has not been recalculated for your goal.</p></div>
            <div className="cc-review-prompts">
              <button type="button" onClick={() => review("creators")}>Why these creators? <ArrowRight size={14} /></button>
              <button type="button" onClick={() => review("budget")}>Where does the budget go? <ArrowRight size={14} /></button>
              <button type="button" onClick={() => review("risk")}>What are the risks? <ArrowRight size={14} /></button>
            </div>
            <div className="cc-review-history" aria-live="polite">
              {reviews.map((r, i) => <div key={i}><div className="cc-user-message">{r.question}</div><div className="cc-assistant-message"><span className="cc-chat-label"><Sparkles size={15} /> From the sample plan</span>{r.answer.map((a, j) => <p key={j}>{a}</p>)}</div></div>)}
            </div>
          </div>
          <div className="cc-sidebar-footer">Read-only plan review. Budget changes, exclusions and free-form conversation will become available after planner integration.</div>
        </aside>

        <div className="cc-plan">
          <div className="cc-plan-heading">
            <div><span className="cc-eyebrow">{plan.campaign_id} · {plan.strategy} strategy</span><h1>Sample campaign plan<span>.</span></h1><p>{SAMPLE_GOAL}</p></div>
            <span className="cc-pill cc-risk-medium"><AlertTriangle size={14} /> {plan.dataset_info.label}</span>
          </div>
          <div className="cc-notice"><AlertTriangle size={19} /><div><strong>Fixed simulated example</strong><p>{plan.dataset_info.note} This is not personalised to your requested goal.</p></div></div>
          {approved && <div className="cc-approved" role="status"><CheckCircle2 size={20} /> Sample plan approved. No actual spending takes place.</div>}
          <div className="cc-metric-layout">
            <section className="cc-impact">
              <div className="cc-impact-label"><Eye size={20} /> Expected median views</div>
              <strong className="cc-impact-number">{number(summary.expected_views.p50)}</strong>
              <PredictionBar prediction={summary.expected_views} dark />
              <p>Predicted percentiles, not guaranteed outcomes.</p>
            </section>
            <div className="cc-metric-stack">
              <div className="cc-card cc-metric"><Wallet size={19} /><span>Total budget</span><strong>{money(summary.total_budget)}</strong></div>
              <div className="cc-card cc-metric"><Wallet size={19} /><span>Allocated budget</span><strong>{money(summary.allocated_budget)}</strong></div>
              <div className="cc-card cc-metric"><Users size={19} /><span>Selected creators</span><strong>{summary.creator_count}<small> · {summary.total_posts} posts</small></strong></div>
            </div>
          </div>
          <nav className="cc-section-nav" aria-label="Plan sections"><a href="#creators">Creators</a><a href="#allocation">Budget &amp; agents</a><a href="#strategies">Strategies</a><a href="#tradeoffs">Trade-offs</a></nav>
          <section className="cc-section" id="creators">
            <div className="cc-section-heading"><h3>The creators behind the plan</h3><p>Simulated prediction ranges. Creator-level prediction units are pending confirmation.</p></div>
            <div className="cc-creator-grid">{plan.creators.map((creator, index) => <CreatorCard key={creator.creator_id} creator={creator} index={index} open={expanded.includes(creator.creator_id)} onToggle={() => toggleCreator(creator.creator_id)} />)}</div>
          </section>
          <section className="cc-section" id="allocation">
            <div className="cc-section-heading"><h3>Budget &amp; agent insights</h3></div>
            <BudgetCard plan={plan} /><AgentCards plan={plan} />
          </section>
          <StrategyCards plan={plan} />
          <section className="cc-section" id="tradeoffs">
            <div className="cc-section-heading"><h3>Trade-offs &amp; assumptions</h3></div>
            <div className="cc-card cc-tradeoffs">{plan.tradeoffs.map((tradeoff, i) => <div key={i}><span><ArrowUpRight size={16} /></span><p>{tradeoff}</p></div>)}</div>
          </section>
          <section className="cc-final-approval"><div><h3>{approved ? "Sample plan approved." : "Ready to make a decision?"}</h3><p>Approval is for the simulated plan only. No actual spending takes place.</p></div><button className="cc-button cc-button-light" type="button" disabled={approved} onClick={() => setApproved(true)}><CheckCircle2 size={18} /> {approved ? "Approved" : "Approve sample plan"}</button></section>
        </div>
      </div>}
    </main>
  );
}
