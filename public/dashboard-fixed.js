// User data
let currentUser = {
  email: localStorage.getItem('email'),
  name: localStorage.getItem('name'),
  role: localStorage.getItem('role')
};

let isRecording = false;
let recognition = null;
let socket = io();

// Check auth
if (!currentUser.email) {
  window.location.href = 'login.html';
}

// Initialize
document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('userName').textContent = currentUser.name;
  document.getElementById('userRole').textContent = currentUser.role;
  document.getElementById('userAvatar').textContent = currentUser.name.charAt(0).toUpperCase();
  
  initSpeechRecognition();
  
  const savedTheme = localStorage.getItem('theme') || 'brown';
  document.body.className = 'theme-' + savedTheme;
});

// Speech Recognition
function initSpeechRecognition() {
  if (!('webkitSpeechRecognition' in window)) {
    alert('Speech recognition not supported. Use Chrome or Edge.');
    return;
  }
  
  recognition = new webkitSpeechRecognition();
  recognition.continuous = true;
  recognition.interimResults = true;
  recognition.lang = 'en-US';

  recognition.onresult = async (event) => {
    let finalTranscript = '';

    for (let i = event.resultIndex; i < event.results.length; i++) {
      if (event.results[i].isFinal) {
        finalTranscript += event.results[i][0].transcript + ' ';
      }
    }

    if (finalTranscript) {
      await processText(finalTranscript);
    }
  };

  recognition.onerror = (event) => {
    console.error('Speech error:', event.error);
    if (event.error !== 'no-speech') {
      // Continue recording despite errors
    }
  };
}

// Process text continuously
async function processText(text) {
  try {
    const res = await fetch('/api/process-text', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, email: currentUser.email })
    });
    
    const data = await res.json();
    if (data.success) {
      document.getElementById('boardDisplay').innerHTML = data.formattedHTML;
      
      socket.emit('lecture-update', {
        email: currentUser.email,
        content: data.formattedHTML
      });
      
      await saveToHistory(data.filteredText);
    }
  } catch (error) {
    console.error('Error:', error);
  }
}

// Toggle recording
function toggleRecording() {
  if (!recognition) {
    alert('Speech recognition not supported');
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
  
  document.getElementById('boardDisplay').innerHTML = `
    <div style="text-align: center; color: #1cc88a; padding: 40px;">
      <span class="status-indicator active"></span>
      <h3>🎤 Listening - Generating Notes Continuously...</h3>
      <p>Speak naturally. AI is analyzing and creating structured notes in real-time.</p>
    </div>
  `;
}

function stopRecording() {
  if (recognition) {
    recognition.stop();
  }
  isRecording = false;
  
  const btn = document.getElementById('recordBtn');
  btn.classList.remove('recording');
  btn.innerHTML = '<span>🎤</span><span>Start Recording</span>';
}

function clearBoard() {
  if (confirm('Clear all notes?')) {
    fetch('/api/clear-notes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: currentUser.email })
    });
    
    document.getElementById('boardDisplay').innerHTML = `
      <div style="text-align: center; color: #999; padding: 40px;">
        Click "Start Recording" to begin...
      </div>
    `;
  }
}

async function saveToHistory(content) {
  if (!content) return;
  
  try {
    await fetch('/api/save-history', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: currentUser.email, content })
    });
  } catch (error) {
    console.error('Error saving history:', error);
  }
}

function saveDoc() {
  const content = document.getElementById('boardDisplay').innerText;
  if (!content || content.length < 20) {
    alert('Nothing to save. Start recording first.');
    return;
  }
  document.getElementById('saveModal').classList.add('active');
}

async function confirmSave() {
  const title = document.getElementById('docTitle').value;
  if (!title) {
    alert('Please enter a title');
    return;
  }

  const content = document.getElementById('boardDisplay').innerHTML;

  try {
    const res = await fetch('/api/save-document', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: currentUser.email,
        title: title,
        content: content
      })
    });

    const data = await res.json();
    if (data.success) {
      alert('Document saved successfully!');
      closeModal();
      document.getElementById('docTitle').value = '';
      loadDocuments();
    } else {
      alert('Error: ' + data.message);
    }
  } catch (error) {
    alert('Error saving document');
  }
}

function closeModal() {
  document.getElementById('saveModal').classList.remove('active');
}

function exportPDF() {
  const content = document.getElementById('boardDisplay').innerHTML;
  if (!content) {
    alert('Nothing to export');
    return;
  }
  
  const printWindow = window.open('', '_blank');
  printWindow.document.write(`
    <html>
      <head>
        <title>Lecture Notes</title>
        <style>
          body { font-family: Arial; margin: 20px; }
          .clean-notes { max-width: 800px; margin: 0 auto; }
          .note-title { color: #333; border-bottom: 2px solid #8B4513; padding-bottom: 10px; }
          .main-points { background: #fff8e1; padding: 15px; margin: 15px 0; border-radius: 8px; }
          .note-details p { margin: 10px 0; line-height: 1.6; }
        </style>
      </head>
      <body>${content}</body>
    </html>
  `);
  printWindow.document.close();
  printWindow.print();
}

function showSection(section) {
  document.querySelectorAll('.menu-item').forEach(item => item.classList.remove('active'));
  event.target.closest('.menu-item').classList.add('active');
  
  document.querySelectorAll('.content-section').forEach(sec => sec.classList.remove('active'));
  document.getElementById(section + '-section').classList.add('active');
  
  const titles = {
    'board': 'Smart Lecture Notes',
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
            <button class="btn-small btn-danger" onclick="deleteDocument(${doc.id})">Delete</button>
          </div>
        </div>
        <div class="document-meta">${new Date(doc.date).toLocaleDateString()}</div>
        <div class="document-preview">${doc.content.substring(0, 150).replace(/<[^>]*>/g, '')}...</div>
      </div>
    `).join('');
  } catch (error) {
    console.error('Error loading documents:', error);
  }
}

async function deleteDocument(docId) {
  if (!confirm('Delete this document?')) return;
  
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
  if (confirm('Logout?')) {
    localStorage.clear();
    window.location.href = 'login.html';
  }
}

// Socket listeners
socket.on('new-lecture-update', (data) => {
  console.log('Received update:', data);
});