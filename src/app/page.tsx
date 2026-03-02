"use client";

import { useState } from "react";
import {
  Search,
  Shield,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Loader2,
  Globe,
  Mail,
  User,
  Building2,
  ArrowRight,
  Eye,
  Palette,
  Heading,
  FormInput,
  Link2,
  Keyboard,
} from "lucide-react";

type CategoryStatus = "pass" | "warning" | "fail";

interface CategoryResult {
  label: string;
  description: string;
  status: CategoryStatus;
  issues: Array<{
    id: string;
    help: string;
    helpUrl: string;
    impact: string | null;
    nodes: number;
  }>;
}

interface ScanResult {
  url: string;
  grade: string;
  score: number;
  categories: Record<string, CategoryResult>;
  totalViolations: number;
  totalPasses: number;
}

const CATEGORY_ICONS: Record<string, React.ReactNode> = {
  "alt-text": <Eye className="w-5 h-5" />,
  contrast: <Palette className="w-5 h-5" />,
  headings: <Heading className="w-5 h-5" />,
  forms: <FormInput className="w-5 h-5" />,
  links: <Link2 className="w-5 h-5" />,
  keyboard: <Keyboard className="w-5 h-5" />,
};

function StatusIcon({ status }: { status: CategoryStatus }) {
  if (status === "pass") return <CheckCircle className="w-6 h-6 text-emerald-500" />;
  if (status === "warning") return <AlertTriangle className="w-6 h-6 text-amber-500" />;
  return <XCircle className="w-6 h-6 text-red-500" />;
}

function GradeBadge({ grade, score }: { grade: string; score: number }) {
  const colorMap: Record<string, string> = {
    A: "from-emerald-500 to-emerald-600",
    B: "from-emerald-400 to-emerald-500",
    C: "from-amber-400 to-amber-500",
    D: "from-orange-400 to-orange-500",
    F: "from-red-500 to-red-600",
  };
  return (
    <div className="flex flex-col items-center gap-2">
      <div className={`w-32 h-32 rounded-full bg-gradient-to-br ${colorMap[grade] || colorMap.F} flex items-center justify-center shadow-lg`}>
        <span className="text-6xl font-bold text-white">{grade}</span>
      </div>
      <p className="text-sm text-slate-400">{score}/100</p>
    </div>
  );
}

function LeadCaptureForm({ url }: { url: string }) {
  const [submitted, setSubmitted] = useState(false);
  const [formData, setFormData] = useState({ name: "", email: "", business: "" });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // In production, this would POST to an API endpoint
    console.log("Lead captured:", { ...formData, scannedUrl: url });
    setSubmitted(true);
  };

  if (submitted) {
    return (
      <div className="bg-slate-800 border border-slate-700 rounded-xl p-8 text-center">
        <CheckCircle className="w-12 h-12 text-emerald-500 mx-auto mb-4" />
        <h3 className="text-xl font-semibold text-white mb-2">Report Requested</h3>
        <p className="text-slate-400">We will send your detailed accessibility report shortly.</p>
      </div>
    );
  }

  return (
    <div className="bg-slate-800 border border-slate-700 rounded-xl p-8">
      <h3 className="text-xl font-semibold text-white mb-2">Get Your Full Report</h3>
      <p className="text-slate-400 mb-6">Receive a detailed PDF report with prioritized fixes and recommendations.</p>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="relative">
          <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
          <input
            type="text"
            placeholder="Your name"
            required
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            className="w-full pl-11 pr-4 py-3 bg-slate-900 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500"
          />
        </div>
        <div className="relative">
          <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
          <input
            type="email"
            placeholder="Email address"
            required
            value={formData.email}
            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            className="w-full pl-11 pr-4 py-3 bg-slate-900 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500"
          />
        </div>
        <div className="relative">
          <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
          <input
            type="text"
            placeholder="Business name"
            required
            value={formData.business}
            onChange={(e) => setFormData({ ...formData, business: e.target.value })}
            className="w-full pl-11 pr-4 py-3 bg-slate-900 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500"
          />
        </div>
        <button
          type="submit"
          className="w-full py-3 bg-sky-600 hover:bg-sky-500 text-white font-semibold rounded-lg transition-colors flex items-center justify-center gap-2"
        >
          Send My Full Report <ArrowRight className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}

export default function Home() {
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ScanResult | null>(null);
  const [error, setError] = useState("");

  const handleScan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim()) return;
    setLoading(true);
    setError("");
    setResult(null);

    try {
      const res = await fetch("/api/scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: url.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Scan failed");
      setResult(data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      {/* Header */}
      <header className="border-b border-slate-800">
        <div className="max-w-5xl mx-auto px-4 py-6 flex items-center gap-3">
          <Shield className="w-8 h-8 text-sky-500" />
          <div>
            <h1 className="text-xl font-bold tracking-tight">Accessibility Scanner</h1>
            <p className="text-sm text-slate-400">by Egmer Marketing</p>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-12">
        {/* Hero */}
        <div className="text-center mb-12">
          <h2 className="text-4xl md:text-5xl font-bold mb-4 bg-gradient-to-r from-white to-slate-300 bg-clip-text text-transparent">
            Is Your Website Accessible?
          </h2>
          <p className="text-lg text-slate-400 max-w-2xl mx-auto">
            Scan your website against WCAG 2.1 AA standards. Find issues that could be blocking users and hurting your search rankings.
          </p>
        </div>

        {/* Search */}
        <form onSubmit={handleScan} className="max-w-2xl mx-auto mb-16">
          <div className="flex gap-3">
            <div className="relative flex-1">
              <Globe className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
              <input
                type="text"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="Enter your website URL (e.g., example.com)"
                className="w-full pl-12 pr-4 py-4 bg-slate-900 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500 text-lg"
                disabled={loading}
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="px-8 py-4 bg-sky-600 hover:bg-sky-500 disabled:bg-slate-700 disabled:cursor-not-allowed text-white font-semibold rounded-xl transition-colors flex items-center gap-2"
            >
              {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Search className="w-5 h-5" />}
              {loading ? "Scanning..." : "Scan"}
            </button>
          </div>
          {error && (
            <div className="mt-4 p-4 bg-red-950/50 border border-red-800 rounded-lg flex items-center gap-3">
              <XCircle className="w-5 h-5 text-red-400 flex-shrink-0" />
              <p className="text-red-300">{error}</p>
            </div>
          )}
        </form>

        {/* Results */}
        {result && (
          <div className="space-y-10 animate-in fade-in">
            {/* Score */}
            <div className="text-center">
              <GradeBadge grade={result.grade} score={result.score} />
              <p className="mt-4 text-slate-400">
                Scanned <span className="text-white font-medium">{result.url}</span>
              </p>
              <p className="text-sm text-slate-500 mt-1">
                {result.totalViolations} issue{result.totalViolations !== 1 ? "s" : ""} found across {result.totalPasses + result.totalViolations} checks
              </p>
            </div>

            {/* Categories */}
            <div className="grid gap-4 md:grid-cols-2">
              {Object.entries(result.categories).map(([key, cat]) => (
                <div
                  key={key}
                  className={`p-6 rounded-xl border ${
                    cat.status === "pass"
                      ? "bg-emerald-950/20 border-emerald-800/50"
                      : cat.status === "warning"
                      ? "bg-amber-950/20 border-amber-800/50"
                      : "bg-red-950/20 border-red-800/50"
                  }`}
                >
                  <div className="flex items-center gap-3 mb-3">
                    <span className="text-slate-400">{CATEGORY_ICONS[key]}</span>
                    <h3 className="font-semibold text-lg flex-1">{cat.label}</h3>
                    <StatusIcon status={cat.status} />
                  </div>
                  <p className="text-sm text-slate-400 mb-3">{cat.description}</p>
                  {cat.issues.length > 0 && (
                    <div className="space-y-2">
                      {cat.issues.map((issue, i) => (
                        <div key={i} className="text-sm bg-slate-900/50 rounded-lg p-3">
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-slate-300">{issue.help}</p>
                            {issue.impact && (
                              <span
                                className={`text-xs px-2 py-0.5 rounded-full flex-shrink-0 ${
                                  issue.impact === "critical"
                                    ? "bg-red-900 text-red-300"
                                    : issue.impact === "serious"
                                    ? "bg-orange-900 text-orange-300"
                                    : "bg-amber-900 text-amber-300"
                                }`}
                              >
                                {issue.impact}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-500 mt-1">
                            Found on {issue.nodes} element{issue.nodes !== 1 ? "s" : ""}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                  {cat.issues.length === 0 && (
                    <p className="text-sm text-emerald-400">No issues detected</p>
                  )}
                </div>
              ))}
            </div>

            {/* Lead Capture */}
            <div className="max-w-lg mx-auto">
              <LeadCaptureForm url={result.url} />
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800 mt-20">
        <div className="max-w-5xl mx-auto px-4 py-8 text-center text-slate-500 text-sm">
          Built by Egmer Marketing — Custom-coded, accessible websites for small businesses
        </div>
      </footer>
    </div>
  );
}
