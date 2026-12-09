import {
  Users,
  Building2,
  ClipboardList,
  CalendarDays,
  ArrowUpRight,
} from "lucide-react";

const stats = [
  {
    title: "Total Students",
    value: "2,450",
    description: "Across all departments",
    icon: Users,
    color: "blue",
  },
  {
    title: "Departments",
    value: "12",
    description: "Academic departments",
    icon: Building2,
    color: "indigo",
  },
  {
    title: "Pending Complaints",
    value: "48",
    description: "Awaiting resolution",
    icon: ClipboardList,
    color: "amber",
  },
  {
    title: "Upcoming Events",
    value: "3",
    description: "Scheduled campus events",
    icon: CalendarDays,
    color: "emerald",
  },
];

const complaintStats = [
  { label: "Pending", value: 48, color: "bg-amber-500" },
  { label: "In Progress", value: 32, color: "bg-blue-600" },
  { label: "Resolved", value: 120, color: "bg-emerald-500" },
];

const upcomingEvents = [
  {
    title: "Annual Cultural Fest",
    date: "12 Dec 2026",
    venue: "Main Auditorium",
    category: "Cultural",
  },
  {
    title: "Technical Symposium",
    date: "18 Dec 2026",
    venue: "Academic Block",
    category: "Academic",
  },
  {
    title: "Sports Meet",
    date: "22 Dec 2026",
    venue: "Sports Ground",
    category: "Sports",
  },
];

const announcements = [
  {
    title: "Semester Registration",
    description:
      "Registration details and deadlines for the upcoming semester.",
    date: "Today",
  },
  {
    title: "Campus Maintenance",
    description: "Scheduled maintenance work in selected campus areas.",
    date: "Yesterday",
  },
  {
    title: "Holiday Notice",
    description: "Updated academic calendar and holiday information.",
    date: "2 days ago",
  },
];

const recentActivity = [
  "A new campus complaint was submitted.",
  "A complaint was marked as resolved.",
  "An upcoming college event was scheduled.",
];

export default function CollegeOverview() {
  const totalComplaints = complaintStats.reduce(
    (total, item) => total + item.value,
    0,
  );

  return (
    <div className="space-y-8">
      {/* Welcome Header */}
      <section>
        <h1 className="text-2xl font-bold text-slate-900">College Overview</h1>
        <p className="text-sm text-slate-500 mt-1">
          Here's what's happening across your campus today.
        </p>
      </section>

      {/* Statistics Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        {stats.map((item) => {
          const Icon = item.icon;

          const iconColors = {
            blue: "bg-blue-100 text-blue-700",
            indigo: "bg-indigo-100 text-indigo-700",
            amber: "bg-amber-100 text-amber-700",
            emerald: "bg-emerald-100 text-emerald-700",
          };

          return (
            <div
              key={item.title}
              className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <div className={`p-3 rounded-xl ${iconColors[item.color]}`}>
                  <Icon size={22} />
                </div>

                <ArrowUpRight size={18} className="text-slate-400" />
              </div>

              <p className="text-sm text-slate-500 mt-5">{item.title}</p>

              <h2 className="text-3xl font-bold text-slate-900 mt-1">
                {item.value}
              </h2>

              <p className="text-xs text-slate-400 mt-2">{item.description}</p>
            </div>
          );
        })}
      </section>

      {/* Complaint Overview */}
      <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Complaint Overview
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              Summary of campus complaints
            </p>
          </div>

          <span className="text-sm font-semibold text-slate-700">
            {totalComplaints} Total
          </span>
        </div>

        <div className="flex h-3 rounded-full overflow-hidden bg-slate-100">
          {complaintStats.map((item) => (
            <div
              key={item.label}
              className={item.color}
              style={{ width: `${(item.value / totalComplaints) * 100}%` }}
            />
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 mt-6">
          {complaintStats.map((item) => (
            <div key={item.label} className="flex items-center gap-3">
              <span className={`w-3 h-3 rounded-full ${item.color}`} />

              <div>
                <p className="text-sm text-slate-500">{item.label}</p>
                <p className="text-xl font-bold text-slate-900">{item.value}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Upcoming Events and Announcements */}
      <section className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Upcoming Events */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Upcoming Events
              </h2>
              <p className="text-sm text-slate-500 mt-1">
                What's happening on campus
              </p>
            </div>
            <CalendarDays className="text-blue-700" size={22} />
          </div>

          <div className="space-y-4">
            {upcomingEvents.map((event) => (
              <div
                key={event.title}
                className="flex items-start justify-between gap-3 p-3 rounded-xl bg-slate-50"
              >
                <div>
                  <h3 className="text-sm font-semibold text-slate-800">
                    {event.title}
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">{event.venue}</p>
                  <span className="inline-block mt-2 text-xs text-blue-800 bg-blue-100 px-2 py-1 rounded-full">
                    {event.category}
                  </span>
                </div>

                <span className="text-xs font-semibold text-slate-600 whitespace-nowrap">
                  {event.date}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Announcements */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Recent Announcements
              </h2>
              <p className="text-sm text-slate-500 mt-1">
                Important college updates
              </p>
            </div>
            <span className="text-blue-700 text-xl">📢</span>
          </div>

          <div className="space-y-4">
            {announcements.map((announcement) => (
              <div
                key={announcement.title}
                className="border-b border-slate-100 pb-4 last:border-0"
              >
                <div className="flex justify-between gap-3">
                  <h3 className="text-sm font-semibold text-slate-800">
                    {announcement.title}
                  </h3>
                  <span className="text-xs text-slate-400 whitespace-nowrap">
                    {announcement.date}
                  </span>
                </div>

                <p className="text-xs text-slate-500 mt-2 leading-relaxed">
                  {announcement.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Recent Campus Activity */}
      <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
        <h2 className="text-lg font-bold text-slate-900">
          Recent Campus Activity
        </h2>
        <p className="text-sm text-slate-500 mt-1 mb-5">
          A snapshot of recent administrative activity
        </p>

        <div className="space-y-4">
          {recentActivity.map((activity, index) => (
            <div key={index} className="flex items-center gap-3">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-600 shrink-0" />
              <p className="text-sm text-slate-600">{activity}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
