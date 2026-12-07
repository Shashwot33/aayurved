"use client";

export default function DeleteReviewForm({
  id,
  action,
}: {
  id: string;
  action: (formData: FormData) => void | Promise<void>;
}) {
  return (
    <form action={action} onSubmit={(event) => {
      if (!window.confirm("Delete this review permanently?")) event.preventDefault();
    }}>
      <input type="hidden" name="id" value={id} />
      <button type="submit" className="min-h-10 rounded-full border border-primary px-4 text-sm font-semibold text-primary">
        Delete
      </button>
    </form>
  );
}
