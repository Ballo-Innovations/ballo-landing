# Feature promotion

Production tracks `main`. Integration work lives on `Landing` (and feature
branches). Never merge all of `Landing` into `main`. Cherry-pick the slice
onto a branch off `origin/main`, PR, merge, then turn
`NEXT_PUBLIC_FEATURE_CMS_CONTENT` on in the production Vercel env if the
code shipped dark.

The ads web app is another developer — do not change it from here.

New UI takes `isFeatureEnabled` from `lib/featureFlags.ts`.

| Flag | Env var |
| --- | --- |
| `cmsContent` | `NEXT_PUBLIC_FEATURE_CMS_CONTENT` |
| `siteAssistant` | `NEXT_PUBLIC_FEATURE_SITE_ASSISTANT` |
| `whyFeatureChips` | `NEXT_PUBLIC_FEATURE_WHY_FEATURE_CHIPS` |
| `whoStackSpread` | `NEXT_PUBLIC_FEATURE_WHO_STACK_SPREAD` |
| `blogCoverflow` | `NEXT_PUBLIC_FEATURE_BLOG_COVERFLOW` |
| `legalPages` | `NEXT_PUBLIC_FEATURE_LEGAL_PAGES` |
| `trustedLockScreen` | `NEXT_PUBLIC_FEATURE_TRUSTED_LOCK_SCREEN` (ADR 0018) |
| `sectionTitles` | `NEXT_PUBLIC_FEATURE_SECTION_TITLES` (section titles in the "Why Choose" treatment) |
| `businessDesign` | `NEXT_PUBLIC_FEATURE_BUSINESS_DESIGN` (For my business page matched to the design; `?features=business`) |
| `professionalDesign` | `NEXT_PUBLIC_FEATURE_PROFESSIONAL_DESIGN` (Professional services page matched to the design; `?features=professional`) |
| `howItWorksDesign` | `NEXT_PUBLIC_FEATURE_HOW_IT_WORKS_DESIGN` (How it works page matched to the design, with the pinned step scroll; `?features=howitworks`) |
| `pricingRateTable` | `NEXT_PUBLIC_FEATURE_PRICING_RATE_TABLE` (Pricing page as one rate table; `?features=pricing`) |
| `pricingCurrencies` | `NEXT_PUBLIC_FEATURE_PRICING_CURRENCIES` (currency picker on the rate table: approximate prices in USD, ZAR, BWP, MWK, KES, EUR, GBP at a daily rate, still billed in ZMW; needs `pricingRateTable`; `?features=pricing,currency`) |

QA: `?features=cms`, `?features=chips`, `?features=stack`, `?features=blogcoverflow`, `?features=lockscreen`, `?features=titles`, or `?features=all`. A CMS-backed landing slice needs matching PRs in
`ballo-ads-backend-v2` and usually `ballo-cms`.
