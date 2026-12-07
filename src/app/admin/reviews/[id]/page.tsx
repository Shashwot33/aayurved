import Link from "next/link";
import { randomUUID } from "node:crypto";
import { notFound, redirect } from "next/navigation";
import { getStaffAccess } from "@/lib/admin/auth";
import { reviewRepo } from "@/lib/db";
import { hasProductionLocalStore } from "@/lib/reviews/server";
import { maxVideoMB } from "@/lib/storage/media";
import StaffShell from "../../StaffShell";
import { LocalReviewWarning } from "../ReviewHealth";
import ReviewForm from "../ReviewForm";
import { secondaryClass } from "../styles";

export default async function EditReviewPage({ params }: { params: Promise<{ id: string }> }) {
  const access = await getStaffAccess();
  if (access.status !== "authorized") redirect("/admin/login");
  const { id } = await params;
  const creating = id === "new";
  if (!creating && !/^[a-f0-9-]{36}$/.test(id)) notFound();
  let unavailable = false;
  const review = creating ? null : await reviewRepo.getById(id).catch((error) => {
    console.error("Could not load review for editing", error);
    unavailable = true;
    return null;
  });
  if (!creating && !review && !unavailable) notFound();

  return (
    <StaffShell name={access.name}>
      <Link href="/admin/reviews" className={secondaryClass}>Back to reviews</Link>
      <LocalReviewWarning />
      <section className="mt-5 rounded-lg border border-border bg-surface p-3">
        <div className="rounded-md border border-accent/60 p-4 sm:p-6">
          <h1 className="font-heading text-4xl text-primary">{creating ? "Add a review" : "Edit review"}</h1>
          {unavailable ? <p role="alert" className="mt-4">The review could not be loaded.</p> : (
            <ReviewForm id={review?.id ?? randomUUID()} review={review ?? undefined} maximum={maxVideoMB()}
              blocked={hasProductionLocalStore() && process.env.ALLOW_LOCAL_STORE !== "true"} />
          )}
        </div>
      </section>
    </StaffShell>
  );
}
