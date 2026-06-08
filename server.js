const express = require("express");
const http = require("http");
const socketIo = require("socket.io");
const bcrypt = require("bcryptjs");
const cors = require("cors");

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: { origin: "*", methods: ["GET", "POST"] }
});

app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.static("public"));

// Storage
let users = {};
let documents = {};
let history = {};
let liveNotes = {};

// Continuous lecture analysis
function analyzeLecture(text) {
  const sentences = text.match(/[^.!?]+[.!?]+/g) || [text];
  
  let topic = "Lecture Notes";
  const firstSentence = sentences[0] || "";
  
  const topicWords = ['about', 'topic', 'discuss', 'today', 'learn'];
  for (let word of topicWords) {
    if (firstSentence.toLowerCase().includes(word)) {
      const parts = firstSentence.split(word);
      if (parts[1]) {
        topic = parts[1].trim().split(/[.,!?]/)[0].trim();
        topic = topic.charAt(0).toUpperCase() + topic.slice(1);
        break;
      }
    }
  }
  
  let keyPoints = [];
  let details = [];
  
  const importantWords = ['important', 'key', 'remember', 'note', 'essential'];
  
  sentences.forEach(sentence => {
    const clean = sentence.trim();
    if (clean.length < 10) return;
    
    const isKey = importantWords.some(w => clean.toLowerCase().includes(w));
    
    if (isKey) {
      keyPoints.push(clean);
    } else {
      details.push(clean);
    }
  });
  
  return { topic, keyPoints, details };
}

// Format notes
function formatNotes(analysis) {
  let html = `<div class="clean-notes">`;
  html += `<h2 class="note-title">📚 ${analysis.topic}</h2>`;
  html += `<div class="note-date">${new Date().toLocaleString()}</div>`;
  html += `<hr class="note-divider">`;
  
  if (analysis.keyPoints.length > 0) {
    html += `<div class="main-points"><h3>🔑 Key Points</h3><ul>`;
    analysis.keyPoints.forEach(point => {
      html += `<li>${point}</li>`;
    });
    html += `</ul></div>`;
  }
  
  if (analysis.details.length > 0) {
    html += `<div class="note-details"><h3>📝 Details</h3>`;
    analysis.details.forEach(detail => {
      html += `<p>${detail}</p>`;
    });
    html += `</div>`;
  }
  
  html += `</div>`;
  return html;
}

// Register
app.post("/api/register", async (req, res) => {
  const { name, email, password, role } = req.body;
  if (!name || !email || !password || !role) {
    return res.json({ success: false, message: "All fields required" });
  }
  
  // Check if user exists with same email AND role
  const userKey = `${email}_${role}`;
  if (users[userKey]) {
    return res.json({ success: false, message: "User with this email and role already exists" });
  }
  
  const hash = await bcrypt.hash(password, 10);
  users[userKey] = { name, email, password: hash, role: role.charAt(0).toUpperCase() + role.slice(1) };
  documents[userKey] = [];
  history[userKey] = [];
  liveNotes[userKey] = { accumulated: '', analysis: null };
  console.log("✅ Registered:", email, "as", role);
  res.json({ success: true });
});

// Login
app.post("/api/login", async (req, res) => {
  const { email, password, role } = req.body;
  const userKey = `${email}_${role}`;
  
  if (!users[userKey]) {
    return res.json({ success: false, message: "User not found" });
  }
  
  const valid = await bcrypt.compare(password, users[userKey].password);
  if (!valid) {
    return res.json({ success: false, message: "Invalid credentials" });
  }
  
  console.log("✅ Login:", email, "as", role);
  res.json({ success: true, name: users[userKey].name, role: users[userKey].role, sessionId: Date.now().toString() });
});

// Continuous note processing
app.post("/api/process-text", (req, res) => {
  const { text, email } = req.body;
  
  if (!liveNotes[email]) {
    liveNotes[email] = { accumulated: '', analysis: null };
  }
  
  // Filter filler words
  const fillers = ['um', 'uh', 'like', 'you know', 'basically'];
  let filtered = text;
  fillers.forEach(word => {
    filtered = filtered.replace(new RegExp('\\b' + word + '\\b', 'gi'), '');
  });
  filtered = filtered.replace(/\s+/g, ' ').trim();
  
  // Accumulate
  liveNotes[email].accumulated += ' ' + filtered;
  
  // Analyze
  const analysis = analyzeLecture(liveNotes[email].accumulated);
  liveNotes[email].analysis = analysis;
  
  // Format
  const formatted = formatNotes(analysis);
  
  res.json({ 
    success: true, 
    formattedHTML: formatted,
    filteredText: filtered,
    structuredNotes: analysis
  });
});

// Save document
app.post("/api/save-document", (req, res) => {
  const { email, title, content } = req.body;
  
  if (!title || !content) {
    return res.json({ success: false, message: "Title and content required" });
  }
  
  if (!documents[email]) {
    documents[email] = [];
  }
  
  const doc = {
    id: Date.now(),
    title: title,
    content: content,
    date: new Date().toISOString()
  };
  
  documents[email].push(doc);
  console.log(`💾 Saved: "${title}" for ${email}`);
  
  res.json({ success: true, docId: doc.id });
});

// Get documents
app.post("/api/get-documents", (req, res) => {
  const { email } = req.body;
  const docs = documents[email] || [];
  res.json({ success: true, documents: docs });
});

// Delete document
app.post("/api/delete-document", (req, res) => {
  const { email, docId } = req.body;
  if (documents[email]) {
    documents[email] = documents[email].filter(d => d.id !== docId);
    console.log(`🗑️ Deleted doc ${docId}`);
  }
  res.json({ success: true });
});

// Save history
app.post("/api/save-history", (req, res) => {
  const { email, content } = req.body;
  if (!history[email]) history[email] = [];
  history[email].push({
    id: Date.now(),
    content,
    timestamp: new Date().toISOString()
  });
  res.json({ success: true });
});

// Get history
app.post("/api/get-history", (req, res) => {
  const { email } = req.body;
  res.json({ success: true, history: history[email] || [] });
});

// Clear notes
app.post("/api/clear-notes", (req, res) => {
  const { email } = req.body;
  if (liveNotes[email]) {
    liveNotes[email] = { accumulated: '', analysis: null };
  }
  res.json({ success: true });
});

// Generate diagram
app.post("/api/generate-diagram", (req, res) => {
  const { command } = req.body;
  const cmd = command.toLowerCase();
  let svg = '';
  
  if (cmd.includes('circle')) {
    svg = `<svg width="200" height="200"><circle cx="100" cy="100" r="80" fill="none" stroke="#4e73df" stroke-width="3"/><text x="100" y="105" text-anchor="middle" fill="#4e73df">Circle</text></svg>`;
  } else if (cmd.includes('square')) {
    svg = `<svg width="200" height="200"><rect x="20" y="20" width="160" height="160" fill="none" stroke="#28a745" stroke-width="3"/><text x="100" y="105" text-anchor="middle" fill="#28a745">Square</text></svg>`;
  } else if (cmd.includes('triangle')) {
    svg = `<svg width="200" height="200"><polygon points="100,20 20,180 180,180" fill="none" stroke="#dc3545" stroke-width="3"/><text x="100" y="140" text-anchor="middle" fill="#dc3545">Triangle</text></svg>`;
  } else {
    svg = `<svg width="200" height="200"><rect x="10" y="10" width="180" height="180" fill="none" stroke="#6c757d" stroke-width="2"/><text x="100" y="105" text-anchor="middle" fill="#6c757d">Diagram</text></svg>`;
  }
  
  res.json({ success: true, diagram: { svg, type: cmd } });
});

// Socket.IO
io.on("connection", (socket) => {
  console.log("🔌 Connected:", socket.id);
  
  socket.on("lecture-update", (data) => {
    socket.broadcast.emit("new-lecture-update", data);
  });
  
  socket.on("disconnect", () => {
    console.log("❌ Disconnected:", socket.id);
  });
});

const PORT = 5000;
server.listen(PORT, "0.0.0.0", () => {
  console.log("\n╔════════════════════════════════════════╗");
  console.log("║   🎓 AI DIGITAL BOARD - RUNNING       ║");
  console.log(`║   📡 http://localhost:${PORT}           ║`);
  console.log("║   ✅ Continuous Note Generation        ║");
  console.log("║   ✅ Proper Save/Load System           ║");
  console.log("╚════════════════════════════════════════╝\n");
});