import { i18n, t } from "#lib/i18n.svelte.ts";
export function formatLastPlayed(date: number | string | Date) {
  const d = new Date(date);
  const now = new Date();

  const diffDays = Math.round(
    (now.setHours(0, 0, 0, 0) - d.setHours(0, 0, 0, 0)) / 86400000,
  );

  if (diffDays === 0) return t("common.today");
  if (diffDays === 1) return t("common.yesterday");
  if (diffDays <= 30 && diffDays > 1) {
    return t("time.daysAgo", { count: diffDays });
  }

  return d.toLocaleDateString(i18n.locale, {
    month: "short",
    day: "numeric",
    year: d.getFullYear() === now.getFullYear() ? undefined : "numeric",
  });
}

export function formatPlaytime(time: number) {
  const totalSec = Math.floor(time / 1000);
  const hours = Math.floor(totalSec / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;

  if (hours > 0) return t("time.hours", { count: hours });
  if (minutes > 0) return t("time.minutes", { count: minutes });
  return t("time.seconds", { count: seconds });
}

export function formatBytes(bytes: number) {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const exponent = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    units.length - 1,
  );
  const value = bytes / 1024 ** exponent;
  return `${value >= 100 || exponent === 0 ? Math.round(value) : value.toFixed(1)} ${units[exponent]}`;
}
