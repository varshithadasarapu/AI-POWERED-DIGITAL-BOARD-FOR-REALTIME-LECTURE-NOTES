// ============================================================
// AI SMART BOARD - script.js
// Full AI-powered classroom assistant
// ============================================================

// ===== STATE =====
let recognition = null;
let isListening = false;
let currentTool = 'pen';
let isDrawing = false;
let brushSize = 4;
let brushOpacity = 1;
let brushColor = '#2563eb';
let startX = 0, startY = 0, lastX = 0, lastY = 0;
let undoStack = [], redoStack = [];
let historyItems = [];
let isDarkTheme = true;
let gridVisible = false;
let stylusMode = true;
let currentBg = '#ffffff';
let speechSynthesis = window.speechSynthesis;
let currentUtterance = null;

// ===== CANVAS SETUP =====
const mainCanvas = document.getElementById('mainCanvas');
const tempCanvas = document.getElementById('tempCanvas');
const ctx = mainCanvas.getContext('2d');
const tCtx = tempCanvas.getContext('2d');

function resizeCanvas() {
  const wrapper = document.getElementById('canvasWrapper');
  const w = wrapper.clientWidth;
  const h = wrapper.clientHeight;

  // Save content
  const imgData = ctx.getImageData(0, 0, mainCanvas.width, mainCanvas.height);

  mainCanvas.width = w;
  mainCanvas.height = h;
  tempCanvas.width = w;
  tempCanvas.height = h;

  // Restore background
  ctx.fillStyle = currentBg;
  ctx.fillRect(0, 0, w, h);
  ctx.putImageData(imgData, 0, 0);
}

window.addEventListener('load', () => {
  setTimeout(resizeCanvas, 100);
  setBg('white');
});
window.addEventListener('resize', resizeCanvas);

// ===== DRAWING =====
function getPos(e) {
  const rect = tempCanvas.getBoundingClientRect();
  if (e.touches) {
    return {
      x: e.touches[0].clientX - rect.left,
      y: e.touches[0].clientY - rect.top
    };
  }
  return { x: e.clientX - rect.left, y: e.clientY - rect.top };
}

tempCanvas.addEventListener('mousedown', startDraw);
tempCanvas.addEventListener('mousemove', drawing);
tempCanvas.addEventListener('mouseup', endDraw);
tempCanvas.addEventListener('mouseleave', endDraw);
tempCanvas.addEventListener('touchstart', e => { e.preventDefault(); startDraw(e); }, { passive: false });
tempCanvas.addEventListener('touchmove', e => { e.preventDefault(); drawing(e); }, { passive: false });
tempCanvas.addEventListener('touchend', endDraw);

function startDraw(e) {
  if (!stylusMode) return;
  isDrawing = true;
  const pos = getPos(e);
  startX = pos.x; startY = pos.y;
  lastX = pos.x; lastY = pos.y;

  if (currentTool === 'pen' || currentTool === 'eraser') {
    saveToUndo();
    ctx.beginPath();
    ctx.moveTo(lastX, lastY);
  }

  if (currentTool === 'text') {
    const text = prompt('Enter text:');
    if (text) {
      saveToUndo();
      ctx.font = `${Math.max(brushSize * 3, 14)}px Space Grotesk, sans-serif`;
      ctx.fillStyle = brushColor;
      ctx.globalAlpha = brushOpacity;
      ctx.fillText(text, pos.x, pos.y);
      ctx.globalAlpha = 1;
    }
    isDrawing = false;
  }
}

function drawing(e) {
  if (!isDrawing || !stylusMode) return;
  const pos = getPos(e);

  if (currentTool === 'pen') {
    ctx.lineWidth = brushSize;
    ctx.strokeStyle = brushColor;
    ctx.globalAlpha = brushOpacity;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineTo(pos.x, pos.y);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(pos.x, pos.y);
  } else if (currentTool === 'eraser') {
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'destination-out';
    ctx.lineWidth = brushSize * 4;
    ctx.lineCap = 'round';
    ctx.lineTo(pos.x, pos.y);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(pos.x, pos.y);
  } else {
    // Preview shapes on tempCanvas
    tCtx.clearRect(0, 0, tempCanvas.width, tempCanvas.height);
    tCtx.strokeStyle = brushColor;
    tCtx.fillStyle = brushColor;
    tCtx.globalAlpha = brushOpacity;
    tCtx.lineWidth = brushSize;
    tCtx.lineCap = 'round';

    if (currentTool === 'line') {
      tCtx.beginPath();
      tCtx.moveTo(startX, startY);
      tCtx.lineTo(pos.x, pos.y);
      tCtx.stroke();
    } else if (currentTool === 'rect') {
      tCtx.beginPath();
      tCtx.strokeRect(startX, startY, pos.x - startX, pos.y - startY);
    } else if (currentTool === 'circle') {
      const rx = Math.abs(pos.x - startX) / 2;
      const ry = Math.abs(pos.y - startY) / 2;
      const cx = startX + (pos.x - startX) / 2;
      const cy = startY + (pos.y - startY) / 2;
      tCtx.beginPath();
      tCtx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      tCtx.stroke();
    }
  }

  lastX = pos.x; lastY = pos.y;
}

function endDraw(e) {
  if (!isDrawing) return;
  isDrawing = false;

  if (['line', 'rect', 'circle'].includes(currentTool)) {
    saveToUndo();
    ctx.drawImage(tempCanvas, 0, 0);
    tCtx.clearRect(0, 0, tempCanvas.width, tempCanvas.height);
  }

  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
  ctx.beginPath();
}

// ===== UNDO/REDO =====
function saveToUndo() {
  undoStack.push(mainCanvas.toDataURL());
  if (undoStack.length > 30) undoStack.shift();
  redoStack = [];
}

function undoCanvas() {
  if (!undoStack.length) return showToast('Nothing to undo');
  redoStack.push(mainCanvas.toDataURL());
  const prev = undoStack.pop();
  const img = new Image();
  img.onload = () => {
    ctx.clearRect(0, 0, mainCanvas.width, mainCanvas.height);
    ctx.fillStyle = currentBg;
    ctx.fillRect(0, 0, mainCanvas.width, mainCanvas.height);
    ctx.drawImage(img, 0, 0);
  };
  img.src = prev;
}

function redoCanvas() {
  if (!redoStack.length) return showToast('Nothing to redo');
  undoStack.push(mainCanvas.toDataURL());
  const next = redoStack.pop();
  const img = new Image();
  img.onload = () => {
    ctx.clearRect(0, 0, mainCanvas.width, mainCanvas.height);
    ctx.drawImage(img, 0, 0);
  };
  img.src = next;
}

function clearCanvas() {
  saveToUndo();
  ctx.clearRect(0, 0, mainCanvas.width, mainCanvas.height);
  ctx.fillStyle = currentBg;
  ctx.fillRect(0, 0, mainCanvas.width, mainCanvas.height);
  tCtx.clearRect(0, 0, tempCanvas.width, tempCanvas.height);
  showOverlay(true);
  showToast('Canvas cleared');
}

// ===== TOOL SELECTION =====
function setTool(tool) {
  currentTool = tool;
  document.querySelectorAll('.tool-btn').forEach(b => b.classList.remove('active'));
  document.getElementById('tool' + tool.charAt(0).toUpperCase() + tool.slice(1)).classList.add('active');
  brushColor = document.getElementById('colorPicker').value;

  const wrapper = document.getElementById('canvasWrapper');
  if (tool === 'eraser') {
    wrapper.classList.add('erase-mode');
    wrapper.classList.remove('draw-mode');
  } else {
    wrapper.classList.add('draw-mode');
    wrapper.classList.remove('erase-mode');
  }
}

document.getElementById('colorPicker').addEventListener('input', e => {
  brushColor = e.target.value;
});

// ===== CANVAS SETTINGS =====
function setBg(color) {
  if (color === 'white') color = '#ffffff';
  currentBg = color;
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, mainCanvas.width, mainCanvas.height);
}

function toggleGrid() {
  gridVisible = !gridVisible;
  document.getElementById('gridOverlay').classList.toggle('hidden', !gridVisible);
}

function toggleStylusMode() {
  stylusMode = !stylusMode;
  const btn = document.getElementById('stylusToggle');
  btn.classList.toggle('active', stylusMode);
  btn.textContent = stylusMode ? '✍️ Draw Mode' : '👆 View Mode';
  showToast(stylusMode ? 'Draw mode ON' : 'View mode ON');
}

// ===== SAVE / EXPORT =====
function saveCanvas() {
  const link = document.createElement('a');
  link.download = 'smartboard-' + Date.now() + '.png';
  link.href = mainCanvas.toDataURL();
  link.click();
  showToast('Image saved!');
}

function exportPDF() {
  const dataUrl = mainCanvas.toDataURL('image/jpeg', 0.9);
  const outputText = document.getElementById('outputContent').innerText;
  const win = window.open('', '_blank');
  win.document.write(`
    <!DOCTYPE html><html><head>
    <title>AI Smart Board Export</title>
    <style>
      body { font-family: sans-serif; padding: 20px; }
      h1 { color: #5b6fd4; }
      img { max-width: 100%; border: 1px solid #ddd; border-radius: 8px; margin: 1rem 0; }
      pre { background: #f5f5f5; padding: 1rem; border-radius: 8px; white-space: pre-wrap; font-size: 13px; }
      @media print { button { display: none; } }
    </style></head><body>
    <h1>🎓 AI Smart Board Export</h1>
    <p>Generated: ${new Date().toLocaleString()}</p>
    <img src="${dataUrl}" alt="Board"/>
    <h2>AI Notes:</h2>
    <pre>${outputText}</pre>
    <button onclick="window.print()">🖨️ Print / Save as PDF</button>
    </body></html>
  `);
  showToast('PDF preview opened!');
}

// ===== SPEECH RECOGNITION =====
function startListening() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) {
    showToast('⚠️ Speech Recognition not supported. Use Chrome/Edge.');
    return;
  }

  recognition = new SR();
  recognition.lang = document.getElementById('langSelect').value;
  recognition.interimResults = true;
  recognition.continuous = true;
  recognition.maxAlternatives = 1;

  recognition.onstart = () => {
    isListening = true;
    setStatus('Listening...', 'active');
    document.getElementById('startBtn').disabled = true;
    document.getElementById('stopBtn').disabled = false;
    document.getElementById('voiceIndicator').classList.add('active');
    document.getElementById('interimText').classList.add('active');
  };

  recognition.onresult = (e) => {
    let interim = '';
    let final = '';
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const t = e.results[i][0].transcript;
      if (e.results[i].isFinal) final += t;
      else interim += t;
    }
    document.getElementById('interimText').textContent = interim || final || '...';
    if (final.trim()) {
      document.getElementById('manualInput').value = final.trim();
      processCommand(final.trim());
    }
  };

  recognition.onerror = (e) => {
    console.error('Speech error:', e.error);
    if (e.error === 'not-allowed') showToast('❌ Mic access denied. Allow microphone.');
    else if (e.error !== 'aborted') showToast('⚠️ Speech error: ' + e.error);
    stopListening();
  };

  recognition.onend = () => {
    if (isListening) {
      try { recognition.start(); } catch(err) {}
    }
  };

  try { recognition.start(); }
  catch(err) { showToast('Could not start mic: ' + err.message); }
}

function stopListening() {
  isListening = false;
  if (recognition) { try { recognition.stop(); } catch(e) {} }
  setStatus('Ready', '');
  document.getElementById('startBtn').disabled = false;
  document.getElementById('stopBtn').disabled = true;
  document.getElementById('voiceIndicator').classList.remove('active');
  document.getElementById('interimText').classList.remove('active');
  document.getElementById('interimText').textContent = 'Start listening to see speech here...';
}

function testMic() {
  navigator.mediaDevices.getUserMedia({ audio: true })
    .then(s => { showToast('✅ Microphone working!'); s.getTracks().forEach(t => t.stop()); })
    .catch(() => showToast('❌ Mic access denied'));
}

// ===== MANUAL INPUT =====
function processManualInput() {
  const input = document.getElementById('manualInput').value.trim();
  if (!input) return;
  processCommand(input);
  document.getElementById('manualInput').value = '';
}

document.getElementById('manualInput').addEventListener('keydown', e => {
  if (e.key === 'Enter') processManualInput();
});

// ===== QUICK COMMAND =====
function runCommand(cmd) {
  document.getElementById('manualInput').value = cmd;
  processCommand(cmd);
}

// ===== NLP ENGINE (using compromise.js) =====
function analyzeIntent(text) {
  const t = text.toLowerCase().trim();

  // Intent detection
  const intents = {
    draw: ['draw', 'sketch', 'diagram', 'show', 'illustrate', 'picture', 'image of', 'visualize'],
    solve: ['solve', 'calculate', 'compute', 'find', 'evaluate', 'what is', 'simplify', 'factor'],
    explain: ['explain', 'what is', 'what are', 'tell me', 'describe', 'definition of', 'meaning of', 'how does', 'why is'],
    write: ['write', 'notes on', 'note', 'summary of', 'summarize', 'key points', 'important points', 'list'],
    quiz: ['quiz', 'test me', 'ask me', 'question about', 'mcq', 'practice'],
    speak: ['speak', 'say', 'read out', 'pronounce']
  };

  for (const [intent, keywords] of Object.entries(intents)) {
    if (keywords.some(k => t.includes(k))) {
      const topic = extractTopic(t, keywords);
      return { intent, topic, raw: text };
    }
  }

  // Use compromise for deeper parsing
  if (window.nlp) {
    const doc = nlp(text);
    const nouns = doc.nouns().out('array');
    const verbs = doc.verbs().out('array');
    if (nouns.length > 0) {
      return { intent: 'explain', topic: nouns[0], raw: text };
    }
  }

  return { intent: 'explain', topic: t, raw: text };
}

function extractTopic(text, keywords) {
  let topic = text;
  keywords.forEach(k => { topic = topic.replace(k, ''); });
  return topic.replace(/[^a-zA-Z0-9 \-+=/]/g, '').trim() || text;
}

// ===== MAIN COMMAND PROCESSOR =====
function processCommand(text) {
  if (!text.trim()) return;
  setStatus('Processing...', 'processing');
  showOverlay(false);
  addToHistory(text);

  const { intent, topic } = analyzeIntent(text);
  showIntentBadge(intent, topic);

  setTimeout(() => {
    switch (intent) {
      case 'draw':   handleDraw(topic, text); break;
      case 'solve':  handleSolve(text); break;
      case 'write':  handleNotes(topic); break;
      case 'quiz':   handleQuiz(topic); break;
      default:       handleExplain(topic, text); break;
    }
    setStatus('Ready', '');
  }, 300);
}

// ===== EXPLAIN HANDLER =====
function handleExplain(topic, raw) {
  const t = topic.toLowerCase();
  const responses = getExplanation(t, raw);
  showOutput(responses.icon + ' ' + responses.title, responses.content);
  if (responses.quiz) showQuiz(responses.quiz);
}

function getExplanation(topic, raw) {
  // Science & Physics
  if (topic.includes('photosynthesis') || topic.includes('photo synthesis')) return {
    icon: '🌿', title: 'Photosynthesis',
    content: `<h2>🌿 Photosynthesis</h2>
    <p>The process by which green plants use sunlight to synthesize nutrients from CO₂ and water.</p>
    <div class="math-block">6CO₂ + 6H₂O + Light Energy → C₆H₁₂O₆ + 6O₂</div>
    <h3>Key Steps:</h3>
    <div class="step"><div class="step-num">1</div><div><b>Light Absorption</b> — Chlorophyll absorbs sunlight (mainly red & blue wavelengths)</div></div>
    <div class="step"><div class="step-num">2</div><div><b>Light Reactions</b> — Water splits, ATP + NADPH produced, O₂ released</div></div>
    <div class="step"><div class="step-num">3</div><div><b>Calvin Cycle</b> — CO₂ fixed into glucose using ATP + NADPH</div></div>
    <h3>📍 Location:</h3><p>Occurs in <span class="highlight">chloroplasts</span> — specifically the thylakoid & stroma</p>
    <h3>💡 Key Terms:</h3>
    <span class="tag">Chlorophyll</span><span class="tag">Chloroplast</span><span class="tag">ATP</span><span class="tag">Calvin Cycle</span><span class="tag">Stroma</span>`,
    quiz: { q: 'Where does photosynthesis occur?', opts: ['Mitochondria','Chloroplast','Nucleus','Ribosome'], ans: 1 }
  };

  if (topic.includes('newton') || topic.includes('newton law')) return {
    icon: '🍎', title: "Newton's Laws",
    content: `<h2>🍎 Newton's Three Laws of Motion</h2>
    <div class="step"><div class="step-num">1</div><div><b>Law of Inertia</b> — An object at rest stays at rest; an object in motion stays in motion unless acted upon by an external force.</div></div>
    <div class="step"><div class="step-num">2</div><div><b>F = ma</b> — Force equals mass times acceleration. <div class="math-block">F = m × a</div></div></div>
    <div class="step"><div class="step-num">3</div><div><b>Action-Reaction</b> — For every action, there is an equal and opposite reaction.</div></div>
    <h3>Real-World Examples:</h3>
    <ul><li>🚗 Seat belts use Law 1 (inertia)</li><li>🚀 Rockets use Law 3 (thrust)</li><li>⚽ Kicking a ball uses Law 2</li></ul>`,
    quiz: { q: "F = ma represents Newton's ___ Law", opts: ['1st','2nd','3rd','4th'], ans: 1 }
  };

  if (topic.includes('ohm') || topic.includes('ohm law')) return {
    icon: '⚡', title: "Ohm's Law",
    content: `<h2>⚡ Ohm's Law</h2>
    <p>The relationship between Voltage, Current, and Resistance in an electric circuit.</p>
    <div class="math-block">V = I × R</div>
    <ul>
      <li><span class="highlight">V</span> = Voltage (Volts)</li>
      <li><span class="highlight">I</span> = Current (Amperes)</li>
      <li><span class="highlight">R</span> = Resistance (Ohms Ω)</li>
    </ul>
    <h3>Derived Formulas:</h3>
    <div class="math-block">I = V / R &nbsp;&nbsp;&nbsp; R = V / I</div>
    <h3>Example:</h3>
    <p>If V = 12V and R = 4Ω → I = 12/4 = <span class="highlight">3 Amperes</span></p>`,
    quiz: { q: 'If V=10V, R=5Ω, find I', opts: ['1A','2A','3A','5A'], ans: 1 }
  };

  if (topic.includes('water cycle') || topic.includes('hydrological')) return {
    icon: '💧', title: 'Water Cycle',
    content: `<h2>💧 The Water Cycle</h2>
    <div class="step"><div class="step-num">1</div><div><b>Evaporation</b> — Sun heats water in oceans/lakes, water vapor rises</div></div>
    <div class="step"><div class="step-num">2</div><div><b>Condensation</b> — Water vapor cools, forms clouds</div></div>
    <div class="step"><div class="step-num">3</div><div><b>Precipitation</b> — Water falls as rain/snow/hail</div></div>
    <div class="step"><div class="step-num">4</div><div><b>Collection</b> — Water collects in rivers, lakes, groundwater</div></div>
    <div class="step"><div class="step-num">5</div><div><b>Transpiration</b> — Plants release water vapor through leaves</div></div>
    <span class="tag">Evaporation</span><span class="tag">Condensation</span><span class="tag">Precipitation</span><span class="tag">Runoff</span>`,
    quiz: { q: 'Which process converts liquid water to vapor?', opts: ['Condensation','Precipitation','Evaporation','Transpiration'], ans: 2 }
  };

  if (topic.includes('ai') || topic.includes('artificial intelligence')) return {
    icon: '🤖', title: 'Artificial Intelligence',
    content: `<h2>🤖 Artificial Intelligence (AI)</h2>
    <p>AI is the simulation of human intelligence in machines programmed to think and learn.</p>
    <h3>Types of AI:</h3>
    <ul><li><b>Narrow AI</b> — Specific tasks (Siri, Chess engine)</li>
    <li><b>General AI</b> — Human-level intelligence (theoretical)</li>
    <li><b>Super AI</b> — Beyond human intelligence (future concept)</li></ul>
    <h3>Key Branches:</h3>
    <span class="tag">Machine Learning</span><span class="tag">Deep Learning</span><span class="tag">NLP</span><span class="tag">Computer Vision</span><span class="tag">Robotics</span>
    <h3>Applications:</h3>
    <ul><li>🏥 Healthcare — disease detection</li><li>🚗 Self-driving cars</li><li>💬 Chatbots (like me!)</li></ul>`,
    quiz: { q: 'What does NLP stand for in AI?', opts: ['Natural Learning Process','Natural Language Processing','Neural Logic Program','None'], ans: 1 }
  };

  if (topic.includes('dbms') || topic.includes('database')) return {
    icon: '🗄️', title: 'DBMS',
    content: `<h2>🗄️ Database Management System (DBMS)</h2>
    <p>Software to create, manage, and access databases efficiently.</p>
    <h3>Types:</h3>
    <ul><li><b>Relational (RDBMS)</b> — MySQL, Oracle, PostgreSQL</li>
    <li><b>NoSQL</b> — MongoDB, Cassandra</li>
    <li><b>Hierarchical</b> — IMS</li></ul>
    <h3>Key Concepts:</h3>
    <span class="tag">Tables</span><span class="tag">SQL</span><span class="tag">Primary Key</span><span class="tag">Foreign Key</span><span class="tag">Normalization</span><span class="tag">ACID</span>
    <h3>ACID Properties:</h3>
    <div class="step"><div class="step-num">A</div><div><b>Atomicity</b> — All or nothing</div></div>
    <div class="step"><div class="step-num">C</div><div><b>Consistency</b> — DB stays valid</div></div>
    <div class="step"><div class="step-num">I</div><div><b>Isolation</b> — Transactions don't interfere</div></div>
    <div class="step"><div class="step-num">D</div><div><b>Durability</b> — Changes persist</div></div>`,
    quiz: { q: 'What does ACID stand for in DBMS?', opts: ['Atomicity, Consistency, Isolation, Durability','All Changes In Database','Automatic Commit In DB','None'], ans: 0 }
  };

  if (topic.includes('gravity') || topic.includes('gravitation')) return {
    icon: '🌍', title: 'Gravity',
    content: `<h2>🌍 Gravity & Gravitation</h2>
    <div class="math-block">F = G × (m₁ × m₂) / r²</div>
    <ul><li><b>G</b> = 6.674 × 10⁻¹¹ Nm²/kg²</li><li><b>g</b> = 9.8 m/s² on Earth surface</li></ul>
    <h3>Key Facts:</h3>
    <ul><li>Gravity keeps planets in orbit</li><li>Discovered by Sir Isaac Newton (1687)</li><li>Einstein — gravity curves spacetime</li></ul>`,
    quiz: { q: "What is value of g on Earth's surface?", opts: ['9.8 m/s²','10 m/s²','8.9 m/s²','11 m/s²'], ans: 0 }
  };

  // Default fallback with compromise NLP
  let doc;
  try { doc = nlp(raw); } catch(e) { doc = null; }
  const nouns = doc ? doc.nouns().out('array').slice(0,5) : [];

  return {
    icon: '📚', title: `Topic: ${topic}`,
    content: `<h2>📚 ${capitalizeFirst(topic)}</h2>
    <p>Here's a structured overview of <b>${capitalizeFirst(topic)}</b>:</p>
    <div class="step"><div class="step-num">1</div><div><b>Definition</b> — ${capitalizeFirst(topic)} is a fundamental concept studied across multiple disciplines.</div></div>
    <div class="step"><div class="step-num">2</div><div><b>Importance</b> — Understanding ${topic} helps build a strong foundation in the subject.</div></div>
    <div class="step"><div class="step-num">3</div><div><b>Applications</b> — Applied in real-world scenarios across science, technology, and daily life.</div></div>
    ${nouns.length ? `<h3>Related Concepts:</h3>${nouns.map(n=>`<span class="tag">${n}</span>`).join('')}` : ''}
    <p style="margin-top:0.8rem;color:var(--text3);font-size:0.78rem">💡 Tip: For detailed notes, say "write notes on ${topic}"</p>`
  };
}

// ===== NOTES HANDLER =====
function handleNotes(topic) {
  const t = topic.toLowerCase();
  let content = `<h2>📝 Notes: ${capitalizeFirst(topic)}</h2>`;

  const notesMap = {
    'ai': `<ul>
      <li>AI = machines mimicking human intelligence</li>
      <li>Types: Narrow, General, Super AI</li>
      <li>ML: learning from data without explicit programming</li>
      <li>Deep Learning: neural networks with many layers</li>
      <li>NLP: understanding human language</li>
      <li>Key applications: healthcare, autonomous vehicles, chatbots</li>
    </ul>`,
    'dbms': `<ul>
      <li>DBMS = software to manage databases</li>
      <li>Types: Relational, NoSQL, Hierarchical, Network</li>
      <li>SQL: Structured Query Language</li>
      <li>Keys: Primary, Foreign, Candidate, Super</li>
      <li>Normalization: 1NF, 2NF, 3NF, BCNF</li>
      <li>ACID: Atomicity, Consistency, Isolation, Durability</li>
    </ul>`,
    'python': `<ul>
      <li>High-level, interpreted, dynamically typed language</li>
      <li>Created by Guido van Rossum (1991)</li>
      <li>Data types: int, float, str, list, tuple, dict, set</li>
      <li>OOP: class, object, inheritance, polymorphism</li>
      <li>Libraries: NumPy, Pandas, Matplotlib, TensorFlow</li>
      <li>Used in: AI, web dev, automation, data science</li>
    </ul>`
  };

  const key = Object.keys(notesMap).find(k => t.includes(k));
  content += key ? notesMap[key] : `<ul>
    <li>Definition and basic concepts of ${capitalizeFirst(topic)}</li>
    <li>Historical background and discovery</li>
    <li>Core principles and formulas</li>
    <li>Real-world applications</li>
    <li>Important terms: <span class="tag">${topic}</span></li>
    <li>Exam tips: Focus on definitions, formulas, and examples</li>
  </ul>`;

  showOutput('📝 Notes', content);
}

// ===== SOLVE HANDLER =====
function handleSolve(text) {
  const expr = text.replace(/solve|calculate|compute|find|evaluate|what is|simplify/gi, '').trim();
  let content = `<h2>🔢 Math Solver</h2><p>Expression: <span class="highlight">${expr}</span></p>`;

  // Linear equation: ax + b = c
  const linMatch = expr.match(/(-?\d*\.?\d*)\s*x\s*([+\-]\s*\d+\.?\d*)?\s*=\s*(-?\d+\.?\d*)/i);
  if (linMatch) {
    const a = parseFloat(linMatch[1] || '1') || 1;
    const b = parseFloat((linMatch[2] || '0').replace(/\s/g,'')) || 0;
    const c = parseFloat(linMatch[3]);
    const x = (c - b) / a;
    content += `<h3>Steps:</h3>
    <div class="step"><div class="step-num">1</div><div>Write equation: <span class="math-block">${expr}</span></div></div>
    <div class="step"><div class="step-num">2</div><div>Move constants: ${a}x = ${c} - (${b}) = ${c-b}</div></div>
    <div class="step"><div class="step-num">3</div><div>Divide both sides by ${a}</div></div>
    <div class="math-block">x = ${c-b} / ${a} = <b>${x.toFixed(4).replace(/\.?0+$/, '')}</b></div>
    <p>✅ Answer: <span class="highlight">x = ${x}</span></p>`;
  }
  // Quadratic: ax² + bx + c = 0
  else if (expr.match(/x\^?2|x²/i)) {
    content += `<h3>Quadratic Formula:</h3>
    <div class="math-block">x = (-b ± √(b² - 4ac)) / 2a</div>
    <p>Identify a, b, c from your equation and substitute into the formula.</p>`;
  }
  // Simple arithmetic
  else {
    try {
      const cleaned = expr.replace(/[^0-9+\-*/.() ]/g, '');
      const result = Function('"use strict"; return (' + cleaned + ')')();
      content += `<div class="math-block">${expr} = <b>${result}</b></div><p>✅ Result: <span class="highlight">${result}</span></p>`;
    } catch {
      content += `<p>Please format as: <b>2x + 5 = 15</b> or <b>5 * 6 + 2</b></p>`;
    }
  }

  showOutput('🔢 Solver', content);
}

// ===== DRAW HANDLER =====
function handleDraw(topic, raw) {
  const t = (topic + raw).toLowerCase();
  showOverlay(false);

  const drawFns = {
    heart: drawHeart,
    flower: drawFlower,
    'water cycle': drawWaterCycle,
    sun: drawSun,
    house: drawHouse,
    tree: drawTree,
    circle: () => drawShape('circle'),
    square: () => drawShape('square'),
    triangle: drawTriangle,
    star: drawStar,
    'human cell': drawCell,
    cell: drawCell,
    atom: drawAtom
  };

  const key = Object.keys(drawFns).find(k => t.includes(k));

  if (key) {
    saveToUndo();
    clearCanvas();
    setBg('#ffffff');
    drawFns[key]();
    showOutput('🎨 Drawing', `<h2>🎨 Drew: ${capitalizeFirst(key)}</h2><p>Drawing rendered on the canvas!</p><p style="color:var(--text3);font-size:0.78rem">Use Smart Stylus to add more details</p>`);
  } else {
    // Generic shape drawing
    saveToUndo();
    setBg('#ffffff');
    const cx = mainCanvas.width / 2, cy = mainCanvas.height / 2;
    ctx.strokeStyle = '#5b6fd4';
    ctx.lineWidth = 3;
    ctx.font = 'bold 18px Space Grotesk, sans-serif';
    ctx.fillStyle = '#5b6fd4';
    ctx.textAlign = 'center';
    ctx.fillText(`[ ${capitalizeFirst(topic)} ]`, cx, cy - 20);
    ctx.textAlign = 'left';
    showOutput('🎨 Drawing', `<h2>🎨 ${capitalizeFirst(topic)}</h2><p>Placeholder drawn! Try: "draw heart", "draw flower", "draw water cycle", "draw atom"</p>`);
  }
}

// ===== DRAWING FUNCTIONS =====
function drawHeart() {
  const cx = mainCanvas.width / 2, cy = mainCanvas.height / 2;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx, cy + 60);
  for (let i = 0; i <= 360; i++) {
    const r = i * Math.PI / 180;
    const x = cx + 16 * Math.pow(Math.sin(r), 3) * 12;
    const y = cy - (13 * Math.cos(r) - 5 * Math.cos(2*r) - 2 * Math.cos(3*r) - Math.cos(4*r)) * 8;
    i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  }
  ctx.fillStyle = '#ef4444';
  ctx.fill();
  ctx.strokeStyle = '#b91c1c';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
  addLabel(mainCanvas.width/2, mainCanvas.height/2 + 130, '❤️ Heart');
}

function drawFlower() {
  const cx = mainCanvas.width / 2, cy = mainCanvas.height / 2;
  ctx.save();
  const colors = ['#f59e0b','#ef4444','#ec4899','#8b5cf6','#3b82f6','#10b981'];
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.ellipse(cx + 50 * Math.cos(i * Math.PI/3), cy + 50 * Math.sin(i * Math.PI/3), 30, 18, i * Math.PI/3, 0, 2*Math.PI);
    ctx.fillStyle = colors[i];
    ctx.globalAlpha = 0.85;
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.beginPath();
  ctx.arc(cx, cy, 22, 0, 2*Math.PI);
  ctx.fillStyle = '#fbbf24';
  ctx.fill();
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Stem
  ctx.beginPath();
  ctx.moveTo(cx, cy + 22);
  ctx.lineTo(cx, cy + 130);
  ctx.strokeStyle = '#16a34a';
  ctx.lineWidth = 4;
  ctx.stroke();
  // Leaves
  ctx.beginPath();
  ctx.ellipse(cx - 30, cy + 80, 28, 12, -Math.PI/4, 0, 2*Math.PI);
  ctx.fillStyle = '#22c55e';
  ctx.globalAlpha = 0.8;
  ctx.fill();
  ctx.restore();
  addLabel(cx, cy + 160, '🌸 Flower');
}

function drawWaterCycle() {
  const w = mainCanvas.width, h = mainCanvas.height;
  ctx.save();
  // Sky
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.6);
  sky.addColorStop(0, '#bfdbfe');
  sky.addColorStop(1, '#e0f2fe');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h * 0.7);
  // Ground
  const grd = ctx.createLinearGradient(0, h*0.7, 0, h);
  grd.addColorStop(0, '#86efac');
  grd.addColorStop(1, '#4ade80');
  ctx.fillStyle = grd;
  ctx.fillRect(0, h * 0.7, w, h * 0.3);
  // Sun
  ctx.beginPath();
  ctx.arc(w * 0.15, h * 0.15, 40, 0, 2*Math.PI);
  ctx.fillStyle = '#fbbf24';
  ctx.fill();
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 3;
  ctx.stroke();
  // Cloud
  drawCloud(w * 0.6, h * 0.15);
  // Ocean
  ctx.beginPath();
  ctx.ellipse(w * 0.2, h * 0.75, 90, 30, 0, 0, 2*Math.PI);
  ctx.fillStyle = '#3b82f6';
  ctx.globalAlpha = 0.8;
  ctx.fill();
  ctx.globalAlpha = 1;
  // Mountain
  ctx.beginPath();
  ctx.moveTo(w*0.5, h*0.7);
  ctx.lineTo(w*0.65, h*0.4);
  ctx.lineTo(w*0.8, h*0.7);
  ctx.fillStyle = '#6b7280';
  ctx.fill();
  // Snow
  ctx.beginPath();
  ctx.moveTo(w*0.65, h*0.4);
  ctx.lineTo(w*0.6, h*0.52);
  ctx.lineTo(w*0.7, h*0.52);
  ctx.fillStyle = 'white';
  ctx.fill();
  // Labels
  ctx.font = 'bold 13px Space Grotesk, sans-serif';
  ctx.fillStyle = '#1e40af';
  ctx.fillText('☁ CONDENSATION', w*0.5, h*0.12);
  ctx.fillStyle = '#0369a1';
  ctx.fillText('⬆ EVAPORATION', w*0.25, h*0.55);
  ctx.fillStyle = '#1d4ed8';
  ctx.fillText('🌧 PRECIPITATION', w*0.58, h*0.32);
  ctx.fillStyle = '#15803d';
  ctx.fillText('〰 RUNOFF', w*0.55, h*0.82);
  ctx.fillStyle = '#b45309';
  ctx.fillText('☀ SUN', w*0.08, h*0.28);
  ctx.restore();
  addLabel(w/2, h - 15, '💧 Water Cycle Diagram');
}

function drawCloud(cx, cy) {
  ctx.save();
  ctx.fillStyle = 'white';
  ctx.strokeStyle = '#9ca3af';
  ctx.lineWidth = 2;
  [[0,0,35],[-30,10,25],[30,10,25],[-15,20,20],[15,20,20]].forEach(([dx,dy,r]) => {
    ctx.beginPath();
    ctx.arc(cx+dx, cy+dy, r, 0, 2*Math.PI);
    ctx.fill();
    ctx.stroke();
  });
  ctx.restore();
}

function drawSun() {
  const cx = mainCanvas.width/2, cy = mainCanvas.height/2;
  ctx.save();
  for (let i = 0; i < 12; i++) {
    ctx.beginPath();
    ctx.moveTo(cx + 65*Math.cos(i*Math.PI/6), cy + 65*Math.sin(i*Math.PI/6));
    ctx.lineTo(cx + 90*Math.cos(i*Math.PI/6), cy + 90*Math.sin(i*Math.PI/6));
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(cx, cy, 60, 0, 2*Math.PI);
  ctx.fillStyle = '#fbbf24';
  ctx.fill();
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();
  addLabel(cx, cy + 110, '☀️ Sun');
}

function drawHouse() {
  const cx = mainCanvas.width/2 - 70, cy = mainCanvas.height/2 - 60;
  ctx.save();
  // Roof
  ctx.beginPath();
  ctx.moveTo(cx, cy + 80);
  ctx.lineTo(cx + 70, cy);
  ctx.lineTo(cx + 140, cy + 80);
  ctx.fillStyle = '#ef4444';
  ctx.fill();
  ctx.stroke();
  // Walls
  ctx.fillStyle = '#fef3c7';
  ctx.strokeStyle = '#92400e';
  ctx.lineWidth = 2;
  ctx.fillRect(cx + 10, cy + 80, 120, 100);
  ctx.strokeRect(cx + 10, cy + 80, 120, 100);
  // Door
  ctx.fillStyle = '#92400e';
  ctx.fillRect(cx + 55, cy + 130, 30, 50);
  // Windows
  ctx.fillStyle = '#bfdbfe';
  ctx.fillRect(cx + 20, cy + 95, 30, 25);
  ctx.fillRect(cx + 90, cy + 95, 30, 25);
  ctx.restore();
  addLabel(mainCanvas.width/2, cy + 200, '🏠 House');
}

function drawTree() {
  const cx = mainCanvas.width/2, cy = mainCanvas.height/2;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx - 70, cy + 80);
  ctx.lineTo(cx, cy - 100);
  ctx.lineTo(cx + 70, cy + 80);
  ctx.fillStyle = '#16a34a';
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(cx - 55, cy + 20);
  ctx.lineTo(cx, cy - 120);
  ctx.lineTo(cx + 55, cy + 20);
  ctx.fillStyle = '#15803d';
  ctx.fill();
  ctx.fillStyle = '#92400e';
  ctx.fillRect(cx - 12, cy + 80, 24, 70);
  ctx.restore();
  addLabel(cx, cy + 170, '🌲 Tree');
}

function drawShape(shape) {
  const cx = mainCanvas.width/2, cy = mainCanvas.height/2;
  ctx.save();
  ctx.strokeStyle = brushColor;
  ctx.lineWidth = 3;
  if (shape === 'circle') {
    ctx.beginPath();
    ctx.arc(cx, cy, 100, 0, 2*Math.PI);
    ctx.fillStyle = brushColor + '33';
    ctx.fill();
    ctx.stroke();
  } else if (shape === 'square') {
    ctx.strokeRect(cx-100, cy-100, 200, 200);
  }
  ctx.restore();
}

function drawTriangle() {
  const cx = mainCanvas.width/2, cy = mainCanvas.height/2;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx, cy - 100);
  ctx.lineTo(cx + 100, cy + 80);
  ctx.lineTo(cx - 100, cy + 80);
  ctx.closePath();
  ctx.fillStyle = brushColor + '33';
  ctx.fill();
  ctx.strokeStyle = brushColor;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();
  addLabel(cx, cy + 110, '△ Triangle');
}

function drawStar() {
  const cx = mainCanvas.width/2, cy = mainCanvas.height/2;
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i < 5; i++) {
    const outer = { x: cx + 90*Math.cos((i*4*Math.PI/5) - Math.PI/2), y: cy + 90*Math.sin((i*4*Math.PI/5) - Math.PI/2) };
    const inner = { x: cx + 38*Math.cos(((i*4+2)*Math.PI/5) - Math.PI/2), y: cy + 38*Math.sin(((i*4+2)*Math.PI/5) - Math.PI/2) };
    i === 0 ? ctx.moveTo(outer.x, outer.y) : ctx.lineTo(outer.x, outer.y);
    ctx.lineTo(inner.x, inner.y);
  }
  ctx.closePath();
  ctx.fillStyle = '#fbbf24';
  ctx.fill();
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
  addLabel(cx, cy + 110, '⭐ Star');
}

function drawCell() {
  const cx = mainCanvas.width/2, cy = mainCanvas.height/2;
  ctx.save();
  // Cell membrane
  ctx.beginPath();
  ctx.ellipse(cx, cy, 140, 100, 0, 0, 2*Math.PI);
  ctx.strokeStyle = '#16a34a';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#dcfce7';
  ctx.fill();
  // Nucleus
  ctx.beginPath();
  ctx.ellipse(cx, cy, 45, 38, 0, 0, 2*Math.PI);
  ctx.fillStyle = '#fde68a';
  ctx.fill();
  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Mitochondria
  ctx.beginPath();
  ctx.ellipse(cx + 75, cy - 30, 25, 14, -0.5, 0, 2*Math.PI);
  ctx.fillStyle = '#fca5a5';
  ctx.fill();
  ctx.strokeStyle = '#dc2626';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // Labels
  ctx.font = '11px Space Grotesk';
  ctx.fillStyle = '#166534';
  ctx.fillText('Cell Membrane', cx - 130, cy - 110);
  ctx.fillStyle = '#92400e';
  ctx.fillText('Nucleus', cx - 15, cy + 5);
  ctx.fillStyle = '#991b1b';
  ctx.fillText('Mitochondria', cx + 50, cy - 50);
  ctx.restore();
  addLabel(cx, cy + 120, '🔬 Human Cell');
}

function drawAtom() {
  const cx = mainCanvas.width/2, cy = mainCanvas.height/2;
  ctx.save();
  // Nucleus
  ctx.beginPath();
  ctx.arc(cx, cy, 20, 0, 2*Math.PI);
  ctx.fillStyle = '#ef4444';
  ctx.fill();
  ctx.strokeStyle = '#b91c1c';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Electron orbits
  const orbits = [[80, 0], [80, Math.PI/3], [80, -Math.PI/3]];
  orbits.forEach(([r, angle]) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.ellipse(0, 0, r, 30, 0, 0, 2*Math.PI);
    ctx.strokeStyle = '#60a5fa';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    // Electron
    ctx.beginPath();
    ctx.arc(r, 0, 7, 0, 2*Math.PI);
    ctx.fillStyle = '#3b82f6';
    ctx.fill();
    ctx.restore();
  });
  ctx.restore();
  addLabel(cx, cy + 120, '⚛️ Atom');
}

function addLabel(x, y, text) {
  ctx.save();
  ctx.font = 'bold 14px Space Grotesk, sans-serif';
  ctx.fillStyle = '#374151';
  ctx.textAlign = 'center';
  ctx.fillText(text, x, y);
  ctx.textAlign = 'left';
  ctx.restore();
}

// ===== QUIZ HANDLER =====
function handleQuiz(topic) {
  const t = topic.toLowerCase();
  const quizMap = {
    'photosynthesis': { q:'What is the main product of photosynthesis?', opts:['Oxygen','Glucose','Carbon dioxide','Water'], ans:1 },
    'newton': { q:"Newton's second law states F = ?", opts:['m+a','m-a','m×a','m÷a'], ans:2 },
    'ohm': { q:"Ohm's Law formula is?", opts:['V=IR','V=I/R','V=I+R','V=I-R'], ans:0 },
    'ai': { q:'Which is NOT a type of ML?', opts:['Supervised','Unsupervised','Reinforcement','Predictive Correction'], ans:3 },
  };
  const key = Object.keys(quizMap).find(k => t.includes(k));
  const quiz = key ? quizMap[key] : {
    q: `Quick question about ${capitalizeFirst(topic)}: Is this concept important in science?`,
    opts: ['Yes, definitely','No','Partially','Not sure'], ans: 0
  };
  showOutput('🧪 Quiz Time!', `<h2>🧪 Quiz: ${capitalizeFirst(topic)}</h2><p>Test your knowledge!</p>`);
  showQuiz(quiz);
}

function showQuiz(quiz) {
  const section = document.getElementById('quizSection');
  const content = document.getElementById('quizContent');
  section.classList.remove('hidden');
  content.innerHTML = `<p class="quiz-q">${quiz.q}</p>` +
    quiz.opts.map((o, i) => `<button class="quiz-option" onclick="checkAnswer(this, ${i}, ${quiz.ans})">${o}</button>`).join('');
}

function checkAnswer(btn, selected, correct) {
  document.querySelectorAll('.quiz-option').forEach(b => b.disabled = true);
  btn.classList.add(selected === correct ? 'correct' : 'wrong');
  if (selected !== correct) {
    document.querySelectorAll('.quiz-option')[correct].classList.add('correct');
  }
  showToast(selected === correct ? '✅ Correct!' : '❌ Wrong! See highlighted answer');
}

// ===== TTS =====
function speakOutput() {
  const text = document.getElementById('outputContent').innerText.replace(/[^\w\s.,]/g, ' ');
  if (!text.trim()) return showToast('Nothing to speak');
  stopSpeaking();
  currentUtterance = new SpeechSynthesisUtterance(text);
  currentUtterance.lang = document.getElementById('langSelect').value;
  currentUtterance.rate = parseFloat(document.getElementById('ttsSpeed').value);
  speechSynthesis.speak(currentUtterance);
  showToast('🔊 Speaking...');
}

function stopSpeaking() {
  speechSynthesis.cancel();
  currentUtterance = null;
}

// ===== UI HELPERS =====
function showOutput(title, html) {
  const el = document.getElementById('outputContent');
  el.classList.remove('fade-in');
  void el.offsetWidth;
  el.classList.add('fade-in');
  el.innerHTML = html;
}

function showIntentBadge(intent, topic) {
  const icons = { explain:'🔍', draw:'🎨', solve:'🔢', write:'📝', quiz:'🧪', speak:'🔊' };
  const badge = document.getElementById('intentBadge');
  badge.classList.remove('hidden');
  badge.classList.add('slide-in');
  document.getElementById('intentIcon').textContent = icons[intent] || '🧠';
  document.getElementById('intentLabel').textContent = `${intent.toUpperCase()}: ${capitalizeFirst(topic.substring(0,25))}`;
}

function showOverlay(show) {
  document.getElementById('canvasOverlay').classList.toggle('hidden', !show);
}

function setStatus(text, type) {
  document.getElementById('statusText').textContent = text;
  const dot = document.querySelector('.status-dot');
  dot.className = 'status-dot';
  if (type) dot.classList.add(type);
}

function addToHistory(text) {
  historyItems.unshift(text);
  if (historyItems.length > 15) historyItems.pop();
  const list = document.getElementById('historyList');
  list.innerHTML = historyItems.map(item =>
    `<div class="history-item" onclick="runCommand('${item.replace(/'/g,"\\'")}')">▸ ${item}</div>`
  ).join('');
}

function clearOutput() {
  document.getElementById('outputContent').innerHTML = `<div class="output-placeholder"><div class="ph-icon">🧠</div><p>AI responses will appear here</p><p class="ph-hint">Speak or type a command to get started</p></div>`;
  document.getElementById('intentBadge').classList.add('hidden');
  document.getElementById('quizSection').classList.add('hidden');
}

function copyOutput() {
  const text = document.getElementById('outputContent').innerText;
  navigator.clipboard.writeText(text).then(() => showToast('📋 Copied!')).catch(() => showToast('Copy failed'));
}

function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 2500);
}

function toggleTheme() {
  isDarkTheme = !isDarkTheme;
  document.documentElement.setAttribute('data-theme', isDarkTheme ? 'dark' : 'light');
  document.getElementById('themeBtn').textContent = isDarkTheme ? '🌙' : '☀️';
  showToast(isDarkTheme ? '🌙 Dark mode' : '☀️ Light mode');
}

function capitalizeFirst(str) {
  if (!str) return '';
  return str.charAt(0).toUpperCase() + str.slice(1);
}

// ===== KEYBOARD SHORTCUTS =====
document.addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey) {
    if (e.key === 'z') { e.preventDefault(); undoCanvas(); }
    if (e.key === 'y') { e.preventDefault(); redoCanvas(); }
    if (e.key === 's') { e.preventDefault(); saveCanvas(); }
  }
  if (e.key === 'Escape') stopListening();
});

// ===== INIT =====
document.addEventListener('DOMContentLoaded', () => {
  setTool('pen');
  showToast('🎓 AI Smart Board Ready!');
});