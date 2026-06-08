# 🔴 FIX CONNECTION ERROR - FOLLOW THESE STEPS

## The Problem
You're seeing "Connection error. Please check if server is running" because the backend server is not started.

## ✅ SOLUTION (Choose One Method)

---

### METHOD 1: Double-Click File (EASIEST)

1. Find the file: **START-SERVER.bat**
2. **Double-click** it
3. A black window will open
4. Wait until you see: "SERVER IS STARTING..."
5. **KEEP THAT WINDOW OPEN** (Don't close it!)
6. Open Chrome browser
7. Go to: **http://localhost:5000**
8. Now try to login

---

### METHOD 2: Using VS Code Terminal

1. Open **VS Code**
2. Click **Terminal** → **New Terminal** (or press Ctrl + `)
3. Type this command and press Enter:
   ```
   npm install
   ```
4. Wait for it to finish (1-2 minutes)
5. Then type this and press Enter:
   ```
   npm start
   ```
6. You should see:
   ```
   ========================================
     AI DIGITAL BOARD SERVER RUNNING
     URL: http://localhost:5000
   ========================================
   ```
7. **KEEP THE TERMINAL OPEN**
8. Open Chrome browser
9. Go to: **http://localhost:5000**
10. Now try to login

---

### METHOD 3: Using Command Prompt

1. Press **Windows Key + R**
2. Type: **cmd** and press Enter
3. Type this and press Enter:
   ```
   cd d:\ai-digital-board
   ```
4. Type this and press Enter:
   ```
   npm install
   ```
5. Wait for it to finish
6. Type this and press Enter:
   ```
   npm start
   ```
7. **KEEP THE WINDOW OPEN**
8. Open Chrome browser
9. Go to: **http://localhost:5000**
10. Now try to login

---

## ⚠️ IMPORTANT RULES

### Rule 1: Server Must Be Running
- The black window (terminal) MUST stay open
- If you close it, the server stops
- If server stops, you get "connection error"

### Rule 2: Check Server is Running
Look for this message in the terminal:
```
========================================
  AI DIGITAL BOARD SERVER RUNNING
  URL: http://localhost:5000
========================================
```

If you see this = Server is running ✅
If you don't see this = Server is NOT running ❌

### Rule 3: Use Correct URL
- Type exactly: **http://localhost:5000**
- NOT: https://localhost:5000 (no 's')
- NOT: localhost:5000 (missing http://)

---

## 🔍 HOW TO CHECK IF IT'S WORKING

### Step 1: Check Terminal
Look at the terminal window. You should see:
```
POST /api/login
GET /styles.css
```
These messages mean server is receiving requests ✅

### Step 2: Check Browser
1. Press **F12** in browser
2. Click **Console** tab
3. Look for errors
4. If you see "Failed to fetch" = Server not running
5. If you see "Login response" = Server is working ✅

---

## 🐛 STILL NOT WORKING?

### Problem: "npm is not recognized"
**Solution:**
- Node.js is not installed
- Install from: https://nodejs.org/
- Download LTS version
- Restart computer
- Try again

### Problem: "Cannot find module 'express'"
**Solution:**
```
npm install
```

### Problem: "Port 5000 is already in use"
**Solution:**
1. Close all other programs
2. Or change port:
   - Open server.js
   - Find line: `const PORT = 5000;`
   - Change to: `const PORT = 3000;`
   - Save file
   - Run: `npm start`
   - Open: `http://localhost:3000`

### Problem: Terminal closes immediately
**Solution:**
- Use START-SERVER.bat file instead
- It will stay open automatically

---

## ✅ QUICK TEST

To verify everything is working:

1. **Start server** (using any method above)
2. **Open browser** to http://localhost:5000
3. You should see the landing page with:
   - "AI Digital Board" title
   - "Sign In" button
   - "Get Started Free" button
4. If you see this = SUCCESS! ✅
5. Now click "Get Started Free" to register
6. Then login

---

## 📝 STEP-BY-STEP FIRST TIME SETUP

### Complete Setup (Do Once):

1. **Install Node.js**
   - Go to: https://nodejs.org/
   - Download LTS version
   - Install it
   - Restart computer

2. **Open Project**
   - Open VS Code
   - File → Open Folder
   - Select: d:\ai-digital-board

3. **Install Dependencies**
   - Open Terminal in VS Code
   - Type: `npm install`
   - Press Enter
   - Wait 1-2 minutes

4. **Start Server**
   - Type: `npm start`
   - Press Enter
   - See "SERVER RUNNING" message

5. **Open Browser**
   - Open Chrome
   - Go to: http://localhost:5000

6. **Register Account**
   - Click "Get Started Free"
   - Fill in details
   - Click "Create Account"

7. **Login**
   - Enter email and password
   - Select role
   - Click "Sign In"

8. **Start Using!**
   - Click "Start Recording"
   - Allow microphone
   - Start speaking

---

## 🎯 REMEMBER

**The #1 Rule:**
**KEEP THE TERMINAL/BLACK WINDOW OPEN WHILE USING THE APP!**

If you close it:
- Server stops
- App stops working
- You get "connection error"

To fix:
- Run `npm start` again
- Refresh browser

---

## 📞 QUICK COMMANDS

```bash
# Install (first time only)
npm install

# Start server (every time you use app)
npm start

# Stop server
Press Ctrl + C

# Check if Node.js installed
node --version
```

---

## ✅ SUCCESS CHECKLIST

Before trying to login:

- [ ] Node.js installed
- [ ] Opened terminal/command prompt
- [ ] Ran: npm install
- [ ] Ran: npm start
- [ ] See "SERVER RUNNING" message
- [ ] Terminal window is OPEN
- [ ] Browser open to http://localhost:5000
- [ ] Can see landing page

If all checked = Ready to login! ✅

---

## 🎉 YOU'RE READY!

Once server is running:
1. Go to http://localhost:5000
2. Click "Get Started Free"
3. Register with your details
4. Login and start using!

**The connection error will be gone!** ✅

---

**Need more help?**
- Read: SETUP_GUIDE.md
- Read: TROUBLESHOOTING.md
- Check terminal for error messages
- Check browser console (F12) for errors
