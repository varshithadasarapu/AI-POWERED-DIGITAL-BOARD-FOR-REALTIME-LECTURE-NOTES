# 🔧 Troubleshooting Guide - AI Digital Board

## Common Issues and Solutions

---

## 🚫 Installation Issues

### Issue 1: "npm is not recognized as an internal or external command"

**Cause**: Node.js is not installed or not added to system PATH.

**Solutions**:
1. **Check if Node.js is installed**:
   - Open Command Prompt
   - Type: `node --version`
   - If you see an error, Node.js is not installed

2. **Install Node.js**:
   - Go to https://nodejs.org/
   - Download LTS version
   - Run installer
   - **Important**: Check "Add to PATH" during installation
   - Restart computer after installation

3. **Verify installation**:
   - Open NEW Command Prompt window
   - Type: `node --version`
   - Should show version like `v18.17.0`

---

### Issue 2: "Cannot find module 'express'" or similar errors

**Cause**: Dependencies not installed properly.

**Solutions**:
1. **Delete node_modules folder**:
   - In VS Code, right-click `node_modules` folder
   - Click "Delete"

2. **Reinstall dependencies**:
   ```bash
   npm install
   ```

3. **If still not working**:
   ```bash
   npm cache clean --force
   npm install
   ```

---

### Issue 3: "EACCES: permission denied" errors

**Cause**: Insufficient permissions to install packages.

**Solutions**:

**Windows**:
1. Run VS Code as Administrator
2. Right-click VS Code icon
3. Select "Run as administrator"
4. Try `npm install` again

**Mac/Linux**:
```bash
sudo npm install
```

---

## 🌐 Server Issues

### Issue 4: "Port 5000 is already in use"

**Cause**: Another application is using port 5000.

**Solutions**:

**Option 1 - Change Port**:
1. Open `server.js`
2. Find line: `const PORT = 5000;`
3. Change to: `const PORT = 3000;`
4. Save file
5. Run `npm start`
6. Open browser to `http://localhost:3000`

**Option 2 - Kill Process Using Port**:

**Windows**:
```bash
netstat -ano | findstr :5000
taskkill /PID <PID_NUMBER> /F
```

**Mac/Linux**:
```bash
lsof -ti:5000 | xargs kill -9
```

---

### Issue 5: "Cannot GET /" or blank page

**Cause**: Server not running or wrong URL.

**Solutions**:
1. **Check if server is running**:
   - Look at terminal
   - Should see: "Server running on http://localhost:5000"
   - If not, run: `npm start`

2. **Check URL**:
   - Make sure you typed: `http://localhost:5000`
   - NOT: `https://localhost:5000` (no 's')
   - NOT: `localhost:5000` (missing http://)

3. **Clear browser cache**:
   - Press Ctrl + Shift + Delete
   - Select "Cached images and files"
   - Click "Clear data"
   - Refresh page

---

### Issue 6: Server crashes or stops unexpectedly

**Cause**: Code error or system issue.

**Solutions**:
1. **Check terminal for error messages**
2. **Restart server**:
   - Press Ctrl + C in terminal
   - Run `npm start` again

3. **Check for code errors**:
   - Look at error message in terminal
   - Note the file name and line number
   - Fix the error

4. **Restart VS Code**:
   - Close VS Code completely
   - Open again
   - Run `npm start`

---

## 🎤 Microphone & Recording Issues

### Issue 7: "Microphone not detected" or no recording

**Cause**: Browser doesn't have microphone permission or microphone not connected.

**Solutions**:
1. **Check microphone connection**:
   - Make sure microphone is plugged in
   - Test in other apps (e.g., Voice Recorder)

2. **Grant browser permission**:
   - Click lock icon 🔒 in address bar
   - Find "Microphone"
   - Change to "Allow"
   - Refresh page

3. **Check browser settings**:
   - Chrome: Settings → Privacy and security → Site settings → Microphone
   - Edge: Settings → Cookies and site permissions → Microphone
   - Make sure microphone is not blocked

4. **Test microphone**:
   - Windows: Settings → System → Sound → Test microphone
   - Mac: System Preferences → Sound → Input

---

### Issue 8: Speech recognition not working

**Cause**: Browser doesn't support Web Speech API or wrong browser.

**Solutions**:
1. **Use supported browser**:
   - ✅ Google Chrome (recommended)
   - ✅ Microsoft Edge
   - ❌ Firefox (not supported)
   - ❌ Safari (limited support)

2. **Update browser**:
   - Chrome: Settings → About Chrome → Update
   - Edge: Settings → About Microsoft Edge → Update

3. **Check internet connection**:
   - Speech recognition requires internet
   - Test: Open google.com
   - If slow, try restarting router

4. **Try different language**:
   - Some languages work better than others
   - Try English (US) first
   - Then try your preferred language

---

### Issue 9: Poor transcription accuracy

**Cause**: Background noise, unclear speech, or accent.

**Solutions**:
1. **Improve audio quality**:
   - Use external microphone (not laptop mic)
   - Reduce background noise
   - Close windows, turn off fans
   - Move away from computer fan

2. **Speak clearly**:
   - Speak at normal pace (not too fast/slow)
   - Pronounce words clearly
   - Pause between sentences
   - Avoid mumbling

3. **Adjust microphone**:
   - Position 6-12 inches from mouth
   - Speak directly into microphone
   - Adjust volume in system settings

4. **Enable noise cancellation**:
   - Go to Settings in app
   - Turn on "Noise Cancellation"
   - Turn on "Filter Casual Speech"

---

## 🔐 Login & Authentication Issues

### Issue 10: "User not found" or "Invalid credentials"

**Cause**: Wrong email/password or account doesn't exist.

**Solutions**:
1. **Check email spelling**:
   - Make sure email is correct
   - Check for typos
   - Email is case-sensitive

2. **Check password**:
   - Make sure Caps Lock is off
   - Password is case-sensitive
   - Try typing in Notepad first, then copy-paste

3. **Check role selection**:
   - Make sure you selected correct role
   - Must match role used during registration

4. **Create new account**:
   - If forgot password, create new account
   - Use different email address

---

### Issue 11: Logged out automatically

**Cause**: Session expired or browser cleared data.

**Solutions**:
1. **Log in again**:
   - Enter credentials
   - Select role
   - Click Sign In

2. **Keep browser open**:
   - Don't close browser tab
   - Don't clear browser data while logged in

3. **Check browser settings**:
   - Make sure cookies are enabled
   - Settings → Privacy → Cookies → Allow

---

## 💾 Data & Document Issues

### Issue 12: Documents not saving

**Cause**: Server error or connection issue.

**Solutions**:
1. **Check server is running**:
   - Look at terminal
   - Should see "Server running..."

2. **Check browser console**:
   - Press F12
   - Click "Console" tab
   - Look for error messages

3. **Try again**:
   - Click Save button again
   - Enter different title
   - Check if it appears in Saved Documents

4. **Restart server**:
   - Press Ctrl + C in terminal
   - Run `npm start`
   - Try saving again

---

### Issue 13: Lost all data after restart

**Cause**: Application uses in-memory storage (data not persistent).

**Solutions**:
1. **This is expected behavior**:
   - Current version stores data in memory
   - Data is lost when server restarts
   - This is for development/testing only

2. **To keep data permanently**:
   - Need to add database (MongoDB/PostgreSQL)
   - This requires additional setup
   - See README for production setup

3. **Workaround**:
   - Export documents before closing
   - Copy text to external file
   - Use Share feature to save elsewhere

---

## 🎨 Display & UI Issues

### Issue 14: Page looks broken or unstyled

**Cause**: CSS file not loading or browser cache issue.

**Solutions**:
1. **Hard refresh**:
   - Press Ctrl + Shift + R (Windows)
   - Press Cmd + Shift + R (Mac)

2. **Clear cache**:
   - Press Ctrl + Shift + Delete
   - Select "Cached images and files"
   - Click "Clear data"

3. **Check file exists**:
   - In VS Code, verify `public/styles.css` exists
   - If missing, check project files

4. **Check browser console**:
   - Press F12
   - Look for 404 errors
   - Check if styles.css loaded

---

### Issue 15: Theme not changing

**Cause**: JavaScript error or browser issue.

**Solutions**:
1. **Check browser console**:
   - Press F12
   - Look for JavaScript errors
   - Fix any errors shown

2. **Clear localStorage**:
   - Press F12
   - Go to "Application" tab
   - Click "Local Storage"
   - Right-click → Clear
   - Refresh page

3. **Try different theme**:
   - Click each colored circle
   - Wait 2 seconds between clicks

---

## 🌍 Browser-Specific Issues

### Chrome Issues

**Issue**: "This site has been blocked"
**Solution**: 
- Click "Details"
- Click "Visit this unsafe site"
- (localhost is safe, this is false positive)

**Issue**: High CPU usage
**Solution**:
- Close other Chrome tabs
- Disable unnecessary extensions
- Restart Chrome

---

### Edge Issues

**Issue**: "Can't reach this page"
**Solution**:
- Check URL is correct
- Try Chrome instead
- Clear Edge cache

---

### Firefox Issues

**Issue**: Speech recognition not working
**Solution**:
- Firefox doesn't support Web Speech API
- **Use Chrome or Edge instead**
- This is a Firefox limitation, not a bug

---

## 📱 Mobile Issues

### Issue 16: Not working on mobile

**Cause**: Mobile browsers have limited speech recognition support.

**Solutions**:
1. **Use mobile Chrome**:
   - Download Chrome for Android/iOS
   - Open app in Chrome
   - Grant microphone permission

2. **Use desktop mode**:
   - In mobile browser, request desktop site
   - Chrome: Menu → Desktop site
   - Safari: AA icon → Request Desktop Website

3. **Best solution**:
   - Use desktop/laptop for best experience
   - Mobile support is limited

---

## 🔄 General Troubleshooting Steps

### When Nothing Works:

1. **Restart Everything**:
   ```
   - Close browser
   - Press Ctrl+C in terminal
   - Close VS Code
   - Wait 10 seconds
   - Open VS Code
   - Run npm start
   - Open browser
   ```

2. **Reinstall Dependencies**:
   ```bash
   rm -rf node_modules
   npm install
   npm start
   ```

3. **Check System Requirements**:
   - Node.js version 14+
   - Chrome/Edge browser
   - Working microphone
   - Internet connection

4. **Check for Updates**:
   - Update Node.js
   - Update browser
   - Update Windows/Mac

5. **Try Different Computer**:
   - Test on another machine
   - Helps identify if issue is system-specific

---

## 📊 Debugging Tools

### Check Server Status:
```bash
# In terminal, you should see:
Server running on http://localhost:5000
```

### Check Node.js:
```bash
node --version
# Should show: v14.0.0 or higher
```

### Check npm:
```bash
npm --version
# Should show: 6.0.0 or higher
```

### Check Browser Console:
1. Press F12
2. Click "Console" tab
3. Look for red error messages
4. Note the error text

### Check Network:
1. Press F12
2. Click "Network" tab
3. Refresh page
4. Look for failed requests (red)

---

## 🆘 Still Having Issues?

### Before Asking for Help:

1. **Note the exact error message**
2. **Note what you were doing when error occurred**
3. **Check if error is in this guide**
4. **Try general troubleshooting steps**
5. **Note your system info**:
   - Operating System
   - Browser and version
   - Node.js version
   - Error message

### Information to Provide:

```
Operating System: Windows 10 / Mac / Linux
Browser: Chrome 120 / Edge 120
Node.js Version: v18.17.0
Error Message: [paste exact error]
What I was doing: [describe steps]
What I tried: [list solutions attempted]
```

---

## ✅ Prevention Tips

### To Avoid Issues:

1. **Always use supported browsers** (Chrome/Edge)
2. **Keep software updated** (Node.js, browser)
3. **Don't close terminal** while using app
4. **Grant microphone permissions** when asked
5. **Use good quality microphone**
6. **Stable internet connection**
7. **Close unnecessary programs**
8. **Regular browser cache clearing**
9. **Follow setup guide exactly**
10. **Read error messages carefully**

---

## 📞 Quick Reference

| Problem | Quick Fix |
|---------|-----------|
| npm not found | Install Node.js, restart computer |
| Port in use | Change port in server.js |
| Can't record | Use Chrome, allow microphone |
| Poor accuracy | Reduce noise, speak clearly |
| Can't login | Check email/password/role |
| Data lost | Expected - use database for persistence |
| Page broken | Clear cache, hard refresh |
| Server crashed | Ctrl+C, then npm start |

---

**Remember: Most issues can be solved by restarting the server and clearing browser cache!**

*Last Updated: 2024*
