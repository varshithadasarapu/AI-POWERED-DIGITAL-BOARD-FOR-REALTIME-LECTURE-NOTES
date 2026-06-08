const express = require("express");
const http = require("http");
const socketIo = require("socket.io");
const bcrypt = require("bcryptjs");
const cors = require("cors");
const fs = require("fs");
const path = require("path");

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
let liveNotes = {}; // Continuous note accumulation

// Continuous note analysis
function analyzeLecture(text) {
  const sentences = text.match(/[^.!?]+[.!?]+/g) || [text];
  
  let topic = "Lecture Notes";
  const firstSentence = sentences[0] || "";
  
  // Extract topic
  const topicWords = ['about', 'topic', 'discuss', 'today'];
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
  
  // Categorize content
  let keyPoints = [];
  let details = [];
  
  const importantWords = ['important', 'key', 'remember', 'note', 'essential', 'critical'];
  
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

// Format notes cleanly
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
  if (users[email]) {
    return res.json({ success: false, message: "User exists" });
  }
  const hash = await bcrypt.hash(password, 10);
  users[email] = { name, password: hash, role };
  documents[email] = [];
  history[email] = [];
  liveNotes[email] = { accumulated: '', analysis: null };
  res.json({ success: true });
});

// Login
app.post("/api/login", async (req, res) => {
  const { email, password, role } = req.body;
  if (!users[email]) {
    return res.json({ success: false, message: "User not found" });
  }
  const valid = await bcrypt.compare(password, users[email].password);
  if (!valid || users[email].role !== role) {
    return res.json({ success: false, message: "Invalid credentials" });
  }
  res.json({ success: true, name: users[email].name, role });
});

// Continuous note processing
app.post("/api/process-continuous", (req, res) => {
  const { text, email } = req.body;
  
  // Accumulate text
  if (!liveNotes[email]) {
    liveNotes[email] = { accumulated: '', analysis: null };
  }
  
  liveNotes[email].accumulated += ' ' + text;
  
  // Analyze accumulated content
  const analysis = analyzeLecture(liveNotes[email].accumulated);
  liveNotes[email].analysis = analysis;
  
  // Format for display
  const formatted = formatNotes(analysis);
  
  res.json({ 
    success: true, 
    formatted,
    analysis,
    wordCount: liveNotes[email].accumulated.split(' ').length
  });
});

// Save document properly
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
    date: new Date().toISOString(),
    wordCount: content.split(' ').length
  };
  
  documents[email].push(doc);
  
  console.log(`✅ Saved: "${title}" for ${email}`);
  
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
    console.log(`🗑️ Deleted doc ${docId} for ${email}`);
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

// Clear live notes
app.post("/api/clear-notes", (req, res) => {
  const { email } = req.body;
  if (liveNotes[email]) {
    liveNotes[email] = { accumulated: '', analysis: null };
  }
  res.json({ success: true });
});

// Get current notes
app.post("/api/get-current-notes", (req, res) => {
  const { email } = req.body;
  const notes = liveNotes[email] || { accumulated: '', analysis: null };
  res.json({ 
    success: true, 
    content: notes.accumulated,
    analysis: notes.analysis
  });
});

// Socket.IO for real-time updates
io.on("connection", (socket) => {
  console.log("🔌 Connected:", socket.id);
  
  socket.on("lecture-update", (data) => {
    socket.broadcast.emit("new-lecture", data);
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