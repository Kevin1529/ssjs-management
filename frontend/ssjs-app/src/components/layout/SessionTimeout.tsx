"use client";

import SessionTimeoutModal from "@/components/ui/SessionTimeoutModal";
import { useAuthRole } from "@/hooks/useAuthRole";
import { useSessionTimeout } from "@/hooks/useSessionTimeout";

/** Mounted once in the root layout. Renders nothing until a session is close to ending. */
export default function SessionTimeout() {
  const role = useAuthRole();
  const session = useSessionTimeout(role);

  if (session.phase !== "warning" && session.phase !== "expired") return null;

  return (
    <SessionTimeoutModal
      phase={session.phase}
      secondsLeft={session.secondsLeft}
      canExtend={session.canExtend}
      reason={session.reason}
      extending={session.extending}
      loggingOut={session.loggingOut}
      error={session.error}
      onExtend={session.extend}
      onLogout={session.logout}
      onLoginAgain={session.loginAgain}
    />
  );
}
