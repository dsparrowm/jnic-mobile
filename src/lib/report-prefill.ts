import type { AuthUser, MyReportTemplate, ReportTemplateField } from "@/src/lib/api";

type TemplateScope = MyReportTemplate["scopes"][number];

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

function normalise(label: string): string {
  return label
    .toLowerCase()
    .replace(/\(.*?\)/g, "")
    .replace(/[/–—]/g, " and ")
    .replace(/\s+/g, " ")
    .trim();
}

function formatMonth(periodKey: string): string {
  const match = /^(\d{4})-(\d{2})$/.exec(periodKey);
  if (!match) return periodKey;
  return `${MONTHS[Number(match[2]) - 1]} ${match[1]}`;
}

function formatWeekEnding(periodKey: string): string {
  const match = /^(\d{4})-W(\d{1,2})$/.exec(periodKey);
  if (!match) return periodKey;
  const year = Number(match[1]);
  const week = Number(match[2]);
  const jan4 = new Date(Date.UTC(year, 0, 4));
  const mondayOffset = (jan4.getUTCDay() + 6) % 7;
  const firstMonday = new Date(jan4);
  firstMonday.setUTCDate(jan4.getUTCDate() - mondayOffset);
  const sunday = new Date(firstMonday);
  sunday.setUTCDate(firstMonday.getUTCDate() + (week - 1) * 7 + 6);
  return `${sunday.getUTCDate()} ${MONTHS[sunday.getUTCMonth()].slice(0, 3)} ${sunday.getUTCFullYear()}`;
}

function periodLabel(periodKey: string, cadence: MyReportTemplate["cadence"]): string {
  if (cadence === "MONTHLY") return formatMonth(periodKey);
  if (cadence === "WEEKLY") return formatWeekEnding(periodKey);
  if (cadence === "QUARTERLY") {
    const match = /^(\d{4})-Q(\d)$/.exec(periodKey);
    return match ? `Q${match[2]} ${match[1]}` : periodKey;
  }
  return periodKey;
}

function scopeParts(scope: TemplateScope | undefined, user: AuthUser) {
  const [unitFromLabel, branchFromLabel] = scope?.label.split(" — ") ?? [];
  const unitName = scope?.unitName ?? (scope?.serviceUnitId ? unitFromLabel : undefined);
  const branchName = scope?.branchName ?? branchFromLabel ?? user.branchName ?? undefined;
  const location =
    scope?.branchAddress?.trim() ||
    scope?.stateName ||
    user.stateName ||
    undefined;
  return { unitName, branchName, location };
}

function formatLagosToday(): string {
  const wat = new Date(Date.now() + 60 * 60 * 1000);
  return `${wat.getUTCDate()} ${MONTHS[wat.getUTCMonth()].slice(0, 3)} ${wat.getUTCFullYear()}`;
}

function preparedBy(user: AuthUser, label: string): string {
  const lower = label.toLowerCase();
  if (lower.includes("phone")) return [user.name, user.phone].filter(Boolean).join(", ");
  if (lower.includes("date")) return [user.name, formatLagosToday()].filter(Boolean).join(", ");
  return user.name;
}

function territorialRole(user: AuthUser): string {
  return user.role
    .toLowerCase()
    .replace(/_/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function autoValue(
  field: ReportTemplateField,
  template: MyReportTemplate,
  scope: TemplateScope | undefined,
  user: AuthUser,
  periodKey: string,
): string | null {
  const label = normalise(field.label);
  const { unitName, branchName, location } = scopeParts(scope, user);
  const period = periodLabel(periodKey, template.cadence);
  const branchLocation = [branchName, location].filter(Boolean).join(" · ");
  const deskName = scope?.deskId ? scope.label : user.directorate?.deskName;

  if (label.startsWith("prepared by")) return preparedBy(user, field.label) || null;
  if (label === "branch and location") return branchLocation || null;
  if (label === "branch and unit") {
    return [branchName, unitName].filter(Boolean).join(" · ") || null;
  }
  if (label === "unit and week ending") {
    return [unitName, `week ending ${formatWeekEnding(periodKey)}`].filter(Boolean).join(" · ");
  }
  if (label === "month") return template.cadence === "MONTHLY" ? period : null;
  if (label === "desk and month") {
    return [deskName, formatMonth(periodKey)].filter(Boolean).join(" · ") || null;
  }
  if (label === "directorate and month") {
    return `${template.directorate.name} · ${formatMonth(periodKey)}`;
  }
  if (label === "directorate and quarter") {
    return `${template.directorate.name} · ${period}`;
  }
  if (label === "directorate and year") {
    return `${template.directorate.name} · ${periodKey}`;
  }
  if (label === "directorate and desk") {
    return [template.directorate.name, deskName].filter(Boolean).join(" · ") || null;
  }
  if (label === "name and territorial role and location" || label === "name territorial role and location") {
    return [user.name, territorialRole(user), branchLocation].filter(Boolean).join(" · ") || null;
  }
  return null;
}

export function buildTemplatePrefill(
  template: MyReportTemplate,
  scope: TemplateScope | undefined,
  user: AuthUser,
  periodKey: string,
): Record<string, string> {
  const values: Record<string, string> = {};
  for (const field of template.fields) {
    const value = autoValue(field, template, scope, user, periodKey);
    if (value) values[field.key] = value;
  }
  return values;
}

export function hasTemplatePrefill(template: MyReportTemplate): boolean {
  return template.fields.some((field) => {
    const label = normalise(field.label);
    return (
      label.startsWith("prepared by") ||
      label === "branch and location" ||
      label === "branch and unit" ||
      label === "unit and week ending" ||
      label === "month" ||
      label === "desk and month" ||
      label === "directorate and month" ||
      label === "directorate and quarter" ||
      label === "directorate and year" ||
      label === "directorate and desk" ||
      label === "name and territorial role and location" ||
      label === "name territorial role and location"
    );
  });
}
