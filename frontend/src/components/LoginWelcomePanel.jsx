import { Activity, BookOpen, CalendarDays, CircleAlert } from "lucide-react";
import campusIllustration from "../assets/campus-pulse-login.png";
import BrandLogo from "./BrandLogo";

const defaultItems = [
  { icon: CircleAlert, label: "Raise an issue" },
  { icon: Activity, label: "Track updates" },
  { icon: BookOpen, label: "Find campus info" },
];

export default function LoginWelcomePanel({
  audience = "Student portal",
  title = <>Campus, in sync.</>,
  description = "One place to raise an issue, find trusted campus information, and keep up with student life.",
  items = defaultItems,
}) {
  return (
    <aside className="login-welcome-panel order-2 relative flex min-h-[350px] flex-col overflow-hidden px-6 py-7 sm:px-10 sm:py-9 lg:order-1 lg:min-h-0 lg:px-10 lg:py-9">
      <header className="relative z-10 flex items-center justify-between gap-3">
        <BrandLogo size={42} showText subtitle="IIIT Lucknow" tone="dark" />
        <span className="hidden rounded-full border border-blue-200 bg-white/75 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.15em] text-blue-800 sm:inline-flex">{audience}</span>
      </header>

      <div className="relative z-10 mt-8 max-w-md sm:mt-10 lg:mt-12">
        <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-blue-700">Campus Pulse</p>
        <h2 className="mt-2 font-display text-3xl font-semibold leading-[1.08] tracking-[-0.04em] text-ink sm:text-[38px]">{title}</h2>
        <p className="mt-3 max-w-sm text-sm leading-6 text-muted">{description}</p>
      </div>

      <div className="relative -mx-4 mt-2 min-h-[190px] flex-1 sm:-mx-6 sm:min-h-[230px] lg:-mx-8 lg:mt-0">
        <img
          src={campusIllustration}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 h-full w-full object-contain object-center"
        />
      </div>

      <div className="relative z-10 grid grid-cols-3 gap-2 border-t border-blue-200/70 pt-4">
        {items.map(({ icon: Icon, label }) => (
          <div key={label} className="flex min-w-0 items-center gap-2 text-[10px] font-semibold leading-4 text-blue-900 sm:text-xs">
            <Icon size={15} className="shrink-0 text-sea" />
            <span>{label}</span>
          </div>
        ))}
      </div>
    </aside>
  );
}
