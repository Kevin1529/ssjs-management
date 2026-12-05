/** How long before the session ends the warning modal appears. Override with NEXT_PUBLIC_SESSION_WARNING_SECONDS. */
export const SESSION_WARNING_SECONDS = Number(process.env.NEXT_PUBLIC_SESSION_WARNING_SECONDS) || 5 * 60;
