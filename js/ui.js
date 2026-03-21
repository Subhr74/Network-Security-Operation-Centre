// ============================================
// UI Controller - Complete Enhanced Version
// ============================================

class UIController {
    constructor() {
        this.selectedDevice = null;
        this.configModal = null;
        this.zoom = 1;
        this.panX = 0;
        this.panY = 0;
        this.isPanning = false;
        this.lastPanPoint = { x: 0, y: 0 };
        this.performanceUpdateInterval = null;
        
        this.initializeComponents();
        this.initializeEventListeners();
    }

    initializeComponents() {
        // Initialize Bootstrap modal
        const modalElement = document.getElementById('configModal');
        if (modalElement) {
            this.configModal = new bootstrap.Modal(modalElement);
        }
    }

    initializeEventListeners() {
        // Navigation controls
        this.setupNavigationControls();
        
        // File operations
        this.setupFileOperations();
        
        // View controls
        this.setupViewControls();
        
        // Traffic controls
        this.setupTrafficControls();
        
        // Security toggles
        this.setupSecurityToggles();
        
        // Help and tutorial
        this.setupHelpControls();
        
        // Dark mode toggle
        this.setupDarkMode();
        
        // Network events
        this.setupNetworkEventListeners();
        
        // Configuration modal
        this.setupConfigModal();
        
        // Zoom and pan
        this.setupZoomAndPan();
        
        // Log controls
        this.setupLogControls();
        
        // Statistics
        this.setupStatistics();
        
        // Quick actions
        this.setupQuickActions();
    }

    // Navigation controls
    setupNavigationControls() {
        const startBtn = document.getElementById('startSimulation');
        const stopBtn = document.getElementById('stopSimulation');
        const resetBtn = document.getElementById('resetSimulation');

        if (startBtn) {
            startBtn.addEventListener('click', () => this.startSimulation());
        }

        if (stopBtn) {
            stopBtn.addEventListener('click', () => this.stopSimulation());
        }

        if (resetBtn) {
            resetBtn.addEventListener('click', () => this.resetSimulation());
        }
    }

    // File operations
    setupFileOperations() {
        // New topology
        const newTopologyBtn = document.getElementById('newTopology');
        if (newTopologyBtn) {
            newTopologyBtn.addEventListener('click', () => {
                if (confirm('Create new topology? Unsaved changes will be lost.')) {
                    networkSimulator.devices.clear();
                    networkSimulator.connections = [];
                    networkSimulator.reset();
                    if (window.drawNetwork) window.drawNetwork();
                    this.logMessage('info', 'New topology created');
                }
            });
        }

        // Save topology
        const saveTopologyBtn = document.getElementById('saveTopology');
        if (saveTopologyBtn) {
            saveTopologyBtn.addEventListener('click', () => {
                storageManager.saveTopology();
            });
        }

        // Load topology
        const loadTopologyBtn = document.getElementById('loadTopology');
        if (loadTopologyBtn) {
            loadTopologyBtn.addEventListener('click', () => {
                storageManager.showTopologyManager();
            });
        }

        // Export configuration
        const exportConfigBtn = document.getElementById('exportConfig');
        if (exportConfigBtn) {
            exportConfigBtn.addEventListener('click', () => {
                storageManager.exportToFile();
            });
        }

        // Import configuration
        const importConfigBtn = document.getElementById('importConfig');
        if (importConfigBtn) {
            importConfigBtn.addEventListener('click', () => {
                const fileInput = document.getElementById('fileInput');
                fileInput.click();
            });
        }

        // File input handler
        const fileInput = document.getElementById('fileInput');
        if (fileInput) {
            fileInput.addEventListener('change', (e) => {
                const file = e.target.files[0];
                if (file) {
                    storageManager.importFromFile(file);
                    fileInput.value = ''; // Reset input
                }
            });
        }

        // Share network
        const shareNetworkBtn = document.getElementById('shareNetwork');
        if (shareNetworkBtn) {
            shareNetworkBtn.addEventListener('click', () => {
                this.showShareModal();
            });
        }

        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            // Ctrl+S - Save
            if ((e.ctrlKey || e.metaKey) && e.key === 's') {
                e.preventDefault();
                storageManager.saveTopology();
            }
            
            // Ctrl+O - Open
            if ((e.ctrlKey || e.metaKey) && e.key === 'o') {
                e.preventDefault();
                storageManager.showTopologyManager();
            }
            
            // Ctrl+N - New
            if ((e.ctrlKey || e.metaKey) && e.key === 'n') {
                e.preventDefault();
                document.getElementById('newTopology')?.click();
            }
            
            // Space - Start/Stop
            if (e.key === ' ' && e.target.tagName !== 'INPUT' && e.target.tagName !== 'TEXTAREA') {
                e.preventDefault();
                if (networkSimulator.running) {
                    this.stopSimulation();
                } else {
                    this.startSimulation();
                }
            }
            
            // ? - Show shortcuts
            if (e.key === '?') {
                this.showKeyboardShortcuts();
            }
        });
    }

    // View controls
    setupViewControls() {
        // Toggle panels
        const toggleLeftBtn = document.getElementById('toggleLeftPanel');
        const toggleRightBtn = document.getElementById('toggleRightPanel');

        if (toggleLeftBtn) {
            toggleLeftBtn.addEventListener('click', () => {
                document.querySelector('.left-panel')?.classList.toggle('hidden');
            });
        }

        if (toggleRightBtn) {
            toggleRightBtn.addEventListener('click', () => {
                document.querySelector('.right-panel')?.classList.toggle('hidden');
            });
        }

        // Fullscreen
        const fullscreenBtn = document.getElementById('fullscreen');
        if (fullscreenBtn) {
            fullscreenBtn.addEventListener('click', () => {
                if (!document.fullscreenElement) {
                    document.documentElement.requestFullscreen();
                } else {
                    document.exitFullscreen();
                }
            });
        }
    }

    // Traffic controls
    setupTrafficControls() {
        const sendPacketBtn = document.getElementById('sendPacket');
        const simulateAttackBtn = document.getElementById('simulateAttack');
        const tracerouteBtn = document.getElementById('traceroute');

        if (sendPacketBtn) {
            sendPacketBtn.addEventListener('click', () => this.sendTestPacket());
        }

        if (simulateAttackBtn) {
            simulateAttackBtn.addEventListener('click', () => this.showAttackMenu());
        }

        if (tracerouteBtn) {
            tracerouteBtn.addEventListener('click', () => this.runTraceroute());
        }

        // Update dropdowns when devices change
        this.updateDeviceDropdowns();
    }

    // Security toggles
    setupSecurityToggles() {
        const toggles = [
            { id: 'enableACL', prop: 'aclEnabled' },
            { id: 'enablePortSec', prop: 'portSecurityEnabled' },
            { id: 'enableDHCPSnoop', prop: 'dhcpSnoopingEnabled' },
            { id: 'enableNAT', prop: 'natEnabled' },
            { id: 'enableIDS', prop: 'idsEnabled' }
        ];

        toggles.forEach(({ id, prop }) => {
            const element = document.getElementById(id);
            if (element) {
                element.addEventListener('change', (e) => {
                    securityManager[prop] = e.target.checked;
                    this.logMessage('info', 
                        `${prop.replace('Enabled', '')} ${e.target.checked ? 'enabled' : 'disabled'}`
                    );
                });
            }
        });
    }

    // Help controls
    setupHelpControls() {
        const startTutorialBtn = document.getElementById('startTutorial');
        const keyboardShortcutsBtn = document.getElementById('keyboardShortcuts');
        const aboutBtn = document.getElementById('about');

        if (startTutorialBtn) {
            startTutorialBtn.addEventListener('click', () => {
                tutorialManager.start();
            });
        }

        if (keyboardShortcutsBtn) {
            keyboardShortcutsBtn.addEventListener('click', () => {
                this.showKeyboardShortcuts();
            });
        }

        if (aboutBtn) {
            aboutBtn.addEventListener('click', () => {
                this.showAbout();
            });
        }
    }

    // Dark mode
    setupDarkMode() {
        const darkModeToggle = document.getElementById('darkModeToggle');
        
        // Load saved preference
        const savedTheme = localStorage.getItem('theme') || 'light';
        document.body.setAttribute('data-theme', savedTheme);
        
        if (darkModeToggle) {
            darkModeToggle.addEventListener('click', () => {
                const currentTheme = document.body.getAttribute('data-theme');
                const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
                
                document.body.setAttribute('data-theme', newTheme);
                localStorage.setItem('theme', newTheme);
                
                // Update icon
                const icon = darkModeToggle.querySelector('i');
                if (icon) {
                    icon.className = newTheme === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
                }
                
                // Redraw canvas with new theme
                if (window.drawNetwork) {
                    window.drawNetwork();
                }
            });
        }
    }

    // Network event listeners
    setupNetworkEventListeners() {
        window.addEventListener('networkEvent', (e) => {
            this.handleNetworkEvent(e.detail);
        });

        window.addEventListener('statisticsUpdate', (e) => {
            this.updateStatisticsDisplay(e.detail);
        });
    }

    // Configuration modal
    setupConfigModal() {
        const saveConfigBtn = document.getElementById('saveConfig');
        
        if (saveConfigBtn) {
            saveConfigBtn.addEventListener('click', () => {
                this.saveDeviceConfig();
            });
        }
    }

    // Zoom and pan
    setupZoomAndPan() {
        const zoomInBtn = document.getElementById('zoomInBtn');
        const zoomOutBtn = document.getElementById('zoomOutBtn');
        const resetZoomBtn = document.getElementById('resetZoomBtn');
        const canvas = document.getElementById('networkCanvas');

        if (zoomInBtn) {
            zoomInBtn.addEventListener('click', () => this.zoomIn());
        }

        if (zoomOutBtn) {
            zoomOutBtn.addEventListener('click', () => this.zoomOut());
        }

        if (resetZoomBtn) {
            resetZoomBtn.addEventListener('click', () => this.resetZoom());
        }

        // Mouse wheel zoom
        if (canvas) {
            canvas.addEventListener('wheel', (e) => {
                e.preventDefault();
                
                if (e.deltaY < 0) {
                    this.zoomIn();
                } else {
                    this.zoomOut();
                }
            });

            // Pan with middle mouse button
            canvas.addEventListener('mousedown', (e) => {
                if (e.button === 1) { // Middle button
                    this.isPanning = true;
                    this.lastPanPoint = { x: e.clientX, y: e.clientY };
                    e.preventDefault();
                }
            });

            canvas.addEventListener('mousemove', (e) => {
                if (this.isPanning) {
                    const dx = e.clientX - this.lastPanPoint.x;
                    const dy = e.clientY - this.lastPanPoint.y;
                    
                    this.panX += dx;
                    this.panY += dy;
                    
                    this.lastPanPoint = { x: e.clientX, y: e.clientY };
                    
                    if (window.drawNetwork) {
                        window.drawNetwork();
                    }
                }
            });

            canvas.addEventListener('mouseup', (e) => {
                if (e.button === 1) {
                    this.isPanning = false;
                }
            });
        }
    }

    // Log controls
    setupLogControls() {
        const clearLogsBtn = document.getElementById('clearLogs');
        const exportLogsBtn = document.getElementById('exportLogs');
        const logFilter = document.getElementById('logFilter');

        if (clearLogsBtn) {
            clearLogsBtn.addEventListener('click', () => {
                this.clearLog();
            });
        }

        if (exportLogsBtn) {
            exportLogsBtn.addEventListener('click', () => {
                storageManager.exportLogs();
            });
        }

        if (logFilter) {
            logFilter.addEventListener('change', (e) => {
                this.filterLogs(e.target.value);
            });
        }
    }

    // Statistics
    setupStatistics() {
        const generateReportBtn = document.getElementById('generateReport');

        if (generateReportBtn) {
            generateReportBtn.addEventListener('click', () => {
                this.generateSecurityReport();
            });
        }

        // Start periodic statistics update
        this.performanceUpdateInterval = setInterval(() => {
            this.updatePerformanceMetrics();
        }, 2000);
    }

    // Quick actions
    setupQuickActions() {
        const loadDefaultBtn = document.getElementById('loadDefaultTopology');
        const clearCanvasBtn = document.getElementById('clearCanvas');
        const autoArrangeBtn = document.getElementById('autoArrange');

        if (loadDefaultBtn) {
            loadDefaultBtn.addEventListener('click', () => {
                if (window.loadDefaultTopology) {
                    window.loadDefaultTopology();
                }
            });
        }

        if (clearCanvasBtn) {
            clearCanvasBtn.addEventListener('click', () => {
                if (confirm('Clear all devices and connections?')) {
                    networkSimulator.devices.clear();
                    networkSimulator.connections = [];
                    networkSimulator.reset();
                    if (window.drawNetwork) window.drawNetwork();
                }
            });
        }

        if (autoArrangeBtn) {
            autoArrangeBtn.addEventListener('click', () => {
                if (dragDropManager) {
                    dragDropManager.autoArrangeDevices();
                }
            });
        }
    }

    // Simulation control
    startSimulation() {
        networkSimulator.start();
        if (packetSimulator) {
            packetSimulator.startAnimation();
        }
        this.updateStatistics();
        this.logMessage('success', '✅ Simulation started');
    }

    stopSimulation() {
        networkSimulator.stop();
        this.logMessage('warning', '⏸ Simulation paused');
    }

    resetSimulation() {
        if (confirm('Reset simulation? This will clear all statistics.')) {
            networkSimulator.reset();
            this.clearLog();
            this.updateStatistics();
            this.logMessage('info', '🔄 Simulation reset');
        }
    }

    // Send test packet
    sendTestPacket() {
        const sourceSelect = document.getElementById('trafficSource');
        const destSelect = document.getElementById('trafficDest');
        const protocolSelect = document.getElementById('trafficProtocol');
        const countInput = document.getElementById('packetCount');

        if (!sourceSelect || !destSelect || !protocolSelect) {
            this.logMessage('error', 'Traffic controls not initialized');
            return;
        }

        const source = sourceSelect.value;
        const dest = destSelect.value;
        const protocol = protocolSelect.value;
        const count = parseInt(countInput?.value || '1');

        if (!source || !dest) {
            this.logMessage('error', 'Please select source and destination');
            return;
        }

        const portMap = {
            'http': 80,
            'https': 443,
            'ssh': 22,
            'telnet': 23,
            'ftp': 21,
            'dns': 53,
            'icmp': 0,
            'smtp': 25
        };

        const port = portMap[protocol] || 0;

        this.logMessage('info', `Sending ${count} ${protocol.toUpperCase()} packet(s) from ${source} to ${dest}`);

        if (packetSimulator) {
            packetSimulator.sendAnimatedPacket(source, dest, protocol, port, count);
        }

        setTimeout(() => {
            this.updateStatistics();
        }, count * 500 + 1000);
    }

    // Show attack menu
    showAttackMenu() {
        const attacks = securityManager.attackPatterns;

        const modal = document.createElement('div');
        modal.className = 'modal fade';
        modal.innerHTML = `
            <div class="modal-dialog">
                <div class="modal-content">
                    <div class="modal-header bg-danger text-white">
                        <h5 class="modal-title">
                            <i class="fas fa-bug"></i> Simulate Security Attack
                        </h5>
                        <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>
                    </div>
                    <div class="modal-body">
                        <p class="text-muted">Select an attack to test your network's security defenses:</p>
                        <div class="attack-list">
                            ${attacks.map(attack => `
                                <button class="btn btn-outline-danger w-100 mb-2 text-start attack-btn" 
                                        data-attack="${attack.id}">
                                    <div class="d-flex justify-content-between align-items-center">
                                        <div>
                                            <strong>${attack.name}</strong>
                                            <br>
                                            <small class="text-muted">${attack.description}</small>
                                        </div>
                                        <span class="badge bg-${attack.severity === 'critical' ? 'danger' : 
                                                                 attack.severity === 'high' ? 'warning' : 
                                                                 'secondary'}">
                                            ${attack.severity}
                                        </span>
                                    </div>
                                </button>
                            `).join('')}
                        </div>
                    </div>
                </div>
            </div>
        `;

        document.body.appendChild(modal);

        const bsModal = new bootstrap.Modal(modal);
        bsModal.show();

        // Attack button handlers
        modal.querySelectorAll('.attack-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const attackId = btn.getAttribute('data-attack');
                bsModal.hide();
                this.launchAttack(attackId);
            });
        });

        modal.addEventListener('hidden.bs.modal', () => {
            modal.remove();
        });
    }

    launchAttack(attackType) {
        this.logMessage('warning', `⚠️ Launching ${attackType} attack...`);
        securityManager.simulateAttack(attackType);
        
        setTimeout(() => {
            this.updateStatistics();
        }, 3000);
    }

    // Traceroute
    async runTraceroute() {
        const sourceSelect = document.getElementById('trafficSource');
        const destSelect = document.getElementById('trafficDest');

        if (!sourceSelect || !destSelect) return;

        const source = sourceSelect.value;
        const dest = destSelect.value;

        if (!source || !dest) {
            this.logMessage('error', 'Please select source and destination');
            return;
        }

        this.logMessage('info', `Running traceroute from ${source} to ${dest}...`);

        if (packetSimulator) {
            await packetSimulator.visualizeTraceroute(source, dest);
        }
    }

    // Network event handler
    handleNetworkEvent(event) {
        this.logMessage(event.type, event.message);
        
        if (event.type === 'blocked' || event.type === 'error') {
            this.incrementEventCount();
        }
    }

    // Log message
    logMessage(type, message) {
        const logContainer = document.getElementById('securityLog');
        if (!logContainer) return;

        const timestamp = new Date().toLocaleTimeString();
        
        const logEntry = document.createElement('div');
        logEntry.className = `log-entry log-${type}`;
        logEntry.innerHTML = `
            <span class="timestamp">[${timestamp}]</span>
            <span class="message">${message}</span>
        `;
        
        logContainer.appendChild(logEntry);
        
        // Auto-scroll to bottom
        logContainer.scrollTop = logContainer.scrollHeight;
        
        // Keep only last 100 entries
        while (logContainer.children.length > 100) {
            logContainer.removeChild(logContainer.firstChild);
        }
    }

    clearLog() {
        const logContainer = document.getElementById('securityLog');
        if (logContainer) {
            logContainer.innerHTML = '';
        }
        
        const eventCount = document.getElementById('eventCount');
        if (eventCount) {
            eventCount.textContent = '0';
        }
    }

    filterLogs(filter) {
        const logContainer = document.getElementById('securityLog');
        if (!logContainer) return;

        const entries = logContainer.querySelectorAll('.log-entry');
        
        entries.forEach(entry => {
            if (filter === 'all') {
                entry.style.display = '';
            } else {
                entry.style.display = entry.classList.contains(`log-${filter}`) ? '' : 'none';
            }
        });
    }

    incrementEventCount() {
        const badge = document.getElementById('eventCount');
        if (badge) {
            const currentCount = parseInt(badge.textContent);
            badge.textContent = currentCount + 1;
        }
    }

    // Update statistics display
    updateStatistics() {
        const stats = networkSimulator.getStatistics();
        this.updateStatisticsDisplay(stats);
    }

    updateStatisticsDisplay(stats) {
        const elements = {
            'packetsSent': stats.packetsSent,
            'packetsReceived': stats.packetsReceived,
            'packetsDropped': stats.packetsDropped,
            'packetsBlocked': stats.packetsBlocked,
            'aclHits': stats.aclHits,
            'portViolations': stats.portViolations,
            'attacksDetected': stats.attacksDetected,
            'attacksBlocked': stats.attacksBlocked,
            'totalDevices': stats.totalDevices,
            'activeDevices': stats.activeDevices,
            'totalConnections': stats.totalConnections,
            'totalBandwidth': `${Math.round(stats.totalBandwidth)} Mbps`
        };

        Object.entries(elements).forEach(([id, value]) => {
            const element = document.getElementById(id);
            if (element) {
                element.textContent = value;
            }
        });
    }

    // Update performance metrics
    updatePerformanceMetrics() {
        const cpuUsage = Math.random() * 100;
        const memUsage = Math.random() * 100;
        const bwUsage = Math.random() * 100;

        const updateProgressBar = (id, value) => {
            const element = document.getElementById(id);
            if (element) {
                element.style.width = `${value}%`;
                element.textContent = `${Math.round(value)}%`;
                
                // Update color based on usage
                element.className = 'progress-bar';
                if (value > 80) {
                    element.classList.add('bg-danger');
                } else if (value > 60) {
                    element.classList.add('bg-warning');
                } else {
                    element.classList.add('bg-success');
                }
            }
        };

        updateProgressBar('cpuUsage', cpuUsage);
        updateProgressBar('memUsage', memUsage);
        updateProgressBar('bwUsage', bwUsage);
    }

    // Update device dropdown updates
updateDeviceDropdowns() {
    const sourceSelect = document.getElementById('trafficSource');
    const destSelect = document.getElementById('trafficDest');

    if (!sourceSelect || !destSelect) {
        console.warn('Traffic dropdowns not found');
        return;
    }

    const devices = Array.from(networkSimulator.devices.values());
    
    console.log('Updating dropdowns with', devices.length, 'devices');
    
    const createOptions = () => {
        let html = '<option value="">-- Select Device --</option>';
        
        devices.forEach(device => {
            const ipDisplay = device.config.ipAddress || 'No IP';
            html += `<option value="${device.id}">${device.name} (${ipDisplay})</option>`;
        });
        
        return html;
    };

    sourceSelect.innerHTML = createOptions();
    destSelect.innerHTML = createOptions();
    
    console.log('Dropdowns updated');
}

    // Show device info
    showDeviceInfo(device) {
        this.selectedDevice = device;
        
        const infoPanel = document.getElementById('deviceInfo');
        if (!infoPanel) return;

        let services = '';
        if (device instanceof Server && device.services.length > 0) {
            services = `
                <p><strong>Services:</strong></p>
                <ul class="list-unstyled">
                    ${device.services.map(s => `
                        <li>
                            <i class="fas fa-${s.running ? 'check-circle text-success' : 'times-circle text-danger'}"></i>
                            ${s.name} (${s.port}/${s.protocol})
                        </li>
                    `).join('')}
                </ul>
            `;
        }

        let interfaces = '';
        if (device.interfaces.length > 0) {
            interfaces = `
                <p><strong>Interfaces:</strong></p>
                <ul class="list-unstyled">
                    ${device.interfaces.map(i => `
                        <li>
                            <i class="fas fa-ethernet"></i>
                            ${i.name}: ${i.ipAddress}
                        </li>
                    `).join('')}
                </ul>
            `;
        }

        infoPanel.innerHTML = `
            <div class="d-flex justify-content-between align-items-start mb-2">
                <h6 class="mb-0">
                    <i class="fas fa-${this.getDeviceIcon(device.type)}"></i>
                    ${device.name}
                </h6>
                <span class="badge bg-${device.status === 'online' ? 'success' : 'danger'}">
                    ${device.status}
                </span>
            </div>
            <hr>
            <p><strong>Type:</strong> ${device.type}</p>
            <p><strong>Hostname:</strong> ${device.config.hostname}</p>
            <p><strong>IP Address:</strong> ${device.config.ipAddress || 'Not configured'}</p>
            <p><strong>Subnet Mask:</strong> ${device.config.subnetMask || 'Not configured'}</p>
            <p><strong>Gateway:</strong> ${device.config.gateway || 'Not configured'}</p>
            ${services}
            ${interfaces}
            <button class="btn btn-sm btn-primary w-100 mt-2" onclick="uiController.openConfigModal()">
                <i class="fas fa-cog"></i> Configure
            </button>
        `;
    }

    getDeviceIcon(type) {
        const icons = {
            'router': 'server',
            'switch': 'network-wired',
            'server': 'database',
            'pc': 'desktop',
            'firewall': 'fire',
            'cloud': 'cloud'
        };
        return icons[type] || 'question';
    }

    // Open configuration modal
    openConfigModal() {
        if (!this.selectedDevice || !this.configModal) return;

        document.getElementById('modalTitle').textContent = 
            `Configure ${this.selectedDevice.name}`;

        this.populateBasicConfig();
        this.populateInterfaceConfig();
        this.populateSecurityConfig();
        this.populateRoutingConfig();
        this.populateCLIConfig();

        this.configModal.show();
    }

    // Populate configuration tabs
    populateBasicConfig() {
        const device = this.selectedDevice;
        const container = document.getElementById('basicConfig');
        
        container.innerHTML = `
            <div class="mb-3">
                <label class="form-label">Hostname</label>
                <input type="text" class="form-control" id="cfgHostname" 
                       value="${device.config.hostname}">
            </div>
            <div class="mb-3">
                <label class="form-label">IP Address</label>
                <input type="text" class="form-control" id="cfgIPAddress" 
                       value="${device.config.ipAddress || ''}" 
                       placeholder="192.168.1.1">
            </div>
            <div class="mb-3">
                <label class="form-label">Subnet Mask</label>
                <input type="text" class="form-control" id="cfgSubnetMask" 
                       value="${device.config.subnetMask || ''}" 
                       placeholder="255.255.255.0">
            </div>
            <div class="mb-3">
                <label class="form-label">Default Gateway</label>
                <input type="text" class="form-control" id="cfgGateway" 
                       value="${device.config.gateway || ''}" 
                       placeholder="192.168.1.254">
            </div>
            <div class="mb-3">
                <label class="form-label">Description</label>
                <textarea class="form-control" id="cfgDescription" rows="2"
                          placeholder="Device description...">${device.config.description || ''}</textarea>
            </div>
        `;
    }

    populateInterfaceConfig() {
        const device = this.selectedDevice;
        const container = document.getElementById('interfaceConfig');
        
        if (device.interfaces.length > 0) {
            container.innerHTML = `
                <div class="table-responsive">
                    <table class="table table-sm">
                        <thead>
                            <tr>
                                <th>Interface</th>
                                <th>IP Address</th>
                                <th>Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${device.interfaces.map(iface => `
                                <tr>
                                    <td>${iface.name}</td>
                                    <td>${iface.ipAddress}</td>
                                    <td>
                                        <span class="badge bg-${iface.status === 'up' ? 'success' : 'danger'}">
                                            ${iface.status}
                                        </span>
                                    </td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            `;
        } else {
            container.innerHTML = '<p class="text-muted">No interfaces configured</p>';
        }
    }

    populateSecurityConfig() {
        const device = this.selectedDevice;
        const container = document.getElementById('securityConfig');
        
        let content = '';

        if (device instanceof Router) {
            content = `
                <h6>Access Control Lists</h6>
                <p>${device.acls.length} ACL(s) configured</p>
                <hr>
                <h6>NAT Configuration</h6>
                <div class="form-check form-switch">
                    <input class="form-check-input" type="checkbox" 
                           id="cfgNATEnabled" ${device.nat.enabled ? 'checked' : ''}>
                    <label class="form-check-label" for="cfgNATEnabled">
                        Enable NAT
                    </label>
                </div>
            `;
        } else if (device instanceof Switch) {
            content = `
                <h6>Port Security</h6>
                <div class="form-check form-switch mb-2">
                    <input class="form-check-input" type="checkbox" 
                           id="cfgPortSecEnabled" ${device.portSecurity.enabled ? 'checked' : ''}>
                    <label class="form-check-label" for="cfgPortSecEnabled">
                        Enable Port Security
                    </label>
                </div>
                <div class="mb-3">
                    <label class="form-label">Maximum MAC Addresses</label>
                    <input type="number" class="form-control" id="cfgMaxMAC" 
                           value="${device.portSecurity.maxMac}" min="1" max="10">
                </div>
                <hr>
                <h6>VLANs</h6>
                <p>${device.vlans.length} VLAN(s) configured</p>
            `;
        } else if (device instanceof Firewall) {
            content = `
                <h6>Firewall Rules</h6>
                <p>${device.rules.length} rule(s) configured</p>
                <hr>
                <h6>Intrusion Prevention</h6>
                <div class="form-check form-switch">
                    <input class="form-check-input" type="checkbox" 
                           id="cfgIPSEnabled" ${device.ips.enabled ? 'checked' : ''}>
                    <label class="form-check-label" for="cfgIPSEnabled">
                        Enable IPS
                    </label>
                </div>
            `;
        } else {
            content = '<p class="text-muted">No security settings for this device type</p>';
        }

        container.innerHTML = content;
    }

    populateRoutingConfig() {
        const device = this.selectedDevice;
        const container = document.getElementById('routingConfig');
        
        if (device instanceof Router && device.routingTable.length > 0) {
            container.innerHTML = `
                <div class="table-responsive">
                    <table class="table table-sm">
                        <thead>
                            <tr>
                                <th>Network</th>
                                <th>Mask</th>
                                <th>Next Hop</th>
                                <th>Type</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${device.routingTable.map(route => `
                                <tr>
                                    <td>${route.network}</td>
                                    <td>${route.mask}</td>
                                    <td>${route.nextHop}</td>
                                    <td><span class="badge bg-secondary">${route.type}</span></td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            `;
        } else {
            container.innerHTML = '<p class="text-muted">No routing information available</p>';
        }
    }

    populateCLIConfig() {
        const device = this.selectedDevice;
        const container = document.getElementById('cliConfig');
        
        const cliConfig = this.generateCLIConfig(device);
        
        container.innerHTML = `
            <p class="text-muted">Generated Configuration:</p>
            <textarea class="form-control" rows="15" readonly 
                      style="font-family: monospace; font-size: 12px;">${cliConfig}</textarea>
            <button class="btn btn-sm btn-primary mt-2" onclick="uiController.copyCLIConfig()">
                <i class="fas fa-copy"></i> Copy to Clipboard
            </button>
        `;
    }

    generateCLIConfig(device) {
        let config = `! Configuration for ${device.name}\n`;
        config += `hostname ${device.config.hostname}\n`;
        config += `!\n`;
        
        if (device instanceof Router) {
            config += `! Interface Configuration\n`;
            device.interfaces.forEach(iface => {
                config += `interface ${iface.name}\n`;
                config += ` ip address ${iface.ipAddress} ${iface.subnetMask}\n`;
                config += ` no shutdown\n`;
                config += `!\n`;
            });
            
            if (device.acls.length > 0) {
                config += `! Access Control Lists\n`;
                device.acls.forEach(acl => {
                    config += `ip access-list extended ${acl.name}\n`;
                    acl.rules.forEach((rule, index) => {
                        config += ` ${index + 10} ${rule.action} ${rule.protocol || 'ip'} ${rule.sourceIP || 'any'} ${rule.destIP || 'any'}\n`;
                    });
                    config += `!\n`;
                });
            }
            
            if (device.routingTable.length > 0) {
                config += `! Routing\n`;
                device.routingTable.forEach(route => {
                    config += `ip route ${route.network} ${route.mask} ${route.nextHop}\n`;
                });
                config += `!\n`;
            }
        } else if (device instanceof Switch) {
            if (device.vlans.length > 0) {
                config += `! VLAN Configuration\n`;
                device.vlans.forEach(vlan => {
                    config += `vlan ${vlan.id}\n`;
                    config += ` name ${vlan.name}\n`;
                });
                config += `!\n`;
            }
            
            if (device.portSecurity.enabled) {
                config += `! Port Security\n`;
                config += `switchport port-security\n`;
                config += `switchport port-security maximum ${device.portSecurity.maxMac}\n`;
                config += `switchport port-security violation ${device.portSecurity.violation}\n`;
                config += `!\n`;
            }
        }
        
        config += `end`;
        
        return config;
    }

    copyCLIConfig() {
        const textarea = document.querySelector('#cliConfig textarea');
        if (textarea) {
            textarea.select();
            document.execCommand('copy');
            this.logMessage('success', 'Configuration copied to clipboard');
        }
    }

    saveDeviceConfig() {
        if (!this.selectedDevice) return;

        // Save basic config
        this.selectedDevice.config.hostname = document.getElementById('cfgHostname')?.value || '';
        this.selectedDevice.config.ipAddress = document.getElementById('cfgIPAddress')?.value || '';
        this.selectedDevice.config.subnetMask = document.getElementById('cfgSubnetMask')?.value || '';
        this.selectedDevice.config.gateway = document.getElementById('cfgGateway')?.value || '';
        this.selectedDevice.config.description = document.getElementById('cfgDescription')?.value || '';

        // Save type-specific config
        if (this.selectedDevice instanceof Switch) {
            const portSecEnabled = document.getElementById('cfgPortSecEnabled');
            const maxMac = document.getElementById('cfgMaxMAC');
            
            if (portSecEnabled) {
                this.selectedDevice.portSecurity.enabled = portSecEnabled.checked;
            }
            if (maxMac) {
                this.selectedDevice.portSecurity.maxMac = parseInt(maxMac.value);
            }
        }

        if (this.selectedDevice instanceof Router) {
            const natEnabled = document.getElementById('cfgNATEnabled');
            if (natEnabled) {
                this.selectedDevice.nat.enabled = natEnabled.checked;
            }
        }

        if (this.selectedDevice instanceof Firewall) {
            const ipsEnabled = document.getElementById('cfgIPSEnabled');
            if (ipsEnabled) {
                this.selectedDevice.ips.enabled = ipsEnabled.checked;
            }
        }

        this.configModal.hide();
        this.logMessage('success', `Configuration saved for ${this.selectedDevice.name}`);
        this.showDeviceInfo(this.selectedDevice);
        
        if (window.drawNetwork) {
            window.drawNetwork();
        }
    }

    // Zoom controls
    zoomIn() {
        this.zoom = Math.min(this.zoom * 1.2, 3);
        this.updateZoom();
    }

    zoomOut() {
        this.zoom = Math.max(this.zoom / 1.2, 0.5);
        this.updateZoom();
    }

    resetZoom() {
        this.zoom = 1;
        this.panX = 0;
        this.panY = 0;
        this.updateZoom();
    }

    updateZoom() {
        const zoomLevel = document.getElementById('zoomLevel');
        if (zoomLevel) {
            zoomLevel.textContent = `${Math.round(this.zoom * 100)}%`;
        }

        if (packetSimulator) {
            packetSimulator.setTransform(this.zoom, this.panX, this.panY);
        }

        if (window.drawNetwork) {
            window.drawNetwork();
        }
    }

    // Share modal
    showShareModal() {
        const shareURL = storageManager.generateShareURL();
        
        const modal = document.getElementById('shareModal');
        if (modal) {
            const urlInput = document.getElementById('shareURL');
            if (urlInput) {
                urlInput.value = shareURL;
            }

            const bsModal = new bootstrap.Modal(modal);
            bsModal.show();

            // Copy URL button
            const copyBtn = document.getElementById('copyShareURL');
            if (copyBtn) {
                copyBtn.addEventListener('click', () => {
                    urlInput.select();
                    document.execCommand('copy');
                    this.logMessage('success', 'Share URL copied to clipboard');
                });
            }

            // Generate QR code
            const qrContainer = document.getElementById('qrCode');
            if (qrContainer && typeof QRCode !== 'undefined') {
                qrContainer.innerHTML = '';
                new QRCode(qrContainer, {
                    text: shareURL,
                    width: 200,
                    height: 200
                });
            }
        }
    }

    // Keyboard shortcuts modal
    showKeyboardShortcuts() {
        const modal = document.getElementById('shortcutsModal');
        if (modal) {
            const bsModal = new bootstrap.Modal(modal);
            bsModal.show();
        }
    }

    // About modal
    showAbout() {
        const modal = document.createElement('div');
        modal.className = 'modal fade';
        modal.innerHTML = `
            <div class="modal-dialog">
                <div class="modal-content">
                    <div class="modal-header">
                        <h5 class="modal-title">
                            <i class="fas fa-info-circle"></i> About SOC Network Simulator
                        </h5>
                        <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                    </div>
                    <div class="modal-body">
                        <div class="text-center mb-3">
                            <i class="fas fa-shield-alt fa-5x text-primary"></i>
                        </div>
                        <h4 class="text-center">SOC Network Security Simulator</h4>
                        <p class="text-center text-muted">Version 2.0 - Professional Edition</p>
                        <hr>
                        <p>An interactive network security simulation tool for learning and demonstrating SOC concepts.</p>
                        <h6>Features:</h6>
                        <ul>
                            <li>Drag-and-drop network design</li>
                            <li>Real-time packet simulation</li>
                            <li>Security attack demonstrations</li>
                            <li>ACL, Port Security, DHCP Snooping</li>
                            <li>Network monitoring and logging</li>
                            <li>Save/Load network topologies</li>
                            <li>Share networks via URL</li>
                            <li>Dark mode support</li>
                        </ul>
                        <hr>
                        <p class="text-center text-muted mb-0">
                            Built with ❤️ for network security education
                        </p>
                    </div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Close</button>
                    </div>
                </div>
            </div>
        `;

        document.body.appendChild(modal);

        const bsModal = new bootstrap.Modal(modal);
        bsModal.show();

        modal.addEventListener('hidden.bs.modal', () => {
            modal.remove();
        });
    }

    // Generate security report
    generateSecurityReport() {
        const report = securityManager.generateSecurityReport();
        
        const modal = document.createElement('div');
        modal.className = 'modal fade';
        modal.innerHTML = `
            <div class="modal-dialog modal-xl">
                <div class="modal-content">
                    <div class="modal-header bg-primary text-white">
                        <h5 class="modal-title">
                            <i class="fas fa-file-alt"></i> Security Report
                        </h5>
                        <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>
                    </div>
                    <div class="modal-body">
                        <div class="row mb-4">
                            <div class="col-md-3">
                                <div class="card">
                                    <div class="card-body text-center">
                                        <h6>Security Score</h6>
                                        <h2>${report.networkAnalysis.securityScore}/100</h2>
                                    </div>
                                </div>
                            </div>
                            <div class="col-md-3">
                                <div class="card">
                                    <div class="card-body text-center">
                                        <h6>Threat Level</h6>
                                        <h2 style="color: ${report.threatLevel.color}">
                                            ${report.threatLevel.level}
                                        </h2>
                                    </div>
                                </div>
                            </div>
                            <div class="col-md-3">
                                <div class="card">
                                    <div class="card-body text-center">
                                        <h6>Attacks Blocked</h6>
                                        <h2>${report.statistics.attacksBlocked}</h2>
                                    </div>
                                </div>
                            </div>
                            <div class="col-md-3">
                                <div class="card">
                                    <div class="card-body text-center">
                                        <h6>Vulnerabilities</h6>
                                        <h2>${report.vulnerabilities.length}</h2>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <h6>Vulnerabilities Found:</h6>
                        ${report.vulnerabilities.length === 0 ? 
                            '<p class="text-success">No vulnerabilities found!</p>' :
                            `<div class="list-group mb-4">
                                ${report.vulnerabilities.map(v => `
                                    <div class="list-group-item">
                                        <div class="d-flex justify-content-between align-items-center">
                                            <div>
                                                <span class="badge bg-${v.severity === 'high' ? 'danger' : v.severity === 'medium' ? 'warning' : 'secondary'}">
                                                    ${v.severity}
                                                </span>
                                                <strong class="ms-2">${v.description}</strong>
                                                <br>
                                                <small class="text-muted">Recommendation: ${v.recommendation}</small>
                                            </div>
                                        </div>
                                    </div>
                                `).join('')}
                            </div>`
                        }

                        <h6>Recommendations:</h6>
                        ${report.recommendations.map(r => `
                            <div class="mb-3">
                                <strong>${r.category}</strong>
                                <ul>
                                    ${r.items.map(item => `<li>${item}</li>`).join('')}
                                </ul>
                            </div>
                        `).join('')}
                    </div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Close</button>
                        <button type="button" class="btn btn-primary" onclick="window.print()">
                            <i class="fas fa-print"></i> Print Report
                        </button>
                    </div>
                </div>
            </div>
        `;

        document.body.appendChild(modal);

        const bsModal = new bootstrap.Modal(modal);
        bsModal.show();

        modal.addEventListener('hidden.bs.modal', () => {
            modal.remove();
        });
    }
}

// Initialize UI controller
const uiController = new UIController();