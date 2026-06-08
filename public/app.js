// User authentication
let currentUser = {
  email: localStorage.getItem('email'),
  name: localStorage.getItem('name'),
  role: localStorage.getItem('role')
};

if (!currentUser.email) {
  window.location.href = 'login.html';
}

let isRecording = false;
let recognition = null;
let accumulatedText = '';
let socket = io();

// Initialize page
document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('userName').textContent = currentUser.name;
  document.getElementById('userRole').textContent = currentUser.role;
  document.getElementById('userAvatar').textContent = currentUser.name.charAt(0).toUpperCase();
  
  initSpeechRecognition();
  
  const savedTheme = localStorage.getItem('theme') || 'brown';
  document.body.className = 'theme-' + savedTheme;
});

// Initialize Speech Recognition
function initSpeechRecognition() {
  if (!('webkitSpeechRecognition' in window)) {
    alert('Speech recognition not supported. Please use Chrome or Edge browser.');
    return;
  }
  
  recognition = new webkitSpeechRecognition();
  recognition.continuous = true;
  recognition.interimResults = true;
  recognition.lang = 'en-US';
  recognition.maxAlternatives = 1;

  // Add Telugu language support
  const langSelect = document.getElementById('inputLang');
  if (langSelect && langSelect.value) {
    recognition.lang = langSelect.value;
  }

  recognition.onstart = () => {
    console.log('✅ Speech recognition started');
    isRecording = true;
  };

  recognition.onresult = async (event) => {
    let finalTranscript = '';

    for (let i = event.resultIndex; i < event.results.length; i++) {
      const transcript = event.results[i][0].transcript;
      if (event.results[i].isFinal) {
        finalTranscript += transcript + ' ';
      }
    }

    if (finalTranscript.trim()) {
      accumulatedText += finalTranscript;
      await processAndDisplayNotes(finalTranscript);
    }
  };

  recognition.onerror = (event) => {
    console.error('Speech error:', event.error);
    if (event.error === 'no-speech') {
      console.log('No speech detected, continuing...');
    } else if (event.error === 'not-allowed') {
      alert('Microphone access denied. Please allow microphone access.');
      stopRecording();
    }
  };

  recognition.onend = () => {
    if (isRecording) {
      try {
        recognition.start();
      } catch (e) {
        console.log('Restarting recognition...');
      }
    }
  };
}

// Process and display notes
async function processAndDisplayNotes(text) {
  try {
    const res = await fetch('/api/process-text', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        text: text, 
        email: currentUser.email 
      })
    });
    
    const data = await res.json();
    
    if (data.success && data.formattedHTML) {
      document.getElementById('boardDisplay').innerHTML = data.formattedHTML;
      
      // Emit for real-time collaboration
      socket.emit('lecture-update', {
        email: currentUser.email,
        content: data.formattedHTML
      });
    }
  } catch (error) {
    console.error('Processing error:', error);
  }
}

// Toggle recording
function toggleRecording() {
  if (!recognition) {
    alert('Speech recognition not initialized. Please refresh the page.');
    return;
  }

  if (isRecording) {
    stopRecording();
  } else {
    startRecording();
  }
}

function startRecording() {
  try {
    const inputLang = document.getElementById('inputLang')?.value || 'en-US';
    recognition.lang = inputLang;
    
    console.log('🎙️ Starting recognition with language:', inputLang);
    
    recognition.start();
    
    const btn = document.getElementById('recordBtn');
    if (btn) {
      btn.classList.add('recording');
      btn.innerHTML = '<span>⏹️</span><span>Stop Recording</span>';
    }
    
    const langName = inputLang === 'te-IN' ? 'Telugu' : 
                     inputLang === 'hi-IN' ? 'Hindi' :
                     inputLang === 'ta-IN' ? 'Tamil' :
                     inputLang === 'kn-IN' ? 'Kannada' :
                     inputLang === 'ml-IN' ? 'Malayalam' : 'English';
    
    document.getElementById('boardDisplay').innerHTML = `
      <div style="text-align: center; color: #1cc88a; padding: 40px;">
        <div style="font-size: 3em; margin-bottom: 20px;">🎤</div>
        <h3>Listening in ${langName}...</h3>
        <p>Speak naturally in ${langName}. AI will generate English notes automatically.</p>
        <div style="margin-top: 20px; padding: 15px; background: #e8f5e9; border-radius: 8px;">
          <strong>✅ Speech Recognition Active</strong><br>
          <small>Input: ${langName} → Output: English Notes</small>
        </div>
      </div>
    `;
    
    console.log('🎤 Recording started in', langName);
  } catch (error) {
    console.error('Start error:', error);
    alert('Could not start recording: ' + error.message);
  }
}

function stopRecording() {
  try {
    if (recognition) {
      recognition.stop();
    }
    isRecording = false;
    
    const btn = document.getElementById('recordBtn');
    if (btn) {
      btn.classList.remove('recording');
      btn.innerHTML = '<span>🎤</span><span>Start Recording</span>';
    }
    
    console.log('⏹️ Recording stopped');
  } catch (error) {
    console.error('Stop error:', error);
  }
}

function clearBoard() {
  if (confirm('Clear all notes?')) {
    accumulatedText = '';
    
    fetch('/api/clear-notes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: currentUser.email })
    });
    
    document.getElementById('boardDisplay').innerHTML = `
      <div style="text-align: center; color: #999; padding: 40px;">
        <h3>📝 Board Cleared</h3>
        <p>Click "Start Recording" to begin creating new notes</p>
      </div>
    `;
  }
}

function saveDoc() {
  const content = document.getElementById('boardDisplay').innerHTML;
  if (!content || content.length < 50) {
    alert('Nothing to save. Start recording first.');
    return;
  }
  document.getElementById('saveModal').classList.add('active');
}

async function confirmSave() {
  const title = document.getElementById('docTitle').value.trim();
  if (!title) {
    alert('Please enter a document title');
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
      alert('✅ Document saved successfully!');
      closeModal();
      document.getElementById('docTitle').value = '';
      loadDocuments();
    } else {
      alert('❌ Error: ' + data.message);
    }
  } catch (error) {
    alert('❌ Error saving document');
    console.error(error);
  }
}

function closeModal() {
  document.getElementById('saveModal').classList.remove('active');
}

function exportPDF() {
  const content = document.getElementById('boardDisplay').innerHTML;
  if (!content || content.length < 50) {
    alert('Nothing to export');
    return;
  }
  
  const printWindow = window.open('', '_blank');
  printWindow.document.write(`
    <html>
      <head>
        <title>Lecture Notes</title>
        <style>
          body { font-family: Arial; margin: 20px; line-height: 1.6; }
          .clean-notes { max-width: 800px; margin: 0 auto; }
          .note-title { color: #2c3e50; border-bottom: 3px solid #8B4513; padding-bottom: 10px; margin-bottom: 15px; }
          .note-date { color: #7f8c8d; font-size: 0.9em; margin-bottom: 20px; }
          .main-points { background: #fff8e1; padding: 20px; border-radius: 8px; margin: 20px 0; }
          .main-points h3 { color: #f57c00; margin-top: 0; }
          .main-points ul { margin: 10px 0; padding-left: 25px; }
          .main-points li { margin: 10px 0; }
          .note-details { margin: 20px 0; }
          .note-details h3 { color: #34495e; }
          .note-details p { margin: 12px 0; padding: 10px 15px; background: #f8f9fa; border-radius: 6px; border-left: 3px solid #8B4513; }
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
    
    if (!data.history || data.history.length === 0) {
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
    
    if (!data.documents || data.documents.length === 0) {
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
  if (confirm('Are you sure you want to logout?')) {
    localStorage.clear();
    window.location.href = 'login.html';
  }
}

// Socket listeners
socket.on('new-lecture-update', (data) => {
  console.log('Received lecture update:', data);
});

console.log('✅ AI Digital Board initialized');