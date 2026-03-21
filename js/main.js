// ============================================
// Main Application - SOC Network Simulator
// ============================================

// Global variables
let canvas, ctx;
let showGrid = true;
let gridSize = 20;

// Initialize application when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    console.log('SOC Network Simulator - Initializing...');
    
    initializeCanvas();
    initializeManagers();
    loadInitialState();
    setupGlobalEventHandlers();
    startApplicationLoop();
    
    console.log('SOC Network Simulator - Ready!');
    
    // Show welcome message
    showWelcomeMessage();
});

// Initialize canvas
function initializeCanvas() {
    canvas = document.getElementById('networkCanvas');
    if (!canvas) {
        console.error('Canvas element not found!');
        return;
    }
    
    ctx = canvas.getContext('2d');
    
    // Set canvas size
    resizeCanvas();
    
    // Handle window resize
    window.addEventListener('resize', debounce(resizeCanvas, 250));
    
    console.log('Canvas initialized:', canvas.width, 'x', canvas.height);
}

function resizeCanvas() {
    const container = document.querySelector('.network-canvas-wrapper');
    if (!container || !canvas) return;
    
    canvas.width = container.clientWidth;
    canvas.height = container.clientHeight;
    
    // Redraw after resize
    if (window.drawNetwork) {
        window.drawNetwork();
    }
}

// Initialize all managers
function initializeManagers() {
    // Packet simulator
    window.packetSimulator = new PacketSimulator(canvas, networkSimulator);
    console.log('Packet simulator initialized');
    
    // Drag and drop manager
    window.dragDropManager = new DragDropManager(canvas, networkSimulator);
    console.log('Drag and drop manager initialized');
    
    // Grid toggle
    const gridToggle = document.getElementById('gridToggle');
    if (gridToggle) {
        gridToggle.addEventListener('change', (e) => {
            showGrid = e.target.checked;
            drawNetwork();
        });
    }
}

// Load initial state
function loadInitialState() {
    // Check for shared URL
    if (storageManager.loadFromURL()) {
        console.log('Network loaded from shared URL');
        return;
    }
    
    // Check for auto-save
    const autoSaveFound = storageManager.loadAutoSave();
    if (autoSaveFound) {
        console.log('Auto-save loaded');
        return;
    }
    
    // Show tutorial for first-time users
    const tutorialCompleted = localStorage.getItem('tutorialCompleted');
    if (!tutorialCompleted) {
        setTimeout(() => {
            if (confirm('Welcome to SOC Network Simulator! Would you like to start the tutorial?')) {
                tutorialManager.start();
            } else {
                // Load default topology
                loadDefaultTopology();
            }
        }, 1000);
    } else {
        // Load default topology for returning users
        loadDefaultTopology();
    }
}

// Setup global event handlers
function setupGlobalEventHandlers() {
    // Prevent context menu on canvas
    canvas.addEventListener('contextmenu', (e) => {
        e.preventDefault();
    });
    
    // Handle before unload
    window.addEventListener('beforeunload', (e) => {
        if (networkSimulator.devices.size > 0) {
            storageManager.autoSave();
        }
    });
    
    // Global error handler
    window.addEventListener('error', (e) => {
        console.error('Global error:', e.error);
        uiController.logMessage('error', `Error: ${e.message}`);
    });
}

// Start application loop
function startApplicationLoop() {
    // Enable auto-save
    storageManager.enableAutoSave();
    
    // Start network simulation
    networkSimulator.start();
    
    // Start packet animation
    packetSimulator.startAnimation();
    
    // Initial draw
    drawNetwork();
    
    // Animation loop
    function animate() {
        drawNetwork();
        requestAnimationFrame(animate);
    }
    animate();
    
    console.log('Application loop started');
}

// Main drawing function
window.drawNetwork = function() {
    if (!ctx || !canvas) return;
    
    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Apply transformations
    ctx.save();
    ctx.translate(uiController.panX, uiController.panY);
    ctx.scale(uiController.zoom, uiController.zoom);
    
    // Draw grid
    if (showGrid) {
        drawGrid();
    }
    
    // Draw network zones (if enabled)
    const zones = [
        { name: 'DMZ', x: 50, y: 50, width: 300, height: 200, color: 'rgba(255, 193, 7, 0.1)' },
        { name: 'Internal', x: 400, y: 50, width: 400, height: 350, color: 'rgba(25, 135, 84, 0.1)' },
        { name: 'Guest', x: 50, y: 300, width: 300, height: 150, color: 'rgba(220, 53, 69, 0.1)' },
        { name: 'Management', x: 400, y: 450, width: 200, height: 150, color: 'rgba(13, 202, 240, 0.1)' }
    ];
    
    const showZones = {
        dmz: document.getElementById('zoneDMZ')?.checked,
        internal: document.getElementById('zoneInternal')?.checked,
        guest: document.getElementById('zoneGuest')?.checked,
        management: document.getElementById('zoneManagement')?.checked
    };
    
    zones.forEach(zone => {
        const zoneKey = zone.name.toLowerCase();
        if (showZones[zoneKey]) {
            drawZone(zone);
        }
    });
    
    // Draw connections first (so devices appear on top)
    drawConnections();
    
    // Draw devices
    drawDevices();
    
    // Draw selection box (from drag-drop manager)
    if (dragDropManager.isDrawingSelection && dragDropManager.selectionBox) {
        dragDropManager.drawSelectionBox();
    }
    
    // Draw temporary connection line
    if (dragDropManager.connectionMode && dragDropManager.connectionSource) {
        dragDropManager.drawTempConnection();
    }
    
    ctx.restore();
};

// Draw grid
function drawGrid() {
    ctx.strokeStyle = document.body.getAttribute('data-theme') === 'dark' 
        ? 'rgba(255, 255, 255, 0.05)' 
        : 'rgba(0, 0, 0, 0.05)';
    ctx.lineWidth = 1;
    
    // Vertical lines
    for (let x = 0; x < canvas.width; x += gridSize) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, canvas.height);
        ctx.stroke();
    }
    
    // Horizontal lines
    for (let y = 0; y < canvas.height; y += gridSize) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(canvas.width, y);
        ctx.stroke();
    }
}

// Draw network zone
function drawZone(zone) {
    ctx.save();
    
    // Draw zone rectangle
    ctx.fillStyle = zone.color;
    ctx.fillRect(zone.x, zone.y, zone.width, zone.height);
    
    // Draw border
    ctx.strokeStyle = zone.color.replace('0.1', '0.5');
    ctx.lineWidth = 2;
    ctx.setLineDash([10, 5]);
    ctx.strokeRect(zone.x, zone.y, zone.width, zone.height);
    ctx.setLineDash([]);
    
    // Draw label
    ctx.fillStyle = document.body.getAttribute('data-theme') === 'dark' ? '#fff' : '#000';
    ctx.font = 'bold 14px Arial';
    ctx.fillText(zone.name, zone.x + 10, zone.y + 20);
    
    ctx.restore();
}

// Draw all connections
function drawConnections() {
    networkSimulator.connections.forEach(conn => {
        const source = networkSimulator.getDevice(conn.source);
        const dest = networkSimulator.getDevice(conn.target);
        
        if (!source || !dest) return;
        
        drawConnection(source, dest, conn);
    });
}

// Draw single connection
function drawConnection(source, dest, conn) {
    ctx.save();
    
    // Determine line style based on connection status
    let strokeStyle = '#6c757d';
    let lineWidth = 2;
    
    if (conn.status === 'down') {
        strokeStyle = '#dc3545';
        ctx.setLineDash([5, 5]);
    } else if (conn.utilization > 80) {
        strokeStyle = '#ffc107'; // High utilization warning
        lineWidth = 3;
    }
    
    // Draw line
    ctx.beginPath();
    ctx.moveTo(source.x, source.y);
    ctx.lineTo(dest.x, dest.y);
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
    ctx.setLineDash([]);
    
    // Draw bandwidth indicator if high utilization
    if (conn.utilization > 50) {
        const midX = (source.x + dest.x) / 2;
        const midY = (source.y + dest.y) / 2;
        
        ctx.fillStyle = '#ffc107';
        ctx.font = '10px Arial';
        ctx.fillText(`${Math.round(conn.utilization)}%`, midX + 5, midY - 5);
    }
    
    ctx.restore();
}

// Draw all devices
function drawDevices() {
    networkSimulator.devices.forEach(device => {
        drawDevice(device);
    });
}

// Draw single device
function drawDevice(device) {
    ctx.save();
    
    const deviceSize = 50;
    const halfSize = deviceSize / 2;
    
    // Draw selection highlight
    if (device.selected) {
        ctx.strokeStyle = '#0d6efd';
        ctx.lineWidth = 3;
        ctx.strokeRect(
            device.x - halfSize - 5,
            device.y - halfSize - 5,
            deviceSize + 10,
            deviceSize + 10
        );
    }
    
    // Draw device icon based on type
    const icon = getDeviceIcon(device.type);
    const color = getDeviceColor(device.type);
    
    // Draw device background
    ctx.fillStyle = document.body.getAttribute('data-theme') === 'dark' ? '#2d2d2d' : '#fff';
    ctx.fillRect(device.x - halfSize, device.y - halfSize, deviceSize, deviceSize);
    
    // Draw device border
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.strokeRect(device.x - halfSize, device.y - halfSize, deviceSize, deviceSize);
    
    // Draw icon (text-based for simplicity)
    ctx.fillStyle = color;
    ctx.font = 'bold 32px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(icon, device.x, device.y);
    
    // Draw status indicator
    const statusColors = {
        'online': '#198754',
        'offline': '#dc3545',
        'warning': '#ffc107'
    };
    
    ctx.fillStyle = statusColors[device.status] || '#6c757d';
    ctx.beginPath();
    ctx.arc(device.x + halfSize - 8, device.y - halfSize + 8, 5, 0, Math.PI * 2);
    ctx.fill();
    
    // Draw device label
    ctx.fillStyle = document.body.getAttribute('data-theme') === 'dark' ? '#e9ecef' : '#212529';
    ctx.font = 'bold 12px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(device.name, device.x, device.y + halfSize + 15);
    
    // Draw IP address if configured
    if (device.config.ipAddress) {
        ctx.font = '10px Arial';
        ctx.fillStyle = '#6c757d';
        ctx.fillText(device.config.ipAddress, device.x, device.y + halfSize + 28);
    }
    
    ctx.restore();
}

// Get device icon (emoji/symbol)
function getDeviceIcon(type) {
    const icons = {
        'router': '🔀',
        'switch': '🔲',
        'server': '💾',
        'pc': '🖥️',
        'firewall': '🔥',
        'cloud': '☁️'
    };
    return icons[type] || '❓';
}

// Get device color
function getDeviceColor(type) {
    const colors = {
        'router': '#0d6efd',
        'switch': '#198754',
        'server': '#6f42c1',
        'pc': '#0dcaf0',
        'firewall': '#dc3545',
        'cloud': '#6c757d'
    };
    return colors[type] || '#adb5bd';
}

// Load default SOC topology
window.loadDefaultTopology = function() {
    console.log('Loading default SOC topology...');
    
    // Clear existing network
    networkSimulator.devices.clear();
    networkSimulator.connections = [];
    networkSimulator.reset();
    
    // Create devices
    const devices = {
        // Edge Router
        edgeRouter: dragDropManager.createDevice('router', 200, 150),
        
        // DMZ Router
        dmzRouter: dragDropManager.createDevice('router', 200, 300),
        
        // Core Router
        coreRouter: dragDropManager.createDevice('router', 500, 150),
        
        // DMZ Switch
        dmzSwitch: dragDropManager.createDevice('switch', 350, 300),
        
        // Core Switch
        coreSwitch: dragDropManager.createDevice('switch', 650, 150),
        
        // Access Switches
        hrSwitch: dragDropManager.createDevice('switch', 500, 350),
        financeSwitch: dragDropManager.createDevice('switch', 650, 350),
        itSwitch: dragDropManager.createDevice('switch', 800, 350),
        guestSwitch: dragDropManager.createDevice('switch', 200, 500),
        
        // Servers
        webServer: dragDropManager.createDevice('server', 350, 400),
        dnsServer: dragDropManager.createDevice('server', 450, 400),
        emailServer: dragDropManager.createDevice('server', 550, 400),
        
        // PCs
        hrPC1: dragDropManager.createDevice('pc', 500, 500),
        financePC1: dragDropManager.createDevice('pc', 650, 500),
        itPC1: dragDropManager.createDevice('pc', 800, 500),
        guestPC1: dragDropManager.createDevice('pc', 200, 600),
        
        // Firewall
        firewall: dragDropManager.createDevice('firewall', 200, 50),
        
        // Cloud (Internet)
        internet: dragDropManager.createDevice('cloud', 50, 50)
    };
    
    // Configure devices
    configureDefaultDevices(devices);
    
    // Create connections
    createDefaultConnections(devices);
    
    // Configure security
    configureDefaultSecurity(devices);
    
    // Update UI
    uiController.updateDeviceDropdowns();
    uiController.updateStatistics();
    drawNetwork();
    
    uiController.logMessage('success', '✅ Default SOC topology loaded successfully!');
    console.log('Default topology loaded with', networkSimulator.devices.size, 'devices');
};

// Configure default devices
function configureDefaultDevices(devices) {
    // Edge Router
    devices.edgeRouter.config.hostname = 'Edge-Router';
    devices.edgeRouter.config.ipAddress = '203.0.113.1';
    devices.edgeRouter.config.subnetMask = '255.255.255.252';
    devices.edgeRouter.addInterface('Gi0/0', '203.0.113.1', '255.255.255.252');
    devices.edgeRouter.addInterface('Gi0/1', '203.0.113.5', '255.255.255.252');
    devices.edgeRouter.addInterface('Gi0/2', '10.10.1.1', '255.255.255.252');
    devices.edgeRouter.addRoute('0.0.0.0', '0.0.0.0', '203.0.113.2', 1, 'static'); // Default route
    devices.edgeRouter.addRoute('192.168.10.0', '255.255.255.0', '203.0.113.6', 1, 'static');
    devices.edgeRouter.addRoute('10.10.0.0', '255.255.0.0', '10.10.1.2', 1, 'static');
    
    // DMZ Router
    devices.dmzRouter.config.hostname = 'DMZ-Router';
    devices.dmzRouter.config.ipAddress = '203.0.113.6';
    devices.dmzRouter.addInterface('Gi0/0', '203.0.113.6', '255.255.255.252');
    devices.dmzRouter.addInterface('Gi0/1', '192.168.10.1', '255.255.255.0');
    devices.dmzRouter.addRoute('0.0.0.0', '0.0.0.0', '203.0.113.5', 1, 'static');
    
    // Core Router
    devices.coreRouter.config.hostname = 'Core-Router';
    devices.coreRouter.config.ipAddress = '10.10.1.2';
    devices.coreRouter.addInterface('Gi0/0', '10.10.1.2', '255.255.255.252');
    devices.coreRouter.addInterface('Gi0/1.10', '10.10.10.1', '255.255.255.0'); // VLAN 10 - HR
    devices.coreRouter.addInterface('Gi0/1.20', '10.10.20.1', '255.255.255.0'); // VLAN 20 - Finance
    devices.coreRouter.addInterface('Gi0/1.30', '10.10.30.1', '255.255.255.0'); // VLAN 30 - IT
    devices.coreRouter.addInterface('Gi0/1.50', '10.10.50.1', '255.255.255.0'); // VLAN 50 - Guest
    devices.coreRouter.addInterface('Gi0/1.99', '10.10.99.1', '255.255.255.0'); // VLAN 99 - Management
    devices.coreRouter.addRoute('0.0.0.0', '0.0.0.0', '10.10.1.1', 1, 'static');
    
    // Switches
    devices.coreSwitch.config.hostname = 'Core-Switch';
    devices.coreSwitch.addVLAN(10, 'HR-Department');
    devices.coreSwitch.addVLAN(20, 'Finance-Department');
    devices.coreSwitch.addVLAN(30, 'IT-Department');
    devices.coreSwitch.addVLAN(50, 'Guest-Network');
    devices.coreSwitch.addVLAN(99, 'Management-SOC');
    
    devices.hrSwitch.config.hostname = 'HR-Switch';
    devices.hrSwitch.addVLAN(10, 'HR-Department');
    
    devices.financeSwitch.config.hostname = 'Finance-Switch';
    devices.financeSwitch.addVLAN(20, 'Finance-Department');
    
    devices.itSwitch.config.hostname = 'IT-Switch';
    devices.itSwitch.addVLAN(30, 'IT-Department');
    
    devices.guestSwitch.config.hostname = 'Guest-Switch';
    devices.guestSwitch.addVLAN(50, 'Guest-Network');
    
    devices.dmzSwitch.config.hostname = 'DMZ-Switch';
    
    // Servers
    devices.webServer.config.hostname = 'Web-Server';
    devices.webServer.config.ipAddress = '192.168.10.10';
    devices.webServer.config.subnetMask = '255.255.255.0';
    devices.webServer.config.gateway = '192.168.10.1';
    devices.webServer.addService('HTTP', 80, 'tcp', true);
    devices.webServer.addService('HTTPS', 443, 'tcp', true);
    
    devices.dnsServer.config.hostname = 'DNS-Server';
    devices.dnsServer.config.ipAddress = '192.168.10.30';
    devices.dnsServer.config.subnetMask = '255.255.255.0';
    devices.dnsServer.config.gateway = '192.168.10.1';
    devices.dnsServer.addService('DNS', 53, 'udp', true);
    
    devices.emailServer.config.hostname = 'Email-Server';
    devices.emailServer.config.ipAddress = '192.168.10.20';
    devices.emailServer.config.subnetMask = '255.255.255.0';
    devices.emailServer.config.gateway = '192.168.10.1';
    devices.emailServer.addService('SMTP', 25, 'tcp', true);
    devices.emailServer.addService('IMAP', 143, 'tcp', true);
    
    // PCs
    devices.hrPC1.config.hostname = 'HR-PC1';
    devices.hrPC1.config.ipAddress = '10.10.10.11';
    devices.hrPC1.config.subnetMask = '255.255.255.0';
    devices.hrPC1.config.gateway = '10.10.10.1';
    
    devices.financePC1.config.hostname = 'Finance-PC1';
    devices.financePC1.config.ipAddress = '10.10.20.11';
    devices.financePC1.config.subnetMask = '255.255.255.0';
    devices.financePC1.config.gateway = '10.10.20.1';
    
    devices.itPC1.config.hostname = 'IT-PC1';
    devices.itPC1.config.ipAddress = '10.10.30.11';
    devices.itPC1.config.subnetMask = '255.255.255.0';
    devices.itPC1.config.gateway = '10.10.30.1';
    
    devices.guestPC1.config.hostname = 'Guest-PC1';
    devices.guestPC1.config.ipAddress = '10.10.50.11';
    devices.guestPC1.config.subnetMask = '255.255.255.0';
    devices.guestPC1.config.gateway = '10.10.50.1';
    
    // Firewall
    devices.firewall.config.hostname = 'Perimeter-Firewall';
    devices.firewall.config.ipAddress = '203.0.113.2';
    
    // Internet/Cloud
    devices.internet.config.hostname = 'Internet';
}

// Create default connections
function createDefaultConnections(devices) {
    // Internet to Firewall
    networkSimulator.connectDevices(devices.internet.id, devices.firewall.id, 10000);
    
    // Firewall to Edge Router
    networkSimulator.connectDevices(devices.firewall.id, devices.edgeRouter.id, 10000);
    
    // Edge Router to DMZ Router
    networkSimulator.connectDevices(devices.edgeRouter.id, devices.dmzRouter.id, 1000);
    
    // Edge Router to Core Router
    networkSimulator.connectDevices(devices.edgeRouter.id, devices.coreRouter.id, 1000);
    
    // DMZ Router to DMZ Switch
    networkSimulator.connectDevices(devices.dmzRouter.id, devices.dmzSwitch.id, 1000);
    
    // DMZ Switch to Servers
    networkSimulator.connectDevices(devices.dmzSwitch.id, devices.webServer.id, 1000);
    networkSimulator.connectDevices(devices.dmzSwitch.id, devices.dnsServer.id, 1000);
    networkSimulator.connectDevices(devices.dmzSwitch.id, devices.emailServer.id, 1000);
    
    // Core Router to Core Switch
    networkSimulator.connectDevices(devices.coreRouter.id, devices.coreSwitch.id, 1000);
    
    // Core Switch to Access Switches (Trunk links)
    networkSimulator.connectDevices(devices.coreSwitch.id, devices.hrSwitch.id, 1000);
    networkSimulator.connectDevices(devices.coreSwitch.id, devices.financeSwitch.id, 1000);
    networkSimulator.connectDevices(devices.coreSwitch.id, devices.itSwitch.id, 1000);
    networkSimulator.connectDevices(devices.coreSwitch.id, devices.guestSwitch.id, 1000);
    
    // Access Switches to PCs
    networkSimulator.connectDevices(devices.hrSwitch.id, devices.hrPC1.id, 100);
    networkSimulator.connectDevices(devices.financeSwitch.id, devices.financePC1.id, 100);
    networkSimulator.connectDevices(devices.itSwitch.id, devices.itPC1.id, 100);
    networkSimulator.connectDevices(devices.guestSwitch.id, devices.guestPC1.id, 100);
}

// Configure default security
function configureDefaultSecurity(devices) {
    // Configure ACLs on Edge Router
    const externalACL = [
        { 
            action: 'permit', 
            protocol: 'tcp', 
            sourceIP: 'any', 
            destIP: '192.168.10.10', 
            port: 80 
        },
        { 
            action: 'permit', 
            protocol: 'tcp', 
            sourceIP: 'any', 
            destIP: '192.168.10.10', 
            port: 443 
        },
        { 
            action: 'deny', 
            protocol: 'tcp', 
            sourceIP: 'any', 
            destIP: 'any', 
            port: 23 
        },
        { 
            action: 'deny', 
            protocol: 'tcp', 
            sourceIP: 'any', 
            destIP: 'any', 
            port: 139 
        },
        { 
            action: 'deny', 
            protocol: 'tcp', 
            sourceIP: 'any', 
            destIP: 'any', 
            port: 445 
        }
    ];
    
    devices.edgeRouter.addACL('EXTERNAL-IN', externalACL, 'extended');
    
    // Configure ACL on Core Router to restrict guest access
    const guestACL = [
        { 
            action: 'deny', 
            protocol: 'ip', 
            sourceIP: '10.10.50.0', 
            sourceWildcard: '0.0.0.255',
            destIP: '10.10.0.0',
            destWildcard: '0.0.255.255'
        },
        { 
            action: 'permit', 
            protocol: 'ip', 
            sourceIP: 'any', 
            destIP: 'any' 
        }
    ];
    
    devices.coreRouter.addACL('GUEST-RESTRICT', guestACL, 'extended');
    
    // Enable port security on Core Switch
    securityManager.configurePortSecurity(devices.coreSwitch.id, 2, 'restrict');
    
    // Enable NAT on Edge Router
    securityManager.configureNAT(
        devices.edgeRouter.id, 
        ['Gi0/2', 'Gi0/1'], 
        ['Gi0/0']
    );
    
    // Configure firewall zones
    if (devices.firewall instanceof Firewall) {
        devices.firewall.addZone('EXTERNAL', 0, ['eth0']);
        devices.firewall.addZone('DMZ', 50, ['eth1']);
        devices.firewall.addZone('INTERNAL', 100, ['eth2']);
        
        // Add firewall rules
        devices.firewall.addRule({
            sourceZone: 'EXTERNAL',
            destZone: 'DMZ',
            protocol: 'tcp',
            port: 80,
            action: 'allow',
            description: 'Allow HTTP to DMZ'
        });
        
        devices.firewall.addRule({
            sourceZone: 'EXTERNAL',
            destZone: 'DMZ',
            protocol: 'tcp',
            port: 443,
            action: 'allow',
            description: 'Allow HTTPS to DMZ'
        });
        
        devices.firewall.addRule({
            sourceZone: 'EXTERNAL',
            destZone: 'INTERNAL',
            protocol: 'ip',
            action: 'drop',
            description: 'Block external to internal'
        });
    }
}

// Show welcome message
function showWelcomeMessage() {
    setTimeout(() => {
        const welcomeToast = document.createElement('div');
        welcomeToast.className = 'toast align-items-center text-white bg-primary border-0';
        welcomeToast.setAttribute('role', 'alert');
        welcomeToast.innerHTML = `
            <div class="d-flex">
                <div class="toast-body">
                    <strong>Welcome to SOC Network Simulator!</strong><br>
                    Press <kbd>?</kbd> for keyboard shortcuts or go to Help → Tutorial to get started.
                </div>
                <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast"></button>
            </div>
        `;

        const container = document.getElementById('toastContainer');
        if (container) {
            container.appendChild(welcomeToast);

            const bsToast = new bootstrap.Toast(welcomeToast, { delay: 5000 });
            bsToast.show();

            welcomeToast.addEventListener('hidden.bs.toast', () => {
                welcomeToast.remove();
            });
        }
    }, 1000);
}

// Utility: Debounce function
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// Export for debugging
window.networkSimulator = networkSimulator;
window.securityManager = securityManager;
window.storageManager = storageManager;
window.tutorialManager = tutorialManager;

console.log('SOC Network Simulator - All modules loaded successfully!');