import { useState, type FormEvent } from "react";
import { runRepositoryPreflight, RepositoryPreflightError, type PreflightResult } from "./repoPreflight.mjs";

export default function App() {
  const [result, setResult] = useState<PreflightResult>();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function check(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const repository = String(new FormData(event.currentTarget).get("repository"));
    setResult(undefined);
    setBusy(true);
    setMessage("Checking public files…");
    try {
      setResult(await runRepositoryPreflight(repository));
      setMessage("");
    } catch (error) {
      setMessage(error instanceof RepositoryPreflightError ? error.message : "GitHub is unavailable. Please try again.");
    } finally { setBusy(false); }
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(JSON.stringify(result, null, 2));
      setMessage("Results copied.");
    } catch { setMessage("Clipboard unavailable. Select the results to copy them."); }
  }
  return <>
    <form className="repo" onSubmit={check}>
      <label htmlFor="repo">Repository URL or owner/repository</label>
      <div><input id="repo" name="repository" placeholder="github.com/owner/repository" required autoCapitalize="off" autoComplete="off" spellCheck="false" />
        <button className="outline" disabled={busy}>Run 7 checks →</button></div>
      <small>Requests go directly to GitHub. Public API limits apply.</small>
    </form>
    <p role="status">{message}</p>
    {result && <section className="result">
      <h2>{result.repository.fullName} · {result.score.percentage}/100</h2>
      <p>Revision {result.repository.revisionSha.slice(0, 10)}</p>
      {result.checks.map(item => <details key={item.id}>
        <summary>{item.label} · {item.score}/{item.maxScore}</summary>
        <p>{item.summary}</p>
        {item.evidence.map((source, i) => <p key={i}><a href={source.sourceUrl}>{source.path} ↗</a> {source.detail}</p>)}
      </details>)}
      {[...result.inspectionWarnings, ...result.limitations, ...result.nextSteps].map((text, i) => <p key={i}>{text}</p>)}
      <button className="outline" onClick={copy}>Copy results</button>
    </section>}
  </>;
}
