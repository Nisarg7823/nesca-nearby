import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Privacy and terms: Nearby" };

const link = "text-accent underline underline-offset-2";

export default function Privacy() {
  return (
    <main className="mx-auto w-full max-w-2xl space-y-4 px-4 py-8 sm:px-6">
      <h1 className="text-2xl font-semibold tracking-tight">Privacy and terms</h1>
      <p>Nearby is a prototype. It has no accounts, no database, no advertising and no analytics of its own.</p>

      <h2 className="text-lg font-semibold">Your location</h2>
      <p>
        Your browser asks before sharing your location, and only after you press “Use my location”. The coordinates stay in
        this page’s memory, are sent to our server for each search, and are never put in the page address or saved to an account.
      </p>
      <p>A location you type does appear in the page address, so that you can share the search.</p>

      <h2 className="text-lg font-semibold">Who receives your search</h2>
      <ul className="list-disc space-y-2 pl-5">
        <li>
          <strong>Google Places</strong>, when it is switched on, receives your search words and the search centre.
        </li>
        <li>
          <strong>Overpass (Private.coffee) and Photon (Komoot)</strong> receive the category or business name and a centre rounded to
          about 100 metres. We cache their answers for up to 6 hours.
        </li>
        <li>
          <strong>Nominatim (OpenStreetMap)</strong> receives the location text you type. If it finds nothing, Google Geocoding may too.
          We cache Nominatim’s answers for up to 30 days.
        </li>
        <li>
          <strong>Map images</strong> load straight from OpenStreetMap or Google, which see your IP address and the area shown.
        </li>
      </ul>
      <p>
        Our server also holds your IP address in memory for about a minute to limit overuse. Our host, Vercel, keeps its own request logs.
      </p>

      <h2 className="text-lg font-semibold">Terms</h2>
      <p>
        Listings come from third parties and can be wrong or out of date, so check before you travel. By using Google results here you
        agree to the <a className={link} href="https://maps.google.com/help/terms_maps/">Google Maps terms</a> and the{" "}
        <a className={link} href="https://policies.google.com/privacy">Google privacy policy</a>. OpenStreetMap data is available under the{" "}
        <a className={link} href="https://www.openstreetmap.org/copyright">Open Database Licence</a>.
      </p>
      <p><Link className={link} href="/">Back to search</Link></p>
    </main>
  );
}
