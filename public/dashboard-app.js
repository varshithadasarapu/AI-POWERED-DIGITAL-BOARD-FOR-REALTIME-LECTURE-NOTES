// Initialize
let currentUser = {
  email: localStorage.getItem('email'),
  name: localStorage.getItem('name'),
  role: localStorage.getItem('role')
};

let isRecording = false;
let recognition = null;
let currentTranscript = '';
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
  document.getElementById('settingsName').value = currentUser.name;
  document.getElementById('settingsEmail').value = currentUser.email;
  
  initCanvas();
  initSpeechRecognition();
  
  const savedTheme = localStorage.getItem('theme') || 'purple';
  document.body.className = 'theme-' + savedTheme;
});

// Initialize Canvas
function initCanvas() {
  canvas = document.getElementById('drawingCanvas');
  if (!canvas) return;
  
  ctx = canvas.getContext('2d');
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  
  canvas.addEventListener('mousedown', startDrawing);
  canvas.addEventListener('mousemove', draw);
  canvas.addEventListener('mouseup', stopDrawing);
  canvas.addEventListener('mouseout', stopDrawing);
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
  
  if (currentTool === 'pen') {
    ctx.strokeStyle = currentColor;
    ctx.lineWidth = brushSize;
    ctx.lineTo(x, y);
    ctx.stroke();
  } else if (currentTool === 'eraser') {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = brushSize * 3;
    ctx.lineTo(x, y);
    ctx.stroke();
  }
}

function stopDrawing() {
  if (!isDrawing) return;
  isDrawing = false;
  ctx.closePath();
}

function setTool(tool) {
  currentTool = tool;
  document.querySelectorAll('.tool-btn').forEach(btn => btn.classList.remove('active'));
  event.target.classList.add('active');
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
    alert('Drawing saved!');
  } catch (error) {
    alert('Error saving drawing');
  }
}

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
      };
      img.src = 'data:image/svg+xml;base64,' + btoa(data.diagram.svg);
      alert('Diagram inserted! You can now draw on it.');
    }
  } catch (error) {
    console.error('Error inserting diagram:', error);
  }
}

// Initialize Speech Recognition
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
      // Check for diagram commands
      const lowerText = finalTranscript.toLowerCase();
      if (lowerText.includes('draw circle') || lowerText.includes('create circle')) {
        insertDiagram('circle');
      } else if (lowerText.includes('draw square') || lowerText.includes('create square')) {
        insertDiagram('square');
      } else if (lowerText.includes('draw triangle') || lowerText.includes('create triangle')) {
        insertDiagram('triangle');
      } else if (lowerText.includes('draw arrow') || lowerText.includes('create arrow')) {
        insertDiagram('arrow');
      } else if (lowerText.includes('draw flowchart') || lowerText.includes('create flowchart')) {
        insertDiagram('flowchart');
      }
      
      // Filter text with NLP
      const filtered = await filterTextNLP(finalTranscript);
      currentTranscript += filtered + ' ';
      updateBoard();
      saveToHistory();
    }
  };

  recognition.onerror = (event) => {
    console.error('Speech recognition error:', event.error);
    if (isRecording && event.error !== 'no-speech') {
      alert('Error: ' + event.error);
      stopRecording();
    }
  };
}

// Filter text using NLP
async function filterTextNLP(text) {
  const filterEnabled = document.getElementById('filterSpeech')?.checked;
  if (!filterEnabled) return text;
  
  try {
    const res = await fetch('/api/process-text', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text })
    });
    const data = await res.json();
    return data.filteredText || text;
  } catch (error) {
    return text;
  }
}

// Toggle recording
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
  btn.classList.add('recording');
  btn.innerHTML = '<span>⏹️</span><span>Stop Recording</span>';
  
  const indicator = document.querySelector('.status-indicator');
  if (indicator) indicator.classList.add('active');
  
  document.getElementById('boardDisplay').innerHTML = '<div style="text-align: center; color: #1cc88a;"><span class="status-indicator active"></span>Listening...</div>';
}

function stopRecording() {
  if (recognition) {
    recognition.stop();
  }
  isRecording = false;
  
  const btn = document.getElementById('recordBtn');
  btn.classList.remove('recording');
  btn.innerHTML = '<span>🎤</span><span>Start Recording</span>';
  
  const indicator = document.querySelector('.status-indicator');
  if (indicator) indicator.classList.remove('active');
}

function updateBoard() {
  const display = document.getElementById('boardDisplay');
  if (currentTranscript) {
    display.innerHTML = `<div style="line-height: 1.8;">${currentTranscript}</div>`;
  }
}

function clearBoard() {
  if (confirm('Are you sure you want to clear the board?')) {
    currentTranscript = '';
    document.getElementById('boardDisplay').innerHTML = '<div style="text-align: center; color: #999;"><span class="status-indicator"></span>Click "Start Recording" to begin transcription...</div>';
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
        content: currentTranscript 
      })
    });
  } catch (error) {
    console.error('Error saving to history:', error);
  }
}

function saveCurrentDocument() {
  if (!currentTranscript) {
    alert('Nothing to save. Start recording first.');
    return;
  }
  document.getElementById('saveModal').classList.add('active');
}

async function confirmSave() {
  const title = document.getElementById('docTitle').value;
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
        content: currentTranscript,
        language: document.getElementById('inputLang').value
      })
    });

    const data = await res.json();
    if (data.success) {
      alert('Document saved successfully!');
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

function shareDocument() {
  if (!currentTranscript) {
    alert('Nothing to share. Start recording first.');
    return;
  }
  
  if (navigator.share) {
    navigator.share({
      title: 'AI Digital Board Notes',
      text: currentTranscript
    });
  } else {
    navigator.clipboard.writeText(currentTranscript);
    alert('Content copied to clipboard!');
  }
}

// Navigation
function showSection(section) {
  document.querySelectorAll('.menu-item').forEach(item => item.classList.remove('active'));
  event.target.closest('.menu-item').classList.add('active');
  
  document.querySelectorAll('.content-section').forEach(sec => sec.classList.remove('active'));
  document.getElementById(section + '-section').classList.add('active');
  
  const titles = {
    'board': 'Digital Board',
    'drawing': 'Drawing & Diagrams',
    'history': 'History',
    'documents': 'Saved Documents',
    'settings': 'Settings'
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
            <button class="btn-small btn-danger" onclick="deleteDocument(${doc.id})">Delete</button>
          </div>
        </div>
        <div class="document-meta">${new Date(doc.date).toLocaleDateString()}</div>
        <div class="document-preview">${doc.content.substring(0, 150)}...</div>
      </div>
    `).join('');
  } catch (error) {
    console.error('Error loading documents:', error);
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

// Socket.IO listeners
socket.on('new-transcription', (data) => {
  console.log('Received transcription:', data);
});

socket.on('new-drawing', (data) => {
  console.log('Received drawing:', data);
});
