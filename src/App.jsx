import { useState, useRef } from "react";

// ─────────────────────────────────────────────────────────────
// BRAND DATA
// ─────────────────────────────────────────────────────────────
const BRANDS = {
  sanskriti: {
    id: "sanskriti",
    name: "Sanskriti Education",
    shortName: "Sanskriti",
    color: "#1B4A8A",
    accentColor: "#F5C518",
    logo: "🏫",
    about: "CBSE school, junior college and degree college in Hyderabad with 25+ years of academic excellence.",
    tone: "Warm, heartfelt, poetic but clear. Parent-friendly. Emotionally reassuring. Never corporate, never exaggerated. Like a trusted teacher speaking to a parent.",
    visualStyle: "Real student photography, action-focused, short punchy on-image text. Mix of poetic phrasing and bold statements. Sanskriti blue, white and yellow palette.",
    exampleCopy: "They measure, mix and marvel as chemistry unfolds before their eyes. The Sanskriti Way of Learning — Clarity in thought, creativity in action, and care in every part of the journey.",
    hashtags: "#SanskritiEducation #EachChildMatters #Sanskriti #CBSESchool #HyderabadSchool #JoyfulLearning #SanskritiInternationalSchool",
    dos: "Use real stories. Be warm. Cite achievements naturally. Focus on child wellbeing. Poetic phrasing works well. Let the image do the heavy lifting.",
    donts: "Avoid corporate jargon. Don't exaggerate results. No overly promotional tone. Don't use stock photo language.",
    hasCategories: true,
    categories: [
      {
        id: "school", name: "School",
        audience: "Parents of children Preschool to Grade X",
        goals: "Build trust, showcase holistic development, drive admissions enquiries",
        keyPoints: "CBSE academics, safe campus, values-led education, Sanskriti Meals, student clubs, modern labs, parent trust, joyful learning, each child matters",
        themes: ["Campus Life", "Student Achievements", "Parent Testimonials", "Admissions", "Festivals", "Learning Moments", "Sanskriti Meals", "Student Clubs", "Lab Activities", "Sports"],
        brandThemes: ["Each Child Matters", "Tradition + Innovation", "Joyful Purposeful Learning", "Safe Green Campus", "25+ Years of Excellence", "Values-Led Education"],
      },
      {
        id: "junior", name: "Junior College",
        audience: "Students and parents considering Class XI and XII",
        goals: "Drive enrollment, showcase board exam preparation and career direction",
        keyPoints: "IIT-JEE and NEET support, discipline, focused study environment, vocational courses, Kausalya Skill Development, career counselling",
        themes: ["Board Preparation", "Career Guidance", "IIT-JEE / NEET", "Vocational Courses", "Student Success Stories", "Study Environment", "Faculty"],
        brandThemes: ["Future Readiness", "Career Direction", "Kausalya Skill Development", "IIT-JEE / NEET Prep", "Discipline + Focus"],
      },
      {
        id: "degree", name: "Degree College",
        audience: "Students and parents evaluating undergraduate options",
        goals: "Drive enrollment, showcase career readiness, practical learning and campus life",
        keyPoints: "Career readiness, 50+ vocational courses, incubation center, faculty mentoring, employability, industry connections, practical learning",
        themes: ["Campus Life", "Employability", "Faculty Spotlight", "Student Projects", "Incubation Center", "Industry Connections", "Practical Learning"],
        brandThemes: ["Career Readiness", "Incubation Center", "50+ Courses", "Faculty Mentoring", "Future Readiness"],
      },
    ],
    competitors: [
      { name: "Ryan International Group", url: "https://www.ryangroup.org", notes: "Large chain school, heavy on academics and achievements, strong digital presence", platform: "Website / Instagram" },
      { name: "Meridian School", url: "https://www.meridianschool.in", notes: "Hyderabad school, strong campus imagery and student life content", platform: "Website / Instagram" },
    ],
  },

  rajaram: {
    id: "rajaram",
    name: "Rajaram TMT",
    shortName: "Rajaram TMT",
    color: "#C0392B",
    accentColor: "#00B4D8",
    logo: "🏗️",
    about: "TMT steel bar manufacturer for residential, commercial and infrastructure construction projects.",
    tone: "Bold, confident, no fluff. Speaks to builders, engineers and contractors. Short punchy lines. Conviction over explanation. 'Strength never backs down' is the brand energy.",
    visualStyle: "Dark blue or dramatic backgrounds, product hero shots with feature callouts, bold white and red typography, strong taglines at the bottom. Also uses dramatic AI-generated construction imagery with storm/spotlight metaphors.",
    exampleCopy: "In the face of storms or under the spotlight — we stand resilient. Because with Rajaram TMT, strength never backs down. 💪🏽🏗️ Built to Bear. Designed to Last.",
    hashtags: "#RajaramTMT #BuiltToLast #StrengthThatStands #ConstructionPower #TMTSteel #BuildStrong #RajaramThermex",
    dos: "Be bold and direct. Short punchy headlines. Use strength and construction metaphors. Speak to the builder's pride. Product features can be shown as callout diagrams.",
    donts: "Don't be soft or overly emotional. Avoid long explanations. No academic or corporate tone. Don't use weak language.",
    hasCategories: false,
    categories: [
      {
        id: "general", name: "General",
        audience: "Civil engineers, contractors, builders, architects, homeowners constructing",
        goals: "Build brand trust, showcase product quality, drive dealer and direct enquiries",
        keyPoints: "Superior tensile strength, corrosion resistant, high bendability and weldability, uniform rib patterns, Thermex technology, built to last",
        themes: ["Product Features", "Construction Projects", "Brand Strength", "Dealer Network", "Safety", "Testimonials", "Festival Posts", "Achievement Posts"],
        brandThemes: ["Built to Bear. Designed to Last.", "Strength Never Backs Down", "Storm or Spotlight — We Stand", "Thermex Technology", "Corrosion Resistant", "Superior Tensile Strength"],
      },
    ],
  },
};

// ─────────────────────────────────────────────────────────────
// API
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
  const s = clean.indexOf("[") !== -1 && (clean.indexOf("{") === -1 || clean.indexOf("[") < clean.indexOf("{")) ? clean.indexOf("[") : clean.indexOf("{");
  const e = clean.lastIndexOf("]") !== -1 && clean.lastIndexOf("]") > clean.lastIndexOf("}") ? clean.lastIndexOf("]") + 1 : clean.lastIndexOf("}") + 1;
  return JSON.parse(clean.slice(s, e));
};

// ─────────────────────────────────────────────────────────────
// PDF TEXT EXTRACTION
// ─────────────────────────────────────────────────────────────
const extractPDFText = async (file) => {
  try {
    const ab = await file.arrayBuffer();
    const raw = new TextDecoder("latin1").decode(new Uint8Array(ab));
    let text = "";
    (raw.match(/BT([\s\S]*?)ET/g) || []).forEach(bt => {
      (bt.match(/\(([^)]+)\)/g) || []).forEach(tj => {
        const t = tj.slice(1, -1).replace(/\\[nrt]/g, " ").trim();
        if (t.length > 2) text += t + " ";
      });
    });
    return text.trim().slice(0, 4000) || "[Could not extract text — add notes manually]";
  } catch { return "[PDF extraction failed — add notes manually]"; }
};

// ─────────────────────────────────────────────────────────────
// DESIGN TOKENS
// ─────────────────────────────────────────────────────────────
const D = {
  bg: "#08090f",
  surface: "#0e1118",
  card: "#12151f",
  cardHover: "#161a26",
  border: "#1c2333",
  borderLight: "#252d40",
  text: "#dde1ec",
  textMid: "#8892a8",
  textDim: "#454f66",
  green: "#22c55e",
  red: "#f87171",
  yellow: "#fbbf24",
  purple: "#a78bfa",
  orange: "#fb923c",
};

const s = {
  input: {
    background: D.surface, border: `1px solid ${D.border}`,
    color: D.text, borderRadius: 7, padding: "9px 12px",
    fontSize: 12, fontFamily: "inherit", width: "100%",
    boxSizing: "border-box", outline: "none",
    transition: "border-color 0.2s",
  },
  label: {
    fontSize: 9, color: D.textDim, letterSpacing: "0.14em",
    textTransform: "uppercase", marginBottom: 6, display: "block",
  },
};

// ─────────────────────────────────────────────────────────────
// ATOMS
// ─────────────────────────────────────────────────────────────
const Label = ({ children }) => <span style={s.label}>{children}</span>;

const Inp = ({ label, value, onChange, placeholder, type = "text", rows }) => (
  <div style={{ marginBottom: 12 }}>
    {label && <Label>{label}</Label>}
    {rows
      ? <textarea value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} rows={rows} style={{ ...s.input, resize: "vertical" }} />
      : <input type={type} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} style={s.input} />}
  </div>
);

const Sel = ({ label, value, onChange, options }) => (
  <div style={{ marginBottom: 12 }}>
    {label && <Label>{label}</Label>}
    <select value={value} onChange={e => onChange(e.target.value)} style={{ ...s.input, cursor: "pointer" }}>
      {options.map(o => <option key={o.v ?? o} value={o.v ?? o}>{o.l ?? o}</option>)}
    </select>
  </div>
);

const Btn = ({ onClick, children, color, solid, disabled, full, style: sx = {} }) => {
  const c = color || "#4a6080";
  return (
    <button onClick={onClick} disabled={disabled} style={{
      background: solid ? c : c + "18",
      border: `1px solid ${solid ? c : c + "44"}`,
      color: solid ? "#fff" : c,
      borderRadius: 7, padding: "8px 18px",
      cursor: disabled ? "not-allowed" : "pointer",
      fontSize: 11, fontFamily: "inherit",
      opacity: disabled ? 0.45 : 1,
      width: full ? "100%" : "auto",
      transition: "all 0.15s",
      ...sx,
    }}>{children}</button>
  );
};

const Tag = ({ children, color }) => (
  <span style={{
    background: (color || D.textDim) + "18",
    border: `1px solid ${(color || D.textDim)}40`,
    color: color || D.textDim,
    borderRadius: 20, padding: "2px 10px", fontSize: 10,
    display: "inline-block",
  }}>{children}</span>
);

const Card = ({ title, children, style: sx = {}, accent }) => (
  <div style={{ background: D.card, border: `1px solid ${D.border}`, borderRadius: 10, padding: 18, borderTop: accent ? `2px solid ${accent}` : undefined, ...sx }}>
    {title && (
      <div style={{ fontSize: 10, color: D.textDim, letterSpacing: "0.14em", textTransform: "uppercase", marginBottom: 14, paddingBottom: 10, borderBottom: `1px solid ${D.border}` }}>
        {title}
      </div>
    )}
    {children}
  </div>
);

const Divider = () => <div style={{ height: 1, background: D.border, margin: "14px 0" }} />;

const Empty = ({ icon, message }) => (
  <div style={{ background: D.card, border: `1px dashed ${D.border}`, borderRadius: 10, padding: "48px 24px", textAlign: "center" }}>
    <div style={{ fontSize: 28, marginBottom: 10, opacity: 0.2 }}>{icon || "✦"}</div>
    <div style={{ fontSize: 12, color: D.textDim, maxWidth: 300, margin: "0 auto", lineHeight: 1.7 }}>{message}</div>
  </div>
);

const SectionHdr = ({ title, sub, children }) => (
  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 22 }}>
    <div>
      <div style={{ fontSize: 18, color: D.text, letterSpacing: "-0.01em", fontWeight: 400 }}>{title}</div>
      {sub && <div style={{ fontSize: 11, color: D.textMid, marginTop: 4 }}>{sub}</div>}
    </div>
    {children && <div style={{ display: "flex", gap: 8, alignItems: "center", flexShrink: 0 }}>{children}</div>}
  </div>
);

// Post type toggle
const TypeToggle = ({ value, onChange, brandColor, accentColor }) => (
  <div style={{ display: "flex", background: D.surface, border: `1px solid ${D.border}`, borderRadius: 8, padding: 3, gap: 3 }}>
    {[{ v: "sm", l: "📱 Social Media" }, { v: "ad", l: "📣 Meta Ad" }].map(opt => (
      <button key={opt.v} onClick={() => onChange(opt.v)} style={{
        flex: 1, padding: "7px 10px", borderRadius: 6, border: "none", cursor: "pointer",
        fontSize: 11, fontFamily: "inherit", transition: "all 0.2s",
        background: value === opt.v ? (opt.v === "ad" ? accentColor : brandColor) : "transparent",
        color: value === opt.v ? "#fff" : D.textDim,
        fontWeight: value === opt.v ? 600 : 400,
      }}>{opt.l}</button>
    ))}
  </div>
);

// ─────────────────────────────────────────────────────────────
// APP
// ─────────────────────────────────────────────────────────────
export default function App() {
  const [brandId, setBrandId] = useState("sanskriti");
  const [section, setSection] = useState("context");
  const [postType, setPostType] = useState("sm");

  // Per-brand state
  const [contextByBrand, setContextByBrand] = useState({ sanskriti: [], rajaram: [] });
  const [competitorsByBrand, setCompetitorsByBrand] = useState({ sanskriti: BRANDS.sanskriti.competitors, rajaram: [] });
  const [ideasByBrand, setIdeasByBrand] = useState({ sanskriti: [], rajaram: [] });
  const [postsByBrand, setPostsByBrand] = useState({ sanskriti: [], rajaram: [] });
  const [activeIdea, setActiveIdea] = useState(null);

  const brand = BRANDS[brandId];
  const brandColor = brand.color;
  const accentColor = brand.accentColor;

  const context = contextByBrand[brandId] || [];
  const competitors = competitorsByBrand[brandId] || [];
  const ideas = ideasByBrand[brandId] || [];
  const posts = postsByBrand[brandId] || [];

  const setContext = (fn) => setContextByBrand(p => ({ ...p, [brandId]: typeof fn === "function" ? fn(p[brandId] || []) : fn }));
  const setCompetitors = (fn) => setCompetitorsByBrand(p => ({ ...p, [brandId]: typeof fn === "function" ? fn(p[brandId] || []) : fn }));
  const setIdeas = (fn) => setIdeasByBrand(p => ({ ...p, [brandId]: typeof fn === "function" ? fn(p[brandId] || []) : fn }));
  const setPosts = (fn) => setPostsByBrand(p => ({ ...p, [brandId]: typeof fn === "function" ? fn(p[brandId] || []) : fn }));

  const NAV = [
    { id: "context", label: "Brand Context", icon: "📁" },
    { id: "competitors", label: "Competitor Research", icon: "🔍" },
    { id: "ideas", label: "Idea Engine", icon: "✦" },
    { id: "generator", label: "Post Generator", icon: "⚡" },
    { id: "saved", label: "Saved Posts", icon: "⊡" },
  ];

  const goTo = (sec, idea = null) => {
    setSection(sec);
    if (idea) setActiveIdea(idea);
  };

  return (
    <div style={{ display: "flex", height: "100vh", background: D.bg, fontFamily: "'Georgia', 'Times New Roman', serif", color: D.text, overflow: "hidden" }}>

      {/* ── SIDEBAR ── */}
      <aside style={{ width: 220, background: D.surface, borderRight: `1px solid ${D.border}`, display: "flex", flexDirection: "column", flexShrink: 0 }}>

        {/* Logo */}
        <div style={{ padding: "18px 16px 14px", borderBottom: `1px solid ${D.border}` }}>
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.08em", color: D.text }}>CONTENT STUDIO</div>
          <div style={{ fontSize: 9, color: D.textDim, marginTop: 2, letterSpacing: "0.1em" }}>AI POWERED · OBLADI CREATIVES</div>
        </div>

        {/* Brand switcher */}
        <div style={{ padding: "14px 12px 8px" }}>
          <Label>Active Brand</Label>
          <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
            {Object.values(BRANDS).map(b => (
              <button key={b.id} onClick={() => setBrandId(b.id)} style={{
                display: "flex", alignItems: "center", gap: 8,
                padding: "9px 12px", borderRadius: 8, border: "none", cursor: "pointer",
                background: brandId === b.id ? b.color + "22" : "transparent",
                borderLeft: `3px solid ${brandId === b.id ? b.color : "transparent"}`,
                color: brandId === b.id ? D.text : D.textDim,
                fontFamily: "inherit", fontSize: 12, textAlign: "left",
                transition: "all 0.15s",
              }}>
                <span style={{ fontSize: 16 }}>{b.logo}</span>
                <span>{b.shortName}</span>
              </button>
            ))}
          </div>
        </div>

        <Divider />

        {/* Nav */}
        <nav style={{ flex: 1, padding: "4px 8px" }}>
          {NAV.map(n => (
            <button key={n.id} onClick={() => goTo(n.id)} style={{
              width: "100%", display: "flex", alignItems: "center", gap: 10,
              padding: "9px 10px", borderRadius: 7, border: "none", cursor: "pointer",
              background: section === n.id ? brandColor + "22" : "transparent",
              color: section === n.id ? D.text : D.textDim,
              fontFamily: "inherit", fontSize: 11, textAlign: "left",
              transition: "all 0.15s", marginBottom: 2,
              borderLeft: `2px solid ${section === n.id ? brandColor : "transparent"}`,
            }}>
              <span style={{ fontSize: 13 }}>{n.icon}</span>
              <span>{n.label}</span>
            </button>
          ))}
        </nav>

        {/* Brand info strip */}
        <div style={{ margin: "0 10px 10px", padding: 12, background: D.bg, border: `1px solid ${D.border}`, borderRadius: 8, borderTop: `2px solid ${brandColor}` }}>
          <div style={{ fontSize: 10, color: brandColor, fontWeight: 600, marginBottom: 4 }}>{brand.shortName}</div>
          <div style={{ fontSize: 9, color: D.textDim, lineHeight: 1.5 }}>{brand.about}</div>
          <div style={{ marginTop: 8 }}>
            <div style={{ fontSize: 9, color: D.textDim, marginBottom: 4 }}>Saved Ideas: <span style={{ color: D.text }}>{ideas.length}</span></div>
            <div style={{ fontSize: 9, color: D.textDim }}>Saved Posts: <span style={{ color: D.text }}>{posts.length}</span></div>
          </div>
        </div>

        {/* Post type toggle */}
        <div style={{ padding: "0 10px 14px" }}>
          <Label>Content Type</Label>
          <TypeToggle value={postType} onChange={setPostType} brandColor={brandColor} accentColor={accentColor} />
        </div>
      </aside>

      {/* ── MAIN ── */}
      <main style={{ flex: 1, overflow: "hidden", display: "flex", flexDirection: "column" }}>

        {/* Topbar */}
        <div style={{ height: 50, borderBottom: `1px solid ${D.border}`, background: D.surface, display: "flex", alignItems: "center", padding: "0 22px", gap: 12, flexShrink: 0 }}>
          <span style={{ fontSize: 11, color: D.textMid }}>{NAV.find(n => n.id === section)?.label}</span>
          <div style={{ marginLeft: "auto", display: "flex", gap: 8, alignItems: "center" }}>
            <Tag color={brandColor}>{brand.logo} {brand.shortName}</Tag>
            <Tag color={postType === "ad" ? accentColor : brandColor}>
              {postType === "ad" ? "📣 Meta Ad Mode" : "📱 Social Media Mode"}
            </Tag>
          </div>
        </div>

        {/* Page */}
        <div style={{ flex: 1, overflowY: "auto", padding: 24 }}>
          {section === "context"     && <BrandContext brand={brand} context={context} setContext={setContext} brandColor={brandColor} />}
          {section === "competitors" && <CompetitorResearch brand={brand} competitors={competitors} setCompetitors={setCompetitors} brandColor={brandColor} accentColor={accentColor} />}
          {section === "ideas"       && <IdeaEngine brand={brand} ideas={ideas} setIdeas={setIdeas} postType={postType} setPostType={setPostType} brandColor={brandColor} accentColor={accentColor} goTo={goTo} />}
          {section === "generator"   && <PostGenerator brand={brand} ideas={ideas} context={context} posts={posts} setPosts={setPosts} postType={postType} setPostType={setPostType} brandColor={brandColor} accentColor={accentColor} activeIdea={activeIdea} setActiveIdea={setActiveIdea} />}
          {section === "saved"       && <SavedPosts brand={brand} posts={posts} setPosts={setPosts} brandColor={brandColor} accentColor={accentColor} goTo={goTo} />}
        </div>
      </main>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// BRAND CONTEXT
// ─────────────────────────────────────────────────────────────
function BrandContext({ brand, context, setContext, brandColor }) {
  const [tab, setTab] = useState(brand.hasCategories ? brand.categories[0].id : "general");
  const [adding, setAdding] = useState(false);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ title: "", type: "Caption", notes: "", postType: "both" });
  const [pastedText, setPastedText] = useState("");
  const [filePreview, setFilePreview] = useState(null);
  const [extractedText, setExtractedText] = useState("");
  const fileRef = useRef();

  const catContext = context.filter(i => i.category === tab);
  const types = ["Caption", "Post Image", "PDF", "Excel / Data", "Brochure", "Testimonial", "Campaign Note", "Offer / Scheme", "Brand Guideline", "Previous Post", "Website Screenshot", "Other"];

  const handleFile = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setLoading(true);
    if (file.type === "application/pdf") {
      const text = await extractPDFText(file);
      setExtractedText(text);
      setForm(f => ({ ...f, title: file.name.replace(".pdf", ""), type: "PDF" }));
      setFilePreview({ name: file.name, kind: "pdf", size: (file.size / 1024).toFixed(1) + " KB" });
    } else if (file.type.startsWith("image/")) {
      const reader = new FileReader();
      reader.onload = ev => {
        setFilePreview({ name: file.name, kind: "image", url: ev.target.result, size: (file.size / 1024).toFixed(1) + " KB" });
        setExtractedText("");
      };
      reader.readAsDataURL(file);
      setForm(f => ({ ...f, type: "Post Image", title: file.name }));
    } else if (file.name.endsWith(".xlsx") || file.name.endsWith(".xls") || file.name.endsWith(".csv")) {
      const text = await file.text().catch(() => "[Could not read file]");
      setExtractedText(text.slice(0, 3000));
      setForm(f => ({ ...f, type: "Excel / Data", title: file.name }));
      setFilePreview({ name: file.name, kind: "file", size: (file.size / 1024).toFixed(1) + " KB" });
    } else {
      const text = await file.text().catch(() => "");
      setExtractedText(text.slice(0, 4000));
      setForm(f => ({ ...f, type: "Other", title: file.name }));
      setFilePreview({ name: file.name, kind: "file", size: (file.size / 1024).toFixed(1) + " KB" });
    }
    setLoading(false);
  };

  const save = () => {
    const content = pastedText || extractedText;
    if (!form.title && !content) return;
    setContext(prev => [{
      id: Date.now(), category: tab, ...form,
      content, preview: filePreview,
      tags: [], date: new Date().toLocaleDateString("en-IN"),
    }, ...prev]);
    setForm({ title: "", type: "Caption", notes: "", postType: "both" });
    setPastedText(""); setExtractedText(""); setFilePreview(null);
    setAdding(false);
    fileRef.current && (fileRef.current.value = "");
  };

  const remove = (id) => setContext(prev => prev.filter(i => i.id !== id));

  const typeIcon = { "PDF": "📄", "Post Image": "🖼️", "Excel / Data": "📊", "Testimonial": "💬", "Caption": "✍️", "Brochure": "📋", "Brand Guideline": "🎨" };

  return (
    <div>
      <SectionHdr title="Brand Context" sub={`Upload and store reference material for ${brand.shortName}. AI uses this when generating ideas and posts.`}>
        <Btn onClick={() => setAdding(p => !p)} color={brandColor} solid>{adding ? "Cancel" : "+ Add Context"}</Btn>
      </SectionHdr>

      {/* Category tabs */}
      {brand.hasCategories && (
        <div style={{ display: "flex", gap: 5, marginBottom: 18 }}>
          {brand.categories.map(c => (
            <button key={c.id} onClick={() => setTab(c.id)} style={{
              padding: "7px 16px", borderRadius: 7, border: "none", cursor: "pointer",
              background: tab === c.id ? brandColor : D.card,
              color: tab === c.id ? "#fff" : D.textDim,
              fontFamily: "inherit", fontSize: 11,
              borderBottom: `2px solid ${tab === c.id ? brandColor : "transparent"}`,
            }}>{c.name} <span style={{ opacity: 0.6, fontSize: 9 }}>({context.filter(i => i.category === c.id).length})</span></button>
          ))}
        </div>
      )}

      {/* Add form */}
      {adding && (
        <Card title="Add Context Item" style={{ marginBottom: 18 }} accent={brandColor}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 4 }}>
            <Inp label="Title" value={form.title} onChange={v => setForm(f => ({ ...f, title: v }))} placeholder="e.g. Jan Admissions Post, Campus Brochure…" />
            <Sel label="Type" value={form.type} onChange={v => setForm(f => ({ ...f, type: v }))} options={types} />
          </div>

          {/* File drop zone */}
          <div
            onClick={() => fileRef.current.click()}
            onDragOver={e => e.preventDefault()}
            onDrop={e => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) { const dt = new DataTransfer(); dt.items.add(f); fileRef.current.files = dt.files; handleFile({ target: { files: [f] } }); } }}
            style={{ border: `2px dashed ${D.border}`, borderRadius: 8, padding: 20, textAlign: "center", cursor: "pointer", marginBottom: 12, transition: "border-color 0.2s" }}>
            <input ref={fileRef} type="file" accept=".pdf,.png,.jpg,.jpeg,.webp,.txt,.csv,.xlsx,.xls" onChange={handleFile} style={{ display: "none" }} />
            {loading
              ? <div style={{ fontSize: 11, color: D.textDim }}>Processing file…</div>
              : filePreview
                ? (
                  <div>
                    {filePreview.kind === "image" && <img src={filePreview.url} alt="" style={{ maxHeight: 100, maxWidth: "100%", borderRadius: 6, marginBottom: 6 }} />}
                    <div style={{ fontSize: 11, color: D.textMid }}>{filePreview.name} · {filePreview.size}</div>
                    {extractedText && <div style={{ fontSize: 10, color: D.green, marginTop: 3 }}>Text extracted ✓</div>}
                    <div style={{ fontSize: 9, color: D.textDim, marginTop: 3 }}>Click to change file</div>
                  </div>
                ) : (
                  <div>
                    <div style={{ fontSize: 22, marginBottom: 6, opacity: 0.25 }}>↑</div>
                    <div style={{ fontSize: 11, color: D.textDim }}>Click or drag to upload</div>
                    <div style={{ fontSize: 9, color: D.textDim, marginTop: 3 }}>PDF · Image · Excel · Text</div>
                  </div>
                )}
          </div>

          <Inp label="Or paste text / caption directly" value={pastedText} onChange={setPastedText} placeholder="Paste a caption, testimonial, campaign note, or any reference text…" rows={4} />
          <Inp label="Notes (optional)" value={form.notes} onChange={v => setForm(f => ({ ...f, notes: v }))} placeholder="Any context about when this was used, what worked, campaign notes…" />

          <div style={{ marginBottom: 14 }}>
            <Label>Use for</Label>
            <div style={{ display: "flex", gap: 6 }}>
              {[{ v: "both", l: "SM + Ads" }, { v: "sm", l: "Social Media" }, { v: "ad", l: "Meta Ads" }].map(o => (
                <button key={o.v} onClick={() => setForm(f => ({ ...f, postType: o.v }))}
                  style={{ padding: "5px 12px", borderRadius: 20, border: `1px solid ${form.postType === o.v ? brandColor : D.border}`, background: form.postType === o.v ? brandColor + "22" : "transparent", color: form.postType === o.v ? brandColor : D.textDim, cursor: "pointer", fontSize: 10, fontFamily: "inherit" }}>
                  {o.l}
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: "flex", gap: 8 }}>
            <Btn onClick={save} color={D.green} solid>Save to Library</Btn>
            <Btn onClick={() => { setAdding(false); setFilePreview(null); setExtractedText(""); setPastedText(""); }}>Cancel</Btn>
          </div>
        </Card>
      )}

      {/* Context grid */}
      {catContext.length === 0
        ? <Empty icon="📁" message={`No context uploaded for ${brand.hasCategories ? brand.categories.find(c => c.id === tab)?.name : brand.shortName} yet. Add captions, PDFs, images, testimonials — anything that represents the brand.`} />
        : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: 12 }}>
            {catContext.map(item => (
              <div key={item.id} style={{ background: D.card, border: `1px solid ${D.border}`, borderRadius: 10, padding: 14, position: "relative" }}>
                {item.preview?.kind === "image" && <img src={item.preview.url} alt="" style={{ width: "100%", borderRadius: 6, marginBottom: 10, maxHeight: 130, objectFit: "cover" }} />}
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 6 }}>
                  <span style={{ fontSize: 11, color: D.text, fontWeight: 600, flex: 1 }}>{typeIcon[item.type] || "📎"} {item.title}</span>
                  <button onClick={() => remove(item.id)} style={{ background: "none", border: "none", color: D.textDim, cursor: "pointer", fontSize: 12, padding: "0 0 0 6px", flexShrink: 0 }}>×</button>
                </div>
                <Tag color={brandColor}>{item.type}</Tag>
                {item.postType !== "both" && <Tag color={item.postType === "ad" ? D.yellow : D.purple} style={{ marginLeft: 4 }}>{item.postType === "ad" ? "Ads" : "SM"}</Tag>}
                {item.content && <div style={{ fontSize: 10, color: D.textDim, lineHeight: 1.5, marginTop: 8, maxHeight: 55, overflow: "hidden" }}>{item.content.slice(0, 140)}{item.content.length > 140 ? "…" : ""}</div>}
                {item.notes && <div style={{ fontSize: 10, color: D.textDim, fontStyle: "italic", marginTop: 5 }}>{item.notes}</div>}
                <div style={{ fontSize: 9, color: D.textDim, marginTop: 8 }}>{item.date}</div>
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
function CompetitorResearch({ brand, competitors, setCompetitors, brandColor, accentColor }) {
  const [tab, setTab] = useState("saved");
  const [metaQuery, setMetaQuery] = useState("");
  const [metaToken, setMetaToken] = useState("");
  const [metaResults, setMetaResults] = useState([]);
  const [metaLoading, setMetaLoading] = useState(false);
  const [metaError, setMetaError] = useState("");
  const [webQuery, setWebQuery] = useState("");
  const [webResults, setWebResults] = useState([]);
  const [webLoading, setWebLoading] = useState(false);
  const [webError, setWebError] = useState("");
  const [manualForm, setManualForm] = useState({ name: "", platform: "Instagram", url: "", notes: "", location: "" });

  const searchMeta = async () => {
    if (!metaQuery.trim()) return;
    if (!metaToken.trim()) { setMetaError("Enter your Meta API token above first."); return; }
    setMetaLoading(true); setMetaError(""); setMetaResults([]);
    try {
      const res = await fetch("/api/meta", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ searchTerm: metaQuery, token: metaToken }),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error.message || data.error);
      setMetaResults(data.data || []);
      if (!(data.data || []).length) setMetaError("No ads found. Try a different brand or page name.");
    } catch (e) { setMetaError("Error: " + e.message); }
    setMetaLoading(false);
  };

  const searchWeb = async () => {
    if (!webQuery.trim()) return;
    setWebLoading(true); setWebError(""); setWebResults([]);
    try {
      const sys = `You are a competitor intelligence analyst specialising in Indian brands and social media strategy. Return ONLY valid JSON array. No markdown, no extra text.`;
      const user = `Research competitor intelligence for this query: "${webQuery}"
Context: We work for ${brand.name}. ${brand.about}
Find 5-6 competitor insights. For each return:
{
  "name": "competitor or brand name",
  "platform": "Instagram / Facebook / Website",
  "summary": "2-3 sentences on their content strategy and positioning",
  "contentThemes": ["theme1", "theme2", "theme3"],
  "tone": "how they sound",
  "strength": "what they do well that we can learn from",
  "gap": "what they miss that we could own"
}
Return ONLY a JSON array.`;
      const text = await callClaude(sys, user, 1200);
      setWebResults(parseJSON(text));
    } catch (e) { setWebError("Search failed. Try a more specific query."); }
    setWebLoading(false);
  };

  const saveMetaAd = (ad) => {
    if (competitors.find(c => c.metaId === ad.id)) return;
    setCompetitors(p => [{ id: Date.now(), name: ad.page_name, type: "meta_ad", metaId: ad.id, platform: "Meta", notes: ad.ad_creative_body || "", snapshotUrl: ad.ad_snapshot_url, savedAt: new Date().toLocaleDateString("en-IN") }, ...p]);
  };

  const saveWebResult = (r) => {
    setCompetitors(p => [{ id: Date.now(), name: r.name, type: "web_intel", platform: r.platform, notes: r.summary, themes: r.contentThemes, tone: r.tone, strength: r.strength, gap: r.gap, savedAt: new Date().toLocaleDateString("en-IN") }, ...p]);
  };

  const saveManual = () => {
    if (!manualForm.name) return;
    setCompetitors(p => [{ id: Date.now(), type: "manual", ...manualForm, savedAt: new Date().toLocaleDateString("en-IN") }, ...p]);
    setManualForm({ name: "", platform: "Instagram", url: "", notes: "", location: "" });
  };

  const remove = (id) => setCompetitors(p => p.filter(c => c.id !== id));

  const TABS = [
    { id: "saved", l: `⭐ Saved (${competitors.length})` },
    { id: "meta", l: "📣 Meta Ad Library" },
    { id: "web", l: "🔍 Web Intelligence" },
    { id: "manual", l: "+ Add Manually" },
  ];

  return (
    <div>
      <SectionHdr title="Competitor Research" sub={`Research and save competitor intelligence for ${brand.shortName}`} />

      <div style={{ display: "flex", gap: 4, marginBottom: 20 }}>
        {TABS.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)} style={{
            padding: "7px 14px", borderRadius: 7, border: `1px solid ${tab === t.id ? brandColor : D.border}`,
            background: tab === t.id ? brandColor : D.card,
            color: tab === t.id ? "#fff" : D.textDim,
            cursor: "pointer", fontSize: 11, fontFamily: "inherit",
          }}>{t.l}</button>
        ))}
      </div>

      {/* SAVED */}
      {tab === "saved" && (
        competitors.length === 0
          ? <Empty icon="🔍" message="No competitors saved yet. Use the tabs above to find and save competitor insights." />
          : (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 12 }}>
              {competitors.map(c => (
                <div key={c.id} style={{ background: D.card, border: `1px solid ${D.border}`, borderRadius: 10, padding: 14 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
                    <div>
                      <div style={{ fontSize: 12, color: D.text, fontWeight: 600 }}>{c.name}</div>
                      <div style={{ fontSize: 9, color: D.textDim, marginTop: 2 }}>{c.platform}</div>
                    </div>
                    <div style={{ display: "flex", gap: 6, alignItems: "flex-start" }}>
                      <Tag color={c.type === "meta_ad" ? accentColor : c.type === "web_intel" ? D.purple : brandColor}>
                        {c.type === "meta_ad" ? "Meta Ad" : c.type === "web_intel" ? "Web Intel" : "Manual"}
                      </Tag>
                      <button onClick={() => remove(c.id)} style={{ background: "none", border: "none", color: D.textDim, cursor: "pointer", fontSize: 12, padding: 0 }}>×</button>
                    </div>
                  </div>
                  {c.notes && <p style={{ fontSize: 10, color: D.textMid, lineHeight: 1.6, marginBottom: 8 }}>{c.notes.slice(0, 180)}{c.notes.length > 180 ? "…" : ""}</p>}
                  {c.themes && <div style={{ display: "flex", flexWrap: "wrap", gap: 4, marginBottom: 6 }}>{(Array.isArray(c.themes) ? c.themes : [c.themes]).map((t, i) => <Tag key={i} color={brandColor}>{t}</Tag>)}</div>}
                  {c.strength && <div style={{ fontSize: 10, color: D.green, marginBottom: 4 }}>✓ {c.strength}</div>}
                  {c.gap && <div style={{ fontSize: 10, color: D.yellow, marginBottom: 4 }}>◎ Gap: {c.gap}</div>}
                  {c.snapshotUrl && <a href={c.snapshotUrl} target="_blank" rel="noreferrer" style={{ fontSize: 10, color: accentColor }}>View Ad ↗</a>}
                  {c.url && <a href={c.url} target="_blank" rel="noreferrer" style={{ fontSize: 10, color: accentColor, display: "block" }}>{c.url} ↗</a>}
                  <div style={{ fontSize: 9, color: D.textDim, marginTop: 8 }}>Saved {c.savedAt}</div>
                </div>
              ))}
            </div>
          )
      )}

      {/* META AD LIBRARY */}
      {tab === "meta" && (
        <div>
          <Card title="Meta Ad Library" style={{ marginBottom: 16 }} accent={accentColor}>
            <div style={{ fontSize: 11, color: D.textMid, lineHeight: 1.7, marginBottom: 14 }}>
              Pull active ads from any brand's Facebook or Instagram page using the official Meta Ad Library API.<br />
              <span style={{ color: D.yellow }}>You need a Meta Developer App token with ads_read permission.</span>
            </div>
            <Inp label="Your Meta API Token" value={metaToken} onChange={setMetaToken} placeholder="Paste your token here…" type="password" />
            <div style={{ display: "flex", gap: 8 }}>
              <input value={metaQuery} onChange={e => setMetaQuery(e.target.value)} onKeyDown={e => e.key === "Enter" && searchMeta()}
                placeholder="Brand or page name (e.g. Ryan International School)" style={{ ...s.input, flex: 1, marginBottom: 0 }} />
              <Btn onClick={searchMeta} disabled={metaLoading} color={accentColor} solid>{metaLoading ? "Searching…" : "Search Ads"}</Btn>
            </div>
            {metaError && <div style={{ color: D.red, fontSize: 11, marginTop: 8 }}>{metaError}</div>}
          </Card>
          {metaResults.length > 0 && (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: 12 }}>
              {metaResults.map(ad => (
                <div key={ad.id} style={{ background: D.card, border: `1px solid ${D.border}`, borderRadius: 10, padding: 14 }}>
                  <div style={{ fontSize: 11, color: D.text, fontWeight: 600, marginBottom: 8 }}>{ad.page_name}</div>
                  {ad.ad_creative_link_title && <div style={{ fontSize: 11, color: accentColor, fontWeight: 600, marginBottom: 6 }}>{ad.ad_creative_link_title}</div>}
                  {ad.ad_creative_body && <div style={{ fontSize: 10, color: D.textMid, lineHeight: 1.6, marginBottom: 8, maxHeight: 80, overflow: "hidden" }}>{ad.ad_creative_body}</div>}
                  <div style={{ display: "flex", gap: 8 }}>
                    {ad.ad_snapshot_url && <a href={ad.ad_snapshot_url} target="_blank" rel="noreferrer" style={{ fontSize: 10, color: accentColor }}>View Ad ↗</a>}
                    <Btn onClick={() => saveMetaAd(ad)} color={D.green} style={{ fontSize: 10, padding: "4px 10px" }}>Save</Btn>
                  </div>
                </div>
              ))}
            </div>
          )}
          {!metaResults.length && !metaLoading && !metaError && <Empty icon="📣" message="Search for any brand name above to pull their active Meta ads running in India." />}
        </div>
      )}

      {/* WEB INTELLIGENCE */}
      {tab === "web" && (
        <div>
          <Card title="AI Competitor Intelligence" style={{ marginBottom: 16 }} accent={D.purple}>
            <div style={{ fontSize: 11, color: D.textMid, lineHeight: 1.7, marginBottom: 14 }}>
              Search for competitor content strategies, social media positioning and content themes. AI analyses known information about brands and returns structured insights you can save.
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <input value={webQuery} onChange={e => setWebQuery(e.target.value)} onKeyDown={e => e.key === "Enter" && searchWeb()}
                placeholder={`e.g. "${brand.id === "sanskriti" ? "CBSE schools Hyderabad Instagram strategy" : "TMT steel brands India social media"}"`}
                style={{ ...s.input, flex: 1, marginBottom: 0 }} />
              <Btn onClick={searchWeb} disabled={webLoading} color={D.purple} solid>{webLoading ? "Analysing…" : "Research"}</Btn>
            </div>
            {webError && <div style={{ color: D.red, fontSize: 11, marginTop: 8 }}>{webError}</div>}
          </Card>
          {webResults.length > 0 && (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: 12 }}>
              {webResults.map((r, i) => (
                <div key={i} style={{ background: D.card, border: `1px solid ${D.border}`, borderRadius: 10, padding: 14 }}>
                  <div style={{ fontSize: 12, color: D.text, fontWeight: 600, marginBottom: 6 }}>{r.name}</div>
                  <Tag color={D.purple}>{r.platform}</Tag>
                  <p style={{ fontSize: 10, color: D.textMid, lineHeight: 1.6, margin: "10px 0 8px" }}>{r.summary}</p>
                  {r.contentThemes && <div style={{ display: "flex", flexWrap: "wrap", gap: 4, marginBottom: 8 }}>{(Array.isArray(r.contentThemes) ? r.contentThemes : [r.contentThemes]).map((t, j) => <Tag key={j} color={brandColor}>{t}</Tag>)}</div>}
                  {r.strength && <div style={{ fontSize: 10, color: D.green, marginBottom: 4 }}>✓ {r.strength}</div>}
                  {r.gap && <div style={{ fontSize: 10, color: D.yellow, marginBottom: 8 }}>◎ Gap we can own: {r.gap}</div>}
                  <Btn onClick={() => saveWebResult(r)} color={D.green} style={{ fontSize: 10, padding: "4px 12px" }}>Save Intelligence</Btn>
                </div>
              ))}
            </div>
          )}
          {!webResults.length && !webLoading && !webError && <Empty icon="🔍" message="Search for competitors or categories above to get structured intelligence on content strategies and positioning." />}
        </div>
      )}

      {/* MANUAL */}
      {tab === "manual" && (
        <Card title="Add Competitor Manually" accent={brandColor}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <Inp label="Name" value={manualForm.name} onChange={v => setManualForm(f => ({ ...f, name: v }))} placeholder="Competitor name" />
            <Sel label="Platform" value={manualForm.platform} onChange={v => setManualForm(f => ({ ...f, platform: v }))} options={["Instagram", "Facebook", "LinkedIn", "YouTube", "Website", "Multiple"]} />
            <Inp label="URL / Profile Link" value={manualForm.url} onChange={v => setManualForm(f => ({ ...f, url: v }))} placeholder="https://…" />
            <Inp label="Location" value={manualForm.location} onChange={v => setManualForm(f => ({ ...f, location: v }))} placeholder="e.g. Hyderabad" />
          </div>
          <Inp label="Notes on their content and strategy" value={manualForm.notes} onChange={v => setManualForm(f => ({ ...f, notes: v }))} placeholder="What themes do they use? How do they position themselves? What works for them?" rows={3} />
          <Btn onClick={saveManual} color={brandColor} solid>Save Competitor</Btn>
        </Card>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// IDEA ENGINE
// ─────────────────────────────────────────────────────────────
function IdeaEngine({ brand, ideas, setIdeas, postType, setPostType, brandColor, accentColor, goTo }) {
  const [catId, setCatId] = useState(brand.categories[0].id);
  const [count, setCount] = useState(5);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [freshIdeas, setFreshIdeas] = useState([]);
  const [filter, setFilter] = useState("all");

  const cat = brand.categories.find(c => c.id === catId);
  const savedIdeas = ideas.filter(i => filter === "all" || i.category === filter);

  const generate = async () => {
    setLoading(true); setError(""); setFreshIdeas([]);
    try {
      const isAd = postType === "ad";
      const sys = `You are an expert social media content strategist and ${isAd ? "Meta ads specialist" : "organic content creator"} for Indian brands. Generate specific, actionable, creative ideas. Return ONLY valid JSON array. No markdown, no extra text.`;
      const user = `Generate ${count} fresh ${isAd ? "META AD" : "social media post"} ideas for ${brand.name}.

Category: ${cat.name}
Audience: ${cat.audience}
Goals: ${cat.goals}
Key points: ${cat.keyPoints}
Brand tone: ${brand.tone}
Brand themes: ${cat.brandThemes.join(", ")}
Example of their voice: "${brand.exampleCopy}"
Month: ${new Date().toLocaleString("en-IN", { month: "long", year: "numeric" })}

${isAd ? `AD IDEAS — focus on: hook that stops scroll, clear value prop, strong CTA, conversion-focused` : `SM IDEAS — focus on: storytelling, emotion, community, shareability, organic reach`}

Return JSON array. Each object:
{
  "title": "specific idea title",
  "format": "Single Image|Carousel|Reel|Story",
  "hook": "exact opening line or visual hook",
  "objective": "what this post achieves",
  "angle": "the emotional or strategic angle",
  "visualDirection": "what the creative should look like",
  "whyItWorks": "one sentence",
  "priority": "high|medium|low"
}`;

      const text = await callClaude(sys, user, 1500);
      const parsed = parseJSON(text);
      setFreshIdeas(parsed.map(i => ({ ...i, id: Date.now() + Math.random(), category: catId, postType, brand: brand.id, savedAt: null })));
    } catch (e) { setError("Generation failed: " + e.message); }
    setLoading(false);
  };

  const saveIdea = (idea) => {
    const saved = { ...idea, savedAt: new Date().toLocaleDateString("en-IN") };
    setIdeas(p => [saved, ...p.filter(i => i.id !== idea.id)]);
    setFreshIdeas(p => p.map(i => i.id === idea.id ? { ...i, savedAt: saved.savedAt } : i));
  };

  const removeIdea = (id) => setIdeas(p => p.filter(i => i.id !== id));

  const useIdea = (idea) => { saveIdea(idea); goTo("generator", idea); };

  const priColor = { high: D.orange, medium: brandColor, low: D.textDim };

  const IdeaCard = ({ idea, isFresh }) => {
    const alreadySaved = isFresh && ideas.find(i => i.id === idea.id);
    return (
      <div style={{ background: D.card, border: `1px solid ${idea.postType === "ad" ? accentColor + "44" : D.border}`, borderRadius: 10, padding: 16, borderTop: `2px solid ${idea.postType === "ad" ? accentColor : brandColor}` }}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 8, marginBottom: 8 }}>
          <div style={{ fontSize: 12, color: D.text, fontWeight: 600, flex: 1, lineHeight: 1.4 }}>{idea.title}</div>
          <Tag color={priColor[idea.priority] || D.textDim}>{idea.priority}</Tag>
        </div>
        <div style={{ display: "flex", gap: 4, flexWrap: "wrap", marginBottom: 10 }}>
          <Tag color={D.yellow}>{idea.format}</Tag>
          <Tag color={idea.postType === "ad" ? accentColor : brandColor}>{idea.postType === "ad" ? "📣 Ad" : "📱 SM"}</Tag>
          {!brand.hasCategories ? null : <Tag color={D.textDim}>{brand.categories.find(c => c.id === idea.category)?.name}</Tag>}
        </div>
        <div style={{ marginBottom: 6 }}>
          <span style={{ fontSize: 9, color: D.textDim }}>HOOK — </span>
          <span style={{ fontSize: 10, color: D.textMid, fontStyle: "italic" }}>"{idea.hook}"</span>
        </div>
        <div style={{ marginBottom: 6 }}>
          <span style={{ fontSize: 9, color: D.textDim }}>ANGLE — </span>
          <span style={{ fontSize: 10, color: D.textMid }}>{idea.angle}</span>
        </div>
        <div style={{ fontSize: 10, color: D.textDim, marginBottom: 12, lineHeight: 1.5 }}>{idea.whyItWorks}</div>
        <div style={{ display: "flex", gap: 6 }}>
          <Btn onClick={() => useIdea(idea)} color={brandColor} solid style={{ flex: 1, textAlign: "center", fontSize: 11 }}>
            ⚡ Write Post
          </Btn>
          {isFresh && !alreadySaved && (
            <Btn onClick={() => saveIdea(idea)} color={D.green} style={{ fontSize: 11 }}>Save</Btn>
          )}
          {!isFresh && (
            <Btn onClick={() => removeIdea(idea.id)} color={D.red} style={{ fontSize: 11 }}>Remove</Btn>
          )}
          {alreadySaved && <span style={{ fontSize: 10, color: D.green, alignSelf: "center" }}>✓ Saved</span>}
        </div>
      </div>
    );
  };

  return (
    <div>
      <SectionHdr title="Idea Engine" sub={`Generate ${postType === "ad" ? "Meta Ad" : "social media"} ideas for ${brand.shortName}`} />

      {/* Generate panel */}
      <Card title="Generate Ideas" style={{ marginBottom: 22 }} accent={brandColor}>
        <div style={{ marginBottom: 14 }}>
          <Label>Content Type</Label>
          <TypeToggle value={postType} onChange={setPostType} brandColor={brandColor} accentColor={accentColor} />
          <div style={{ fontSize: 10, color: D.textDim, marginTop: 7, lineHeight: 1.6 }}>
            {postType === "ad" ? "📣 Ad ideas — hook-first, conversion-focused, with clear value props and CTAs" : "📱 SM ideas — storytelling-first, emotional, community-building, organic-friendly"}
          </div>
        </div>

        {brand.hasCategories && (
          <div style={{ marginBottom: 14 }}>
            <Label>Category</Label>
            <div style={{ display: "flex", gap: 5 }}>
              {brand.categories.map(c => (
                <button key={c.id} onClick={() => setCatId(c.id)} style={{
                  flex: 1, padding: "7px 0", borderRadius: 7, border: "none", cursor: "pointer",
                  background: catId === c.id ? brandColor : D.surface,
                  color: catId === c.id ? "#fff" : D.textDim,
                  fontFamily: "inherit", fontSize: 11,
                }}>{c.name}</button>
              ))}
            </div>
          </div>
        )}

        <div style={{ display: "flex", gap: 10, alignItems: "flex-end" }}>
          <div>
            <Label>How many</Label>
            <select value={count} onChange={e => setCount(Number(e.target.value))} style={{ ...s.input, width: 110, marginBottom: 0 }}>
              {[3, 5, 8, 10].map(n => <option key={n} value={n}>{n} ideas</option>)}
            </select>
          </div>
          <Btn onClick={generate} disabled={loading} color={postType === "ad" ? accentColor : brandColor} solid style={{ padding: "9px 24px", fontSize: 12 }}>
            {loading ? "Generating…" : `⚡ Generate Ideas`}
          </Btn>
        </div>
        {error && <div style={{ color: D.red, fontSize: 11, marginTop: 10 }}>{error}</div>}
      </Card>

      {/* Fresh results */}
      {freshIdeas.length > 0 && (
        <div style={{ marginBottom: 28 }}>
          <div style={{ fontSize: 10, color: D.textDim, letterSpacing: "0.12em", textTransform: "uppercase", marginBottom: 12 }}>
            Fresh Ideas — Save the ones you like
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: 12 }}>
            {freshIdeas.map(idea => <IdeaCard key={idea.id} idea={idea} isFresh={true} />)}
          </div>
        </div>
      )}

      {/* Saved ideas bank */}
      <div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <div style={{ fontSize: 10, color: D.textDim, letterSpacing: "0.12em", textTransform: "uppercase" }}>
            Saved Idea Bank ({ideas.length})
          </div>
          {brand.hasCategories && (
            <div style={{ display: "flex", gap: 4 }}>
              <button onClick={() => setFilter("all")} style={{ padding: "4px 10px", borderRadius: 20, border: `1px solid ${filter === "all" ? brandColor : D.border}`, background: filter === "all" ? brandColor : "transparent", color: filter === "all" ? "#fff" : D.textDim, cursor: "pointer", fontSize: 9, fontFamily: "inherit" }}>All</button>
              {brand.categories.map(c => (
                <button key={c.id} onClick={() => setFilter(c.id)} style={{ padding: "4px 10px", borderRadius: 20, border: `1px solid ${filter === c.id ? brandColor : D.border}`, background: filter === c.id ? brandColor : "transparent", color: filter === c.id ? "#fff" : D.textDim, cursor: "pointer", fontSize: 9, fontFamily: "inherit" }}>{c.name}</button>
              ))}
            </div>
          )}
        </div>
        {savedIdeas.length === 0
          ? <Empty icon="✦" message="No ideas saved yet. Generate ideas above and save the ones you like — they'll live here for your team to pick up." />
          : (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: 12 }}>
              {savedIdeas.map(idea => <IdeaCard key={idea.id} idea={idea} isFresh={false} />)}
            </div>
          )}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// POST GENERATOR
// ─────────────────────────────────────────────────────────────
function PostGenerator({ brand, ideas, context, posts, setPosts, postType, setPostType, brandColor, accentColor, activeIdea, setActiveIdea }) {
  const [selIdea, setSelIdea] = useState(activeIdea);
  const [catId, setCatId] = useState(brand.categories[0].id);
  const [format, setFormat] = useState("Carousel");
  const [yourInput, setYourInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [output, setOutput] = useState(null);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [copiedSection, setCopiedSection] = useState("");

  const cat = brand.categories.find(c => c.id === (selIdea?.category || catId));
  const isAd = postType === "ad";

  // Pull relevant context
  const relevantCtx = context.filter(i => {
    if (i.category && i.category !== (selIdea?.category || catId)) return false;
    if (i.postType === "sm" && isAd) return false;
    if (i.postType === "ad" && !isAd) return false;
    return true;
  }).slice(0, 5);

  const generate = async () => {
    setLoading(true); setError(""); setOutput(null); setSaved(false);
    try {
      const ctxSummary = relevantCtx.length
        ? `\nBrand context to incorporate:\n${relevantCtx.map(i => `- [${i.type}] ${i.title}: ${(i.content || "").slice(0, 200)}`).join("\n")}`
        : "";

      const sys = `You are a senior ${isAd ? "performance marketing copywriter" : "social media copywriter"} for Indian brands. Write in the brand's exact voice. Return ONLY valid JSON. No markdown.`;

      const user = `Write a complete ${isAd ? "META AD" : "social media post"} for ${brand.name}.

${selIdea
          ? `Brief from idea bank:
Title: ${selIdea.title}
Hook: ${selIdea.hook}
Format: ${selIdea.format}
Objective: ${selIdea.objective}
Angle: ${selIdea.angle}`
          : `Format: ${format}
Category: ${cat.name}`}

${yourInput.trim() ? `\nTeam's specific input (incorporate this):\n${yourInput}` : ""}

Brand tone: ${brand.tone}
Example of their voice: "${brand.exampleCopy}"
Brand hashtags: ${brand.hashtags}
Audience: ${cat.audience}
Goals: ${cat.goals}
Key brand themes: ${cat.brandThemes.join(", ")}
${ctxSummary}

${isAd
          ? `AD REQUIREMENTS:
- Write 3 headline variations (max 40 chars each, punchy)
- Write 3 primary text variations — Angle 1: Aspiration, Angle 2: Social Proof, Angle 3: Urgency/FOMO
- Each with its own hook and CTA
- Keep copy tight and direct — this is paid media`
          : `SM REQUIREMENTS:
- Warm, engaging, in the brand's voice
- Line breaks for readability
- Emojis that feel natural not forced
- Soft CTA at the end`}

Return JSON:
{
  "objective": "what this post achieves",
  "caption": "main caption",
  ${isAd ? `"headlines": ["h1","h2","h3"],
  "primaryTexts": [{"angle":"Aspiration","copy":"..."},{"angle":"Social Proof","copy":"..."},{"angle":"Urgency","copy":"..."}],
  "linkDescription": "link preview text",` : ""}
  "onImageText": "max 8 words for the graphic",
  "carouselSlides": [{"slide":1,"headline":"...","body":"..."}],
  "reelScript": "with [VISUAL] and [VO] markers if reel",
  "visualDirection": "detailed designer brief — layout, photography style, colors, typography",
  "aiImagePrompt": "detailed prompt for AI image generation",
  "cta": "call to action",
  "hashtags": "hashtag string",
  "alternateHooks": ["hook2","hook3"],
  "designerNotes": "anything specific the designer must know"
}`;

      const text = await callClaude(sys, user, 2000);
      setOutput(parseJSON(text));
    } catch (e) { setError("Generation failed: " + e.message); }
    setLoading(false);
  };

  const savePost = () => {
    if (!output) return;
    const post = {
      id: Date.now(), brand: brand.id, category: selIdea?.category || catId,
      postType, format: selIdea?.format || format,
      title: selIdea?.title || (yourInput.slice(0, 60) || "Custom Post"),
      yourInput, ...output,
      status: "Draft", createdAt: new Date().toISOString(),
    };
    setPosts(p => [post, ...p]);
    setSaved(true);
  };

  const copy = (text, section) => {
    navigator.clipboard.writeText(text);
    setCopiedSection(section);
    setTimeout(() => setCopiedSection(""), 2000);
  };

  const copyFullBrief = () => {
    if (!output) return;
    const parts = [
      `POST BRIEF — ${brand.shortName}`,
      `Type: ${isAd ? "Meta Ad" : "Social Media Post"} · Format: ${selIdea?.format || format}`,
      `Category: ${cat.name}`,
      `\n── CAPTION ──`,
      output.caption,
      isAd && output.headlines ? `\n── HEADLINES ──\n${output.headlines.join("\n")}` : "",
      isAd && output.primaryTexts ? `\n── AD COPY VARIATIONS ──\n${output.primaryTexts.map(p => `[${p.angle}]\n${p.copy}`).join("\n\n")}` : "",
      `\n── ON-IMAGE TEXT ──`,
      output.onImageText,
      output.carouselSlides?.length ? `\n── CAROUSEL SLIDES ──\n${output.carouselSlides.map(s => `Slide ${s.slide}: ${s.headline}\n${s.body}`).join("\n\n")}` : "",
      `\n── CTA ──`,
      output.cta,
      `\n── HASHTAGS ──`,
      output.hashtags,
      `\n── VISUAL DIRECTION (FOR DESIGNER) ──`,
      output.visualDirection,
      output.designerNotes ? `\nDesigner Notes: ${output.designerNotes}` : "",
      `\n── AI IMAGE PROMPT ──`,
      output.aiImagePrompt,
    ].filter(Boolean).join("\n");
    copy(parts, "full");
  };

  return (
    <div>
      <SectionHdr title="Post Generator" sub={`Write complete ${isAd ? "Meta Ad copy" : "social media post"} for ${brand.shortName}`} />

      <div style={{ display: "grid", gridTemplateColumns: "300px 1fr", gap: 20, alignItems: "start" }}>

        {/* LEFT PANEL */}
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>

          <Card title="Content Type" accent={isAd ? accentColor : brandColor}>
            <TypeToggle value={postType} onChange={setPostType} brandColor={brandColor} accentColor={accentColor} />
            <div style={{ fontSize: 10, color: D.textDim, marginTop: 8, lineHeight: 1.6 }}>
              {isAd ? "Produces 3 headline variations + 3 full copy variations with different emotional angles" : "Produces warm storytelling copy, carousel slides, and reel scripts"}
            </div>
          </Card>

          {brand.hasCategories && (
            <Card title="Category">
              <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                {brand.categories.map(c => (
                  <button key={c.id} onClick={() => { setCatId(c.id); setSelIdea(null); }} style={{
                    textAlign: "left", padding: "8px 12px", borderRadius: 7, border: "none", cursor: "pointer",
                    background: (selIdea?.category || catId) === c.id ? brandColor : D.surface,
                    color: (selIdea?.category || catId) === c.id ? "#fff" : D.textDim,
                    fontFamily: "inherit", fontSize: 11,
                  }}>{c.name}</button>
                ))}
              </div>
            </Card>
          )}

          {/* Idea selector */}
          <Card title="Starting Point">
            {selIdea ? (
              <div style={{ background: brandColor + "11", border: `1px solid ${brandColor}33`, borderRadius: 7, padding: 10 }}>
                <div style={{ fontSize: 11, color: D.text, fontWeight: 600, marginBottom: 4 }}>{selIdea.title}</div>
                <div style={{ fontSize: 10, color: D.textDim }}>{selIdea.format} · {selIdea.postType === "ad" ? "Meta Ad" : "Social Media"}</div>
                <button onClick={() => { setSelIdea(null); setActiveIdea(null); }} style={{ background: "none", border: "none", color: D.red, fontSize: 10, cursor: "pointer", padding: "6px 0 0", fontFamily: "inherit" }}>× Clear — start fresh instead</button>
              </div>
            ) : (
              <div>
                <Sel label="Format" value={format} onChange={setFormat} options={["Single Image", "Carousel", "Reel", "Story"]} />
                {ideas.filter(i => !brand.hasCategories || i.category === catId).length > 0 && (
                  <div>
                    <Label>Or pick from saved ideas</Label>
                    <div style={{ maxHeight: 150, overflowY: "auto", borderRadius: 7, border: `1px solid ${D.border}` }}>
                      {ideas.filter(i => !brand.hasCategories || i.category === catId).slice(0, 8).map(idea => (
                        <button key={idea.id} onClick={() => { setSelIdea(idea); setPostType(idea.postType); }}
                          style={{ display: "block", width: "100%", textAlign: "left", background: "none", border: "none", borderBottom: `1px solid ${D.border}`, color: D.textDim, padding: "8px 10px", cursor: "pointer", fontSize: 10, fontFamily: "inherit" }}>
                          <span style={{ color: idea.postType === "ad" ? accentColor : brandColor }}>{idea.postType === "ad" ? "📣" : "📱"}</span> {idea.title}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </Card>

          {/* YOUR INPUT — prominent */}
          <Card title="Your Input" accent={D.yellow}>
            <div style={{ fontSize: 10, color: D.textMid, lineHeight: 1.6, marginBottom: 10 }}>
              Add specific ideas, details, dates, names, campaigns, or directions. The more specific you are, the better the output.
            </div>
            <Inp value={yourInput} onChange={setYourInput}
              placeholder={`e.g. "${brand.id === "sanskriti" ? "Mention the new robotics lab opening in June. Feature a student named Aanya from Grade 8 who won the state science fair." : "Highlight the new Fe-500D grade launch. Focus on earthquake resistance for apartment builders in Hyderabad."}"`}
              rows={6} />
            {relevantCtx.length > 0 && (
              <div>
                <Label>Context being used ({relevantCtx.length} items)</Label>
                {relevantCtx.map(i => <div key={i.id} style={{ fontSize: 9, color: D.green, padding: "2px 0" }}>✓ {i.title}</div>)}
              </div>
            )}
          </Card>

          <Btn onClick={generate} disabled={loading} color={isAd ? accentColor : brandColor} solid full style={{ padding: "11px", fontSize: 13 }}>
            {loading ? "Writing…" : isAd ? "⚡ Generate Meta Ad" : "⚡ Generate Post"}
          </Btn>
          {error && <div style={{ color: D.red, fontSize: 11, lineHeight: 1.6 }}>{error}</div>}
        </div>

        {/* RIGHT PANEL — OUTPUT */}
        <div>
          {!output && !loading && (
            <div style={{ background: D.card, border: `1px dashed ${D.border}`, borderRadius: 10, padding: "60px 30px", textAlign: "center" }}>
              <div style={{ fontSize: 32, marginBottom: 12, opacity: 0.1 }}>⚡</div>
              <div style={{ fontSize: 13, color: D.textDim }}>Your output will appear here</div>
              <div style={{ fontSize: 11, color: D.textDim, marginTop: 6 }}>Add your input on the left and click Generate</div>
            </div>
          )}
          {loading && (
            <div style={{ background: D.card, border: `1px solid ${D.border}`, borderRadius: 10, padding: "60px 30px", textAlign: "center" }}>
              <div style={{ fontSize: 13, color: brandColor }}>Writing your {isAd ? "Meta ad" : "post"}…</div>
              <div style={{ fontSize: 10, color: D.textDim, marginTop: 6 }}>Crafting copy in {brand.shortName}'s voice</div>
            </div>
          )}

          {output && (
            <div>
              {/* Action bar */}
              <div style={{ display: "flex", gap: 8, marginBottom: 16, flexWrap: "wrap" }}>
                <Btn onClick={copyFullBrief} color={D.yellow} solid style={{ fontSize: 12 }}>
                  {copiedSection === "full" ? "✓ Copied!" : "📋 Copy Full Brief"}
                </Btn>
                <Btn onClick={savePost} color={D.green} solid style={{ fontSize: 12 }}>
                  {saved ? "✓ Saved!" : "Save Post"}
                </Btn>
                {saved && <Tag color={D.green}>Saved as Draft</Tag>}
              </div>

              {/* AD HEADLINES */}
              {isAd && output.headlines && (
                <Card title="Headlines — 3 Variations" style={{ marginBottom: 12 }} accent={accentColor}>
                  {output.headlines.map((h, i) => (
                    <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 0", borderBottom: `1px solid ${D.border}` }}>
                      <span style={{ fontSize: 14, color: accentColor, fontWeight: 600 }}>{h}</span>
                      <button onClick={() => copy(h, `h${i}`)} style={{ background: "none", border: `1px solid ${D.border}`, color: D.textDim, borderRadius: 5, padding: "2px 8px", cursor: "pointer", fontSize: 9, fontFamily: "inherit" }}>
                        {copiedSection === `h${i}` ? "✓" : "copy"}
                      </button>
                    </div>
                  ))}
                </Card>
              )}

              {/* AD COPY VARIATIONS */}
              {isAd && output.primaryTexts && (
                <div style={{ marginBottom: 12 }}>
                  <div style={{ fontSize: 10, color: D.textDim, letterSpacing: "0.12em", textTransform: "uppercase", marginBottom: 10 }}>Ad Copy — 3 Variations</div>
                  {output.primaryTexts.map((p, i) => {
                    const angleColor = i === 0 ? D.orange : i === 1 ? D.green : D.purple;
                    return (
                      <Card key={i} style={{ marginBottom: 10 }}>
                        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 10 }}>
                          <Tag color={angleColor}>{p.angle}</Tag>
                          <button onClick={() => copy(p.copy, `pt${i}`)} style={{ background: "none", border: `1px solid ${D.border}`, color: D.textDim, borderRadius: 5, padding: "2px 8px", cursor: "pointer", fontSize: 9, fontFamily: "inherit" }}>
                            {copiedSection === `pt${i}` ? "✓ Copied" : "copy"}
                          </button>
                        </div>
                        <pre style={{ fontSize: 11, color: D.textMid, lineHeight: 1.8, whiteSpace: "pre-wrap", fontFamily: "inherit", margin: 0 }}>{p.copy}</pre>
                      </Card>
                    );
                  })}
                </div>
              )}

              {/* SM CAPTION */}
              {!isAd && output.caption && (
                <Card title="Caption" style={{ marginBottom: 12 }} accent={brandColor}>
                  <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 8 }}>
                    <button onClick={() => copy(output.caption, "caption")} style={{ background: "none", border: `1px solid ${D.border}`, color: D.textDim, borderRadius: 5, padding: "3px 10px", cursor: "pointer", fontSize: 9, fontFamily: "inherit" }}>
                      {copiedSection === "caption" ? "✓ Copied" : "copy"}
                    </button>
                  </div>
                  <pre style={{ fontSize: 12, color: D.textMid, lineHeight: 1.9, whiteSpace: "pre-wrap", fontFamily: "inherit", margin: 0 }}>{output.caption}</pre>
                </Card>
              )}

              {/* ON-IMAGE + CTA */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 12 }}>
                <Card title="On-Image Text">
                  <div style={{ fontSize: 16, color: D.yellow, fontWeight: 700, lineHeight: 1.3 }}>{output.onImageText}</div>
                </Card>
                <Card title="CTA">
                  <div style={{ fontSize: 12, color: D.green, fontWeight: 600 }}>{output.cta}</div>
                  {isAd && output.linkDescription && <div style={{ fontSize: 10, color: D.textDim, marginTop: 6 }}>Link preview: {output.linkDescription}</div>}
                </Card>
              </div>

              {/* CAROUSEL */}
              {output.carouselSlides?.length > 0 && (
                <Card title={`Carousel — ${output.carouselSlides.length} Slides`} style={{ marginBottom: 12 }}>
                  {output.carouselSlides.map(sl => (
                    <div key={sl.slide} style={{ padding: "10px 0", borderBottom: `1px solid ${D.border}` }}>
                      <div style={{ fontSize: 9, color: D.textDim, marginBottom: 4, letterSpacing: "0.1em" }}>SLIDE {sl.slide}</div>
                      <div style={{ fontSize: 12, color: D.text, fontWeight: 600 }}>{sl.headline}</div>
                      <div style={{ fontSize: 11, color: D.textMid, marginTop: 4 }}>{sl.body}</div>
                    </div>
                  ))}
                </Card>
              )}

              {/* REEL SCRIPT */}
              {output.reelScript && (
                <Card title="Reel Script" style={{ marginBottom: 12 }}>
                  <pre style={{ fontSize: 11, color: D.textMid, lineHeight: 1.8, whiteSpace: "pre-wrap", fontFamily: "inherit", margin: 0 }}>{output.reelScript}</pre>
                </Card>
              )}

              {/* DESIGNER BRIEF */}
              <Card title="Designer Brief" style={{ marginBottom: 12 }} accent={D.purple}>
                <div style={{ fontSize: 11, color: D.textMid, lineHeight: 1.7, marginBottom: 10 }}>{output.visualDirection}</div>
                {output.designerNotes && <div style={{ fontSize: 10, color: D.textDim, fontStyle: "italic", background: D.bg, padding: 10, borderRadius: 6 }}>📌 {output.designerNotes}</div>}
              </Card>

              {/* AI IMAGE PROMPT */}
              <Card title="AI Image Prompt" style={{ marginBottom: 12 }}>
                <div style={{ fontSize: 10, color: D.purple, lineHeight: 1.6, fontFamily: "monospace", background: D.bg, padding: 12, borderRadius: 6, marginBottom: 8 }}>{output.aiImagePrompt}</div>
                <button onClick={() => copy(output.aiImagePrompt, "prompt")} style={{ background: "none", border: `1px solid ${D.border}`, color: D.textDim, borderRadius: 5, padding: "3px 10px", cursor: "pointer", fontSize: 9, fontFamily: "inherit" }}>
                  {copiedSection === "prompt" ? "✓ Copied" : "copy prompt"}
                </button>
              </Card>

              {/* HASHTAGS */}
              <Card title="Hashtags" style={{ marginBottom: 12 }}>
                <div style={{ fontSize: 11, color: brandColor, fontFamily: "monospace", lineHeight: 1.6 }}>{output.hashtags}</div>
                <button onClick={() => copy(output.hashtags, "tags")} style={{ background: "none", border: `1px solid ${D.border}`, color: D.textDim, borderRadius: 5, padding: "3px 10px", cursor: "pointer", fontSize: 9, fontFamily: "inherit", marginTop: 8 }}>
                  {copiedSection === "tags" ? "✓" : "copy"}
                </button>
              </Card>

              {/* ALTERNATE HOOKS */}
              {output.alternateHooks?.length > 0 && (
                <Card title="Alternate Hooks">
                  {output.alternateHooks.map((h, i) => (
                    <div key={i} style={{ fontSize: 11, color: D.textMid, borderBottom: `1px solid ${D.border}`, padding: "8px 0", fontStyle: "italic" }}>"{h}"</div>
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
// SAVED POSTS
// ─────────────────────────────────────────────────────────────
function SavedPosts({ brand, posts, setPosts, brandColor, accentColor, goTo }) {
  const [expanded, setExpanded] = useState(null);
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterType, setFilterType] = useState("all");
  const [search, setSearch] = useState("");
  const [copiedId, setCopiedId] = useState(null);

  const STATUSES = ["Draft", "Brief Sent", "In Design", "In Review", "Approved", "Posted"];
  const STATUS_COLORS = { "Draft": D.yellow, "Brief Sent": D.purple, "In Design": accentColor, "In Review": D.orange, "Approved": D.green, "Posted": "#059669" };

  const filtered = posts.filter(p => {
    if (filterStatus !== "all" && p.status !== filterStatus) return false;
    if (filterType !== "all" && p.postType !== filterType) return false;
    if (search && !p.title?.toLowerCase().includes(search.toLowerCase()) && !p.caption?.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const updateStatus = (id, status) => setPosts(p => p.map(post => post.id === id ? { ...post, status } : post));
  const remove = (id) => { setPosts(p => p.filter(post => post.id !== id)); if (expanded === id) setExpanded(null); };

  const copyBrief = (post) => {
    const parts = [
      `POST BRIEF — ${brand.shortName}`,
      `${post.postType === "ad" ? "Meta Ad" : "Social Media"} · ${post.format}`,
      post.caption ? `\n── CAPTION ──\n${post.caption}` : "",
      post.headlines ? `\n── HEADLINES ──\n${post.headlines.join("\n")}` : "",
      post.primaryTexts ? `\n── AD COPY ──\n${post.primaryTexts.map(p => `[${p.angle}]\n${p.copy}`).join("\n\n")}` : "",
      `\n── ON-IMAGE TEXT ──\n${post.onImageText}`,
      `\n── CTA ──\n${post.cta}`,
      `\n── VISUAL DIRECTION ──\n${post.visualDirection}`,
      post.designerNotes ? `\nDesigner Notes: ${post.designerNotes}` : "",
      `\n── AI IMAGE PROMPT ──\n${post.aiImagePrompt}`,
      `\n── HASHTAGS ──\n${post.hashtags}`,
    ].filter(Boolean).join("\n");
    navigator.clipboard.writeText(parts);
    setCopiedId(post.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div>
      <SectionHdr title="Saved Posts" sub={`${posts.length} posts saved for ${brand.shortName}`} />

      {/* Filters */}
      <div style={{ display: "flex", gap: 6, marginBottom: 16, flexWrap: "wrap", alignItems: "center" }}>
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search posts…" style={{ ...s.input, width: 180, padding: "6px 10px", marginBottom: 0 }} />
        <div style={{ width: 1, height: 20, background: D.border }} />
        {["all", "sm", "ad"].map(t => (
          <button key={t} onClick={() => setFilterType(t)} style={{
            padding: "5px 12px", borderRadius: 20, border: `1px solid ${filterType === t ? (t === "ad" ? accentColor : brandColor) : D.border}`,
            background: filterType === t ? (t === "ad" ? accentColor : brandColor) + "22" : "transparent",
            color: filterType === t ? (t === "ad" ? accentColor : brandColor) : D.textDim,
            cursor: "pointer", fontSize: 10, fontFamily: "inherit",
          }}>{t === "all" ? "All" : t === "ad" ? "📣 Ads" : "📱 SM"}</button>
        ))}
        <div style={{ width: 1, height: 20, background: D.border }} />
        {["all", ...STATUSES].map(st => {
          const n = st === "all" ? posts.length : posts.filter(p => p.status === st).length;
          if (n === 0 && st !== "all") return null;
          return (
            <button key={st} onClick={() => setFilterStatus(st)} style={{
              padding: "5px 12px", borderRadius: 20, border: `1px solid ${filterStatus === st ? (STATUS_COLORS[st] || brandColor) : D.border}`,
              background: filterStatus === st ? (STATUS_COLORS[st] || brandColor) + "22" : "transparent",
              color: filterStatus === st ? (STATUS_COLORS[st] || brandColor) : D.textDim,
              cursor: "pointer", fontSize: 10, fontFamily: "inherit",
            }}>{st === "all" ? `All (${n})` : `${st} (${n})`}</button>
          );
        })}
      </div>

      {filtered.length === 0
        ? <Empty icon="⊡" message="No posts yet. Generate posts and save them from the Post Generator — they'll all live here." />
        : (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {filtered.map(post => (
              <div key={post.id} style={{ background: D.card, border: `1px solid ${D.border}`, borderRadius: 10, overflow: "hidden", borderLeft: `3px solid ${post.postType === "ad" ? accentColor : brandColor}` }}>

                {/* Row */}
                <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 16px", cursor: "pointer" }} onClick={() => setExpanded(expanded === post.id ? null : post.id)}>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 11, color: D.text, fontWeight: 600, marginBottom: 4 }}>{post.title}</div>
                    <div style={{ display: "flex", gap: 5, flexWrap: "wrap" }}>
                      <Tag color={post.postType === "ad" ? accentColor : brandColor}>{post.postType === "ad" ? "📣 Ad" : "📱 SM"}</Tag>
                      <Tag color={D.textDim}>{post.format}</Tag>
                      {brand.hasCategories && <Tag color={D.textDim}>{brand.categories.find(c => c.id === post.category)?.name}</Tag>}
                      <span style={{ fontSize: 9, color: D.textDim, alignSelf: "center" }}>{new Date(post.createdAt).toLocaleDateString("en-IN")}</span>
                    </div>
                  </div>
                  <span style={{ background: (STATUS_COLORS[post.status] || D.textDim) + "22", color: STATUS_COLORS[post.status] || D.textDim, border: `1px solid ${(STATUS_COLORS[post.status] || D.textDim)}44`, borderRadius: 20, padding: "2px 10px", fontSize: 10, flexShrink: 0 }}>{post.status}</span>
                  <span style={{ color: D.textDim, fontSize: 11 }}>{expanded === post.id ? "▲" : "▼"}</span>
                </div>

                {/* Expanded */}
                {expanded === post.id && (
                  <div style={{ borderTop: `1px solid ${D.border}`, padding: "16px 18px" }}>
                    {/* Actions */}
                    <div style={{ display: "flex", gap: 8, marginBottom: 16, flexWrap: "wrap" }}>
                      <Btn onClick={() => copyBrief(post)} color={D.yellow} solid style={{ fontSize: 11 }}>
                        {copiedId === post.id ? "✓ Copied!" : "📋 Copy Full Brief"}
                      </Btn>
                      <Btn onClick={() => remove(post.id)} color={D.red} style={{ fontSize: 11 }}>Delete</Btn>
                    </div>

                    {/* Caption / ad copy */}
                    {post.caption && (
                      <div style={{ marginBottom: 14 }}>
                        <Label>Caption</Label>
                        <pre style={{ fontSize: 11, color: D.textMid, lineHeight: 1.8, whiteSpace: "pre-wrap", fontFamily: "inherit", margin: 0 }}>{post.caption}</pre>
                      </div>
                    )}
                    {post.headlines && (
                      <div style={{ marginBottom: 14 }}>
                        <Label>Headlines</Label>
                        {post.headlines.map((h, i) => <div key={i} style={{ fontSize: 13, color: accentColor, fontWeight: 600, padding: "4px 0", borderBottom: `1px solid ${D.border}` }}>{h}</div>)}
                      </div>
                    )}
                    {post.carouselSlides?.length > 0 && (
                      <div style={{ marginBottom: 14 }}>
                        <Label>Carousel Slides</Label>
                        {post.carouselSlides.map(sl => (
                          <div key={sl.slide} style={{ padding: "8px 0", borderBottom: `1px solid ${D.border}` }}>
                            <div style={{ fontSize: 9, color: D.textDim }}>SLIDE {sl.slide}</div>
                            <div style={{ fontSize: 11, color: D.text, fontWeight: 600 }}>{sl.headline}</div>
                            <div style={{ fontSize: 10, color: D.textMid }}>{sl.body}</div>
                          </div>
                        ))}
                      </div>
                    )}
                    {post.visualDirection && (
                      <div style={{ marginBottom: 14 }}>
                        <Label>Visual Direction</Label>
                        <p style={{ fontSize: 11, color: D.textMid, margin: 0, lineHeight: 1.7 }}>{post.visualDirection}</p>
                      </div>
                    )}
                    {post.yourInput && (
                      <div style={{ marginBottom: 14, background: D.bg, padding: 10, borderRadius: 6 }}>
                        <Label>Original Team Input</Label>
                        <p style={{ fontSize: 10, color: D.textDim, margin: 0, fontStyle: "italic" }}>{post.yourInput}</p>
                      </div>
                    )}

                    {/* Status update */}
                    <div>
                      <Label>Update Status</Label>
                      <div style={{ display: "flex", gap: 5, flexWrap: "wrap" }}>
                        {STATUSES.map(st => (
                          <button key={st} onClick={() => updateStatus(post.id, st)} style={{
                            padding: "4px 10px", borderRadius: 20, border: `1px solid ${post.status === st ? STATUS_COLORS[st] : D.border}`,
                            background: post.status === st ? STATUS_COLORS[st] + "22" : "transparent",
                            color: post.status === st ? STATUS_COLORS[st] : D.textDim,
                            cursor: "pointer", fontSize: 9, fontFamily: "inherit",
                          }}>{st}</button>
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

// TypeToggle used inside components needs to be defined here
function TypeToggle({ value, onChange, brandColor, accentColor }) {
  return (
    <div style={{ display: "flex", background: D.surface, border: `1px solid ${D.border}`, borderRadius: 8, padding: 3, gap: 3 }}>
      {[{ v: "sm", l: "📱 Social Media" }, { v: "ad", l: "📣 Meta Ad" }].map(opt => (
        <button key={opt.v} onClick={() => onChange(opt.v)} style={{
          flex: 1, padding: "7px 10px", borderRadius: 6, border: "none", cursor: "pointer",
          fontSize: 11, fontFamily: "inherit", transition: "all 0.2s",
          background: value === opt.v ? (opt.v === "ad" ? accentColor : brandColor) : "transparent",
          color: value === opt.v ? "#fff" : D.textDim,
          fontWeight: value === opt.v ? 600 : 400,
        }}>{opt.l}</button>
      ))}
    </div>
  );
}