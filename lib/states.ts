export const US_STATES: { code: string; name: string }[] = [
  ["AL", "Alabama"], ["AK", "Alaska"], ["AZ", "Arizona"], ["AR", "Arkansas"], ["CA", "California"],
  ["CO", "Colorado"], ["CT", "Connecticut"], ["DE", "Delaware"], ["DC", "District of Columbia"], ["FL", "Florida"],
  ["GA", "Georgia"], ["HI", "Hawaii"], ["ID", "Idaho"], ["IL", "Illinois"], ["IN", "Indiana"], ["IA", "Iowa"],
  ["KS", "Kansas"], ["KY", "Kentucky"], ["LA", "Louisiana"], ["ME", "Maine"], ["MD", "Maryland"],
  ["MA", "Massachusetts"], ["MI", "Michigan"], ["MN", "Minnesota"], ["MS", "Mississippi"], ["MO", "Missouri"],
  ["MT", "Montana"], ["NE", "Nebraska"], ["NV", "Nevada"], ["NH", "New Hampshire"], ["NJ", "New Jersey"],
  ["NM", "New Mexico"], ["NY", "New York"], ["NC", "North Carolina"], ["ND", "North Dakota"], ["OH", "Ohio"],
  ["OK", "Oklahoma"], ["OR", "Oregon"], ["PA", "Pennsylvania"], ["RI", "Rhode Island"], ["SC", "South Carolina"],
  ["SD", "South Dakota"], ["TN", "Tennessee"], ["TX", "Texas"], ["UT", "Utah"], ["VT", "Vermont"],
  ["VA", "Virginia"], ["WA", "Washington"], ["WV", "West Virginia"], ["WI", "Wisconsin"], ["WY", "Wyoming"],
].map(([code, name]) => ({ code, name }));

export const STATE_COOKIE = "novari_state";
export const STUDIO_COOKIE = "novari_studio";
export const UTM_COOKIE = "novari_utm";
export const STUDIO_COOKIE_MAX_AGE = 60 * 60 * 24 * 30;

export function isStateCode(s: string | undefined | null): s is string {
  return !!s && US_STATES.some((st) => st.code === s);
}

export function stateName(code: string | null | undefined) {
  return US_STATES.find((s) => s.code === code)?.name ?? code ?? "";
}

export function isAvailableIn(restrictedStates: string[], state: string | null | undefined) {
  return !state || !restrictedStates.includes(state);
}

/** NY and NJ use a different lab partner with different prices. */
export const usesNyNjLabPricing = (state: string | null | undefined) => state === "NY" || state === "NJ";

export function formatPrice(cents: number | null | undefined) {
  if (cents == null) return "[PRICE]";
  return `$${(cents / 100).toFixed(cents % 100 ? 2 : 0)}`;
}
