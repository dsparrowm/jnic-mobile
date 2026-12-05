import type { MyReportTemplate } from "@/src/lib/api";

type TemplateCode = "D1" | "D2" | "D3" | "D4" | "D5" | "D6";

const LABELS: Record<TemplateCode, { title: string; route: string; purpose: string; short: string }> = {
  D1: {
    title: "Weekly Service Unit Report",
    route: "Unit Coordinator → Desk Head",
    purpose: "weekly unit activities, results and support needs",
    short: "Weekly unit",
  },
  D2: {
    title: "Monthly Service Unit Report",
    route: "Unit Coordinator → Desk Head",
    purpose: "monthly unit results, tasks and support needs",
    short: "Monthly unit",
  },
  D3: {
    title: "Monthly Desk Report",
    route: "Desk Head → Director",
    purpose: "monthly desk performance, challenges and priorities",
    short: "Monthly desk",
  },
  D4: {
    title: "Monthly Directorate Report",
    route: "Director → Resident Pastor",
    purpose: "monthly directorate performance and decisions needed",
    short: "Monthly directorate",
  },
  D5: {
    title: "Quarterly Council Review",
    route: "Director → Executive Council",
    purpose: "quarterly achievements, risks, decisions and next-quarter priorities",
    short: "Quarterly council",
  },
  D6: {
    title: "Annual Directorate Report",
    route: "Director → Senior Pastor",
    purpose: "annual achievements, lessons, recommendations and next-year plans",
    short: "Annual directorate",
  },
};

function meta(code?: string | null) {
  return code && code in LABELS ? LABELS[code as TemplateCode] : null;
}

export function templateTitle(template: { code?: string | null; name?: string | null }): string {
  return meta(template.code)?.title ?? template.name ?? "Directorate report";
}

export function templateRoute(template: { code?: string | null }): string | null {
  return meta(template.code)?.route ?? null;
}

export function templatePurpose(template: { code?: string | null }): string | null {
  return meta(template.code)?.purpose ?? null;
}

export function templateShortLabel(code?: string | null): string {
  return meta(code)?.short ?? "Directorate";
}

export function friendlyFieldLabel(label: string): string {
  return label.replace(
    /D1 and D2 reports/gi,
    "weekly and monthly service-unit reports",
  );
}

export function templateDueLabel(template: MyReportTemplate): string {
  if (template.cadence === "WEEKLY") return "Due Mondays before 12:00";
  if (template.cadence === "MONTHLY") {
    if (!template.dueDay) return "Due monthly";
    const suffix = template.dueDay === 1 ? "st" : template.dueDay === 2 ? "nd" : template.dueDay === 3 ? "rd" : "th";
    return `Due on the ${template.dueDay}${suffix} monthly`;
  }
  if (template.cadence === "QUARTERLY") return "Due before each quarterly council";
  return "Due after the year ends";
}
