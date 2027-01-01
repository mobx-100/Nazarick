"use client";

import { useState } from "react";
import {
  Sparkles, Wallet, Eye, Users, TrendingUp, ShieldCheck,
  ArrowRight, ChevronDown, AlertTriangle, CheckCircle2, RotateCcw,
} from "lucide-react";
import type { CampaignPlan, PredictionRange } from "@/types/campaign";
import type { CampaignGoal } from "@/lib/goal-schema";
import { parseBudget } from "@/lib/budget";

const SAMPLE_GOAL =
  "Launch a sunscreen for college students in India with a budget of ₹10 lakh.";

type ExtractedGoal = CampaignGoal & { budget_inr: number | null };
type GoalResponse = {
  status: "ready" | "clarification_required";
  goal: ExtractedGoal;
  question?: string;
  source?: "gemini" | "rule_based";
  notice?: string;
};

const money = (value: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);

const number = (value: number) => value.toLocaleString("en-IN");

function PredictionBar({ prediction }: { prediction: PredictionRange }) {
  const position = prediction.p90 > prediction.p10
    ? ((prediction.p50 - prediction.p10) /
        (prediction.p90 - prediction.p10)) * 100
    : 50;

  return (
    <div className="mt-5">
      <div className="flex justify-between gap-2 text-xs text-stone-500">
        <div>P10<p className="font-semibold text-stone-700">{number(prediction.p10)}</p></div>
        <div className="text-center">P50<p className="font-semibold text-emerald-800">{number(prediction.p50)}</p></div>
        <div className="text-right">P90<p className="font-semibold text-stone-700">{number(prediction.p90)}</p></div>
      </div>
      <div className="relative mt-3 h-2 rounded-full bg-emerald-100"
        role="img" aria-label={"Predicted views: P10 " + number(prediction.p10) + ", P50 " + number(prediction.p50) + ", P90 " + number(prediction.p90)}>
        <div className="absolute -top-1 h-4 w-1 -translate-x-1/2 rounded-full bg-emerald-800"
          style={{ left: Math.max(0, Math.min(100, position)) + "%" }} />
      </div>
    </div>
  );
}

export default function Home() {
  const [goal, setGoal] = useState("");
  const [plan, setPlan] = useState<CampaignPlan | null>(null);
  const [loading, setLoading] = useState(false);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [error, setError] = useState("");
  const [expanded, setExpanded] = useState<string[]>([]);
  const [approved, setApproved] = useState(false);
  const [goalResult, setGoalResult] = useState<GoalResponse | null>(null);
  const [clarificationAnswer, setClarificationAnswer] = useState("");

  const busy = loading || previewLoading;

  function updateGoal(value: string) {
    setGoal(value);
    setGoalResult(null);
    setClarificationAnswer("");
    setError("");
  }

  async function generatePlan() {
    if (!goal.trim() || busy) return;
    setLoading(true);
    setError("");
    setGoalResult(null);
    setClarificationAnswer("");

    try {
      const response = await fetch("/api/goal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ goal: goal.trim() }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Unable to understand campaign.");
      }
      if (!data.goal || !["ready", "clarification_required"].includes(data.status)) {
        throw new Error("Unexpected goal response. Please try again.");
      }
      setGoalResult(data as GoalResponse);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  function submitClarification() {
    if (busy || goalResult?.status !== "clarification_required") return;
    const budget = parseBudget(clarificationAnswer);
    if (budget === null) {
      setError("Please enter a valid INR budget, such as ₹10 lakh or 600000.");
      return;
    }
    setError("");
    setGoalResult({
      ...goalResult,
      status: "ready",
      goal: {
        ...goalResult.goal,
        budget_text: clarificationAnswer.trim(),
        budget_inr: budget,
      },
    });
    setClarificationAnswer("");
  }

  async function previewPlan() {
    if (busy || goalResult?.status !== "ready") return;
    setPreviewLoading(true);
    setError("");
    try {
      const response = await fetch("/api/plan", { cache: "no-store" });
      if (!response.ok) throw new Error("Unable to load the sample plan.");
      const data: CampaignPlan = await response.json();
      setPlan(data);
      setApproved(false);
      setExpanded([]);
      window.scrollTo({ top: 0, behavior: "instant" });
    } catch (error) {
      setError(error instanceof Error ? error.message : "Something went wrong.");
    } finally {
      setPreviewLoading(false);
    }
  }

  function toggleCreator(id: string) {
    setExpanded((previous) =>
      previous.includes(id)
        ? previous.filter((item) => item !== id)
        : [...previous, id]
    );
  }

  function resetCampaign() {
    setPlan(null);
    setGoal("");
    setExpanded([]);
    setApproved(false);
    setError("");
    setGoalResult(null);
    setClarificationAnswer("");
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function backToGoal() {
    setPlan(null);
    setApproved(false);
    setExpanded([]);
    setError("");
  }

  const summary = plan?.campaign_summary;

  return (
    <main className="min-h-screen bg-[#f6f7f2] text-[#233b30]">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 bg-white px-6 py-5 md:px-12">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-emerald-800 p-3 text-white"><TrendingUp size={24} /></div>
          <div>
            <h1 className="text-xl font-bold">Campaign Copilot</h1>
            <p className="text-xs text-stone-500">Spend It Right</p>
          </div>
        </div>
        {plan && (
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={backToGoal} className="rounded-xl border border-stone-200 px-4 py-2 text-sm hover:bg-stone-100">
              Back to goal
            </button>
            <button type="button" onClick={resetCampaign} className="flex items-center gap-2 rounded-xl border border-stone-200 px-4 py-2 text-sm hover:bg-stone-100">
              <RotateCcw size={16} /> New campaign
            </button>
          </div>
        )}
      </header>

      <div className="mx-auto max-w-7xl px-5 py-10 md:px-10">
        {!plan && (
          <section className="mx-auto max-w-3xl py-12">
            <p className="mb-5 flex items-center gap-2 text-sm font-medium text-emerald-800"><Sparkles size={18} /> Your campaign planning copilot</p>
            <h2 className="text-5xl font-bold leading-tight tracking-tight md:text-7xl">
              Make every campaign<span className="block text-emerald-700">count.</span>
            </h2>
            <p className="mt-6 max-w-xl text-lg text-stone-600">
              Plan creator collaborations, allocate your budget and understand the potential outcomes before committing your spend.
            </p>

            <div className="mt-10 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
              <form onSubmit={(event) => { event.preventDefault(); void generatePlan(); }}>
                <label htmlFor="goal" className="font-semibold">What&apos;s your campaign goal?</label>
                <textarea id="goal" value={goal} disabled={busy} maxLength={4000}
                  onChange={(event) => updateGoal(event.target.value)}
                  placeholder="Describe your product, audience and budget..."
                  className="mt-4 min-h-32 w-full resize-y rounded-xl border border-stone-200 bg-white p-4 text-stone-800 outline-none focus:border-emerald-700 disabled:opacity-60" />
                <p className="mt-3 text-xs text-stone-500">
                  AI-powered goal understanding is enabled. Campaign predictions currently use a simulated example.
                </p>
                <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
                  <button type="button" onClick={() => updateGoal(SAMPLE_GOAL)} disabled={busy}
                    className="text-sm font-medium text-emerald-700 hover:underline disabled:opacity-40">
                    Try an example
                  </button>
                  <button type="submit" disabled={!goal.trim() || busy}
                    className="flex items-center gap-2 rounded-xl bg-emerald-800 px-6 py-3 font-medium text-white disabled:opacity-40">
                    {loading ? "Understanding..." : "Build my campaign"} <ArrowRight size={18} />
                  </button>
                </div>
              </form>

              {goalResult?.status === "clarification_required" && (
                <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
                  <div className="flex items-center gap-2 font-semibold text-emerald-900"><Sparkles size={18} /> Campaign Copilot</div>
                  <p className="mt-3 text-sm text-stone-700">
                    {goalResult.question || "What is your total campaign budget in INR?"}
                  </p>
                  <form onSubmit={(event) => { event.preventDefault(); submitClarification(); }} className="mt-4 flex flex-wrap gap-3">
                    <input type="text" value={clarificationAnswer} disabled={busy}
                      onChange={(event) => { setClarificationAnswer(event.target.value); setError(""); }}
                      placeholder="e.g. ₹10 lakh" aria-label="Campaign budget"
                      className="min-w-0 flex-1 rounded-xl border border-emerald-200 bg-white p-3 outline-none focus:border-emerald-700" />
                    <button type="submit" disabled={busy || !clarificationAnswer.trim()}
                      className="rounded-xl bg-emerald-800 px-5 py-3 text-sm font-medium text-white disabled:opacity-40">
                      Continue
                    </button>
                  </form>
                </div>
              )}

              {goalResult?.source === "rule_based" && (
                <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                  <strong>Limited processing mode</strong>

                  <p className="mt-2">
                    {goalResult.notice}
                  </p>
                </div>
              )}

              {goalResult?.status === "ready" && (
                <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
                  <div className="flex items-center gap-2 font-semibold text-emerald-900"><CheckCircle2 size={19} /> Here&apos;s what I understood</div>
                  <div className="mt-5 grid grid-cols-2 gap-4">
                    {[
                      ["Product", goalResult.goal.product],
                      ["Audience", goalResult.goal.target_audience],
                      ["Location", goalResult.goal.geography],
                      ["Budget", goalResult.goal.budget_inr === null ? "Not specified" : money(goalResult.goal.budget_inr)],
                      ["Objective", goalResult.goal.objective],
                    ].map(([label, value]) => (
                      <div key={label}>
                        <p className="text-xs text-stone-500">{label}</p>
                        <p className="mt-1 break-words font-semibold capitalize">{value || "Not specified"}</p>
                      </div>
                    ))}
                  </div>
                  {goalResult.goal.preferred_topics.length > 0 && (
                    <>
                      <p className="mt-5 text-sm font-medium">Suggested content topics</p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {goalResult.goal.preferred_topics.map((topic, i) => (
                          <span key={i} className="rounded-full bg-white px-3 py-1 text-xs text-emerald-800">{topic}</span>
                        ))}
                      </div>
                    </>
                  )}
                  {goalResult.goal.avoid_topics.length > 0 && (
                    <>
                      <p className="mt-4 text-sm font-medium">Topics to avoid</p>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {goalResult.goal.avoid_topics.map((topic, i) => (
                          <span key={i} className="rounded-full bg-amber-100 px-3 py-1 text-xs text-amber-900">{topic}</span>
                        ))}
                      </div>
                    </>
                  )}
                  <p className="mt-5 text-xs leading-relaxed text-stone-600">
                    The live planner is not connected yet. Preview the fixed ₹10 lakh sunscreen campaign below. Its allocations and predictions are not personalized to your extracted goal.
                  </p>
                  <button type="button" onClick={previewPlan} disabled={busy}
                    className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-800 px-5 py-3 font-medium text-white disabled:opacity-40">
                    {previewLoading ? "Loading sample..." : "Preview sample plan"} <ArrowRight size={18} />
                  </button>
                </div>
              )}
              {error && <p role="alert" className="mt-4 text-sm text-red-600">{error}</p>}
            </div>
          </section>
        )}

        {plan && summary && (
          <>
            <div className="mb-7">
              <p className="text-sm font-medium text-emerald-700">{plan.campaign_id}</p>
              <h2 className="mt-2 text-4xl font-bold">Sample campaign plan</h2>
              <p className="mt-3 text-stone-600">{SAMPLE_GOAL}</p>
            </div>

            <div className="mb-7 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
              <AlertTriangle size={20} className="shrink-0" />
              <div>
                <strong>{plan.dataset_info.label} — fixed example</strong>
                <p className="mt-1">{plan.dataset_info.note}</p>
                <p className="mt-1">This is the team&apos;s sample plan, not a plan recalculated for your entered requirements.</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              {[
                { title: "Total budget", value: money(summary.total_budget), icon: Wallet },
                { title: "Allocated budget", value: money(summary.allocated_budget), icon: Wallet },
                { title: "Expected median views", value: number(summary.expected_views.p50), icon: Eye },
                { title: "Selected creators", value: summary.creator_count, icon: Users },
              ].map(({ title, value, icon: Icon }) => (
                <div key={title} className="min-w-0 rounded-2xl border border-stone-200 bg-white p-5">
                  <Icon size={23} className="mb-4 text-emerald-700" />
                  <p className="text-sm text-stone-500">{title}</p>
                  <p className="mt-2 break-words text-xl font-bold md:text-3xl">{value}</p>
                </div>
              ))}
            </div>

            <div className="mt-7 grid gap-6 lg:grid-cols-3">
              <section className="min-w-0 lg:col-span-2">
                <h3 className="mb-4 text-xl font-semibold">Recommended creators</h3>
                <p className="mb-3 text-xs text-stone-500">Prediction ranges are supplied by the simulated plan; creator-level prediction units are pending confirmation.</p>
                <div className="space-y-4">
                  {plan.creators.map((creator) => (
                    <article key={creator.creator_id} className="rounded-2xl border border-stone-200 bg-white p-5">
                      <div className="flex flex-wrap items-center justify-between gap-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-100 font-bold text-emerald-900">{creator.creator_id.slice(-3)}</div>
                          <div>
                            <h4 className="font-bold">{creator.creator_id}</h4>
                            <p className="text-sm text-stone-500">{creator.platform} · {creator.posts} posts</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="font-bold">{money(creator.allocated_budget)}</p>
                          <p className="text-xs text-stone-500">{money(creator.cost_per_post)} / post</p>
                        </div>
                      </div>

                      <div className="mt-4 flex flex-wrap gap-2 text-xs font-medium">
                        <span className={"rounded-full px-3 py-1 " + (
                          creator.risk_level === "low" ? "bg-emerald-100 text-emerald-800" :
                          creator.risk_level === "medium" ? "bg-amber-100 text-amber-800" :
                          "bg-red-100 text-red-800"
                        )}>Risk: {creator.risk_level}</span>
                        <span className="rounded-full bg-stone-100 px-3 py-1">Brand fit: {creator.brand_fit}</span>
                      </div>
                      <PredictionBar prediction={creator.expected_views} />

                      <button type="button" onClick={() => toggleCreator(creator.creator_id)}
                        aria-expanded={expanded.includes(creator.creator_id)}
                        className="mt-5 flex w-full items-center justify-between border-t border-stone-100 pt-4 text-sm font-medium text-emerald-800">
                        Why this creator? <ChevronDown size={17} className={expanded.includes(creator.creator_id) ? "rotate-180" : ""} />
                      </button>
                      {expanded.includes(creator.creator_id) && (
                        <div className="mt-4 rounded-xl bg-stone-50 p-4 text-sm">
                          <p>{creator.reason}</p>
                          {creator.flags.map((flag) => (
                            <p key={flag} className="mt-3 text-amber-800">⚠ {flag}</p>
                          ))}
                        </div>
                      )}
                    </article>
                  ))}
                </div>
              </section>

              <aside className="min-w-0 space-y-5">
                <div className="rounded-2xl border border-stone-200 bg-white p-5">
                  <h3 className="text-lg font-semibold">Budget allocation</h3>
                  <div className="mt-5 h-3 overflow-hidden rounded-full bg-stone-200">
                    <div className="h-full rounded-full bg-emerald-700"
                      style={{ width: (summary.total_budget > 0 ? Math.max(0, Math.min(100, summary.allocated_budget / summary.total_budget * 100)) : 0) + "%" }} />
                  </div>
                  <p className="mt-3 text-sm text-stone-500">Remaining: <strong>{money(summary.remaining_budget)}</strong></p>
                  {plan.creators.map((creator) => (
                    <div key={creator.creator_id} className="mt-4 flex justify-between gap-2 text-sm">
                      <span>{creator.creator_id}</span><strong>{money(creator.allocated_budget)}</strong>
                    </div>
                  ))}
                </div>
                <div className="rounded-2xl border border-stone-200 bg-white p-5">
                  <TrendingUp className="mb-3 text-emerald-700" />
                  <h3 className="font-bold">Trend Scout</h3>
                  <p className="mt-3 font-medium capitalize">{plan.agent_insights.trend_scout.trend}</p>
                  <p className="mt-2 text-sm text-stone-600">{plan.agent_insights.trend_scout.reason}</p>
                  <p className="mt-3 text-xs text-stone-500">{plan.agent_insights.trend_scout.data_label}</p>
                </div>
                <div className="rounded-2xl border border-stone-200 bg-white p-5">
                  <ShieldCheck className="mb-3 text-emerald-700" />
                  <h3 className="font-bold">Campaign Auditor</h3>
                  <p className="mt-3 text-sm capitalize">Overall risk: <strong>{plan.agent_insights.campaign_auditor.overall_risk}</strong></p>
                  {plan.agent_insights.campaign_auditor.warnings.map((warning, index) => (
                    <div key={index} className="mt-3 rounded-lg bg-amber-50 p-3 text-xs text-amber-900">
                      <strong>{warning.creator_id}</strong><p className="mt-1">{warning.message}</p>
                    </div>
                  ))}
                  <p className="mt-3 text-xs text-stone-500">{plan.agent_insights.campaign_auditor.data_label}</p>
                </div>
              </aside>
            </div>

            <section className="mt-10">
              <h3 className="text-xl font-semibold">Compare strategies</h3>
              <p className="mb-5 mt-2 text-sm text-stone-500">Simulated summaries. Full Safe and Bold allocations are not provided yet.</p>
              <div className="grid gap-4 md:grid-cols-3">
                {[
                  {
                    strategy: plan.strategy,
                    allocated_budget: summary.allocated_budget,
                    remaining_budget: summary.remaining_budget,
                    expected_views: summary.expected_views,
                    risk_level: plan.agent_insights.campaign_auditor.overall_risk,
                    description: "Current recommended sample plan.",
                  },
                  ...plan.alternatives,
                ].map((alternative) => (
                  <div key={alternative.strategy} className={"flex flex-col rounded-2xl border bg-white p-5 " + (alternative.strategy === plan.strategy ? "border-emerald-700" : "border-stone-200")}>
                    <h4 className="text-xl font-bold capitalize">{alternative.strategy}</h4>
                    <p className="mb-5 mt-3 flex-1 text-sm text-stone-600">{alternative.description}</p>
                    <p className="text-2xl font-bold">{number(alternative.expected_views.p50)}</p>
                    <p className="text-xs text-stone-500">Median predicted views</p>
                    <PredictionBar prediction={alternative.expected_views} />
                    <p className="mt-5 text-sm">Spend: <strong>{money(alternative.allocated_budget)}</strong></p>
                    <p className="mt-2 text-sm">Remaining: <strong>{money(alternative.remaining_budget)}</strong></p>
                    <p className="mt-2 text-sm capitalize">Risk: {alternative.risk_level}</p>
                  </div>
                ))}
              </div>
            </section>

            <section className="mt-7 rounded-2xl border border-stone-200 bg-white p-6">
              <h3 className="text-xl font-semibold">Trade-offs and assumptions</h3>
              <ul className="mt-4 list-disc space-y-3 pl-5 text-sm text-stone-600">
                {plan.tradeoffs.map((tradeoff) => <li key={tradeoff}>{tradeoff}</li>)}
              </ul>
            </section>

            <div className="mt-7 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-emerald-900 p-6 text-white">
              <div>
                <h3 className="text-xl font-semibold">{approved ? "Sample plan approved" : "Ready to make a decision?"}</h3>
                <p className="mt-2 text-sm text-emerald-100">This approval is for the simulated plan only. No actual spending takes place.</p>
              </div>
              <button type="button" onClick={() => setApproved(true)} disabled={approved}
                className="flex items-center gap-2 rounded-xl bg-white px-5 py-3 font-medium text-emerald-900 disabled:opacity-70">
                <CheckCircle2 size={18} /> {approved ? "Approved" : "Approve sample plan"}
              </button>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
