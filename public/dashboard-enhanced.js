// Enhanced AI Digital Board with Complete Lecture Notes
let currentUser = {
  email: localStorage.getItem('email'),
  name: localStorage.getItem('name'),
  role: localStorage.getItem('role')
};

let isRecording = false;
let recognition = null;
let currentTranscript = '';
let currentStructuredNotes = null;
let socket = io();

// Drawing variables
let canvas, ctx;
let isDrawing = false;
let currentTool = 'pen';
let currentColor = '#4e73df';
let brushSize = 3;
let startX, startY;

// Check authentication
if (!currentUser.email) {
  window.location.href = 'login.html';
}

// Initialize page
document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('userName').textContent = currentUser.name;
  document.getElementById('userRole').textContent = currentUser.role.charAt(0).toUpperCase() + currentUser.role.slice(1);
  document.getElementById('userAvatar').textContent = currentUser.name.charAt(0).toUpperCase();
  
  initCanvas();
  initSpeechRecognition();
  
  const savedTheme = localStorage.getItem('theme') || 'brown';
  document.body.className = 'theme-' + savedTheme;
  
  // Update brush size display
  document.querySelector('.brush-size').addEventListener('input', (e) => {
    document.getElementById('brushSizeDisplay').textContent = e.target.value + 'px';
  });
});

// Initialize Canvas for Drawing
function initCanvas() {
  canvas = document.getElementById('drawingCanvas');
  if (!canvas) return;
  
  ctx = canvas.getContext('2d');
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  
  // Mouse events
  canvas.addEventListener('mousedown', startDrawing);
  canvas.addEventListener('mousemove', draw);
  canvas.addEventListener('mouseup', stopDrawing);
  canvas.addEventListener('mouseout', stopDrawing);
  
  // Touch events for mobile
  canvas.addEventListener('touchstart', handleTouch);
  canvas.addEventListener('touchmove', handleTouch);
  canvas.addEventListener('touchend', stopDrawing);
}

function handleTouch(e) {
  e.preventDefault();
  const touch = e.touches[0];
  const mouseEvent = new MouseEvent(e.type === 'touchstart' ? 'mousedown' : 
                                   e.type === 'touchmove' ? 'mousemove' : 'mouseup', {
    clientX: touch.clientX,
    clientY: touch.clientY
  });
  canvas.dispatchEvent(mouseEvent);
}

function startDrawing(e) {
  isDrawing = true;
  const rect = canvas.getBoundingClientRect();
  startX = e.clientX - rect.left;
  startY = e.clientY - rect.top;
  
  if (currentTool === 'pen' || currentTool === 'eraser') {
    ctx.beginPath();
    ctx.moveTo(startX, startY);
  }
}

function draw(e) {
  if (!isDrawing) return;
  
  const rect = canvas.getBoundingClientRect();
  const x = e.clientX - rect.left;
  const y = e.clientY - rect.top;
  
  ctx.lineWidth = brushSize;
  
  if (currentTool === 'pen') {
    ctx.strokeStyle = currentColor;
    ctx.lineTo(x, y);
    ctx.stroke();
  } else if (currentTool === 'eraser') {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = brushSize * 3;
    ctx.lineTo(x, y);
    ctx.stroke();
  } else if (currentTool === 'line') {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = currentColor;
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.lineTo(x, y);
    ctx.stroke();
  } else if (currentTool === 'rectangle') {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = currentColor;
    ctx.strokeRect(startX, startY, x - startX, y - startY);
  } else if (currentTool === 'circle') {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = currentColor;
    const radius = Math.sqrt(Math.pow(x - startX, 2) + Math.pow(y - startY, 2));
    ctx.beginPath();
    ctx.arc(startX, startY, radius, 0, 2 * Math.PI);
    ctx.stroke();
  }
}

function stopDrawing() {
  if (!isDrawing) return;
  isDrawing = false;
  ctx.closePath();
  
  // Emit drawing update for real-time collaboration
  socket.emit('drawing-update', {
    email: currentUser.email,
    drawingData: canvas.toDataURL()
  });
}

function setTool(tool) {
  currentTool = tool;
  document.querySelectorAll('.tool-btn').forEach(btn => btn.classList.remove('active'));
  event.target.classList.add('active');
  
  // Change cursor based on tool
  const cursors = {
    'pen': 'crosshair',
    'eraser': 'grab',
    'line': 'crosshair',
    'rectangle': 'crosshair',
    'circle': 'crosshair'
  };
  canvas.style.cursor = cursors[tool] || 'crosshair';
}

function setColor(color) {
  currentColor = color;
}

function setBrushSize(size) {
  brushSize = size;
}

function clearCanvas() {
  if (confirm('Clear the canvas?')) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  }
}

async function saveDrawing() {
  const drawingData = canvas.toDataURL();
  const title = prompt('Enter drawing title:');
  if (!title) return;
  
  try {
    await fetch('/api/save-drawing', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: currentUser.email, drawingData, title })
    });
    alert('Drawing saved successfully!');
  } catch (error) {
    alert('Error saving drawing');
  }
}

// Voice-based diagram generation
async function insertDiagram(type) {
  try {
    const res = await fetch('/api/generate-diagram', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ command: type, email: currentUser.email })
    });
    
    const data = await res.json();
    if (data.success) {
      const img = new Image();
      img.onload = () => {
        ctx.drawImage(img, 50, 50, 200, 200);
        socket.emit('diagram-created', {
          email: currentUser.email,
          diagramType: type,
          position: { x: 50, y: 50 }
        });
      };
      img.src = 'data:image/svg+xml;base64,' + btoa(data.diagram.svg);
      alert(`${type.charAt(0).toUpperCase() + type.slice(1)} diagram inserted!`);
    }
  } catch (error) {
    console.error('Error inserting diagram:', error);
    alert('Error creating diagram');
  }
}

// Enhanced Speech Recognition with real-time translation and noise filtering
function initSpeechRecognition() {
  if (!('webkitSpeechRecognition' in window)) {
    alert('Speech recognition not supported. Please use Chrome or Edge.');
    return;
  }
  
  recognition = new webkitSpeechRecognition();
  recognition.continuous = true;
  recognition.interimResults = true;
  recognition.lang = 'en-US';

  recognition.onresult = async (event) => {
    let interimTranscript = '';
    let finalTranscript = '';

    for (let i = event.resultIndex; i < event.results.length; i++) {
      const transcript = event.results[i][0].transcript;
      if (event.results[i].isFinal) {
        finalTranscript += transcript + ' ';
      } else {
        interimTranscript += transcript;
      }
    }

    if (finalTranscript) {
      // Check for voice diagram commands first
      const lowerText = finalTranscript.toLowerCase();
      if (lowerText.includes('draw circle') || lowerText.includes('create circle')) {
        insertDiagram('circle');
        return;
      } else if (lowerText.includes('draw square') || lowerText.includes('create square') || lowerText.includes('draw rectangle')) {
        insertDiagram('square');
        return;
      } else if (lowerText.includes('draw triangle') || lowerText.includes('create triangle')) {
        insertDiagram('triangle');
        return;
      } else if (lowerText.includes('draw arrow') || lowerText.includes('create arrow')) {
        insertDiagram('arrow');
        return;
      } else if (lowerText.includes('draw flowchart') || lowerText.includes('create flowchart') || lowerText.includes('make flowchart')) {
        insertDiagram('flowchart');
        return;
      } else if (lowerText.includes('draw graph') || lowerText.includes('create graph') || lowerText.includes('make graph')) {
        insertDiagram('graph');
        return;
      }
      
      // Process lecture text with enhanced filtering
      await processLectureTextWithTranslation(finalTranscript);
    }
  };

  recognition.onerror = (event) => {
    console.error('Speech recognition error:', event.error);
    if (isRecording && event.error !== 'no-speech') {
      console.log('Continuing despite error:', event.error);
      // Don't stop recording for minor errors
    }
  };
}

// Enhanced lecture text processing with translation and summary
async function processLectureTextWithTranslation(text) {
  try {
    // Process text with enhanced NLP
    const res = await fetch('/api/process-text', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, email: currentUser.email })
    });
    
    const data = await res.json();
    if (data.success && data.filteredText) {
      currentTranscript += data.filteredText + ' ';
      currentStructuredNotes = data.structuredNotes;
      
      // Update main display
      document.getElementById('boardDisplay').innerHTML = data.formattedHTML;
      
      // Generate student summary
      await generateStudentSummary(currentTranscript);
      
      // Translate for students if needed
      const studentLang = document.getElementById('studentLang')?.value;
      if (studentLang && studentLang !== 'en') {
        await translateForStudents(data.filteredText, studentLang);
      }
      
      // Save to history
      saveToHistory();
      
      // Emit for real-time collaboration
      socket.emit('lecture-update', {
        email: currentUser.email,
        content: data.formattedHTML,
        structuredNotes: data.structuredNotes,
        summary: await generateQuickSummary(data.filteredText)
      });
    }
  } catch (error) {
    console.error('Error processing lecture text:', error);
  }
}

// Generate student-friendly summary
async function generateStudentSummary(fullText) {
  try {
    const res = await fetch('/api/generate-summary', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fullText, email: currentUser.email })
    });
    
    const data = await res.json();
    if (data.success) {
      updateStudentSummaryDisplay(data.summary);
    }
  } catch (error) {
    console.error('Error generating summary:', error);
  }
}

// Translate content for students
async function translateForStudents(text, targetLang) {
  try {
    const res = await fetch('/api/translate-text', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, fromLang: 'en', toLang: targetLang })
    });
    
    const data = await res.json();
    if (data.success) {
      updateTranslatedDisplay(data.translatedText, targetLang);
      
      // Emit translation to students
      socket.emit('translation-request', {
        text: data.translatedText,
        fromLang: 'en',
        toLang: targetLang,
        studentId: 'all'
      });
    }
  } catch (error) {
    console.error('Error translating:', error);
  }
}

// Update student summary display
function updateStudentSummaryDisplay(summary) {
  const summaryDiv = document.getElementById('studentSummary');
  if (summaryDiv) {
    summaryDiv.innerHTML = `
      <div class="summary-card">
        <h4>📝 Student Summary</h4>
        <div class="summary-stats">
          <span class="stat">📊 ${summary.totalContent} points covered</span>
          <span class="stat">🔑 ${summary.mainPoints.length} key points</span>
          <span class="stat">📖 ${summary.definitions.length} definitions</span>
        </div>
        <div class="summary-content">
          <div class="main-points">
            <h5>Key Points:</h5>
            <ul>
              ${summary.mainPoints.map(point => `<li>${point}</li>`).join('')}
            </ul>
          </div>
          ${summary.definitions.length > 0 ? `
            <div class="definitions">
              <h5>Important Definitions:</h5>
              <ul>
                ${summary.definitions.map(def => `<li>${def}</li>`).join('')}
              </ul>
            </div>
          ` : ''}
        </div>
      </div>
    `;
  }
}

// Update translated display
function updateTranslatedDisplay(translatedText, language) {
  const translatedDiv = document.getElementById('translatedContent');
  if (translatedDiv) {
    translatedDiv.innerHTML = `
      <div class="translation-card">
        <h4>🌐 Translated Content (${language.toUpperCase()})</h4>
        <div class="translated-text">${translatedText}</div>
      </div>
    `;
  }
}

// Generate quick summary for real-time updates
async function generateQuickSummary(text) {
  const sentences = text.split('.').filter(s => s.trim().length > 10);
  return {
    keyPoint: sentences[0] || text.substring(0, 100),
    wordCount: text.split(' ').length,
    timestamp: new Date().toLocaleTimeString()
  };
}

// Toggle recording with enhanced UI feedback
function toggleRecording() {
  if (!recognition) {
    alert('Speech recognition is not supported in your browser. Please use Chrome or Edge.');
    return;
  }

  if (isRecording) {
    stopRecording();
  } else {
    startRecording();
  }
}

function startRecording() {
  const inputLang = document.getElementById('inputLang').value;
  recognition.lang = inputLang;
  recognition.start();
  isRecording = true;
  
  const btn = document.getElementById('recordBtn');
  btn.classList.add('recording', 'noise-filter-active');
  btn.innerHTML = '<span>⏹️</span><span>Stop Recording</span>';
  
  const indicator = document.querySelector('.status-indicator');
  if (indicator) indicator.classList.add('active');
  
  document.getElementById('boardDisplay').innerHTML = `
    <div style="text-align: center; color: #1cc88a; padding: 40px;">
      <span class="status-indicator active"></span>
      <h3>🎤 AI Listening - Creating Student-Friendly Notes...</h3>
      <div class="live-features">
        <p>✅ <strong>Noise Filtering:</strong> Removing background sounds</p>
        <p>🌐 <strong>Real-time Translation:</strong> Converting to student language</p>
        <p>📝 <strong>Smart Summary:</strong> Generating key points for students</p>
        <p>📊 <strong>Live Updates:</strong> Students see notes in real-time</p>
      </div>
      <p style="margin-top: 15px;"><strong>Voice Commands:</strong> Say "draw circle", "create flowchart", etc.</p>
    </div>
  `;
}

function stopRecording() {
  if (recognition) {
    recognition.stop();
  }
  isRecording = false;
  
  const btn = document.getElementById('recordBtn');
  btn.classList.remove('recording', 'noise-filter-active');
  btn.innerHTML = '<span>🎤</span><span>Start Recording</span>';
  
  const indicator = document.querySelector('.status-indicator');
  if (indicator) indicator.classList.remove('active');
}

function clearBoard() {
  if (confirm('Are you sure you want to clear all lecture notes?')) {
    currentTranscript = '';
    currentStructuredNotes = null;
    document.getElementById('boardDisplay').innerHTML = `
      <div style="text-align: center; color: #999; padding: 40px;">
        <span class="status-indicator"></span>
        Click "Start Recording" to begin creating complete lecture notes...
      </div>
    `;
  }
}

async function saveToHistory() {
  if (!currentTranscript) return;
  
  try {
    await fetch('/api/save-history', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        email: currentUser.email, 
        content: currentTranscript,
        structuredNotes: currentStructuredNotes
      })
    });
  } catch (error) {
    console.error('Error saving to history:', error);
  }
}

function saveDoc() {
  if (!currentTranscript) {
    alert('Nothing to save. Start recording first.');
    return;
  }
  document.getElementById('saveModal').classList.add('active');
}

async function confirmSave() {
  const title = document.getElementById('docTitle').value;
  const subject = document.getElementById('docSubject').value;
  
  if (!title) {
    alert('Please enter a document title');
    return;
  }

  try {
    const res = await fetch('/api/save-document', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: currentUser.email,
        title: title,
        subject: subject,
        content: currentTranscript,
        structuredNotes: currentStructuredNotes,
        language: document.getElementById('inputLang').value
      })
    });

    const data = await res.json();
    if (data.success) {
      alert('Complete lecture notes saved successfully!');
      closeModal();
      document.getElementById('docTitle').value = '';
      loadDocuments();
    }
  } catch (error) {
    alert('Error saving document');
  }
}

function closeModal() {
  document.getElementById('saveModal').classList.remove('active');
}

// Export to PDF functionality
async function exportPDF() {
  if (!currentTranscript) {
    alert('Nothing to export. Create some notes first.');
    return;
  }
  
  // Simple PDF export using browser print
  const printWindow = window.open('', '_blank');
  const content = document.getElementById('boardDisplay').innerHTML;
  
  printWindow.document.write(`
    <html>
      <head>
        <title>AI Digital Board - Lecture Notes</title>
        <style>
          body { font-family: Arial, sans-serif; margin: 20px; }
          .lecture-notes { max-width: 800px; margin: 0 auto; }
          .main-heading { color: #333; border-bottom: 2px solid #667eea; padding-bottom: 10px; }
          .section-heading { color: #667eea; margin-top: 25px; }
          .key-point-card { background: #f8f9ff; padding: 15px; margin: 10px 0; border-left: 4px solid #667eea; }
          .definition-item, .example-item { background: #e8f4fd; padding: 10px; margin: 8px 0; }
          .practice-question { padding: 8px 0; border-bottom: 1px solid #ddd; }
          @media print { body { margin: 0; } }
        </style>
      </head>
      <body>${content}</body>
    </html>
  `);
  
  printWindow.document.close();
  printWindow.print();
}

// Navigation
function showSection(section) {
  document.querySelectorAll('.menu-item').forEach(item => item.classList.remove('active'));
  event.target.closest('.menu-item').classList.add('active');
  
  document.querySelectorAll('.content-section').forEach(sec => sec.classList.remove('active'));
  document.getElementById(section + '-section').classList.add('active');
  
  const titles = {
    'board': 'Smart Lecture Notes',
    'drawing': 'Drawing & Diagrams',
    'history': 'History',
    'documents': 'Saved Documents'
  };
  document.getElementById('sectionTitle').textContent = titles[section];
  
  if (section === 'history') loadHistory();
  if (section === 'documents') loadDocuments();
}

async function loadHistory() {
  try {
    const res = await fetch('/api/get-history', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: currentUser.email })
    });
    
    const data = await res.json();
    const historyList = document.getElementById('historyList');
    
    if (data.history.length === 0) {
      historyList.innerHTML = '<div style="text-align: center; padding: 40px; color: #999;">No history yet.</div>';
      return;
    }
    
    historyList.innerHTML = data.history.reverse().map(item => `
      <div class="history-item">
        <div class="history-header">
          <div class="history-date">${new Date(item.timestamp).toLocaleString()}</div>
        </div>
        <div class="history-content">${item.content}</div>
      </div>
    `).join('');
  } catch (error) {
    console.error('Error loading history:', error);
  }
}

async function loadDocuments() {
  try {
    const res = await fetch('/api/get-documents', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: currentUser.email })
    });
    
    const data = await res.json();
    const grid = document.getElementById('documentsGrid');
    
    if (data.documents.length === 0) {
      grid.innerHTML = '<div style="text-align: center; padding: 40px; color: #999; grid-column: 1/-1;">No saved documents yet.</div>';
      return;
    }
    
    grid.innerHTML = data.documents.reverse().map(doc => `
      <div class="document-card">
        <div class="document-header">
          <div class="document-title">${doc.title}</div>
          <div class="document-actions">
            <button class="btn-small btn-primary" onclick="viewDocument(${doc.id})">View</button>
            <button class="btn-small btn-danger" onclick="deleteDocument(${doc.id})">Delete</button>
          </div>
        </div>
        <div class="document-meta">
          <span class="subject-badge">${doc.subject || 'General'}</span>
          ${new Date(doc.date).toLocaleDateString()}
        </div>
        <div class="document-preview">${doc.content.substring(0, 150)}...</div>
      </div>
    `).join('');
  } catch (error) {
    console.error('Error loading documents:', error);
  }
}

async function viewDocument(docId) {
  try {
    const res = await fetch('/api/get-documents', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: currentUser.email })
    });
    
    const data = await res.json();
    const doc = data.documents.find(d => d.id === docId);
    
    if (doc && doc.structuredNotes) {
      // Show structured notes if available
      const formatted = await fetch('/api/get-lecture-structure', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: currentUser.email })
      });
      
      if (formatted.ok) {
        const formattedData = await formatted.json();
        document.getElementById('boardDisplay').innerHTML = formattedData.formattedHTML;
      }
    } else {
      document.getElementById('boardDisplay').innerHTML = `<div class="lecture-notes"><div class="notes-header"><h1>${doc.title}</h1></div><div style="padding: 20px;">${doc.content}</div></div>`;
    }
    
    showSection('board');
  } catch (error) {
    alert('Error viewing document');
  }
}

async function deleteDocument(docId) {
  if (!confirm('Are you sure you want to delete this document?')) return;
  
  try {
    await fetch('/api/delete-document', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: currentUser.email, docId })
    });
    loadDocuments();
  } catch (error) {
    alert('Error deleting document');
  }
}

function changeTheme(theme) {
  document.body.className = 'theme-' + theme;
  localStorage.setItem('theme', theme);
  
  document.querySelectorAll('.theme-btn').forEach(btn => btn.classList.remove('active'));
  event.target.classList.add('active');
}

function logout() {
  if (confirm('Are you sure you want to logout?')) {
    localStorage.clear();
    window.location.href = 'login.html';
  }
}

// Socket.IO listeners for real-time collaboration
socket.on('new-transcription', (data) => {
  console.log('Received transcription:', data);
});

socket.on('new-lecture-update', (data) => {
  console.log('Received lecture update:', data);
  // Update display for other users
  if (data.email !== currentUser.email) {
    document.getElementById('boardDisplay').innerHTML = data.content;
  }
});

socket.on('new-drawing', (data) => {
  console.log('Received drawing update:', data);
});

socket.on('new-diagram', (data) => {
  console.log('Received diagram:', data);
});