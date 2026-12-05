import { useRouter } from "expo-router";
import type { AuthUser } from "@/src/lib/api";
import { FieldTopBar } from "@/src/components/field-clarity";
import { formatRoleShort } from "@/src/lib/format";

export function ReportsHero({
  user,
  title,
  subtitle,
  meta,
}: {
  user: AuthUser | null;
  title: string;
  subtitle?: string;
  meta?: string | null;
  topInset: number;
  tone?: "navy" | "light";
}) {
  const router = useRouter();
  const crest = user ? formatRoleShort(user.role).slice(0, 2).toUpperCase() : "RP";
  return (
    <FieldTopBar
      tone="navy"
      title={title}
      subtitle={[subtitle, meta].filter(Boolean).join(" · ") || undefined}
      crest={crest}
      avatarUrl={user?.profilePicUrl}
      onNotifications={() => router.push("/notifications" as never)}
    />
  );
}
