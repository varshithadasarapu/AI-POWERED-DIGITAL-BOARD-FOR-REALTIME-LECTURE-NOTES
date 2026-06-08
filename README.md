# 🎓 AI-Powered Digital Board for Real-Time Lecture Notes

A smart AI-based system that automatically converts lecturer's speech into real-time digital text on a smart board with multilingual support, intelligent audio processing, and NLP-based content filtering.

## 🌟 Features

- **Real-time Speech-to-Text**: Automatic conversion of speech to text using Web Speech API
- **Intelligent Content Filtering**: Removes filler words and casual speech using NLP
- **Multilingual Support**: Speak in one language, display in another
- **Role-Based Access**: Separate interfaces for Teachers and Students
- **Document Management**: Save, organize, and share lecture notes
- **History Tracking**: Automatic history of all transcriptions
- **Multiple Themes**: 4 beautiful themes (Purple, Dark, Green, Orange)
- **Real-time Collaboration**: Socket.IO for live updates
- **Responsive Design**: Works on desktop, tablet, and mobile

## 📋 Prerequisites

Before starting, make sure you have:
- **Node.js** (version 14 or higher) - [Download here](https://nodejs.org/)
- **VS Code** - [Download here](https://code.visualstudio.com/)
- **Google Chrome or Microsoft Edge** (for speech recognition)
- Basic understanding of opening terminal/command prompt

## 🚀 Step-by-Step Setup Guide (For Beginners)

### Step 1: Install Node.js

1. Go to https://nodejs.org/
2. Download the LTS (Long Term Support) version
3. Run the installer and follow the installation wizard
4. Click "Next" on all screens and "Install"
5. Verify installation:
   - Open Command Prompt (Windows) or Terminal (Mac/Linux)
   - Type: `node --version`
   - You should see something like `v18.17.0`

### Step 2: Open Project in VS Code

1. Open VS Code
2. Click "File" → "Open Folder"
3. Navigate to `d:\ai-digital-board` and select it
4. Click "Select Folder"

### Step 3: Install Dependencies

1. In VS Code, open the Terminal:
   - Click "Terminal" → "New Terminal" (or press Ctrl + `)
2. You should see a terminal at the bottom of VS Code
3. Type the following command and press Enter:
   ```bash
   npm install
   ```
4. Wait for installation to complete (this may take 1-2 minutes)
5. You should see a message like "added X packages"

### Step 4: Start the Server

1. In the same terminal, type:
   ```bash
   npm start
   ```
2. You should see: `Server running on http://localhost:5000`
3. **Keep this terminal window open** - don't close it!

### Step 5: Open the Application

1. Open Google Chrome or Microsoft Edge browser
2. In the address bar, type: `http://localhost:5000`
3. Press Enter
4. You should see the AI Digital Board landing page!

## 📱 How to Use the Application

### For First-Time Users:

1. **Register an Account**:
   - Click "Get Started Free"
   - Select your role (Teacher or Student)
   - Enter your name, email, and password
   - Click "Create Account"

2. **Login**:
   - Enter your email and password
   - Select your role (same as registration)
   - Click "Sign In"

3. **Using the Digital Board** (Teachers):
   - Click the "Start Recording" button
   - Allow microphone access when prompted
   - Start speaking - your speech will appear as text in real-time
   - The system automatically removes filler words like "um", "uh", "like"
   - Click "Stop Recording" when done

4. **Save Your Notes**:
   - Click the "Save" button
   - Enter a title for your document
   - Click "Save Document"

5. **View History**:
   - Click "History" in the sidebar
   - See all your past transcriptions with timestamps

6. **Manage Documents**:
   - Click "Saved Documents" in the sidebar
   - View all your saved lecture notes
   - Delete documents you no longer need

7. **Change Theme**:
   - Click on the colored circles in the top-right
   - Choose from Purple, Dark, Green, or Orange themes

8. **Multilingual Support**:
   - Select input language (what you speak)
   - Select output language (what displays)
   - Start recording in your chosen language

## 🎨 Application Structure

```
ai-digital-board/
├── public/
│   ├── index.html          # Landing page
│   ├── login.html          # Login page
│   ├── register.html       # Registration page
│   ├── dashboard.html      # Main dashboard
│   └── styles.css          # All styling
├── models/
│   └── user.js            # User data model
├── server.js              # Backend server
├── package.json           # Dependencies
└── README.md             # This file
```

## 🔧 Technical Details

### Frontend Technologies:
- **HTML5**: Structure and layout
- **CSS3**: Styling with animations and themes
- **JavaScript**: Interactive functionality
- **Web Speech API**: Speech recognition
- **Socket.IO Client**: Real-time communication

### Backend Technologies:
- **Node.js**: Runtime environment
- **Express.js**: Web server framework
- **Socket.IO**: Real-time bidirectional communication
- **bcryptjs**: Password encryption
- **CORS**: Cross-origin resource sharing

### Key Features Implementation:

1. **Speech Recognition**:
   - Uses browser's Web Speech API
   - Continuous recognition with interim results
   - Language selection support

2. **Content Filtering**:
   - Removes common filler words
   - Cleans up extra spaces
   - Capitalizes sentences

3. **Authentication**:
   - Password hashing with bcrypt
   - Session management
   - Role-based access (Teacher/Student)

4. **Data Storage**:
   - In-memory storage (for development)
   - Separate storage for users, documents, and history
   - Can be upgraded to MongoDB/PostgreSQL

## 🐛 Troubleshooting

### Problem: "npm is not recognized"
**Solution**: Node.js is not installed or not in PATH
- Reinstall Node.js
- Restart your computer
- Try again

### Problem: "Port 5000 is already in use"
**Solution**: Another application is using port 5000
- Close other applications
- Or change port in server.js (line 127): `const PORT = 3000;`

### Problem: "Cannot GET /"
**Solution**: Server is not running
- Make sure you ran `npm start`
- Check terminal for errors

### Problem: Microphone not working
**Solution**: 
- Use Chrome or Edge browser (Safari/Firefox may not work)
- Allow microphone permissions when prompted
- Check browser settings → Privacy → Microphone

### Problem: Speech recognition not working
**Solution**:
- Make sure you're using HTTPS or localhost
- Check microphone is connected and working
- Speak clearly and at normal pace

## 🔐 Security Notes

**Important**: This is a development version with basic security:
- Passwords are hashed but stored in memory
- No database persistence (data lost on server restart)
- No HTTPS (use only on localhost)

**For Production**:
- Add a real database (MongoDB, PostgreSQL)
- Implement JWT tokens
- Add HTTPS/SSL certificates
- Add input validation and sanitization
- Implement rate limiting

## 📈 Future Enhancements

- [ ] Add diagram generation from voice commands
- [ ] Implement smart stylus features
- [ ] Add PDF export functionality
- [ ] Integrate with Google Translate API for better translations
- [ ] Add video recording alongside transcription
- [ ] Implement collaborative editing
- [ ] Add mobile app version
- [ ] Integrate with Learning Management Systems (LMS)

## 🆘 Getting Help

If you encounter any issues:

1. **Check the terminal** for error messages
2. **Check browser console** (Press F12 → Console tab)
3. **Restart the server**: Press Ctrl+C in terminal, then run `npm start` again
4. **Clear browser cache**: Ctrl+Shift+Delete
5. **Try a different browser**: Use Chrome or Edge

## 📝 Common Commands

```bash
# Install dependencies
npm install

# Start the server
npm start

# Stop the server
Press Ctrl + C in terminal

# Reinstall dependencies (if something breaks)
rm -rf node_modules
npm install
```

## 🎯 Quick Start Checklist

- [ ] Node.js installed
- [ ] VS Code installed
- [ ] Project folder opened in VS Code
- [ ] Dependencies installed (`npm install`)
- [ ] Server started (`npm start`)
- [ ] Browser opened to `http://localhost:5000`
- [ ] Account created
- [ ] Logged in successfully
- [ ] Microphone permissions granted
- [ ] Recording tested

## 📞 Support

For questions or issues:
- Check this README file
- Review error messages in terminal
- Check browser console for errors
- Ensure all steps were followed correctly

## 📄 License

This project is for educational purposes.

---

**Made with ❤️ for Smart Classrooms**

*Last Updated: 2024*
