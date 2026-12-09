
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Copy,
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  MapPin,
  CalendarDays,
  Search,
  Filter,
  ArrowUpRight,
} from "lucide-react";

const duplicateGroups = [
  {
    id: "DUP-001",
    similarity: 94,
    location: "Hostel Block A",
    detected: "Dec 8, 2026",
    complaints: [
      {
        id: 1042,
        title: "Wi-Fi not working in hostel rooms",
        description:
          "Students are unable to connect to the Wi-Fi network in several rooms. The connection keeps dropping.",
        category: "Connectivity & Internet",
        department: "IT Department",
        status: "Received",
        priority: "High",
      },
      {
        id: 1038,
        title: "Internet connectivity issue in Hostel A",
        description:
          "Wi-Fi connection is frequently unavailable for students staying in Hostel A.",
        category: "Connectivity & Internet",
        department: "IT Department",
        status: "Under Review",
        priority: "Medium",
      },
    ],
  },
  {
    id: "DUP-002",
    similarity: 87,
    location: "Academic Block 2",
    detected: "Dec 7, 2026",
    complaints: [
      {
        id: 1040,
        title: "Water leakage near classroom 204",
        description:
          "Water is leaking from the ceiling near classroom 204, causing inconvenience.",
        category: "Water & Plumbing",
        department: "Plumbing / Maintenance",
        status: "In Progress",
        priority: "High",
      },
      {
        id: 1036,
        title: "Ceiling leakage in Academic Block 2",
        description:
          "There is a persistent water leakage problem on the second floor of Academic Block 2.",
        category: "Water & Plumbing",
        department: "Plumbing / Maintenance",
        status: "Received",
        priority: "Medium",
      },
    ],
  },
];

const statusStyles = {
  Received: "bg-amber-50 text-amber-700",
  "Under Review": "bg-blue-50 text-blue-700",
  "In Progress": "bg-violet-50 text-violet-700",
  Resolved: "bg-emerald-50 text-emerald-700",
  Rejected: "bg-red-50 text-red-700",
};

export default function DuplicateComplaints() {
  const navigate = useNavigate();
  const [reviewedGroups, setReviewedGroups] = useState([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");

  const visibleGroups = duplicateGroups.filter((group) => {
    const matchesSearch =
      group.id.toLowerCase().includes(search.toLowerCase()) ||
      group.location.toLowerCase().includes(search.toLowerCase()) ||
      group.complaints.some(
        (complaint) =>
          complaint.title.toLowerCase().includes(search.toLowerCase()) ||
          String(complaint.id).includes(search)
      );

    const isReviewed = reviewedGroups.includes(group.id);
    const matchesFilter =
      filter === "All" ||
      (filter === "Pending" && !isReviewed) ||
      (filter === "Reviewed" && isReviewed);

    return matchesSearch && matchesFilter;
  });

  const markReviewed = (groupId) => {
    setReviewedGroups((previous) =>
      previous.includes(groupId)
        ? previous.filter((id) => id !== groupId)
        : [...previous, groupId]
    );
  };

  const totalMatches = duplicateGroups.length;
  const highSimilarity = duplicateGroups.filter(
    (group) => group.similarity >= 90
  ).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-sm text-slate-500 mb-2">
            <button
              onClick={() => navigate("/admin/complaints")}
              className="hover:text-blue-700"
            >
              Complaints
            </button>
            <span>/</span>
            <span className="text-slate-700">Duplicate Review</span>
          </div>

          <h1 className="text-2xl font-bold text-slate-900">
            Duplicate Complaints
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Review complaints that may describe the same campus issue.
          </p>
        </div>

        <button
          onClick={() => navigate("/admin/complaints")}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          View All Complaints
          <ArrowUpRight size={16} />
        </button>
      </div>

      {/* Demo notice */}
      <div className="flex items-start gap-3 rounded-xl border border-blue-100 bg-blue-50 p-4">
        <AlertTriangle className="mt-0.5 shrink-0 text-blue-600" size={19} />
        <div>
          <p className="text-sm font-semibold text-blue-900">
            Potential matches — review before taking action
          </p>
          <p className="mt-1 text-xs leading-relaxed text-blue-800">
            These are illustrative demo matches for the interface. Similarity
            scores and review states are not live backend results.
          </p>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <SummaryCard
          label="Potential Duplicate Groups"
          value={totalMatches}
          icon={<Copy size={20} />}
          color="blue"
        />
        <SummaryCard
          label="High Similarity (90%+)"
          value={highSimilarity}
          icon={<AlertTriangle size={20} />}
          color="amber"
        />
        <SummaryCard
          label="Reviewed Groups"
          value={reviewedGroups.length}
          icon={<CheckCircle2 size={20} />}
          color="emerald"
        />
      </div>

      {/* Search and filters */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-md">
          <Search
            size={17}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by complaint ID, title or location..."
            className="w-full rounded-lg border border-slate-200 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          />
        </div>

        <div className="flex items-center gap-2">
          <Filter size={16} className="text-slate-500" />
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-blue-500"
          >
            <option value="All">All Groups</option>
            <option value="Pending">Pending Review</option>
            <option value="Reviewed">Reviewed</option>
          </select>
        </div>
      </div>

      {/* Duplicate groups */}
      <div className="space-y-5">
        {visibleGroups.map((group) => {
          const isReviewed = reviewedGroups.includes(group.id);

          return (
            <div
              key={group.id}
              className="overflow-hidden rounded-xl border border-slate-200 bg-white"
            >
              <div className="flex flex-col gap-3 border-b border-slate-100 bg-slate-50/70 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="rounded-md bg-slate-200 px-2.5 py-1 text-xs font-bold text-slate-700">
                    {group.id}
                  </span>

                  <span className="flex items-center gap-1.5 text-xs text-slate-500">
                    <MapPin size={14} />
                    {group.location}
                  </span>

                  <span className="flex items-center gap-1.5 text-xs text-slate-500">
                    <CalendarDays size={14} />
                    Detected {group.detected}
                  </span>
                </div>

                <span
                  className={`inline-flex w-fit items-center rounded-full px-3 py-1 text-xs font-semibold ${
                    isReviewed
                      ? "bg-emerald-100 text-emerald-700"
                      : "bg-amber-100 text-amber-800"
                  }`}
                >
                  {isReviewed ? "Reviewed" : "Pending Review"}
                </span>
              </div>

              <div className="p-4 sm:p-5">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-semibold text-slate-900">
                      Possible duplicate match
                    </h2>
                    <p className="mt-1 text-xs text-slate-500">
                      {group.complaints.length} complaints in this group
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="text-2xl font-bold text-blue-700">
                      {group.similarity}%
                    </p>
                    <p className="text-xs text-slate-500">
                      Demo similarity score
                    </p>
                  </div>
                </div>

                <div className="mb-5 h-2 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-blue-600"
                    style={{ width: `${group.similarity}%` }}
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                  {group.complaints.map((complaint, index) => (
                    <div
                      key={complaint.id}
                      className="rounded-xl border border-slate-200 p-4"
                    >
                      <div className="mb-3 flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-500">
                          {index === 0 ? "COMPLAINT A" : "COMPLAINT B"}
                        </span>
                        <span className="text-xs font-semibold text-slate-500">
                          #{complaint.id}
                        </span>
                      </div>

                      <h3 className="font-semibold leading-snug text-slate-900">
                        {complaint.title}
                      </h3>

                      <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-slate-500">
                        {complaint.description}
                      </p>

                      <div className="mt-4 flex flex-wrap gap-2">
                        <span className="rounded-md bg-slate-100 px-2 py-1 text-xs text-slate-600">
                          {complaint.category}
                        </span>
                        <span className="rounded-md bg-slate-100 px-2 py-1 text-xs text-slate-600">
                          {complaint.priority} Priority
                        </span>
                      </div>

                      <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                            statusStyles[complaint.status] ||
                            "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {complaint.status}
                        </span>

                        <button
                          onClick={() =>
                            navigate(`/admin/complaints/${complaint.id}`)
                          }
                          className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:text-blue-900"
                        >
                          View Details
                          <ExternalLink size={13} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-5 flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-xs text-slate-500">
                    Review both complaints before deciding whether they
                    represent the same issue.
                  </p>

                  <button
                    onClick={() => markReviewed(group.id)}
                    className={`inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition ${
                      isReviewed
                        ? "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                        : "bg-blue-700 text-white hover:bg-blue-800"
                    }`}
                  >
                    <CheckCircle2 size={16} />
                    {isReviewed ? "Undo Review" : "Mark as Reviewed"}
                  </button>
                </div>
              </div>
            </div>
          );
        })}

        {visibleGroups.length === 0 && (
          <div className="rounded-xl border border-slate-200 bg-white px-4 py-14 text-center">
            <Copy size={30} className="mx-auto text-slate-300" />
            <h3 className="mt-3 font-semibold text-slate-800">
              No matching groups found
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              Try changing your search or filter.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

function SummaryCard({ label, value, icon, color }) {
  const colors = {
    blue: "bg-blue-50 text-blue-700",
    amber: "bg-amber-50 text-amber-700",
    emerald: "bg-emerald-50 text-emerald-700",
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-500">{label}</p>
        <div className={`rounded-lg p-2.5 ${colors[color]}`}>{icon}</div>
      </div>
      <p className="mt-3 text-2xl font-bold text-slate-900">{value}</p>
    </div>
  );
}
