export function organizerDestination(mode: unknown): "/organizer/events" | "/brand-organizer" | null {
  if (mode === "organizer" || mode === "planner") return "/organizer/events";
  if (mode === "brand_organizer") return "/brand-organizer";
  return null;
}
