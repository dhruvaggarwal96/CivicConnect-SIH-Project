import { useState } from "react";
import {
    Activity,
    AlertTriangle,
    Bell,
    Building2,
    Check,
    CheckCircle2,
    ClipboardList,
    Clock3,
    Edit3,
    FileText,
    Gauge,
    KeyRound,
    LogIn,
    Mail,
    MapPin,
    Phone,
    ShieldCheck,
    UserRound,
    UsersRound,
    X,
} from "lucide-react";

const initialOfficer = {
    name: "Arjun Sharma",
    employeeId: "MUN-2048",
    designation: "Municipal Operations Officer",
    department: "Civic Infrastructure",
    authority: "CivicConnect Municipal Authority",
    zone: "Zone 12 · Ward 18",
    email: "arjun.sharma@civicconnect.gov",
    phone: "+91 98765 43210",
    joiningDate: "April 12, 2019",
};

function InfoRow({ label, value, icon: Icon }) {
    return (
        <div className="flex gap-3">
            <div className="mt-0.5 text-[#6d849d]">
                <Icon size={15} />
            </div>
            <div>
                <p className="text-[10px] text-[#94a1b0]">{label}</p>
                <p className="mt-1 text-xs font-semibold text-[#52647b]">
                    {value}
                </p>
            </div>
        </div>
    );
}
function ProgressBar({ label, value, color = "#4bb8aa" }) {
    return (
        <div>
            <div className="mb-1.5 flex justify-between text-[10px] font-semibold text-[#8190a1]">
                <span>{label}</span>
                <span style={{ color }}>{value}%</span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-[#eaf0f3]">
                <div
                    className="h-full rounded-full"
                    style={{ width: `${value}%`, backgroundColor: color }}
                />
            </div>
        </div>
    );
}

function EditModal({ officer, onSave, onClose }) {
    const [draft, setDraft] = useState(officer);
    const update = (event) =>
        setDraft({ ...draft, [event.target.name]: event.target.value });
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#071a32]/35 px-5">
            <div className="dashboard-enter max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-xl bg-white p-6 shadow-2xl">
                <div className="flex items-center justify-between">
                    <div>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-[#2e9e91]">
                            Account profile
                        </p>
                        <h2 className="mt-1 font-['Space_Grotesk'] text-lg font-semibold text-[#2b3e5c]">
                            Edit Profile
                        </h2>
                    </div>
                    <button
                        onClick={onClose}
                        aria-label="Close edit profile"
                        className="rounded-lg p-2 text-[#8290a1] hover:bg-[#f1f4f8]"
                    >
                        <X size={18} />
                    </button>
                </div>
                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                    {[
                        ["name", "Full name"],
                        ["email", "Official email"],
                        ["phone", "Official phone"],
                        ["zone", "Assigned zone / ward"],
                    ].map(([name, label]) => (
                        <label
                            key={name}
                            className="text-[10px] font-bold text-[#718198]"
                        >
                            {label}
                            <input
                                name={name}
                                value={draft[name]}
                                onChange={update}
                                className="mt-1 h-10 w-full rounded-md border border-[#dce4ed] px-3 text-xs text-[#40536d] outline-none focus:border-[#4baea5]"
                            />
                        </label>
                    ))}
                </div>
                <div className="mt-6 flex justify-end gap-2">
                    <button
                        onClick={onClose}
                        className="rounded-md border border-[#dce4ed] px-4 py-2 text-xs font-bold text-[#718198]"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={() => onSave(draft)}
                        className="rounded-md bg-[#173860] px-4 py-2 text-xs font-bold text-white hover:bg-[#224d79]"
                    >
                        Save changes
                    </button>
                </div>
            </div>
        </div>
    );
}

function LogoutModal({ onClose, onConfirm }) {
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#071a32]/35 px-5">
            <div className="dashboard-enter w-full max-w-sm rounded-xl bg-white p-6 text-center shadow-2xl">
                <div className="mx-auto grid h-11 w-11 place-items-center rounded-full bg-[#fbeceb] text-[#bc625d]">
                    <LogIn size={20} />
                </div>
                <h2 className="mt-4 font-['Space_Grotesk'] text-lg font-semibold text-[#2b3e5c]">
                    Are you sure you want to logout?
                </h2>
                <p className="mt-2 text-xs leading-5 text-[#8290a1]">
                    You will need to sign in again to access the municipal
                    portal.
                </p>
                <div className="mt-6 flex justify-center gap-2">
                    <button
                        onClick={onClose}
                        className="rounded-md border border-[#dce4ed] px-4 py-2 text-xs font-bold text-[#718198]"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={onConfirm}
                        className="rounded-md bg-[#bc625d] px-4 py-2 text-xs font-bold text-white hover:bg-[#a95350]"
                    >
                        Logout
                    </button>
                </div>
            </div>
        </div>
    );
}

function NotificationSettingsModal({ preferences, onToggle, onClose }) {
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#071a32]/35 px-5">
            <div className="dashboard-enter w-full max-w-md rounded-xl bg-white p-6 shadow-2xl">
                <div className="flex items-center justify-between">
                    <div>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-[#2e9e91]">
                            Account preferences
                        </p>
                        <h2 className="mt-1 font-['Space_Grotesk'] text-lg font-semibold text-[#2b3e5c]">
                            Notification Settings
                        </h2>
                    </div>
                    <button
                        onClick={onClose}
                        aria-label="Close notification settings"
                        className="rounded-lg p-2 text-[#8290a1] hover:bg-[#f1f4f8]"
                    >
                        <X size={18} />
                    </button>
                </div>
                <div className="mt-5 space-y-2">
                    {[
                        ["newComplaint", "New Complaint Alerts"],
                        ["priority", "High Priority Alerts"],
                        ["overdue", "Overdue Alerts"],
                        ["resolution", "Resolution Updates"],
                    ].map(([name, label]) => (
                        <button
                            key={name}
                            onClick={() => onToggle(name)}
                            className="flex w-full items-center justify-between rounded-lg border border-[#edf0f4] p-3 text-left text-xs font-semibold text-[#52647b]"
                        >
                            <span className="flex items-center gap-2">
                                <Bell size={14} className="text-[#8290a1]" />
                                {label}
                            </span>
                            <span
                                className={`h-5 w-9 rounded-full p-0.5 transition ${preferences[name] ? "bg-[#4bb8aa]" : "bg-[#cbd5df]"}`}
                            >
                                <span
                                    className={`block h-4 w-4 rounded-full bg-white transition ${preferences[name] ? "translate-x-4" : ""}`}
                                />
                            </span>
                        </button>
                    ))}
                </div>
                <button
                    onClick={onClose}
                    className="mt-5 w-full rounded-md bg-[#173860] py-2.5 text-xs font-bold text-white hover:bg-[#224d79]"
                >
                    Done
                </button>
            </div>
        </div>
    );
}
NotificationSettingsModal.displayName = "NotificationSettingsModal";

export default function ProfileView({ municipalUser }) {
    const [officer, setOfficer] = useState(() => ({
        ...initialOfficer,
        name: municipalUser?.full_name || initialOfficer.name,
        email: municipalUser?.email || initialOfficer.email,
    }));
    const [editing, setEditing] = useState(false);
    const [logoutOpen, setLogoutOpen] = useState(false);
    const [toast, setToast] = useState("");
    const [preferences, setPreferences] = useState({
        email: true,
        priority: true,
        deadline: true,
    });
    const saveProfile = (draft) => {
        setOfficer(draft);
        setEditing(false);
        setToast("Profile updated locally");
        window.setTimeout(() => setToast(""), 2200);
    };
    const toggle = (name) =>
        setPreferences({ ...preferences, [name]: !preferences[name] });
    return (
        <div className="dashboard-enter space-y-6">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div>
                    <p className="mb-1.5 text-[10px] font-bold uppercase tracking-[.16em] text-[#2e9e91]">
                        Account & identity
                    </p>
                    <h1 className="font-['Space_Grotesk'] text-[25px] font-semibold tracking-tight text-[#203654]">
                        Municipal Officer Profile
                    </h1>
                    <p className="mt-1.5 text-xs text-[#8290a2]">
                        Manage official information and account preferences.
                    </p>
                </div>
                <button
                    onClick={() => setEditing(true)}
                    className="flex w-fit items-center gap-2 rounded-lg bg-[#173860] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#224d79]"
                >
                    <Edit3 size={15} />
                    Edit Profile
                </button>
            </div>
            <section className="rounded-xl border border-[#e1e7ef] bg-white p-5 shadow-[0_2px_8px_rgba(25,48,81,.035)] sm:p-7">
                <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
                    <div className="relative">
                        <div className="grid h-24 w-24 place-items-center rounded-2xl bg-[#dce9f5] font-['Space_Grotesk'] text-3xl font-semibold text-[#2a5b85]">
                            AM
                        </div>
                        <span className="absolute -bottom-1 -right-1 grid h-6 w-6 place-items-center rounded-full border-2 border-white bg-[#4bb8aa] text-white">
                            <Check size={13} strokeWidth={3} />
                        </span>
                    </div>
                    <div className="flex-1">
                        <div className="flex flex-wrap items-center gap-3">
                            <h2 className="font-['Space_Grotesk'] text-xl font-semibold text-[#2b3e5c]">
                                {officer.name}
                            </h2>
                            <span className="rounded-full bg-[#eaf6ef] px-2.5 py-1 text-[10px] font-bold text-[#39875f]">
                                Active
                            </span>
                        </div>
                        <p className="mt-1 text-sm text-[#718198]">
                            {officer.designation} · {officer.department}
                        </p>
                        <p className="mt-2 flex items-center gap-1.5 text-xs text-[#8997a8]">
                            <Building2 size={14} />
                            {officer.authority}
                        </p>
                    </div>
                    <div className="grid gap-3 sm:min-w-[220px]">
                        <InfoRow
                            label="Employee ID"
                            value={officer.employeeId}
                            icon={FileText}
                        />
                        <InfoRow
                            label="Joining date"
                            value={officer.joiningDate}
                            icon={Clock3}
                        />
                    </div>
                </div>
                <div className="mt-7 grid gap-5 border-t border-[#edf0f4] pt-6 sm:grid-cols-2 lg:grid-cols-4">
                    <InfoRow
                        label="Assigned zone / ward"
                        value={officer.zone}
                        icon={MapPin}
                    />
                    <InfoRow
                        label="Official email"
                        value={officer.email}
                        icon={Mail}
                    />
                    <InfoRow
                        label="Official phone"
                        value={officer.phone}
                        icon={Phone}
                    />
                    <InfoRow
                        label="Designation"
                        value={officer.designation}
                        icon={ShieldCheck}
                    />
                </div>
            </section>
            <div className="grid gap-6 xl:grid-cols-[1.1fr_.9fr]">
                <section className="rounded-xl border border-[#e1e7ef] bg-white p-5 shadow-[0_2px_8px_rgba(25,48,81,.035)]">
                    <div className="mb-5 flex items-center justify-between">
                        <div>
                            <h2 className="font-['Space_Grotesk'] text-base font-semibold text-[#2b3e5c]">
                                Current Responsibilities
                            </h2>
                            <p className="mt-1 text-[11px] text-[#8b98aa]">
                                Your active municipal coverage
                            </p>
                        </div>
                        <MapPin size={18} className="text-[#2e9e91]" />
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                        <InfoRow
                            label="Assigned zone / ward"
                            value="Central Zone · Ward 12"
                            icon={MapPin}
                        />
                        <InfoRow
                            label="Primary department"
                            value="Roads & Infrastructure"
                            icon={Building2}
                        />
                        <InfoRow
                            label="Areas under supervision"
                            value="Central, East & Market wards"
                            icon={UsersRound}
                        />
                        <InfoRow
                            label="Total active complaints"
                            value="31"
                            icon={ClipboardList}
                        />
                        <InfoRow
                            label="High-priority complaints"
                            value="8"
                            icon={AlertTriangle}
                        />
                        <InfoRow
                            label="Overdue complaints"
                            value="2"
                            icon={Clock3}
                        />
                    </div>
                </section>
                <section className="rounded-xl border border-[#e1e7ef] bg-white p-5 shadow-[0_2px_8px_rgba(25,48,81,.035)]">
                    <div className="mb-5 flex items-center justify-between">
                        <div>
                            <h2 className="font-['Space_Grotesk'] text-base font-semibold text-[#2b3e5c]">
                                Performance Overview
                            </h2>
                            <p className="mt-1 text-[11px] text-[#8b98aa]">
                                Performance this month
                            </p>
                        </div>
                        <Gauge size={18} className="text-[#3972a7]" />
                    </div>
                    <div className="space-y-5">
                        <div className="grid grid-cols-2 gap-3">
                            <div className="rounded-lg bg-[#f7f9fb] p-3">
                                <p className="text-xl font-bold text-[#314866]">
                                    42
                                </p>
                                <p className="text-[10px] text-[#8290a1]">
                                    Complaints assigned
                                </p>
                            </div>
                            <div className="rounded-lg bg-[#f7f9fb] p-3">
                                <p className="text-xl font-bold text-[#3b9069]">
                                    30
                                </p>
                                <p className="text-[10px] text-[#8290a1]">
                                    Complaints resolved
                                </p>
                            </div>
                        </div>
                        <ProgressBar label="Resolution rate" value={71} />
                        <ProgressBar
                            label="Average resolution time: 2.4 days"
                            value={76}
                            color="#6680bb"
                        />
                        <ProgressBar
                            label="Overdue complaints"
                            value={12}
                            color="#d4776d"
                        />
                    </div>
                </section>
            </div>
            <div className="grid gap-6 xl:grid-cols-[1.1fr_.9fr]">
                <section className="rounded-xl border border-[#e1e7ef] bg-white p-5 shadow-[0_2px_8px_rgba(25,48,81,.035)]">
                    <div className="mb-5 flex items-center justify-between">
                        <div>
                            <h2 className="font-['Space_Grotesk'] text-base font-semibold text-[#2b3e5c]">
                                Department Information
                            </h2>
                            <p className="mt-1 text-[11px] text-[#8b98aa]">
                                Roads & Infrastructure
                            </p>
                        </div>
                        <Building2 size={18} className="text-[#3972a7]" />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <InfoRow
                            label="Department head"
                            value="V. Srinivas"
                            icon={UserRound}
                        />
                        <InfoRow
                            label="Total officers"
                            value="18"
                            icon={UsersRound}
                        />
                        <InfoRow
                            label="Active complaints"
                            value="31"
                            icon={Activity}
                        />
                        <InfoRow
                            label="Pending complaints"
                            value="12"
                            icon={Clock3}
                        />
                        <InfoRow
                            label="Resolved complaints"
                            value="42"
                            icon={CheckCircle2}
                        />
                    </div>
                </section>
                <section className="rounded-xl border border-[#e1e7ef] bg-white p-5 shadow-[0_2px_8px_rgba(25,48,81,.035)]">
                    <div className="mb-5 flex items-center justify-between">
                        <div>
                            <h2 className="font-['Space_Grotesk'] text-base font-semibold text-[#2b3e5c]">
                                Account & Security
                            </h2>
                            <p className="mt-1 text-[11px] text-[#8b98aa]">
                                Control account preferences
                            </p>
                        </div>
                        <KeyRound size={18} className="text-[#3972a7]" />
                    </div>
                    <div className="space-y-3">
                        <button
                            onClick={() => setEditing(true)}
                            className="flex w-full items-center justify-between rounded-lg border border-[#edf0f4] p-3 text-left text-xs font-semibold text-[#52647b] hover:bg-[#f8fafc]"
                        >
                            Edit Profile <Edit3 size={15} />
                        </button>
                        <button
                            onClick={() =>
                                setToast(
                                    "Password change is available in connected account services",
                                )
                            }
                            className="flex w-full items-center justify-between rounded-lg border border-[#edf0f4] p-3 text-left text-xs font-semibold text-[#52647b] hover:bg-[#f8fafc]"
                        >
                            Change Password <KeyRound size={15} />
                        </button>
                        {[
                            ["email", "Email Notifications"],
                            ["priority", "High Priority Alerts"],
                            ["deadline", "Deadline Alerts"],
                        ].map(([name, label]) => (
                            <button
                                key={name}
                                onClick={() => toggle(name)}
                                className="flex w-full items-center justify-between rounded-lg border border-[#edf0f4] p-3 text-left text-xs font-semibold text-[#52647b]"
                            >
                                <span className="flex items-center gap-2">
                                    <Bell
                                        size={14}
                                        className="text-[#8290a1]"
                                    />
                                    {label}
                                </span>
                                <span
                                    className={`h-5 w-9 rounded-full p-0.5 transition ${preferences[name] ? "bg-[#4bb8aa]" : "bg-[#cbd5df]"}`}
                                >
                                    <span
                                        className={`block h-4 w-4 rounded-full bg-white transition ${preferences[name] ? "translate-x-4" : ""}`}
                                    />
                                </span>
                            </button>
                        ))}
                        <button
                            onClick={() =>
                                setToast(
                                    "Login activity: current session active",
                                )
                            }
                            className="flex w-full items-center justify-between rounded-lg border border-[#edf0f4] p-3 text-left text-xs font-semibold text-[#52647b] hover:bg-[#f8fafc]"
                        >
                            Login Activity <LogIn size={15} />
                        </button>
                    </div>
                </section>
            </div>
            <section className="rounded-xl border border-[#d9e8e8] bg-[#f0f8f7] p-5">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div>
                        <div className="flex items-center gap-2">
                            <FileText size={17} className="text-[#2e908b]" />
                            <h2 className="text-sm font-bold text-[#3b6470]">
                                Official Information
                            </h2>
                        </div>
                        <p className="mt-2 text-xs text-[#688791]">
                            {officer.employeeId} · {officer.designation} ·{" "}
                            {officer.authority} · {officer.zone}
                        </p>
                    </div>
                    <button
                        onClick={() =>
                            setToast("Official details opened locally")
                        }
                        className="flex w-fit items-center gap-2 rounded-md border border-[#a9d8d2] bg-white px-3 py-2 text-[11px] font-bold text-[#287e82]"
                    >
                        View Official Details
                    </button>
                </div>
            </section>
            <div className="flex justify-end border-t border-[#e1e7ef] pt-5">
                <button
                    onClick={() => setLogoutOpen(true)}
                    className="flex items-center gap-2 rounded-lg border border-[#e1b3af] px-4 py-2.5 text-xs font-bold text-[#b55753] hover:bg-[#fff7f6]"
                >
                    <LogIn size={15} />
                    Logout
                </button>
            </div>
            {editing && (
                <EditModal
                    officer={officer}
                    onSave={saveProfile}
                    onClose={() => setEditing(false)}
                />
            )}
            {logoutOpen && (
                <LogoutModal
                    onClose={() => setLogoutOpen(false)}
                    onConfirm={() => {
                        setLogoutOpen(false);
                        setToast("Logout is mocked locally");
                    }}
                />
            )}
            {toast && (
                <div
                    role="status"
                    className="fixed bottom-5 right-5 z-[60] rounded-lg bg-[#173860] px-4 py-3 text-xs font-semibold text-white shadow-lg"
                >
                    {toast}
                </div>
            )}
        </div>
    );
}
