import { redirect } from "next/navigation";
import { getPricingPlans } from "@/lib/pricingApi";
import { getProcessSteps } from "@/lib/processStepsApi";
import { getAllLadders, getLadder } from "@/lib/pricingLadderApi";
import { getFxRates } from "@/lib/fxRatesApi";
import PricingUnlimitedPageClient from "./PricingUnlimitedPageClient";

// No `force-dynamic`: this route already renders per-request because its CMS
// helpers read headers() to pick the environment's API base. All force-dynamic
// added was forcing `no-store` onto every fetch in the route, which overrode the
// revalidate window in lib/cmsFetch.ts and put an uncached upstream round-trip
// in front of every visitor.

export default async function PricingUnlimitedPage() {
  // "Unlimited" == the ladder's "no expiry" duration (0) — priced live from
  // the same Recurring plan content shown on /pricing, not a separate
  // flat-rate plan type.
  const [plans, rawSteps, bands, { durations, laddersByDuration }, fx] = await Promise.all([
    getPricingPlans("Recurring"),
    getProcessSteps("pricing-cta"),
    getLadder(0),
    getAllLadders(),
    getFxRates(),
  ]);

  // No expiry is hidden in the backoffice: send visitors to the plans that are
  // on sale. An empty list means the API could not be read, so stay put.
  if (durations.length > 0 && !durations.includes(0)) redirect("/pricing");

  const stepsFlow = rawSteps.map((step) => ({
    slug: step.slug,
    stepNumber: step.stepNumber,
    title: step.title,
    screenImageUrl: step.screenImageUrl,
    iconName: step.iconName,
  }));

  return <PricingUnlimitedPageClient plans={plans} bands={bands} durations={durations} laddersByDuration={laddersByDuration} stepsFlow={stepsFlow} fx={fx} />;
}
