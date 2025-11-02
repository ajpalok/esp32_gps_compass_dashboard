# Web Interface for ESP32 GPS & Compass Tracker

This directory contains the standalone web interface for the ESP32 GPS Tracker system. The interface runs on a separate web server and communicates with the ESP32 via REST API.

## 📁 Files

- **index.html** - Main HTML structure
- **styles.css** - Styling and responsive design
- **app.js** - JavaScript logic for data fetching and visualization

## 🚀 Quick Start

### Option 1: Simple HTTP Server (Python)

If you have Python installed:

```bash
# In Python 3
python -m http.server 8080

# In Python 2
python -m SimpleHTTPServer 8080
```

Then open: http://localhost:8080

### Option 2: Live Server (VS Code)

1. Install "Live Server" extension in VS Code
2. Right-click on `index.html`
3. Select "Open with Live Server"

### Option 3: Node.js HTTP Server

```bash
# Install http-server globally
npm install -g http-server

# Run in this directory
http-server -p 8080
```

Then open: http://localhost:8080

### Option 4: Any Web Server

Host these files on any web server:
- Apache
- Nginx
- IIS
- Node.js/Express
- etc.

## ⚙️ Configuration

1. **First Time Setup:**
   - Open the web interface
   - Click the ⚙️ Settings button
   - Enter your ESP32's IP address (e.g., `192.168.1.100` or `192.168.4.1`)
   - Configure update intervals
   - Save settings

2. **Settings are saved** in your browser's localStorage and persist across sessions

## 📡 Network Requirements

- ESP32 and the computer running the web interface must be on the **same network**
- CORS is enabled on the ESP32 to allow cross-origin requests
- **No authentication** is required (for simplicity)

## 🌐 Hosting Options

### Local Network Only (Recommended for Testing)
- Use any simple HTTP server
- Access via `localhost` or `127.0.0.1`
- Only you can access it

### Cloud Hosting (For Remote Access)
You can host this on:
- GitHub Pages
- Netlify
- Vercel
- AWS S3 + CloudFront
- Any static hosting service

**Note:** ESP32 must be accessible from wherever you host the interface (may need port forwarding or VPN)

## 🔧 How It Works

```
┌─────────────────┐         ┌─────────────────┐
│   Web Browser   │◄────────┤   Web Server    │
│  (This UI)      │         │  (Python/Node)  │
└────────┬────────┘         └─────────────────┘
         │
         │ HTTP Requests
         │ (CORS enabled)
         ▼
┌─────────────────┐
│     ESP32       │
│  (API Server)   │
│  192.168.x.x    │
└─────────────────┘
         │
         ├─► GPS Module (NEO-6M/8M)
         └─► HMC5883L/QMC5883L Magnetometer
```

## 📊 Features

### Real-time GPS Tracking
- **Interactive Map** with OpenStreetMap
- Live position marker
- Latitude, Longitude, Altitude display
- Speed and satellite count
- GPS date/time

### Magnetometer Visualization
- **3 dials** for X, Y, Z axes
- **Analog mode** - Gauge with needle (-2g to +2g)
- **Digital mode** - Numeric display
- Magnitude calculation

### Map Types
- **Street** - Standard OpenStreetMap
- **Satellite** - Esri World Imagery
- **Terrain** - OpenTopoMap topographic

### Settings
- Configurable ESP32 IP address
- Adjustable update intervals (GPS & Magnetometer)
- Map type selection
- Dial visualization mode
- Settings persistence

## 🔍 Troubleshooting

### Can't connect to ESP32

**Check ESP32 IP:**
```bash
# Open Arduino Serial Monitor (115200 baud)
# ESP32 will print its IP address on startup
```

**Test API directly:**
```bash
# Replace with your ESP32 IP
curl http://192.168.1.100/api/gps
curl http://192.168.1.100/api/axis
```

### CORS errors in browser console

- ESP32 has CORS enabled by default
- Make sure you're not using `file://` protocol (use HTTP server)
- Check ESP32 is accessible from your network

### Map not loading

- Check internet connection (map tiles load from CDN)
- Leaflet CDN might be blocked (corporate network)
- Try different map type in settings

### Settings not saving

- Check browser allows localStorage
- Try different browser
- Clear browser cache and retry

## 📝 API Endpoints Used

### GPS Data
```
GET http://<ESP32_IP>/api/gps

Response:
{
  "valid": true,
  "latitude": 37.774929,
  "longitude": -122.419415,
  "altitude": 45.20,
  "speed": 12.50,
  "satellites": 8,
  "datetime": "2025-11-02 14:30:45"
}
```

### Accelerometer Data
```
GET http://<ESP32_IP>/api/axis

Response:
{
  "x": 0.125,
  "y": -0.032,
  "z": 0.987,
  "magnitude": 0.995,
  "xRaw": 2150,
  "yRaw": 2012,
  "zRaw": 2850
}
```

## 🎨 Customization

### Change Colors
Edit `styles.css`:
```css
/* Main theme colors */
--primary: #667eea;
--secondary: #764ba2;
--background: #1a1a2e;
```

### Change Update Intervals
Default values in `app.js`:
```javascript
config = {
    gpsInterval: 1000,    // 1 second
    axisInterval: 100     // 0.1 seconds
};
```

### Add More Features
The code is modular and easy to extend:
- Add new visualizations
- Implement data logging
- Export GPS tracks
- Add charts/graphs

## 🔒 Security Notes

**Current Implementation:**
- ⚠️ No authentication
- ⚠️ No encryption (HTTP only)
- ⚠️ CORS fully open

**For Production Use:**
- Implement authentication
- Use HTTPS
- Restrict CORS to specific origins
- Add rate limiting

## 📱 Mobile Support

The interface is fully responsive and works on:
- ✅ Desktop browsers
- ✅ Tablets
- ✅ Smartphones (iOS & Android)

## 🌟 Browser Compatibility

- ✅ Chrome 90+
- ✅ Firefox 88+
- ✅ Safari 14+
- ✅ Edge 90+

**Required features:**
- ES6 JavaScript
- Fetch API
- Canvas API
- LocalStorage

## 📚 External Dependencies

All loaded from CDN (no installation needed):
- **Leaflet 1.9.4** - Map library (BSD-2-Clause license)
- **OpenStreetMap** - Map tiles (ODbL license)

## 🆘 Support

For issues:
1. Check ESP32 Serial Monitor for API status
2. Open browser Developer Tools (F12) → Console
3. Verify network connectivity
4. Test API endpoints directly

---

**Ready to track! 🛰️📍**
