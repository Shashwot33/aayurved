"use client";

import { removeCertificate } from "./actions";
import { secondaryClass } from "../reviews/styles";

export default function DeleteCertificateForm({ id, title }: { id: string; title: string }) {
  return (
    <form action={removeCertificate} onSubmit={(event) => {
      if (!window.confirm(`Delete “${title}” from Our credentials?`)) event.preventDefault();
    }}>
      <input type="hidden" name="id" value={id} />
      <button type="submit" className={secondaryClass} aria-label={`Delete ${title}`}>Delete</button>
    </form>
  );
}
