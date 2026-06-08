# INSTALLATION STEPS - FOLLOW EXACTLY

## Step 1: Install Dependencies
Open terminal in VS Code and run:

```bash
npm install
```

Wait for it to complete. You should see "added X packages"

## Step 2: Start Server
After installation completes, run:

```bash
npm start
```

You should see:
```
========================================
  AI DIGITAL BOARD SERVER RUNNING
  URL: http://localhost:5000
========================================
```

## Step 3: Open Browser
Open Chrome or Edge and go to:
```
http://localhost:5000
```

## Troubleshooting

### If you see "npm is not recognized":
- Install Node.js from https://nodejs.org/
- Restart computer
- Try again

### If you see "Cannot find module":
- Delete node_modules folder
- Run: npm install
- Run: npm start

### If you see "Port 5000 in use":
- Close other applications
- Or change port in server.js line 265 to 3000

### If login shows "connection error":
- Make sure server is running (npm start)
- Check terminal shows "SERVER RUNNING"
- Refresh browser page
- Clear browser cache (Ctrl+Shift+Delete)

## Quick Test
1. Register with: test@test.com / password123 / Teacher
2. Login with same credentials
3. Click Start Recording
4. Allow microphone
5. Speak clearly
6. Text should appear

## Server Must Be Running!
Keep the terminal window open while using the app.
If you close it, run "npm start" again.
