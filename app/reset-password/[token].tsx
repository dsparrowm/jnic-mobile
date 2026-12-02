import { useLocalSearchParams } from "expo-router";
import { PasswordSetupScreen } from "@/src/components/auth/password-setup";

export default function ResetPasswordRoute() {
  const { token } = useLocalSearchParams<{ token: string }>();
  return <PasswordSetupScreen token={Array.isArray(token) ? token[0] : token} mode="reset" />;
}
