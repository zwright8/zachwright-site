import { useEffect, useRef, useState } from "react";
import { runRepositoryPreflight, RepositoryPreflightError, type PreflightResult } from "./repoPreflight.mjs";

const example = "zwright8/flight-recorder";

export default function App() {
  const [repository, setRepository] = useState("");
  const [result, setResult] = useState<PreflightResult>();
  const [busy, setBusy] = useState(false);
  const [copyStatus, setCopyStatus] = useState("");
  const [message, setMessage] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (result) {
      heading.current?.focus({ preventScroll: true });
      heading.current?.scrollIntoView({ block: "start" });
    }
  }, [result]);

  async function check(value: string) {
    setRepository(value);
    setResult(undefined);
    setCopyStatus("");
    setBusy(true);
    setMessage("Checking public files…");
    try {
      setResult(await runRepositoryPreflight(value));
      setMessage("");
    } catch (error) {
      setMessage(error instanceof RepositoryPreflightError ? error.message : "GitHub is unavailable. Please try again.");
    } finally { setBusy(false); }
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(JSON.stringify(result, null, 2));
      setCopyStatus("Results copied.");
    } catch { setCopyStatus("Clipboard unavailable. Select the results to copy them."); }
  }
  return <>
    <form className="repo" onSubmit={event => { event.preventDefault(); check(repository); }} aria-busy={busy}>
      <label htmlFor="repo">GitHub URL or owner/repository</label>
      <div className="repo-entry">
        <input id="repo" name="repository" aria-describedby="repo-help" readOnly={busy}
          value={repository} onChange={event => setRepository(event.target.value)}
          placeholder="github.com/owner/repository" required autoCapitalize="off" autoComplete="off" spellCheck="false" />
        <button className="outline" disabled={busy}>{busy ? "Checking…" : "Run 7 checks"}</button>
      </div>
      <div className="repo-help">
        <small id="repo-help">Your browser reads public files directly from GitHub. API limits apply.</small>
        <button type="button" className="example" disabled={busy} onClick={() => check(example)}>Try Flight Recorder</button>
      </div>
    </form>
    <p role="status">{message}</p>
    {result && <section className="result" aria-labelledby="checked-repo">
      <h2 id="checked-repo" tabIndex={-1} ref={heading}>
        {result.repository.fullName} <span>{result.score.percentage}/100</span>
      </h2>
      <p className="revision">Revision <code>{result.repository.revisionSha.slice(0, 10)}</code> · {result.checks.filter(item => item.status === "met").length} of {result.checks.length} checks fully met</p>
      {result.checks.map(item => <details key={item.id}>
        <summary>{item.label} <span>{item.score}/{item.maxScore}</span></summary>
        <p>{item.summary}</p>
        {item.evidence.map((source, i) => <p key={i}><a href={source.sourceUrl}>{source.path}</a> {source.detail}</p>)}
      </details>)}
      {[
        {title: "Next steps", items: result.nextSteps},
        {title: "Inspection warnings", items: result.inspectionWarnings},
        {title: "Limitations", items: result.limitations}
      ].map(({title, items}) => items.length > 0 && <section key={title}>
        <h3>{title}</h3>
        <ul>{items.map((text, i) => <li key={i}>{text}</li>)}</ul>
      </section>)}
      <button className="outline" onClick={copy}>Copy results as JSON</button>
      <p role="status">{copyStatus}</p>
    </section>}
  </>;
}
