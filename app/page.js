"use client";

import { useState } from "react";

export default function Home() {
  const [summary, setSummary] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function summarize(event) {
    event.preventDefault();
    if (loading) return;

    const url = new FormData(event.currentTarget).get("url");
    setSummary("");
    setError("");
    setLoading(true);

    try {
      const response = await fetch("/api/summarize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || typeof data?.summary !== "string") {
        setError(data?.error ?? "The server could not complete the request. Try again.");
        return;
      }
      setSummary(data.summary);
    } catch {
      setError("Could not connect to the server. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="container">
      <header className="intro">
        <h1>Webpage summarizer</h1>
        <p>Paste a link to a public webpage and get the main points in a few sentences.</p>
      </header>

      <form className="panel" onSubmit={summarize}>
        <label htmlFor="url">Webpage URL</label>
        <div className="form-row">
          <input
            id="url"
            name="url"
            type="url"
            placeholder="https://aatish.dev"
            autoComplete="url"
            spellCheck={false}
            maxLength={2048}
            required
            readOnly={loading}
          />
          <button type="submit" disabled={loading}>
            {loading ? "Summarizing…" : "Summarize"}
          </button>
        </div>
        {error && <p className="error" role="alert">{error}</p>}
      </form>

      <div className="output" role="status" aria-live="polite">
        {loading && <p className="progress">Reading the webpage and preparing your summary…</p>}
        {summary && (
          <section className="panel summary" aria-labelledby="summary-title">
            <h2 id="summary-title">Summary</h2>
            <p dir="auto">{summary}</p>
          </section>
        )}
      </div>
    </main>
  );
}
