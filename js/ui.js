// UI Controller

class UIController {
    constructor() {
        this.selectedDevice = null;
        this.configModal = null;
        this.initializeEventListeners();
    }

    // Initialize all event listeners
    initializeEventListeners() {
        // Control buttons
        document.getElementById('startSimulation').addEventListener('click', () => {
            this.startSimulation();
        });

        document.getElementById('stopSimulation').addEventListener('click', () => {
            this.stopSimulation();
        });

        document.getElementById('resetSimulation').addEventListener('click', () => {
            this.resetSimulation();
        });

        // Traffic controls
        document.getElementById('sendPacket').addEventListener('click', () => {
            this.sendTestPacket();
        });

        document.getElementById('simulateAttack').addEventListener('click', () => {
            this.showAttackMenu();
        });

        // Security toggles
        document.getElementById('enableACL').addEventListener('change', (e) => {
            securityManager.aclEnabled = e.target.checked;
            this.logMessage('info', `ACL filtering ${e.target.checked ? 'enabled' : 'disabled'}`);
        });

        document.getElementById('enablePortSec').addEventListener('change', (e) => {
            securityManager.portSecurityEnabled = e.target.checked;
            this.logMessage('info', `Port security ${e.target.checked ? 'enabled' : 'disabled'}`);
        });

        document.getElementById('enableDHCPSnoop').addEventListener('change', (e) => {
            securityManager.dhcpSnoopingEnabled = e.target.checked;
            this.logMessage('info', `DHCP snooping ${e.target.checked ? 'enabled' : 'disabled'}`);
        });

        document.getElementById('enableNAT').addEventListener('change', (e) => {
            securityManager.natEnabled = e.target.checked;
            this.logMessage('info', `NAT ${e.target.checked ? 'enabled' : 'disabled'}`);
        });

        // Listen for network events
        window.addEventListener('networkEvent', (e) => {
            this.handleNetworkEvent(e.detail);
        });

        // Initialize Bootstrap modal
        this.configModal = new bootstrap.Modal(document.getElementById('configModal'));
    }

    // Start simulation
    startSimulation() {
        networkSimulator.start();
        packetSimulator.startAnimation();
        this.updateStatistics();
        this.logMessage('success', '✅ Simulation started');
    }

    // Stop simulation
    stopSimulation() {
        networkSimulator.stop();
        this.logMessage('warning', '⏸ Simulation paused');
    }

    // Reset simulation
    resetSimulation() {
        networkSimulator.reset();
        this.clearLog();
        this.updateStatistics();
        this.logMessage('info', '🔄 Simulation reset');
    }

    // Send test packet
    sendTestPacket() {
        const source = document.getElementById('trafficSource').value;
        const dest = document.getElementById('trafficDest').value;
        const protocol = document.getElementById('trafficProtocol').value;

        // Map protocol to port
        const portMap = {
            'http': 80,
            'https': 443,
            'ssh': 22,
            'telnet': 23,
            'icmp': 0
        };

        const port = portMap[protocol];

        this.logMessage('info', `Sending ${protocol.toUpperCase()} packet from ${source} to ${dest}`);
        
        packetSimulator.sendAnimatedPacket(source, dest, protocol, port);
        
        // Update statistics after a delay
        setTimeout(() => {
            this.updateStatistics();
        }, 2000);
    }

    // Show attack menu
    showAttackMenu() {
        const attacks = [
            { id: 'port-scan', name: 'Port Scan Attack' },
            { id: 'dos', name: 'DDoS Attack' },
            { id: 'unauthorized-access', name: 'Unauthorized Access' },
            { id: 'mac-flooding', name: 'MAC Flooding' },
            { id: 'dhcp-starvation', name: 'DHCP Starvation' }
        ];

        const attackHtml = attacks.map(attack => 
            `<button class="btn btn-danger btn-sm m-1" onclick="uiController.launchAttack('${attack.id}')">${attack.name}</button>`
        ).join('');

        const modal = `
            <div class="modal fade" id="attackModal" tabindex="-1">
                <div class="modal-dialog">
                    <div class="modal-content">
                        <div class="modal-header bg-danger text-white">
                            <h5 class="modal-title">⚠️ Simulate Security Attack</h5>
                            <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>
                        </div>
                        <div class="modal-body">
                            <p>Select an attack to simulate:</p>
                            ${attackHtml}
                        </div>
                    </div>
                </div>
            </div>
        `;

        // Remove old modal if exists
        const oldModal = document.getElementById('attackModal');
        if (oldModal) oldModal.remove();

        // Add new modal
        document.body.insertAdjacentHTML('beforeend', modal);
        const attackModal = new bootstrap.Modal(document.getElementById('attackModal'));
        attackModal.show();
    }

    // Launch attack
    launchAttack(attackType) {
        // Close modal
        bootstrap.Modal.getInstance(document.getElementById('attackModal')).hide();
        
        // Launch attack
        securityManager.simulateAttack(attackType);
        
        // Update statistics after attack completes
        setTimeout(() => {
            this.updateStatistics();
        }, 3000);
    }

    // Handle network events
    handleNetworkEvent(event) {
        this.logMessage(event.type, event.message);
        
        if (event.type === 'blocked' || event.type === 'error') {
            this.incrementEventCount();
        }
    }

    // Log message to security log
    logMessage(type, message) {
        const logContainer = document.getElementById('securityLog');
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

    // Clear log
    clearLog() {
        document.getElementById('securityLog').innerHTML = '';
    }

    // Update statistics display
    updateStatistics() {
        const stats = networkSimulator.getStatistics();
        
        document.getElementById('packetsSent').textContent = stats.packetsSent;
        document.getElementById('packetsBlocked').textContent = stats.packetsBlocked;
        document.getElementById('aclHits').textContent = stats.aclHits;
        document.getElementById('portViolations').textContent = stats.portViolations;
    }

    // Increment event count badge
    incrementEventCount() {
        const badge = document.getElementById('eventCount');
        const currentCount = parseInt(badge.textContent);
        badge.textContent = currentCount + 1;
    }

    // Show device info
    showDeviceInfo(device) {
        this.selectedDevice = device;
        
        const infoPanel = document.getElementById('deviceInfo');
        infoPanel.innerHTML = `
            <h6>${device.name}</h6>
            <hr>
            <p><strong>Type:</strong> ${device.type}</p>
            <p><strong>Hostname:</strong> ${device.config.hostname}</p>
            <p><strong>IP Address:</strong> ${device.config.ipAddress || 'Not configured'}</p>
            <p><strong>Subnet Mask:</strong> ${device.config.subnetMask || 'Not configured'}</p>
            <p><strong>Gateway:</strong> ${device.config.gateway || 'Not configured'}</p>
            <button class="btn btn-sm btn-primary mt-2" onclick="uiController.openConfigModal()">
                ⚙️ Configure
            </button>
        `;
    }

    // Open configuration modal
    openConfigModal() {
        if (!this.selectedDevice) return;

        document.getElementById('modalTitle').textContent = 
            `Configure ${this.selectedDevice.name}`;

        // Populate configuration tabs
        this.populateBasicConfig();
        this.populateInterfaceConfig();
        this.populateSecurityConfig();
        this.populateCLIConfig();

        this.configModal.show();
    }

    // Populate basic configuration tab
    populateBasicConfig() {
        const device = this.selectedDevice;
        const content = `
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
        `;
        
        document.getElementById('basicConfig').innerHTML = content;
    }

    // Populate interface configuration
    populateInterfaceConfig() {
        const device = this.selectedDevice;
        let content = '<p>Interfaces:</p>';
        
        if (device.interfaces.length > 0) {
            content += '<div class="list-group">';
            device.interfaces.forEach(iface => {
                content += `
                    <div class="list-group-item">
                        <strong>${iface.name}</strong><br>
                        IP: ${iface.ipAddress}<br>
                        Status: <span class="badge bg-${iface.status === 'up' ? 'success' : 'danger'}">
                            ${iface.status}
                        </span>
                    </div>
                `;
            });
            content += '</div>';
        } else {
            content += '<p class="text-muted">No interfaces configured</p>';
        }
        
        document.getElementById('interfaceConfig').innerHTML = content;
    }

    // Populate security configuration
    populateSecurityConfig() {
        const device = this.selectedDevice;
        let content = '';
        
        if (device instanceof Router) {
            content = `
                <h6>Access Control Lists</h6>
                <p>${device.acls.length} ACL(s) configured</p>
                <button class="btn btn-sm btn-primary" onclick="uiController.addACL()">
                    Add ACL
                </button>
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
                           value="${device.portSecurity.maxMac}">
                </div>
                <hr>
                <h6>VLANs</h6>
                <p>${device.vlans.length} VLAN(s) configured</p>
                <button class="btn btn-sm btn-primary" onclick="uiController.addVLAN()">
                    Add VLAN
                </button>
            `;
        } else {
            content = '<p class="text-muted">No security settings for this device type</p>';
        }
        
        document.getElementById('securityConfig').innerHTML = content;
    }

    // Populate CLI configuration
    populateCLIConfig() {
        const device = this.selectedDevice;
        let cliConfig = this.generateCLIConfig(device);
        
        const content = `
            <p>Generated Configuration:</p>
            <textarea class="form-control" rows="15" readonly style="font-family: monospace; font-size: 12px;">${cliConfig}</textarea>
            <button class="btn btn-sm btn-primary mt-2" onclick="uiController.copyCLIConfig()">
                📋 Copy to Clipboard
            </button>
        `;
        
        document.getElementById('cliConfig').innerHTML = content;
    }

    // Generate CLI configuration for device
    generateCLIConfig(device) {
        let config = `! Configuration for ${device.name}\n`;
        config += `hostname ${device.config.hostname}\n`;
        config += `!\n`;
        
        if (device instanceof Router) {
            config += `! Interface Configuration\n`;
            device.interfaces.forEach(iface => {
                config += `interface ${iface.name}\n`;
                config += ` ip address ${iface.ipAddress} 255.255.255.0\n`;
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
                config += `! (Applied to access ports)\n`;
                config += `switchport port-security\n`;
                config += `switchport port-security maximum ${device.portSecurity.maxMac}\n`;
                config += `switchport port-security violation restrict\n`;
                config += `!\n`;
            }
        }
        
        config += `end`;
        
        return config;
    }

    // Copy CLI config to clipboard
    copyCLIConfig() {
        const textarea = document.querySelector('#cliConfig textarea');
        textarea.select();
        document.execCommand('copy');
        this.logMessage('success', 'Configuration copied to clipboard');
    }

    // Save device configuration
    saveDeviceConfig() {
        if (!this.selectedDevice) return;

        // Update basic config
        this.selectedDevice.config.hostname = document.getElementById('cfgHostname').value;
        this.selectedDevice.config.ipAddress = document.getElementById('cfgIPAddress').value;
        this.selectedDevice.config.subnetMask = document.getElementById('cfgSubnetMask').value;
        this.selectedDevice.config.gateway = document.getElementById('cfgGateway').value;

        // Update security config based on device type
        if (this.selectedDevice instanceof Switch) {
            this.selectedDevice.portSecurity.enabled = 
                document.getElementById('cfgPortSecEnabled').checked;
            this.selectedDevice.portSecurity.maxMac = 
                parseInt(document.getElementById('cfgMaxMAC').value);
        }

        this.configModal.hide();
        this.logMessage('success', `Configuration saved for ${this.selectedDevice.name}`);
        this.showDeviceInfo(this.selectedDevice);
    }

    // Export configuration
    exportConfiguration() {
        const config = networkSimulator.exportConfig();
        const blob = new Blob([config], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'soc-network-config.json';
        a.click();
        this.logMessage('success', 'Configuration exported');
    }

    // Import configuration
    importConfiguration(file) {
        const reader = new FileReader();
        reader.onload = (e) => {
            const success = networkSimulator.importConfig(e.target.result);
            if (success) {
                this.logMessage('success', 'Configuration imported successfully');
                this.redrawNetwork();
            } else {
                this.logMessage('error', 'Failed to import configuration');
            }
        };
        reader.readAsText(file);
    }

    // Redraw network (placeholder - will be implemented in canvas drawing)
    redrawNetwork() {
        // This will be implemented when we add canvas drawing
        console.log('Redrawing network...');
    }
}

// Initialize UI controller
const uiController = new UIController();