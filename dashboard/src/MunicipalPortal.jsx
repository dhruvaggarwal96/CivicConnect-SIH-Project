import { useEffect, useMemo, useState } from "react";
import {
    Activity,
    AlertTriangle,
    BarChart3,
    Bell,
    Building2,
    Check,
    CheckCircle2,
    ChevronDown,
    ClipboardList,
    Clock3,
    ExternalLink,
    FileText,
    Gauge,
    LayoutDashboard,
    Map,
    MapPin,
    Menu,
    PieChart,
    Printer,
    Search,
    Settings,
    ShieldCheck,
    TrendingUp,
    UserRound,
    X,
} from "lucide-react";
import ProfileView from "./ProfileView.jsx";
import {
    backendStatus,
    getMunicipalDashboard,
    getMunicipalMe,
    getMunicipalModelReports,
    getMunicipalProblems,
    getMunicipalStaff,
    normalizeModelReport,
    normalizeProblem,
    updateMunicipalModelReport,
    updateMunicipalProblem,
} from "./municipalApi.js";

const departments = [
    "Roads & Infrastructure",
    "Sanitation",
    "Water Supply",
    "Drainage",
];
const statuses = ["New", "In Progress", "Resolved"];
const categories = [
    "Pothole",
    "Garbage",
    "Streetlight",
    "Water leak",
    "Drainage",
    "Flooding",
    "Road Blockage",
    "Accident",
    "Other",
];
const badgeStyles = {
    New: "bg-[#eef2f8] text-[#536986]",
    Verified: "bg-[#eaf0fb] text-[#416e9f]",
    Assigned: "bg-[#fff4df] text-[#ae762b]",
    "In Progress": "bg-[#e8f5f4] text-[#267f82]",
    Resolved: "bg-[#eaf6ef] text-[#39875f]",
    Rejected: "bg-[#fbeceb] text-[#bc625d]",
    Overdue: "bg-[#fbeceb] text-[#b7504e]",
};

function StatusBadge({ children }) {
    return (
        <span
            className={`rounded-full px-2 py-1 text-[10px] font-bold ${badgeStyles[children] || badgeStyles.New}`}
        >
            {children}
        </span>
    );
}
function SectionTitle({ eyebrow, title, description, icon: Icon }) {
    return (
        <div className="flex items-start justify-between gap-4">
            <div>
                <p className="mb-1.5 text-[10px] font-bold uppercase tracking-[.16em] text-[#2e9e91]">
                    {eyebrow}
                </p>
                <h1 className="font-['Space_Grotesk'] text-[25px] font-semibold tracking-tight text-[#203654]">
                    {title}
                </h1>
                <p className="mt-1.5 text-xs text-[#8290a2]">{description}</p>
            </div>
            {Icon && (
                <div className="hidden rounded-lg bg-[#e8f4f3] p-2.5 text-[#2e908b] sm:block">
                    <Icon size={19} />
                </div>
            )}
        </div>
    );
}
function StatCard({ label, value, trend, icon: Icon, tone = "blue" }) {
    const tones = {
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
                    className={`grid h-8 w-8 place-items-center rounded-lg ${tones[tone]}`}
                >
                    <Icon size={16} />
                </div>
                <span
                    className={`text-[10px] font-bold ${trend.startsWith("-") ? "text-[#c46a61]" : "text-[#3d9b71]"}`}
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
function EmptyMessage({ text }) {
    return (
        <div className="rounded-lg border border-dashed border-[#dce5eb] bg-[#fbfcfd] p-6 text-center text-xs text-[#8795a6]">
            {text}
        </div>
    );
}

function Sidebar({ active, setActive, open, setOpen }) {
    const items = [
        ["Dashboard", LayoutDashboard],
        ["Complaints", ClipboardList],
        ["Departments", Building2],
        ["Analytics", BarChart3],
        ["Reports", FileText],
        ["Notifications", Bell],
        ["Profile", UserRound],
        ["Settings", Settings],
    ];
    return (
        <>
            <button
                aria-label="Close sidebar"
                onClick={() => setOpen(false)}
                className={`${open ? "fixed" : "hidden"} inset-0 z-30 bg-[#0b1930]/40 lg:hidden`}
            />
            <aside
                className={`fixed inset-y-0 left-0 z-40 flex w-[252px] flex-col bg-[#102342] text-white transition-transform duration-200 lg:translate-x-0 ${open ? "translate-x-0" : "-translate-x-full"}`}
            >
                <div className="flex h-[78px] items-center justify-between border-b border-white/10 px-6">
                    <div className="flex items-center gap-3">
                        <div className="grid h-9 w-9 place-items-center rounded-lg bg-[#4ed1be] text-[#102342]">
                            <Building2 size={20} strokeWidth={2.5} />
                        </div>
                        <div>
                            <p className="font-['Space_Grotesk'] text-[17px] font-bold">
                                CivicConnect
                            </p>
                            <p className="text-[9px] uppercase tracking-[.17em] text-[#9eafc9]">
                                Municipal Portal
                            </p>
                        </div>
                    </div>
                    <button
                        aria-label="Close sidebar"
                        onClick={() => setOpen(false)}
                        className="text-[#9eafc9] lg:hidden"
                    >
                        <X size={18} />
                    </button>
                </div>
                <nav className="flex-1 px-3 py-6">
                    <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[.17em] text-[#7285a4]">
                        Operations
                    </p>
                    {items.map(([label, Icon]) => (
                        <button
                            key={label}
                            onClick={() => {
                                setActive(label);
                                setOpen(false);
                            }}
                            className={`mb-1 flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left text-[12px] font-medium transition ${active === label ? "bg-[#284a76] text-white shadow-[inset_3px_0_#4ed1be]" : "text-[#aebbd0] hover:bg-[#1b2b4b] hover:text-white"}`}
                        >
                            <Icon size={17} strokeWidth={1.9} />
                            {label}
                        </button>
                    ))}
                </nav>
                <div className="m-3 rounded-xl border border-white/10 bg-white/[.04] p-4">
                    <div className="mb-2 flex items-center gap-2 text-[#4ed1be]">
                        <ShieldCheck size={15} />
                        <span className="text-[11px] font-semibold">
                            Authority workspace
                        </span>
                    </div>
                    <p className="text-[10px] leading-relaxed text-[#92a4c0]">
                        Live municipal data workspace.
                    </p>
                </div>
                <div className="border-t border-white/10 px-6 py-4">
                    <p className="text-[10px] text-[#7285a4]">
                        CivicConnect Operations
                    </p>
                </div>
            </aside>
        </>
    );
}

function Header({ setOpen, active, setNotificationsOpen, municipalUser }) {
    return (
        <header className="sticky top-0 z-20 border-b border-[#e1e7ef] bg-white/95 backdrop-blur">
            <div className="flex h-[76px] items-center justify-between px-5 sm:px-8">
                <div className="flex items-center gap-3">
                    <button
                        aria-label="Open navigation"
                        onClick={() => setOpen(true)}
                        className="rounded-lg p-2 text-[#60728b] hover:bg-[#f1f4f8] lg:hidden"
                    >
                        <Menu size={20} />
                    </button>
                    <div>
                        <p className="text-[10px] font-semibold uppercase tracking-[.14em] text-[#8998ab]">
                            CivicConnect / {active}
                        </p>
                        <p className="mt-1 hidden text-xs text-[#a0acba] sm:block">
                            Municipal authority command center
                        </p>
                    </div>
                </div>
                <div className="flex items-center gap-2 sm:gap-4">
                    <div className="relative hidden sm:block">
                        <Search
                            size={15}
                            className="absolute left-3 top-2.5 text-[#9aa7b6]"
                        />
                        <input
                            placeholder="Search portal"
                            className="h-9 w-44 rounded-md border border-[#dce4ed] bg-[#fbfcfe] pl-9 pr-3 text-xs outline-none focus:border-[#4baea5]"
                        />
                    </div>
                    <button
                        aria-label="Open notifications"
                        onClick={() => setNotificationsOpen((open) => !open)}
                        className="relative rounded-lg p-2.5 text-[#61738b] hover:bg-[#f1f4f8]"
                    >
                        <Bell size={18} />
                        <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-[#e97569]" />
                    </button>
                    <div className="flex items-center gap-2 border-l border-[#e4e9f0] pl-2 sm:pl-4">
                        <div className="grid h-8 w-8 place-items-center rounded-full bg-[#dce9f5] text-[10px] font-bold text-[#2a5b85]">
                            AM
                        </div>
                        <div className="hidden sm:block">
                            <p className="text-[11px] font-semibold text-[#354967]">
                                {municipalUser?.full_name ||
                                    "Municipal Officer"}
                            </p>
                            <p className="text-[9px] text-[#8997a9]">
                                {municipalUser?.email || "Staff account"}
                            </p>
                        </div>
                        <ChevronDown size={14} className="text-[#95a1b0]" />
                    </div>
                </div>
            </div>
        </header>
    );
}

function ComplaintTable({ complaints, onSelect }) {
    return (
        <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] text-left">
                <thead>
                    <tr className="border-b border-[#edf0f4] text-[9px] uppercase tracking-wider text-[#95a2b2]">
                        <th className="px-5 py-3">Complaint</th>
                        <th className="px-2 py-3">Location</th>
                        <th className="px-2 py-3">Priority</th>
                        <th className="px-2 py-3">Status</th>
                        <th className="px-2 py-3">Department</th>
                        <th className="px-2 py-3">Officer</th>
                        <th className="px-2 py-3">Date</th>
                        <th className="px-2 py-3">Deadline</th>
                        <th className="px-2 py-3" />
                    </tr>
                </thead>
                <tbody>
                    {complaints.map((item) => (
                        <tr
                            key={item.id}
                            className="border-b border-[#f0f2f5] hover:bg-[#f8fbfc]"
                        >
                            <td className="px-5 py-3.5">
                                <p className="text-[10px] font-bold text-[#35506e]">
                                    {item.id}
                                </p>
                                <p className="mt-1 text-[11px] font-semibold text-[#52627a]">
                                    {item.category}
                                </p>
                            </td>
                            <td className="px-2 py-3 text-[10px] text-[#708098]">
                                {item.location}
                            </td>
                            <td className="px-2 py-3 text-[10px] font-bold text-[#ae6a61]">
                                {item.priority}
                            </td>
                            <td className="px-2 py-3">
                                <StatusBadge>{item.status}</StatusBadge>
                            </td>
                            <td className="px-2 py-3 text-[10px] text-[#718197]">
                                {item.department}
                            </td>
                            <td className="px-2 py-3 text-[10px] text-[#718197]">
                                {item.officer}
                            </td>
                            <td className="px-2 py-3 text-[10px] text-[#718197]">
                                {item.date.split(" · ")[0]}
                            </td>
                            <td className="px-2 py-3 text-[10px] text-[#718197]">
                                {item.deadline}
                            </td>
                            <td className="px-2 py-3">
                                <button
                                    onClick={() => onSelect(item.id)}
                                    className="rounded-md border border-[#b9ddda] px-2 py-1.5 text-[10px] font-bold text-[#287e82] hover:bg-[#edf8f7]"
                                >
                                    View
                                </button>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
            {!complaints.length && (
                <div className="p-8">
                    <EmptyMessage text="No complaints match the current filters." />
                </div>
            )}
        </div>
    );
}

function ComplaintToolbar({ filters, setFilters }) {
    return (
        <div className="grid gap-2 border-t border-[#edf0f4] px-5 py-4 sm:grid-cols-2 lg:grid-cols-5">
            <div className="relative lg:col-span-2">
                <Search
                    size={14}
                    className="absolute left-3 top-2.5 text-[#9ba8b7]"
                />
                <input
                    value={filters.search}
                    onChange={(event) =>
                        setFilters({ ...filters, search: event.target.value })
                    }
                    placeholder="Search ID, category, location"
                    className="h-9 w-full rounded-md border border-[#dce4ed] bg-[#fbfcfe] pl-9 pr-3 text-xs outline-none focus:border-[#4baea5]"
                />
            </div>
            <select
                value={filters.category}
                onChange={(event) =>
                    setFilters({ ...filters, category: event.target.value })
                }
                className="h-9 rounded-md border border-[#dce4ed] px-2 text-xs text-[#60718a]"
            >
                <option>All categories</option>
                {categories.map((value) => (
                    <option key={value}>{value}</option>
                ))}
            </select>
            <select
                value={filters.status}
                onChange={(event) =>
                    setFilters({ ...filters, status: event.target.value })
                }
                className="h-9 rounded-md border border-[#dce4ed] px-2 text-xs text-[#60718a]"
            >
                <option>All statuses</option>
                {statuses.map((value) => (
                    <option key={value}>{value}</option>
                ))}
            </select>
            <select
                value={filters.priority}
                onChange={(event) =>
                    setFilters({ ...filters, priority: event.target.value })
                }
                className="h-9 rounded-md border border-[#dce4ed] px-2 text-xs text-[#60718a]"
            >
                <option>All priorities</option>
                <option>Critical</option>
                <option>High</option>
                <option>Medium</option>
                <option>Low</option>
            </select>
        </div>
    );
}

function ComplaintDrawer({ complaint, staff, onClose, onUpdate }) {
    const [remark, setRemark] = useState(complaint?.municipal_note || "");
    if (!complaint) return null;
    return (
        <div className="fixed inset-0 z-50 flex justify-end bg-[#071a32]/25">
            <button
                aria-label="Close complaint details"
                onClick={onClose}
                className="absolute inset-0 cursor-default"
            />
            <aside className="dashboard-enter relative h-full w-full max-w-[470px] overflow-y-auto bg-white shadow-2xl">
                <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#e7edf2] bg-white px-6 py-4">
                    <div>
                        <p className="text-[10px] font-bold uppercase tracking-[.15em] text-[#2e9e91]">
                            Complaint details
                        </p>
                        <h2 className="mt-1 font-['Space_Grotesk'] text-lg font-semibold text-[#29405f]">
                            {complaint.id}
                        </h2>
                    </div>
                    <button
                        aria-label="Close details"
                        onClick={onClose}
                        className="rounded-lg p-2 text-[#7e8da0] hover:bg-[#f1f4f8]"
                    >
                        <X size={18} />
                    </button>
                </div>
                <div className="p-6">
                    <div className="mb-5 flex h-52 items-center justify-center overflow-hidden rounded-xl bg-[#eaf1f5] text-[#66829a]">
                        {complaint.image_url ? (
                            <img
                                src={complaint.image_url}
                                alt={`Photo for ${complaint.category}`}
                                className="h-full w-full object-cover"
                                onError={(event) => {
                                    event.currentTarget.style.display = "none";
                                    event.currentTarget.nextElementSibling.style.display =
                                        "flex";
                                }}
                            />
                        ) : null}
                        <div
                            className={`${complaint.image_url ? "hidden" : "flex"} h-full w-full items-center justify-center`}
                        >
                            <ClipboardList size={33} strokeWidth={1.3} />
                            <span className="ml-3 text-xs">
                                {complaint.image_url
                                    ? "Photo unavailable"
                                    : "No report photo"}
                            </span>
                        </div>
                    </div>
                    <div className="flex items-start justify-between">
                        <div>
                            <h3 className="text-sm font-bold text-[#344a67]">
                                {complaint.category}
                            </h3>
                            <p className="mt-1 flex items-center gap-1 text-[11px] text-[#8290a2]">
                                <MapPin size={12} />
                                {complaint.location}
                            </p>
                            {complaint.latitude != null &&
                                complaint.longitude != null && (
                                    <a
                                        href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${complaint.latitude},${complaint.longitude}`)}`}
                                        target="_blank"
                                        rel="noreferrer"
                                        aria-label="Open problem coordinates in Google Maps"
                                        className="mt-2 inline-flex items-center gap-1 rounded-md border border-[#b9ddda] px-2 py-1 text-[10px] font-bold text-[#287e82] hover:bg-[#edf8f7]"
                                    >
                                        <ExternalLink size={12} /> Open in
                                        Google Maps
                                    </a>
                                )}
                        </div>
                        <StatusBadge>{complaint.status}</StatusBadge>
                    </div>
                    <p className="mt-4 text-xs leading-5 text-[#718198]">
                        {complaint.description}
                    </p>
                    <div className="mt-5 grid grid-cols-2 gap-4 border-y border-[#edf0f4] py-4">
                        <div>
                            <p className="text-[10px] text-[#98a5b4]">
                                Reported
                            </p>
                            <p className="mt-1 text-[11px] font-semibold text-[#50637c]">
                                {complaint.date}
                            </p>
                        </div>
                        <div>
                            <p className="text-[10px] text-[#98a5b4]">
                                Priority score
                            </p>
                            <p className="mt-1 text-sm font-bold text-[#bd625b]">
                                {complaint.score}/100
                            </p>
                        </div>
                        <div>
                            <p className="text-[10px] text-[#98a5b4]">
                                Assigned officer
                            </p>
                            <p className="mt-1 text-[11px] font-semibold text-[#50637c]">
                                {complaint.officer}
                            </p>
                        </div>
                        <div>
                            <p className="text-[10px] text-[#98a5b4]">
                                Deadline
                            </p>
                            <p className="mt-1 text-[11px] font-semibold text-[#50637c]">
                                {complaint.deadline}
                            </p>
                        </div>
                    </div>
                    <div className="mt-5 space-y-3">
                        <label className="block text-[10px] font-bold text-[#718198]">
                            Issue category
                            <p className="mt-1 h-9 rounded-md border border-[#dce4ed] px-2 py-2 text-[11px] text-[#60718a]">
                                {complaint.department}
                            </p>
                        </label>
                        <label className="block text-[10px] font-bold text-[#718198]">
                            Assigned officer
                            <select
                                value={complaint.assigned_to?.id || ""}
                                onChange={(event) =>
                                    onUpdate({
                                        assigned_to_id: event.target.value
                                            ? Number(event.target.value)
                                            : null,
                                    })
                                }
                                className="mt-1 h-9 w-full rounded-md border border-[#dce4ed] px-2 text-[11px]"
                            >
                                <option value="">Unassigned</option>
                                {staff.map((member) => (
                                    <option key={member.id} value={member.id}>
                                        {member.full_name}
                                    </option>
                                ))}
                            </select>
                        </label>
                        <div className="grid grid-cols-2 gap-3">
                            <label className="block text-[10px] font-bold text-[#718198]">
                                Priority
                                <p className="mt-1 h-9 rounded-md border border-[#dce4ed] px-2 py-2 text-[11px] text-[#60718a]">
                                    {complaint.priority}
                                </p>
                            </label>
                            <label className="block text-[10px] font-bold text-[#718198]">
                                Status
                                <select
                                    value={complaint.status}
                                    onChange={(event) =>
                                        onUpdate({ status: event.target.value })
                                    }
                                    className="mt-1 h-9 w-full rounded-md border border-[#dce4ed] px-2 text-[11px]"
                                >
                                    {statuses.map((item) => (
                                        <option key={item}>{item}</option>
                                    ))}
                                </select>
                            </label>
                        </div>
                    </div>
                    <div className="mt-5 flex flex-wrap gap-2">
                        <button
                            onClick={() => onUpdate({ status: "In Progress" })}
                            className="flex h-9 items-center gap-1.5 rounded-md border border-[#b9ddda] px-3 text-[11px] font-bold text-[#287e82] hover:bg-[#edf8f7]"
                        >
                            <Check size={14} />
                            Start work
                        </button>
                        <button
                            onClick={() => onUpdate({ status: "Resolved" })}
                            className="flex h-9 items-center gap-1.5 rounded-md bg-[#173860] px-3 text-[11px] font-bold text-white hover:bg-[#224d79]"
                        >
                            <ShieldCheck size={14} />
                            Mark Resolved
                        </button>
                    </div>
                    <textarea
                        value={remark}
                        onChange={(event) => setRemark(event.target.value)}
                        placeholder="Add official remark..."
                        className="mt-5 min-h-20 w-full resize-none rounded-md border border-[#dce4ed] p-3 text-[11px] outline-none focus:border-[#4baea5]"
                    />
                    <button
                        onClick={() => {
                            onUpdate({ municipal_note: remark });
                        }}
                        className="mt-2 text-[11px] font-bold text-[#2c8189] hover:underline"
                    >
                        Save official remark
                    </button>
                </div>
            </aside>
        </div>
    );
}

function ComplaintsView({ complaints, tab, setTab, setSelectedId }) {
    const [filters, setFilters] = useState({
        search: "",
        category: "All categories",
        status: "All statuses",
        priority: "All priorities",
    });
    const visible = useMemo(
        () =>
            complaints.filter(
                (item) =>
                    `${item.id} ${item.category} ${item.location}`
                        .toLowerCase()
                        .includes(filters.search.toLowerCase()) &&
                    (filters.category === "All categories" ||
                        item.category === filters.category) &&
                    (filters.status === "All statuses" ||
                        item.status === filters.status) &&
                    (filters.priority === "All priorities" ||
                        item.priority === filters.priority) &&
                    (tab === "All Complaints" ||
                        (tab === "High Priority" &&
                            ["Critical", "High"].includes(item.priority)) ||
                        (tab === "In Progress" &&
                            item.status === "In Progress") ||
                        (tab === "Resolved" && item.status === "Resolved")),
            ),
        [complaints, filters, tab],
    );
    return (
        <div className="space-y-6">
            <SectionTitle
                eyebrow="Complaint operations"
                title="Complaint Management"
                description="Review, triage, assign, and resolve citizen complaints."
                icon={ClipboardList}
            />
            <section className="overflow-hidden rounded-xl border border-[#e1e7ef] bg-white shadow-[0_2px_8px_rgba(25,48,81,.035)]">
                <div className="flex flex-wrap gap-1 border-b border-[#edf0f4] px-5 pt-4">
                    {[
                        "All Complaints",
                        "High Priority",
                        "In Progress",
                        "Resolved",
                    ].map((item) => (
                        <button
                            key={item}
                            onClick={() => setTab(item)}
                            className={`border-b-2 px-3 pb-3 text-xs font-bold ${tab === item ? "border-[#35a99d] text-[#247e81]" : "border-transparent text-[#8492a4]"}`}
                        >
                            {item}
                        </button>
                    ))}
                </div>
                <ComplaintToolbar filters={filters} setFilters={setFilters} />
                <ComplaintTable complaints={visible} onSelect={setSelectedId} />
            </section>
        </div>
    );
}

function Overview({
    complaints,
    summary,
    dashboard,
    setSelectedId,
    setActive,
}) {
    const count = (condition) => complaints.filter(condition).length;
    const liveSummary = summary || {};
    return (
        <div className="space-y-7">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <SectionTitle
                    eyebrow="Command center"
                    title="Municipal Operations Dashboard"
                    description="Monitor complaints, coordinate response, and measure service delivery."
                    icon={Gauge}
                />
                <button
                    onClick={() => setActive("Complaints")}
                    className="flex w-fit items-center gap-2 rounded-lg bg-[#173860] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#224d79]"
                >
                    <ClipboardList size={15} /> Open Complaint Management
                </button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
                <StatCard
                    label="Total reports"
                    value={liveSummary.total_problem_count ?? complaints.length}
                    trend="Live"
                    icon={ClipboardList}
                />
                <StatCard
                    label="New reports"
                    value={liveSummary.reported_problem_count ?? count((item) => item.status === "New")}
                    trend="Live"
                    icon={FileText}
                    tone="teal"
                />
                <StatCard
                    label="In Progress"
                    value={liveSummary.in_progress_problem_count ?? count((item) => item.status === "In Progress")}
                    trend="Live"
                    icon={Activity}
                    tone="amber"
                />
                <StatCard
                    label="Resolved"
                    value={liveSummary.solved_problem_count ?? count((item) => item.status === "Resolved")}
                    trend="Live"
                    icon={CheckCircle2}
                    tone="teal"
                />
                <StatCard
                    label="Critical model reports"
                    value={
                        dashboard?.model_report_summary?.critical ??
                        count((item) =>
                            item.isModelReport && item.priority === "Critical")
                    }
                    trend="Live"
                    icon={Clock3}
                    tone="red"
                />
                <StatCard
                    label="Model reports"
                    value={
                        dashboard?.model_report_summary?.total ??
                        count((item) => item.isModelReport)
                    }
                    trend="Live"
                    icon={AlertTriangle}
                    tone="red"
                />
            </div>
            <div className="grid gap-6 xl:grid-cols-[1.25fr_.75fr]">
                <section className="rounded-xl border border-[#e1e7ef] bg-white p-5 shadow-[0_2px_8px_rgba(25,48,81,.035)]">
                    <div className="mb-4 flex items-center justify-between">
                        <div>
                            <h2 className="font-['Space_Grotesk'] text-base font-semibold text-[#2b3e5c]">
                                Recent problems
                            </h2>
                            <p className="mt-1 text-[11px] text-[#8b98aa]">
                                Live citizen and model reports
                            </p>
                        </div>
                        <AlertTriangle size={18} className="text-[#c76b62]" />
                    </div>
                    <div className="space-y-2">
                        {complaints.slice(0, 5).map((item) => (
                            <button
                                key={item.id}
                                onClick={() => setSelectedId(item.id)}
                                className="flex w-full items-center justify-between rounded-lg border border-[#e5ebf0] bg-[#fbfcfd] p-3 text-left hover:border-[#9fcfca]"
                            >
                                <span>
                                    <span className="text-[10px] font-bold text-[#bd625b]">
                                        {item.id}
                                    </span>
                                    <span className="ml-2 text-xs font-semibold text-[#51627a]">
                                        {item.category} · {item.location}
                                    </span>
                                </span>
                                <span className="flex items-center gap-3">
                                    <span className="text-[10px] text-[#8795a6]">
                                        {item.date}
                                    </span>
                                    <StatusBadge>{item.status}</StatusBadge>
                                </span>
                            </button>
                        ))}
                    </div>
                </section>
                <section className="rounded-xl border border-[#e1e7ef] bg-white p-5 shadow-[0_2px_8px_rgba(25,48,81,.035)]">
                    <div className="mb-4 flex items-center justify-between">
                        <div>
                            <h2 className="font-['Space_Grotesk'] text-base font-semibold text-[#2b3e5c]">
                                Recent activity
                            </h2>
                            <p className="mt-1 text-[11px] text-[#8b98aa]">
                                Latest actions across the portal
                            </p>
                        </div>
                        <Activity size={18} className="text-[#3972a7]" />
                    </div>
                    {(dashboard?.recent_activity || []).slice(0, 6).map((item) => (
                            <div
                                key={`${item.source}-${item.id}`}
                                className="flex gap-3 border-b border-[#f0f2f5] py-3 last:border-0"
                            >
                                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#4db7ab]" />
                                <div>
                                    <p className="text-[11px] font-semibold text-[#52647b]">
                                        {item.id} · {item.category}
                                    </p>
                                    <p className="mt-1 text-[10px] text-[#99a5b2]">
                                        {item.source === "model" ? "AI model report" : "Citizen report"} · {new Date(item.updated_at).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}
                                    </p>
                                </div>
                            </div>
                        ))}
                </section>
            </div>
        </div>
    );
}

function DepartmentsView({ complaints }) {
    return (
        <div className="space-y-6">
            <SectionTitle
                eyebrow="Team performance"
                title="Departments"
                description="Workload, response status, and resolution performance by department."
                icon={Building2}
            />
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {departments.map((department, index) => {
                    const assigned =
                        complaints.filter(
                            (item) => item.department === department,
                        ).length + [40, 34, 27, 23, 18, 14][index];
                    const resolved = [12, 13, 9, 11, 6, 7][index];
                    const rate = [71, 78, 81, 92, 68, 94][index];
                    return (
                        <article
                            key={department}
                            className="rounded-xl border border-[#e1e7ef] bg-white p-5 shadow-[0_2px_8px_rgba(25,48,81,.035)]"
                        >
                            <div className="flex items-start justify-between">
                                <div>
                                    <h2 className="text-sm font-bold text-[#40536d]">
                                        {department}
                                    </h2>
                                    <p className="mt-1 text-[10px] text-[#95a2b2]">
                                        {assigned} assigned complaints
                                    </p>
                                </div>
                                <Gauge size={18} className="text-[#2e9e91]" />
                            </div>
                            <div className="mt-5 grid grid-cols-2 gap-y-3 text-[11px]">
                                <span className="text-[#8997a8]">
                                    Pending{" "}
                                    <b className="ml-1 text-[#52647b]">
                                        {assigned - resolved - 8}
                                    </b>
                                </span>
                                <span className="text-[#8997a8]">
                                    In progress{" "}
                                    <b className="ml-1 text-[#52647b]">8</b>
                                </span>
                                <span className="text-[#8997a8]">
                                    Resolved{" "}
                                    <b className="ml-1 text-[#3b9069]">
                                        {resolved}
                                    </b>
                                </span>
                                <span className="text-[#8997a8]">
                                    Overdue{" "}
                                    <b className="ml-1 text-[#bd625b]">
                                        {index % 3}
                                    </b>
                                </span>
                            </div>
                            <div className="mt-5">
                                <div className="mb-1.5 flex justify-between text-[10px] font-semibold text-[#8290a1]">
                                    <span>Resolution rate</span>
                                    <span className="text-[#2c8a83]">
                                        {rate}%
                                    </span>
                                </div>
                                <div className="h-1.5 overflow-hidden rounded-full bg-[#eaf0f3]">
                                    <div
                                        className="h-full rounded-full bg-[#4bb8aa]"
                                        style={{ width: `${rate}%` }}
                                    />
                                </div>
                            </div>
                        </article>
                    );
                })}
            </div>
        </div>
    );
}

// Legacy view retained temporarily for non-routed code compatibility.
// eslint-disable-next-line no-unused-vars
function HotspotsView() {
    const [selected, setSelected] = useState("Sector 12");
    const hotspots = [
        {
            name: "Sector 12",
            issue: "Potholes",
            count: 24,
            level: "High",
            x: "25%",
            y: "33%",
        },
        {
            name: "Shastri Nagar",
            issue: "Garbage",
            count: 16,
            level: "Medium",
            x: "69%",
            y: "25%",
        },
        {
            name: "Green Park",
            issue: "Water supply",
            count: 19,
            level: "High",
            x: "57%",
            y: "69%",
        },
        {
            name: "Old Town",
            issue: "Drainage",
            count: 8,
            level: "Low",
            x: "22%",
            y: "73%",
        },
    ];
    const area = hotspots.find((item) => item.name === selected);
    return (
        <div className="space-y-6">
            <SectionTitle
                eyebrow="Geographic intelligence"
                title="Hotspots & Map"
                description="Identify complaint concentration and focus municipal response."
                icon={Map}
            />
            <div className="grid gap-6 xl:grid-cols-[1.3fr_.7fr]">
                <section className="rounded-xl border border-[#e1e7ef] bg-white p-5 shadow-[0_2px_8px_rgba(25,48,81,.035)]">
                    <div className="mb-4 flex flex-wrap gap-2">
                        <select className="h-9 rounded-md border border-[#dce4ed] px-2 text-xs text-[#60718a]">
                            <option>All categories</option>
                            {categories.map((item) => (
                                <option key={item}>{item}</option>
                            ))}
                        </select>
                        <select className="h-9 rounded-md border border-[#dce4ed] px-2 text-xs text-[#60718a]">
                            <option>All priorities</option>
                            <option>High</option>
                            <option>Medium</option>
                            <option>Low</option>
                        </select>
                        <select className="h-9 rounded-md border border-[#dce4ed] px-2 text-xs text-[#60718a]">
                            <option>All statuses</option>
                            {statuses.map((item) => (
                                <option key={item}>{item}</option>
                            ))}
                        </select>
                    </div>
                    <div className="relative h-[390px] overflow-hidden rounded-lg border border-[#d3e5e5] bg-[#edf6f4]">
                        <div
                            className="absolute inset-0 opacity-60"
                            style={{
                                backgroundImage:
                                    "linear-gradient(30deg, transparent 48%, #bedbd7 49%, transparent 51%), linear-gradient(120deg, transparent 48%, #bedbd7 49%, transparent 51%)",
                                backgroundSize: "90px 72px",
                            }}
                        />
                        {hotspots.map((spot) => (
                            <button
                                key={spot.name}
                                onClick={() => setSelected(spot.name)}
                                style={{ left: spot.x, top: spot.y }}
                                className="absolute -translate-x-1/2 -translate-y-1/2 text-left"
                            >
                                <span
                                    className={`block h-6 w-6 rounded-full border-4 border-white shadow-md ${spot.level === "High" ? "bg-[#d86c62]" : spot.level === "Medium" ? "bg-[#e1ad4e]" : "bg-[#5599a1]"}`}
                                />
                                <span className="absolute left-7 top-0 whitespace-nowrap rounded bg-white/95 px-2 py-1 text-[10px] font-bold text-[#526b7a] shadow-sm">
                                    {spot.name}
                                </span>
                            </button>
                        ))}
                    </div>
                    <div className="mt-3 flex gap-5 text-[10px] text-[#7e8d9e]">
                        <span className="flex items-center gap-1">
                            <i className="h-2 w-2 rounded-full bg-[#d86c62]" />
                            High concentration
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
                <aside className="h-fit rounded-xl border border-[#e1e7ef] bg-white p-5 shadow-[0_2px_8px_rgba(25,48,81,.035)]">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#2e9e91]">
                        Selected hotspot
                    </p>
                    <h2 className="mt-2 font-['Space_Grotesk'] text-xl font-semibold text-[#2b3e5c]">
                        {area.name}
                    </h2>
                    <p className="mt-1 text-xs text-[#8290a2]">
                        {area.issue} complaints
                    </p>
                    <div className="mt-5 grid grid-cols-2 gap-3">
                        <div className="rounded-lg bg-[#f7f9fb] p-3">
                            <p className="text-lg font-bold text-[#334a67]">
                                {area.count}
                            </p>
                            <p className="text-[10px] text-[#8290a1]">
                                Total complaints
                            </p>
                        </div>
                        <div className="rounded-lg bg-[#f7f9fb] p-3">
                            <p className="text-lg font-bold text-[#bd625b]">
                                {area.count - 7}
                            </p>
                            <p className="text-[10px] text-[#8290a1]">
                                Open complaints
                            </p>
                        </div>
                        <div className="rounded-lg bg-[#f7f9fb] p-3">
                            <p className="text-lg font-bold text-[#3b9069]">
                                7
                            </p>
                            <p className="text-[10px] text-[#8290a1]">
                                Resolved
                            </p>
                        </div>
                        <div className="rounded-lg bg-[#f7f9fb] p-3">
                            <p className="text-lg font-bold text-[#ae762b]">
                                {area.level}
                            </p>
                            <p className="text-[10px] text-[#8290a1]">
                                Concentration
                            </p>
                        </div>
                    </div>
                    <div className="mt-5 border-t border-[#edf0f4] pt-4">
                        <p className="text-[10px] text-[#95a2b2]">
                            Most common issue
                        </p>
                        <p className="mt-1 text-xs font-bold text-[#52647b]">
                            {area.issue}
                        </p>
                    </div>
                </aside>
            </div>
        </div>
    );
}

function AnalyticsView({ complaints, dashboard }) {
    const analytics = dashboard?.analytics || {};
    const trend = (dashboard?.activity_trend || []).slice(-7);
    const maxTrend = Math.max(1, ...trend.flatMap((item) => [item.reported, item.solved]));
    const categoryRows = (dashboard?.category_breakdown || [])
        .filter((item) => item.category.toLowerCase() !== "streetlight")
        .slice(0, 7);
    return (
        <div className="space-y-6">
            <SectionTitle
                eyebrow="Service intelligence"
                title="Analytics"
                description="Track complaint volumes, resolution performance, and department outcomes."
                icon={BarChart3}
            />
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
                <StatCard
                    label="Received this week"
                    value={analytics.received_this_week ?? 0}
                    trend="Live"
                    icon={TrendingUp}
                />
                <StatCard
                    label="Resolved this week"
                    value={analytics.resolved_this_week ?? 0}
                    trend="Live"
                    icon={CheckCircle2}
                    tone="teal"
                />
                <StatCard
                    label="Pending complaints"
                    value={analytics.pending_complaints ?? complaints.filter((item) => item.status !== "Resolved").length}
                    trend="Live"
                    icon={Clock3}
                    tone="amber"
                />
                <StatCard
                    label="Overdue complaints"
                    value={analytics.overdue_complaints ?? 0}
                    trend="Live"
                    icon={AlertTriangle}
                    tone="red"
                />
                <StatCard
                    label="Resolution rate"
                    value={`${analytics.resolution_rate_percent ?? 0}%`}
                    trend="Live"
                    icon={Gauge}
                    tone="teal"
                />
                <StatCard
                    label="Avg. resolution"
                    value={`${analytics.average_resolution_days ?? 0}d`}
                    trend="Live"
                    icon={Activity}
                    tone="indigo"
                />
            </div>
            <div className="grid gap-6 lg:grid-cols-[1.2fr_.8fr]">
                <section className="rounded-xl border border-[#e1e7ef] bg-white p-5 shadow-[0_2px_8px_rgba(25,48,81,.035)]">
                    <div className="flex items-center justify-between">
                        <div>
                            <h2 className="font-['Space_Grotesk'] text-base font-semibold text-[#2b3e5c]">
                                Complaints vs Resolutions
                            </h2>
                            <p className="mt-1 text-[11px] text-[#8b98aa]">
                                Last 7 days
                            </p>
                        </div>
                        <BarChart3 size={18} className="text-[#3972a7]" />
                    </div>
                    <div className="mt-7 flex h-48 items-end gap-3 border-b border-l border-[#dce5eb] px-4 pb-2">
                        {trend.map((item) => (
                            <div
                                key={item.date}
                                className="flex h-full flex-1 items-end gap-1"
                            >
                                <span
                                    className="w-1/2 rounded-t bg-[#9db9d7]"
                                    title={`${item.reported} received`}
                                    style={{ height: `${(item.reported / maxTrend) * 100}%` }}
                                />
                                <span
                                    className="w-1/2 rounded-t bg-[#56b8ac]"
                                    title={`${item.solved} resolved`}
                                    style={{ height: `${(item.solved / maxTrend) * 100}%` }}
                                />
                            </div>
                        ))}
                    </div>
                    <div className="mt-3 flex gap-5 text-[10px] text-[#8190a1]">
                        <span className="flex items-center gap-1">
                            <i className="h-2 w-2 bg-[#9db9d7]" />
                            Received
                        </span>
                        <span className="flex items-center gap-1">
                            <i className="h-2 w-2 bg-[#56b8ac]" />
                            Resolved
                        </span>
                    </div>
                </section>
                <section className="rounded-xl border border-[#e1e7ef] bg-white p-5 shadow-[0_2px_8px_rgba(25,48,81,.035)]">
                    <div className="flex items-center justify-between">
                        <div>
                            <h2 className="font-['Space_Grotesk'] text-base font-semibold text-[#2b3e5c]">
                                Category mix
                            </h2>
                            <p className="mt-1 text-[11px] text-[#8b98aa]">
                                Current open complaints
                            </p>
                        </div>
                        <PieChart size={18} className="text-[#2e9e91]" />
                    </div>
                    <div className="mt-5 space-y-3">
                        {categoryRows.map((item, index) => (
                            <div key={item.category}>
                                <div className="mb-1 flex justify-between text-[10px] text-[#718197]">
                                    <span>{item.category_label}</span>
                                    <span>{item.problem_count}</span>
                                </div>
                                <div className="h-2 rounded-full bg-[#edf1f4]">
                                    <div
                                        className={`h-full rounded-full ${["bg-[#3972a7]", "bg-[#4bb8aa]", "bg-[#d8a246]", "bg-[#7781b9]", "bg-[#6da4ae]", "bg-[#cf7770]"][index]}`}
                                        style={{
                                            width: `${Math.round((item.problem_count / Math.max(1, categoryRows[0]?.problem_count || 1)) * 100)}%`,
                                        }}
                                    />
                                </div>
                            </div>
                        ))}
                    </div>
                </section>
            </div>
        </div>
    );
}

function ReportsView() {
    const [period, setPeriod] = useState("Weekly");
    const [generated, setGenerated] = useState(false);
    return (
        <div className="space-y-6">
            <SectionTitle
                eyebrow="Official reporting"
                title="Reports"
                description="Prepare a municipal service summary for review and distribution."
                icon={FileText}
            />
            <section className="rounded-xl border border-[#e1e7ef] bg-white p-5 shadow-[0_2px_8px_rgba(25,48,81,.035)]">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#edf0f4] pb-5">
                    <div>
                        <h2 className="font-['Space_Grotesk'] text-base font-semibold text-[#2b3e5c]">
                            Report preview
                        </h2>
                        <p className="mt-1 text-[11px] text-[#8b98aa]">
                            Municipal complaint performance summary
                        </p>
                    </div>
                    <div className="flex gap-2">
                        <select
                            value={period}
                            onChange={(event) => setPeriod(event.target.value)}
                            className="h-9 rounded-md border border-[#dce4ed] px-2 text-xs text-[#60718a]"
                        >
                            <option>Daily</option>
                            <option>Weekly</option>
                            <option>Monthly</option>
                        </select>
                        <button
                            onClick={() => setGenerated(true)}
                            className="flex h-9 items-center gap-1.5 rounded-md bg-[#173860] px-3 text-[11px] font-bold text-white hover:bg-[#224d79]"
                        >
                            <FileText size={14} />
                            Generate Report
                        </button>
                        <button
                            onClick={() => window.print()}
                            className="flex h-9 items-center gap-1.5 rounded-md border border-[#dce4ed] px-3 text-[11px] font-bold text-[#60718a] hover:bg-[#f5f8fa]"
                        >
                            <Printer size={14} />
                            Print
                        </button>
                    </div>
                </div>
                <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                    {[
                        ["Total complaints", "164"],
                        ["Resolved", "49"],
                        ["Pending", "115"],
                        ["Overdue", "7"],
                        ["Resolution rate", "71%"],
                    ].map(([label, value]) => (
                        <div
                            key={label}
                            className="rounded-lg bg-[#f7f9fb] p-4"
                        >
                            <p className="font-['Space_Grotesk'] text-xl font-semibold text-[#314866]">
                                {value}
                            </p>
                            <p className="mt-1 text-[10px] text-[#8290a1]">
                                {label}
                            </p>
                        </div>
                    ))}
                </div>
                <div className="mt-6 rounded-lg border border-[#edf0f4] p-4">
                    <div className="flex items-center justify-between">
                        <h3 className="text-xs font-bold text-[#52647b]">
                            Department breakdown
                        </h3>
                        <span className="text-[10px] text-[#98a5b2]">
                            {period} report
                        </span>
                    </div>
                    <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                        {departments.map((item, index) => (
                            <div
                                key={item}
                                className="flex justify-between border-b border-[#f0f2f5] py-2 text-[10px] text-[#718197]"
                            >
                                <span>{item}</span>
                                <b>
                                    {[42, 36, 28, 24, 19, 15][index]} assigned
                                </b>
                            </div>
                        ))}
                    </div>
                </div>
                {generated && (
                    <p className="mt-4 text-xs font-semibold text-[#2c8a83]">
                        {period} report generated locally and ready for review.
                    </p>
                )}
            </section>
        </div>
    );
}

function NotificationPanel({ onClose }) {
    return (
        <div className="fixed right-4 top-[68px] z-40 w-[min(360px,calc(100vw-32px))] rounded-xl border border-[#e1e7ef] bg-white p-4 shadow-xl">
            <div className="mb-3 flex items-center justify-between">
                <h2 className="text-sm font-bold text-[#344a67]">
                    Notifications
                </h2>
                <button onClick={onClose} aria-label="Close notifications">
                    <X size={16} className="text-[#8390a3]" />
                </button>
            </div>
            {[
                [
                    "New high-priority complaint",
                    "CC1024 requires review",
                    AlertTriangle,
                ],
                ["Deadline approaching", "CC1027 is due tomorrow", Clock3],
                [
                    "Complaint resolved",
                    "CC1009 resolved by Sanitation",
                    CheckCircle2,
                ],
                [
                    "Department workload increased",
                    "Roads team queue is above average",
                    TrendingUp,
                ],
            ].map(([title, text, Icon]) => (
                <div
                    key={title}
                    className="flex gap-3 border-b border-[#f0f2f5] py-3 last:border-0"
                >
                    <div className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-[#eef4f8] text-[#3972a7]">
                        <Icon size={14} />
                    </div>
                    <div>
                        <p className="text-[11px] font-bold text-[#52647b]">
                            {title}
                        </p>
                        <p className="mt-1 text-[10px] text-[#8b98aa]">
                            {text}
                        </p>
                        <p className="mt-1 text-[9px] text-[#a6b0bb]">
                            Recently
                        </p>
                    </div>
                </div>
            ))}
        </div>
    );
}

export default function MunicipalPortal() {
    const [active, setActive] = useState("Dashboard");
    const [open, setOpen] = useState(false);
    const [notificationsOpen, setNotificationsOpen] = useState(false);
    const [complaints, setComplaints] = useState([]);
    const [staff, setStaff] = useState([]);
    const [dashboard, setDashboard] = useState(null);
    const [municipalUser, setMunicipalUser] = useState(null);
    const [selectedId, setSelectedId] = useState(null);
    const [complaintTab, setComplaintTab] = useState("All Complaints");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    useEffect(() => {
        Promise.all([
            getMunicipalProblems(),
            getMunicipalModelReports(),
            getMunicipalStaff(),
            getMunicipalDashboard(),
            getMunicipalMe(),
        ])
            .then(([problemResult, modelResult, staffResult, dashboardResult, meResult]) => {
                setComplaints([
                    ...modelResult.model_reports.map(normalizeModelReport),
                    ...problemResult.problems.map(normalizeProblem),
                ].sort((first, second) => new Date(second.reported_at || 0) - new Date(first.reported_at || 0)));
                setStaff(staffResult.staff);
                setDashboard(dashboardResult);
                setMunicipalUser(meResult.municipal_user);
                setError("");
            })
            .catch((requestError) => setError(requestError.message))
            .finally(() => setLoading(false));
    }, []);
    const selected = complaints.find((item) => item.id === selectedId);
    const updateSelected = (changes) => {
        const payload = {};
        if (changes.status) payload.status = backendStatus(changes.status);
        if (changes.municipal_note !== undefined)
            payload.municipal_note = changes.municipal_note;
        if (changes.assigned_to_id !== undefined)
            payload.assigned_to_id = changes.assigned_to_id;
        const updateReport = selected?.isModelReport
            ? updateMunicipalModelReport(selected.backendId, payload)
            : updateMunicipalProblem(selected?.backendId, payload);
        updateReport
            .then((result) =>
                setComplaints((current) =>
                    current.map((item) =>
                        item.id === selectedId
                            ? selected?.isModelReport
                                ? normalizeModelReport(result.model_report)
                                : normalizeProblem(result.problem)
                            : item,
                    ),
                ),
            )
            .catch((requestError) => setError(requestError.message));
    };
    if (loading)
        return (
            <div className="grid min-h-screen place-items-center bg-[#f5f7fb] text-sm text-[#60718a]">
                Loading municipal operations...
            </div>
        );
    if (error && !complaints.length)
        return (
            <div className="grid min-h-screen place-items-center bg-[#f5f7fb] p-6 text-center text-sm text-[#bc625d]">
                {error}
            </div>
        );
    const view =
        active === "Dashboard" ? (
            <Overview
                complaints={complaints}
                summary={dashboard?.summary}
                dashboard={dashboard}
                setSelectedId={setSelectedId}
                setActive={setActive}
            />
        ) : active === "Complaints" ? (
            <ComplaintsView
                complaints={complaints}
                tab={complaintTab}
                setTab={setComplaintTab}
                setSelectedId={setSelectedId}
            />
        ) : active === "Departments" ? (
            <DepartmentsView complaints={complaints} />
        ) : active === "Analytics" ? (
            <AnalyticsView complaints={complaints} dashboard={dashboard} />
        ) : active === "Reports" ? (
            <ReportsView />
        ) : active === "Notifications" ? (
            <NotificationPanel onClose={() => setActive("Dashboard")} />
        ) : active === "Profile" ? (
            <ProfileView municipalUser={municipalUser} />
        ) : (
            <div className="space-y-6">
                <SectionTitle
                    eyebrow="Portal settings"
                    title={active}
                    description="Configuration for the municipal authority workspace."
                    icon={Settings}
                />
                <EmptyMessage text="Settings are ready for connection to your authority configuration." />
            </div>
        );
    return (
        <div className="min-h-screen bg-[#f5f7fb]">
            <Sidebar
                active={active}
                setActive={setActive}
                open={open}
                setOpen={setOpen}
            />
            <div className="min-h-screen lg:pl-[252px]">
                <Header
                    setOpen={setOpen}
                    active={active}
                    setNotificationsOpen={setNotificationsOpen}
                    municipalUser={municipalUser}
                />
                {notificationsOpen && (
                    <NotificationPanel
                        onClose={() => setNotificationsOpen(false)}
                    />
                )}
                <main className="mx-auto max-w-[1500px] px-5 py-7 sm:px-8 lg:px-10 lg:py-9">
                    {error && (
                        <p
                            role="alert"
                            className="mb-4 rounded-lg bg-[#fbeceb] px-3 py-2 text-xs text-[#bc625d]"
                        >
                            {error}
                        </p>
                    )}
                    {view}
                </main>
            </div>
            {selected && (
                <ComplaintDrawer
                    complaint={selected}
                    staff={staff}
                    onClose={() => setSelectedId(null)}
                    onUpdate={updateSelected}
                />
            )}
        </div>
    );
}
