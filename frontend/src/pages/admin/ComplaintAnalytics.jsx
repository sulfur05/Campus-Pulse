
import { useEffect, useMemo, useState } from "react";
import { getAdminStats } from "../../api/adminComplaints";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import {
  Download,
  BarChart3,
} from "lucide-react";

// Illustrative data for the Analytics UI.
// These values will be replaced with backend statistics later.

const monthlyData = [
  { month: "Jul", received: 82, resolved: 61 },
  { month: "Aug", received: 105, resolved: 78 },
  { month: "Sep", received: 94, resolved: 80 },
  { month: "Oct", received: 130, resolved: 101 },
  { month: "Nov", received: 116, resolved: 95 },
  { month: "Dec", received: 75, resolved: 59 },
];

const categoryData = [
  { name: "Connectivity & Internet", value: 85 },
  { name: "Hostel Services", value: 70 },
  { name: "Classroom Infrastructure", value: 55 },
  { name: "Sanitation & Cleanliness", value: 45 },
  { name: "Electrical Issues", value: 35 },
  { name: "Other", value: 25 },
];

const priorityData = [
  { name: "Critical", value: 12, color: "#21395D" },
  { name: "High", value: 48, color: "#005A9B" },
  { name: "Medium", value: 105, color: "#60C0E4" },
  { name: "Low", value: 150, color: "#9FDFEE" },
];

const departmentData = [
  { department: "IT", resolved: 75, pending: 20 },
  { department: "Hostel", resolved: 62, pending: 25 },
  { department: "Maintenance", resolved: 55, pending: 30 },
  { department: "Housekeeping", resolved: 42, pending: 18 },
  { department: "Accounts", resolved: 35, pending: 12 },
];

const COLORS = [
  "#21395D",
  "#005A9B",
  "#60C0E4",
  "#9FDFEE",
  "#21395D",
  "#005A9B",
];

export default function ComplaintAnalytics() {
  const [period, setPeriod] = useState("6 months");
  const [liveStats, setLiveStats] = useState(null);

  useEffect(() => {
    getAdminStats().then(setLiveStats).catch(() => setLiveStats(null));
  }, []);

  const stats = useMemo(() => {
    const total = liveStats?.total_complaints ?? 0;
    const resolved = liveStats?.resolved ?? 0;
    const pending = liveStats?.pending ?? 0;
    const inProgress = liveStats?.in_progress ?? 0;

    return {
      total,
      resolved,
      pending,
      inProgress,
      resolutionRate: total ? Math.round((resolved / total) * 100) : 0,
    };
  }, [liveStats]);

  const liveCategoryData = liveStats?.by_category?.map((item) => ({
    name: item.category,
    value: item.count,
  })) ?? [];

  const displayedMonthlyData =
    period === "3 months" ? monthlyData.slice(-3) : monthlyData;

  const handleExport = () => {
    const rows = [
      ["Metric", "Value"],
      ["Total Complaints", stats.total],
      ["Resolved", stats.resolved],
      ["Pending", stats.pending],
      ["In Progress", stats.inProgress],
      ["Resolution Rate", `${stats.resolutionRate}%`],
    ];

    const csv = rows.map((row) => row.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.download = "campuspulse-analytics.csv";
    link.click();

    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-sea">Campus operations</p>
          <h1 className="mt-1 font-display text-3xl font-semibold tracking-[-0.035em] text-ink">Complaint analytics</h1>
          <p className="mt-1 text-sm text-muted">A snapshot of reports and resolution progress.</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-ink outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-100"
          >
            <option value="3 months">Last 3 months</option>
            <option value="6 months">Last 6 months</option>
          </select>

          <button
            onClick={handleExport}
            className="inline-flex items-center gap-2 rounded-lg bg-amber-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-amber-700"
          >
            <Download size={16} />
            Export CSV
          </button>
        </div>
      </div>

      {/* Demo notice */}
      <div className="rounded-xl border border-slate-200 bg-white px-4 py-3">
        <p className="text-xs leading-5 text-slate-600">
          <span className="font-semibold text-ink">Data note:</span> Summary metrics and categories come from current records. Trend, priority, and department charts are illustrative until those breakdowns are available.
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 divide-x divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200/80 bg-white sm:grid-cols-4 sm:divide-y-0">
        <StatCard
          title="Total Complaints"
          value={stats.total.toLocaleString("en-IN")}
        />

        <StatCard
          title="Resolved"
          value={stats.resolved}
          valueClass="text-green-600"
        />

        <StatCard
          title="Pending"
          value={stats.pending}
          valueClass="text-[#B85C5C]"
        />

        <StatCard
          title="Resolution Rate"
          value={`${stats.resolutionRate}%`}
        />
      </div>

      {/* Monthly Trends */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <div className="min-w-0 rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5">
          <div className="mb-3">
            <h2 className="font-semibold text-ink">Complaint trends</h2>
            <p className="mt-1 text-xs text-muted">Received and resolved over time · Illustrative</p>
          </div>

          <ResponsiveContainer width="100%" height={290}>
            <LineChart data={displayedMonthlyData}>
              <CartesianGrid stroke="#E8EEF1" vertical={false} />
              <XAxis dataKey="month" tickLine={false} axisLine={false} tick={{ fill: "#64748B", fontSize: 12 }} />
              <YAxis tickLine={false} axisLine={false} tick={{ fill: "#64748B", fontSize: 12 }} width={32} />
              <Tooltip />
              <Legend />
              <Line
                type="monotone"
                dataKey="received"
                name="Received"
                stroke="#61758D"
                strokeWidth={2.5}
                dot={{ r: 3 }}
              />
              <Line
                type="monotone"
                dataKey="resolved"
                name="Resolved"
                stroke="#16A34A"
                strokeWidth={2.5}
                dot={{ r: 3 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Resolution Rate */}
        <div className="min-w-0 rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5">
          <h2 className="font-semibold text-ink">Resolution performance</h2>
          <p className="mt-1 text-xs text-muted">
            Overall complaint resolution
          </p>

          <div className="flex h-[290px] flex-col items-center justify-center">
            <div className="relative flex h-44 w-44 items-center justify-center">
              <svg viewBox="0 0 160 160" className="h-full w-full -rotate-90">
                <circle
                  cx="80"
                  cy="80"
                  r="66"
                  fill="none"
                  stroke="#E8EEF1"
                  strokeWidth="13"
                />
                <circle
                  cx="80"
                  cy="80"
                  r="66"
                  fill="none"
                  stroke="#16A34A"
                  strokeWidth="13"
                  strokeDasharray={`${(stats.resolutionRate / 100) * 414.69} 414.69`}
                  strokeLinecap="round"
                />
              </svg>

              <div className="absolute text-center">
                <p className="text-3xl font-semibold text-ink">
                  {stats.resolutionRate}%
                </p>
                <p className="text-xs text-slate-500">Resolved</p>
              </div>
            </div>

            <div className="mt-4 flex items-center gap-5 text-xs text-slate-500">
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-green-600" />
                Resolved
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-slate-200" />
                Remaining
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Category and Priority */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <div className="min-w-0 rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5">
          <h2 className="font-semibold text-ink">Complaints by category</h2>
          <p className="mt-1 text-xs text-muted">
            Distribution of reported campus issues
          </p>

          <ResponsiveContainer width="100%" height={310}>
            <BarChart
              data={liveCategoryData.length ? liveCategoryData : categoryData}
              layout="vertical"
              margin={{ left: 15, right: 20 }}
            >
              <CartesianGrid strokeDasharray="3 3" horizontal={false} />
              <XAxis type="number" tickLine={false} />
              <YAxis
                type="category"
                dataKey="name"
                width={145}
                tick={{ fontSize: 10 }}
                tickLine={false}
              />
              <Tooltip />
              <Bar
                dataKey="value"
                name="Complaints"
                fill="#005A9B"
                radius={[0, 5, 5, 0]}
                barSize={19}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="min-w-0 rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5">
          <h2 className="font-semibold text-ink">Complaints by priority</h2>
          <p className="mt-1 text-xs text-muted">
            Breakdown of complaint urgency · Illustrative
          </p>

          <div className="flex flex-col items-center justify-center sm:flex-row">
            <ResponsiveContainer width="100%" height={270}>
              <PieChart>
                <Pie
                  data={priorityData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={65}
                  outerRadius={100}
                  paddingAngle={3}
                >
                  {priorityData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>

            <div className="w-full space-y-4 sm:w-36">
              {priorityData.map((item) => (
                <div
                  key={item.name}
                  className="flex items-center justify-between gap-3 text-sm"
                >
                  <span className="flex items-center gap-2 text-slate-600">
                    <span
                      className="h-3 w-3 rounded-full"
                      style={{ backgroundColor: item.color }}
                    />
                    {item.name}
                  </span>
                  <span className="font-semibold text-slate-800">
                    {item.value}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Department Performance */}
      <div className="min-w-0 rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5">
        <div className="mb-3">
          <h2 className="font-semibold text-ink">Department performance</h2>
          <p className="mt-1 text-xs text-muted">
            Resolved and pending complaints · Illustrative
          </p>
        </div>

        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={departmentData}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="department" tickLine={false} />
            <YAxis tickLine={false} axisLine={false} />
            <Tooltip />
            <Legend />
            <Bar
              dataKey="resolved"
              name="Resolved"
              fill="#16A34A"
              radius={[4, 4, 0, 0]}
            />
            <Bar
              dataKey="pending"
              name="Pending"
              fill="#B85C5C"
              radius={[4, 4, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Footer */}
      <div className="flex items-center gap-2 px-1 text-xs text-slate-500">
        <BarChart3 size={16} />
        Analytics are intended to help administrators identify recurring
        issues and monitor campus complaint resolution.
      </div>
    </div>
  );
}

function StatCard({ title, value, valueClass = "text-ink" }) {
  return (
    <div className="min-w-0 px-4 py-3 sm:px-5">
      <p className="truncate text-xs font-medium text-slate-500">{title}</p>
      <p className={`mt-1 font-display text-2xl font-semibold tabular-nums ${valueClass}`}>{value}</p>
    </div>
  );
}
