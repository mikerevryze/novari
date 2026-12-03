import { NextResponse, type NextRequest } from "next/server";
import { getLabPanel, getProduct } from "@/lib/catalog/repo";
import { getIntakeProvider, parseUtmCookie, sanitizeStudioCode } from "@/lib/intake";
import { isAvailableIn, isStateCode, STATE_COOKIE, STUDIO_COOKIE, UTM_COOKIE } from "@/lib/states";

/**
 * Every Start button links here. We re-check availability on the server, attach attribution,
 * then redirect to the telehealth platform's hosted intake. No intake data passes through Novari.
 */
export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams;
  const kind = q.get("kind") === "lab" ? "lab" : "product";
  const slug = q.get("sku") ?? "";
  const cookieState = request.cookies.get(STATE_COOKIE)?.value;
  const state = isStateCode(cookieState) ? cookieState : null;
  const back = (path: string) => NextResponse.redirect(new URL(path, request.url), 303);

  let sku: string;
  let variant: string | null = null;
  if (kind === "lab") {
    const lab = await getLabPanel(slug);
    if (!lab) return back("/labs");
    sku = lab.slug;
  } else {
    const product = await getProduct(slug);
    if (!product) return back("/shop");
    const page = `/shop/${product.categorySlug}/${product.slug}`;
    if (product.status !== "active") return back(page);
    if (!state) return back(`${page}?needState=1`);
    if (!isAvailableIn(product.restrictedStates, state)) return back(`${page}?unavailable=1`);
    const v = q.get("variant");
    variant = product.variants.find((x) => x.slug === v)?.slug ?? product.variants[0]?.slug ?? null;
    sku = product.intakeSku;
  }

  try {
    const url = getIntakeProvider().startUrl({
      sku,
      variant,
      state,
      studio: sanitizeStudioCode(request.cookies.get(STUDIO_COOKIE)?.value),
      utm: parseUtmCookie(request.cookies.get(UTM_COOKIE)?.value),
    });
    return NextResponse.redirect(url, 303);
  } catch {
    return new NextResponse("Intake is not configured yet. [PLACEHOLDER]", { status: 503 });
  }
}
