import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getStudentComplaints } from "../../api/complaints";
import { useAuth } from "../../hooks/useAuth";
import StatusBadge from "../../components/student/StatusBadge";

export default function StudentDashboard() {
  const { user } = useAuth();
  const [complaints, setComplaints] = useState([]);

  useEffect(() => {
    getStudentComplaints().then(setComplaints).catch(console.error);
  }, []);

  const activeCount = complaints.filter((c) => c.status !== "Resolved").length;
  const resolvedCount = complaints.filter((c) => c.status === "Resolved").length;

  const campusFeed = [
    {
      title: "Annual Tech Hackathon · Friday 10:00 AM",
      source: "Tech Club",
      tag: "Event",
      time: "Updated 2h ago",
    },
    {
      title: "End-Semester Examination Circular & Seating Plan",
      source: "Academic Office",
      tag: "Academic",
      time: "Updated today",
    },
    {
      title: "Merit-cum-Means Scholarship Form Submission",
      source: "Student Affairs",
      tag: "Deadline · 5 days left",
      time: "Verified Source",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Welcome back, {user?.name || "Student"}
          </h1>
          <p className="text-sm text-slate-500">
            Your unified hub for campus updates, AI assistance, and issue tracking.
          </p>
        </div>
        <div className="flex gap-3">
          <Link
            to="/student/chat"
            className="px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-800 text-sm font-semibold hover:bg-slate-50 transition"
          >
            ✨ Ask AI Assistant
          </Link>
          <Link
            to="/student/report"
            className="px-4 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 transition"
          >
            + Report an Issue
          </Link>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200">
          <span className="text-xs font-semibold uppercase text-slate-500">Total Reports</span>
          <p className="text-3xl font-bold text-slate-900 mt-1">{complaints.length}</p>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-slate-200">
          <span className="text-xs font-semibold uppercase text-amber-600">Active / In Progress</span>
          <p className="text-3xl font-bold text-slate-900 mt-1">{activeCount}</p>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-slate-200">
          <span className="text-xs font-semibold uppercase text-emerald-600">Resolved</span>
          <p className="text-3xl font-bold text-slate-900 mt-1">{resolvedCount}</p>
        </div>
      </div>

      {/* Two-Column Content: Unified Campus Feed & Recent Complaints */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Campus Updates Feed */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">Unified Campus Feed</h2>
            <span className="text-xs text-blue-600 font-medium">Authorized Sources</span>
          </div>
          <div className="space-y-3">
            {campusFeed.map((item, idx) => (
              <div key={idx} className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-blue-700">{item.tag}</span>
                  <span className="text-slate-400">{item.time}</span>
                </div>
                <p className="text-sm font-semibold text-slate-900">{item.title}</p>
                <p className="text-xs text-slate-500">Source: {item.source}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Student Complaints */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">Recent Issues Reported</h2>
            <Link to="/student/complaints" className="text-xs text-blue-600 font-semibold hover:underline">
              View All →
            </Link>
          </div>
          {complaints.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">No complaints submitted yet.</p>
          ) : (
            <div className="space-y-3">
              {complaints.slice(0, 3).map((c) => (
                <div key={c.id} className="p-3.5 rounded-xl border border-slate-200 flex items-center justify-between gap-3">
                  <div>
                    <span className="text-xs font-mono text-slate-400">#{c.id}</span>
                    <p className="text-sm font-semibold text-slate-900">{c.title}</p>
                    <p className="text-xs text-slate-500">
                      {c.location} • {c.department || "Pending Routing"}
                    </p>
                  </div>
                  <StatusBadge status={c.status} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
