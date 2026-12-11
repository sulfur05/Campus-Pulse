import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Search,
  ClipboardList,
  AlertCircle,
  XCircle,
  ArrowUpDown,
  RotateCcw,
  SlidersHorizontal,
} from "lucide-react";

import { getAllComplaints } from "../../api/adminComplaints";
import AdminStatusBadge from "../../components/admin/AdminStatusBadge";

const STATUSES = [
  "Received",
  "Under Review",
  "In Progress",
  "Resolved",
  "Rejected",
];

const PRIORITIES = ["Critical", "High", "Medium", "Low"];

const PRIORITY_STYLES = {
  Critical: "bg-red-50 text-red-700 border-red-200",
  High: "bg-orange-50 text-orange-700 border-orange-200",
  Medium: "bg-amber-50 text-amber-700 border-amber-200",
  Low: "bg-slate-100 text-slate-600 border-slate-200",
};

function formatDate(date) {
  if (!date) return "—";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return "—";

  return parsed.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function StatCard({ title, value, onClick, active }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`min-w-0 px-4 py-3 text-left transition-colors sm:px-5 ${active ? "bg-amber-50/70" : "hover:bg-slate-50"}`}
    >
      <p className={`truncate text-xs font-medium ${active ? "text-amber-900" : "text-slate-500"}`}>{title}</p>
      <p className="mt-1 font-display text-2xl font-semibold tabular-nums text-ink">{value}</p>
    </button>
  );
}

export default function AllComplaints() {
  const navigate = useNavigate();

  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [priorityFilter, setPriorityFilter] = useState("All");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [departmentFilter, setDepartmentFilter] = useState("All");
  const [locationFilter, setLocationFilter] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [sortOrder, setSortOrder] = useState("newest");
  const [filtersOpen, setFiltersOpen] = useState(false);

  async function loadComplaints() {
    try {
      setLoading(true);
      setError("");

      const data = await getAllComplaints();
      setComplaints(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadComplaints();
  }, []);

  const categories = useMemo(
    () =>
      [...new Set(complaints.map((c) => c.category).filter(Boolean))].sort(),
    [complaints],
  );

  const departments = useMemo(
    () =>
      [...new Set(complaints.map((c) => c.department).filter(Boolean))].sort(),
    [complaints],
  );

  const filteredComplaints = useMemo(() => {
    let result = [...complaints];

    if (search.trim()) {
      const query = search.toLowerCase();

      result = result.filter((c) =>
        [
          c.id,
          c.title,
          c.description,
          c.location,
          c.student_id,
          c.category,
          c.department,
        ].some((value) =>
          String(value ?? "")
            .toLowerCase()
            .includes(query),
        ),
      );
    }

    if (statusFilter !== "All") {
      result = result.filter((c) => c.status === statusFilter);
    }

    if (priorityFilter !== "All") {
      result = result.filter((c) => c.priority === priorityFilter);
    }

    if (categoryFilter !== "All") {
      result = result.filter((c) => c.category === categoryFilter);
    }

    if (departmentFilter !== "All") {
      result = result.filter((c) => c.department === departmentFilter);
    }

    if (locationFilter.trim()) {
      result = result.filter((c) => c.location?.toLowerCase().includes(locationFilter.trim().toLowerCase()));
    }
    if (dateFrom) result = result.filter((c) => String(c.created_at).slice(0, 10) >= dateFrom);
    if (dateTo) result = result.filter((c) => String(c.created_at).slice(0, 10) <= dateTo);

    result.sort((a, b) => {
      if (sortOrder === "priority") {
        return PRIORITIES.indexOf(a.priority) - PRIORITIES.indexOf(b.priority);
      }

      const dateA = new Date(a.created_at || 0).getTime();
      const dateB = new Date(b.created_at || 0).getTime();

      return sortOrder === "oldest" ? dateA - dateB : dateB - dateA;
    });

    return result;
  }, [
    complaints,
    search,
    statusFilter,
    priorityFilter,
    categoryFilter,
    departmentFilter,
    locationFilter,
    dateFrom,
    dateTo,
    sortOrder,
  ]);

  const stats = useMemo(
    () => ({
      total: complaints.length,
      received: complaints.filter((c) => c.status === "Received").length,
      inProgress: complaints.filter((c) => c.status === "In Progress").length,
      resolved: complaints.filter((c) => c.status === "Resolved").length,
      critical: complaints.filter((c) => c.priority === "Critical").length,
    }),
    [complaints],
  );
  const extraFilterCount = [locationFilter, dateFrom, dateTo].filter(Boolean).length
    + [priorityFilter, categoryFilter, departmentFilter].filter((value) => value !== "All").length;

  function resetFilters() {
    setSearch("");
    setStatusFilter("All");
    setPriorityFilter("All");
    setCategoryFilter("All");
    setDepartmentFilter("All");
    setLocationFilter("");
    setDateFrom("");
    setDateTo("");
    setSortOrder("newest");
  }

  return (
    <div className="space-y-5">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-sea">Campus operations</p>
          <h1 className="mt-1 font-display text-3xl font-semibold tracking-[-0.035em] text-ink">Complaints</h1>
          <p className="mt-1 text-sm text-muted">Review, filter, and follow up on campus reports.</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => navigate("/admin/analytics")}
            className="rounded-lg px-3 py-2 text-sm font-semibold text-sea transition hover:bg-blue-50"
          >
            Analytics
          </button>
          
          <button
            onClick={loadComplaints}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <RotateCcw size={16} />
            Refresh
          </button>
        </div>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-2 divide-x divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200/80 bg-white sm:grid-cols-4 sm:divide-y-0">
        <StatCard
          title="All complaints"
          value={stats.total}
          onClick={() => setStatusFilter("All")}
          active={statusFilter === "All"}
        />

        <StatCard
          title="Awaiting review"
          value={stats.received}
          onClick={() => setStatusFilter("Received")}
          active={statusFilter === "Received"}
        />

        <StatCard
          title="In progress"
          value={stats.inProgress}
          onClick={() => setStatusFilter("In Progress")}
          active={statusFilter === "In Progress"}
        />

        <StatCard
          title="Resolved"
          value={stats.resolved}
          onClick={() => setStatusFilter("Resolved")}
          active={statusFilter === "Resolved"}
        />
      </div>

      {/* Critical Complaints Notice */}

      {stats.critical > 0 && (
        <button
          onClick={() => {
            setPriorityFilter(
              priorityFilter === "Critical" ? "All" : "Critical",
            );
          }}
          className={`flex w-fit max-w-full items-center gap-2.5 rounded-lg border px-3 py-2 text-left transition ${
            priorityFilter === "Critical"
              ? "bg-rose-100 border-rose-300"
              : "bg-rose-50 border-rose-200 hover:bg-rose-100"
          }`}
        >
          <AlertCircle className="shrink-0 text-rose-600" size={16} />
          <p className="text-xs text-rose-800">
            <strong>{stats.critical} critical priority</strong>{" "}
            {stats.critical === 1 ? "complaint requires" : "complaints require"}{" "}
            attention
          </p>
          <span className="text-xs font-semibold text-rose-700">
            {priorityFilter === "Critical" ? "Clear" : "View"}
          </span>
        </button>
      )}

      <section aria-label="Complaint filters" className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5">
        <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_190px_190px_auto]">
          <label className="relative min-w-0">
            <Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search ID, title, student, or location" className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-100" />
          </label>
          <select aria-label="Filter by status" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="min-w-0 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-100">
            <option value="All">All statuses</option>{STATUSES.map((status) => <option key={status} value={status}>{status}</option>)}
          </select>
          <label className="flex min-w-0 items-center gap-2 rounded-xl border border-slate-200 px-3">
            <ArrowUpDown size={15} className="shrink-0 text-muted" />
            <span className="shrink-0 text-xs text-muted">Sort</span>
            <select aria-label="Sort complaints" value={sortOrder} onChange={(e) => setSortOrder(e.target.value)} className="min-w-0 flex-1 bg-transparent py-2.5 text-sm outline-none">
              <option value="newest">Newest</option><option value="oldest">Oldest</option><option value="priority">Priority</option>
            </select>
          </label>
          <button type="button" aria-expanded={filtersOpen} onClick={() => setFiltersOpen((value) => !value)} className={`inline-flex items-center justify-center gap-2 rounded-xl border px-3.5 py-2.5 text-sm font-semibold transition ${filtersOpen || extraFilterCount ? "border-amber-200 bg-amber-50 text-amber-900" : "border-slate-200 text-slate-700 hover:bg-slate-50"}`}>
            <SlidersHorizontal size={16} /> Filters{extraFilterCount > 0 && <span className="grid size-5 place-items-center rounded-full bg-white text-[10px]">{extraFilterCount}</span>}
          </button>
        </div>

        {filtersOpen && <div className="mt-4 grid gap-3 border-t border-slate-100 pt-4 sm:grid-cols-2 xl:grid-cols-6">
          <input aria-label="Filter by location" value={locationFilter} onChange={(e) => setLocationFilter(e.target.value)} placeholder="Location" className="min-w-0 rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-100" />
          <label className="flex min-w-0 items-center gap-2 text-xs text-muted">From<input aria-label="From date" type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="min-w-0 flex-1 rounded-xl border border-slate-200 px-2 py-2 text-sm text-slate-700" /></label>
          <label className="flex min-w-0 items-center gap-2 text-xs text-muted">To<input aria-label="To date" type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="min-w-0 flex-1 rounded-xl border border-slate-200 px-2 py-2 text-sm text-slate-700" /></label>
          <select aria-label="Filter by priority" value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)} className="min-w-0 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-amber-500"><option value="All">All priorities</option>{PRIORITIES.map((priority) => <option key={priority} value={priority}>{priority}</option>)}</select>
          <select aria-label="Filter by category" value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className="min-w-0 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-amber-500"><option value="All">All categories</option>{categories.map((category) => <option key={category} value={category}>{category}</option>)}</select>
          <select aria-label="Filter by department" value={departmentFilter} onChange={(e) => setDepartmentFilter(e.target.value)} className="min-w-0 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-amber-500"><option value="All">All departments</option>{departments.map((department) => <option key={department} value={department}>{department}</option>)}</select>
        </div>}

        {(extraFilterCount > 0 || search || statusFilter !== "All" || sortOrder !== "newest") && <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
          <p className="text-xs text-muted">Showing {filteredComplaints.length} of {complaints.length} complaints</p>
          <button type="button" onClick={resetFilters} className="inline-flex items-center gap-1.5 text-xs font-semibold text-sea hover:text-ink"><RotateCcw size={13}/> Reset filters</button>
        </div>}
      </section>

      {/* Complaints Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white">
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <div>
            <h2 className="font-semibold text-ink">Complaint records</h2>
            <p className="mt-0.5 text-xs text-muted">
              {filteredComplaints.length} of {complaints.length} complaints
            </p>
          </div>
        </div>

        {loading ? (
          <div className="p-12 text-center text-sm text-slate-500">
            Loading complaints...
          </div>
        ) : error ? (
          <div className="p-10 text-center">
            <XCircle size={30} className="mx-auto text-red-400 mb-3" />
            <p className="font-semibold text-slate-800">
              Unable to load complaints
            </p>
            <p className="text-sm text-slate-500 mt-1">{error}</p>
            <button
              onClick={loadComplaints}
              className="mt-4 px-4 py-2 bg-blue-700 text-white rounded-lg text-sm"
            >
              Try again
            </button>
          </div>
        ) : filteredComplaints.length === 0 ? (
          <div className="p-12 text-center">
            <ClipboardList size={32} className="mx-auto text-slate-300 mb-3" />
            <p className="font-semibold text-slate-800">No complaints found</p>
            <p className="text-sm text-slate-500 mt-1">
              Try changing your search or filters.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left min-w-[950px]">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-4 font-semibold">Complaint</th>
                  <th className="px-5 py-4 font-semibold">Student ID</th>
                  <th className="px-5 py-4 font-semibold">Category</th>
                  <th className="px-5 py-4 font-semibold">Department</th>
                  <th className="px-5 py-4 font-semibold">Priority</th>
                  <th className="px-5 py-4 font-semibold">Status</th>
                  <th className="px-5 py-4 font-semibold">Submitted</th>
                  <th className="px-5 py-4"></th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {filteredComplaints.map((complaint) => (
                  <tr
                    key={complaint.id}
                    onClick={() =>
                      navigate(`/admin/complaints/${complaint.id}`)
                    }
                    className="cursor-pointer transition hover:bg-slate-50"
                  >
                    <td className="max-w-[260px] px-5 py-3">
                      <p className="text-xs font-mono text-slate-400">
                        #{complaint.id}
                      </p>
                      <p className="text-sm font-semibold text-slate-800 mt-1 truncate">
                        {complaint.title}
                      </p>
                      <p className="text-xs text-slate-500 mt-1 truncate">
                        {complaint.location || "Location unavailable"}
                      </p>
                    </td>

                    <td className="px-5 py-3 text-sm text-slate-600">
                      {complaint.student_id ?? "—"}
                    </td>

                    <td className="max-w-[170px] px-5 py-3 text-sm text-slate-600">
                      <span className="line-clamp-2">
                        {complaint.category || "Unclassified"}
                      </span>
                    </td>

                    <td className="max-w-[180px] px-5 py-3 text-sm text-slate-600">
                      <span className="line-clamp-2">
                        {complaint.department || "Unassigned"}
                      </span>
                    </td>

                    <td className="px-5 py-3">
                      <span
                        className={`inline-flex px-2.5 py-1 rounded-lg border text-xs font-semibold ${
                          PRIORITY_STYLES[complaint.priority] ||
                          PRIORITY_STYLES.Low
                        }`}
                      >
                        {complaint.priority || "Low"}
                      </span>
                    </td>

                    <td className="px-5 py-3">
                      <AdminStatusBadge status={complaint.status} />
                    </td>

                    <td className="whitespace-nowrap px-5 py-3 text-xs text-slate-500">
                      {formatDate(complaint.created_at)}
                    </td>

                    <td className="px-5 py-3 text-slate-400">
                      <span className="text-lg">›</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
