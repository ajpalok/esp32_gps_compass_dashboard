// Configuration
let config = {
    ipAddress: '',
    gpsInterval: 1000,
    axisInterval: 100,
    mapType: 'street',
    dialType: 'analog'
};

// Map variables
let map, marker;
let mapLayers = {};

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
    initializeMap();
    loadSettings();
    
    // Check if IP is configured
    if (!config.ipAddress) {
        openSettings();
        alert('Please configure the ESP32 IP address in settings');
    } else {
        startDataUpdates();
    }
    
    // Setup form handler
    document.getElementById('settingsForm').addEventListener('submit', handleSettingsSubmit);
});

// Initialize Leaflet map
function initializeMap() {
    map = L.map('map').setView([0, 0], 2);
    
    mapLayers = {
        street: L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '© OpenStreetMap contributors'
        }),
        satellite: L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
            attribution: '© Esri'
        }),
        terrain: L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', {
            attribution: '© OpenTopoMap contributors'
        })
    };
    
    mapLayers.street.addTo(map);
}

// Load settings from localStorage
function loadSettings() {
    const saved = localStorage.getItem('trackerSettings');
    if (saved) {
        config = { ...config, ...JSON.parse(saved) };
    }
    
    // Update UI
    document.getElementById('ipAddress').value = config.ipAddress;
    document.getElementById('gpsInterval').value = config.gpsInterval / 1000;
    document.getElementById('axisInterval').value = config.axisInterval / 1000;
    document.getElementById('mapType').value = config.mapType;
    document.getElementById('dialType').value = config.dialType;
    document.getElementById('esp32-ip').textContent = config.ipAddress || 'Not set';
    
    updateMapLayer();
}

// Handle settings form submission
function handleSettingsSubmit(e) {
    e.preventDefault();
    
    config.ipAddress = document.getElementById('ipAddress').value.trim();
    config.gpsInterval = parseFloat(document.getElementById('gpsInterval').value) * 1000;
    config.axisInterval = parseFloat(document.getElementById('axisInterval').value) * 1000;
    config.mapType = document.getElementById('mapType').value;
    config.dialType = document.getElementById('dialType').value;
    
    // Save to localStorage
    localStorage.setItem('trackerSettings', JSON.stringify(config));
    
    // Update UI
    document.getElementById('esp32-ip').textContent = config.ipAddress;
    updateMapLayer();
    
    closeSettings();
    
    // Restart data updates with new settings
    startDataUpdates();
}

// Update map layer
function updateMapLayer() {
    Object.values(mapLayers).forEach(layer => map.removeLayer(layer));
    mapLayers[config.mapType].addTo(map);
}

// Start periodic data updates
let gpsInterval, axisInterval;

function startDataUpdates() {
    // Clear existing intervals
    if (gpsInterval) clearInterval(gpsInterval);
    if (axisInterval) clearInterval(axisInterval);
    
    // Initial updates
    updateGPS();
    updateAxis();
    
    // Set up periodic updates
    gpsInterval = setInterval(updateGPS, config.gpsInterval);
    axisInterval = setInterval(updateAxis, config.axisInterval);
}

// Fetch and update GPS data
function updateGPS() {
    if (!config.ipAddress) return;
    
    fetch(`http://${config.ipAddress}/api/gps`)
        .then(response => {
            if (!response.ok) throw new Error('Network response was not ok');
            return response.json();
        })
        .then(data => {
            document.getElementById('connection-status').textContent = 'Connected';
            document.getElementById('connection-status').style.color = '#4ecdc4';
            
            document.getElementById('latitude').textContent = data.latitude.toFixed(6);
            document.getElementById('longitude').textContent = data.longitude.toFixed(6);
            document.getElementById('altitude').textContent = data.altitude.toFixed(2) + ' m';
            document.getElementById('speed').textContent = data.speed.toFixed(2) + ' km/h';
            document.getElementById('satellites').textContent = data.satellites;
            document.getElementById('datetime').textContent = data.datetime || 'N/A';

            // Update map marker if GPS has valid fix
            if (data.valid) {
                const latlng = [data.latitude, data.longitude];
                
                if (!marker) {
                    marker = L.marker(latlng).addTo(map);
                    map.setView(latlng, 15);
                } else {
                    marker.setLatLng(latlng);
                }
            }
        })
        .catch(error => {
            console.error('GPS fetch error:', error);
            document.getElementById('connection-status').textContent = 'Disconnected';
            document.getElementById('connection-status').style.color = '#ff6b6b';
        });
}

// Fetch and update magnetometer data
function updateAxis() {
    if (!config.ipAddress) return;
    
    fetch(`http://${config.ipAddress}/api/axis`)
        .then(response => {
            if (!response.ok) throw new Error('Network response was not ok');
            return response.json();
        })
        .then(data => {
            // Update raw values
            document.getElementById('value-x').textContent = data.x;
            document.getElementById('value-y').textContent = data.y;
            document.getElementById('value-z').textContent = data.z;
            document.getElementById('magnitude').textContent = Math.round(data.magnitude || 0);
            
            // Update heading
            const heading = data.heading || 0;
            document.getElementById('value-heading').textContent = heading.toFixed(2) + '°';
            
            // Update mode
            const mode = data.mode || 'unknown';
            document.getElementById('sensor-mode').textContent = mode.toUpperCase();
            
            // Draw compass with heading
            drawCompass('dial-compass', heading);
            
            // Draw axis dials based on selected type
            const maxRaw = 3000; // Typical QMC5883L range
            if (config.dialType === 'analog') {
                drawAnalogDialRaw('dial-x', data.x, maxRaw, '#ff6b6b');
                drawAnalogDialRaw('dial-y', data.y, maxRaw, '#4ecdc4');
                drawAnalogDialRaw('dial-z', data.z, maxRaw, '#45b7d1');
            } else {
                drawDigitalDialRaw('dial-x', data.x, '#ff6b6b');
                drawDigitalDialRaw('dial-y', data.y, '#4ecdc4');
                drawDigitalDialRaw('dial-z', data.z, '#45b7d1');
            }
        })
        .catch(error => {
            console.error('Axis fetch error:', error);
        });
}

// Draw compass dial with heading
function drawCompass(canvasId, heading) {
    const canvas = document.getElementById(canvasId);
    const ctx = canvas.getContext('2d');
    const centerX = 125, centerY = 125, radius = 100;
    
    ctx.clearRect(0, 0, 250, 250);
    
    // Background circle
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius, 0, 2 * Math.PI);
    ctx.fillStyle = '#0f3460';
    ctx.fill();
    ctx.strokeStyle = '#667eea';
    ctx.lineWidth = 4;
    ctx.stroke();
    
    // Draw cardinal directions (N, E, S, W)
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 20px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    
    // N (0°)
    ctx.fillStyle = '#ff6b6b';
    ctx.fillText('N', centerX, centerY - radius + 20);
    // E (90°)
    ctx.fillStyle = '#fff';
    ctx.fillText('E', centerX + radius - 20, centerY);
    // S (180°)
    ctx.fillText('S', centerX, centerY + radius - 20);
    // W (270°)
    ctx.fillText('W', centerX - radius + 20, centerY);
    
    // Draw tick marks every 30°
    for (let deg = 0; deg < 360; deg += 30) {
        const angle = (deg - 90) * Math.PI / 180;
        const isMajor = deg % 90 === 0;
        const tickLength = isMajor ? 15 : 10;
        const tickWidth = isMajor ? 3 : 1;
        
        const startX = centerX + Math.cos(angle) * (radius - tickLength);
        const startY = centerY + Math.sin(angle) * (radius - tickLength);
        const endX = centerX + Math.cos(angle) * radius;
        const endY = centerY + Math.sin(angle) * radius;
        
        ctx.beginPath();
        ctx.moveTo(startX, startY);
        ctx.lineTo(endX, endY);
        ctx.strokeStyle = '#667eea';
        ctx.lineWidth = tickWidth;
        ctx.stroke();
    }
    
    // Draw heading needle (red arrow pointing to magnetic north)
    const needleAngle = (heading - 90) * Math.PI / 180;
    const needleLength = radius - 25;
    
    // Needle shaft
    ctx.beginPath();
    ctx.moveTo(centerX, centerY);
    ctx.lineTo(
        centerX + Math.cos(needleAngle) * needleLength,
        centerY + Math.sin(needleAngle) * needleLength
    );
    ctx.strokeStyle = '#ff6b6b';
    ctx.lineWidth = 4;
    ctx.stroke();
    
    // Arrowhead
    const arrowSize = 15;
    const arrowAngle1 = needleAngle - Math.PI / 6;
    const arrowAngle2 = needleAngle + Math.PI / 6;
    const tipX = centerX + Math.cos(needleAngle) * needleLength;
    const tipY = centerY + Math.sin(needleAngle) * needleLength;
    
    ctx.beginPath();
    ctx.moveTo(tipX, tipY);
    ctx.lineTo(
        tipX - Math.cos(arrowAngle1) * arrowSize,
        tipY - Math.sin(arrowAngle1) * arrowSize
    );
    ctx.lineTo(
        tipX - Math.cos(arrowAngle2) * arrowSize,
        tipY - Math.sin(arrowAngle2) * arrowSize
    );
    ctx.closePath();
    ctx.fillStyle = '#ff6b6b';
    ctx.fill();
    
    // Back needle (opposite direction, white)
    const backAngle = needleAngle + Math.PI;
    ctx.beginPath();
    ctx.moveTo(centerX, centerY);
    ctx.lineTo(
        centerX + Math.cos(backAngle) * (needleLength - 40),
        centerY + Math.sin(backAngle) * (needleLength - 40)
    );
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 3;
    ctx.stroke();
    
    // Center circle
    ctx.beginPath();
    ctx.arc(centerX, centerY, 8, 0, 2 * Math.PI);
    ctx.fillStyle = '#667eea';
    ctx.fill();
}

// Draw analog dial for raw magnetometer values
function drawAnalogDialRaw(canvasId, value, maxValue, color) {
    const canvas = document.getElementById(canvasId);
    const ctx = canvas.getContext('2d');
    const centerX = 75, centerY = 75, radius = 60;
    
    ctx.clearRect(0, 0, 150, 150);
    
    // Background circle
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius, 0, 2 * Math.PI);
    ctx.strokeStyle = '#667eea';
    ctx.lineWidth = 3;
    ctx.stroke();
    
    // Tick marks for -max, -max/2, 0, max/2, max
    for (let i = -2; i <= 2; i++) {
        const angle = (i / 2) * Math.PI;
        const startX = centerX + Math.cos(angle - Math.PI/2) * (radius - 10);
        const startY = centerY + Math.sin(angle - Math.PI/2) * (radius - 10);
        const endX = centerX + Math.cos(angle - Math.PI/2) * radius;
        const endY = centerY + Math.sin(angle - Math.PI/2) * radius;
        
        ctx.beginPath();
        ctx.moveTo(startX, startY);
        ctx.lineTo(endX, endY);
        ctx.strokeStyle = '#667eea';
        ctx.lineWidth = 2;
        ctx.stroke();
    }
    
    // Needle
    const clampedValue = Math.max(-maxValue, Math.min(maxValue, value));
    const normalizedValue = clampedValue / maxValue; // -1 to 1
    const angle = normalizedValue * Math.PI - Math.PI/2;
    
    ctx.beginPath();
    ctx.moveTo(centerX, centerY);
    ctx.lineTo(
        centerX + Math.cos(angle) * (radius - 15),
        centerY + Math.sin(angle) * (radius - 15)
    );
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.stroke();
    
    // Center dot
    ctx.beginPath();
    ctx.arc(centerX, centerY, 5, 0, 2 * Math.PI);
    ctx.fillStyle = color;
    ctx.fill();
}

// Draw digital dial for raw values
function drawDigitalDialRaw(canvasId, value, color) {
    const canvas = document.getElementById(canvasId);
    const ctx = canvas.getContext('2d');
    const centerX = 75, centerY = 75, radius = 60;
    
    ctx.clearRect(0, 0, 150, 150);
    
    // Background circle
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius, 0, 2 * Math.PI);
    ctx.fillStyle = '#0f3460';
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.stroke();
    
    // Value text
    ctx.fillStyle = color;
    ctx.font = 'bold 20px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(value, centerX, centerY);
    
    // Unit text
    ctx.font = '12px Arial';
    ctx.fillText('raw', centerX, centerY + 25);
}

// Modal functions
function openSettings() {
    document.getElementById('settingsModal').style.display = 'block';
    // Fetch current I2C scan and status when opening settings
    fetchI2CScan();
}

function closeSettings() {
    document.getElementById('settingsModal').style.display = 'none';
}

// Close modal when clicking outside
window.onclick = (e) => {
    const modal = document.getElementById('settingsModal');
    if (e.target === modal) {
        closeSettings();
    }
};

// I2C scan fetching
function fetchI2CScan() {
    if (!config.ipAddress) return;
    fetch(`http://${config.ipAddress}/api/i2cscan`)
        .then(r => r.json())
        .then(list => {
            // list is array of hex strings
            const statusEl = document.getElementById('i2cStatus');
            const listEl = document.getElementById('i2cList');
            if (Array.isArray(list) && list.length) {
                statusEl.textContent = 'I2C devices found';
                statusEl.style.color = '#4ecdc4';
                listEl.textContent = 'Last scan: ' + list.join(', ');
            } else {
                statusEl.textContent = 'No I2C devices';
                statusEl.style.color = '#ff6b6b';
                listEl.textContent = 'Last scan: none';
            }
        })
        .catch(err => {
            console.error('I2C scan fetch error', err);
        });
}

function rescanI2C() {
    if (!config.ipAddress) return;
    document.getElementById('i2cRescanBtn').disabled = true;
    fetch(`http://${config.ipAddress}/api/i2cscan/rescan`)
        .then(r => r.json())
        .then(list => {
            document.getElementById('i2cRescanBtn').disabled = false;
            const statusEl = document.getElementById('i2cStatus');
            const listEl = document.getElementById('i2cList');
            if (Array.isArray(list) && list.length) {
                statusEl.textContent = 'I2C devices found';
                statusEl.style.color = '#4ecdc4';
                listEl.textContent = 'Last scan: ' + list.join(', ');
            } else {
                statusEl.textContent = 'No I2C devices';
                statusEl.style.color = '#ff6b6b';
                listEl.textContent = 'Last scan: none';
            }
        })
        .catch(err => {
            console.error('I2C rescan error', err);
            document.getElementById('i2cRescanBtn').disabled = false;
        });
}

// Wire up rescan button after DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    const btn = document.getElementById('i2cRescanBtn');
    if (btn) btn.addEventListener('click', rescanI2C);
});
