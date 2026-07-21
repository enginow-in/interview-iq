import { useState } from "react";
import axios from "axios";
import Navbar from "../components/Navbar";
import { ServerUrl } from "../App";

const scoreColor = (score) => (score >= 75 ? "text-green-600" : score >= 50 ? "text-amber-500" : "text-red-500");

function ScoreCard({ label, score }) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5">
      <p className="text-sm text-gray-500">{label}</p>
      <p className={`mt-2 text-4xl font-bold ${scoreColor(score)}`}>{score ?? 0}</p>
      <div className="mt-3 h-2 rounded-full bg-gray-100">
        <div className="h-2 rounded-full bg-green-500" style={{ width: `${Math.min(100, score ?? 0)}%` }} />
      </div>
    </div>
  );
}

export default function ResumeOptimizer() {
  const [file, setFile] = useState(null);
  const [resumeText, setResumeText] = useState("");
  const [targetRole, setTargetRole] = useState("");
  const [targetJobDescription, setTargetJobDescription] = useState("");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const analyze = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError("");
    const form = new FormData();
    if (file) form.append("resume", file);
    form.append("resumeText", resumeText);
    form.append("targetRole", targetRole);
    form.append("targetJobDescription", targetJobDescription);

    try {
      const response = await axios.post(`${ServerUrl}/api/resume-optimizer/analyze`, form, {
        withCredentials: true,
        headers: { "Content-Type": "multipart/form-data" },
      });
      setResult(response.data);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to analyze resume.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f3f3f3] pb-16">
      <Navbar />
      <main className="mx-auto max-w-6xl px-6 py-12">
        <div className="mb-8">
          <p className="text-sm font-semibold uppercase tracking-widest text-green-600">Resume intelligence</p>
          <h1 className="mt-2 text-4xl font-semibold">Optimize your resume for the role.</h1>
          <p className="mt-3 max-w-2xl text-gray-500">Get ATS, impact, and keyword feedback, then copy stronger bullet points in one click.</p>
        </div>

        <form onSubmit={analyze} className="grid gap-5 rounded-3xl bg-white p-6 shadow-sm md:grid-cols-2">
          <label className="text-sm font-medium">Resume PDF
            <input className="mt-2 block w-full rounded-xl border border-gray-200 p-3 text-sm" type="file" accept="application/pdf" onChange={(event) => setFile(event.target.files[0])} />
          </label>
          <label className="text-sm font-medium">Target role
            <input className="mt-2 w-full rounded-xl border border-gray-200 p-3" value={targetRole} onChange={(event) => setTargetRole(event.target.value)} placeholder="Frontend Developer" />
          </label>
          <label className="text-sm font-medium md:col-span-2">Or paste resume text
            <textarea className="mt-2 min-h-32 w-full rounded-xl border border-gray-200 p-3" value={resumeText} onChange={(event) => setResumeText(event.target.value)} placeholder="Paste your resume text when you do not have a PDF..." />
          </label>
          <label className="text-sm font-medium md:col-span-2">Target job description
            <textarea className="mt-2 min-h-32 w-full rounded-xl border border-gray-200 p-3" value={targetJobDescription} onChange={(event) => setTargetJobDescription(event.target.value)} placeholder="Paste the job description for keyword matching..." />
          </label>
          <button className="rounded-xl bg-black px-5 py-3 font-medium text-white disabled:opacity-50 md:col-span-2" disabled={loading}>
            {loading ? "Analyzing..." : "Analyze resume"}
          </button>
          {error && <p className="text-sm text-red-600 md:col-span-2">{error}</p>}
        </form>

        {result && <section className="mt-8 space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <ScoreCard label="Overall score" score={result.overallScore} />
            <ScoreCard label="ATS compatibility" score={result.atsCompatibilityScore} />
            <ScoreCard label="Impact score" score={result.impactScore} />
            <ScoreCard label="Keyword match" score={result.keywordMatchScore} />
          </div>
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-2xl bg-white p-6">
              <h2 className="text-xl font-semibold">ATS checks</h2>
              <div className="mt-4 space-y-3">{(result.atsChecks || []).map((check) => <div key={check.name} className="rounded-xl bg-gray-50 p-3"><p className="font-medium">{check.status === "pass" ? "✓" : "!"} {check.name}</p><p className="mt-1 text-sm text-gray-500">{check.detail}</p></div>)}</div>
            </div>
            <div className="rounded-2xl bg-white p-6">
              <h2 className="text-xl font-semibold">Keyword analysis</h2>
              <p className="mt-4 text-sm font-medium text-green-600">Present</p><p className="mt-2 text-sm text-gray-600">{(result.presentKeywords || []).join(", ") || "No keywords detected"}</p>
              <p className="mt-4 text-sm font-medium text-red-500">Missing or weak</p><p className="mt-2 text-sm text-gray-600">{(result.missingKeywords || []).join(", ") || "No gaps detected"}</p>
            </div>
          </div>
          <div className="rounded-2xl bg-white p-6">
            <h2 className="text-xl font-semibold">Bullet point rewriter</h2>
            <div className="mt-4 space-y-4">{(result.rewrittenBullets || []).map((bullet) => <div key={bullet.original} className="rounded-xl border border-gray-200 p-4"><p className="text-sm text-gray-400">{bullet.original}</p><p className="mt-2 font-medium">{bullet.rewritten}</p><button type="button" className="mt-3 text-sm font-semibold text-green-600" onClick={() => navigator.clipboard.writeText(bullet.rewritten)}>Copy rewrite</button></div>)}</div>
          </div>
        </section>}
      </main>
    </div>
  );
}
