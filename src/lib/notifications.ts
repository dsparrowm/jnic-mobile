import type { NotificationRecord } from "@repo/types";

export function notificationReportId(item: NotificationRecord): string | null {
  const value = item.metadata?.reportId;
  return typeof value === "string" ? value : null;
}

export function notificationTemplateReportId(item: NotificationRecord): string | null {
  const value = item.metadata?.templateReportId;
  return typeof value === "string" ? value : null;
}

export function openNotificationTarget(
  item: NotificationRecord,
  navigate: (href: string) => void,
) {
  const templateReportId = notificationTemplateReportId(item);
  if (templateReportId) {
    navigate(`/directorate-report/${templateReportId}`);
    return;
  }
  const reportId = notificationReportId(item);
  if (reportId) {
    navigate(`/weekly/${reportId}`);
    return;
  }
  navigate("/weekly");
}
