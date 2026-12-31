import { NearbySearch } from "@/components/NearbySearch";
import { DEFAULT_RADIUS_KM, MAX_TEXT, RADII_KM } from "@/lib/limits";

export default async function Home({ searchParams }: PageProps<"/">) {
  const params = await searchParams;
  const text = (value: string | string[] | undefined) => (typeof value === "string" ? value.slice(0, MAX_TEXT) : "");
  const radius = Number(text(params.r));
  return (
    <NearbySearch
      initial={{
        query: text(params.q),
        locationText: text(params.loc),
        radiusKm: RADII_KM.includes(radius) ? radius : DEFAULT_RADIUS_KM,
      }}
    />
  );
}
