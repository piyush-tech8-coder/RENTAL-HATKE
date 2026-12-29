import { cookies } from "next/headers";
import { CITY_COOKIE, resolveCity } from "@/lib/cities";

/** The city the visitor picked (Kolhapur until they choose). Call inside <Suspense>. */
export async function getSelectedCity() {
  return resolveCity((await cookies()).get(CITY_COOKIE)?.value);
}
