import type { Metadata } from "next";
import { InboxDashboardClient } from "@/components/inbox/InboxDashboardClient";
import { getAuthenticatedUser } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Moderation Inbox — PaperCard",
  description:
    "Review direct messages, guestbook notes, doodles, and media recommendations.",
};

export const dynamic = "force-dynamic";

export default async function DashboardInboxPage() {
  const user = await getAuthenticatedUser();
  const devAuthAvailable =
    process.env.NODE_ENV !== "production" ||
    !process.env.DATABASE_URL ||
    !process.env.RESEND_API_KEY;

  return (
    <InboxDashboardClient
      initialUser={
        user
          ? {
              id: user.id,
              email: user.email,
              name: user.name,
            }
          : null
      }
      devAuthAvailable={devAuthAvailable}
    />
  );
}
