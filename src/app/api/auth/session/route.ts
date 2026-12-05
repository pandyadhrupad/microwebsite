import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUserFromRequest } from "@/lib/auth";
import { listPagesForUser } from "@/lib/pages";

export async function GET(request: NextRequest) {
  const user = await getAuthenticatedUserFromRequest(request);
  const devAuthAvailable =
    process.env.NODE_ENV !== "production" ||
    !process.env.DATABASE_URL ||
    !process.env.RESEND_API_KEY;

  if (!user) {
    return NextResponse.json({
      authenticated: false,
      user: null,
      pages: [],
      devAuthAvailable,
    });
  }

  const pages = await listPagesForUser(user.id);
  return NextResponse.json({
    authenticated: true,
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
    },
    pages,
    devAuthAvailable,
  });
}
