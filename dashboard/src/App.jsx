import { useState } from "react";
import {
    BrowserRouter,
    NavLink,
    Route,
    Routes,
    useLocation,
    useNavigate,
} from "react-router-dom";
import {
    Activity,
    AlertTriangle,
    ArrowRight,
    BarChart3,
    Bell,
    Building2,
    CheckCircle2,
    Check,
    ChevronDown,
    ChevronRight,
    CircleAlert,
    CircleHelp,
    ClipboardList,
    Clock3,
    Construction,
    Droplets,
    Eye,
    EyeOff,
    FileText,
    Filter,
    Gauge,
    Home,
    LayoutDashboard,
    Lightbulb,
    LocateFixed,
    LockKeyhole,
    Mail,
    Map,
    MapPin,
    Menu,
    MoreHorizontal,
    Phone,
    Plus,
    RefreshCw,
    Search,
    Settings,
    ShieldCheck,
    Siren,
    Trash2,
    UserRound,
    UsersRound,
    Waves,
    X,
} from "lucide-react";
import "./App.css";
import ComplaintManagement from "./ComplaintManagement.jsx";
import MunicipalPortal from "./MunicipalPortal.jsx";
import AuthorityRegister from "./AuthorityRegister.jsx";
import { municipalLogin, setMunicipalToken } from "./municipalApi.js";

const navigation = [
    { label: "Dashboard", icon: LayoutDashboard, path: "/dashboard" },
    { label: "All Issues", icon: ClipboardList, path: "/issues" },
    { label: "Priority Issues", icon: AlertTriangle, path: "/priority" },
    { label: "Map", icon: Map, path: "/map" },
    { label: "Resolved Issues", icon: ShieldCheck, path: "/resolved" },
    { label: "Analytics", icon: BarChart3, path: "/analytics" },
    { label: "Notifications", icon: Bell, path: "/notifications" },
    { label: "Settings", icon: Settings, path: "/settings" },
];

function Login() {
    const navigate = useNavigate();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [message, setMessage] = useState("");

    async function handleSubmit(event) {
        event.preventDefault();
        if (!email.trim() || !password.trim()) {
            setMessage("Enter your email and password to continue.");
            return;
        }
        setMessage("Signing in...");
        try {
            const result = await municipalLogin(email.trim(), password);
            setMunicipalToken(result.token);
            navigate("/dashboard");
        } catch (error) {
            setMessage(error.message);
        }
    }

    return (
        <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#f4f7fb] px-5 py-10">
            <div className="pointer-events-none absolute -left-28 -top-28 h-72 w-72 rounded-full bg-[#dcecf0]/70 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-32 -right-24 h-80 w-80 rounded-full bg-[#e2e8f5]/80 blur-3xl" />
            <section className="dashboard-enter relative grid w-full max-w-[980px] overflow-hidden rounded-2xl border border-[#dfe6ef] bg-white shadow-[0_18px_55px_rgba(27,56,94,.12)] md:grid-cols-[.9fr_1.1fr]">
                <div className="hidden flex-col justify-between bg-[#102b50] p-10 text-white md:flex">
                    <div>
                        <div className="flex items-center gap-3">
                            <div className="grid h-10 w-10 place-items-center rounded-xl bg-[#4ed1be] text-[#102b50]">
                                <Building2 size={22} strokeWidth={2.4} />
                            </div>
                            <div>
                                <p className="font-['Space_Grotesk'] text-lg font-bold">
                                    CivicConnect
                                </p>
                                <p className="text-[10px] uppercase tracking-[.19em] text-[#9db1cc]">
                                    Community platform
                                </p>
                            </div>
                        </div>
                        <div className="mt-24">
                            <p className="mb-4 text-xs font-semibold uppercase tracking-[.18em] text-[#4ed1be]">
                                Your civic voice
                            </p>
                            <h1 className="max-w-xs font-['Space_Grotesk'] text-4xl font-semibold leading-[1.08] tracking-tight">
                                Better connected communities.
                            </h1>
                            <p className="mt-5 max-w-xs text-sm leading-7 text-[#b5c3d7]">
                                Stay informed, report what matters, and help
                                shape the places you call home.
                            </p>
                        </div>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-[#9db1cc]">
                        <UsersRound size={16} className="text-[#4ed1be]" />{" "}
                        Built for stronger communities
                    </div>
                </div>
                <div className="px-6 py-9 sm:px-12 sm:py-12">
                    <div className="mb-9 md:hidden">
                        <div className="flex items-center gap-3">
                            <div className="grid h-10 w-10 place-items-center rounded-xl bg-[#102b50] text-[#4ed1be]">
                                <Building2 size={22} />
                            </div>
                            <p className="font-['Space_Grotesk'] text-xl font-bold text-[#102b50]">
                                CivicConnect
                            </p>
                        </div>
                    </div>
                    <div className="mb-8">
                        <p className="mb-2 text-xs font-semibold uppercase tracking-[.17em] text-[#2e9e91]">
                            Welcome back
                        </p>
                        <h2 className="font-['Space_Grotesk'] text-3xl font-semibold tracking-tight text-[#203654]">
                            Sign in to your account
                        </h2>
                        <p className="mt-2 text-sm text-[#8090a5]">
                            Access your community dashboard securely.
                        </p>
                    </div>
                    <form onSubmit={handleSubmit} className="space-y-5">
                        <label className="block">
                            <span className="mb-2 block text-xs font-semibold text-[#52647d]">
                                Email address
                            </span>
                            <span className="relative block">
                                <Mail
                                    size={17}
                                    className="pointer-events-none absolute left-3.5 top-3.5 text-[#91a0b3]"
                                />
                                <input
                                    type="email"
                                    value={email}
                                    onChange={(event) =>
                                        setEmail(event.target.value)
                                    }
                                    placeholder="you@example.com"
                                    autoComplete="email"
                                    className="h-12 w-full rounded-lg border border-[#dce4ed] bg-[#fbfcfe] pl-11 pr-4 text-sm text-[#203654] outline-none transition placeholder:text-[#aeb9c6] focus:border-[#4baea5] focus:ring-4 focus:ring-[#4baea5]/10"
                                />
                            </span>
                        </label>
                        <label className="block">
                            <span className="mb-2 block text-xs font-semibold text-[#52647d]">
                                Password
                            </span>
                            <span className="relative block">
                                <LockKeyhole
                                    size={17}
                                    className="pointer-events-none absolute left-3.5 top-3.5 text-[#91a0b3]"
                                />
                                <input
                                    type={showPassword ? "text" : "password"}
                                    value={password}
                                    onChange={(event) =>
                                        setPassword(event.target.value)
                                    }
                                    placeholder="Enter your password"
                                    autoComplete="current-password"
                                    className="h-12 w-full rounded-lg border border-[#dce4ed] bg-[#fbfcfe] pl-11 pr-12 text-sm text-[#203654] outline-none transition placeholder:text-[#aeb9c6] focus:border-[#4baea5] focus:ring-4 focus:ring-[#4baea5]/10"
                                />
                                <button
                                    type="button"
                                    aria-label={
                                        showPassword
                                            ? "Hide password"
                                            : "Show password"
                                    }
                                    onClick={() =>
                                        setShowPassword((visible) => !visible)
                                    }
                                    className="absolute right-3.5 top-3.5 text-[#8292a7] hover:text-[#244d72]"
                                >
                                    {showPassword ? (
                                        <EyeOff size={18} />
                                    ) : (
                                        <Eye size={18} />
                                    )}
                                </button>
                            </span>
                        </label>
                        <div className="flex justify-end">
                            <button
                                type="button"
                                onClick={() =>
                                    setMessage(
                                        "Password reset is available once an account service is connected.",
                                    )
                                }
                                className="text-xs font-semibold text-[#287f87] hover:underline"
                            >
                                Forgot Password?
                            </button>
                        </div>
                        {message && (
                            <p
                                role="status"
                                className="flex items-start gap-2 rounded-lg bg-[#eef7f6] px-3 py-2.5 text-xs leading-relaxed text-[#287f87]"
                            >
                                <CheckCircle2
                                    size={15}
                                    className="mt-0.5 shrink-0"
                                />
                                {message}
                            </p>
                        )}
                        <button
                            type="submit"
                            className="flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-[#173860] text-sm font-semibold text-white shadow-[0_5px_14px_rgba(23,56,96,.2)] transition hover:bg-[#224d79] focus:outline-none focus:ring-4 focus:ring-[#173860]/20"
                        >
                            Login <ArrowRight size={17} />
                        </button>
                    </form>
                    <p className="mt-8 text-center text-sm text-[#8090a5]">
                        Don't have an account?{" "}
                        <button
                            onClick={() => navigate("/register")}
                            className="font-semibold text-[#287f87] hover:underline"
                        >
                            Register
                        </button>
                    </p>
                </div>
            </section>
        </main>
    );
}

function RegisterField({
    name,
    label,
    type = "text",
    placeholder,
    icon: Icon,
    autoComplete,
    value,
    onChange,
    error,
    className = "",
}) {
    return (
        <label className="block">
            <span className="mb-1.5 block text-xs font-semibold text-[#52647d]">
                {label}
            </span>
            <span className="relative block">
                <Icon
                    size={16}
                    className="pointer-events-none absolute left-3.5 top-3 text-[#91a0b3]"
                />
                <input
                    name={name}
                    type={type}
                    value={value}
                    onChange={onChange}
                    placeholder={placeholder}
                    autoComplete={autoComplete}
                    className={`${className} h-11 w-full rounded-lg border bg-[#fbfcfe] pl-11 pr-4 text-sm text-[#203654] outline-none transition placeholder:text-[#aeb9c6] focus:border-[#4baea5] focus:ring-4 focus:ring-[#4baea5]/10 ${error ? "border-[#df837a]" : "border-[#dce4ed]"}`}
                    aria-invalid={Boolean(error)}
                />
                {error && (
                    <span className="mt-1 block text-[11px] text-[#c5665d]">
                        {error}
                    </span>
                )}
            </span>
        </label>
    );
}

function Register() {
    const navigate = useNavigate();
    const [form, setForm] = useState({
        fullName: "",
        email: "",
        mobile: "",
        password: "",
        confirmPassword: "",
    });
    const [errors, setErrors] = useState({});
    const [showPassword, setShowPassword] = useState(false);

    function updateField(event) {
        const { name, value } = event.target;
        setForm((current) => ({ ...current, [name]: value }));
        setErrors((current) => ({ ...current, [name]: "" }));
    }

    function validate() {
        const nextErrors = {};
        if (!form.fullName.trim())
            nextErrors.fullName = "Please enter your full name.";
        if (!form.email.trim())
            nextErrors.email = "Please enter your email address.";
        else if (!/^\S+@\S+\.\S+$/.test(form.email))
            nextErrors.email = "Please enter a valid email address.";
        if (!form.mobile.trim())
            nextErrors.mobile = "Please enter your mobile number.";
        else if (!/^[0-9+()\-\s]{7,}$/.test(form.mobile))
            nextErrors.mobile = "Please enter a valid mobile number.";
        if (!form.password) nextErrors.password = "Please create a password.";
        else if (form.password.length < 8)
            nextErrors.password =
                "Your password must be at least 8 characters.";
        if (!form.confirmPassword)
            nextErrors.confirmPassword = "Please confirm your password.";
        else if (form.password !== form.confirmPassword)
            nextErrors.confirmPassword = "Passwords do not match.";
        return nextErrors;
    }

    function handleSubmit(event) {
        event.preventDefault();
        const nextErrors = validate();
        if (Object.keys(nextErrors).length) {
            setErrors(nextErrors);
            return;
        }
        navigate("/dashboard");
    }

    return (
        <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#f4f7fb] px-5 py-8">
            <div className="pointer-events-none absolute -left-28 -top-28 h-72 w-72 rounded-full bg-[#dcecf0]/70 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-32 -right-24 h-80 w-80 rounded-full bg-[#e2e8f5]/80 blur-3xl" />
            <section className="dashboard-enter relative w-full max-w-[550px] rounded-2xl border border-[#dfe6ef] bg-white px-6 py-8 shadow-[0_18px_55px_rgba(27,56,94,.12)] sm:px-11 sm:py-10">
                <div className="mb-7 flex items-center gap-3">
                    <div className="grid h-10 w-10 place-items-center rounded-xl bg-[#102b50] text-[#4ed1be]">
                        <Building2 size={22} />
                    </div>
                    <div>
                        <p className="font-['Space_Grotesk'] text-xl font-bold text-[#102b50]">
                            CivicConnect
                        </p>
                        <p className="text-[10px] uppercase tracking-[.19em] text-[#8b9bb0]">
                            Community platform
                        </p>
                    </div>
                </div>
                <div className="mb-7">
                    <p className="mb-2 text-xs font-semibold uppercase tracking-[.17em] text-[#2e9e91]">
                        Join your community
                    </p>
                    <h1 className="font-['Space_Grotesk'] text-3xl font-semibold tracking-tight text-[#203654]">
                        Create your account
                    </h1>
                    <p className="mt-2 text-sm text-[#8090a5]">
                        Get connected to the issues that matter to you.
                    </p>
                </div>
                <form onSubmit={handleSubmit} noValidate className="space-y-4">
                    <RegisterField
                        name="fullName"
                        label="Full name"
                        placeholder="Your full name"
                        icon={UserRound}
                        autoComplete="name"
                        value={form.fullName}
                        onChange={updateField}
                        error={errors.fullName}
                    />
                    <RegisterField
                        name="email"
                        label="Email address"
                        type="email"
                        placeholder="you@example.com"
                        icon={Mail}
                        autoComplete="email"
                        value={form.email}
                        onChange={updateField}
                        error={errors.email}
                    />
                    <RegisterField
                        name="mobile"
                        label="Mobile number"
                        type="tel"
                        placeholder="Your mobile number"
                        icon={Phone}
                        autoComplete="tel"
                        value={form.mobile}
                        onChange={updateField}
                        error={errors.mobile}
                    />
                    <div className="grid gap-4 sm:grid-cols-2">
                        <label className="block">
                            <span className="mb-1.5 block text-xs font-semibold text-[#52647d]">
                                Password
                            </span>
                            <span className="relative block">
                                <LockKeyhole
                                    size={16}
                                    className="pointer-events-none absolute left-3.5 top-3 text-[#91a0b3]"
                                />
                                <input
                                    name="password"
                                    type={showPassword ? "text" : "password"}
                                    value={form.password}
                                    onChange={updateField}
                                    placeholder="At least 8 characters"
                                    autoComplete="new-password"
                                    className="h-11 w-full rounded-lg border border-[#dce4ed] bg-[#fbfcfe] pl-11 pr-10 text-sm text-[#203654] outline-none transition placeholder:text-[#aeb9c6] focus:border-[#4baea5] focus:ring-4 focus:ring-[#4baea5]/10"
                                    aria-invalid={Boolean(errors.password)}
                                />
                                <button
                                    type="button"
                                    aria-label={
                                        showPassword
                                            ? "Hide password"
                                            : "Show password"
                                    }
                                    onClick={() =>
                                        setShowPassword((visible) => !visible)
                                    }
                                    className="absolute right-3 top-2.5 text-[#8292a7]"
                                >
                                    {showPassword ? (
                                        <EyeOff size={17} />
                                    ) : (
                                        <Eye size={17} />
                                    )}
                                </button>
                                {errors.password && (
                                    <span className="mt-1 block text-[11px] text-[#c5665d]">
                                        {errors.password}
                                    </span>
                                )}
                            </span>
                        </label>
                        <RegisterField
                            name="confirmPassword"
                            label="Confirm password"
                            type={showPassword ? "text" : "password"}
                            placeholder="Re-enter password"
                            icon={LockKeyhole}
                            autoComplete="new-password"
                            value={form.confirmPassword}
                            onChange={updateField}
                            error={errors.confirmPassword}
                        />
                    </div>
                    <button
                        type="submit"
                        className="mt-2 flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-[#173860] text-sm font-semibold text-white shadow-[0_5px_14px_rgba(23,56,96,.2)] transition hover:bg-[#224d79] focus:outline-none focus:ring-4 focus:ring-[#173860]/20"
                    >
                        Register <ArrowRight size={17} />
                    </button>
                </form>
                <p className="mt-7 text-center text-sm text-[#8090a5]">
                    Already have an account?{" "}
                    <button
                        onClick={() => navigate("/")}
                        className="font-semibold text-[#287f87] hover:underline"
                    >
                        Login
                    </button>
                </p>
            </section>
        </main>
    );
}

function Sidebar({ open, onClose }) {
    return (
        <>
            {open && (
                <button
                    aria-label="Close navigation"
                    onClick={onClose}
                    className="fixed inset-0 z-30 bg-[#0b1930]/40 lg:hidden"
                />
            )}
            <aside
                className={`fixed inset-y-0 left-0 z-40 flex w-[264px] flex-col bg-[#102342] text-white transition-transform duration-200 lg:translate-x-0 ${open ? "translate-x-0" : "-translate-x-full"}`}
            >
                <div className="flex h-[82px] items-center justify-between border-b border-white/10 px-7">
                    <div className="flex items-center gap-3">
                        <div className="grid h-9 w-9 place-items-center rounded-lg bg-[#48cdb9] text-[#102342]">
                            <Building2 size={20} strokeWidth={2.5} />
                        </div>
                        <div>
                            <p className="font-['Space_Grotesk'] text-[17px] font-bold tracking-tight">
                                Civic AI
                            </p>
                            <p className="text-[10px] uppercase tracking-[.18em] text-[#9eafc9]">
                                Administration
                            </p>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        aria-label="Close navigation"
                        className="text-[#9eafc9] lg:hidden"
                    >
                        <X size={20} />
                    </button>
                </div>
                <nav className="flex-1 px-4 py-7">
                    <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[.17em] text-[#7285a4]">
                        Workspace
                    </p>
                    {navigation.map(({ label, icon: Icon, path }) => (
                        <NavLink
                            key={path}
                            to={path}
                            end={path === "/"}
                            onClick={onClose}
                            className="nav-link mb-1 flex items-center gap-3 rounded-lg px-3 py-3 text-[13px] font-medium text-[#aebbd0]"
                        >
                            <Icon size={18} strokeWidth={1.8} />
                            <span>{label}</span>
                        </NavLink>
                    ))}
                </nav>
                <div className="m-4 rounded-xl border border-white/10 bg-white/[.04] p-4">
                    <div className="mb-3 flex items-center gap-2 text-[#48cdb9]">
                        <CircleHelp size={16} />
                        <span className="text-xs font-semibold">
                            Need assistance?
                        </span>
                    </div>
                    <p className="mb-3 text-[11px] leading-relaxed text-[#92a4c0]">
                        Connect your data source to begin monitoring civic
                        issues.
                    </p>
                    <button className="text-xs font-semibold text-white underline decoration-[#48cdb9] underline-offset-4">
                        View documentation
                    </button>
                </div>
                <div className="border-t border-white/10 px-7 py-5">
                    <p className="text-[11px] text-[#7285a4]">
                        Civic AI Platform
                    </p>
                    <p className="mt-1 text-[10px] text-[#536987]">
                        Municipal operations workspace
                    </p>
                </div>
            </aside>
        </>
    );
}

function Header({ onMenu }) {
    const location = useLocation();
    const current =
        navigation.find((item) => item.path === location.pathname)?.label ||
        "Dashboard";
    return (
        <header className="flex h-[82px] items-center justify-between border-b border-[#e3e8f0] bg-white px-5 sm:px-8 lg:px-10">
            <div className="flex items-center gap-4">
                <button
                    onClick={onMenu}
                    aria-label="Open navigation"
                    className="rounded-lg p-2 text-[#536581] hover:bg-[#f1f4f8] lg:hidden"
                >
                    <Menu size={21} />
                </button>
                <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[.14em] text-[#8190a7]">
                        Civic AI / {current}
                    </p>
                    <p className="mt-1 text-xs text-[#9aa6b8]">
                        Municipal operations center
                    </p>
                </div>
            </div>
            <div className="flex items-center gap-3">
                <button
                    aria-label="Search"
                    className="rounded-lg p-2.5 text-[#667791] hover:bg-[#f1f4f8]"
                >
                    <Search size={19} />
                </button>
                <button
                    aria-label="Notifications"
                    className="relative rounded-lg p-2.5 text-[#667791] hover:bg-[#f1f4f8]"
                >
                    <Bell size={19} />
                    <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-[#ee786b]" />
                </button>
                <div className="ml-1 hidden h-8 w-px bg-[#e5eaf1] sm:block" />
                <button
                    className="flex items-center gap-2 rounded-lg p-1.5 pl-2 hover:bg-[#f1f4f8]"
                    aria-label="Open account menu"
                >
                    <div className="grid h-8 w-8 place-items-center rounded-full bg-[#dce9f5] text-xs font-bold text-[#2a5b85]">
                        MA
                    </div>
                    <ChevronDown size={15} className="text-[#8390a4]" />
                </button>
            </div>
        </header>
    );
}

function EmptyState({
    icon: Icon = Activity,
    title = "No data available",
    description = "Data will appear here once your connected source begins sending records.",
}) {
    return (
        <div className="flex min-h-[190px] flex-col items-center justify-center px-5 text-center">
            <div className="mb-3 grid h-11 w-11 place-items-center rounded-full bg-[#eef4f8] text-[#66839c]">
                <Icon size={20} strokeWidth={1.7} />
            </div>
            <p className="text-sm font-semibold text-[#3b4d68]">{title}</p>
            <p className="mt-1 max-w-xs text-xs leading-relaxed text-[#8a98aa]">
                {description}
            </p>
        </div>
    );
}

function StatCard({ label, icon: Icon, tone }) {
    const toneClass = {
        blue: "bg-[#eaf1fa] text-[#3972a7]",
        teal: "bg-[#e6f6f3] text-[#278e81]",
        amber: "bg-[#fff4df] text-[#bf802b]",
        green: "bg-[#eaf6ef] text-[#3c9766]",
    }[tone];
    return (
        <div className="rounded-xl border border-[#e2e8f0] bg-white p-5 shadow-[0_2px_8px_rgba(25,48,81,.03)]">
            <div className="flex items-start justify-between">
                <div
                    className={`grid h-9 w-9 place-items-center rounded-lg ${toneClass}`}
                >
                    <Icon size={18} />
                </div>
                <span className="text-[10px] font-semibold uppercase tracking-wider text-[#a2adbc]">
                    Current
                </span>
            </div>
            <p className="mt-5 text-[29px] font-semibold tracking-tight text-[#253451]">
                —
            </p>
            <p className="mt-1 text-xs font-medium text-[#73829a]">{label}</p>
            <p className="mt-3 text-[10px] text-[#a4afbd]">No data available</p>
        </div>
    );
}

function Dashboard() {
    return (
        <div className="dashboard-enter space-y-7">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div>
                    <p className="mb-2 text-xs font-semibold uppercase tracking-[.16em] text-[#2e9e91]">
                        Overview
                    </p>
                    <h1 className="font-['Space_Grotesk'] text-[29px] font-semibold tracking-tight text-[#253451]">
                        Municipal Dashboard
                    </h1>
                    <p className="mt-2 text-sm text-[#7c899d]">
                        A real-time view of your municipality's service
                        activity.
                    </p>
                </div>
                <button className="flex w-fit items-center gap-2 rounded-lg bg-[#173860] px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#224d79]">
                    <Activity size={16} /> Connect data source
                </button>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard
                    label="Total Issues"
                    icon={ClipboardList}
                    tone="blue"
                />
                <StatCard label="Pending" icon={Activity} tone="teal" />
                <StatCard
                    label="In Progress"
                    icon={AlertTriangle}
                    tone="amber"
                />
                <StatCard label="Resolved" icon={ShieldCheck} tone="green" />
            </div>
            <div className="grid gap-5 xl:grid-cols-[1.1fr_.9fr]">
                <section className="overflow-hidden rounded-xl border border-[#e2e8f0] bg-white shadow-[0_2px_8px_rgba(25,48,81,.03)]">
                    <div className="flex items-center justify-between border-b border-[#edf0f4] px-5 py-4">
                        <div>
                            <h2 className="text-sm font-bold text-[#31425e]">
                                Priority Issues
                            </h2>
                            <p className="mt-1 text-[11px] text-[#98a5b5]">
                                Items requiring immediate attention
                            </p>
                        </div>
                        <AlertTriangle size={18} className="text-[#bf802b]" />
                    </div>
                    <EmptyState
                        icon={AlertTriangle}
                        title="No priority issues"
                        description="There are no priority issues to display right now."
                    />
                </section>
                <section className="overflow-hidden rounded-xl border border-[#e2e8f0] bg-white shadow-[0_2px_8px_rgba(25,48,81,.03)]">
                    <div className="flex items-center justify-between border-b border-[#edf0f4] px-5 py-4">
                        <div>
                            <h2 className="text-sm font-bold text-[#31425e]">
                                Issue Map
                            </h2>
                            <p className="mt-1 text-[11px] text-[#98a5b5]">
                                Geographic distribution of issues
                            </p>
                        </div>
                        <Map size={18} className="text-[#3972a7]" />
                    </div>
                    <EmptyState
                        icon={Map}
                        title="No map data available"
                        description="Connect an issue source to see activity on the map."
                    />
                </section>
            </div>
            <section className="dashboard-enter-delay overflow-hidden rounded-xl border border-[#e2e8f0] bg-white shadow-[0_2px_8px_rgba(25,48,81,.03)]">
                <div className="flex items-center justify-between border-b border-[#edf0f4] px-5 py-4">
                    <div>
                        <h2 className="text-sm font-bold text-[#31425e]">
                            Recent Activity
                        </h2>
                        <p className="mt-1 text-[11px] text-[#98a5b5]">
                            Latest changes across your workspace
                        </p>
                    </div>
                    <button className="text-xs font-semibold text-[#2e7a88] hover:underline">
                        View all
                    </button>
                </div>
                <EmptyState
                    icon={Activity}
                    title="No recent activity"
                    description="Activity will appear here when issues are added or updated."
                />
            </section>
        </div>
    );
}

const authorityComplaints = [
    {
        id: "CC1024",
        category: "Roads & Potholes",
        description: "Large pothole creating a hazard near the main crossing.",
        location: "Sector 12",
        reported: "May 21, 2024 · 09:42",
        priority: "High",
        score: 92,
        status: "In Progress",
        department: "Roads & Infrastructure",
        officer: "A. Mehta",
        deadline: "May 23, 2024",
        tone: "red",
    },
    {
        id: "CC1025",
        category: "Garbage",
        description:
            "Waste accumulation reported beside the neighborhood market.",
        location: "Shastri Nagar",
        reported: "May 21, 2024 · 08:15",
        priority: "Medium",
        score: 67,
        status: "Assigned",
        department: "Sanitation",
        officer: "R. Khan",
        deadline: "May 24, 2024",
        tone: "amber",
    },
    {
        id: "CC1026",
        category: "Streetlight",
        description: "Streetlight has been out along the pedestrian walkway.",
        location: "Raj Nagar",
        reported: "May 20, 2024 · 18:30",
        priority: "Low",
        score: 34,
        status: "Resolved",
        department: "Electrical / Street Lighting",
        officer: "S. Rao",
        deadline: "May 22, 2024",
        tone: "green",
    },
    {
        id: "CC1027",
        category: "Water Supply",
        description: "Low water pressure affecting several connected homes.",
        location: "Green Park",
        reported: "May 20, 2024 · 14:05",
        priority: "High",
        score: 86,
        status: "Verified",
        department: "Water Supply",
        officer: "Unassigned",
        deadline: "May 22, 2024",
        tone: "red",
    },
    {
        id: "CC1028",
        category: "Drainage",
        description: "Blocked drain causing standing water after rainfall.",
        location: "Old Town",
        reported: "May 19, 2024 · 11:20",
        priority: "Medium",
        score: 71,
        status: "New",
        department: "Drainage",
        officer: "Unassigned",
        deadline: "May 25, 2024",
        tone: "amber",
    },
];

const departmentRows = [
    ["Roads & Infrastructure", "42", "12", "18", "12", "3", "71%"],
    ["Sanitation", "36", "9", "14", "13", "2", "78%"],
    ["Water Supply", "28", "8", "11", "9", "1", "81%"],
    ["Electrical / Street Lighting", "24", "5", "8", "11", "0", "92%"],
    ["Drainage", "19", "6", "7", "6", "2", "68%"],
    ["Public Safety", "15", "3", "5", "7", "0", "94%"],
];

const hotspotRows = [
    { label: "Sector 12", type: "Potholes", level: "High", x: "28%", y: "34%" },
    {
        label: "Shastri Nagar",
        type: "Garbage",
        level: "Medium",
        x: "70%",
        y: "28%",
    },
    {
        label: "Green Park",
        type: "Water supply",
        level: "High",
        x: "58%",
        y: "67%",
    },
    { label: "Old Town", type: "Drainage", level: "Low", x: "24%", y: "72%" },
];

const statusStyles = {
    New: "bg-[#eef2f8] text-[#536986]",
    Verified: "bg-[#eaf0fb] text-[#416e9f]",
    Assigned: "bg-[#fff4df] text-[#ae762b]",
    "In Progress": "bg-[#e8f5f4] text-[#267f82]",
    Resolved: "bg-[#eaf6ef] text-[#39875f]",
    Rejected: "bg-[#fbeceb] text-[#bc625d]",
    Overdue: "bg-[#fbeceb] text-[#b7504e]",
};

function MetricCard({ label, value, trend, icon: Icon, accent = "blue" }) {
    const accents = {
        blue: "bg-[#eaf1fa] text-[#3972a7]",
        teal: "bg-[#e6f6f3] text-[#278e81]",
        amber: "bg-[#fff4df] text-[#bf802b]",
        red: "bg-[#fbeceb] text-[#bc625d]",
        indigo: "bg-[#edf0fb] text-[#5966a3]",
    };
    return (
        <div className="rounded-xl border border-[#e2e8f0] bg-white p-4 shadow-[0_2px_8px_rgba(25,48,81,.035)]">
            <div className="flex items-start justify-between">
                <div
                    className={`grid h-8 w-8 place-items-center rounded-lg ${accents[accent]}`}
                >
                    <Icon size={16} />
                </div>
                <span
                    className={`text-[10px] font-bold ${trend.startsWith("+") ? "text-[#3d9b71]" : "text-[#c46a61]"}`}
                >
                    {trend}
                </span>
            </div>
            <p className="mt-4 font-['Space_Grotesk'] text-[25px] font-semibold tracking-tight text-[#263956]">
                {value}
            </p>
            <p className="mt-1 text-[11px] font-medium text-[#76869d]">
                {label}
            </p>
        </div>
    );
}

function MunicipalDashboard() {
    const [complaints, setComplaints] = useState(authorityComplaints);
    const [selectedId, setSelectedId] = useState("CC1024");
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("All statuses");
    const [priorityFilter, setPriorityFilter] = useState("All priorities");
    const [sortBy, setSortBy] = useState("Newest");
    const [remarks, setRemarks] = useState("");
    const [toast, setToast] = useState("");
    const selected =
        complaints.find((complaint) => complaint.id === selectedId) ||
        complaints[0];
    const filteredComplaints = complaints
        .filter((complaint) => {
            const matchesSearch =
                `${complaint.id} ${complaint.category} ${complaint.location}`
                    .toLowerCase()
                    .includes(search.toLowerCase());
            return (
                matchesSearch &&
                (statusFilter === "All statuses" ||
                    complaint.status === statusFilter) &&
                (priorityFilter === "All priorities" ||
                    complaint.priority === priorityFilter)
            );
        })
        .sort((first, second) =>
            sortBy === "Highest priority"
                ? second.score - first.score
                : sortBy === "Oldest"
                  ? second.id.localeCompare(first.id)
                  : first.id.localeCompare(second.id),
        );

    function updateComplaint(changes) {
        setComplaints((current) =>
            current.map((complaint) =>
                complaint.id === selected.id
                    ? { ...complaint, ...changes }
                    : complaint,
            ),
        );
        setToast(`${selected.id} updated locally`);
        window.setTimeout(() => setToast(""), 2200);
    }

    return (
        <main className="min-h-screen bg-[#f5f7fb] text-[#253451]">
            <header className="sticky top-0 z-20 border-b border-[#e1e7ef] bg-white/95 backdrop-blur">
                <div className="mx-auto flex h-[76px] max-w-[1500px] items-center justify-between px-5 sm:px-8">
                    <div className="flex items-center gap-3">
                        <div className="grid h-9 w-9 place-items-center rounded-lg bg-[#102b50] text-[#4ed1be]">
                            <Building2 size={20} />
                        </div>
                        <div>
                            <p className="font-['Space_Grotesk'] text-[17px] font-bold text-[#102b50]">
                                CivicConnect
                            </p>
                            <p className="text-[9px] font-semibold uppercase tracking-[.18em] text-[#8696aa]">
                                Municipal Portal
                            </p>
                        </div>
                    </div>
                    <div className="hidden items-center gap-8 lg:flex">
                        <div className="text-right">
                            <p className="text-[10px] uppercase tracking-wider text-[#96a3b3]">
                                Tuesday, May 21, 2024
                            </p>
                            <p className="mt-1 text-xs font-semibold text-[#40536d]">
                                Municipal Operations Dashboard
                            </p>
                        </div>
                        <button
                            aria-label="Notifications"
                            className="relative rounded-lg p-2.5 text-[#63758d] hover:bg-[#f1f4f8]"
                        >
                            <Bell size={19} />
                            <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-[#e97569]" />
                        </button>
                        <div className="flex items-center gap-2 border-l border-[#e4e9f0] pl-6">
                            <div className="grid h-9 w-9 place-items-center rounded-full bg-[#dce9f5] text-xs font-bold text-[#2a5b85]">
                                AM
                            </div>
                            <div>
                                <p className="text-xs font-semibold text-[#354967]">
                                    Anita Mehta
                                </p>
                                <p className="text-[10px] text-[#8997a9]">
                                    Municipal Officer
                                </p>
                            </div>
                            <ChevronDown size={14} className="text-[#95a1b0]" />
                        </div>
                    </div>
                    <div className="flex items-center gap-2 lg:hidden">
                        <Bell size={18} className="text-[#63758d]" />
                        <div className="grid h-8 w-8 place-items-center rounded-full bg-[#dce9f5] text-[10px] font-bold text-[#2a5b85]">
                            AM
                        </div>
                    </div>
                </div>
                <nav className="hidden border-t border-[#edf0f4] lg:block">
                    <div className="mx-auto flex max-w-[1500px] gap-7 px-8">
                        {[
                            "Dashboard",
                            "Complaints",
                            "Map / Hotspots",
                            "Departments",
                            "Analytics",
                            "Reports",
                            "Notifications",
                            "Profile",
                        ].map((label, index) => (
                            <button
                                key={label}
                                className={`border-b-2 px-1 py-3 text-xs font-semibold ${index === 0 ? "border-[#35a99d] text-[#247e81]" : "border-transparent text-[#7d8ca0] hover:text-[#2c4668]"}`}
                            >
                                {label}
                            </button>
                        ))}
                    </div>
                </nav>
            </header>
            <div className="mx-auto max-w-[1500px] px-5 py-7 sm:px-8 lg:py-9">
                <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                    <div>
                        <p className="mb-2 text-xs font-bold uppercase tracking-[.16em] text-[#2e9e91]">
                            Command center
                        </p>
                        <h1 className="font-['Space_Grotesk'] text-[29px] font-semibold tracking-tight text-[#203654]">
                            Municipal Operations Dashboard
                        </h1>
                        <p className="mt-2 text-sm text-[#7d8ca1]">
                            Monitor, assign, and resolve civic complaints across
                            the municipality.
                        </p>
                    </div>
                    <button
                        onClick={() => setToast("Data refreshed locally")}
                        className="flex w-fit items-center gap-2 rounded-lg border border-[#dbe4ed] bg-white px-3.5 py-2.5 text-xs font-semibold text-[#50627b] shadow-sm hover:bg-[#f8fafc]"
                    >
                        <RefreshCw size={15} /> Refresh data
                    </button>
                </div>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-8">
                    <MetricCard
                        label="Total Complaints"
                        value="164"
                        trend="+12%"
                        icon={ClipboardList}
                    />
                    <MetricCard
                        label="New Complaints"
                        value="28"
                        trend="+8%"
                        icon={FileText}
                        accent="teal"
                    />
                    <MetricCard
                        label="Under Review"
                        value="19"
                        trend="+4%"
                        icon={CircleAlert}
                        accent="indigo"
                    />
                    <MetricCard
                        label="Assigned"
                        value="37"
                        trend="+6%"
                        icon={UsersRound}
                        accent="blue"
                    />
                    <MetricCard
                        label="In Progress"
                        value="31"
                        trend="+9%"
                        icon={Activity}
                        accent="amber"
                    />
                    <MetricCard
                        label="Resolved"
                        value="49"
                        trend="+15%"
                        icon={Check}
                        accent="teal"
                    />
                    <MetricCard
                        label="Overdue"
                        value="7"
                        trend="-3%"
                        icon={Clock3}
                        accent="red"
                    />
                    <MetricCard
                        label="High Priority"
                        value="14"
                        trend="+2%"
                        icon={AlertTriangle}
                        accent="red"
                    />
                </div>
                <div className="mt-7 grid gap-6 xl:grid-cols-[1.45fr_.85fr]">
                    <section className="overflow-hidden rounded-xl border border-[#e1e7ef] bg-white shadow-[0_2px_8px_rgba(25,48,81,.035)]">
                        <div className="border-b border-[#edf0f4] px-5 py-4">
                            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                                <div>
                                    <h2 className="font-['Space_Grotesk'] text-base font-semibold text-[#2b3e5c]">
                                        Complaint Management
                                    </h2>
                                    <p className="mt-1 text-[11px] text-[#8b98aa]">
                                        Review and coordinate citizen-submitted
                                        complaints
                                    </p>
                                </div>
                                <button className="flex items-center gap-2 text-xs font-semibold text-[#2c8189]">
                                    <Filter size={14} /> Saved views
                                </button>
                            </div>
                            <div className="mt-4 grid gap-2 sm:grid-cols-[1.5fr_1fr_1fr_1fr]">
                                <div className="relative">
                                    <Search
                                        size={15}
                                        className="absolute left-3 top-2.5 text-[#9ba8b7]"
                                    />
                                    <input
                                        value={search}
                                        onChange={(event) =>
                                            setSearch(event.target.value)
                                        }
                                        placeholder="Search ID, category, location"
                                        className="h-9 w-full rounded-md border border-[#dce4ed] bg-[#fbfcfe] pl-9 pr-3 text-xs outline-none focus:border-[#4baea5]"
                                    />
                                </div>
                                <select
                                    value={statusFilter}
                                    onChange={(event) =>
                                        setStatusFilter(event.target.value)
                                    }
                                    className="h-9 rounded-md border border-[#dce4ed] bg-[#fbfcfe] px-2 text-xs text-[#60718a] outline-none"
                                >
                                    <option>All statuses</option>
                                    {[
                                        "New",
                                        "Verified",
                                        "Assigned",
                                        "In Progress",
                                        "Resolved",
                                        "Rejected",
                                        "Overdue",
                                    ].map((value) => (
                                        <option key={value}>{value}</option>
                                    ))}
                                </select>
                                <select
                                    value={priorityFilter}
                                    onChange={(event) =>
                                        setPriorityFilter(event.target.value)
                                    }
                                    className="h-9 rounded-md border border-[#dce4ed] bg-[#fbfcfe] px-2 text-xs text-[#60718a] outline-none"
                                >
                                    <option>All priorities</option>
                                    <option>High</option>
                                    <option>Medium</option>
                                    <option>Low</option>
                                </select>
                                <select
                                    value={sortBy}
                                    onChange={(event) =>
                                        setSortBy(event.target.value)
                                    }
                                    className="h-9 rounded-md border border-[#dce4ed] bg-[#fbfcfe] px-2 text-xs text-[#60718a] outline-none"
                                >
                                    <option>Newest</option>
                                    <option>Oldest</option>
                                    <option>Highest priority</option>
                                </select>
                            </div>
                        </div>
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[850px] text-left">
                                <thead>
                                    <tr className="border-b border-[#edf0f4] text-[10px] uppercase tracking-wider text-[#95a2b2]">
                                        <th className="px-5 py-3 font-bold">
                                            Complaint
                                        </th>
                                        <th className="px-3 py-3 font-bold">
                                            Location
                                        </th>
                                        <th className="px-3 py-3 font-bold">
                                            Priority
                                        </th>
                                        <th className="px-3 py-3 font-bold">
                                            Status
                                        </th>
                                        <th className="px-3 py-3 font-bold">
                                            Department
                                        </th>
                                        <th className="px-3 py-3 font-bold">
                                            Deadline
                                        </th>
                                        <th className="px-3 py-3"></th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredComplaints.map((complaint) => (
                                        <tr
                                            key={complaint.id}
                                            onClick={() =>
                                                setSelectedId(complaint.id)
                                            }
                                            className={`cursor-pointer border-b border-[#f0f2f5] transition hover:bg-[#f8fbfc] ${selectedId === complaint.id ? "bg-[#f3faf9]" : ""}`}
                                        >
                                            <td className="px-5 py-3.5">
                                                <p className="text-[11px] font-bold text-[#35506e]">
                                                    {complaint.id}
                                                </p>
                                                <p className="mt-1 text-xs font-semibold text-[#52627a]">
                                                    {complaint.category}
                                                </p>
                                            </td>
                                            <td className="px-3 py-3 text-[11px] text-[#708098]">
                                                {complaint.location}
                                            </td>
                                            <td className="px-3 py-3">
                                                <span
                                                    className={`flex items-center gap-1.5 text-[10px] font-bold ${complaint.priority === "High" ? "text-[#bd5f5b]" : complaint.priority === "Medium" ? "text-[#af7b2f]" : "text-[#5685a2]"}`}
                                                >
                                                    <span
                                                        className={`h-1.5 w-1.5 rounded-full ${complaint.priority === "High" ? "bg-[#d87167]" : complaint.priority === "Medium" ? "bg-[#dfa94c]" : "bg-[#79a8bd]"}`}
                                                    />
                                                    {complaint.priority}
                                                </span>
                                            </td>
                                            <td className="px-3 py-3">
                                                <span
                                                    className={`rounded-full px-2 py-1 text-[10px] font-bold ${statusStyles[complaint.status]}`}
                                                >
                                                    {complaint.status}
                                                </span>
                                            </td>
                                            <td className="px-3 py-3 text-[10px] text-[#718197]">
                                                {complaint.department}
                                            </td>
                                            <td className="px-3 py-3 text-[10px] text-[#718197]">
                                                {complaint.deadline}
                                            </td>
                                            <td className="px-3 py-3">
                                                <button
                                                    aria-label={`Open ${complaint.id}`}
                                                    className="rounded p-1 text-[#99a5b3] hover:bg-[#eef4f5] hover:text-[#337f83]"
                                                >
                                                    <MoreHorizontal size={17} />
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                            {filteredComplaints.length === 0 && (
                                <EmptyState
                                    title="No complaints match these filters"
                                    description="Try adjusting the search or filter selection."
                                />
                            )}
                        </div>
                    </section>
                    <section className="overflow-hidden rounded-xl border border-[#e1e7ef] bg-white shadow-[0_2px_8px_rgba(25,48,81,.035)]">
                        <div className="flex items-center justify-between border-b border-[#edf0f4] px-5 py-4">
                            <div>
                                <h2 className="font-['Space_Grotesk'] text-base font-semibold text-[#2b3e5c]">
                                    Complaint Detail
                                </h2>
                                <p className="mt-1 text-[11px] text-[#8b98aa]">
                                    Officer action panel
                                </p>
                            </div>
                            <span className="rounded-md bg-[#f0f4f8] px-2 py-1 text-[10px] font-bold text-[#698099]">
                                {selected.id}
                            </span>
                        </div>
                        <div className="p-5">
                            <div className="mb-4 flex h-28 items-center justify-center rounded-lg bg-[#e9f0f5] text-[#65819a]">
                                <Construction size={37} strokeWidth={1.3} />
                                <span className="ml-3 text-xs font-medium">
                                    Citizen-submitted image
                                </span>
                            </div>
                            <div className="flex items-start justify-between">
                                <div>
                                    <p className="text-sm font-bold text-[#344a67]">
                                        {selected.category}
                                    </p>
                                    <p className="mt-1 flex items-center gap-1 text-[11px] text-[#8290a2]">
                                        <MapPin size={12} /> {selected.location}
                                    </p>
                                </div>
                                <span
                                    className={`rounded-full px-2 py-1 text-[10px] font-bold ${statusStyles[selected.status]}`}
                                >
                                    {selected.status}
                                </span>
                            </div>
                            <p className="mt-4 text-xs leading-5 text-[#718198]">
                                {selected.description}
                            </p>
                            <div className="mt-4 grid grid-cols-2 gap-3 border-y border-[#edf0f4] py-4">
                                <div>
                                    <p className="text-[10px] text-[#98a5b4]">
                                        AI priority score
                                    </p>
                                    <p className="mt-1 text-sm font-bold text-[#bb625b]">
                                        {selected.score}/100
                                    </p>
                                </div>
                                <div>
                                    <p className="text-[10px] text-[#98a5b4]">
                                        Date reported
                                    </p>
                                    <p className="mt-1 text-[11px] font-semibold text-[#50637c]">
                                        {selected.reported}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-[10px] text-[#98a5b4]">
                                        Verification
                                    </p>
                                    <p className="mt-1 text-[11px] font-semibold text-[#3b8f75]">
                                        {selected.status === "New"
                                            ? "Pending review"
                                            : "Verified"}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-[10px] text-[#98a5b4]">
                                        Resolution deadline
                                    </p>
                                    <p className="mt-1 text-[11px] font-semibold text-[#50637c]">
                                        {selected.deadline}
                                    </p>
                                </div>
                            </div>
                            <div className="mt-4 grid gap-2 sm:grid-cols-2">
                                <select
                                    aria-label="Assign department"
                                    value={selected.department}
                                    onChange={(event) =>
                                        updateComplaint({
                                            department: event.target.value,
                                        })
                                    }
                                    className="h-9 rounded-md border border-[#dce4ed] px-2 text-[11px] text-[#60718a]"
                                >
                                    <option>{selected.department}</option>
                                    <option>Roads & Infrastructure</option>
                                    <option>Sanitation</option>
                                    <option>Water Supply</option>
                                    <option>
                                        Electrical / Street Lighting
                                    </option>
                                    <option>Drainage</option>
                                    <option>Public Safety</option>
                                </select>
                                <select
                                    aria-label="Change status"
                                    value={selected.status}
                                    onChange={(event) =>
                                        updateComplaint({
                                            status: event.target.value,
                                        })
                                    }
                                    className="h-9 rounded-md border border-[#dce4ed] px-2 text-[11px] text-[#60718a]"
                                >
                                    {[
                                        "New",
                                        "Verified",
                                        "Assigned",
                                        "In Progress",
                                        "Resolved",
                                        "Rejected",
                                        "Overdue",
                                    ].map((value) => (
                                        <option key={value}>{value}</option>
                                    ))}
                                </select>
                            </div>
                            <div className="mt-2 grid gap-2 sm:grid-cols-2">
                                <button
                                    onClick={() =>
                                        updateComplaint({ status: "Verified" })
                                    }
                                    className="flex h-9 items-center justify-center gap-1.5 rounded-md border border-[#b9ddda] text-[11px] font-bold text-[#287e82] hover:bg-[#edf8f7]"
                                >
                                    <Check size={14} /> Verify complaint
                                </button>
                                <button
                                    onClick={() =>
                                        updateComplaint({ status: "Resolved" })
                                    }
                                    className="flex h-9 items-center justify-center gap-1.5 rounded-md bg-[#173860] text-[11px] font-bold text-white hover:bg-[#224d79]"
                                >
                                    <ShieldCheck size={14} /> Mark resolved
                                </button>
                            </div>
                            <textarea
                                value={remarks}
                                onChange={(event) =>
                                    setRemarks(event.target.value)
                                }
                                placeholder="Add official remarks..."
                                className="mt-3 min-h-16 w-full resize-none rounded-md border border-[#dce4ed] p-2.5 text-[11px] outline-none focus:border-[#4baea5]"
                            />
                            <button
                                onClick={() => {
                                    setRemarks("");
                                    setToast("Official remarks saved locally");
                                    window.setTimeout(() => setToast(""), 2200);
                                }}
                                className="mt-2 text-left text-[11px] font-bold text-[#2c8189] hover:underline"
                            >
                                Save remarks
                            </button>
                        </div>
                    </section>
                </div>
                <div className="mt-6 grid gap-6 xl:grid-cols-[1.1fr_.9fr]">
                    <section className="rounded-xl border border-[#e1e7ef] bg-white p-5 shadow-[0_2px_8px_rgba(25,48,81,.035)]">
                        <div className="mb-4 flex items-center justify-between">
                            <div>
                                <h2 className="font-['Space_Grotesk'] text-base font-semibold text-[#2b3e5c]">
                                    Department Performance
                                </h2>
                                <p className="mt-1 text-[11px] text-[#8b98aa]">
                                    Operational workload across municipal teams
                                </p>
                            </div>
                            <Gauge size={19} className="text-[#2e9e91]" />
                        </div>
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[650px] text-left">
                                <thead>
                                    <tr className="border-b border-[#edf0f4] text-[9px] uppercase tracking-wider text-[#9aa6b5]">
                                        <th className="pb-2 font-bold">
                                            Department
                                        </th>
                                        <th className="pb-2 font-bold">
                                            Assigned
                                        </th>
                                        <th className="pb-2 font-bold">
                                            Pending
                                        </th>
                                        <th className="pb-2 font-bold">
                                            Progress
                                        </th>
                                        <th className="pb-2 font-bold">
                                            Resolved
                                        </th>
                                        <th className="pb-2 font-bold">
                                            Overdue
                                        </th>
                                        <th className="pb-2 font-bold">Rate</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {departmentRows.map((row) => (
                                        <tr
                                            key={row[0]}
                                            className="border-b border-[#f1f3f6] last:border-0"
                                        >
                                            <td className="py-3 text-[11px] font-semibold text-[#51637c]">
                                                {row[0]}
                                            </td>
                                            {row
                                                .slice(1)
                                                .map((value, index) => (
                                                    <td
                                                        key={`${row[0]}-${index}`}
                                                        className={`py-3 text-[11px] ${index === 5 ? "font-bold text-[#3a946b]" : "text-[#78879a]"}`}
                                                    >
                                                        {value}
                                                    </td>
                                                ))}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </section>
                    <section className="rounded-xl border border-[#e1e7ef] bg-white p-5 shadow-[0_2px_8px_rgba(25,48,81,.035)]">
                        <div className="flex items-center justify-between">
                            <div>
                                <h2 className="font-['Space_Grotesk'] text-base font-semibold text-[#2b3e5c]">
                                    Civic Issue Hotspots
                                </h2>
                                <p className="mt-1 text-[11px] text-[#8b98aa]">
                                    Mock concentration by locality
                                </p>
                            </div>
                            <LocateFixed size={19} className="text-[#3972a7]" />
                        </div>
                        <div className="relative mt-4 h-52 overflow-hidden rounded-lg border border-[#dce7e8] bg-[#edf5f4]">
                            <div
                                className="absolute inset-0 opacity-50"
                                style={{
                                    backgroundImage:
                                        "linear-gradient(30deg, transparent 48%, #c6dedc 49%, transparent 51%), linear-gradient(120deg, transparent 48%, #c6dedc 49%, transparent 51%)",
                                    backgroundSize: "76px 61px",
                                }}
                            />
                            {hotspotRows.map(({ label, type, level, x, y }) => (
                                <div
                                    key={label}
                                    className="absolute"
                                    style={{ left: x, top: y }}
                                >
                                    <span
                                        className={`block h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow ${level === "High" ? "bg-[#d86c62]" : level === "Medium" ? "bg-[#e1ad4e]" : "bg-[#5599a1]"}`}
                                    />
                                    <div className="absolute left-2 top-2 whitespace-nowrap rounded bg-white/90 px-1.5 py-1 text-[9px] font-semibold text-[#587086] shadow-sm">
                                        {label}
                                        <span className="ml-1 font-normal text-[#92a0ae]">
                                            · {type}
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                        <div className="mt-3 flex gap-4 text-[10px] text-[#7e8d9e]">
                            <span className="flex items-center gap-1">
                                <i className="h-2 w-2 rounded-full bg-[#d86c62]" />
                                High
                            </span>
                            <span className="flex items-center gap-1">
                                <i className="h-2 w-2 rounded-full bg-[#e1ad4e]" />
                                Medium
                            </span>
                            <span className="flex items-center gap-1">
                                <i className="h-2 w-2 rounded-full bg-[#5599a1]" />
                                Low
                            </span>
                        </div>
                    </section>
                </div>
                <div className="mt-6 grid gap-6 xl:grid-cols-[1.1fr_.9fr]">
                    <section className="rounded-xl border border-[#e1e7ef] bg-white p-5 shadow-[0_2px_8px_rgba(25,48,81,.035)]">
                        <div className="mb-4 flex items-center justify-between">
                            <div>
                                <h2 className="font-['Space_Grotesk'] text-base font-semibold text-[#2b3e5c]">
                                    High Priority Issues
                                </h2>
                                <p className="mt-1 text-[11px] text-[#8b98aa]">
                                    Complaints requiring immediate attention
                                </p>
                            </div>
                            <AlertTriangle
                                size={19}
                                className="text-[#c76b62]"
                            />
                        </div>
                        <div className="grid gap-3 sm:grid-cols-2">
                            {complaints
                                .filter(
                                    (complaint) =>
                                        complaint.priority === "High",
                                )
                                .map((complaint) => (
                                    <button
                                        key={complaint.id}
                                        onClick={() =>
                                            setSelectedId(complaint.id)
                                        }
                                        className="rounded-lg border border-[#f0dedd] bg-[#fffafa] p-3 text-left hover:border-[#dfaaa5]"
                                    >
                                        <div className="flex items-center justify-between">
                                            <span className="text-[10px] font-bold text-[#be625b]">
                                                {complaint.id} ·{" "}
                                                {complaint.score}/100
                                            </span>
                                            <span
                                                className={`rounded-full px-2 py-1 text-[9px] font-bold ${statusStyles[complaint.status]}`}
                                            >
                                                {complaint.status}
                                            </span>
                                        </div>
                                        <p className="mt-2 text-xs font-bold text-[#4a5b72]">
                                            {complaint.category}
                                        </p>
                                        <p className="mt-1 flex items-center gap-1 text-[10px] text-[#8795a6]">
                                            <MapPin size={11} />
                                            {complaint.location}
                                        </p>
                                        <p className="mt-2 text-[10px] leading-4 text-[#7d8c9d]">
                                            Priority reason: public safety and
                                            service disruption risk.
                                        </p>
                                        <p className="mt-2 text-[10px] font-semibold text-[#a76b62]">
                                            Deadline {complaint.deadline}
                                        </p>
                                    </button>
                                ))}
                        </div>
                    </section>
                    <section className="rounded-xl border border-[#e1e7ef] bg-white p-5 shadow-[0_2px_8px_rgba(25,48,81,.035)]">
                        <div className="mb-4 flex items-center justify-between">
                            <div>
                                <h2 className="font-['Space_Grotesk'] text-base font-semibold text-[#2b3e5c]">
                                    Resolution Performance
                                </h2>
                                <p className="mt-1 text-[11px] text-[#8b98aa]">
                                    Weekly service delivery snapshot
                                </p>
                            </div>
                            <Gauge size={19} className="text-[#2e9e91]" />
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                            {[
                                ["Received this week", "38"],
                                ["Resolved this week", "27"],
                                ["Avg. resolution time", "2.4d"],
                                ["Resolution rate", "71%"],
                                ["Overdue rate", "4.3%"],
                            ].map(([label, value]) => (
                                <div
                                    key={label}
                                    className="rounded-lg bg-[#f7f9fb] p-3"
                                >
                                    <p className="font-['Space_Grotesk'] text-lg font-semibold text-[#314866]">
                                        {value}
                                    </p>
                                    <p className="mt-1 text-[10px] text-[#8290a1]">
                                        {label}
                                    </p>
                                </div>
                            ))}
                        </div>
                        <div className="mt-5">
                            <div className="mb-2 flex justify-between text-[10px] text-[#8795a6]">
                                <span>Complaints vs resolutions</span>
                                <span>Last 7 days</span>
                            </div>
                            <div className="flex h-24 items-end gap-2 border-b border-l border-[#dce5eb] px-2 pb-1">
                                {[38, 48, 33, 56, 42, 65, 52].map(
                                    (height, index) => (
                                        <div
                                            key={index}
                                            className="flex flex-1 items-end gap-0.5"
                                        >
                                            <span
                                                className="w-1/2 rounded-t bg-[#9db9d7]"
                                                style={{ height: `${height}%` }}
                                            />
                                            <span
                                                className="w-1/2 rounded-t bg-[#56b8ac]"
                                                style={{
                                                    height: `${Math.max(25, height - 18)}%`,
                                                }}
                                            />
                                        </div>
                                    ),
                                )}
                            </div>
                            <div className="mt-2 flex gap-4 text-[10px] text-[#8190a1]">
                                <span className="flex items-center gap-1">
                                    <i className="h-2 w-2 bg-[#9db9d7]" />
                                    Received
                                </span>
                                <span className="flex items-center gap-1">
                                    <i className="h-2 w-2 bg-[#56b8ac]" />
                                    Resolved
                                </span>
                            </div>
                        </div>
                    </section>
                </div>
                <section className="mt-6 rounded-xl border border-[#e1e7ef] bg-white p-5 shadow-[0_2px_8px_rgba(25,48,81,.035)]">
                    <div className="mb-4 flex items-center justify-between">
                        <div>
                            <h2 className="font-['Space_Grotesk'] text-base font-semibold text-[#2b3e5c]">
                                Recent Municipal Activity
                            </h2>
                            <p className="mt-1 text-[11px] text-[#8b98aa]">
                                Latest actions across the portal
                            </p>
                        </div>
                        <Activity size={19} className="text-[#3972a7]" />
                    </div>
                    <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                        {[
                            [
                                "Complaint #CC1024 assigned to Roads Department",
                                "12 min ago",
                            ],
                            [
                                "Complaint #CC1018 marked as In Progress",
                                "38 min ago",
                            ],
                            [
                                "Complaint #CC1009 resolved by Sanitation Department",
                                "1 hr ago",
                            ],
                            [
                                "High priority complaint detected in Sector 12",
                                "2 hrs ago",
                            ],
                        ].map(([text, time]) => (
                            <div
                                key={text}
                                className="flex gap-3 rounded-lg bg-[#f8fafc] p-3"
                            >
                                <div className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[#4db7ab]" />
                                <div>
                                    <p className="text-[11px] font-semibold leading-4 text-[#52647b]">
                                        {text}
                                    </p>
                                    <p className="mt-1 text-[10px] text-[#99a5b2]">
                                        {time}
                                    </p>
                                </div>
                            </div>
                        ))}
                    </div>
                </section>
            </div>
            {toast && (
                <div
                    role="status"
                    className="fixed bottom-5 right-5 z-30 rounded-lg bg-[#173860] px-4 py-3 text-xs font-semibold text-white shadow-lg"
                >
                    {toast}
                </div>
            )}
        </main>
    );
}

const civicCategories = [
    {
        label: "Roads & Potholes",
        icon: Construction,
        color: "bg-[#e8f0fb] text-[#386fa6]",
    },
    {
        label: "Streetlights",
        icon: Lightbulb,
        color: "bg-[#fff4da] text-[#bc8126]",
    },
    { label: "Garbage", icon: Trash2, color: "bg-[#e8f6ef] text-[#3b9367]" },
    {
        label: "Water Supply",
        icon: Droplets,
        color: "bg-[#e6f5f6] text-[#2d8995]",
    },
    { label: "Drainage", icon: Waves, color: "bg-[#edf0fb] text-[#5966a3]" },
    {
        label: "Public Safety",
        icon: Siren,
        color: "bg-[#fbeceb] text-[#c26461]",
    },
];

const recentIssues = [
    {
        category: "Roads & Potholes",
        location: "Maple Avenue",
        status: "In progress",
        date: "Today",
        icon: Construction,
        tone: "amber",
    },
    {
        category: "Streetlights",
        location: "Cedar Park",
        status: "Reported",
        date: "Yesterday",
        icon: Lightbulb,
        tone: "blue",
    },
    {
        category: "Garbage",
        location: "Riverside Ward",
        status: "Resolved",
        date: "May 18, 2024",
        icon: Trash2,
        tone: "green",
    },
];

function CitizenDashboard() {
    const navigate = useNavigate();
    return (
        <main className="min-h-screen bg-[#f5f7fb] pb-24 text-[#253451] lg:pb-8">
            <header className="border-b border-[#e1e8f0] bg-white">
                <div className="mx-auto flex h-[72px] max-w-[1120px] items-center justify-between px-5 sm:px-8">
                    <div className="flex items-center gap-3">
                        <div className="grid h-9 w-9 place-items-center rounded-lg bg-[#102b50] text-[#4ed1be]">
                            <Building2 size={20} />
                        </div>
                        <div>
                            <p className="font-['Space_Grotesk'] text-[17px] font-bold tracking-tight text-[#102b50]">
                                CivicConnect
                            </p>
                            <p className="hidden text-[10px] uppercase tracking-[.16em] text-[#8998ab] sm:block">
                                Community platform
                            </p>
                        </div>
                    </div>
                    <div className="flex items-center gap-3">
                        <button
                            aria-label="Notifications"
                            className="relative rounded-lg p-2.5 text-[#60728b] hover:bg-[#f1f4f8]"
                        >
                            <Bell size={19} />
                            <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-[#ee786b]" />
                        </button>
                        <button
                            aria-label="Open profile"
                            onClick={() => navigate("/profile")}
                            className="grid h-9 w-9 place-items-center rounded-full bg-[#dce9f5] text-xs font-bold text-[#2a5b85]"
                        >
                            AR
                        </button>
                    </div>
                </div>
            </header>
            <div className="mx-auto max-w-[1120px] px-5 py-7 sm:px-8 lg:py-10">
                <div className="mb-8 flex items-end justify-between gap-5">
                    <div>
                        <p className="mb-2 text-xs font-semibold uppercase tracking-[.16em] text-[#2e9e91]">
                            Tuesday, May 21
                        </p>
                        <h1 className="font-['Space_Grotesk'] text-[29px] font-semibold tracking-tight text-[#203654]">
                            Welcome back, Alex
                        </h1>
                        <p className="mt-2 text-sm text-[#7d8ca1]">
                            Make a difference in your community today.
                        </p>
                    </div>
                    <div className="hidden items-center gap-2 text-xs font-medium text-[#718299] sm:flex">
                        <MapPin size={16} className="text-[#2e9e91]" /> Downtown
                        District
                    </div>
                </div>
                <section className="relative overflow-hidden rounded-2xl bg-[#173860] p-6 text-white shadow-[0_10px_24px_rgba(23,56,96,.15)] sm:p-8">
                    <div className="relative z-10 max-w-md">
                        <div className="mb-4 grid h-10 w-10 place-items-center rounded-xl bg-[#4ed1be] text-[#102b50]">
                            <Plus size={23} strokeWidth={2.5} />
                        </div>
                        <h2 className="font-['Space_Grotesk'] text-2xl font-semibold tracking-tight">
                            Report a Civic Issue
                        </h2>
                        <p className="mt-2 text-sm leading-6 text-[#b9c9dc]">
                            Help improve your locality by reporting problems
                            that need attention.
                        </p>
                        <button
                            onClick={() => navigate("/report")}
                            className="mt-6 flex items-center gap-2 rounded-lg bg-white px-4 py-2.5 text-xs font-bold text-[#173860] transition hover:bg-[#edf8f7]"
                        >
                            Report an issue <ArrowRight size={16} />
                        </button>
                    </div>
                    <div className="absolute -right-8 -top-16 hidden h-64 w-64 rounded-full border-[36px] border-[#2c537d] opacity-60 sm:block" />
                    <div className="absolute -bottom-24 right-16 hidden h-44 w-44 rounded-full border-[24px] border-[#245078] opacity-60 sm:block" />
                </section>
                <div className="mt-7 grid gap-4 sm:grid-cols-3">
                    <StatCard
                        label="Issues Reported"
                        icon={ClipboardList}
                        tone="blue"
                    />
                    <StatCard
                        label="Issues Resolved"
                        icon={ShieldCheck}
                        tone="green"
                    />
                    <StatCard
                        label="In Progress"
                        icon={Activity}
                        tone="amber"
                    />
                </div>
                <section className="mt-9">
                    <div className="mb-4 flex items-center justify-between">
                        <div>
                            <h2 className="font-['Space_Grotesk'] text-lg font-semibold text-[#2b3e5c]">
                                Report by category
                            </h2>
                            <p className="mt-1 text-xs text-[#8997aa]">
                                Choose an issue type to get started
                            </p>
                        </div>
                        <button
                            onClick={() => navigate("/report")}
                            className="hidden items-center gap-1 text-xs font-semibold text-[#2c8189] sm:flex"
                        >
                            View all <ChevronRight size={15} />
                        </button>
                    </div>
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                        {civicCategories.map(({ label, icon: Icon, color }) => (
                            <button
                                key={label}
                                onClick={() => navigate("/report")}
                                className="group rounded-xl border border-[#e1e8f0] bg-white p-4 text-left shadow-[0_2px_8px_rgba(25,48,81,.03)] transition hover:-translate-y-0.5 hover:border-[#badbd9]"
                            >
                                <div
                                    className={`mb-4 grid h-9 w-9 place-items-center rounded-lg ${color}`}
                                >
                                    <Icon size={18} />
                                </div>
                                <span className="block text-xs font-semibold leading-5 text-[#42536c]">
                                    {label}
                                </span>
                            </button>
                        ))}
                    </div>
                </section>
                <section className="mt-9">
                    <div className="mb-4 flex items-center justify-between">
                        <div>
                            <h2 className="font-['Space_Grotesk'] text-lg font-semibold text-[#2b3e5c]">
                                Recent Issues
                            </h2>
                            <p className="mt-1 text-xs text-[#8997aa]">
                                Your latest community reports
                            </p>
                        </div>
                        <button
                            onClick={() => navigate("/issues")}
                            className="flex items-center gap-1 text-xs font-semibold text-[#2c8189]"
                        >
                            View all <ChevronRight size={15} />
                        </button>
                    </div>
                    <div className="grid gap-3 lg:grid-cols-3">
                        {recentIssues.map(
                            ({
                                category,
                                location,
                                status,
                                date,
                                icon: Icon,
                                tone,
                            }) => (
                                <article
                                    key={category}
                                    className="rounded-xl border border-[#e1e8f0] bg-white p-4 shadow-[0_2px_8px_rgba(25,48,81,.03)]"
                                >
                                    <div className="flex items-start justify-between">
                                        <div className="flex items-center gap-3">
                                            <div className="grid h-9 w-9 place-items-center rounded-lg bg-[#eef3f8] text-[#527694]">
                                                <Icon size={17} />
                                            </div>
                                            <div>
                                                <h3 className="text-xs font-bold text-[#3d4e68]">
                                                    {category}
                                                </h3>
                                                <p className="mt-1 flex items-center gap-1 text-[11px] text-[#8a98aa]">
                                                    <MapPin size={12} />{" "}
                                                    {location}
                                                </p>
                                            </div>
                                        </div>
                                        <ChevronRight
                                            size={16}
                                            className="text-[#a5b0bd]"
                                        />
                                    </div>
                                    <div className="mt-5 flex items-center justify-between border-t border-[#edf0f4] pt-3">
                                        <span
                                            className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${tone === "amber" ? "bg-[#fff4df] text-[#ae762b]" : tone === "green" ? "bg-[#eaf6ef] text-[#3b8c62]" : "bg-[#eaf1fa] text-[#3972a7]"}`}
                                        >
                                            {status}
                                        </span>
                                        <span className="flex items-center gap-1 text-[10px] text-[#98a5b5]">
                                            <Clock3 size={12} /> {date}
                                        </span>
                                    </div>
                                </article>
                            ),
                        )}
                    </div>
                </section>
            </div>
            <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-[#e1e8f0] bg-white/95 px-3 py-2 backdrop-blur sm:hidden">
                <div className="mx-auto flex max-w-md items-center justify-around">
                    <button className="flex flex-col items-center gap-1 px-5 py-1 text-[#247f84]">
                        <Home size={19} />
                        <span className="text-[10px] font-bold">Home</span>
                    </button>
                    <button
                        onClick={() => navigate("/report")}
                        className="flex flex-col items-center gap-1 px-5 py-1 text-[#718299]"
                    >
                        <Plus size={19} />
                        <span className="text-[10px] font-semibold">
                            Report
                        </span>
                    </button>
                    <button
                        onClick={() => navigate("/issues")}
                        className="flex flex-col items-center gap-1 px-5 py-1 text-[#718299]"
                    >
                        <ClipboardList size={19} />
                        <span className="text-[10px] font-semibold">
                            My Issues
                        </span>
                    </button>
                    <button
                        onClick={() => navigate("/profile")}
                        className="flex flex-col items-center gap-1 px-5 py-1 text-[#718299]"
                    >
                        <UserRound size={19} />
                        <span className="text-[10px] font-semibold">
                            Profile
                        </span>
                    </button>
                </div>
            </nav>
        </main>
    );
}

function PlaceholderPage() {
    const location = useLocation();
    const item = navigation.find((entry) => entry.path === location.pathname);
    const Icon = item?.icon || Activity;
    return (
        <div className="dashboard-enter rounded-xl border border-[#e2e8f0] bg-white shadow-[0_2px_8px_rgba(25,48,81,.03)]">
            <div className="border-b border-[#edf0f4] px-6 py-5">
                <div className="flex items-center gap-3">
                    <div className="grid h-9 w-9 place-items-center rounded-lg bg-[#eaf1fa] text-[#3972a7]">
                        <Icon size={18} />
                    </div>
                    <div>
                        <h1 className="font-['Space_Grotesk'] text-xl font-semibold text-[#253451]">
                            {item?.label}
                        </h1>
                        <p className="mt-1 text-xs text-[#8a98aa]">
                            This workspace is ready for connected municipal
                            data.
                        </p>
                    </div>
                </div>
            </div>
            <EmptyState title={`No ${item?.label.toLowerCase()} available`} />
        </div>
    );
}

function AppShell() {
    const [open, setOpen] = useState(false);
    return (
        <Routes>
            <Route path="/" element={<Login />} />
            <Route path="/register" element={<AuthorityRegister />} />
            <Route path="/legacy-register" element={<Register />} />
            <Route path="/dashboard" element={<MunicipalPortal />} />
            <Route path="/legacy-dashboard" element={<MunicipalDashboard />} />
            <Route path="/complaints" element={<ComplaintManagement />} />
            <Route path="/citizen-dashboard" element={<CitizenDashboard />} />
            <Route
                path="*"
                element={<DashboardShell open={open} setOpen={setOpen} />}
            />
        </Routes>
    );
}

function DashboardShell({ open, setOpen }) {
    return (
        <div className="min-h-screen bg-[#f5f7fb]">
            <Sidebar open={open} onClose={() => setOpen(false)} />
            <div className="min-h-screen lg:pl-[264px]">
                <Header onMenu={() => setOpen(true)} />
                <main className="mx-auto max-w-[1440px] px-5 py-7 sm:px-8 lg:px-10 lg:py-9">
                    <Routes>
                        <Route path="/dashboard" element={<Dashboard />} />
                        <Route path="*" element={<PlaceholderPage />} />
                    </Routes>
                </main>
            </div>
        </div>
    );
}

export default function App() {
    return (
        <BrowserRouter>
            <AppShell />
        </BrowserRouter>
    );
}
