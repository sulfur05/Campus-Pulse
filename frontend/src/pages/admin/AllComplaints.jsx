import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Search,
  ClipboardList,
  Clock3,
  CheckCircle2,
  AlertCircle,
  XCircle,
  ArrowUpDown,
  RotateCcw,
  Copy,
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

function StatCard({
  title,
  value,
  icon: Icon,
  color,
  description,
  onClick,
  active,
}) {
  return (
    <button
      onClick={onClick}
      className={`text-left bg-white rounded-2xl border p-5 transition hover:shadow-md ${
        active ? "border-blue-500 ring-2 ring-blue-100" : "border-slate-200"
      }`}
    >
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <h2 className="text-2xl font-bold text-slate-900 mt-2">{value}</h2>
        </div>
        <div className={`p-3 rounded-xl ${color}`}>
          <Icon size={21} />
        </div>
      </div>
      <p className="text-xs text-slate-400 mt-3">{description}</p>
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
    <div className="space-y-7">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">All Complaints</h1>
          <p className="text-sm text-slate-500 mt-1">
            View, monitor and manage complaints submitted across the campus.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            onClick={() => navigate("/admin/analytics")}
            className="inline-flex items-center gap-2 rounded-lg bg-violet-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-violet-800"
          >
            Analytics
          </button>
          
          <button
            onClick={() => navigate("/admin/complaints/duplicates")}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"
          >
            <Copy size={16} />
            Review Duplicates
          </button>

          <button
            onClick={loadComplaints}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <RotateCcw size={16} />
            Refresh
          </button>
        </div>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          title="Total Complaints"
          value={stats.total}
          icon={ClipboardList}
          color="bg-blue-50 text-blue-700"
          description="Show all complaints"
          onClick={() => setStatusFilter("All")}
          active={statusFilter === "All"}
        />

        <StatCard
          title="Awaiting Review"
          value={stats.received}
          icon={Clock3}
          color="bg-amber-50 text-amber-700"
          description="Newly submitted complaints"
          onClick={() => setStatusFilter("Received")}
          active={statusFilter === "Received"}
        />

        <StatCard
          title="In Progress"
          value={stats.inProgress}
          icon={AlertCircle}
          color="bg-violet-50 text-violet-700"
          description="Currently being addressed"
          onClick={() => setStatusFilter("In Progress")}
          active={statusFilter === "In Progress"}
        />

        <StatCard
          title="Resolved"
          value={stats.resolved}
          icon={CheckCircle2}
          color="bg-emerald-50 text-emerald-700"
          description="Successfully resolved"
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
          className={`w-full flex items-center gap-3 rounded-xl px-4 py-3 text-left border transition ${
            priorityFilter === "Critical"
              ? "bg-red-100 border-red-300"
              : "bg-red-50 border-red-200 hover:bg-red-100"
          }`}
        >
          <AlertCircle className="text-red-600 shrink-0" size={20} />
          <p className="text-sm text-red-800 flex-1">
            <strong>{stats.critical} critical priority</strong>{" "}
            {stats.critical === 1 ? "complaint requires" : "complaints require"}{" "}
            attention.
          </p>
          <span className="text-xs font-semibold text-red-700">
            {priorityFilter === "Critical" ? "Clear filter" : "View"}
          </span>
        </button>
      )}

      {/* Search and Filters */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Search size={18} className="text-slate-500" />
          <h2 className="font-semibold text-slate-800">
            Search & Filter Complaints
          </h2>
        </div>

        <div className="relative">
          <Search
            size={17}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by complaint ID, title, student ID, location..."
            className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 text-sm outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500"
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <input value={locationFilter} onChange={(e) => setLocationFilter(e.target.value)} placeholder="Filter by location" className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500" />
          <label className="flex items-center gap-2 text-xs text-slate-500">From <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="min-w-0 flex-1 rounded-xl border border-slate-200 px-2 py-2 text-sm text-slate-700" /></label>
          <label className="flex items-center gap-2 text-xs text-slate-500">To <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="min-w-0 flex-1 rounded-xl border border-slate-200 px-2 py-2 text-sm text-slate-700" /></label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white outline-none focus:border-blue-500"
          >
            <option value="All">All Statuses</option>
            {STATUSES.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white outline-none focus:border-blue-500"
          >
            <option value="All">All Priorities</option>
            {PRIORITIES.map((priority) => (
              <option key={priority} value={priority}>
                {priority}
              </option>
            ))}
          </select>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white outline-none focus:border-blue-500"
          >
            <option value="All">All Categories</option>
            {categories.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>

          <select
            value={departmentFilter}
            onChange={(e) => setDepartmentFilter(e.target.value)}
            className="px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white outline-none focus:border-blue-500"
          >
            <option value="All">All Departments</option>
            {departments.map((department) => (
              <option key={department} value={department}>
                {department}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <button
            onClick={resetFilters}
            className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-blue-700 font-medium"
          >
            <RotateCcw size={14} />
            Reset filters
          </button>

          <div className="flex items-center gap-2">
            <ArrowUpDown size={15} className="text-slate-500" />
            <span className="text-xs text-slate-500">Sort by:</span>
            <select
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
              className="text-sm border border-slate-200 rounded-lg px-2.5 py-2 bg-white outline-none"
            >
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="priority">Highest priority</option>
            </select>
          </div>
        </div>
      </div>

      {/* Complaints Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between gap-3">
          <div>
            <h2 className="font-bold text-slate-900">Complaint Records</h2>
            <p className="text-xs text-slate-500 mt-1">
              {filteredComplaints.length} of {complaints.length} complaints
            </p>
          </div>

          <span className="text-xs text-slate-400">
            Select a record to view details
          </span>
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
                    className="hover:bg-blue-50/40 cursor-pointer transition"
                  >
                    <td className="px-5 py-4 max-w-[260px]">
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

                    <td className="px-5 py-4 text-sm text-slate-600">
                      {complaint.student_id ?? "—"}
                    </td>

                    <td className="px-5 py-4 text-sm text-slate-600 max-w-[170px]">
                      <span className="line-clamp-2">
                        {complaint.category || "Unclassified"}
                      </span>
                    </td>

                    <td className="px-5 py-4 text-sm text-slate-600 max-w-[180px]">
                      <span className="line-clamp-2">
                        {complaint.department || "Unassigned"}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex px-2.5 py-1 rounded-lg border text-xs font-semibold ${
                          PRIORITY_STYLES[complaint.priority] ||
                          PRIORITY_STYLES.Low
                        }`}
                      >
                        {complaint.priority || "Low"}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <AdminStatusBadge status={complaint.status} />
                    </td>

                    <td className="px-5 py-4 text-xs text-slate-500 whitespace-nowrap">
                      {formatDate(complaint.created_at)}
                    </td>

                    <td className="px-5 py-4 text-slate-400">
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
