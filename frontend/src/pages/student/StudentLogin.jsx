import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight, LockKeyhole, MailCheck, ShieldCheck,
} from "lucide-react";
import { requestStudentOTP, verifyStudentOTP } from "../../api/auth";
import { useAuth } from "../../hooks/useAuth";
import BrandLogo from "../../components/BrandLogo";
import LoginWelcomePanel from "../../components/LoginWelcomePanel";

export default function StudentLogin() {
  const [step, setStep] = useState(1);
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
    const interval = setInterval(() => setTimer((current) => current - 1), 1000);
    return () => clearInterval(interval);
  }, [step, timer]);

  const handleSendOTP = async (event) => {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const response = await requestStudentOTP(email, rollNumber);
      setInfoMessage(response.message);
      setStep(2);
      setTimer(30);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOTP = async (event) => {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const response = await verifyStudentOTP(email, rollNumber, otp);
      loginVerifiedStudent(response.user);
      navigate("/student/dashboard");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-paper px-4 py-5 sm:px-6 sm:py-8 lg:grid lg:place-items-center">
      <main className="mx-auto grid w-full max-w-6xl overflow-hidden rounded-[26px] border border-slate-200 bg-white shadow-[0_24px_80px_rgba(33,57,93,0.12)] lg:min-h-[670px] lg:grid-cols-[1.06fr_.94fr]">
        {/* Sign-in is first on mobile for quick access. */}
        <section className="order-1 flex items-center justify-center px-5 py-8 sm:px-10 sm:py-12 lg:order-2 lg:px-12">
          <div className="w-full max-w-[390px]">
            <div className="mb-8 flex items-center gap-3 lg:hidden">
              <BrandLogo size={42} />
              <div>
                <p className="font-display text-base font-bold tracking-tight text-ink">Campus Pulse</p>
                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">IIIT Lucknow</p>
              </div>
            </div>

            <div className="mb-7">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-sea">Student portal</p>
              <h1 className="mt-2 font-display text-[28px] font-semibold leading-tight tracking-[-0.035em] text-ink sm:text-3xl">
                {step === 1 ? "Sign in to your campus" : "Check your inbox"}
              </h1>
              <p className="mt-2 text-sm leading-6 text-muted">
                {step === 1
                  ? "Use your IIIT Lucknow email and roll number to continue."
                  : <>We sent a one-time code to <span className="font-semibold text-ink">{email}</span>.</>}
              </p>
            </div>

            <div className="mb-6 grid grid-cols-2 rounded-xl bg-slate-100 p-1 text-sm font-semibold">
              <button type="button" aria-current="page" className="rounded-lg bg-white py-2.5 text-ink shadow-sm">
                Student
              </button>
              <button
                type="button"
                onClick={() => navigate("/admin/login")}
                className="rounded-lg py-2.5 text-slate-600 transition hover:text-ink"
              >
                Admin portal <ArrowRight className="ml-1 inline" size={14} />
              </button>
            </div>

            {error && (
              <div role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm font-medium text-red-700">
                {error}
              </div>
            )}

            {infoMessage && step === 2 && (
              <div className="mb-4 flex gap-2.5 rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-3 text-sm text-blue-900">
                <MailCheck className="mt-0.5 shrink-0 text-sea" size={17} />
                <span>{infoMessage}</span>
              </div>
            )}

            {step === 1 ? (
              <form onSubmit={handleSendOTP} className="space-y-4">
                <div>
                  <label htmlFor="student-email" className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-deep-blue">Institutional email</label>
                  <input
                    id="student-email"
                    type="email"
                    autoComplete="email"
                    required
                    placeholder="name@iiitl.ac.in"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-3 text-sm text-ink placeholder:text-slate-400 focus:border-sea focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-100"
                  />
                </div>

                <div>
                  <label htmlFor="student-roll" className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-deep-blue">Roll number</label>
                  <input
                    id="student-roll"
                    type="text"
                    autoComplete="off"
                    required
                    placeholder="e.g. LCB2023018"
                    value={rollNumber}
                    onChange={(event) => setRollNumber(event.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-3 text-sm uppercase text-ink placeholder:normal-case placeholder:text-slate-400 focus:border-sea focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-100"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="group mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-accent-hover disabled:cursor-wait disabled:opacity-55"
                >
                  {loading ? "Sending your code…" : "Continue with email"}
                  {!loading && <ArrowRight size={16} className="transition group-hover:translate-x-0.5" />}
                </button>
              </form>
            ) : (
              <form onSubmit={handleVerifyOTP} className="space-y-4">
                <div>
                  <div className="mb-1.5 flex items-center justify-between gap-3">
                    <label htmlFor="student-otp" className="block text-xs font-bold uppercase tracking-wide text-deep-blue">6-digit verification code</label>
                    <button
                      type="button"
                      onClick={() => { setStep(1); setOtp(""); setError(""); }}
                      className="shrink-0 text-xs font-semibold text-sea hover:text-ink"
                    >
                      Change email
                    </button>
                  </div>
                  <input
                    id="student-otp"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    required
                    placeholder="000000"
                    value={otp}
                    onChange={(event) => setOtp(event.target.value.replace(/\D/g, ""))}
                    className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-3.5 text-center font-mono text-xl font-bold tracking-[0.55em] text-ink placeholder:text-slate-300 focus:border-sea focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-100"
                  />
                  <p className="mt-2 flex items-center gap-1.5 text-xs text-muted"><LockKeyhole size={13} /> For your security, this code expires in 5 minutes.</p>
                </div>

                <button
                  type="submit"
                  disabled={loading || otp.length !== 6}
                  className="group flex w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {loading ? "Verifying…" : "Verify and enter"}
                  {!loading && <ArrowRight size={16} className="transition group-hover:translate-x-0.5" />}
                </button>

                <div className="text-center text-xs text-muted">
                  {timer > 0 ? (
                    <span>Request a new code in <span className="font-semibold tabular-nums text-ink">{timer}s</span></span>
                  ) : (
                    <button type="button" onClick={handleSendOTP} disabled={loading} className="font-semibold text-sea hover:text-ink disabled:opacity-50">
                      {loading ? "Sending…" : "Resend verification code"}
                    </button>
                  )}
                </div>
              </form>
            )}

            <div className="mt-7 flex items-start gap-3 border-t border-slate-100 pt-5">
              <ShieldCheck className="mt-0.5 shrink-0 text-sea" size={17} />
              <p className="text-xs leading-5 text-muted">Access is limited to verified IIIT Lucknow students. Your one-time code is sent to your institutional email.</p>
            </div>
          </div>
        </section>

        <LoginWelcomePanel
          audience="Student portal"
          title={<>Campus life,<br />all in one place.</>}
        />
      </main>
    </div>
  );
}
