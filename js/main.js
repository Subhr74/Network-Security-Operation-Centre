// Main Application Entry Point

document.addEventListener('DOMContentLoaded', function() {
    console.log('🚀 SOC Network Simulator Initializing...');
    
    // Initialize canvas
    const canvas = document.getElementById('networkCanvas');
    const ctx = canvas.getContext('2d');
    
    // Initialize packet simulator
    packetSimulator = new PacketSimulator(canvas, networkSimulator);
    
    // Load default SOC network topology
    loadDefaultTopology();
    
    // Draw initial network
    drawNetwork();
    
    // Setup save config handler
    document.getElementById('saveConfig').addEventListener('click', () => {
        uiController.saveDeviceConfig();
    });
    
    console.log('✅ SOC Network Simulator Ready!');
    
    // Log initial message
    uiController.logMessage('success', '🛡️ SOC Network Simulator initialized');
    uiController.logMessage('info', 'Click devices to configure, use controls to send packets');
});

// Load default SOC network topology
function loadDefaultTopology() {
    console.log('Loading default SOC topology...');
    
    // Create Edge Router
    const edgeRouter = new Router('edge-router', 'Edge-Router', 300, 100);
    edgeRouter.configure({
        ipAddress: '203.0.113.1',
        subnetMask: '255.255.255.252',
        hostname: 'Edge-Router'
    });
    edgeRouter.addInterface('Gi0/0', '203.0.113.1');
    edgeRouter.addInterface('Gi0/1', '203.0.113.5');
    edgeRouter.addInterface('Gi0/2', '10.10.1.1');
    networkSimulator.addDevice(edgeRouter);
    
    // Create DMZ Router
    const dmzRouter = new Router('dmz-router', 'DMZ-Router', 150, 250);
    dmzRouter.configure({
        ipAddress: '192.168.10.1',
        subnetMask: '255.255.255.0',
        hostname: 'DMZ-Router'
    });
    dmzRouter.addInterface('Gi0/0', '203.0.113.6');
    dmzRouter.addInterface('Gi0/1', '192.168.10.1');
    dmzRouter.addRoute('10.10.0.0', '255.255.0.0', '203.0.113.5');
    networkSimulator.addDevice(dmzRouter);
    
    // Create Core Router
    const coreRouter = new Router('core-router', 'Core-Router', 450, 250);
    coreRouter.configure({
        ipAddress: '10.10.1.2',
        subnetMask: '255.255.255.252',
        hostname: 'Core-Router'
    });
    coreRouter.addInterface('Gi0/0', '10.10.1.2');
    coreRouter.addInterface('Gi0/1.10', '10.10.10.1');
    coreRouter.addInterface('Gi0/1.20', '10.10.20.1');
    coreRouter.addInterface('Gi0/1.30', '10.10.30.1');
    coreRouter.addInterface('Gi0/1.50', '10.10.50.1');
    coreRouter.addRoute('0.0.0.0', '0.0.0.0', '10.10.1.1');
    networkSimulator.addDevice(coreRouter);
    
    // Create DMZ Switch
    const dmzSwitch = new Switch('dmz-switch', 'DMZ-Switch', 150, 400);
    dmzSwitch.configure({ hostname: 'DMZ-Switch' });
    networkSimulator.addDevice(dmzSwitch);
    
    // Create Core Switch
    const coreSwitch = new Switch('core-switch', 'Core-Switch', 450, 400);
    coreSwitch.configure({ hostname: 'Core-Switch', ipAddress: '10.10.99.2' });
    coreSwitch.addVLAN(10, 'HR-Department');
    coreSwitch.addVLAN(20, 'Finance-Department');
    coreSwitch.addVLAN(30, 'IT-Department');
    coreSwitch.addVLAN(50, 'Guest-Network');
    coreSwitch.addVLAN(99, 'Management');
    networkSimulator.addDevice(coreSwitch);
    
    // Create DMZ Servers
    const webServer = new Server('web-server', 'Web-Server', 50, 550);
    webServer.configure({ ipAddress: '192.168.10.10', subnetMask: '255.255.255.0', gateway: '192.168.10.1' });
    webServer.addService('HTTP', 80, 'tcp');
    webServer.addService('HTTPS', 443, 'tcp');
    networkSimulator.addDevice(webServer);
    
    const dnsServer = new Server('dns-server', 'DNS-Server', 150, 550);
    dnsServer.configure({ ipAddress: '192.168.10.30', subnetMask: '255.255.255.0', gateway: '192.168.10.1' });
    dnsServer.addService('DNS', 53, 'udp');
    networkSimulator.addDevice(dnsServer);
    
    const emailServer = new Server('email-server', 'Email-Server', 250, 550);
    emailServer.configure({ ipAddress: '192.168.10.20', subnetMask: '255.255.255.0', gateway: '192.168.10.1' });
    emailServer.addService('SMTP', 25, 'tcp');
    networkSimulator.addDevice(emailServer);
    
    // Create Internal PCs
    const hrPC1 = new PC('hr-pc1', 'HR-PC1', 300, 550);
    hrPC1.configure({ ipAddress: '10.10.10.11', subnetMask: '255.255.255.0', gateway: '10.10.10.1' });
    networkSimulator.addDevice(hrPC1);
    
    const financePC1 = new PC('finance-pc1', 'Finance-PC1', 400, 550);
    financePC1.configure({ ipAddress: '10.10.20.11', subnetMask: '255.255.255.0', gateway: '10.10.20.1' });
    networkSimulator.addDevice(financePC1);
    
    const itPC1 = new PC('it-pc1', 'IT-PC1', 500, 550);
    itPC1.configure({ ipAddress: '10.10.30.11', subnetMask: '255.255.255.0', gateway: '10.10.30.1' });
    networkSimulator.addDevice(itPC1);
    
    const guestPC1 = new PC('guest-pc1', 'Guest-PC1', 600, 550);
    guestPC1.configure({ ipAddress: '10.10.50.11', subnetMask: '255.255.255.0', gateway: '10.10.50.1' });
    networkSimulator.addDevice(guestPC1);
    
    // Create Connections
    networkSimulator.connectDevices('edge-router', 'dmz-router');
    networkSimulator.connectDevices('edge-router', 'core-router');
    networkSimulator.connectDevices('dmz-router', 'dmz-switch');
    networkSimulator.connectDevices('core-router', 'core-switch');
    networkSimulator.connectDevices('dmz-switch', 'web-server');
    networkSimulator.connectDevices('dmz-switch', 'dns-server');
    networkSimulator.connectDevices('dmz-switch', 'email-server');
    networkSimulator.connectDevices('core-switch', 'hr-pc1');
    networkSimulator.connectDevices('core-switch', 'finance-pc1');
    networkSimulator.connectDevices('core-switch', 'it-pc1');
    networkSimulator.connectDevices('core-switch', 'guest-pc1');
    
    // Configure Security Features
    setupSecurityFeatures();
    
    console.log('✅ Default topology loaded');
}

// Setup security features
function setupSecurityFeatures() {
    // Configure ACLs on Edge Router
    const edgeRouter = networkSimulator.getDevice('edge-router');
    securityManager.createExtendedACL('edge-router', 'EXTERNAL-IN', [
        { action: 'permit', protocol: 'tcp', port: 80, sourceIP: 'any', destIP: '192.168.10.10' },
        { action: 'permit', protocol: 'tcp', port: 443, sourceIP: 'any', destIP: '192.168.10.10' },
        { action: 'deny', protocol: 'tcp', port: 23, sourceIP: 'any', destIP: 'any' },
        { action: 'deny', protocol: 'tcp', port: 135, sourceIP: 'any', destIP: 'any' }
    ]);
    
    // Configure ACLs on Core Router
    securityManager.createExtendedACL('core-router', 'GUEST-RESTRICT', [
        { action: 'permit', protocol: 'udp', port: 53, sourceIP: '10.10.50.0', destIP: 'any' },
        { action: 'permit', protocol: 'tcp', port: 80, sourceIP: '10.10.50.0', destIP: 'any' },
        { action: 'permit', protocol: 'tcp', port: 443, sourceIP: '10.10.50.0', destIP: 'any' },
        { action: 'deny', protocol: 'ip', sourceIP: '10.10.50.0', destIP: '10.10.0.0' }
    ]);
    
    // Configure Port Security on Core Switch
    securityManager.configurePortSecurity('core-switch', 2, 'restrict');
    
    // Configure NAT on Edge Router
    securityManager.configureNAT('edge-router', 'Gi0/1', 'Gi0/0');
    securityManager.configureNAT('edge-router', 'Gi0/2', 'Gi0/0');
    
    console.log('✅ Security features configured');
}

// Draw network on canvas
function drawNetwork() {
    const canvas = document.getElementById('networkCanvas');
    const ctx = canvas.getContext('2d');
    
    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Draw connections first (so they appear behind devices)
    drawConnections(ctx);
    
    // Draw devices
    drawDevices(ctx);
    
    // Add click handler for devices
    canvas.addEventListener('click', handleCanvasClick);
}

// Draw all connections
function drawConnections(ctx) {
    networkSimulator.connections.forEach(conn => {
        const source = networkSimulator.getDevice(conn.source);
        const target = networkSimulator.getDevice(conn.target);
        
        if (source && target) {
            ctx.beginPath();
            ctx.moveTo(source.x, source.y);
            ctx.lineTo(target.x, target.y);
            ctx.strokeStyle = conn.status === 'up' ? '#198754' : '#6c757d';
            ctx.lineWidth = 2;
            ctx.stroke();
        }
    });
}

// Draw all devices
function drawDevices(ctx) {
    networkSimulator.devices.forEach(device => {
        drawDevice(ctx, device);
    });
}

// Draw single device
function drawDevice(ctx, device) {
    // Device icon colors
    const colors = {
        router: '#0d6efd',
        switch: '#198754',
        server: '#6c757d',
        pc: '#ffc107',
        firewall: '#dc3545'
    };
    
    const color = colors[device.type] || '#6c757d';
    
    // Draw device shape
    ctx.fillStyle = color;
    ctx.fillRect(device.x - 25, device.y - 25, 50, 50);
    
    // Draw device border
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.strokeRect(device.x - 25, device.y - 25, 50, 50);
    
    // Draw device label
    ctx.fillStyle = '#212529';
    ctx.font = 'bold 12px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(device.name, device.x, device.y + 40);
    
    // Draw IP address
    if (device.config.ipAddress) {
        ctx.fillStyle = '#6c757d';
        ctx.font = '10px Arial';
        ctx.fillText(device.config.ipAddress, device.x, device.y + 52);
    }
}

// Handle canvas click
function handleCanvasClick(event) {
    const canvas = document.getElementById('networkCanvas');
    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    
    // Find clicked device
    networkSimulator.devices.forEach(device => {
        const distance = Math.sqrt(
            Math.pow(x - device.x, 2) + Math.pow(y - device.y, 2)
        );
        
        if (distance < 25) {
            uiController.showDeviceInfo(device);
            highlightDevice(device);
        }
    });
}

// Highlight selected device
function highlightDevice(device) {
    const canvas = document.getElementById('networkCanvas');
    const ctx = canvas.getContext('2d');
    
    // Redraw network
    drawNetwork();
    
    // Draw highlight
    ctx.strokeStyle = '#0d6efd';
    ctx.lineWidth = 4;
    ctx.strokeRect(device.x - 27, device.y - 27, 54, 54);
}