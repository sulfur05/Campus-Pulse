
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
  ClipboardList,
  CheckCircle2,
  Clock3,
  TrendingUp,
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
      resolutionRate: Math.round((resolved / total) * 100),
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
    <div className="space-y-7">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Complaint Analytics
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Understand complaint trends and campus issue patterns.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500"
          >
            <option value="3 months">Last 3 months</option>
            <option value="6 months">Last 6 months</option>
          </select>

          <button
            onClick={handleExport}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"
          >
            <Download size={16} />
            Export CSV
          </button>
        </div>
      </div>

      {/* Demo notice */}
      <div className="rounded-xl border border-blue-100 bg-blue-50 p-4">
        <p className="text-sm font-semibold text-blue-900">
          Demonstration analytics
        </p>
        <p className="mt-1 text-xs text-blue-800">
          Summary metrics and category counts are loaded from the backend.
          Trend, priority, and department charts use illustrative data because
          the API does not provide those breakdowns yet.
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Complaints"
          value={stats.total.toLocaleString("en-IN")}
          icon={ClipboardList}
          color="bg-blue-50 text-blue-700"
          description="Complaints received"
        />

        <StatCard
          title="Resolved"
          value={stats.resolved}
          icon={CheckCircle2}
          color="bg-emerald-50 text-emerald-700"
          description="Successfully resolved"
        />

        <StatCard
          title="Pending"
          value={stats.pending}
          icon={Clock3}
          color="bg-amber-50 text-amber-700"
          description="Awaiting resolution"
        />

        <StatCard
          title="Resolution Rate"
          value={`${stats.resolutionRate}%`}
          icon={TrendingUp}
          color="bg-violet-50 text-violet-700"
          description="Resolved out of total"
        />
      </div>

      {/* Monthly Trends */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 xl:col-span-2">
          <div className="mb-5">
            <h2 className="font-bold text-slate-900">
              Complaint Trends
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Complaints received versus resolved over time
            </p>
          </div>

          <ResponsiveContainer width="100%" height={290}>
            <LineChart data={displayedMonthlyData}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="month" tickLine={false} />
              <YAxis tickLine={false} axisLine={false} />
              <Tooltip />
              <Legend />
              <Line
                type="monotone"
                dataKey="received"
                name="Received"
                stroke="#21395D"
                strokeWidth={3}
                dot={{ r: 4 }}
              />
              <Line
                type="monotone"
                dataKey="resolved"
                name="Resolved"
                stroke="#005A9B"
                strokeWidth={3}
                dot={{ r: 4 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Resolution Rate */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="font-bold text-slate-900">
            Resolution Performance
          </h2>
          <p className="mt-1 text-xs text-slate-500">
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
                  stroke="#D2E8EC"
                  strokeWidth="13"
                />
                <circle
                  cx="80"
                  cy="80"
                  r="66"
                  fill="none"
                  stroke="#005A9B"
                  strokeWidth="13"
                  strokeDasharray={`${(stats.resolutionRate / 100) * 414.69} 414.69`}
                  strokeLinecap="round"
                />
              </svg>

              <div className="absolute text-center">
                <p className="text-3xl font-bold text-slate-900">
                  {stats.resolutionRate}%
                </p>
                <p className="text-xs text-slate-500">Resolved</p>
              </div>
            </div>

            <div className="mt-4 flex items-center gap-5 text-xs text-slate-500">
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" />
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
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="font-bold text-slate-900">
            Complaints by Category
          </h2>
          <p className="mt-1 text-xs text-slate-500">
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

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="font-bold text-slate-900">
            Complaints by Priority
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Breakdown of complaint urgency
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
      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="mb-5">
          <h2 className="font-bold text-slate-900">
            Department Performance
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Resolved and pending complaints across departments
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
              fill="#005A9B"
              radius={[4, 4, 0, 0]}
            />
            <Bar
              dataKey="pending"
              name="Pending"
              fill="#60C0E4"
              radius={[4, 4, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Footer */}
      <div className="flex items-center gap-2 rounded-xl bg-slate-50 p-4 text-xs text-slate-500">
        <BarChart3 size={16} />
        Analytics are intended to help administrators identify recurring
        issues and monitor campus complaint resolution.
      </div>
    </div>
  );
}

function StatCard({ title, value, icon: Icon, color, description }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-500">{title}</p>
        <div className={`rounded-xl p-3 ${color}`}>
          <Icon size={21} />
        </div>
      </div>

      <h2 className="mt-3 text-2xl font-bold text-slate-900">{value}</h2>
      <p className="mt-2 text-xs text-slate-400">{description}</p>
    </div>
  );
}
