import { NextResponse } from "next/server";
import dummyPlan from "@/data/dummy_plan.json";
import type { CampaignPlan } from "@/types/campaign";

export async function GET() {
  const plan: CampaignPlan = dummyPlan as CampaignPlan;

  return NextResponse.json(plan);
}