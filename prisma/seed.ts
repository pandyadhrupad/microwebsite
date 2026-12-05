import { PrismaClient, GuestbookStatus, SubmissionKind } from "@prisma/client";
import {
  DEMO_PAGE_DOCUMENT,
  DEMO_PAGE_HANDLE,
  DEMO_PAGE_TITLE,
} from "../src/data/demo-page";

const prisma = new PrismaClient();

async function main() {
  const demoOwnerEmail = "demo-owner@example.invalid";

  const user = await prisma.user.upsert({
    where: { email: demoOwnerEmail },
    update: { name: "Mina Park" },
    create: {
      email: demoOwnerEmail,
      name: "Mina Park",
    },
  });

  const page = await prisma.page.upsert({
    where: { handle: DEMO_PAGE_HANDLE },
    update: {
      title: DEMO_PAGE_TITLE,
      publishedJson: DEMO_PAGE_DOCUMENT,
      draftJson: DEMO_PAGE_DOCUMENT,
      isPublished: true,
      publishedAt: new Date(),
    },
    create: {
      handle: DEMO_PAGE_HANDLE,
      userId: user.id,
      title: DEMO_PAGE_TITLE,
      publishedJson: DEMO_PAGE_DOCUMENT,
      draftJson: DEMO_PAGE_DOCUMENT,
      isPublished: true,
      publishedAt: new Date(),
    },
  });

  const existingSubmissions = await prisma.visitorSubmission.count({
    where: { pageId: page.id },
  });

  if (existingSubmissions === 0) {
    await prisma.visitorSubmission.createMany({
      data: [
        {
          pageId: page.id,
          kind: SubmissionKind.GUESTBOOK,
          senderName: "Kai",
          message: "Love the tactile paper texture and sticker layout!",
          stamp: "✨",
          pinned: true,
          status: GuestbookStatus.APPROVED,
          ipHash: "seeded-entry-approved",
          moderatedAt: new Date(),
        },
        {
          pageId: page.id,
          kind: SubmissionKind.GUESTBOOK,
          senderName: "Sora",
          message: "Pending moderation entry — should stay hidden publicly.",
          stamp: "☕",
          status: GuestbookStatus.PENDING,
          ipHash: "seeded-entry-pending",
        },
      ],
    });
  }

  console.log(`Seeded /${page.handle} (id: ${page.id})`);
}

main()
  .catch((error) => {
    console.error("Failed to seed database:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
