/* ═══════════════════════════════════════════════════════════════
   DIVYAM — agents.js
   6 Intelligence Agents + Bhagavad Gita Knowledge Feature
   Loaded AFTER script.js — adds panels into the Knowledge Page
   Does NOT modify any existing code.
═══════════════════════════════════════════════════════════════ */

(function DivyamAgents() {

  /* ─────────────────────────────────────────────────────
     AGENT 1 — INTENT AGENT
     Detects search category using keyword rules
  ───────────────────────────────────────────────────── */
  var INTENT_RULES = [
    { cat: "shopping",    icon: "🛒", color: "#FF9900",
      kw: ["buy","price","cheap","deal","discount","order","shop","cost","purchase","offer","sale","under ₹","under rs","flipkart","amazon","myntra","deliver","shipping","coupon","emi","review of"] },
    { cat: "tutorial",   icon: "🎓", color: "#7C3AED",
      kw: ["how to","tutorial","learn","guide","step by step","course","beginner","explained","introduction to","basics of","getting started","tips for","tricks","walkthrough","do i","should i","can i"] },
    { cat: "programming",icon: "💻", color: "#F48024",
      kw: ["error","bug","exception","undefined","null pointer","syntax","debug","code","function","api","library","framework","npm","pip","import","class","array","loop","async","await","promise","react","python","javascript","java","c++","rust","golang","sql","database","git","docker"] },
    { cat: "discussion",  icon: "💬", color: "#FF4500",
      kw: ["vs","versus","better","opinion","thoughts","recommend","which","should i","reddit","community","experience","review","pros cons","difference","compare","worth it","alternatives","best"] },
    { cat: "knowledge",   icon: "📖", color: "#3366CC",
      kw: ["what is","who is","when was","where is","why does","define","meaning of","history of","biography","facts about","origin of","explain","describe","tell me about","wikipedia","how does","science","theory"] },
    { cat: "spiritual",   icon: "🕉️", color: "#D97706",
      kw: ["bhagavad gita","gita","krishna","arjuna","vedas","upanishad","dharma","karma","yoga","moksha","atman","brahman","meditation","mantra","sloka","verse","spiritual","hinduism","vedic","advaita","scripture","philosophy of life","soul","consciousness","self-realization","enlightenment"] },
    { cat: "video",       icon: "▶️", color: "#FF0000",
      kw: ["watch","video","youtube","song","music","trailer","movie","episode","playlist","stream","podcast","listen","reel","shorts","vlog","interview","documentary"] },
    { cat: "local",       icon: "🗺️", color: "#34A853",
      kw: ["near me","nearby","location","restaurant","cafe","hospital","bank","atm","petrol","route","distance","navigate","directions","open now","phone number of","address of"] }
  ];

  function detectIntent(query) {
    var q = query.toLowerCase();
    var best = null, bestScore = 0;
    INTENT_RULES.forEach(function(rule) {
      var score = 0;
      rule.kw.forEach(function(kw) { if (q.includes(kw)) score += kw.split(" ").length; });
      if (score > bestScore) { bestScore = score; best = rule; }
    });
    return best || { cat: "general", icon: "🔍", color: "#4285F4" };
  }

  /* ─────────────────────────────────────────────────────
     AGENT 2 — ROUTING AGENT
     Determines best platforms for the query
  ───────────────────────────────────────────────────── */
  var PLATFORM_ROUTES = {
    shopping:    ["amazon","flipkart","myntra","google"],
    tutorial:    ["youtube","google","reddit","stackoverflow"],
    programming: ["stackoverflow","github","google","reddit"],
    discussion:  ["reddit","google","youtube","wikipedia"],
    knowledge:   ["wikipedia","google","youtube","reddit"],
    spiritual:   ["wikipedia","youtube","google","reddit"],
    video:       ["youtube","google","reddit","amazon"],
    local:       ["maps","google","reddit","amazon"],
    general:     ["google","wikipedia","youtube","reddit"]
  };

  function getRoutingRecommendations(intent, query) {
    var routes = PLATFORM_ROUTES[intent.cat] || PLATFORM_ROUTES.general;
    var P_DATA = {
      amazon:       { name:"Amazon",       emoji:"🛒", color:"#FF9900", url: function(q){ return "https://www.amazon.in/s?k="+encodeURIComponent(q); }, reason:"Best for products & pricing" },
      flipkart:     { name:"Flipkart",     emoji:"🛍️", color:"#2874F0", url: function(q){ return "https://www.flipkart.com/search?q="+encodeURIComponent(q); }, reason:"Indian shopping & EMI offers" },
      myntra:       { name:"Myntra",       emoji:"👗", color:"#FF3F6C", url: function(q){ return "https://www.myntra.com/"+encodeURIComponent(q); }, reason:"Fashion & lifestyle" },
      youtube:      { name:"YouTube",      emoji:"▶️", color:"#FF0000", url: function(q){ return "https://www.youtube.com/results?search_query="+encodeURIComponent(q); }, reason:"Video tutorials & content" },
      google:       { name:"Google",       emoji:"🔍", color:"#4285F4", url: function(q){ return "https://www.google.com/search?q="+encodeURIComponent(q); }, reason:"Broad web search" },
      maps:         { name:"Maps",         emoji:"🗺️", color:"#34A853", url: function(q){ return "https://www.google.com/maps/search/"+encodeURIComponent(q); }, reason:"Local places & directions" },
      stackoverflow:{ name:"StackOverflow",emoji:"📋", color:"#F48024", url: function(q){ return "https://stackoverflow.com/search?q="+encodeURIComponent(q); }, reason:"Developer Q&A" },
      reddit:       { name:"Reddit",       emoji:"🔴", color:"#FF4500", url: function(q){ return "https://www.reddit.com/search/?q="+encodeURIComponent(q); }, reason:"Community opinions & discussions" },
      github:       { name:"GitHub",       emoji:"🐙", color:"#24292e", url: function(q){ return "https://github.com/search?q="+encodeURIComponent(q); }, reason:"Code, libraries & repos" },
      wikipedia:    { name:"Wikipedia",    emoji:"📖", color:"#3366CC", url: function(q){ return "https://en.wikipedia.org/wiki/Special:Search?search="+encodeURIComponent(q); }, reason:"Encyclopedia & facts" }
    };
    return routes.map(function(id) { return Object.assign({ id: id }, P_DATA[id] || { name:id, emoji:"🔍", color:"#888", reason:"Search here", url: function(q){ return "https://www.google.com/search?q="+encodeURIComponent(q); } }); });
  }

  /* ─────────────────────────────────────────────────────
     AGENT 3 — KNOWLEDGE AGENT (Wikipedia fast-extract)
     Wrapped around existing fetchWikiSummary — enhances
     the result with entity type tagging
  ───────────────────────────────────────────────────── */
  function classifyKnowledgeEntity(summary) {
    if (!summary) return null;
    var t = (summary.text || "").toLowerCase();
    if (t.includes("born") || t.includes("is an") && t.includes("politician") || t.includes("actor") || t.includes("singer") || t.includes("author")) return { label:"Person", icon:"👤" };
    if (t.includes("city") || t.includes("country") || t.includes("capital") || t.includes("located in")) return { label:"Place", icon:"🌍" };
    if (t.includes("company") || t.includes("corporation") || t.includes("founded in") || t.includes("headquartered")) return { label:"Organization", icon:"🏢" };
    if (t.includes("film") || t.includes("album") || t.includes("novel") || t.includes("directed by") || t.includes("published")) return { label:"Creative Work", icon:"🎭" };
    if (t.includes("species") || t.includes("animal") || t.includes("plant") || t.includes("organism")) return { label:"Living Thing", icon:"🌿" };
    if (t.includes("mathematics") || t.includes("physics") || t.includes("chemistry") || t.includes("scientific")) return { label:"Science", icon:"🔬" };
    return { label:"Concept", icon:"💡" };
  }

  /* ─────────────────────────────────────────────────────
     AGENT 4 — DISCOVERY AGENT
     Generates expanded related topics using Wikipedia's
     "links" endpoint (real API, no key needed)
  ───────────────────────────────────────────────────── */
  async function fetchDiscoveryTopics(query) {
    try {
      /* Step 1: resolve exact page title */
      var searchUrl = "https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=" +
        encodeURIComponent(query) + "&srlimit=1&format=json&origin=*";
      var sr = await fetch(searchUrl);
      var sd = await sr.json();
      if (!sd.query || !sd.query.search || !sd.query.search.length) return null;
      var title = sd.query.search[0].title;

      /* Step 2: get internal links from that page */
      var linksUrl = "https://en.wikipedia.org/w/api.php?action=query&titles=" +
        encodeURIComponent(title) + "&prop=links&pllimit=30&plnamespace=0&format=json&origin=*";
      var lr = await fetch(linksUrl);
      var ld = await lr.json();
      var pages = ld.query && ld.query.pages ? ld.query.pages : {};
      var links = [];
      for (var pid in pages) {
        var pg = pages[pid];
        if (pg.links) {
          pg.links.forEach(function(l) {
            /* Filter out meta / disambiguation pages */
            if (l.title && !l.title.includes(":") && !l.title.toLowerCase().includes("disambiguation")) {
              links.push(l.title);
            }
          });
        }
      }
      /* Return up to 10 varied related topics */
      return links.slice(0, 10);
    } catch(e) { return null; }
  }

  /* ─────────────────────────────────────────────────────
     AGENT 5 — PLATFORM INSIGHT AGENT
     Fetches real previews/metadata from platforms
     Uses DuckDuckGo Instant Answer API (free, no key)
  ───────────────────────────────────────────────────── */
  async function fetchPlatformInsights(query, intent) {
    try {
      var url = "https://api.duckduckgo.com/?q=" + encodeURIComponent(query) +
        "&format=json&no_html=1&skip_disambig=1";
      var r = await fetch(url);
      var d = await r.json();
      var insights = [];

      if (d.AbstractText) {
        insights.push({ platform:"Web", icon:"🌐", content: d.AbstractText.slice(0, 180), source: d.AbstractSource || "DuckDuckGo" });
      }
      if (d.Answer) {
        insights.push({ platform:"Instant Answer", icon:"⚡", content: d.Answer, source: "DuckDuckGo" });
      }
      if (d.RelatedTopics && d.RelatedTopics.length) {
        d.RelatedTopics.slice(0, 3).forEach(function(rt) {
          if (rt.Text && rt.FirstURL) {
            insights.push({ platform:"Related", icon:"🔗", content: rt.Text.slice(0, 120), url: rt.FirstURL, source: "DuckDuckGo" });
          }
        });
      }

      /* Annotate with platform-specific tips based on intent */
      var platformTips = {
        shopping:    [{ platform:"Amazon", icon:"🛒", content:"Check 'Sold by Amazon' for genuine products. Use Coupons + Lightning Deals.", source:"Shopping Tip" },
                      { platform:"Flipkart", icon:"🛍️", content:"Use F-Assured filter for trusted sellers with fast delivery.", source:"Shopping Tip" }],
        tutorial:    [{ platform:"YouTube", icon:"▶️", content:"Filter by 'Upload date' → This year for the most current tutorials.", source:"YouTube Tip" }],
        programming: [{ platform:"StackOverflow", icon:"📋", content:"Sort answers by 'Votes' to find community-approved solutions.", source:"Dev Tip" },
                      { platform:"GitHub", icon:"🐙", content:"Search Issues on repos for bug reports and workarounds.", source:"Dev Tip" }],
        discussion:  [{ platform:"Reddit", icon:"🔴", content:"Add 'site:reddit.com' in Google to find threads quickly.", source:"Reddit Tip" }],
        knowledge:   [{ platform:"Wikipedia", icon:"📖", content:"Scroll to References section for primary sources and further reading.", source:"Research Tip" }],
        spiritual:   [{ platform:"Bhagavad Gita", icon:"🕉️", content:"Search by chapter or verse. The Gita panel below shows exact slokas.", source:"Gita Tip" }],
        video:       [{ platform:"YouTube", icon:"▶️", content:"Use '#' hashtags in search for niche topics and community posts.", source:"YouTube Tip" }],
        local:       [{ platform:"Google Maps", icon:"🗺️", content:"Enable 'Open Now' filter and check Q&A section for local tips.", source:"Maps Tip" }]
      };
      var tips = platformTips[intent.cat] || [];
      return insights.concat(tips).slice(0, 5);
    } catch(e) { return null; }
  }

  /* ─────────────────────────────────────────────────────
     AGENT 6 — CONTEXT AGENT
     Resolves ambiguity — shows multiple possible meanings
     Uses Wikipedia disambiguation or search categories
  ───────────────────────────────────────────────────── */
  async function fetchContextClarifications(query) {
    try {
      /* Try disambiguation page first */
      var disUrl = "https://en.wikipedia.org/w/api.php?action=query&titles=" +
        encodeURIComponent(query + " (disambiguation)") +
        "&prop=extracts&exintro=true&explaintext=true&exsectionformat=plain&format=json&origin=*";
      var dr = await fetch(disUrl);
      var dd = await dr.json();
      var pages = dd.query && dd.query.pages ? dd.query.pages : {};
      var disTexts = [];
      for (var pid in pages) {
        var pg = pages[pid];
        if (pg.extract && pg.extract.length > 40 && pid !== "-1") {
          /* Parse lines from disambiguation */
          var lines = pg.extract.split("\n").filter(function(l){ return l.trim().length > 15; }).slice(0, 6);
          disTexts = lines;
        }
      }
      if (disTexts.length >= 2) return disTexts;

      /* Fallback: search for top results and show their snippets as context */
      var srUrl = "https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=" +
        encodeURIComponent(query) + "&srlimit=4&srprop=snippet&format=json&origin=*";
      var sr = await fetch(srUrl);
      var sd = await sr.json();
      if (!sd.query || !sd.query.search || sd.query.search.length < 2) return null;
      return sd.query.search.map(function(r) {
        return r.title + " — " + r.snippet.replace(/<[^>]+>/g,"").slice(0, 80);
      });
    } catch(e) { return null; }
  }

  /* ─────────────────────────────────────────────────────
     BHAGAVAD GITA KNOWLEDGE FEATURE
     API: https://bhagavad-gita3.p.rapidapi.com (free tier)
     Fallback: https://vedicscriptures.github.io (free, public)
  ───────────────────────────────────────────────────── */
  var GITA_SPIRITUAL_KEYWORDS = [
    "bhagavad gita","gita","krishna","arjuna","dharma","karma","yoga","moksha","atman","brahman",
    "meditation","mantra","sloka","verse","spiritual","vedas","upanishad","advaita","soul",
    "consciousness","enlightenment","self-realization","divine","detachment","duty","truth",
    "action without desire","nishkama karma","bhakti","jnana","raja yoga","vedic"
  ];

  function isGitaQuery(query) {
    var q = query.toLowerCase();
    return GITA_SPIRITUAL_KEYWORDS.some(function(kw){ return q.includes(kw); });
  }

  /* Parse chapter/verse from query e.g. "chapter 2 verse 47" or "2:47" */
  function parseGitaRef(query) {
    var q = query.toLowerCase();
    var m;
    /* "2:47" or "2.47" */
    m = q.match(/\b(\d{1,2})[:.]\s*(\d{1,3})\b/);
    if (m) return { chapter: parseInt(m[1]), verse: parseInt(m[2]) };
    /* "chapter 2 verse 47" */
    m = q.match(/chapter\s*(\d{1,2}).*?verse\s*(\d{1,3})/i);
    if (m) return { chapter: parseInt(m[1]), verse: parseInt(m[2]) };
    /* "verse 47" alone */
    m = q.match(/verse\s*(\d{1,3})/i);
    if (m) return { verse: parseInt(m[1]) };
    /* "chapter 2" alone */
    m = q.match(/chapter\s*(\d{1,2})/i);
    if (m) return { chapter: parseInt(m[1]) };
    return null;
  }

  async function fetchGitaVerse(chapter, verse) {
    try {
      var url = "https://vedicscriptures.github.io/slok/" + chapter + "/" + verse + "/";
      var r = await fetch(url);
      if (!r.ok) return null;
      var d = await r.json();
      return d;
    } catch(e) { return null; }
  }

  async function fetchGitaChapterInfo(chapter) {
    try {
      var url = "https://vedicscriptures.github.io/chapter/" + chapter + "/";
      var r = await fetch(url);
      if (!r.ok) return null;
      var d = await r.json();
      return d;
    } catch(e) { return null; }
  }

  /* Curated wisdom verses by topic */
  var GITA_TOPIC_VERSES = {
    karma:        [{ ch:2, v:47, reason:"The most famous verse on action without desire" }],
    dharma:       [{ ch:3, v:35, reason:"On one's own dharma vs another's" }],
    yoga:         [{ ch:6, v:5,  reason:"The self is its own friend and enemy" }],
    meditation:   [{ ch:6, v:10, reason:"The yogi in solitude meditating" }],
    fear:         [{ ch:2, v:14, reason:"On enduring pain and pleasure equally" }],
    death:        [{ ch:2, v:20, reason:"The soul is never born nor dies" }],
    action:       [{ ch:2, v:47, reason:"Perform duty without attachment to results" }],
    peace:        [{ ch:2, v:66, reason:"No wisdom without equanimity" }],
    devotion:     [{ ch:9, v:22, reason:"Krishna's promise to devotees" }],
    knowledge:    [{ ch:4, v:38, reason:"Nothing purifies like knowledge" }],
    default:      [{ ch:2, v:47, reason:"The essence of the Gita — selfless action" }]
  };

  function selectGitaVerse(query) {
    var q = query.toLowerCase();
    for (var topic in GITA_TOPIC_VERSES) {
      if (q.includes(topic)) return GITA_TOPIC_VERSES[topic][0];
    }
    return GITA_TOPIC_VERSES.default[0];
  }

  async function fetchGitaContent(query) {
    try {
      var ref = parseGitaRef(query);
      var result = { type: null };

      if (ref && ref.chapter && ref.verse) {
        var v = await fetchGitaVerse(ref.chapter, ref.verse);
        if (v) { result.type = "verse"; result.verse = v; result.chapter = ref.chapter; result.verseNum = ref.verse; }
      } else if (ref && ref.chapter) {
        var ch = await fetchGitaChapterInfo(ref.chapter);
        if (ch) { result.type = "chapter"; result.chapter = ch; result.chapterNum = ref.chapter; }
      } else {
        /* Topic-based verse selection */
        var sel = selectGitaVerse(query);
        var tv = await fetchGitaVerse(sel.ch, sel.v);
        if (tv) { result.type = "verse"; result.verse = tv; result.chapter = sel.ch; result.verseNum = sel.v; result.reason = sel.reason; }
      }
      return result.type ? result : null;
    } catch(e) { return null; }
  }

  /* ─────────────────────────────────────────────────────
     PANEL INSERTION — adds HTML panels into knowledge page
  ───────────────────────────────────────────────────── */
  function ensureAgentPanels() {
    var kpInner = document.querySelector("#knowledge-page > div");
    if (!kpInner) return;
    if (document.getElementById("agent-panels-root")) return; /* already inserted */

    var root = document.createElement("div");
    root.id = "agent-panels-root";
    root.style.cssText = "margin-bottom:0";

    root.innerHTML = [
      /* ── AGENT 1+2 combined: Intent + Routing ── */
      '<div id="ag-intent-panel" style="display:none;background:var(--glass);backdrop-filter:blur(20px);border:1.5px solid rgba(255,122,0,.22);border-radius:22px;padding:20px 24px;margin-bottom:16px;animation:kpPanelIn .3s var(--sp,cubic-bezier(.34,1.56,.64,1))">' +
        '<div style="display:flex;align-items:center;gap:8px;margin-bottom:14px">' +
          '<span style="font-size:16px">🤖</span>' +
          '<span style="font-size:10px;font-weight:700;letter-spacing:.12em;color:var(--sf);text-transform:uppercase">Agent Intelligence</span>' +
          '<span style="margin-left:auto;font-size:10px;color:var(--ink4)">Intent · Routing</span>' +
        '</div>' +
        '<div id="ag-intent-body"></div>' +
      '</div>',

      /* ── AGENT 6: Context Clarification ── */
      '<div id="ag-context-panel" style="display:none;background:var(--glass);backdrop-filter:blur(20px);border:1.5px solid var(--border2);border-radius:22px;padding:20px 24px;margin-bottom:16px;animation:kpPanelIn .33s var(--sp,cubic-bezier(.34,1.56,.64,1))">' +
        '<div style="display:flex;align-items:center;gap:8px;margin-bottom:14px">' +
          '<span style="font-size:16px">🧭</span>' +
          '<span style="font-size:10px;font-weight:700;letter-spacing:.12em;color:var(--ink3);text-transform:uppercase">Context Agent</span>' +
          '<span style="margin-left:auto;font-size:10px;color:var(--ink4)">Possible meanings</span>' +
        '</div>' +
        '<div id="ag-context-body" style="font-size:13px;color:var(--ink2);line-height:1.7"></div>' +
      '</div>',

      /* ── AGENT 3: Knowledge Entity Tag (overlays on wiki panel) ── */
      /* (renders as a badge injected into kp-wiki-panel — see renderKnowledgeBadge) */

      /* ── AGENT 4: Discovery ── */
      '<div id="ag-discovery-panel" style="display:none;background:var(--glass);backdrop-filter:blur(20px);border:1.5px solid var(--border2);border-radius:22px;padding:20px 24px;margin-bottom:16px;animation:kpPanelIn .38s var(--sp,cubic-bezier(.34,1.56,.64,1))">' +
        '<div style="display:flex;align-items:center;gap:8px;margin-bottom:14px">' +
          '<span style="font-size:16px">🧩</span>' +
          '<span style="font-size:10px;font-weight:700;letter-spacing:.12em;color:var(--ink3);text-transform:uppercase">Discovery Agent</span>' +
          '<span style="margin-left:auto;font-size:10px;color:var(--ink4)">Explore related topics</span>' +
        '</div>' +
        '<div id="ag-discovery-loading" style="display:flex;align-items:center;gap:10px;color:var(--ink3);font-size:13px">' +
          '<div style="width:14px;height:14px;border:2px solid rgba(255,122,0,.25);border-top-color:var(--sf);border-radius:50%;animation:spin .8s linear infinite;flex-shrink:0"></div>' +
          'Finding related topics…' +
        '</div>' +
        '<div id="ag-discovery-body" style="display:none;display:flex;flex-wrap:wrap;gap:8px"></div>' +
      '</div>',

      /* ── AGENT 5: Platform Insights ── */
      '<div id="ag-insights-panel" style="display:none;background:var(--glass);backdrop-filter:blur(20px);border:1.5px solid var(--border2);border-radius:22px;padding:20px 24px;margin-bottom:16px;animation:kpPanelIn .42s var(--sp,cubic-bezier(.34,1.56,.64,1))">' +
        '<div style="display:flex;align-items:center;gap:8px;margin-bottom:14px">' +
          '<span style="font-size:16px">💡</span>' +
          '<span style="font-size:10px;font-weight:700;letter-spacing:.12em;color:var(--ink3);text-transform:uppercase">Platform Insight Agent</span>' +
          '<span style="margin-left:auto;font-size:10px;color:var(--ink4)">Useful results preview</span>' +
        '</div>' +
        '<div id="ag-insights-body"></div>' +
      '</div>',

      /* ── BHAGAVAD GITA ── */
      '<div id="ag-gita-panel" style="display:none;background:linear-gradient(148deg,rgba(217,119,6,.09),rgba(180,83,9,.04));backdrop-filter:blur(20px);border:1.5px solid rgba(217,119,6,.35);border-radius:22px;padding:22px 24px;margin-bottom:16px;animation:kpPanelIn .45s var(--sp,cubic-bezier(.34,1.56,.64,1))">' +
        '<div style="display:flex;align-items:center;gap:8px;margin-bottom:14px">' +
          '<span style="font-size:19px">🕉️</span>' +
          '<span style="font-size:10px;font-weight:700;letter-spacing:.12em;color:#D97706;text-transform:uppercase">Bhagavad Gita</span>' +
          '<span style="margin-left:auto;font-size:10px;color:var(--ink4)">Vedicscriptures.github.io</span>' +
        '</div>' +
        '<div id="ag-gita-loading" style="display:flex;align-items:center;gap:10px;color:var(--ink3);font-size:13px">' +
          '<div style="width:14px;height:14px;border:2px solid rgba(217,119,6,.25);border-top-color:#D97706;border-radius:50%;animation:spin .8s linear infinite;flex-shrink:0"></div>' +
          'Loading sacred wisdom…' +
        '</div>' +
        '<div id="ag-gita-body" style="display:none"></div>' +
      '</div>'
    ].join("");

    /* Insert BEFORE the "Where to search" label (last two children: cards + related) */
    var cardsLabel = null;
    var children = Array.from(kpInner.children);
    /* Find div that contains text "Where to search" */
    children.forEach(function(ch) {
      if (ch.textContent && ch.textContent.trim().startsWith("Where to search")) cardsLabel = ch;
    });
    if (cardsLabel) {
      kpInner.insertBefore(root, cardsLabel);
    } else {
      kpInner.appendChild(root);
    }
  }

  /* ─────────────────────────────────────────────────────
     RENDER HELPERS
  ───────────────────────────────────────────────────── */
  function esc(s) { return String(s||"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;"); }

  function showAgPanel(id, show) {
    var el = document.getElementById(id);
    if (el) el.style.display = show ? "block" : "none";
  }

  function agFadeIn(el) {
    if (!el) return;
    el.style.opacity = "0"; el.style.transform = "translateY(10px)";
    requestAnimationFrame(function(){
      el.style.transition = "opacity .3s ease, transform .3s ease";
      el.style.opacity = "1"; el.style.transform = "";
      setTimeout(function(){ el.style.transition = ""; }, 350);
    });
  }

  function renderIntentRoutingPanel(query, intent, routes) {
    var body = document.getElementById("ag-intent-body");
    if (!body) return;

    var intentHtml =
      '<div style="display:flex;align-items:center;gap:10px;padding:12px 14px;background:rgba(255,122,0,.06);border:1.5px solid rgba(255,122,0,.15);border-radius:14px;margin-bottom:14px">' +
        '<span style="font-size:22px">' + intent.icon + '</span>' +
        '<div>' +
          '<div style="font-size:11px;font-weight:700;color:var(--ink3);text-transform:uppercase;letter-spacing:.08em;margin-bottom:2px">Detected Intent</div>' +
          '<div style="font-size:15px;font-weight:800;color:var(--ink);text-transform:capitalize;font-family:\'Syne\',sans-serif">' + esc(intent.cat) + '</div>' +
        '</div>' +
      '</div>';

    var routeHtml = '<div style="font-size:10px;font-weight:700;letter-spacing:.1em;color:var(--ink4);text-transform:uppercase;margin-bottom:10px">Recommended Platforms</div>' +
      '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(175px,1fr));gap:9px">' +
      routes.map(function(r, i) {
        return '<div onclick="window.open(\'' + r.url(query).replace(/'/g,"\\'") + '\',\'_blank\')" ' +
          'style="cursor:pointer;padding:11px 13px;background:var(--sfbg);border:1.5px solid var(--border2);border-radius:13px;transition:all .2s;opacity:0;transform:translateY(10px)" ' +
          'onmouseenter="this.style.borderColor=\'' + r.color + '44\';this.style.background=\'var(--sfbg2)\'" ' +
          'onmouseleave="this.style.borderColor=\'\';this.style.background=\'var(--sfbg)\'" ' +
          'id="ag-route-' + i + '">' +
          '<div style="display:flex;align-items:center;gap:7px;margin-bottom:4px">' +
            '<span style="font-size:16px">' + r.emoji + '</span>' +
            '<span style="font-size:12px;font-weight:700;color:var(--ink)">' + esc(r.name) + '</span>' +
          '</div>' +
          '<div style="font-size:11px;color:var(--ink3);line-height:1.4">' + esc(r.reason) + '</div>' +
        '</div>';
      }).join("") + '</div>';

    body.innerHTML = intentHtml + routeHtml;
    showAgPanel("ag-intent-panel", true);

    /* Stagger route card animations */
    routes.forEach(function(_, i) {
      var el = document.getElementById("ag-route-" + i);
      if (el) setTimeout(function(){ el.style.transition = "opacity .28s ease, transform .28s ease, border-color .2s, background .2s"; el.style.opacity = "1"; el.style.transform = ""; }, 80 + i * 60);
    });
    agFadeIn(document.getElementById("ag-intent-panel"));
  }

  function renderContextPanel(clarifications) {
    if (!clarifications || !clarifications.length) { showAgPanel("ag-context-panel", false); return; }
    var body = document.getElementById("ag-context-body");
    if (!body) return;
    body.innerHTML = '<div style="margin-bottom:10px;font-size:12px;color:var(--ink3);font-style:italic">This term may refer to multiple things:</div>' +
      clarifications.map(function(c, i) {
        return '<div style="display:flex;align-items:flex-start;gap:9px;padding:9px 12px;background:var(--sfbg);border-radius:10px;margin-bottom:7px;opacity:0;transform:translateX(-8px);transition:all .25s ease" id="ag-ctx-' + i + '">' +
          '<span style="font-size:14px;margin-top:1px;flex-shrink:0">' + ["🔵","🟠","🟢","🟣"][i%4] + '</span>' +
          '<span style="font-size:13px;color:var(--ink2);line-height:1.5">' + esc(c) + '</span>' +
        '</div>';
      }).join("");
    showAgPanel("ag-context-panel", true);
    agFadeIn(document.getElementById("ag-context-panel"));
    clarifications.forEach(function(_, i) {
      setTimeout(function(){
        var el = document.getElementById("ag-ctx-" + i);
        if (el) { el.style.opacity = "1"; el.style.transform = ""; }
      }, 100 + i * 60);
    });
  }

  function renderDiscoveryPanel(topics, query) {
    var loading = document.getElementById("ag-discovery-loading");
    var body    = document.getElementById("ag-discovery-body");
    if (loading) loading.style.display = "none";
    if (!topics || !topics.length) { showAgPanel("ag-discovery-panel", false); return; }
    if (!body) return;
    body.innerHTML = "";
    body.style.display = "flex";
    topics.forEach(function(topic, i) {
      var btn = document.createElement("button");
      btn.style.cssText = "padding:7px 15px;border-radius:20px;border:1.5px solid var(--border2);background:var(--sfbg);font-size:12px;font-weight:600;color:var(--ink2);font-family:\'DM Sans\',sans-serif;transition:all .2s;cursor:pointer;opacity:0;transform:translateY(7px)";
      btn.textContent = topic;
      btn.onmouseenter = function(){ btn.style.background="var(--sfbg2)"; btn.style.borderColor="rgba(255,122,0,.4)"; btn.style.color="var(--sf)"; };
      btn.onmouseleave = function(){ btn.style.background="var(--sfbg)";  btn.style.borderColor="var(--border2)"; btn.style.color="var(--ink2)"; };
      btn.onclick = function(){
        var si = document.getElementById("sb-input") || document.getElementById("msb-input");
        if (si) si.value = topic;
        /* Close knowledge page and trigger new search */
        if (typeof closeKnowledgePage === "function") closeKnowledgePage();
        setTimeout(function(){ if (typeof fireSearch === "function") fireSearch(null, null); }, 280);
      };
      body.appendChild(btn);
      setTimeout(function(){ btn.style.transition = "opacity .25s ease, transform .25s ease, background .2s, border-color .2s, color .2s"; btn.style.opacity = "1"; btn.style.transform = ""; }, 60 + i * 45);
    });
    showAgPanel("ag-discovery-panel", true);
    agFadeIn(document.getElementById("ag-discovery-panel"));
  }

  function renderInsightsPanel(insights) {
    var body = document.getElementById("ag-insights-body");
    if (!body || !insights || !insights.length) { showAgPanel("ag-insights-panel", false); return; }
    body.innerHTML = insights.map(function(ins, i) {
      var linkHtml = ins.url ? ' <a href="' + esc(ins.url) + '" target="_blank" rel="noopener" style="color:var(--sf);font-size:11px;font-weight:700;text-decoration:none"> ↗</a>' : "";
      return '<div style="padding:11px 13px;background:var(--sfbg);border:1.5px solid var(--border2);border-radius:13px;margin-bottom:8px;opacity:0;transform:translateY(8px);transition:all .27s ease" id="ag-ins-' + i + '">' +
        '<div style="display:flex;align-items:center;gap:7px;margin-bottom:5px">' +
          '<span style="font-size:14px">' + esc(ins.icon) + '</span>' +
          '<span style="font-size:11px;font-weight:700;color:var(--sf)">' + esc(ins.platform) + '</span>' +
          '<span style="margin-left:auto;font-size:10px;color:var(--ink4)">' + esc(ins.source) + '</span>' +
        '</div>' +
        '<div style="font-size:13px;color:var(--ink2);line-height:1.55">' + esc(ins.content) + linkHtml + '</div>' +
      '</div>';
    }).join("");
    showAgPanel("ag-insights-panel", true);
    agFadeIn(document.getElementById("ag-insights-panel"));
    insights.forEach(function(_, i) {
      setTimeout(function(){
        var el = document.getElementById("ag-ins-" + i);
        if (el) { el.style.opacity = "1"; el.style.transform = ""; }
      }, 80 + i * 55);
    });
  }

  function renderGitaPanel(data) {
    var loading = document.getElementById("ag-gita-loading");
    var body    = document.getElementById("ag-gita-body");
    if (loading) loading.style.display = "none";
    if (!data)   { showAgPanel("ag-gita-panel", false); return; }
    if (!body)   return;

    var html = "";
    if (data.type === "verse") {
      var v = data.verse;
      var sanskrit = v.slok || "";
      var trans    = (v.tej   && v.tej.et)   ? v.tej.et   :
                     (v.siva  && v.siva.et)  ? v.siva.et  :
                     (v.purohit && v.purohit.et) ? v.purohit.et : "";
      var meaning  = (v.tej   && v.tej.ec)   ? v.tej.ec   :
                     (v.siva  && v.siva.ec)  ? v.siva.ec  : "";
      html =
        (data.reason ? '<div style="font-size:12px;color:#D97706;font-style:italic;margin-bottom:12px">' + esc(data.reason) + '</div>' : '') +
        '<div style="font-size:11px;font-weight:700;color:#D97706;letter-spacing:.1em;text-transform:uppercase;margin-bottom:8px">Chapter ' + data.chapter + ' · Verse ' + data.verseNum + '</div>' +
        (sanskrit ? '<div style="font-size:14px;font-weight:700;color:var(--ink);line-height:1.9;font-family:serif;margin-bottom:14px;padding:14px 16px;background:rgba(217,119,6,.06);border-radius:12px;border-left:3px solid #D97706">' + esc(sanskrit) + '</div>' : '') +
        (trans    ? '<div style="font-size:13px;color:var(--ink2);line-height:1.7;margin-bottom:10px"><strong style="color:var(--ink);font-size:11px;text-transform:uppercase;letter-spacing:.07em">Translation</strong><br>' + esc(trans) + '</div>' : '') +
        (meaning  ? '<div style="font-size:12.5px;color:var(--ink3);line-height:1.65;padding:10px 13px;background:var(--sfbg);border-radius:10px"><strong style="font-size:10px;text-transform:uppercase;letter-spacing:.07em;color:var(--ink4)">Meaning</strong><br><br>' + esc(meaning) + '</div>' : '') +
        '<div style="margin-top:14px;display:flex;gap:8px;flex-wrap:wrap">' +
          '<a href="https://www.holy-bhagavad-gita.org/chapter/' + data.chapter + '/verse/' + data.verseNum + '" target="_blank" rel="noopener" style="display:inline-flex;align-items:center;gap:5px;font-size:11px;font-weight:700;color:#D97706;text-decoration:none;padding:6px 14px;border:1.5px solid rgba(217,119,6,.3);border-radius:20px;background:rgba(217,119,6,.07)">Read full commentary →</a>' +
          '<a href="https://www.sacred-texts.com/hin/gita/index.htm" target="_blank" rel="noopener" style="display:inline-flex;align-items:center;gap:5px;font-size:11px;font-weight:700;color:var(--ink3);text-decoration:none;padding:6px 14px;border:1.5px solid var(--border2);border-radius:20px;background:var(--sfbg)">Sacred Texts Archive</a>' +
        '</div>';
    } else if (data.type === "chapter") {
      var ch = data.chapter;
      html =
        '<div style="font-size:11px;font-weight:700;color:#D97706;letter-spacing:.1em;text-transform:uppercase;margin-bottom:8px">Chapter ' + data.chapterNum + '</div>' +
        '<div style="font-size:16px;font-weight:800;color:var(--ink);font-family:\'Syne\',sans-serif;margin-bottom:10px">' + esc(ch.name || "") + ' — ' + esc(ch.translation || "") + '</div>' +
        (ch.meaning ? '<div style="font-size:13px;color:var(--ink2);line-height:1.7;margin-bottom:12px">' + esc(ch.meaning) + '</div>' : '') +
        '<div style="font-size:12px;color:var(--ink3)">Verses in this chapter: <strong style="color:var(--ink)">' + esc(ch.verses_count || "—") + '</strong></div>' +
        '<div style="margin-top:12px">' +
          '<a href="https://www.holy-bhagavad-gita.org/chapter/' + data.chapterNum + '" target="_blank" rel="noopener" style="display:inline-flex;align-items:center;gap:5px;font-size:11px;font-weight:700;color:#D97706;text-decoration:none;padding:6px 14px;border:1.5px solid rgba(217,119,6,.3);border-radius:20px;background:rgba(217,119,6,.07)">Read Chapter ' + data.chapterNum + ' →</a>' +
        '</div>';
    }

    body.innerHTML = html;
    body.style.display = "block";
    showAgPanel("ag-gita-panel", true);
    agFadeIn(document.getElementById("ag-gita-panel"));
  }

  /* Knowledge entity badge injected near wiki panel header */
  function renderKnowledgeBadge(entityType) {
    if (!entityType) return;
    var wikiPanel = document.getElementById("kp-wiki-panel");
    if (!wikiPanel) return;
    var existing = wikiPanel.querySelector(".ag-entity-badge");
    if (existing) existing.remove();
    var badge = document.createElement("span");
    badge.className = "ag-entity-badge";
    badge.style.cssText = "display:inline-flex;align-items:center;gap:4px;font-size:10px;font-weight:700;padding:3px 9px;border-radius:20px;background:rgba(255,122,0,.08);border:1px solid rgba(255,122,0,.2);color:var(--sf);margin-left:8px";
    badge.innerHTML = entityType.icon + " " + esc(entityType.label);
    var header = wikiPanel.querySelector("div");
    if (header) header.appendChild(badge);
  }

  /* ─────────────────────────────────────────────────────
     MAIN ENTRY POINT — called after openKnowledgePage
  ───────────────────────────────────────────────────── */
  function runAgents(query, platform) {
    if (!query) return;
    ensureAgentPanels();

    /* Reset all agent panels */
    ["ag-intent-panel","ag-context-panel","ag-discovery-panel","ag-insights-panel","ag-gita-panel"].forEach(function(id){
      showAgPanel(id, false);
    });
    var dLoad = document.getElementById("ag-discovery-loading");
    var dBody = document.getElementById("ag-discovery-body");
    if (dLoad) { dLoad.style.display = "flex"; }
    if (dBody) { dBody.style.display = "none"; dBody.innerHTML = ""; }
    var gLoad = document.getElementById("ag-gita-loading");
    var gBody = document.getElementById("ag-gita-body");
    if (gLoad) { gLoad.style.display = "flex"; }
    if (gBody) { gBody.style.display = "none"; gBody.innerHTML = ""; }

    /* ── AGENT 1 + 2: Intent + Routing (synchronous) ── */
    var intent = detectIntent(query);
    var routes = getRoutingRecommendations(intent, query);
    renderIntentRoutingPanel(query, intent, routes);

    /* ── AGENT 3: Knowledge entity badge (async, after wiki loads) ── */
    setTimeout(function() {
      var wikiText = document.getElementById("kp-wiki-text");
      if (wikiText && wikiText.textContent.length > 30) {
        var entityType = classifyKnowledgeEntity({ text: wikiText.textContent });
        renderKnowledgeBadge(entityType);
      }
    }, 2500);

    /* ── AGENT 4: Discovery (async) ── */
    showAgPanel("ag-discovery-panel", true);
    fetchDiscoveryTopics(query).then(function(topics) {
      renderDiscoveryPanel(topics, query);
    }).catch(function(){ showAgPanel("ag-discovery-panel", false); });

    /* ── AGENT 5: Platform Insights (async) ── */
    fetchPlatformInsights(query, intent).then(function(insights) {
      renderInsightsPanel(insights);
    }).catch(function(){ showAgPanel("ag-insights-panel", false); });

    /* ── AGENT 6: Context Clarification (async) ── */
    /* Only run for short queries (1-3 words) to avoid noise */
    var wordCount = query.trim().split(/\s+/).length;
    if (wordCount <= 4) {
      fetchContextClarifications(query).then(function(clarifications) {
        renderContextPanel(clarifications);
      }).catch(function(){ showAgPanel("ag-context-panel", false); });
    }

    /* ── BHAGAVAD GITA (async, only for spiritual queries) ── */
    if (isGitaQuery(query)) {
      showAgPanel("ag-gita-panel", true);
      fetchGitaContent(query).then(function(data) {
        renderGitaPanel(data);
      }).catch(function(){ showAgPanel("ag-gita-panel", false); });
    }
  }

  /* ─────────────────────────────────────────────────────
     HOOK INTO EXISTING openKnowledgePage
     Wrap the existing function to call runAgents after
  ───────────────────────────────────────────────────── */
  document.addEventListener("DOMContentLoaded", function() {
    /* Small delay to ensure script.js has defined openKnowledgePage */
    setTimeout(function() {
      if (typeof window.openKnowledgePage === "function") {
        var _orig = window.openKnowledgePage;
        window.openKnowledgePage = function(query, platform) {
          _orig(query, platform);
          /* Run agents after DOM is ready (~50ms) */
          setTimeout(function() { runAgents(query, platform); }, 50);
        };
      }
    }, 100);
  });

  /* Expose for manual calls */
  window.DivyamAgents = { run: runAgents, detectIntent: detectIntent, isGitaQuery: isGitaQuery };

})();
