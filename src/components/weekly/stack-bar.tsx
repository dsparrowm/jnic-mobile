import { useRouter } from "expo-router";
import { FieldTopBar } from "@/src/components/field-clarity";

export function WeeklyStackBar({
  title,
  subtitle,
  rightBadge,
}: {
  title: string;
  subtitle?: string;
  rightBadge?: { label: string; tone?: "ok" | "warn" | "gold" };
}) {
  const router = useRouter();
  return (
    <FieldTopBar
      tone="surface"
      title={title}
      subtitle={subtitle}
      onBack={() => router.back()}
      rightBadge={rightBadge}
    />
  );
}
