import { useEffect, useState } from "react";
import { Link, Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { getApp, getApps, initializeApp } from "firebase/app";
import { getDatabase, onValue, ref } from "firebase/database";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis } from "recharts";
import { jsPDF } from "jspdf";
import freshBowlImage from "../images/fresh_food_bowl.png";
import predictionRobotImage from "../images/food_prediction_robot.png";
import cabbageImage from "../images/red_cabbage_indicator.png";
import turmericImage from "../images/turmeric_indicator.png";
import riceChickenImage from "../images/rice_chicken_food.png";
import riceCurryImage from "../images/rice_curry_food.png";
import chickenImage from "../images/chicken_food.png";
import fishImage from "../images/fish_food.png";
import leafDecorationImage from "../images/green_leaf_decoration.png";
import logoLeafImage from "../images/foodmonitor_logo_leaf.png";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};
const firebaseConfigured = Boolean(firebaseConfig.apiKey && firebaseConfig.databaseURL && firebaseConfig.projectId && firebaseConfig.appId);
const demoReadings = { temperature: 26.8, humidity: 72, gas: 28, moisture: 18, weight: 315 };
function getFreshnessScore(readings) {
  const score = 92 - Math.max(0, readings.gas - 28) * 0.2
    - Math.abs(readings.temperature - 26.8) * 2
    - Math.abs(readings.humidity - 72) * 0.12
    - Math.abs(readings.moisture - 18) * 0.2;
  return Math.max(0, Math.min(100, Math.round(score)));
}
function getFoodStatus(score) { return score >= 70 ? "Fresh" : score >= 45 ? "Use Soon" : "Spoiled"; }
function getDisplayName(email) {
  const name = email.split("@")[0]
    .split(/[._-]+/)
    .filter(Boolean)
    .map(part => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
  return name || "User";
}
const navItems = [
  { to: "/", label: "Home", icon: "home" },
  { to: "/monitor", label: "Monitor", icon: "activity" },
  { to: "/history", label: "History", icon: "clock" },
  { to: "/profile", label: "Profile", icon: "user" },
];
const sideItems = [
  ...navItems.slice(0, 2),
  { to: "/prediction", label: "Prediction", icon: "sparkles" },
  { to: "/indicator", label: "Indicator check", icon: "droplet" },
  { to: "/alerts", label: "Alerts", icon: "bell" },
  { to: "/advisory", label: "AI advisory", icon: "sparkles" },
  navItems[2],
];

function Icon({ name, size = 19 }) {
  const common = { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true };
  const paths = {
    home: <><path d="m3 10 9-7 9 7" /><path d="M5 9v11h14V9M9 20v-7h6v7" /></>,
    activity: <><path d="M3 12h4l3-8 4 16 3-8h4" /></>,
    clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
    user: <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>,
    bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" /><path d="M10 21h4" /></>,
    sparkles: <><path d="m12 3 1.5 5.5L19 10l-5.5 1.5L12 17l-1.5-5.5L5 10l5.5-1.5L12 3Z" /><path d="m19 16 .8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16Z" /></>,
    droplet: <><path d="M12 3s7 7.3 7 12a7 7 0 1 1-14 0c0-4.7 7-12 7-12Z" /><path d="M9 16a3 3 0 0 0 3 3" /></>,
    arrow: <><path d="M19 12H5M12 19l-7-7 7-7" /></>,
    chevron: <path d="m9 18 6-6-6-6" />,
    eye: <><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" /><circle cx="12" cy="12" r="3" /></>,
    eyeOff: <><path d="m3 3 18 18M10.6 10.6a2 2 0 0 0 2.8 2.8" /><path d="M9.9 5.2A10.7 10.7 0 0 1 12 5c6.5 0 10 7 10 7a14 14 0 0 1-3.1 3.9M6.2 6.2C3.5 8 2 12 2 12s3.5 7 10 7a10.7 10.7 0 0 0 3-.4" /></>,
    check: <path d="m5 12 4 4L19 6" />,
    plus: <><path d="M12 5v14M5 12h14" /></>,
    download: <><path d="M12 3v12m-5-5 5 5 5-5" /><path d="M5 18v3h14v-3" /></>,
    speaker: <><path d="M4 10v4h4l5 4V6l-5 4H4Z" /><path d="M17 9a5 5 0 0 1 0 6m2-9a9 9 0 0 1 0 12" /></>,
    sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" /></>,
    cloud: <path d="M20 16.2A4.5 4.5 0 0 0 18.5 7.5 6 6 0 0 0 7 8.5 4 4 0 0 0 6 16.4" />,
    flask: <><path d="M9 3h6m-5 0v7L5 19a1.5 1.5 0 0 0 1.3 2h11.4a1.5 1.5 0 0 0 1.3-2l-5-9V3" /><path d="M8 16h8" /></>,
    warning: <><path d="m10.3 3.9-8 14a2 2 0 0 0 1.8 3h15.8a2 2 0 0 0 1.8-3l-8-14a2 2 0 0 0-3.4 0Z" /><path d="M12 9v4m0 4h.01" /></>,
  };
  return <svg {...common}>{paths[name] || paths.sparkles}</svg>;
}

function LeafMark({ small = false }) {
  return <svg className={small ? "leaf-mark leaf-mark-small" : "leaf-mark"} viewBox="0 0 48 48" aria-hidden="true">
    <path d="M40 7C22 7 9 13 9 27c0 7 5 12 12 12C35 39 40 23 40 7Z" fill="#68c57b" />
    <path d="M8 42C16 27 24 20 34 14" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" />
    <path d="M19 28c-1-5-4-7-8-8m13 1c1-5 4-8 8-10" fill="none" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />
  </svg>;
}

function Wordmark({ subtitle = false }) {
  return <div className="brand-lockup"><div className="brand-icon"><LeafMark /></div><div><div className="brand-name">Food<span>Monitor</span></div>{subtitle && <div className="brand-sub">Freshness, thoughtfully monitored</div>}</div></div>;
}

function Robot({ compact = false }) {
  return <img className={compact ? "robot robot-compact" : "robot"} src={predictionRobotImage} alt="Friendly green FoodMonitor AI robot" />;
}

function FoodBowl({ className = "" }) {
  return <img className={`food-bowl ${className}`} src={freshBowlImage} alt="Fresh food container with a green safety shield" />;
}

function FreshnessRing({ score }) {
  return <div className="freshness-ring" style={{ "--score": `${score * 3.6}deg` }}><div className="ring-core"><span className="ring-score">{score}</span><span className="ring-total">/ 100</span></div></div>;
}
function Card({ children, className = "" }) { return <section className={`card ${className}`}>{children}</section>; }
function SectionHeading({ eyebrow, title, action }) {
  return <div className="section-heading"><div>{eyebrow && <div className="eyebrow">{eyebrow}</div>}<h2>{title}</h2></div>{action}</div>;
}
function StatusPill({ children, status = "fresh" }) { return <span className={`status-pill status-${status}`}><span className="status-dot" />{children}</span>; }

function Sidebar({ activePath }) {
  return <aside className="sidebar">
    <Link className="sidebar-brand" to="/"><Wordmark subtitle /></Link>
    <div className="side-label">MENU</div>
    <nav className="side-nav">{sideItems.map(item => <Link key={item.to} to={item.to} className={`side-link ${activePath === item.to ? "active" : ""}`}><Icon name={item.icon} /><span>{item.label}</span>{item.to === "/alerts" && <span className="side-count">1</span>}</Link>)}</nav>
    <div className="sidebar-bottom"><div className="sidebar-tip"><div className="tip-icon"><Icon name="sun" size={17} /></div><strong>Keep it fresh</strong><p>Small checks make a big difference to food safety.</p><Link to="/advisory">Learn more <Icon name="chevron" size={14} /></Link></div><div className="user-mini"><div className="avatar">V</div><div><strong>Venkat</strong><small>Home kitchen</small></div><Icon name="chevron" size={16} /></div></div>
  </aside>;
}
function BottomNav({ activePath }) {
  return <nav className="bottom-nav">{navItems.map(item => <Link key={item.to} to={item.to} className={`bottom-item ${activePath === item.to || (item.to === "/history" && activePath === "/reports") ? "active" : ""}`}><Icon name={item.icon} size={20} /><span>{item.label}</span></Link>)}</nav>;
}
function AppShell({ children }) {
  const location = useLocation();
  const path = location.pathname;
  const title = ({ "/": "Overview", "/monitor": "Live monitoring", "/prediction": "Food prediction", "/indicator": "Indicator check", "/alerts": "Alerts & voice", "/advisory": "AI advisory", "/history": "History & reports", "/reports": "History & reports", "/profile": "My profile" })[path] || "FoodMonitor";
  const isHome = path === "/";
  return <div className="app-backdrop"><div className="decor-leaf decor-one" /><div className="decor-leaf decor-two" /><div className={`app-shell ${isHome ? "is-home" : "is-inner"}`}><main className="main-panel">{!isHome && <header className="screen-topbar"><Link to="/" aria-label="Back to home"><Icon name="arrow" size={21} /></Link><h1>{title}</h1><span className="screen-spacer" /></header>}<div className="page-content">{children}</div>{isHome && <BottomNav activePath={path} />}</main></div></div>;
}

function Login({ onLogin }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [usePin, setUsePin] = useState(false);
  const [error, setError] = useState("");
  const submit = event => {
    event.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setError("Enter a valid email address.");
    if (password.length < 6) return setError("Password must be at least 6 characters.");
    if (remember) localStorage.setItem("foodmonitor-user", JSON.stringify({ email: email.trim(), remember }));
    else localStorage.removeItem("foodmonitor-user");
    onLogin(email.trim());
  };
  return <main className="login-page"><div className="login-card"><div className="login-brand"><div className="login-brand-name"><div><img className="login-logo-leaf" src={logoLeafImage} alt="" /><strong>FoodMonitor</strong></div><span>Smart Food Freshness Monitoring</span></div></div><div className="login-illustration"><div className="illustration-glow" /><FoodBowl /><div className="shield-badge"><Icon name="check" size={22} /></div><img className="login-leaf-asset" src={leafDecorationImage} alt="" /></div>{usePin ? <div className="pin-login"><div className="login-welcome"><h1>Secure Access</h1><p>Sign in to your FoodMonitor account</p></div><form className="login-form" onSubmit={submit} noValidate><label>Email or User ID<div className="input-wrap"><span className="input-symbol">@</span><input type="email" placeholder="you@example.com" value={email} onChange={e => setEmail(e.target.value)} autoComplete="username" /></div></label><label>Password<div className="input-wrap"><span className="input-symbol password-symbol">●</span><input type={showPassword ? "text" : "password"} placeholder="Enter your password" value={password} onChange={e => setPassword(e.target.value)} autoComplete="current-password" /><button className="password-toggle" type="button" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? "Hide password" : "Show password"}><Icon name={showPassword ? "eyeOff" : "eye"} size={18} /></button></div></label><div className="form-options"><label className="remember-label"><input type="checkbox" checked={remember} onChange={e => setRemember(e.target.checked)} />Remember me</label><button className="text-button" type="button" onClick={() => setError("Password reset is not configured in this demo.")}>Forgot Password?</button></div>{error && <div className="form-error" role="alert">{error}</div>}<button className="primary-button login-submit" type="submit">Login <span>→</span></button></form><button className="pin-alternative" type="button" onClick={() => setUsePin(false)}>← Back to fingerprint</button></div> : <div className="fingerprint-login"><h1>Secure Access</h1><p>Use your fingerprint to continue</p><div className="fingerprint-art"><svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 14c-19 0-34 15-34 34m68 0c0-19-15-34-34-34M25 51c0-14 11-25 25-25s25 11 25 25c0 12-2 23-8 34M34 52c0-9 7-16 16-16s16 7 16 16c0 18-2 27-7 35M43 52c0-4 3-7 7-7s7 3 7 7c0 15-2 23-5 31M16 59c1 10 4 20 9 28m-1-41c2-13 13-23 26-23m34 24c0 8-1 16-3 23" /></svg></div><button className="primary-button fingerprint-button" type="button" onClick={() => setError("Biometric sign-in is not configured. Choose Use PIN Instead to sign in.")}>◎&nbsp; Scan Fingerprint</button><button className="pin-alternative" type="button" onClick={() => { setError(""); setUsePin(true); }}>▦&nbsp; Use PIN Instead</button>{error && <div className="form-error fingerprint-error" role="alert">{error}</div>}<div className="signup-line">New User? <button className="text-button" onClick={() => setError("Account registration is not configured yet.")}>Register</button></div></div>}<div className="login-foot"><LeafMark small /> Freshness is just a scan away</div></div></main>;
}

function Dashboard({ user, readings, mode, history, score }) {
  const shortcuts = [
    { to: "/monitor", icon: "activity", title: "Live Monitoring", text: "See your sensor readings", accent: "mint" },
    { to: "/prediction", icon: "sparkles", title: "Prediction", text: "Check freshness outlook", accent: "lilac" },
    { to: "/indicator", icon: "flask", title: "Indicator Check", text: "Validate indicator colours", accent: "peach" },
    { to: "/history", icon: "clock", title: "Reports", text: "Review your food history", accent: "blue" },
    { to: "/advisory", icon: "sparkles", title: "AI Advisory", text: "Compare with references", accent: "mint" },
  ];
  const displayName = getDisplayName(user);
  return <div className="dashboard-page"><div className="welcome-row"><div><div className="eyebrow">YOUR FOOD SAFETY ASSISTANT</div><h1>Hello, {displayName} <span className="wave">👋</span></h1></div><Link aria-label="Notifications" className="icon-button notification-button" to="/alerts"><Icon name="bell" /><span className="notification-dot" /></Link></div>
    <div className="dashboard-grid"><Card className="hero-card"><div className="hero-copy"><div className="hero-label"><span className="live-indicator" /> CURRENT FOOD STATUS</div><div className="hero-status-line"><h2>Rice + Chicken</h2><StatusPill status={getFoodStatus(score).toLowerCase().replace(" ", "-")}>{getFoodStatus(score)}</StatusPill></div><p className="hero-sub">Your meal's freshness, at a glance.</p><div className="hero-divider" /><div className="hero-stats"><div><span>Estimated usable time</span><strong>~2 days <small>6 hours</small></strong></div><div><span>Last checked</span><strong>Just now</strong></div></div><Link className="hero-link" to="/prediction">View freshness prediction <Icon name="chevron" size={15} /></Link></div><div className="hero-score"><FreshnessRing score={score} /><div className="score-caption">Freshness score</div></div><FoodBowl className="hero-food" /></Card>
    <Card className="quick-card"><SectionHeading eyebrow="YOUR KITCHEN" title="Quick access" /><div className="shortcut-grid">{shortcuts.map(item => <Link key={item.to} className="shortcut" to={item.to}><div className={`shortcut-icon ${item.accent}`}><Icon name={item.icon} size={20} /></div><div><strong>{item.title}</strong><span>{item.text}</span></div><Icon name="chevron" size={16} /></Link>)}</div></Card>
    <Card className="sensor-summary"><div className="sensor-summary-head"><div><div className="eyebrow">SENSOR SNAPSHOT</div><h2>Kitchen conditions</h2></div><span className={`mode-tag ${mode === "demo" ? "mode-demo" : "mode-live"}`}>{mode === "demo" ? "DEMO DATA" : "LIVE DATA"}</span></div><div className="sensor-mini-grid">{[["Temperature", `${readings.temperature}°`, "sun"], ["Humidity", `${readings.humidity}%`, "cloud"], ["Gas · VOC/NH₃", `${readings.gas} ppm`, "activity"], ["Moisture", `${readings.moisture}%`, "droplet"]].map(([label, value, icon]) => <div key={label} className="sensor-mini"><span className="sensor-mini-icon"><Icon name={icon} size={17} /></span><span>{label}</span><strong>{value}</strong></div>)}</div><Link className="subtle-link" to="/monitor">See all readings <Icon name="chevron" size={15} /></Link></Card>
    <Card className="recent-card"><SectionHeading eyebrow="RECENTLY MONITORED" title="Food history" action={<Link className="subtle-link" to="/history">View all <Icon name="chevron" size={15} /></Link>} /><div className="recent-food"><div className="food-thumb"><img src={riceChickenImage} alt="" /></div><div className="recent-food-copy"><strong>Rice + Chicken</strong><span>Today · 10:42 AM · demo entry</span></div><StatusPill>Fresh</StatusPill></div><div className="recent-footer"><span><span className="status-dot" /> {mode === "demo" ? "Example session · demo data" : "Live sensor readings connected"}</span><span>{history.length} saved sessions</span></div></Card></div>
    <div className="dashboard-footnote"><span><Icon name="check" size={15} /> {mode === "demo" ? "Demo readings active · no device connected" : "Live sensor readings connected"}</span><span>Data is informational, not a substitute for food-safety guidance.</span></div>
  </div>;
}

const chartData = [
  { time: "09:00", value: 25.9 }, { time: "09:30", value: 26.1 }, { time: "10:00", value: 26.0 }, { time: "10:30", value: 26.5 },
  { time: "11:00", value: 26.3 }, { time: "11:30", value: 26.8 }, { time: "12:00", value: 26.7 }, { time: "12:30", value: 26.8 },
];
function MetricCard({ icon, label, value, unit, caption, color, mode }) {
  return <Card className={`metric-card ${color}`}><div className="metric-top"><div className="metric-icon"><Icon name={icon} size={21} /></div><span className="metric-live"><i /> {mode === "demo" ? "DEMO" : "LIVE"}</span></div><div className="metric-label">{label}</div><div className="metric-value">{value}<small>{unit}</small></div><div className="metric-caption">{caption}</div></Card>;
}
function Monitor({ readings, mode, error }) {
  const metrics = [
    ["sun", "Temperature", readings.temperature, "°C", "Ideal range 2–5°C", "amber"],
    ["cloud", "Humidity", readings.humidity, "%", "Ideal range 40–60%", "blue"],
    ["activity", "Gas · VOC / NH₃", readings.gas, "ppm", "Within safe range", "mint"],
    ["droplet", "Moisture", readings.moisture, "%", "Surface moisture", "purple"],
  ];
  const trendReadings = mode === "demo" ? chartData : [{ time: "Now", value: readings.temperature }];
  const consumed = Math.max(0, Math.min(100, Math.round((500 - readings.weight) / 5)));
  const foodStatus = getFoodStatus(getFreshnessScore(readings));
  return (
    <div className="content-page">
      <SectionHeading eyebrow="SENSOR OVERVIEW" title="Live Monitoring" action={<Link className="back-link" to="/"><Icon name="arrow" size={16} /> Back to overview</Link>} />
      <div className="page-intro">
        <p>Real-time conditions around your stored food.</p>
        <span className={`mode-tag ${mode === "demo" ? "mode-demo" : "mode-live"}`}><i />{mode === "demo" ? "DEMO MODE · NO DEVICE CONNECTED" : "CONNECTED · FIREBASE"}</span>
      </div>
      {error && <div className="inline-error" role="alert">{error}</div>}
      <div className="metrics-grid">
        {metrics.map(([icon, label, value, unit, caption, color]) => <MetricCard key={label} {...{ icon, label, value, unit, caption, color, mode }} />)}
      </div>
      <div className="monitor-bottom">
        <Card className="chart-card">
          <div className="chart-title">
            <div><div className="eyebrow">TEMPERATURE TREND</div><h3>Today's readings <span>°C</span></h3></div>
            <span className="chart-legend"><i /> Temperature</span>
          </div>
          <div className="chart-wrap">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendReadings} margin={{ top: 10, right: 12, left: -22, bottom: 0 }}>
                <defs><linearGradient id="chartFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#52b976" stopOpacity={0.22} /><stop offset="100%" stopColor="#52b976" stopOpacity={0} /></linearGradient></defs>
                <CartesianGrid vertical={false} stroke="#edf2ee" strokeDasharray="3 5" />
                <XAxis dataKey="time" tickLine={false} axisLine={false} tick={{ fill: "#91a098", fontSize: 11 }} dy={9} />
                <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #e6eee8", boxShadow: "0 5px 15px #173a1912" }} formatter={value => [`${value} °C`, "Temperature"]} />
                <Area type="monotone" dataKey="value" stroke="#50b875" strokeWidth={2.6} fill="url(#chartFill)" dot={mode === "live" ? { r: 4, fill: "#50b875", stroke: "#fff", strokeWidth: 2 } : false} activeDot={{ r: 5, fill: "#50b875", stroke: "#fff", strokeWidth: 2 }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className="chart-foot">
            <span>{mode === "demo" ? "Illustrative demo trend" : "Latest live sample · history not configured"}</span>
            <button type="button" onClick={() => window.location.reload()}>Refresh <span>↻</span></button>
          </div>
        </Card>
        <Card className="weight-card">
          <div className="eyebrow">FOOD CONTAINER</div>
          <h3>Current weight</h3>
          <div className="weight-illustration">
            <div className="weight-orbit"><Icon name="activity" size={30} /></div>
            <div className="weight-details"><strong>{readings.weight}<small> g</small></strong><span>Starting weight&nbsp; 500 g</span></div>
          </div>
          <div className="weight-progress"><span style={{ width: `${100 - consumed}%` }} /></div>
          <div className="weight-note"><span>{consumed}% consumed</span><span>{readings.weight} g remaining</span></div>
          <div className="weight-bottom"><span>Rice + Chicken</span><StatusPill status={foodStatus.toLowerCase().replace(" ", "-")}>{foodStatus}</StatusPill></div>
        </Card>
      </div>
      <p className="data-disclaimer"><Icon name="warning" size={15} /> {mode === "demo" ? "Demo readings are illustrative only and are not from connected hardware." : "Sensor readings support food-safety awareness and should not replace safe handling practices."}</p>
    </div>
  );
}

function Prediction({ score }) {
  const status = getFoodStatus(score);
  return <div className="content-page prediction-page"><SectionHeading eyebrow="FRESHNESS INSIGHTS" title="Food Prediction" action={<Link className="back-link" to="/"><Icon name="arrow" size={16} /> Back to overview</Link>} /><p className="page-subtitle">A helpful freshness outlook for your stored food.</p><Card className="prediction-card"><div className="prediction-main"><div className="robot-stage"><div className="robot-halo" /><Robot /><span className="robot-sparkle">✦</span></div><div className="speech-bubble"><span className="bubble-dot" /><strong>AI predicts the food is {status}!</strong><p>Based on the current sensor readings, your food appears to be in {status.toLowerCase()} condition.</p></div></div><div className="prediction-score-row"><div className="prediction-score"><FreshnessRing score={score} /><div><span>Freshness score</span><strong>{status === "Fresh" ? "Looking fresh!" : status}</strong></div></div><div className="confidence"><span>Prediction confidence</span><div className="confidence-track"><i style={{ width: `${score}%` }} /></div><strong>{score}%</strong></div></div></Card><div className="prediction-details"><Card className="prediction-detail"><span className="detail-icon green"><Icon name="check" /></span><div><span>Food status</span><strong><StatusPill status={status.toLowerCase().replace(" ", "-")}>{status}</StatusPill></strong><small>Based on available sensor readings</small></div></Card><Card className="prediction-detail"><span className="detail-icon peach"><Icon name="clock" /></span><div><span>Estimated usable time</span><strong>~2 days <small>6 hours</small></strong><small>Estimate may vary with storage conditions</small></div></Card></div><div className="prediction-note"><Icon name="sparkles" size={17} /><span><strong>About this prediction</strong><br />This freshness estimate is an informational guide based on available readings; it is not a trained ML model or a guarantee of food safety.</span></div></div>;
}

function IndicatorCheck() {
  return <div className="content-page"><SectionHeading eyebrow="NATURAL INDICATORS" title="Indicator Check" action={<Link className="back-link" to="/"><Icon name="arrow" size={16} /> Back to overview</Link>} /><p className="page-subtitle">Check that your natural colour indicators are working as expected.</p><div className="indicator-layout"><Card className="indicator-samples"><div className="sample-heading"><div><div className="eyebrow">COLOUR VALIDATION</div><h3>Natural indicator analysis</h3></div><span className="validated-label">DEMO · VISUAL CHECK</span></div><div className="sample-row"><div className="sample-swatch"><img src={cabbageImage} alt="Purple red cabbage pH indicator sample" /></div><div className="sample-info"><div className="sample-title"><strong>Red Cabbage</strong><span className="sample-check"><Icon name="check" size={13} /></span></div><span>pH Indicator</span><div className="colour-scale"><i /><i /><i /><i /><i /></div><small>Current colour: purple · example</small></div><Icon name="chevron" size={17} /></div><div className="sample-row"><div className="sample-swatch"><img src={turmericImage} alt="Yellow turmeric ammonia and VOC indicator sample" /></div><div className="sample-info"><div className="sample-title"><strong>Turmeric</strong><span className="sample-check"><Icon name="check" size={13} /></span></div><span>Ammonia / VOCs</span><div className="colour-scale turmeric-scale"><i /><i /><i /><i /><i /></div><small>Current colour: yellow · example</small></div><Icon name="chevron" size={17} /></div><div className="indicator-foot"><span><Icon name="clock" size={15} /> Example visual check · no camera connected</span><button className="outline-button" type="button" onClick={() => window.alert("This is an illustrative demo. No camera or indicator sensor is connected.")}>Run check</button></div></Card><div className="indicator-right"><Card className="indicator-result"><div className="result-check"><Icon name="check" size={24} /></div><span className="eyebrow">DEMO INDICATOR STATUS</span><h3>Indicator OK</h3><p>Colour is stable and valid.</p><span className="result-foot">Illustrative status only · no sensor connected.</span></Card><Card className="guidance-card"><div className="guidance-title"><span><Icon name="sparkles" size={17} /></span><strong>When to replace</strong></div><p>Replace an indicator if it fades, bleaches, or no longer responds as expected.</p><p>If indicator results disagree with sensor readings, treat the results with caution and check your setup.</p></Card></div></div></div>;
}

function Alerts() {
  const [speaking, setSpeaking] = useState(false);
  const speak = () => {
    if (!("speechSynthesis" in window)) return window.alert("Speech synthesis is not available in this browser.");
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance("Warning. This food is not safe to consume. Please dispose of it safely.");
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };
  useEffect(() => () => window.speechSynthesis?.cancel(), []);
  return <div className="content-page alert-page"><SectionHeading eyebrow="FOOD SAFETY NOTICE" title="Alerts & Voice Alert" action={<Link className="back-link" to="/"><Icon name="arrow" size={16} /> Back to overview</Link>} /><Card className="spoiled-alert"><div className="warning-icon"><Icon name="warning" size={27} /></div><div><span className="alert-overline">DEMO ALERT · EXAMPLE EVENT</span><h2>Food Spoiled!</h2><p>This food is not safe to consume.</p><small>Example only · not based on current sensor readings.</small></div><div className="alert-wave" aria-hidden="true">{Array.from({ length: 28 }, (_, i) => <i key={i} style={{ "--bar": `${12 + ((i * 13 + 19) % 38)}px` }} />)}</div></Card><div className="voice-layout"><Card className="voice-card"><div className="voice-copy"><div className="eyebrow">AUDIO NOTIFICATION</div><h3>Hear this alert</h3><p>Listen to a spoken safety reminder.</p></div><button className={`speaker-button ${speaking ? "speaking" : ""}`} type="button" onClick={speak} aria-label="Play voice alert"><Icon name="speaker" size={25} /></button><button className="primary-button voice-button" type="button" onClick={speak}>{speaking ? "Playing voice alert…" : "Play Voice Alert"}<span>▶</span></button></Card><Card className="last-alert"><div className="last-alert-icon"><Icon name="bell" /></div><div><div className="eyebrow">LAST ALERT</div><strong>Example food freshness warning</strong><span>Sample timestamp · Rice + Chicken</span></div><StatusPill status="spoiled">Spoiled</StatusPill></Card></div><div className="alert-caution"><Icon name="warning" size={17} /><span>When in doubt, throw it out. Follow local food-safety guidance.</span></div></div>;
}

function Advisory({ readings }) {
  const rows = [
    { name: "Temperature", value: `${readings.temperature}°C`, ref: "< 25°C", icon: "sun", state: "Above range" },
    { name: "Gas · VOC/NH₃", value: `${readings.gas} ppm`, ref: "< 10 ppm", icon: "activity", state: "Above range" },
    { name: "Humidity", value: `${readings.humidity}%`, ref: "< 65%", icon: "cloud", state: "Above range" },
  ];
  return <div className="content-page advisory-page"><SectionHeading eyebrow="A HELPFUL CROSS-CHECK" title="AI Advisory" action={<Link className="back-link" to="/"><Icon name="arrow" size={16} /> Back to overview</Link>} /><div className="advisory-layout"><div className="advisory-robot"><div className="advisory-speech"><span className="bubble-dot" /><strong>AI Second Opinion</strong><p>Let's compare the current conditions with general fresh-food references.</p></div><div className="robot-stage"><div className="robot-halo" /><Robot compact /></div></div><Card className="reference-card"><div className="reference-heading"><div><div className="eyebrow">CONDITION COMPARISON</div><h3>Reference Comparison</h3></div><span className="reference-chip"><span /> Reference guide</span></div><div className="reference-table"><div className="table-head"><span>MEASUREMENT</span><span>CURRENT</span><span>FRESH REFERENCE</span></div>{rows.map(row => <div className="table-row" key={row.name}><span className="reading-name"><i><Icon name={row.icon} size={15} /></i>{row.name}</span><strong>{row.value}</strong><span className="reference-value">{row.ref}<small className={row.state === "Within range" ? "range-ok" : "range-check"}>{row.state === "Within range" ? "In range" : "Check range"}</small></span></div>)}</div><div className="advisory-note"><span><Icon name="sparkles" size={16} /></span><p><strong>This is a cross-check, not the final decision.</strong><br />Reference values are general guidance. Food type, storage method, and handling all matter.</p></div></Card><div className="advisory-disclaimer">General reference values only. Always follow official food-safety advice.</div></div></div>;
}

const initialHistory = [
  { id: 1, food: "Rice + Curry", detail: "Lunch container", date: "Today", time: "10:24 AM", status: "Fresh", kind: "curry" },
  { id: 2, food: "Chicken", detail: "Lunch container", date: "Today", time: "8:10 AM", status: "Use Soon", kind: "chicken" },
  { id: 3, food: "Fish", detail: "Meal prep box", date: "Yesterday", time: "7:45 PM", status: "Spoiled", kind: "fish" },
  { id: 4, food: "Rice + Chicken", detail: "Lunch container", date: "Nov 23", time: "12:10 PM", status: "Fresh", kind: "bowl" },
];
function History({ history, addSession }) {
  const navigate = useNavigate();
  const location = useLocation();
  const isReports = location.pathname === "/reports";
  const createPdf = () => {
    const pdf = new jsPDF();
    pdf.setFillColor(36, 104, 66);
    pdf.rect(0, 0, 210, 36, "F");
    pdf.setTextColor(255, 255, 255);
    pdf.setFontSize(20);
    pdf.text("FoodMonitor", 18, 19);
    pdf.setFontSize(10);
    pdf.text("Food freshness monitoring report", 18, 28);
    pdf.setTextColor(38, 63, 47);
    pdf.setFontSize(15);
    pdf.text("Monitoring history", 18, 53);
    pdf.setFontSize(10);
    pdf.text(`Generated ${new Date().toLocaleString()}`, 18, 62);
    let y = 78;
    pdf.setTextColor(67, 94, 74);
    pdf.text("FOOD", 18, y); pdf.text("DATE / TIME", 100, y); pdf.text("STATUS", 160, y);
    y += 8;
    history.forEach(item => {
      if (y > 275) { pdf.addPage(); y = 25; }
      pdf.setTextColor(38, 63, 47);
      pdf.text(item.food, 18, y); pdf.text(`${item.date} · ${item.time}`, 100, y); pdf.text(item.status, 160, y);
      y += 12;
    });
    pdf.setFontSize(8);
    pdf.setTextColor(110, 125, 114);
    pdf.text("Sample history is illustrative and not actual device recordings.", 18, 282);
    pdf.text("Informational report. Not a substitute for food-safety guidance.", 18, 287);
    pdf.save("foodmonitor-report.pdf");
  };
  const addDemoSession = () => {
    const now = new Date();
    addSession({ id: Date.now(), food: "Rice + Chicken", detail: "Lunch container", date: "Today", time: now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }), status: "Fresh", kind: "bowl" });
  };
  return <div className="content-page history-page"><SectionHeading eyebrow="YOUR KITCHEN JOURNAL" title="History & Reports" action={<button className="primary-button generate-button" type="button" onClick={createPdf}><Icon name="download" size={17} /> Generate Report (PDF)</button>} /><div className="history-switch"><button className={!isReports ? "selected" : ""} onClick={() => navigate("/history")}>Food History <span>{history.length}</span></button><button className={isReports ? "selected" : ""} onClick={() => navigate("/reports")}>Reports</button></div>{isReports ? <Card className="reports-panel"><div className="reports-graphic"><Icon name="download" size={25} /></div><h3>Your food reports</h3><p>Create a downloadable PDF summary of your saved monitoring sessions.</p><button className="primary-button" type="button" onClick={createPdf}><Icon name="download" size={16} /> Generate Report (PDF)</button><div className="report-meta">Includes {history.length} example sessions · demo data</div></Card> : <><Card className="history-list"><div className="history-list-head"><div><div className="eyebrow">DEMO HISTORY · EXAMPLE ENTRIES</div><h3>Food monitoring history</h3></div><button className="new-check-button" onClick={addDemoSession}><Icon name="plus" size={16} /> Add demo check</button></div>{history.map(item => <HistoryRow key={item.id} item={item} />)}</Card><div className="history-disclaimer"><Icon name="warning" size={15} /> Example entries are demo data, not actual device recordings.</div></>}<div className="history-leaves"><LeafMark /><LeafMark small /><span>Good food deserves a little extra care.</span></div></div>;
}
function HistoryRow({ item }) {
  const image = item.kind === "curry" ? riceCurryImage : item.kind === "chicken" ? chickenImage : item.kind === "fish" ? fishImage : riceChickenImage;
  return <div className="history-row"><div className={`history-thumb thumb-${item.kind}`}><img src={image} alt="" /></div><div className="history-row-main"><strong>{item.food}</strong><span>{item.detail}</span></div><div className="history-date"><strong>{item.date}</strong><span>{item.time}</span></div><StatusPill status={item.status === "Spoiled" ? "spoiled" : item.status === "Use Soon" ? "soon" : "fresh"}>{item.status}</StatusPill><Icon name="chevron" size={17} /></div>;
}

function Profile({ user, logout }) {
  const displayName = getDisplayName(user);
  return <div className="content-page"><SectionHeading eyebrow="YOUR ACCOUNT" title="My profile" /><Card className="profile-card"><div className="profile-avatar">{displayName.charAt(0)}</div><h2>{displayName}</h2><p>{user}</p><div className="profile-divider" /><div className="profile-info"><span>Account type</span><strong>Home kitchen</strong></div><div className="profile-info"><span>Monitoring setup</span><strong>{firebaseConfigured ? "Firebase configured" : "Demo mode · no hardware connected"}</strong></div><button className="outline-button" onClick={logout}>Sign out</button></Card></div>;
}

function ProtectedRoutes({ user, readings, mode, error, history, addSession, logout }) {
  const score = getFreshnessScore(readings);
  return <AppShell><Routes><Route path="/" element={<Dashboard user={user} readings={readings} mode={mode} history={history} score={score} />} /><Route path="/monitor" element={<Monitor readings={readings} mode={mode} error={error} />} /><Route path="/prediction" element={<Prediction score={score} />} /><Route path="/indicator" element={<IndicatorCheck />} /><Route path="/alerts" element={<Alerts />} /><Route path="/advisory" element={<Advisory readings={readings} />} /><Route path="/history" element={<History history={history} addSession={addSession} />} /><Route path="/reports" element={<History history={history} addSession={addSession} />} /><Route path="/profile" element={<Profile user={user} logout={logout} />} /><Route path="*" element={<Navigate to="/" replace />} /></Routes></AppShell>;
}

export default function App() {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem("foodmonitor-user") || "null")?.email || ""; }
    catch { return ""; }
  });
  const [readings, setReadings] = useState(demoReadings);
  const [mode, setMode] = useState("demo");
  const [error, setError] = useState("");
  const [history, setHistory] = useState(() => {
    try { return JSON.parse(localStorage.getItem("foodmonitor-history")) || initialHistory; }
    catch { return initialHistory; }
  });
  useEffect(() => {
    if (!firebaseConfigured) return undefined;
    try {
      const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
      const database = getDatabase(app);
      const readingsRef = ref(database, import.meta.env.VITE_FIREBASE_SENSOR_PATH || "sensors");
      return onValue(readingsRef, snapshot => {
        const data = snapshot.val();
        if (!data || !["temperature", "humidity", "gas", "moisture", "weight"].every(key => Number.isFinite(Number(data[key])))) {
          setError("Firebase is connected, but sensor data is missing or invalid. Showing demo readings until valid data arrives.");
          setMode("demo");
          setReadings(demoReadings);
          return;
        }
        setError("");
        setMode("live");
        setReadings({ temperature: Number(data.temperature), humidity: Number(data.humidity), gas: Number(data.gas), moisture: Number(data.moisture), weight: Number(data.weight) });
      }, firebaseError => {
        setError(`Could not read Firebase sensor data: ${firebaseError.message}`);
        setMode("demo");
        setReadings(demoReadings);
      });
    } catch (firebaseError) {
      setError(`Firebase setup failed: ${firebaseError.message}`);
      return undefined;
    }
  }, []);
  const addSession = item => setHistory(previous => {
    const next = [item, ...previous];
    localStorage.setItem("foodmonitor-history", JSON.stringify(next));
    return next;
  });
  const login = email => setUser(email);
  const logout = () => { localStorage.removeItem("foodmonitor-user"); setUser(""); };
  const location = useLocation();
  if (!user && location.pathname !== "/login") return <Navigate to="/login" replace />;
  if (user && location.pathname === "/login") return <Navigate to="/" replace />;
  return <Routes><Route path="/login" element={<Login onLogin={login} />} /><Route path="*" element={<ProtectedRoutes user={user} readings={readings} mode={mode} error={error} history={history} addSession={addSession} logout={logout} />} /></Routes>;
}
