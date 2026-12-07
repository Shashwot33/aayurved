import { consultationHours } from "@/lib/consultation";
import { Clock3 } from "lucide-react";

export default function DoctorHours() {
  return <div className="mt-6 flex items-start gap-3 border-t border-border pt-5">
    <Clock3 aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-accent-strong" />
    <div>
      <h3 className="font-body text-sm font-semibold text-primary">Doctor consultation hours</h3>
      <dl className="mt-2 space-y-1 text-sm text-muted">
        {consultationHours.map(({ days, time }) => (
          <div key={days} className="flex flex-wrap gap-x-3"><dt>{days}</dt><dd>{time}</dd></div>
        ))}
      </dl>
    </div>
  </div>;
}
