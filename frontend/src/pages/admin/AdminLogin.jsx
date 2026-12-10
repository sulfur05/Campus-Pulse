import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Activity, ArrowRight, BookOpen, ClipboardCheck, Eye, EyeOff } from "lucide-react";
import { loginAdmin } from "../../api/auth";
import { useAuth } from "../../hooks/useAuth";
import BrandLogo from "../../components/BrandLogo";
import LoginWelcomePanel from "../../components/LoginWelcomePanel";

const adminFeatures = [
  { icon: ClipboardCheck, label: "Review campus reports" },
  { icon: BookOpen, label: "Manage shared resources" },
  { icon: Activity, label: "Support campus services" },
];

export default function AdminLogin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();
  const { loginVerifiedStudent } = useAuth();

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const result = await loginAdmin(email, password);
      loginVerifiedStudent(result.user);
      navigate("/admin");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-paper px-4 py-5 sm:px-6 sm:py-8 lg:grid lg:place-items-center">
      <main className="mx-auto grid w-full max-w-6xl overflow-hidden rounded-[26px] border border-slate-200 bg-white shadow-[0_24px_80px_rgba(33,57,93,0.12)] lg:min-h-[670px] lg:grid-cols-[1.06fr_.94fr]">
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
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-sea">Administration</p>
              <h1 className="mt-2 font-display text-[28px] font-semibold leading-tight tracking-[-0.035em] text-ink sm:text-3xl">Admin sign in</h1>
              <p className="mt-2 text-sm leading-6 text-muted">Sign in to manage campus reports and student services.</p>
            </div>

            {error && <div role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm font-medium text-red-700">{error}</div>}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="admin-email" className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-deep-blue">Institutional email</label>
                <input
                  id="admin-email"
                  type="email"
                  autoComplete="username"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="admin@college.edu"
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-3 text-sm text-ink placeholder:text-slate-400 focus:border-sea focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-100"
                />
              </div>

              <div>
                <label htmlFor="admin-password" className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-deep-blue">Password</label>
                <div className="relative">
                  <input
                    id="admin-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="Enter your password"
                    className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-3 pr-11 text-sm text-ink placeholder:text-slate-400 focus:border-sea focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-100"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((visible) => !visible)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 transition hover:text-ink"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="group mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-accent-hover disabled:cursor-wait disabled:opacity-55"
              >
                {loading ? "Signing in…" : "Sign in to admin portal"}
                {!loading && <ArrowRight size={16} className="transition group-hover:translate-x-0.5" />}
              </button>
            </form>

            <div className="mt-7 border-t border-slate-100 pt-5 text-center">
              <button type="button" onClick={() => navigate("/student/login")} className="text-sm font-semibold text-sea transition hover:text-ink">
                Back to student portal
              </button>
            </div>
          </div>
        </section>

        <LoginWelcomePanel
          audience="Admin portal"
          title={<>Support the people<br />behind campus life.</>}
          description="A clear workspace for reviewing reports, managing shared resources, and supporting campus services."
          items={adminFeatures}
        />
      </main>
    </div>
  );
}
