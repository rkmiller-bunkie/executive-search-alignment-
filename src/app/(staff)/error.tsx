"use client";

// Shown when a staff page fails to load (for example, a database problem).
// In production the technical detail is hidden; it's in Vercel's runtime logs.

export default function StaffError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <section className="card" style={{ maxWidth: 680 }}>
      <h1 style={{ fontSize: 28 }}>This page couldn&apos;t load</h1>
      <p className="lede">
        Something went wrong while loading data from the database. This isn&apos;t a missing page, and nothing has been lost.
      </p>
      <ul style={{ margin: "0 0 16px", paddingLeft: 20, display: "grid", gap: 6 }}>
        <li>Try again in a moment.</li>
        <li>
          If the site was just updated, check that every database setup file in the repository&apos;s{" "}
          <code>supabase/migrations</code> folder has been run in Supabase&apos;s SQL Editor, in order.
        </li>
        <li>If your Supabase project is on the free plan, make sure it hasn&apos;t been paused.</li>
      </ul>
      {error.digest && (
        <p style={{ fontSize: 14, color: "var(--mute)" }}>
          Error reference: <code>{error.digest}</code> (search for this in Vercel&apos;s runtime logs for details)
        </p>
      )}
      <div className="row-actions">
        <button type="button" className="btn" onClick={() => reset()}>
          Try again
        </button>
        <a className="btn ghost" href="/dashboard">
          Back to searches
        </a>
      </div>
    </section>
  );
}
