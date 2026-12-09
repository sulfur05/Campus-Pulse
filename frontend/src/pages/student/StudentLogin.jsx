import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { requestStudentOTP, verifyStudentOTP } from "../../api/auth";
import { useAuth } from "../../hooks/useAuth";

export default function StudentLogin() {
  const [step, setStep] = useState(1); // 1 = Credentials, 2 = OTP Verification
  const [email, setEmail] = useState("");
  const [rollNumber, setRollNumber] = useState("");
  const [otp, setOtp] = useState("");
  const [timer, setTimer] = useState(30);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [infoMessage, setInfoMessage] = useState("");

  const { loginVerifiedStudent } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (step !== 2 || timer <= 0) return;
    const interval = setInterval(() => setTimer((t) => t - 1), 1000);
    return () => clearInterval(interval);
  }, [step, timer]);

  const handleSendOTP = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await requestStudentOTP(email, rollNumber);
      setInfoMessage(`${res.message} (${res.mockHint || "Check inbox"})`);
      setStep(2);
      setTimer(30);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOTP = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await verifyStudentOTP(email, rollNumber, otp);
      loginVerifiedStudent(res.user, res.token);
      navigate("/student/dashboard");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 shadow-sm p-8 space-y-6">
        {/* Header & Role Switcher */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-semibold">
            CampusPulse Portal
          </div>
          <h1 className="text-2xl font-bold text-slate-900">Student Verification</h1>
          <p className="text-sm text-slate-500">
            Verify your institutional identity to access campus updates and report issues.
          </p>
        </div>

        {/* Role Tabs (Admin route reserved for Nakshatra) */}
        <div className="grid grid-cols-2 p-1 bg-slate-100 rounded-xl text-sm font-medium">
          <button
            type="button"
            className="py-2 rounded-lg bg-white text-slate-900 shadow-sm"
          >
            Student
          </button>
          <button
            type="button"
            onClick={() => navigate("/admin/login")}
            className="py-2 rounded-lg text-slate-500 hover:text-slate-800 transition"
          >
            Admin Portal →
          </button>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
            {error}
          </div>
        )}

        {infoMessage && step === 2 && (
          <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-700 font-medium">
            {infoMessage}
          </div>
        )}

        {step === 1 ? (
          <form onSubmit={handleSendOTP} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 mb-1.5">
                Institutional Email
              </label>
              <input
                type="email"
                required
                placeholder="lcb2023018@iiitl.ac.in"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 mb-1.5">
                Roll Number
              </label>
              <input
                type="text"
                required
                placeholder="LCB2023018"
                value={rollNumber}
                onChange={(e) => setRollNumber(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm uppercase focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm transition disabled:opacity-50"
            >
              {loading ? "Sending Verification Code..." : "Send Verification OTP"}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOTP} className="space-y-4">
            <div>
              <div className="flex justify-between items-center mb-1.5">
                <label className="block text-xs font-semibold uppercase text-slate-600">
                  6-Digit Verification Code
                </label>
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="text-xs text-blue-600 hover:underline"
                >
                  Change email
                </button>
              </div>
              <input
                type="text"
                maxLength={6}
                required
                placeholder="123456"
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                className="w-full px-3.5 py-3 rounded-xl border border-slate-300 text-center tracking-[0.5em] font-mono text-lg font-bold focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <button
              type="submit"
              disabled={loading || otp.length !== 6}
              className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm transition disabled:opacity-50"
            >
              {loading ? "Verifying Identity..." : "Verify & Enter CampusPulse"}
            </button>

            <div className="text-center text-xs text-slate-500">
              {timer > 0 ? (
                <span>Resend code in {timer}s</span>
              ) : (
                <button
                  type="button"
                  onClick={handleSendOTP}
                  className="text-blue-600 font-semibold hover:underline"
                >
                  Resend Verification Code
                </button>
              )}
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
