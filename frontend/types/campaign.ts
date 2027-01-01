export type Strategy = "safe" | "balanced" | "bold";

export type RiskLevel = "low" | "medium" | "high";

export interface PredictionRange {
  p10: number;
  p50: number;
  p90: number;
}

export interface DatasetInfo {
  label: string;
  is_real_campaign_data: boolean;
  note: string;
}

export interface CampaignSummary {
  objective: string;
  currency: string;
  total_budget: number;
  allocated_budget: number;
  remaining_budget: number;
  expected_views: PredictionRange;
  creator_count: number;
  total_posts: number;
}

export interface Creator {
  creator_id: string;
  platform: string;
  allocated_budget: number;
  posts: number;
  cost_per_post: number;
  expected_views: PredictionRange;
  risk_level: RiskLevel;
  brand_fit: string;
  flags: string[];
  reason: string;
}

export interface TrendScout {
  trend: string;
  growth_score: number;
  reason: string;
  data_label: string;
}

export interface AuditWarning {
  creator_id: string;
  severity: RiskLevel;
  message: string;
}

export interface CampaignAuditor {
  overall_risk: RiskLevel;
  warnings: AuditWarning[];
  data_label: string;
}

export interface AgentInsights {
  trend_scout: TrendScout;
  campaign_auditor: CampaignAuditor;
}

export interface AlternativePlan {
  strategy: Strategy;
  allocated_budget: number;
  remaining_budget: number;
  expected_views: PredictionRange;
  risk_level: RiskLevel;
  description: string;
}

export interface CampaignPlan {
  dataset_info: DatasetInfo;
  campaign_id: string;
  status: string;
  strategy: Strategy;
  campaign_summary: CampaignSummary;
  creators: Creator[];
  agent_insights: AgentInsights;
  tradeoffs: string[];
  alternatives: AlternativePlan[];
}