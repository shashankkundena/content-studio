import { useState, useRef, useCallback } from "react";

// ─────────────────────────────────────────────────────────────
// BRAND DATA
// ─────────────────────────────────────────────────────────────
const BRANDS = {
  sanskriti: {
    id: "sanskriti", name: "Sanskriti Education", logo: "✦",
    website: "https://sanskritieducation.obladicreatives.com",
    colors: { primary: "#1B4A8A", secondary: "#F5C518", accent: "#ffffff" },
    tone: "Warm, heartfelt, parent-friendly, trust-building, emotionally reassuring. Not corporate. Not exaggerated.",
    positioning: "Values-led education with 25+ years of academic excellence",
    audience: "Parents, students K–PG, educators",
    hashtags: "#SanskritiEducation #EachChildMatters #Sanskriti #CBSESchool #HyderabadSchool #JoyfulLearning",
    dos: "Use real stories, be warm, cite achievements naturally, focus on child wellbeing",
    donts: "Avoid corporate jargon, don't exaggerate results, avoid overly promotional tone",
    brandThemes: ["Each Child Matters","Tradition + Innovation","Joyful Purposeful Learning","Academic Excellence","Values-Led Education","Future Readiness","Kausalya Skill Development","25+ Years of Excellence","100% Board Success","Sanskriti Meals","Student Clubs","Safe Green Campus","Modern Labs","IIT-JEE / NEET Prep","50+ Vocational Courses","Incubation Center","Parent Trust"],
    categories: [
      { id: "school", name: "School", quota: 15, audience: "Parents of children Preschool–Grade X", goals: "Build trust, showcase holistic development, drive admissions", keyPoints: "CBSE, safety, values, confidence, meals, clubs, labs, campus, parent trust", formats: ["Single Image","Carousel","Reel","Story Set","Testimonial"], themes: ["Campus Life","Student Achievements","Parent Testimonials","Admissions","Festivals","Learning Moments","Sanskriti Meals","Student Clubs"] },
      { id: "junior", name: "Junior College", quota: 5, audience: "Students and parents considering XI/XII", goals: "Drive enrollment, showcase board prep, career direction", keyPoints: "IIT-JEE/NEET support, vocational courses, skill development, discipline", formats: ["Single Image","Carousel","Reel","Testimonial"], themes: ["Board Preparation","Career Guidance","IIT-JEE/NEET","Vocational Courses","Student Success Stories"] },
      { id: "degree", name: "Degree College", quota: 5, audience: "Students and parents evaluating undergraduate options", goals: "Drive enrollment, showcase career readiness and practical learning", keyPoints: "Career readiness, practical learning, campus life, faculty mentoring, employability, 50+ courses, incubation center", formats: ["Single Image","Carousel","Reel","Testimonial"], themes: ["Campus Life","Employability","Faculty Spotlight","Student Projects","Incubation Center","Industry Connections"] },
    ],
  },
};

// ─────────────────────────────────────────────────────────────
// CLAUDE API
// ─────────────────────────────────────────────────────────────
const callClaude = async (system, user, maxTokens = 1500) => {
  const res = await fetch("/api/claude", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ system, user, maxTokens }),
  });
  const d = await res.json();
  if (d.error) throw new Error(d.error);
  return d.text;
};

const parseJSON = (text) => {
  const clean = text.replace(/```json|```/g, "").trim();
  const start = clean.indexOf("[") !== -1 ? clean.indexOf("[") : clean.indexOf("{");
  const end = clean.lastIndexOf("]") !== -1 ? clean.lastIndexOf("]") + 1 : clean.lastIndexOf("}") + 1;
  return JSON.parse(clean.slice(start, end));
};

// ─────────────────────────────────────────────────────────────
// PDF TEXT EXTRACTION (client-side via text decoder)
// ─────────────────────────────────────────────────────────────
const extractTextFromPDF = async (file) => {
  try {
    const arrayBuffer = await file.arrayBuffer();
    const uint8 = new Uint8Array(arrayBuffer);
    let text = "";
    const decoder = new TextDecoder("latin1");
    const raw = decoder.decode(uint8);
    const streams = raw.match(/stream([\s\S]*?)endstream/g) || [];
    for (const s of streams) {
      const inner = s.replace(/^stream\r?\n/, "").replace(/\r?\nendstream$/, "");
      const readable = inner.replace(/[^\x20-\x7E\n\r\t]/g, " ").replace(/\s+/g, " ").trim();
      if (readable.length > 30) text += readable + "\n";
    }
    const btMatches = raw.match(/BT([\s\S]*?)ET/g) || [];
    for (const bt of btMatches) {
      const tjMatches = bt.match(/\(([^)]+)\)/g) || [];
      for (const tj of tjMatches) { const t = tj.slice(1, -1).replace(/\\[nrt]/g, " ").trim(); if (t.length > 2) text += t + " "; }
    }
    return text.trim().slice(0, 3000) || "[Could not extract text — PDF may be image-based. Add notes manually.]";
  } catch { return "[PDF text extraction failed. Add notes manually.]"; }
};

// ─────────────────────────────────────────────────────────────
// STYLES
// ─────────────────────────────────────────────────────────────
const C = {
  bg: "#07090f", panel: "#0c1018", card: "#101520", border: "#1a2438",
  borderHover: "#243352", blue: "#1B4A8A", blueLight: "#4a90d9",
  gold: "#F5C518", goldDim: "#a07d0a", text: "#d8dde8", textDim: "#5a6880",
  textMid: "#8a9ab0", green: "#22c55e", red: "#f87171", purple: "#a78bfa",
  orange: "#f97316",
};

const css = {
  card: { background: C.card, border: `1px solid ${C.border}`, borderRadius: 10 },
  input: { background: C.panel, border: `1px solid ${C.border}`, color: C.text, borderRadius: 6, padding: "8px 12px", fontSize: 12, fontFamily: "inherit", width: "100%", boxSizing: "border-box", outline: "none" },
  btn: (color = C.blue) => ({ background: color + "22", border: `1px solid ${color}55`, color, borderRadius: 6, padding: "7px 16px", cursor: "pointer", fontSize: 11, fontFamily: "inherit", transition: "all 0.15s" }),
  btnSolid: (color = C.blue) => ({ background: color, border: "none", color: "#fff", borderRadius: 6, padding: "8px 18px", cursor: "pointer", fontSize: 12, fontFamily: "inherit" }),
  tag: (color = C.blueLight) => ({ background: color + "18", border: `1px solid ${color}44`, color, borderRadius: 20, padding: "2px 10px", fontSize: 10 }),
  label: { fontSize: 9, color: C.textDim, letterSpacing: "0.12em", textTransform: "uppercase", marginBottom: 5, display: "block" },
};

// ─────────────────────────────────────────────────────────────
// SHARED ATOMS
// ─────────────────────────────────────────────────────────────
const Tag = ({ c = C.blueLight, children }) => <span style={css.tag(c)}>{children}</span>;
const Label = ({ children }) => <span style={css.label}>{children}</span>;
const Btn = ({ onClick, color, solid, disabled, children, style = {} }) => (
  <button onClick={onClick} disabled={disabled}
    style={{ ...(solid ? css.btnSolid(color) : css.btn(color)), opacity: disabled ? 0.4 : 1, ...style }}>
    {children}
  </button>
);
const Input = ({ label, value, onChange, placeholder, type = "text" }) => (
  <div style={{ marginBottom: 12 }}>
    {label && <Label>{label}</Label>}
    <input type={type} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder}
      style={css.input} />
  </div>
);
const Textarea = ({ label, value, onChange, placeholder, rows = 4 }) => (
  <div style={{ marginBottom: 12 }}>
    {label && <Label>{label}</Label>}
    <textarea value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} rows={rows}
      style={{ ...css.input, resize: "vertical" }} />
  </div>
);
const Select = ({ label, value, onChange, options }) => (
  <div style={{ marginBottom: 12 }}>
    {label && <Label>{label}</Label>}
    <select value={value} onChange={e => onChange(e.target.value)} style={{ ...css.input, cursor: "pointer" }}>
      {options.map(o => <option key={o.v ?? o} value={o.v ?? o}>{o.l ?? o}</option>)}
    </select>
  </div>
);
const Card = ({ title, children, style = {} }) => (
  <div style={{ ...css.card, padding: 18, ...style }}>
    {title && <div style={{ fontSize: 10, color: C.textDim, letterSpacing: "0.14em", textTransform: "uppercase", marginBottom: 14, paddingBottom: 10, borderBottom: `1px solid ${C.border}` }}>{title}</div>}
    {children}
  </div>
);
const Empty = ({ msg }) => (
  <div style={{ ...css.card, padding: "48px 24px", textAlign: "center", borderStyle: "dashed" }}>
    <div style={{ fontSize: 28, marginBottom: 12, opacity: 0.2 }}>✦</div>
    <div style={{ fontSize: 12, color: C.textDim, maxWidth: 320, margin: "0 auto", lineHeight: 1.7 }}>{msg}</div>
  </div>
);
const InfoRow = ({ label, value }) => (
  <div style={{ display: "flex", gap: 12, marginBottom: 8, alignItems: "flex-start" }}>
    <span style={{ fontSize: 10, color: C.textDim, minWidth: 110, flexShrink: 0, paddingTop: 1 }}>{label}</span>
    <span style={{ fontSize: 11, color: C.textMid, flex: 1, lineHeight: 1.5 }}>{value}</span>
  </div>
);

// ─────────────────────────────────────────────────────────────
// STATUS BADGE
// ─────────────────────────────────────────────────────────────
const STATUS_COLORS = { Idea: "#6366f1", Draft: "#f59e0b", "Brief Ready": "#3b82f6", "In Design": "#8b5cf6", "In Review": "#f97316", Approved: "#22c55e", Posted: "#059669" };
const StatusBadge = ({ s }) => <span style={css.tag(STATUS_COLORS[s] || C.blueLight)}>{s}</span>;

// ─────────────────────────────────────────────────────────────
// TOGGLE: SM vs AD
// ─────────────────────────────────────────────────────────────
const PostTypeToggle = ({ value, onChange }) => (
  <div style={{ display: "flex", background: C.panel, border: `1px solid ${C.border}`, borderRadius: 8, padding: 3, gap: 3 }}>
    {[{ v: "sm", l: "📱 Social Media Post" }, { v: "ad", l: "📣 Meta Ad" }].map(opt => (
      <button key={opt.v} onClick={() => onChange(opt.v)}
        style={{
          flex: 1, padding: "7px 14px", borderRadius: 6, border: "none", cursor: "pointer", fontSize: 11, fontFamily: "inherit", transition: "all 0.2s",
          background: value === opt.v ? (opt.v === "ad" ? C.gold : C.blue) : "transparent",
          color: value === opt.v ? (opt.v === "ad" ? "#000" : "#fff") : C.textDim,
          fontWeight: value === opt.v ? 700 : 400,
        }}>{opt.l}</button>
    ))}
  </div>
);

// ─────────────────────────────────────────────────────────────
// APP ROOT
// ─────────────────────────────────────────────────────────────
export default function App() {
  const [brandId, setBrandId] = useState("sanskriti");
  const [section, setSection] = useState("dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [globalPostType, setGlobalPostType] = useState("sm");

  // shared state
  const [contextItems, setContextItems] = useState([]);
  const [competitors, setCompetitors] = useState(BRANDS.sanskriti.competitors || []);
  const [ideas, setIdeas] = useState([]);
  const [posts, setPosts] = useState([]);
  const [activeIdea, setActiveIdea] = useState(null);

  // Meta Ad Library token
  const [metaToken, setMetaToken] = useState("");

  const brand = BRANDS[brandId];
  const totalQuota = brand.categories.reduce((s, c) => s + c.quota, 0);
  const now = new Date();
  const monthPosts = posts.filter(p => { const d = new Date(p.createdAt); return d.getMonth() === now.getMonth() && p.brand === brandId; });

  const NAV = [
    { id: "dashboard", icon: "▦", label: "Dashboard" },
    { id: "brand_setup", icon: "◈", label: "Brand Setup" },
    { id: "categories", icon: "⊞", label: "Categories" },
    { id: "context", icon: "⊟", label: "Context Library" },
    { id: "competitor", icon: "⊠", label: "Competitor Research" },
    { id: "ideas", icon: "✦", label: "Idea Engine" },
    { id: "generator", icon: "⚡", label: "Post Generator" },
    { id: "calendar", icon: "◫", label: "Calendar" },
    { id: "archive", icon: "⊡", label: "Archive" },
  ];

  const goTo = (s, idea = null) => { setSection(s); if (idea) setActiveIdea(idea); };

  return (
    <div style={{ display: "flex", height: "100vh", background: C.bg, fontFamily: "'Georgia', 'Times New Roman', serif", color: C.text, overflow: "hidden" }}>

      {/* ── SIDEBAR ── */}
      <aside style={{ width: sidebarOpen ? 236 : 56, transition: "width 0.25s ease", background: C.panel, borderRight: `1px solid ${C.border}`, display: "flex", flexDirection: "column", flexShrink: 0, overflow: "hidden" }}>

        {/* Logo */}
        <div style={{ padding: "18px 14px", borderBottom: `1px solid ${C.border}`, display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ width: 30, height: 30, borderRadius: 7, background: `linear-gradient(135deg, ${C.blue}, ${C.gold})`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, flexShrink: 0 }}>✦</div>
          {sidebarOpen && <div><div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.06em" }}>CONTENT STUDIO</div><div style={{ fontSize: 9, color: C.textDim, letterSpacing: "0.1em" }}>AI POWERED</div></div>}
          <button onClick={() => setSidebarOpen(p => !p)} style={{ marginLeft: "auto", background: "none", border: "none", color: C.textDim, cursor: "pointer", fontSize: 14, flexShrink: 0, padding: 0 }}>≡</button>
        </div>

        {/* Brand switcher */}
        <div style={{ padding: "10px 10px 6px" }}>
          {sidebarOpen && <Label>Active Brand</Label>}
          <select value={brandId} onChange={e => setBrandId(e.target.value)}
            style={{ ...css.input, padding: "6px 8px", fontSize: 11, cursor: "pointer" }}>
            {Object.values(BRANDS).map(b => <option key={b.id} value={b.id}>{b.logo} {sidebarOpen ? b.name : ""}</option>)}
          </select>
        </div>

        {/* Global SM/Ad toggle */}
        {sidebarOpen && (
          <div style={{ padding: "4px 10px 8px" }}>
            <PostTypeToggle value={globalPostType} onChange={setGlobalPostType} />
          </div>
        )}

        {/* Nav */}
        <nav style={{ flex: 1, overflowY: "auto", padding: "6px 0" }}>
          {NAV.map(n => (
            <button key={n.id} onClick={() => goTo(n.id)}
              style={{
                width: "100%", display: "flex", alignItems: "center", gap: 10, padding: "9px 14px",
                background: section === n.id ? C.blue + "22" : "transparent",
                borderLeft: `2px solid ${section === n.id ? C.blue : "transparent"}`,
                border: "none", borderLeftWidth: 2, borderLeftStyle: "solid",
                color: section === n.id ? C.blueLight : C.textDim,
                cursor: "pointer", fontSize: 11, textAlign: "left", transition: "all 0.15s",
              }}>
              <span style={{ fontSize: 13, flexShrink: 0 }}>{n.icon}</span>
              {sidebarOpen && <span>{n.label}</span>}
            </button>
          ))}
        </nav>

        {/* Quota strip */}
        {sidebarOpen && (
          <div style={{ margin: 10, padding: 12, background: C.bg, border: `1px solid ${C.border}`, borderRadius: 8 }}>
            <Label>Monthly Quota</Label>
            {brand.categories.map(c => {
              const n = monthPosts.filter(p => p.category === c.id).length;
              return (
                <div key={c.id} style={{ marginBottom: 6 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 3 }}>
                    <span style={{ fontSize: 9, color: C.textDim }}>{c.name}</span>
                    <span style={{ fontSize: 9, color: C.gold }}>{n}/{c.quota}</span>
                  </div>
                  <div style={{ height: 3, background: C.border, borderRadius: 2 }}>
                    <div style={{ width: `${Math.min((n / c.quota) * 100, 100)}%`, height: "100%", background: n >= c.quota ? C.green : C.blue, borderRadius: 2 }} />
                  </div>
                </div>
              );
            })}
            <div style={{ borderTop: `1px solid ${C.border}`, marginTop: 8, paddingTop: 8, display: "flex", justifyContent: "space-between" }}>
              <span style={{ fontSize: 9, color: C.blueLight }}>Total</span>
              <span style={{ fontSize: 9, color: C.blueLight, fontWeight: 700 }}>{monthPosts.length}/{totalQuota}</span>
            </div>
          </div>
        )}

        {/* Meta token setting */}
        {sidebarOpen && (
          <div style={{ margin: "0 10px 10px", padding: 10, background: C.bg, border: `1px solid ${C.border}`, borderRadius: 8 }}>
            <Label>Meta API Token</Label>
            <input type="password" value={metaToken} onChange={e => setMetaToken(e.target.value)}
              placeholder="Paste token here…"
              style={{ ...css.input, fontSize: 10, padding: "5px 8px" }} />
            <div style={{ fontSize: 9, color: C.textDim, marginTop: 4 }}>Used for Ad Library searches</div>
          </div>
        )}
      </aside>

      {/* ── MAIN ── */}
      <main style={{ flex: 1, overflow: "hidden", display: "flex", flexDirection: "column" }}>

        {/* Topbar */}
        <div style={{ height: 52, borderBottom: `1px solid ${C.border}`, background: C.panel, display: "flex", alignItems: "center", padding: "0 22px", gap: 14, flexShrink: 0 }}>
          <span style={{ fontSize: 12, color: C.blueLight, letterSpacing: "0.06em" }}>{NAV.find(n => n.id === section)?.label}</span>
          <div style={{ marginLeft: "auto", display: "flex", gap: 10, alignItems: "center" }}>
            <Tag c={C.gold}>{brand.logo} {brand.name}</Tag>
            <Tag c={globalPostType === "ad" ? C.gold : C.blueLight}>{globalPostType === "ad" ? "📣 Meta Ad Mode" : "📱 Social Media Mode"}</Tag>
            <span style={{ fontSize: 10, color: C.textDim }}>{monthPosts.length}/{totalQuota} this month</span>
          </div>
        </div>

        {/* Page */}
        <div style={{ flex: 1, overflowY: "auto", padding: 22 }}>
          {section === "dashboard"  && <Dashboard brand={brand} monthPosts={monthPosts} totalQuota={totalQuota} ideas={ideas} posts={posts} goTo={goTo} globalPostType={globalPostType} setGlobalPostType={setGlobalPostType} />}
          {section === "brand_setup" && <BrandSetup brand={brand} />}
          {section === "categories" && <Categories brand={brand} />}
          {section === "context"    && <ContextLibrary brand={brand} items={contextItems} setItems={setContextItems} globalPostType={globalPostType} />}
          {section === "competitor" && <CompetitorResearch brand={brand} competitors={competitors} setCompetitors={setCompetitors} metaToken={metaToken} />}
          {section === "ideas"      && <IdeaEngine brand={brand} ideas={ideas} setIdeas={setIdeas} goTo={goTo} globalPostType={globalPostType} setGlobalPostType={setGlobalPostType} />}
          {section === "generator"  && <PostGenerator brand={brand} ideas={ideas} activeIdea={activeIdea} setActiveIdea={setActiveIdea} contextItems={contextItems} posts={posts} setPosts={setPosts} globalPostType={globalPostType} setGlobalPostType={setGlobalPostType} />}
          {section === "calendar"   && <ContentCalendar brand={brand} posts={posts} setPosts={setPosts} />}
          {section === "archive"    && <Archive brand={brand} posts={posts} setPosts={setPosts} />}
        </div>
      </main>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// DASHBOARD
// ─────────────────────────────────────────────────────────────
function Dashboard({ brand, monthPosts, totalQuota, ideas, posts, goTo, globalPostType, setGlobalPostType }) {
  const drafts = posts.filter(p => p.brand === brand.id && p.status === "Draft").length;
  const approved = posts.filter(p => p.brand === brand.id && p.status === "Approved").length;
  const stat = (val, label, sub, c = C.blueLight) => (
    <div style={{ ...css.card, padding: "18px 20px", flex: 1, minWidth: 130 }}>
      <div style={{ fontSize: 26, fontWeight: 700, color: c }}>{val}</div>
      <div style={{ fontSize: 11, color: C.textMid, marginTop: 3 }}>{label}</div>
      {sub && <div style={{ fontSize: 9, color: C.textDim, marginTop: 2 }}>{sub}</div>}
    </div>
  );
  return (
    <div>
      <div style={{ marginBottom: 22 }}>
        <div style={{ fontSize: 20, color: C.text, letterSpacing: "-0.01em" }}>Welcome back. <span style={{ color: C.gold }}>{brand.name}</span> is active.</div>
        <div style={{ fontSize: 11, color: C.textDim, marginTop: 5 }}>{new Date().toLocaleString("default", { month: "long", year: "numeric" })} · {totalQuota - monthPosts.length} posts remaining this month</div>
      </div>

      {/* Mode toggle */}
      <div style={{ marginBottom: 20, maxWidth: 380 }}>
        <Label>Current Mode</Label>
        <PostTypeToggle value={globalPostType} onChange={setGlobalPostType} />
        <div style={{ fontSize: 10, color: C.textDim, marginTop: 6 }}>
          {globalPostType === "sm" ? "Social media mode: storytelling-first, community-driven, warm & engaging" : "Meta Ads mode: hook-first, CTA-heavy, conversion-optimised, objection-handling"}
        </div>
      </div>

      <div style={{ display: "flex", gap: 10, marginBottom: 20, flexWrap: "wrap" }}>
        {stat(totalQuota, "Monthly Target", "total posts", C.gold)}
        {stat(monthPosts.length, "Generated", `${totalQuota - monthPosts.length} remaining`)}
        {stat(ideas.length, "Ideas Banked", "across categories")}
        {stat(drafts, "Drafts", "awaiting review", C.orange)}
        {stat(approved, "Approved", "ready to post", C.green)}
      </div>

      <div style={{ fontSize: 10, color: C.textDim, letterSpacing: "0.12em", textTransform: "uppercase", marginBottom: 12 }}>Category Progress</div>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 24 }}>
        {brand.categories.map(c => {
          const n = monthPosts.filter(p => p.category === c.id).length;
          const pct = Math.min((n / c.quota) * 100, 100);
          return (
            <div key={c.id} style={{ ...css.card, padding: "16px 18px", flex: 1, minWidth: 160 }}>
              <div style={{ fontSize: 11, color: C.textMid, marginBottom: 10 }}>{c.name}</div>
              <div style={{ fontSize: 20, color: C.text }}>{n}<span style={{ fontSize: 11, color: C.textDim }}>/{c.quota}</span></div>
              <div style={{ height: 3, background: C.border, borderRadius: 2, marginTop: 10 }}>
                <div style={{ width: `${pct}%`, height: "100%", background: pct >= 100 ? C.green : C.blue, borderRadius: 2 }} />
              </div>
            </div>
          );
        })}
      </div>

      <div style={{ fontSize: 10, color: C.textDim, letterSpacing: "0.12em", textTransform: "uppercase", marginBottom: 12 }}>Quick Actions</div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        {[{ l: "⚡ Generate Ideas", s: "ideas", c: C.gold }, { l: "✍ Write a Post", s: "generator", c: C.blueLight }, { l: "📁 Upload Context", s: "context", c: C.purple }, { l: "🔍 Research Competitors", s: "competitor", c: C.green }, { l: "📅 View Calendar", s: "calendar", c: C.orange }].map(a => (
          <Btn key={a.s} onClick={() => goTo(a.s)} color={a.c}>{a.l}</Btn>
        ))}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// BRAND SETUP
// ─────────────────────────────────────────────────────────────
function BrandSetup({ brand }) {
  return (
    <div>
      <PageHdr title="Brand Setup" sub="Core brand identity, tone, and guidelines" />
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
        <Card title="Identity">
          <InfoRow label="Name" value={brand.name} />
          <InfoRow label="Website" value={brand.website} />
          <InfoRow label="Positioning" value={brand.positioning} />
          <InfoRow label="Audience" value={brand.audience} />
        </Card>
        <Card title="Brand Colors">
          <div style={{ display: "flex", gap: 10 }}>
            {Object.entries(brand.colors).map(([k, v]) => (
              <div key={k} style={{ textAlign: "center" }}>
                <div style={{ width: 40, height: 40, borderRadius: 7, background: v, border: `1px solid ${C.border}`, marginBottom: 4 }} />
                <div style={{ fontSize: 9, color: C.textDim }}>{k}</div>
                <div style={{ fontSize: 9, color: C.textDim, fontFamily: "monospace" }}>{v}</div>
              </div>
            ))}
          </div>
        </Card>
        <Card title="Tone of Voice">
          <p style={{ fontSize: 12, color: C.textMid, lineHeight: 1.7, margin: 0 }}>{brand.tone}</p>
        </Card>
        <Card title="Brand Themes">
          <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
            {brand.brandThemes.map(t => <Tag key={t} c={C.blueLight}>{t}</Tag>)}
          </div>
        </Card>
        <Card title="Do's">
          <p style={{ fontSize: 11, color: C.green, lineHeight: 1.7, margin: 0 }}>{brand.dos}</p>
        </Card>
        <Card title="Don'ts">
          <p style={{ fontSize: 11, color: C.red, lineHeight: 1.7, margin: 0 }}>{brand.donts}</p>
        </Card>
        <Card title="Hashtags" style={{ gridColumn: "span 2" }}>
          <p style={{ fontSize: 11, color: C.gold, fontFamily: "monospace", margin: 0 }}>{brand.hashtags}</p>
        </Card>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// CATEGORIES
// ─────────────────────────────────────────────────────────────
function Categories({ brand }) {
  const [sel, setSel] = useState(brand.categories[0].id);
  const cat = brand.categories.find(c => c.id === sel);
  return (
    <div>
      <PageHdr title="Category Memory" sub="Per-category strategy, quotas, and content configuration" />
      <div style={{ display: "flex", gap: 6, marginBottom: 18 }}>
        {brand.categories.map(c => (
          <button key={c.id} onClick={() => setSel(c.id)}
            style={{ ...css.btn(sel === c.id ? C.blue : C.textDim), background: sel === c.id ? C.blue : C.card, border: `1px solid ${sel === c.id ? C.blue : C.border}`, color: sel === c.id ? "#fff" : C.textDim }}>
            {c.name}
          </button>
        ))}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
        <Card title="Overview">
          <InfoRow label="Monthly Quota" value={`${cat.quota} posts`} />
          <InfoRow label="Audience" value={cat.audience} />
          <InfoRow label="Goals" value={cat.goals} />
        </Card>
        <Card title="Key Selling Points"><p style={{ fontSize: 11, color: C.textMid, lineHeight: 1.7, margin: 0 }}>{cat.keyPoints}</p></Card>
        <Card title="Preferred Formats"><div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>{cat.formats.map(f => <Tag key={f} c={C.gold}>{f}</Tag>)}</div></Card>
        <Card title="Content Themes"><div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>{cat.themes.map(t => <Tag key={t} c={C.blueLight}>{t}</Tag>)}</div></Card>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// CONTEXT LIBRARY
// ─────────────────────────────────────────────────────────────
function ContextLibrary({ brand, items, setItems, globalPostType }) {
  const [adding, setAdding] = useState(false);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ title: "", notes: "", category: "", postType: "both", type: "caption", tags: "" });
  const [pastedText, setPastedText] = useState("");
  const [extractedText, setExtractedText] = useState("");
  const [filePreview, setFilePreview] = useState(null);
  const [filterType, setFilterType] = useState("all");
  const fileRef = useRef();

  const handleFile = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setLoading(true);
    if (file.type === "application/pdf") {
      const text = await extractTextFromPDF(file);
      setExtractedText(text);
      setForm(f => ({ ...f, title: file.name.replace(".pdf", ""), type: "PDF" }));
      setFilePreview({ name: file.name, type: "pdf", size: (file.size / 1024).toFixed(1) + " KB" });
    } else if (file.type.startsWith("image/")) {
      const reader = new FileReader();
      reader.onload = (ev) => {
        setFilePreview({ name: file.name, type: "image", url: ev.target.result, size: (file.size / 1024).toFixed(1) + " KB" });
        setExtractedText("");
      };
      reader.readAsDataURL(file);
      setForm(f => ({ ...f, type: "Post Image", title: file.name }));
    } else {
      const text = await file.text();
      setExtractedText(text.slice(0, 3000));
      setForm(f => ({ ...f, type: "Text File", title: file.name }));
    }
    setLoading(false);
  };

  const save = () => {
    if (!form.title && !pastedText && !extractedText) return;
    setItems(prev => [{
      id: Date.now(), brand: brand.id, ...form,
      content: pastedText || extractedText,
      preview: filePreview,
      tags: form.tags.split(",").map(t => t.trim()).filter(Boolean),
      date: new Date().toLocaleDateString(),
    }, ...prev]);
    setForm({ title: "", notes: "", category: "", postType: "both", type: "caption", tags: "" });
    setPastedText(""); setExtractedText(""); setFilePreview(null);
    setAdding(false);
  };

  const filtered = items.filter(i => {
    if (i.brand !== brand.id) return false;
    if (filterType === "all") return true;
    if (filterType === "sm") return i.postType === "sm" || i.postType === "both";
    if (filterType === "ad") return i.postType === "ad" || i.postType === "both";
    return i.type === filterType;
  });

  const typeColors = { PDF: C.red, "Post Image": C.purple, caption: C.blueLight, testimonial: C.green, "Brand Guideline": C.gold, "Campaign Note": C.orange, "Text File": C.textMid };

  return (
    <div>
      <PageHdr title="Context Library" sub="Upload posts, PDFs, images, captions, and brand notes for AI to reference">
        <Btn onClick={() => setAdding(p => !p)} color={C.blue} solid>{adding ? "Cancel" : "+ Add Context"}</Btn>
      </PageHdr>

      {adding && (
        <Card title="Add Context Item" style={{ marginBottom: 18 }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12, marginBottom: 4 }}>
            <Input label="Title" value={form.title} onChange={v => setForm(f => ({ ...f, title: v }))} placeholder="e.g. Admissions Post Jan" />
            <Select label="Type" value={form.type} onChange={v => setForm(f => ({ ...f, type: v }))} options={["caption","carousel screenshot","PDF","brochure","testimonial","campaign note","offer detail","website screenshot","brand guideline","previous post"]} />
            <Select label="Category" value={form.category} onChange={v => setForm(f => ({ ...f, category: v }))} options={[{ v: "", l: "— All Categories —" }, ...brand.categories.map(c => ({ v: c.id, l: c.name }))]} />
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 12 }}>
            <Input label="Tags (comma-separated)" value={form.tags} onChange={v => setForm(f => ({ ...f, tags: v }))} placeholder="admissions, festival, testimonial…" />
            <div>
              <Label>Relevant For</Label>
              <PostTypeToggle value={form.postType === "both" ? "sm" : form.postType} onChange={v => setForm(f => ({ ...f, postType: v }))} />
              <button onClick={() => setForm(f => ({ ...f, postType: "both" }))} style={{ ...css.btn(C.textDim), fontSize: 9, padding: "3px 8px", marginTop: 4 }}>Both SM + Ads</button>
            </div>
          </div>

          {/* File upload zone */}
          <div
            onClick={() => fileRef.current.click()}
            style={{ border: `2px dashed ${C.border}`, borderRadius: 8, padding: "20px", textAlign: "center", cursor: "pointer", marginBottom: 12, transition: "border-color 0.2s" }}
            onDragOver={e => e.preventDefault()}
            onDrop={e => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) { fileRef.current.files = e.dataTransfer.files; handleFile({ target: { files: [f] } }); } }}>
            <input ref={fileRef} type="file" accept=".pdf,.png,.jpg,.jpeg,.webp,.txt,.csv" onChange={handleFile} style={{ display: "none" }} />
            {loading ? <div style={{ color: C.textDim, fontSize: 11 }}>Processing file…</div>
              : filePreview ? (
                <div>
                  {filePreview.type === "image" && <img src={filePreview.url} alt="" style={{ maxHeight: 120, maxWidth: "100%", borderRadius: 6, marginBottom: 6 }} />}
                  <div style={{ fontSize: 11, color: C.textMid }}>{filePreview.name} · {filePreview.size}</div>
                  {extractedText && <div style={{ fontSize: 10, color: C.textDim, marginTop: 4 }}>Text extracted ✓</div>}
                </div>
              ) : (
                <div>
                  <div style={{ fontSize: 22, marginBottom: 6, opacity: 0.3 }}>↑</div>
                  <div style={{ fontSize: 11, color: C.textDim }}>Click or drag to upload PDF, image, or text file</div>
                  <div style={{ fontSize: 9, color: C.textDim, marginTop: 3 }}>PDF text is auto-extracted · Images stored as reference</div>
                </div>
              )}
          </div>

          {/* Or paste text */}
          <Textarea label="Or paste text / caption directly" value={pastedText} onChange={setPastedText} placeholder="Paste a caption, testimonial, campaign note, or any reference text…" rows={4} />
          {extractedText && (
            <div style={{ background: C.bg, border: `1px solid ${C.border}`, borderRadius: 6, padding: 10, marginBottom: 12 }}>
              <Label>Extracted Text Preview</Label>
              <div style={{ fontSize: 10, color: C.textDim, lineHeight: 1.6, maxHeight: 80, overflow: "hidden" }}>{extractedText.slice(0, 300)}…</div>
            </div>
          )}
          <Textarea label="Notes (optional)" value={form.notes} onChange={v => setForm(f => ({ ...f, notes: v }))} placeholder="Any context, date, campaign, or usage notes…" rows={2} />
          <div style={{ display: "flex", gap: 8 }}>
            <Btn onClick={save} color={C.green} solid>Save to Library</Btn>
            <Btn onClick={() => setAdding(false)} color={C.textDim}>Cancel</Btn>
          </div>
        </Card>
      )}

      {/* Filter bar */}
      <div style={{ display: "flex", gap: 6, marginBottom: 16, flexWrap: "wrap" }}>
        {["all", "sm", "ad", "PDF", "caption", "Post Image", "testimonial"].map(f => (
          <button key={f} onClick={() => setFilterType(f)}
            style={{ ...css.btn(filterType === f ? C.blue : C.textDim), background: filterType === f ? C.blue : C.card, color: filterType === f ? "#fff" : C.textDim, border: `1px solid ${filterType === f ? C.blue : C.border}`, fontSize: 10, padding: "5px 12px" }}>
            {f === "all" ? `All (${items.filter(i => i.brand === brand.id).length})` : f}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? <Empty msg="No context items yet. Upload posts, PDFs, captions, or paste text to build your brand's knowledge base." /> : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 12 }}>
          {filtered.map(item => (
            <div key={item.id} style={{ ...css.card, padding: 14 }}>
              {item.preview?.type === "image" && <img src={item.preview.url} alt="" style={{ width: "100%", borderRadius: 6, marginBottom: 10, maxHeight: 120, objectFit: "cover" }} />}
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 6 }}>
                <span style={{ fontSize: 11, color: C.text, fontWeight: 600, flex: 1 }}>{item.title}</span>
                <Tag c={typeColors[item.type] || C.textMid}>{item.type}</Tag>
              </div>
              {item.content && <div style={{ fontSize: 10, color: C.textDim, lineHeight: 1.5, marginBottom: 6, maxHeight: 50, overflow: "hidden" }}>{item.content.slice(0, 120)}{item.content.length > 120 ? "…" : ""}</div>}
              {item.notes && <div style={{ fontSize: 10, color: C.textDim, fontStyle: "italic", marginBottom: 6 }}>{item.notes}</div>}
              <div style={{ display: "flex", flexWrap: "wrap", gap: 4, marginBottom: 6 }}>
                {item.tags?.map(t => <Tag key={t} c={C.textDim}>{t}</Tag>)}
                <Tag c={item.postType === "ad" ? C.gold : item.postType === "sm" ? C.blueLight : C.purple}>{item.postType === "both" ? "SM + Ads" : item.postType}</Tag>
              </div>
              <div style={{ fontSize: 9, color: C.textDim }}>{item.date} · {item.category ? brand.categories.find(c => c.id === item.category)?.name || item.category : "All categories"}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// COMPETITOR RESEARCH
// ─────────────────────────────────────────────────────────────
function CompetitorResearch({ brand, competitors, setCompetitors, metaToken }) {
  const [tab, setTab] = useState("saved");
  const [metaSearch, setMetaSearch] = useState("");
  const [metaResults, setMetaResults] = useState([]);
  const [metaLoading, setMetaLoading] = useState(false);
  const [metaError, setMetaError] = useState("");
  const [webSearch, setWebSearch] = useState("");
  const [webResults, setWebResults] = useState([]);
  const [webLoading, setWebLoading] = useState(false);
  const [webError, setWebError] = useState("");
  const [addForm, setAddForm] = useState({ name: "", platform: "Instagram", url: "", notes: "", location: "" });
  const [adding, setAdding] = useState(false);

  // Meta Ad Library search
  const searchMetaAds = async () => {
    if (!metaSearch.trim()) return;
    if (!metaToken.trim()) { setMetaError("Add your Meta API token in the sidebar settings first."); return; }
    setMetaLoading(true); setMetaError(""); setMetaResults([]);
    try {
      // Search Meta Ad Library API
      const url = `https://graph.facebook.com/v19.0/ads_archive?search_terms=${encodeURIComponent(metaSearch)}&ad_type=ALL&ad_reached_countries=IN&fields=id,ad_creative_body,ad_creative_link_title,ad_creative_link_description,ad_snapshot_url,page_name,currency,impressions,spend,ad_delivery_start_time&access_token=${metaToken}&limit=12`;
      const res = await fetch(url);
      const data = await res.json();
      if (data.error) throw new Error(data.error.message);
      setMetaResults(data.data || []);
      if ((data.data || []).length === 0) setMetaError("No ads found. Try a different brand or page name.");
    } catch (e) {
      setMetaError("Error: " + e.message + " · Make sure your token has ads_read permission.");
    }
    setMetaLoading(false);
  };

  const saveMetaAd = (ad) => {
    const exists = competitors.find(c => c.metaId === ad.id);
    if (exists) return;
    setCompetitors(prev => [{ id: Date.now(), name: ad.page_name, platform: "Meta Ads", metaId: ad.id, notes: ad.ad_creative_body || "", snapshotUrl: ad.ad_snapshot_url, type: "meta_ad", savedAt: new Date().toLocaleDateString() }, ...prev]);
  };

  // Web/Claude search for competitor content
  const searchWeb = async () => {
    if (!webSearch.trim()) return;
    setWebLoading(true); setWebError(""); setWebResults([]);
    try {
      const sys = `You are a competitor intelligence analyst. Given a search query about an education brand or competitor, return a JSON array of insights and publicly known information. Focus on social media strategy, content themes, messaging, and positioning. Return ONLY a valid JSON array of objects with: { "title", "summary", "contentThemes", "platform", "strength", "source" }. No markdown, no extra text.`;
      const user = `Find and summarize competitor intelligence for: "${webSearch}"
Brand context: ${brand.name} is an education brand in Hyderabad. We're looking for competitors and their social media/content strategies.
Return 5-8 insights as a JSON array.`;
      const text = await callClaude(sys, user, 1200);
      const parsed = parseJSON(text);
      setWebResults(parsed);
    } catch (e) {
      setWebError("Search failed. Try a more specific query like 'DPS Hyderabad Instagram strategy' or 'CBSE schools Hyderabad social media'.");
    }
    setWebLoading(false);
  };

  const saveWebResult = (r) => {
    setCompetitors(prev => [{ id: Date.now(), name: r.title, platform: r.platform || "Multiple", notes: r.summary, themes: r.contentThemes, strength: r.strength, source: r.source, type: "web_insight", savedAt: new Date().toLocaleDateString() }, ...prev]);
  };

  const saveManual = () => {
    if (!addForm.name) return;
    setCompetitors(prev => [{ id: Date.now(), ...addForm, type: "manual", savedAt: new Date().toLocaleDateString() }, ...prev]);
    setAddForm({ name: "", platform: "Instagram", url: "", notes: "", location: "" });
    setAdding(false);
  };

  const TABS = [{ id: "meta", l: "📣 Meta Ad Library" }, { id: "web", l: "🔍 Web Intelligence" }, { id: "saved", l: `⭐ Saved (${competitors.length})` }, { id: "manual", l: "+ Add Manually" }];

  return (
    <div>
      <PageHdr title="Competitor Research" sub="Pull Meta ads, search web intelligence, and build your competitor knowledge base" />

      <div style={{ display: "flex", gap: 4, marginBottom: 20 }}>
        {TABS.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)}
            style={{ ...css.btn(tab === t.id ? C.blue : C.textDim), background: tab === t.id ? C.blue : C.card, border: `1px solid ${tab === t.id ? C.blue : C.border}`, color: tab === t.id ? "#fff" : C.textDim, padding: "8px 16px" }}>
            {t.l}
          </button>
        ))}
      </div>

      {/* META AD LIBRARY */}
      {tab === "meta" && (
        <div>
          <Card title="Search Meta Ad Library" style={{ marginBottom: 16 }}>
            <div style={{ fontSize: 11, color: C.textDim, marginBottom: 12, lineHeight: 1.6 }}>
              Search the official Meta Ad Library for any brand's active ads. Returns real ads running on Facebook and Instagram.<br />
              <span style={{ color: C.gold }}>Requires your Meta App token with ads_read permission (paste in sidebar).</span>
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <input value={metaSearch} onChange={e => setMetaSearch(e.target.value)} onKeyDown={e => e.key === "Enter" && searchMetaAds()}
                placeholder="Search by brand name or page name (e.g. 'DPS Hyderabad')"
                style={{ ...css.input, flex: 1 }} />
              <Btn onClick={searchMetaAds} disabled={metaLoading} color={C.gold} solid>{metaLoading ? "Searching…" : "Search Ads"}</Btn>
            </div>
            {metaError && <div style={{ color: C.red, fontSize: 11, marginTop: 8 }}>{metaError}</div>}
            <div style={{ fontSize: 10, color: C.textDim, marginTop: 8 }}>
              📌 Developer note: <code style={{ background: C.bg, padding: "1px 4px", borderRadius: 3, fontSize: 9 }}>TODO: Add CORS proxy or backend route for production use. Direct browser calls may need a proxy server.</code>
            </div>
          </Card>

          {metaResults.length > 0 && (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: 12 }}>
              {metaResults.map(ad => (
                <div key={ad.id} style={{ ...css.card, padding: 14 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
                    <span style={{ fontSize: 11, color: C.text, fontWeight: 600 }}>{ad.page_name}</span>
                    <Tag c={C.gold}>Meta Ad</Tag>
                  </div>
                  {ad.ad_creative_link_title && <div style={{ fontSize: 11, color: C.blueLight, marginBottom: 6, fontWeight: 600 }}>{ad.ad_creative_link_title}</div>}
                  {ad.ad_creative_body && <div style={{ fontSize: 10, color: C.textMid, lineHeight: 1.6, marginBottom: 8, maxHeight: 80, overflow: "hidden" }}>{ad.ad_creative_body}</div>}
                  {ad.ad_creative_link_description && <div style={{ fontSize: 10, color: C.textDim, marginBottom: 8, fontStyle: "italic" }}>{ad.ad_creative_link_description}</div>}
                  <div style={{ display: "flex", gap: 8 }}>
                    {ad.ad_snapshot_url && <a href={ad.ad_snapshot_url} target="_blank" rel="noreferrer" style={{ ...css.btn(C.blueLight), fontSize: 10, textDecoration: "none" }}>View Ad ↗</a>}
                    <Btn onClick={() => saveMetaAd(ad)} color={C.green} style={{ fontSize: 10 }}>Save to Library</Btn>
                  </div>
                </div>
              ))}
            </div>
          )}
          {metaResults.length === 0 && !metaLoading && !metaError && (
            <Empty msg="Search for any brand or page name above to pull their active Meta ads. Works for any brand running ads in India." />
          )}
        </div>
      )}

      {/* WEB INTELLIGENCE */}
      {tab === "web" && (
        <div>
          <Card title="AI-Powered Competitor Intelligence" style={{ marginBottom: 16 }}>
            <div style={{ fontSize: 11, color: C.textDim, marginBottom: 12, lineHeight: 1.6 }}>
              Search for competitor content strategies, social media positioning, and content themes using Claude's knowledge and reasoning.
              Works best for named brands, schools, and education institutions.
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <input value={webSearch} onChange={e => setWebSearch(e.target.value)} onKeyDown={e => e.key === "Enter" && searchWeb()}
                placeholder="e.g. 'CBSE schools Hyderabad Instagram content strategy' or 'Oakridge School social media'"
                style={{ ...css.input, flex: 1 }} />
              <Btn onClick={searchWeb} disabled={webLoading} color={C.green} solid>{webLoading ? "Analysing…" : "Research"}</Btn>
            </div>
            {webError && <div style={{ color: C.red, fontSize: 11, marginTop: 8 }}>{webError}</div>}
          </Card>

          {webResults.length > 0 && (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: 12 }}>
              {webResults.map((r, i) => (
                <div key={i} style={{ ...css.card, padding: 14 }}>
                  <div style={{ fontSize: 11, color: C.text, fontWeight: 600, marginBottom: 6 }}>{r.title}</div>
                  <Tag c={C.purple}>{r.platform || "Multi-platform"}</Tag>
                  <p style={{ fontSize: 10, color: C.textMid, lineHeight: 1.6, margin: "8px 0" }}>{r.summary}</p>
                  {r.contentThemes && (
                    <div style={{ marginBottom: 8 }}>
                      <Label>Content Themes</Label>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
                        {(Array.isArray(r.contentThemes) ? r.contentThemes : [r.contentThemes]).map((t, j) => <Tag key={j} c={C.blueLight}>{t}</Tag>)}
                      </div>
                    </div>
                  )}
                  {r.strength && <div style={{ fontSize: 10, color: C.green, marginBottom: 8 }}>Strength: {r.strength}</div>}
                  <Btn onClick={() => saveWebResult(r)} color={C.green} style={{ fontSize: 10 }}>Save Intelligence</Btn>
                </div>
              ))}
            </div>
          )}
          {webResults.length === 0 && !webLoading && !webError && (
            <Empty msg="Search for competitors or education brands to get AI-generated intelligence on their content strategies and social media positioning." />
          )}
        </div>
      )}

      {/* SAVED */}
      {tab === "saved" && (
        <div>
          {competitors.length === 0 ? <Empty msg="No competitors saved yet. Use the Meta Ad Library or Web Intelligence tabs to find and save competitor insights." /> : (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 12 }}>
              {competitors.map(c => (
                <div key={c.id} style={{ ...css.card, padding: 14 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                    <span style={{ fontSize: 11, color: C.text, fontWeight: 600 }}>{c.name}</span>
                    <Tag c={c.type === "meta_ad" ? C.gold : c.type === "web_insight" ? C.purple : C.blueLight}>
                      {c.type === "meta_ad" ? "Meta Ad" : c.type === "web_insight" ? "Web Intel" : c.platform}
                    </Tag>
                  </div>
                  {c.notes && <p style={{ fontSize: 10, color: C.textMid, lineHeight: 1.5, marginBottom: 6 }}>{c.notes.slice(0, 150)}{c.notes.length > 150 ? "…" : ""}</p>}
                  {c.themes && <div style={{ display: "flex", flexWrap: "wrap", gap: 3, marginBottom: 6 }}>{(Array.isArray(c.themes) ? c.themes : [c.themes]).map((t, i) => <Tag key={i} c={C.blueLight}>{t}</Tag>)}</div>}
                  {c.snapshotUrl && <a href={c.snapshotUrl} target="_blank" rel="noreferrer" style={{ fontSize: 10, color: C.blueLight }}>View Ad ↗</a>}
                  <div style={{ fontSize: 9, color: C.textDim, marginTop: 6 }}>Saved {c.savedAt}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* MANUAL */}
      {tab === "manual" && (
        <Card title="Add Competitor Manually">
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <Input label="Competitor Name" value={addForm.name} onChange={v => setAddForm(f => ({ ...f, name: v }))} />
            <Select label="Platform" value={addForm.platform} onChange={v => setAddForm(f => ({ ...f, platform: v }))} options={["Instagram", "Facebook", "LinkedIn", "YouTube", "Website", "Multiple"]} />
            <Input label="URL / Profile Link" value={addForm.url} onChange={v => setAddForm(f => ({ ...f, url: v }))} placeholder="https://…" />
            <Input label="Location" value={addForm.location} onChange={v => setAddForm(f => ({ ...f, location: v }))} placeholder="e.g. Hyderabad" />
          </div>
          <Textarea label="Notes on their content strategy" value={addForm.notes} onChange={v => setAddForm(f => ({ ...f, notes: v }))} placeholder="What works for them? What themes do they use? How do they position themselves?" />
          <Btn onClick={saveManual} color={C.green} solid>Save Competitor</Btn>
        </Card>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// IDEA ENGINE
// ─────────────────────────────────────────────────────────────
function IdeaEngine({ brand, ideas, setIdeas, goTo, globalPostType, setGlobalPostType }) {
  const [cat, setCat] = useState(brand.categories[0].id);
  const [count, setCount] = useState(5);
  const [postType, setPostType] = useState(globalPostType);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [filterCat, setFilterCat] = useState("all");
  const [filterType, setFilterType] = useState("all");

  const catObj = brand.categories.find(c => c.id === cat);

  const generate = async () => {
    setLoading(true); setError("");
    try {
      const isAd = postType === "ad";
      const sys = `You are an expert social media content strategist and Meta ads specialist for Indian education brands. Generate creative, specific, actionable ${isAd ? "ad" : "social media post"} ideas. Return ONLY valid JSON — an array of idea objects. No markdown, no extra text.`;
      const user = `Generate ${count} fresh ${isAd ? "META AD" : "SOCIAL MEDIA POST"} ideas for ${brand.name} — ${catObj.name} category.

${isAd ? `AD-SPECIFIC REQUIREMENTS:
- Hook must stop the scroll in the first 3 seconds
- Must have clear value proposition
- Must have strong CTA
- Consider awareness, consideration, and conversion objectives
- Think about ad formats: single image, carousel, video` : `SM POST REQUIREMENTS:
- Prioritize storytelling and emotional connection
- Community-building and engagement-focused
- Organic reach and shareability
- Warm, non-promotional feel`}

Brand tone: ${brand.tone}
Category audience: ${catObj.audience}
Category goals: ${catObj.goals}
Key points: ${catObj.keyPoints}
Brand themes: ${brand.brandThemes.slice(0, 7).join(", ")}
Month: ${new Date().toLocaleString("default", { month: "long", year: "numeric" })}

Return a JSON array. Each object must have:
{
  "title": "idea title",
  "format": "Single Image|Carousel|Reel|Story Set|Testimonial",
  "hook": "the exact opening hook",
  "objective": "what this achieves",
  "captionAngle": "the caption approach",
  "visualDirection": "what the creative should look like",
  "whyItWorks": "one sentence",
  "priority": "high|medium|low",
  "postType": "${postType}"
}

Return ONLY a valid JSON array, nothing else.`;

      const text = await callClaude(sys, user, 1500);
      const parsed = parseJSON(text);
      setIdeas(prev => [...parsed.map(i => ({ ...i, id: Date.now() + Math.random(), category: cat, brand: brand.id, savedAt: new Date().toLocaleDateString() })), ...prev]);
    } catch (e) { setError("Generation failed. Check API connection: " + e.message); }
    setLoading(false);
  };

  const filtered = ideas.filter(i => {
    if (i.brand !== brand.id) return false;
    if (filterCat !== "all" && i.category !== filterCat) return false;
    if (filterType !== "all" && i.postType !== filterType) return false;
    return true;
  });

  const priColor = { high: C.orange, medium: C.blueLight, low: C.textDim };

  return (
    <div>
      <PageHdr title="Idea Engine" sub={`Generate AI-powered ${postType === "ad" ? "Meta Ad" : "social media"} ideas for your content calendar`} />

      <Card title="Generate Ideas" style={{ marginBottom: 18 }}>
        <div style={{ marginBottom: 14 }}>
          <Label>Content Type</Label>
          <PostTypeToggle value={postType} onChange={v => { setPostType(v); setGlobalPostType(v); }} />
          <div style={{ fontSize: 10, color: C.textDim, marginTop: 6 }}>
            {postType === "ad" ? "📣 Ad ideas: hook-first, conversion-focused, with clear value propositions and CTAs" : "📱 SM ideas: storytelling-first, emotional, community-building, organic-friendly"}
          </div>
        </div>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "flex-end" }}>
          <div style={{ flex: 2, minWidth: 200 }}>
            <Label>Category</Label>
            <div style={{ display: "flex", gap: 5 }}>
              {brand.categories.map(c => (
                <button key={c.id} onClick={() => setCat(c.id)}
                  style={{ flex: 1, ...css.btn(cat === c.id ? C.blue : C.textDim), background: cat === c.id ? C.blue : C.card, border: `1px solid ${cat === c.id ? C.blue : C.border}`, color: cat === c.id ? "#fff" : C.textDim, padding: "6px 0" }}>
                  {c.name}
                </button>
              ))}
            </div>
          </div>
          <div>
            <Label>How Many</Label>
            <select value={count} onChange={e => setCount(Number(e.target.value))} style={{ ...css.input, width: 100 }}>
              {[3, 5, 8, 10].map(n => <option key={n} value={n}>{n} ideas</option>)}
            </select>
          </div>
          <Btn onClick={generate} disabled={loading} color={postType === "ad" ? C.gold : C.blue} solid style={{ padding: "9px 22px" }}>
            {loading ? "Generating…" : `⚡ Generate ${postType === "ad" ? "Ad" : "Post"} Ideas`}
          </Btn>
        </div>
        {error && <div style={{ color: C.red, fontSize: 11, marginTop: 10 }}>{error}</div>}
      </Card>

      {/* Filters */}
      <div style={{ display: "flex", gap: 6, marginBottom: 16, flexWrap: "wrap" }}>
        <button onClick={() => setFilterCat("all")} style={{ ...css.btn(filterCat === "all" ? C.blue : C.textDim), background: filterCat === "all" ? C.blue : "transparent", border: `1px solid ${filterCat === "all" ? C.blue : C.border}`, color: filterCat === "all" ? "#fff" : C.textDim, fontSize: 10 }}>All Categories</button>
        {brand.categories.map(c => (
          <button key={c.id} onClick={() => setFilterCat(c.id)} style={{ ...css.btn(filterCat === c.id ? C.blue : C.textDim), background: filterCat === c.id ? C.blue : "transparent", border: `1px solid ${filterCat === c.id ? C.blue : C.border}`, color: filterCat === c.id ? "#fff" : C.textDim, fontSize: 10 }}>{c.name}</button>
        ))}
        <div style={{ width: 1, background: C.border, alignSelf: "stretch" }} />
        {["all", "sm", "ad"].map(t => (
          <button key={t} onClick={() => setFilterType(t)} style={{ ...css.btn(filterType === t ? (t === "ad" ? C.gold : C.blue) : C.textDim), background: filterType === t ? (t === "ad" ? C.gold + "22" : C.blue) : "transparent", border: `1px solid ${filterType === t ? (t === "ad" ? C.gold : C.blue) : C.border}`, color: filterType === t ? (t === "ad" ? C.gold : "#fff") : C.textDim, fontSize: 10 }}>
            {t === "all" ? "All Types" : t === "ad" ? "📣 Ads" : "📱 SM"}
          </button>
        ))}
        <span style={{ fontSize: 10, color: C.textDim, alignSelf: "center", marginLeft: 4 }}>{filtered.length} ideas</span>
      </div>

      {filtered.length === 0 ? <Empty msg="No ideas yet. Select a category and click Generate above." /> : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: 12 }}>
          {filtered.map(idea => (
            <div key={idea.id} style={{ ...css.card, padding: 16 }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 8, marginBottom: 8 }}>
                <div style={{ fontSize: 12, color: C.text, fontWeight: 600, flex: 1, lineHeight: 1.4 }}>{idea.title}</div>
                <Tag c={priColor[idea.priority] || C.textDim}>{idea.priority}</Tag>
              </div>
              <div style={{ display: "flex", gap: 4, flexWrap: "wrap", marginBottom: 10 }}>
                <Tag c={C.gold}>{idea.format}</Tag>
                <Tag c={idea.postType === "ad" ? C.gold : C.blueLight}>{idea.postType === "ad" ? "📣 Ad" : "📱 SM"}</Tag>
                <Tag c={C.textDim}>{brand.categories.find(c => c.id === idea.category)?.name}</Tag>
              </div>
              <div style={{ marginBottom: 5 }}><span style={{ fontSize: 9, color: C.textDim }}>HOOK — </span><span style={{ fontSize: 10, color: C.blueLight, fontStyle: "italic" }}>{idea.hook}</span></div>
              <div style={{ marginBottom: 5 }}><span style={{ fontSize: 9, color: C.textDim }}>OBJECTIVE — </span><span style={{ fontSize: 10, color: C.textMid }}>{idea.objective}</span></div>
              <div style={{ fontSize: 10, color: C.textDim, marginBottom: 12, lineHeight: 1.5 }}>{idea.whyItWorks}</div>
              <button onClick={() => goTo("generator", idea)}
                style={{ width: "100%", ...css.btn(idea.postType === "ad" ? C.gold : C.blue), background: idea.postType === "ad" ? C.gold + "15" : C.blue + "18", padding: "8px", textAlign: "center", fontSize: 11 }}>
                {idea.postType === "ad" ? "📣 Write Meta Ad →" : "✍ Write Post →"}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// POST GENERATOR
// ─────────────────────────────────────────────────────────────
function PostGenerator({ brand, ideas, activeIdea, setActiveIdea, contextItems, posts, setPosts, globalPostType, setGlobalPostType }) {
  const [selCat, setSelCat] = useState(brand.categories[0].id);
  const [selIdea, setSelIdea] = useState(activeIdea);
  const [postType, setPostType] = useState(activeIdea?.postType || globalPostType);
  const [format, setFormat] = useState(activeIdea?.format || "Carousel");
  const [yourInput, setYourInput] = useState("");
  const [audience, setAudience] = useState("");
  const [keyMessage, setKeyMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [output, setOutput] = useState(null);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [copied, setCopied] = useState(false);

  const catObj = brand.categories.find(c => c.id === selCat);
  const relevantContext = contextItems.filter(i => {
    if (i.brand !== brand.id) return false;
    if (i.category && i.category !== selCat) return false;
    if (postType === "ad" && i.postType === "sm") return false;
    if (postType === "sm" && i.postType === "ad") return false;
    return true;
  }).slice(0, 4);

  const generate = async () => {
    setLoading(true); setError(""); setOutput(null); setSaved(false);
    try {
      const isAd = postType === "ad";
      const sys = `You are a senior ${isAd ? "performance marketing copywriter" : "social media copywriter"} for Indian education brands. ${isAd ? "Write conversion-focused Meta ad copy with strong hooks, clear value propositions, and compelling CTAs. Ad copy should be tight, punchy, and designed to stop the scroll." : "Write warm, storytelling-first social media copy that builds community and trust."} Return ONLY valid JSON. No markdown, no extra text.`;

      const contextSummary = relevantContext.length > 0
        ? `\nRelevant brand context:\n${relevantContext.map(i => `- [${i.type}] ${i.title}: ${(i.content || "").slice(0, 200)}`).join("\n")}`
        : "";

      const yourInputSection = yourInput.trim()
        ? `\nTeam's input / ideas:\n${yourInput}`
        : "";

      const user = `Write a complete ${isAd ? "META AD" : "SOCIAL MEDIA POST"} for ${brand.name} — ${catObj.name} category.

${selIdea ? `Idea to develop:
Title: ${selIdea.title}
Hook: ${selIdea.hook}
Format: ${selIdea.format}
Objective: ${selIdea.objective}
Caption angle: ${selIdea.captionAngle}
Visual direction: ${selIdea.visualDirection}` : `Format: ${format}
Key message: ${keyMessage || catObj.goals}`}

${yourInputSection}
Target audience: ${audience || catObj.audience}
Brand tone: ${brand.tone}
Key brand themes: ${brand.brandThemes.slice(0, 6).join(", ")}
Brand hashtags: ${brand.hashtags}
${contextSummary}

${isAd ? `AD COPY REQUIREMENTS:
- Write 3 headline variations (max 40 chars each)
- Write 3 primary text variations (different hooks/angles)
- Each variation should target a different emotion: aspiration, fear of missing out, social proof
- Include a strong CTA for each
- Write carousel slide copy if carousel format
- Include a description for link preview
- Note: this is PAID media, so copy should be tighter and more direct than organic posts` : `SM POST REQUIREMENTS:
- Write a warm, engaging caption with emojis
- Include clear line breaks for readability
- End with a soft CTA
- Write carousel slides if carousel format
- Write reel script if reel format`}

Return JSON with:
{
  "objective": "post/ad goal",
  ${isAd ? `
  "headlines": ["headline1", "headline2", "headline3"],
  "primaryTexts": [
    {"angle": "aspiration", "copy": "full ad copy"},
    {"angle": "social proof", "copy": "full ad copy"},
    {"angle": "urgency", "copy": "full ad copy"}
  ],
  "linkDescription": "link preview description",
  "caption": "main caption (use primary text option 1 as default)",
  ` : `"caption": "full caption with emojis and line breaks",`}
  "onImageText": "short text for creative (max 8 words)",
  "carouselSlides": [{"slide": 1, "headline": "...", "body": "..."}],
  "reelScript": "script with [VISUAL] and [VO] markers if reel",
  "visualDirection": "detailed brief for designer",
  "aiImagePrompt": "prompt for AI image generation",
  "cta": "primary call to action",
  "hashtags": "relevant hashtags",
  "alternateHooks": ["hook2", "hook3"],
  "designerNotes": "specific notes for the designer"
}`;

      const text = await callClaude(sys, user, 1800);
      const parsed = parseJSON(text);
      setOutput(parsed);
    } catch (e) { setError("Generation failed: " + e.message); }
    setLoading(false);
  };

  const savePost = () => {
    const post = {
      id: Date.now(), brand: brand.id, category: selCat, format: selIdea?.format || format,
      postType, idea: selIdea?.title || keyMessage || "Custom Post",
      ...output, status: "Draft", createdAt: new Date().toISOString(),
      yourInput, audience,
    };
    setPosts(prev => [post, ...prev]);
    setSaved(true);
  };

  const copyText = (t) => { navigator.clipboard.writeText(t); setCopied(true); setTimeout(() => setCopied(false), 2000); };

  const isAd = postType === "ad";

  return (
    <div>
      <PageHdr title="Post Generator" sub="Generate complete copy and designer briefs for social media or Meta ads" />

      <div style={{ display: "grid", gridTemplateColumns: "320px 1fr", gap: 18, alignItems: "start" }}>

        {/* ─── LEFT PANEL ─── */}
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <Card title="Content Type">
            <PostTypeToggle value={postType} onChange={v => { setPostType(v); setGlobalPostType(v); }} />
            <div style={{ fontSize: 10, color: C.textDim, marginTop: 8, lineHeight: 1.6 }}>
              {isAd ? "📣 Produces 3 ad copy variations, headline sets, and conversion-focused briefs" : "📱 Produces warm storytelling copy, carousel slides, and reel scripts"}
            </div>
          </Card>

          <Card title="Category">
            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              {brand.categories.map(c => (
                <button key={c.id} onClick={() => setSelCat(c.id)}
                  style={{ textAlign: "left", ...css.btn(selCat === c.id ? C.blue : C.textDim), background: selCat === c.id ? C.blue : C.card, border: `1px solid ${selCat === c.id ? C.blue : C.border}`, color: selCat === c.id ? "#fff" : C.textDim }}>
                  {c.name} <span style={{ fontSize: 9, opacity: 0.6 }}>({c.quota}/mo)</span>
                </button>
              ))}
            </div>
          </Card>

          {selIdea ? (
            <Card title="Selected Idea">
              <div style={{ background: isAd ? C.gold + "11" : C.blue + "11", border: `1px solid ${isAd ? C.gold : C.blue}33`, borderRadius: 7, padding: 10, marginBottom: 8 }}>
                <div style={{ fontSize: 11, color: isAd ? C.gold : C.blueLight, fontWeight: 600, marginBottom: 4 }}>{selIdea.title}</div>
                <div style={{ fontSize: 10, color: C.textDim }}>{selIdea.format} · {selIdea.postType === "ad" ? "📣 Ad" : "📱 SM"}</div>
              </div>
              <button onClick={() => { setSelIdea(null); setActiveIdea(null); }} style={{ background: "none", border: "none", color: C.red, fontSize: 10, cursor: "pointer", padding: 0 }}>× Clear idea</button>
            </Card>
          ) : (
            <Card title="Or Select from Ideas">
              <Select label="Format" value={format} onChange={setFormat} options={["Single Image", "Carousel", "Reel", "Story Set", "Testimonial"]} />
              <Input label="Key Message / Brief" value={keyMessage} onChange={setKeyMessage} placeholder="What's the main message?" />
              {ideas.filter(i => i.category === selCat && i.brand === brand.id).length > 0 && (
                <div>
                  <Label>Recent Ideas</Label>
                  <div style={{ maxHeight: 130, overflowY: "auto" }}>
                    {ideas.filter(i => i.category === selCat && i.brand === brand.id).slice(0, 6).map(idea => (
                      <button key={idea.id} onClick={() => { setSelIdea(idea); setPostType(idea.postType); setFormat(idea.format); }}
                        style={{ display: "block", width: "100%", textAlign: "left", background: "none", border: "none", color: C.textDim, padding: "5px 0", cursor: "pointer", fontSize: 10, borderBottom: `1px solid ${C.border}` }}>
                        <span style={{ color: idea.postType === "ad" ? C.gold : C.blueLight }}>{idea.postType === "ad" ? "📣" : "📱"}</span> {idea.title}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </Card>
          )}

          {/* ─── YOUR INPUT (optional) ─── */}
          <Card title="Your Input (Optional)">
            <div style={{ fontSize: 10, color: C.textDim, marginBottom: 8, lineHeight: 1.6 }}>
              Add your own ideas, angles, specific details, or directions. AI will incorporate these into the output.
            </div>
            <Textarea value={yourInput} onChange={setYourInput} placeholder={"e.g. 'Focus on the new science lab opening in March' or 'Mention Kausalya program scholarship deadline is 15th' or 'We want to highlight a student named Arjun who got into IIT'…"} rows={5} />
            <Input label="Target Audience Override" value={audience} onChange={setAudience} placeholder="Leave blank to use category default" />
            {relevantContext.length > 0 && (
              <div>
                <Label>Context Being Used ({relevantContext.length} items)</Label>
                <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                  {relevantContext.map(i => <div key={i.id} style={{ fontSize: 9, color: C.textDim, background: C.bg, padding: "4px 8px", borderRadius: 4 }}>✓ {i.title}</div>)}
                </div>
              </div>
            )}
          </Card>

          <Btn onClick={generate} disabled={loading} color={isAd ? C.gold : C.blue} solid style={{ padding: "11px", fontSize: 13, width: "100%" }}>
            {loading ? "Writing…" : isAd ? "⚡ Generate Meta Ad" : "⚡ Generate Post"}
          </Btn>
          {error && <div style={{ color: C.red, fontSize: 11, padding: "8px 0", lineHeight: 1.5 }}>{error}</div>}
        </div>

        {/* ─── RIGHT: OUTPUT ─── */}
        <div>
          {!output && !loading && (
            <div style={{ ...css.card, padding: "60px 30px", textAlign: "center", borderStyle: "dashed" }}>
              <div style={{ fontSize: 36, marginBottom: 14, opacity: 0.15 }}>✦</div>
              <div style={{ fontSize: 13, color: C.textDim }}>Configure your post on the left and click Generate</div>
              <div style={{ fontSize: 11, color: C.textDim, marginTop: 6 }}>Don't forget to add your own ideas in the input box — the more context, the better the output</div>
            </div>
          )}
          {loading && (
            <div style={{ ...css.card, padding: "60px 30px", textAlign: "center" }}>
              <div style={{ fontSize: 13, color: C.blueLight }}>Writing your {isAd ? "Meta ad" : "post"}…</div>
              <div style={{ fontSize: 10, color: C.textDim, marginTop: 6 }}>Analysing brand context and generating copy</div>
            </div>
          )}

          {output && (
            <div>
              {/* Action bar */}
              <div style={{ display: "flex", gap: 8, marginBottom: 14, flexWrap: "wrap" }}>
                <Btn onClick={() => copyText(output.caption)} color={C.gold}>{copied ? "Copied!" : "Copy Caption"}</Btn>
                <Btn onClick={savePost} color={C.green} solid>{saved ? "✓ Saved!" : "Save to Archive"}</Btn>
                {saved && <Tag c={C.green}>Saved as Draft</Tag>}
              </div>

              {/* AD VARIATIONS */}
              {isAd && output.headlines && (
                <Card title="Ad Headlines (3 Variations)" style={{ marginBottom: 12 }}>
                  {output.headlines.map((h, i) => (
                    <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 0", borderBottom: `1px solid ${C.border}` }}>
                      <span style={{ fontSize: 13, color: C.gold, fontWeight: 600 }}>{h}</span>
                      <button onClick={() => copyText(h)} style={{ ...css.btn(C.textDim), fontSize: 9, padding: "2px 8px" }}>copy</button>
                    </div>
                  ))}
                </Card>
              )}

              {isAd && output.primaryTexts && (
                <div style={{ marginBottom: 12 }}>
                  <div style={{ fontSize: 10, color: C.textDim, letterSpacing: "0.12em", textTransform: "uppercase", marginBottom: 8 }}>Ad Copy Variations</div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                    {output.primaryTexts.map((p, i) => (
                      <Card key={i}>
                        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
                          <Tag c={i === 0 ? C.orange : i === 1 ? C.green : C.purple}>{p.angle}</Tag>
                          <button onClick={() => copyText(p.copy)} style={{ ...css.btn(C.textDim), fontSize: 9, padding: "2px 8px" }}>copy</button>
                        </div>
                        <pre style={{ fontSize: 11, color: C.textMid, lineHeight: 1.7, whiteSpace: "pre-wrap", fontFamily: "inherit", margin: 0 }}>{p.copy}</pre>
                      </Card>
                    ))}
                  </div>
                </div>
              )}

              {/* SM CAPTION */}
              {!isAd && output.caption && (
                <Card title="Caption" style={{ marginBottom: 12 }}>
                  <pre style={{ fontSize: 12, color: C.textMid, lineHeight: 1.8, whiteSpace: "pre-wrap", fontFamily: "inherit", margin: 0 }}>{output.caption}</pre>
                </Card>
              )}

              {/* On-image text + CTA */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 12 }}>
                <Card title="On-Image Text">
                  <div style={{ fontSize: 15, color: C.gold, fontWeight: 700, lineHeight: 1.3 }}>{output.onImageText}</div>
                </Card>
                <Card title="CTA">
                  <div style={{ fontSize: 12, color: C.green, fontWeight: 600 }}>{output.cta}</div>
                  {isAd && output.linkDescription && <div style={{ fontSize: 10, color: C.textDim, marginTop: 6 }}>Link description: {output.linkDescription}</div>}
                </Card>
              </div>

              {/* Carousel */}
              {output.carouselSlides?.length > 0 && (
                <Card title={`Carousel — ${output.carouselSlides.length} Slides`} style={{ marginBottom: 12 }}>
                  {output.carouselSlides.map(s => (
                    <div key={s.slide} style={{ padding: "10px 0", borderBottom: `1px solid ${C.border}` }}>
                      <div style={{ fontSize: 9, color: C.textDim, marginBottom: 4, letterSpacing: "0.1em" }}>SLIDE {s.slide}</div>
                      <div style={{ fontSize: 12, color: C.text, fontWeight: 600 }}>{s.headline}</div>
                      <div style={{ fontSize: 11, color: C.textMid, marginTop: 4 }}>{s.body}</div>
                    </div>
                  ))}
                </Card>
              )}

              {/* Reel script */}
              {output.reelScript && (
                <Card title="Reel Script" style={{ marginBottom: 12 }}>
                  <pre style={{ fontSize: 11, color: C.textMid, lineHeight: 1.7, whiteSpace: "pre-wrap", fontFamily: "inherit", margin: 0 }}>{output.reelScript}</pre>
                </Card>
              )}

              {/* Visual + AI prompt */}
              <Card title="Designer Brief & Visual Direction" style={{ marginBottom: 12 }}>
                <div style={{ fontSize: 11, color: C.textMid, lineHeight: 1.7, marginBottom: 10 }}>{output.visualDirection}</div>
                {output.designerNotes && <div style={{ fontSize: 10, color: C.textDim, fontStyle: "italic", padding: "8px", background: C.bg, borderRadius: 6 }}>Designer notes: {output.designerNotes}</div>}
              </Card>

              <Card title="AI Image Prompt" style={{ marginBottom: 12 }}>
                <div style={{ fontSize: 10, color: C.purple, lineHeight: 1.6, fontFamily: "monospace", background: C.bg, padding: 10, borderRadius: 6 }}>{output.aiImagePrompt}</div>
                <button onClick={() => copyText(output.aiImagePrompt)} style={{ ...css.btn(C.purple), marginTop: 8, fontSize: 9 }}>Copy Prompt</button>
              </Card>

              {output.alternateHooks?.length > 0 && (
                <Card title="Alternate Hooks">
                  {output.alternateHooks.map((h, i) => (
                    <div key={i} style={{ fontSize: 11, color: C.blueLight, borderBottom: `1px solid ${C.border}`, padding: "7px 0", fontStyle: "italic" }}>"{h}"</div>
                  ))}
                </Card>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// CONTENT CALENDAR
// ─────────────────────────────────────────────────────────────
function ContentCalendar({ brand, posts, setPosts }) {
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth());
  const [year, setYear] = useState(now.getFullYear());
  const [selected, setSelected] = useState(null);

  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDay = new Date(year, month, 1).getDay();
  const monthName = new Date(year, month).toLocaleString("default", { month: "long" });

  const monthPosts = posts.filter(p => {
    const d = new Date(p.createdAt);
    return d.getMonth() === month && d.getFullYear() === year && p.brand === brand.id;
  });

  const dayPosts = (day) => monthPosts.filter(p => new Date(p.createdAt).getDate() === day);

  const nav = (dir) => {
    const d = new Date(year, month + dir);
    setMonth(d.getMonth()); setYear(d.getFullYear()); setSelected(null);
  };

  const selPost = selected ? posts.find(p => p.id === selected) : null;

  return (
    <div>
      <PageHdr title="Content Calendar" sub={`${monthName} ${year} · ${monthPosts.length}/${brand.categories.reduce((s, c) => s + c.quota, 0)} posts`}>
        <div style={{ display: "flex", gap: 6 }}>
          <Btn onClick={() => nav(-1)} color={C.textDim}>← Prev</Btn>
          <Btn onClick={() => { setMonth(now.getMonth()); setYear(now.getFullYear()); }} color={C.blueLight}>Today</Btn>
          <Btn onClick={() => nav(1)} color={C.textDim}>Next →</Btn>
        </div>
      </PageHdr>

      <div style={{ display: "grid", gridTemplateColumns: selPost ? "1fr 300px" : "1fr", gap: 16, alignItems: "start" }}>
        <div>
          <div style={{ ...css.card, overflow: "hidden" }}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(7,1fr)", borderBottom: `1px solid ${C.border}` }}>
              {["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].map(d => (
                <div key={d} style={{ padding: "8px 6px", textAlign: "center", fontSize: 9, color: C.textDim, letterSpacing: "0.1em" }}>{d}</div>
              ))}
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(7,1fr)" }}>
              {Array.from({ length: firstDay }).map((_, i) => (
                <div key={`e${i}`} style={{ padding: 6, minHeight: 70, borderRight: `1px solid ${C.border}`, borderBottom: `1px solid ${C.border}`, background: C.bg }} />
              ))}
              {Array.from({ length: daysInMonth }).map((_, i) => {
                const day = i + 1;
                const dp = dayPosts(day);
                const isToday = day === now.getDate() && month === now.getMonth() && year === now.getFullYear();
                return (
                  <div key={day} style={{ padding: 5, minHeight: 70, borderRight: `1px solid ${C.border}`, borderBottom: `1px solid ${C.border}`, background: isToday ? C.blue + "0d" : "transparent" }}>
                    <div style={{ fontSize: 10, color: isToday ? C.blueLight : C.textDim, fontWeight: isToday ? 700 : 400, marginBottom: 3 }}>{day}</div>
                    {dp.map(p => (
                      <div key={p.id} onClick={() => setSelected(selected === p.id ? null : p.id)}
                        style={{ fontSize: 8, padding: "2px 4px", borderRadius: 3, marginBottom: 2, cursor: "pointer", background: (STATUS_COLORS[p.status] || C.blue) + "25", color: STATUS_COLORS[p.status] || C.blueLight, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                        {p.postType === "ad" ? "📣" : "📱"} {p.idea || "Post"}
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Legend */}
          <div style={{ display: "flex", gap: 8, marginTop: 12, flexWrap: "wrap" }}>
            {Object.entries(STATUS_COLORS).map(([s, c]) => {
              const n = monthPosts.filter(p => p.status === s).length;
              return n > 0 ? <span key={s} style={css.tag(c)}>{s}: {n}</span> : null;
            })}
          </div>
        </div>

        {/* Selected post detail */}
        {selPost && (
          <Card title="Post Detail">
            <div style={{ fontSize: 12, color: C.text, fontWeight: 600, marginBottom: 8 }}>{selPost.idea}</div>
            <div style={{ display: "flex", gap: 4, flexWrap: "wrap", marginBottom: 10 }}>
              <StatusBadge s={selPost.status} />
              <Tag c={selPost.postType === "ad" ? C.gold : C.blueLight}>{selPost.postType === "ad" ? "📣 Ad" : "📱 SM"}</Tag>
              <Tag c={C.textDim}>{selPost.format}</Tag>
            </div>
            {selPost.caption && <div style={{ fontSize: 10, color: C.textMid, lineHeight: 1.6, marginBottom: 10, maxHeight: 100, overflow: "hidden" }}>{selPost.caption.slice(0, 200)}…</div>}
            <Select label="Update Status" value={selPost.status} onChange={v => setPosts(prev => prev.map(p => p.id === selPost.id ? { ...p, status: v } : p))} options={Object.keys(STATUS_COLORS)} />
            <Btn onClick={() => setSelected(null)} color={C.textDim} style={{ marginTop: 4 }}>Close</Btn>
          </Card>
        )}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// ARCHIVE
// ─────────────────────────────────────────────────────────────
function Archive({ brand, posts, setPosts }) {
  const [filter, setFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [expanded, setExpanded] = useState(null);
  const [search, setSearch] = useState("");

  const brandPosts = posts.filter(p => p.brand === brand.id);
  const filtered = brandPosts.filter(p => {
    if (filter !== "all" && p.status !== filter) return false;
    if (typeFilter !== "all" && p.postType !== typeFilter) return false;
    if (search && !p.idea?.toLowerCase().includes(search.toLowerCase()) && !p.caption?.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const updateStatus = (id, s) => setPosts(prev => prev.map(p => p.id === id ? { ...p, status: s } : p));

  return (
    <div>
      <PageHdr title="Output Archive" sub={`${filtered.length} posts · ${brand.name}`} />

      <div style={{ display: "flex", gap: 8, marginBottom: 14, flexWrap: "wrap", alignItems: "center" }}>
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search posts…" style={{ ...css.input, width: 200, padding: "6px 10px" }} />
        {["all", "sm", "ad"].map(t => (
          <button key={t} onClick={() => setTypeFilter(t)} style={{ ...css.btn(typeFilter === t ? (t === "ad" ? C.gold : C.blue) : C.textDim), background: typeFilter === t ? (t === "ad" ? C.gold + "22" : C.blue) : "transparent", border: `1px solid ${typeFilter === t ? (t === "ad" ? C.gold : C.blue) : C.border}`, color: typeFilter === t ? (t === "ad" ? C.gold : "#fff") : C.textDim, fontSize: 10 }}>
            {t === "all" ? "All" : t === "ad" ? "📣 Ads" : "📱 SM"}
          </button>
        ))}
        <div style={{ width: 1, background: C.border, height: 20 }} />
        {["all", ...Object.keys(STATUS_COLORS)].map(s => {
          const n = s === "all" ? brandPosts.length : brandPosts.filter(p => p.status === s).length;
          return n > 0 || s === "all" ? (
            <button key={s} onClick={() => setFilter(s)} style={{ ...css.btn(filter === s ? STATUS_COLORS[s] || C.blue : C.textDim), background: filter === s ? (STATUS_COLORS[s] || C.blue) + "22" : "transparent", border: `1px solid ${filter === s ? (STATUS_COLORS[s] || C.blue) : C.border}`, color: filter === s ? STATUS_COLORS[s] || C.blueLight : C.textDim, fontSize: 10 }}>
              {s === "all" ? `All (${n})` : `${s} (${n})`}
            </button>
          ) : null;
        })}
      </div>

      {filtered.length === 0 ? <Empty msg="No posts match your filters. Generate posts and save them from the Post Generator." /> : (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {filtered.map(post => (
            <div key={post.id} style={{ ...css.card, overflow: "hidden" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "12px 16px", cursor: "pointer" }}
                onClick={() => setExpanded(expanded === post.id ? null : post.id)}>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 11, color: C.text, fontWeight: 600, marginBottom: 4 }}>{post.idea || "Untitled Post"}</div>
                  <div style={{ display: "flex", gap: 5, flexWrap: "wrap" }}>
                    <Tag c={post.postType === "ad" ? C.gold : C.blueLight}>{post.postType === "ad" ? "📣 Ad" : "📱 SM"}</Tag>
                    <Tag c={C.textDim}>{post.format}</Tag>
                    <Tag c={C.textDim}>{brand.categories.find(c => c.id === post.category)?.name}</Tag>
                    <span style={{ fontSize: 9, color: C.textDim, alignSelf: "center" }}>{new Date(post.createdAt).toLocaleDateString()}</span>
                  </div>
                </div>
                <StatusBadge s={post.status} />
                <span style={{ color: C.textDim, fontSize: 11 }}>{expanded === post.id ? "▲" : "▼"}</span>
              </div>

              {expanded === post.id && (
                <div style={{ borderTop: `1px solid ${C.border}`, padding: "14px 16px" }}>
                  {post.caption && (
                    <div style={{ marginBottom: 12 }}>
                      <Label>Caption</Label>
                      <pre style={{ fontSize: 11, color: C.textMid, lineHeight: 1.7, whiteSpace: "pre-wrap", fontFamily: "inherit", margin: 0 }}>{post.caption}</pre>
                    </div>
                  )}
                  {post.headlines && (
                    <div style={{ marginBottom: 12 }}>
                      <Label>Ad Headlines</Label>
                      {post.headlines.map((h, i) => <div key={i} style={{ fontSize: 12, color: C.gold, padding: "4px 0", borderBottom: `1px solid ${C.border}` }}>{h}</div>)}
                    </div>
                  )}
                  {post.visualDirection && (
                    <div style={{ marginBottom: 12 }}>
                      <Label>Visual Direction</Label>
                      <p style={{ fontSize: 11, color: C.blueLight, margin: 0, lineHeight: 1.6 }}>{post.visualDirection}</p>
                    </div>
                  )}
                  {post.yourInput && (
                    <div style={{ marginBottom: 12, background: C.bg, padding: 10, borderRadius: 6 }}>
                      <Label>Team's Original Input</Label>
                      <p style={{ fontSize: 10, color: C.textDim, margin: 0, fontStyle: "italic" }}>{post.yourInput}</p>
                    </div>
                  )}
                  <div>
                    <Label>Update Status</Label>
                    <div style={{ display: "flex", gap: 5, flexWrap: "wrap" }}>
                      {Object.keys(STATUS_COLORS).map(s => (
                        <button key={s} onClick={() => updateStatus(post.id, s)}
                          style={{ ...css.btn(post.status === s ? STATUS_COLORS[s] : C.textDim), background: post.status === s ? STATUS_COLORS[s] + "22" : "transparent", border: `1px solid ${post.status === s ? STATUS_COLORS[s] : C.border}`, color: post.status === s ? STATUS_COLORS[s] : C.textDim, fontSize: 9, padding: "4px 10px" }}>
                          {s}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// SHARED LAYOUT
// ─────────────────────────────────────────────────────────────
function PageHdr({ title, sub, children }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 22 }}>
      <div>
        <div style={{ fontSize: 19, color: C.text, letterSpacing: "-0.01em" }}>{title}</div>
        {sub && <div style={{ fontSize: 11, color: C.textDim, marginTop: 4 }}>{sub}</div>}
      </div>
      {children && <div style={{ display: "flex", gap: 8, flexShrink: 0 }}>{children}</div>}
    </div>
  );
}