import { NextRequest, NextResponse } from "next/server";
import puppeteer from "puppeteer";
import { AxeResults } from "axe-core";

// Categories we care about for WCAG 2.1 AA
const CATEGORY_MAP: Record<string, { label: string; description: string; tags: string[] }> = {
  "alt-text": {
    label: "Image Alt Text",
    description: "Images must have alternative text so screen readers can describe them to visually impaired users.",
    tags: ["cat.text-alternatives"],
  },
  contrast: {
    label: "Color Contrast",
    description: "Text must have sufficient contrast against its background to be readable by people with low vision.",
    tags: ["cat.color"],
  },
  headings: {
    label: "Heading Structure",
    description: "Headings should follow a logical order (h1, h2, h3...) to help users navigate the page structure.",
    tags: ["cat.semantics"],
  },
  forms: {
    label: "Form Labels",
    description: "All form inputs need labels so users know what information to enter, especially when using assistive technology.",
    tags: ["cat.forms"],
  },
  links: {
    label: "Link Text",
    description: "Links should have descriptive text that makes sense out of context, not just 'click here' or 'read more'.",
    tags: ["cat.name-role-value"],
  },
  keyboard: {
    label: "Keyboard Navigation",
    description: "All interactive elements must be usable with a keyboard alone for users who cannot use a mouse.",
    tags: ["cat.keyboard"],
  },
};

function categorizeViolations(results: AxeResults) {
  const categories: Record<
    string,
    { label: string; description: string; status: "pass" | "warning" | "fail"; issues: Array<{ id: string; help: string; helpUrl: string; impact: string | null; nodes: number }> }
  > = {};

  // Initialize all categories as passing
  for (const [key, cat] of Object.entries(CATEGORY_MAP)) {
    categories[key] = { label: cat.label, description: cat.description, status: "pass", issues: [] };
  }

  for (const violation of results.violations) {
    for (const [key, cat] of Object.entries(CATEGORY_MAP)) {
      const matchesTag = violation.tags.some((t) => cat.tags.some((ct) => t.includes(ct)));
      if (matchesTag) {
        const issue = {
          id: violation.id,
          help: violation.help,
          helpUrl: violation.helpUrl,
          impact: violation.impact ?? null,
          nodes: violation.nodes.length,
        };
        categories[key].issues.push(issue);
        if (violation.impact === "critical" || violation.impact === "serious") {
          categories[key].status = "fail";
        } else if (categories[key].status !== "fail") {
          categories[key].status = "warning";
        }
      }
    }
  }

  return categories;
}

function calculateGrade(categories: ReturnType<typeof categorizeViolations>): { grade: string; score: number } {
  const entries = Object.values(categories);
  const total = entries.length;
  let points = 0;
  for (const cat of entries) {
    if (cat.status === "pass") points += 100;
    else if (cat.status === "warning") points += 60;
    else points += 20;
  }
  const score = Math.round(points / total);
  let grade = "F";
  if (score >= 90) grade = "A";
  else if (score >= 80) grade = "B";
  else if (score >= 70) grade = "C";
  else if (score >= 50) grade = "D";
  return { grade, score };
}

export async function POST(req: NextRequest) {
  try {
    const { url } = await req.json();
    if (!url || typeof url !== "string") {
      return NextResponse.json({ error: "URL is required" }, { status: 400 });
    }

    // Validate URL
    let parsedUrl: URL;
    try {
      parsedUrl = new URL(url.startsWith("http") ? url : `https://${url}`);
    } catch {
      return NextResponse.json({ error: "Invalid URL" }, { status: 400 });
    }

    const browser = await puppeteer.launch({
      headless: true,
      args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-dev-shm-usage"],
    });

    try {
      const page = await browser.newPage();
      await page.setViewport({ width: 1280, height: 720 });
      await page.goto(parsedUrl.toString(), { waitUntil: "networkidle2", timeout: 30000 });

      // Inject axe-core and run
      const axeSource = require("axe-core").source;
      await page.evaluate(axeSource);
      const axeResults: AxeResults = await page.evaluate(() => {
        // @ts-expect-error axe is injected globally
        return window.axe.run(document, {
          runOnly: {
            type: "tag",
            values: ["wcag2a", "wcag2aa", "wcag21aa", "best-practice"],
          },
        });
      });

      const categories = categorizeViolations(axeResults);
      const { grade, score } = calculateGrade(categories);

      return NextResponse.json({
        url: parsedUrl.toString(),
        grade,
        score,
        categories,
        totalViolations: axeResults.violations.length,
        totalPasses: axeResults.passes.length,
      });
    } finally {
      await browser.close();
    }
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Scan failed";
    console.error("Scan error:", message);
    return NextResponse.json({ error: `Scan failed: ${message}` }, { status: 500 });
  }
}
