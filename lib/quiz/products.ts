import type { PublicProduct } from "@/lib/catalog/public";
import type { QuizProduct } from "./score";

export const toQuizProduct = (p: PublicProduct): QuizProduct => ({
  slug: p.slug,
  name: p.name,
  categorySlug: p.categorySlug,
  form: p.form,
  restrictedStates: p.restrictedStates,
  status: p.status,
  summary: p.summary,
  requiredLabs: p.requiredLabs.map((l) => ({ slug: l.slug, name: l.name })),
});
