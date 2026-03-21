// ============================================
// Security Manager - Enhanced
// ============================================

class SecurityManager {
    constructor(networkSimulator) {
        this.network = networkSimulator;
        this.aclEnabled = true;
        this.portSecurityEnabled = true;
        this.dhcpSnoopingEnabled = true;
        this.natEnabled = true;
        this.idsEnabled = true;
        this.attackPatterns = this.initializeAttackPatterns();
        this.securityPolicies = [];
        this.threatIntelligence = [];
    }

    // Initialize attack patterns
    initializeAttackPatterns() {
        return [
            {
                id: 'port-scan',
                name: 'Port Scan Attack',
                description: 'Scanning multiple ports on target',
                severity: 'medium',
                indicators: ['multiple_port_attempts', 'sequential_ports']
            },
            {
                id: 'dos',
                name: 'Denial of Service',
                description: 'Flooding target with packets',
                severity: 'high',
                indicators: ['high_packet_rate', 'single_source']
            },
            {
                id: 'unauthorized-access',
                name: 'Unauthorized Access Attempt',
                description: 'Attempting to access restricted resources',
                severity: 'high',
                indicators: ['acl_violation', 'zone_crossing']
            },
            {
                id: 'mac-flooding',
                name: 'MAC Address Flooding',
                description: 'Overflowing switch MAC table',
                severity: 'high',
                indicators: ['rapid_mac_learning', 'unknown_macs']
            },
            {
                id: 'dhcp-starvation',
                name: 'DHCP Starvation',
                description: 'Exhausting DHCP address pool',
                severity: 'high',
                indicators: ['multiple_dhcp_requests', 'fake_mac']
            },
            {
                id: 'arp-spoofing',
                name: 'ARP Spoofing',
                description: 'Sending fake ARP messages',
                severity: 'high',
                indicators: ['arp_cache_poisoning', 'duplicate_ip']
            },
            {
                id: 'sql-injection',
                name: 'SQL Injection',
                description: 'Malicious SQL code injection',
                severity: 'critical',
                indicators: ['sql_keywords', 'suspicious_payload']
            },
            {
                id: 'brute-force',
                name: 'Brute Force Attack',
                description: 'Multiple authentication attempts',
                severity: 'high',
                indicators: ['failed_auth', 'repeated_attempts']
            }
        ];
    }

    // Create standard ACL
    createStandardACL(deviceId, aclName, rules) {
        const device = this.network.getDevice(deviceId);
        if (device instanceof Router) {
            device.addACL(aclName, rules, 'standard');
            this.network.logEvent('success', `Standard ACL ${aclName} created on ${device.name}`);
            return true;
        }
        return false;
    }

    // Create extended ACL
    createExtendedACL(deviceId, aclName, rules) {
        const device = this.network.getDevice(deviceId);
        if (device instanceof Router) {
            device.addACL(aclName, rules, 'extended');
            this.network.logEvent('success', `Extended ACL ${aclName} created on ${device.name}`);
            return true;
        }
        return false;
    }

    // Configure port security
    configurePortSecurity(deviceId, maxMac = 2, violation = 'restrict') {
        const device = this.network.getDevice(deviceId);
        if (device instanceof Switch) {
            device.enablePortSecurity(maxMac, violation);
            this.network.logEvent('success', `Port security configured on ${device.name}`);
            return true;
        }
        return false;
    }

    // Simulate port security violation
    simulatePortSecurityViolation(deviceId, port = 'fa0/1') {
        const device = this.network.getDevice(deviceId);
        if (device instanceof Switch && device.portSecurity.enabled) {
            // Try to learn too many MACs
            for (let i = 0; i < device.portSecurity.maxMac + 2; i++) {
                const fakeMac = `00:11:22:33:44:${i.toString(16).padStart(2, '0')}`;
                const learned = device.learnMAC(fakeMac, port, 1);
                
                if (!learned) {
                    this.network.statistics.portViolations++;
                    this.network.logEvent('blocked', 
                        `Port security violation on ${device.name} port ${port} - Action: ${device.portSecurity.violation}`);
                    return true;
                }
            }
        }
        return false;
    }

    // Configure NAT
    configureNAT(routerId, insideInterfaces, outsideInterfaces) {
        const router = this.network.getDevice(routerId);
        if (router instanceof Router) {
            router.enableNAT(insideInterfaces, outsideInterfaces);
            this.network.logEvent('success', `NAT configured on ${router.name}`);
            return true;
        }
        return false;
    }

    // Configure DHCP Snooping
    configureDHCPSnooping(switchId, trustedPorts = []) {
        const device = this.network.getDevice(switchId);
        if (device instanceof Switch) {
            device.enableDHCPSnooping(trustedPorts);
            this.network.logEvent('success', `DHCP snooping enabled on ${device.name}`);
            return true;
        }
        return false;
    }

    // Configure Dynamic ARP Inspection
    configureARPInspection(switchId, trustedPorts = []) {
        const device = this.network.getDevice(switchId);
        if (device instanceof Switch) {
            device.enableARPInspection(trustedPorts);
            this.network.logEvent('success', `ARP inspection enabled on ${device.name}`);
            return true;
        }
        return false;
    }

    // Simulate various attacks
    simulateAttack(attackType) {
        this.network.statistics.attacksDetected++;
        
        switch(attackType) {
            case 'port-scan':
                this.simulatePortScan();
                break;
            case 'dos':
                this.simulateDDoS();
                break;
            case 'unauthorized-access':
                this.simulateUnauthorizedAccess();
                break;
            case 'mac-flooding':
                this.simulateMACFlooding();
                break;
            case 'dhcp-starvation':
                this.simulateDHCPStarvation();
                break;
            case 'arp-spoofing':
                this.simulateARPSpoofing();
                break;
            case 'sql-injection':
                this.simulateSQLInjection();
                break;
            case 'brute-force':
                this.simulateBruteForce();
                break;
            default:
                this.network.logEvent('warning', `Unknown attack type: ${attackType}`);
        }
    }

    // Port scan attack simulation
    simulatePortScan() {
        this.network.logEvent('warning', '⚠️ Port scan attack detected!');
        
        const attackers = this.network.getDevicesByType('pc');
        const servers = this.network.getDevicesByType('server');
        
        if (attackers.length === 0 || servers.length === 0) {
            this.network.logEvent('error', 'No suitable devices for port scan simulation');
            return;
        }
        
        const attacker = attackers[0];
        const target = servers[0];
        
        // Scan common ports
        const ports = [21, 22, 23, 25, 53, 80, 110, 143, 443, 3389, 8080];
        let blocked = 0;
        let open = 0;
        
        ports.forEach((port, index) => {
            setTimeout(() => {
                const packet = this.network.sendPacket(
                    attacker.id,
                    target.id,
                    'tcp',
                    port
                );
                
                if (packet && packet.blocked) {
                    blocked++;
                    this.network.logEvent('success', 
                        `Port scan to port ${port} blocked by security controls`);
                } else if (packet) {
                    open++;
                    this.network.logEvent('warning', 
                        `Port ${port} responded - potential security risk`);
                }
                
                // Summary after all ports scanned
                if (index === ports.length - 1) {
                    setTimeout(() => {
                        this.network.statistics.attacksBlocked++;
                        this.network.logEvent('success', 
                            `Port scan completed: ${blocked} blocked, ${open} open ports found`);
                    }, 500);
                }
            }, index * 300);
        });
    }

    // DDoS attack simulation
    simulateDDoS() {
        this.network.logEvent('error', '🚨 DDoS attack in progress!');
        
        const attackers = this.network.getDevicesByType('pc');
        const servers = this.network.getDevicesByType('server');
        
        if (servers.length === 0) {
            this.network.logEvent('error', 'No target server available');
            return;
        }
        
        const target = servers[0];
        const packetCount = 50;
        let blocked = 0;
        
        for (let i = 0; i < packetCount; i++) {
            setTimeout(() => {
                const attacker = attackers[i % attackers.length];
                if (attacker) {
                    const packet = this.network.sendPacket(
                        attacker.id, 
                        target.id, 
                        'tcp', 
                        80
                    );
                    
                    if (packet && packet.blocked) {
                        blocked++;
                    }
                }
                
                // Attack mitigation after threshold
                if (i === Math.floor(packetCount / 2)) {
                    this.network.logEvent('warning', 
                        'Rate limiting engaged - blocking excessive traffic');
                }
                
                // Summary
                if (i === packetCount - 1) {
                    setTimeout(() => {
                        this.network.statistics.attacksBlocked++;
                        this.network.logEvent('success', 
                            `DDoS attack mitigated: ${blocked}/${packetCount} packets blocked`);
                    }, 500);
                }
            }, i * 50);
        }
    }

    // Unauthorized access attempt
    simulateUnauthorizedAccess() {
        this.network.logEvent('warning', '⚠️ Unauthorized access attempt detected!');
        
        const guests = this.network.getDevicesByType('pc').filter(pc => 
            pc.name.toLowerCase().includes('guest')
        );
        
        const internals = this.network.getDevicesByType('pc').filter(pc => 
            pc.name.toLowerCase().includes('hr') || 
            pc.name.toLowerCase().includes('finance')
        );
        
        if (guests.length === 0 || internals.length === 0) {
            // Try with any PCs
            const allPCs = this.network.getDevicesByType('pc');
            if (allPCs.length < 2) {
                this.network.logEvent('error', 'Insufficient devices for simulation');
                return;
            }
        }
        
        const attacker = guests[0] || this.network.getDevicesByType('pc')[0];
        const target = internals[0] || this.network.getDevicesByType('pc')[1];
        
        // Attempt to access restricted resource
        const ports = [445, 139, 3389, 22]; // SMB, NetBIOS, RDP, SSH
        
        ports.forEach((port, index) => {
            setTimeout(() => {
                const packet = this.network.sendPacket(attacker.id, target.id, 'tcp', port);
                
                if (packet && packet.blocked) {
                    this.network.logEvent('success', 
                        `Unauthorized access to port ${port} blocked by ACL`);
                    this.network.statistics.attacksBlocked++;
                } else {
                    this.network.logEvent('error', 
                        `WARNING: Unauthorized access to port ${port} succeeded!`);
                }
            }, index * 400);
        });
        
        setTimeout(() => {
            this.network.logEvent('success', 
                'Unauthorized access attempts blocked - Zone isolation effective');
        }, ports.length * 400 + 200);
    }

    // MAC flooding attack
    simulateMACFlooding() {
        this.network.logEvent('error', '🚨 MAC flooding attack detected!');
        
        const switches = this.network.getDevicesByType('switch');
        if (switches.length === 0) {
            this.network.logEvent('error', 'No switches available');
            return;
        }
        
        const targetSwitch = switches[0];
        const floodCount = 20;
        let violations = 0;
        
        for (let i = 0; i < floodCount; i++) {
            const fakeMac = `aa:bb:cc:dd:ee:${i.toString(16).padStart(2, '0')}`;
            
            setTimeout(() => {
                const learned = targetSwitch.learnMAC(fakeMac, 'fa0/1', 1);
                
                if (!learned) {
                    violations++;
                    this.network.statistics.portViolations++;
                    this.network.logEvent('success', 
                        `MAC flooding attempt ${i + 1} blocked by port security`);
                }
                
                if (i === floodCount - 1) {
                    setTimeout(() => {
                        if (violations > 0) {
                            this.network.statistics.attacksBlocked++;
                            this.network.logEvent('success', 
                                `MAC flooding attack mitigated: ${violations} attempts blocked`);
                        }
                    }, 200);
                }
            }, i * 100);
        }
    }

    // DHCP starvation attack
    simulateDHCPStarvation() {
        this.network.logEvent('warning', '⚠️ DHCP starvation attack detected!');
        
        setTimeout(() => {
            if (this.dhcpSnoopingEnabled) {
                this.network.statistics.attacksBlocked++;
                this.network.logEvent('success', 
                    'DHCP starvation blocked by DHCP snooping - rogue DHCP server detected');
            } else {
                this.network.logEvent('error', 
                    'DHCP pool exhausted! Enable DHCP snooping for protection');
            }
        }, 1000);
    }

    // ARP spoofing attack
    simulateARPSpoofing() {
        this.network.logEvent('error', '🚨 ARP spoofing attack detected!');
        
        const switches = this.network.getDevicesByType('switch');
        
        setTimeout(() => {
            if (switches.some(s => s.arpInspection.enabled)) {
                this.network.statistics.attacksBlocked++;
                this.network.logEvent('success', 
                    'ARP spoofing blocked by Dynamic ARP Inspection');
            } else {
                this.network.logEvent('warning', 
                    'ARP spoofing detected but not blocked - Enable DAI for protection');
            }
        }, 1000);
    }

    // SQL injection attack
    simulateSQLInjection() {
        this.network.logEvent('error', '🚨 SQL injection attack detected!');
        
        const attacker = this.network.getDevicesByType('pc')[0];
        const webServer = this.network.getDevicesByType('server').find(s => 
            s.services.some(svc => svc.port === 80 || svc.port === 443)
        );
        
        if (!attacker || !webServer) {
            this.network.logEvent('error', 'Required devices not available');
            return;
        }
        
        const maliciousPayload = "'; DROP TABLE users; --";
        
        setTimeout(() => {
            const packet = this.network.sendPacket(
                attacker.id,
                webServer.id,
                'http',
                80,
                maliciousPayload
            );
            
            // Check if firewall with IPS is present
            const firewalls = this.network.getDevicesByType('firewall');
            const ipsEnabled = firewalls.some(fw => fw.ips.enabled);
            
            if (ipsEnabled || packet.blocked) {
                this.network.statistics.attacksBlocked++;
                this.network.logEvent('success', 
                    'SQL injection attempt blocked by IPS/WAF');
            } else {
                this.network.logEvent('error', 
                    'SQL injection attempt successful - Deploy IPS/WAF for protection');
            }
        }, 800);
    }

    // Brute force attack
    simulateBruteForce() {
        this.network.logEvent('warning', '⚠️ Brute force attack detected!');
        
        const attacker = this.network.getDevicesByType('pc')[0];
        const target = this.network.getDevicesByType('server')[0];
        
        if (!attacker || !target) {
            this.network.logEvent('error', 'Required devices not available');
            return;
        }
        
        const attempts = 10;
        let blocked = 0;
        
        for (let i = 0; i < attempts; i++) {
            setTimeout(() => {
                const packet = this.network.sendPacket(
                    attacker.id,
                    target.id,
                    'ssh',
                    22
                );
                
                // Simulate account lockout after 5 attempts
                if (i >= 5) {
                    blocked++;
                    this.network.logEvent('success', 
                        `Authentication attempt ${i + 1} blocked - account locked`);
                }
                
                if (i === attempts - 1) {
                    setTimeout(() => {
                        this.network.statistics.attacksBlocked++;
                        this.network.logEvent('success', 
                            `Brute force attack mitigated: account locked after ${blocked} failed attempts`);
                    }, 300);
                }
            }, i * 200);
        }
    }

    // Generate security report
    generateSecurityReport() {
        const report = {
            timestamp: new Date(),
            networkAnalysis: this.network.analyzeTopology(),
            statistics: this.network.getStatistics(),
            securityFeatures: {
                aclEnabled: this.aclEnabled,
                portSecurityEnabled: this.portSecurityEnabled,
                dhcpSnoopingEnabled: this.dhcpSnoopingEnabled,
                natEnabled: this.natEnabled,
                idsEnabled: this.idsEnabled
            },
            deviceSecurity: this.analyzeDeviceSecurity(),
            vulnerabilities: this.identifyVulnerabilities(),
            recommendations: this.generateRecommendations(),
            threatLevel: this.calculateThreatLevel()
        };

        return report;
    }

    // Analyze security configuration of devices
    analyzeDeviceSecurity() {
        const analysis = {
            routers: [],
            switches: [],
            firewalls: [],
            servers: []
        };

        this.network.devices.forEach(device => {
            if (device instanceof Router) {
                analysis.routers.push({
                    id: device.id,
                    name: device.name,
                    aclCount: device.acls.length,
                    natEnabled: device.nat.enabled,
                    routeCount: device.routingTable.length
                });
            } else if (device instanceof Switch) {
                analysis.switches.push({
                    id: device.id,
                    name: device.name,
                    vlanCount: device.vlans.length,
                    portSecurityEnabled: device.portSecurity.enabled,
                    dhcpSnoopingEnabled: device.dhcpSnooping.enabled,
                    arpInspectionEnabled: device.arpInspection.enabled
                });
            } else if (device instanceof Firewall) {
                analysis.firewalls.push({
                    id: device.id,
                    name: device.name,
                    ruleCount: device.rules.length,
                    ipsEnabled: device.ips.enabled,
                    zoneCount: device.zones.length
                });
            } else if (device instanceof Server) {
                analysis.servers.push({
                    id: device.id,
                    name: device.name,
                    serviceCount: device.services.length,
                    runningServices: device.services.filter(s => s.running).length
                });
            }
        });

        return analysis;
    }

    // Identify security vulnerabilities
    identifyVulnerabilities() {
        const vulnerabilities = [];

        // Check for missing firewalls
        const firewalls = this.network.getDevicesByType('firewall');
        if (firewalls.length === 0) {
            vulnerabilities.push({
                severity: 'high',
                type: 'missing_firewall',
                description: 'No firewall deployed in network',
                recommendation: 'Deploy firewall at network perimeter'
            });
        }

        // Check for routers without ACLs
        const routers = this.network.getDevicesByType('router');
        routers.forEach(router => {
            if (router.acls.length === 0) {
                vulnerabilities.push({
                    severity: 'medium',
                    type: 'missing_acl',
                    device: router.name,
                    description: `Router ${router.name} has no ACLs configured`,
                    recommendation: 'Configure access control lists'
                });
            }

            if (!router.nat.enabled && router.name.toLowerCase().includes('edge')) {
                vulnerabilities.push({
                    severity: 'medium',
                    type: 'missing_nat',
                    device: router.name,
                    description: `Edge router ${router.name} does not have NAT enabled`,
                    recommendation: 'Enable NAT for address translation'
                });
            }
        });

        // Check for switches without port security
        const switches = this.network.getDevicesByType('switch');
        switches.forEach(sw => {
            if (!sw.portSecurity.enabled) {
                vulnerabilities.push({
                    severity: 'medium',
                    type: 'missing_port_security',
                    device: sw.name,
                    description: `Switch ${sw.name} does not have port security enabled`,
                    recommendation: 'Enable port security to prevent MAC flooding'
                });
            }

            if (!sw.dhcpSnooping.enabled) {
                vulnerabilities.push({
                    severity: 'low',
                    type: 'missing_dhcp_snooping',
                    device: sw.name,
                    description: `Switch ${sw.name} does not have DHCP snooping enabled`,
                    recommendation: 'Enable DHCP snooping'
                });
            }
        });

        // Check for exposed services
        const servers = this.network.getDevicesByType('server');
        servers.forEach(server => {
            const dangerousPorts = [23, 21, 139, 445]; // Telnet, FTP, NetBIOS
            server.services.forEach(service => {
                if (dangerousPorts.includes(service.port) && service.running) {
                    vulnerabilities.push({
                        severity: 'high',
                        type: 'insecure_service',
                        device: server.name,
                        description: `Insecure service ${service.name} running on port ${service.port}`,
                        recommendation: `Disable ${service.name} or use secure alternative`
                    });
                }
            });
        });

        return vulnerabilities;
    }

    // Generate security recommendations
    generateRecommendations() {
        const recommendations = [];
        const vulnerabilities = this.identifyVulnerabilities();

        // Group by severity
        const critical = vulnerabilities.filter(v => v.severity === 'critical');
        const high = vulnerabilities.filter(v => v.severity === 'high');
        const medium = vulnerabilities.filter(v => v.severity === 'medium');
        const low = vulnerabilities.filter(v => v.severity === 'low');

        if (critical.length > 0) {
            recommendations.push({
                priority: 1,
                category: 'Critical',
                items: critical.map(v => v.recommendation)
            });
        }

        if (high.length > 0) {
            recommendations.push({
                priority: 2,
                category: 'High Priority',
                items: high.map(v => v.recommendation)
            });
        }

        if (medium.length > 0) {
            recommendations.push({
                priority: 3,
                category: 'Medium Priority',
                items: medium.map(v => v.recommendation)
            });
        }

        // Additional best practices
        recommendations.push({
            priority: 4,
            category: 'Best Practices',
            items: [
                'Regularly update device firmware and security patches',
                'Implement network segmentation with VLANs',
                'Enable logging on all security devices',
                'Conduct regular security audits',
                'Implement intrusion detection/prevention systems',
                'Use strong authentication mechanisms',
                'Enable encryption for sensitive data'
            ]
        });

        return recommendations;
    }

    // Calculate overall threat level
    calculateThreatLevel() {
        const vulnerabilities = this.identifyVulnerabilities();
        const stats = this.network.getStatistics();

        let score = 0;

        // Vulnerability scoring
        vulnerabilities.forEach(v => {
            switch(v.severity) {
                case 'critical': score += 10; break;
                case 'high': score += 5; break;
                case 'medium': score += 2; break;
                case 'low': score += 1; break;
            }
        });

        // Attack statistics
        if (stats.attacksDetected > 0) {
            score += stats.attacksDetected * 0.5;
        }

        if (stats.packetsBlocked > 0) {
            score -= stats.packetsBlocked * 0.1; // Good - blocking attacks
        }

        // Determine threat level
        if (score >= 20) return { level: 'Critical', color: '#dc3545', score };
        if (score >= 10) return { level: 'High', color: '#fd7e14', score };
        if (score >= 5) return { level: 'Medium', color: '#ffc107', score };
        return { level: 'Low', color: '#198754', score };
    }

    // Export security configuration
    exportSecurityConfig() {
        const config = {
            timestamp: new Date().toISOString(),
            aclRules: [],
            firewallRules: [],
            portSecurity: [],
            dhcpSnooping: []
        };

        this.network.devices.forEach(device => {
            if (device instanceof Router && device.acls.length > 0) {
                config.aclRules.push({
                    device: device.name,
                    acls: device.acls
                });
            }

            if (device instanceof Firewall && device.rules.length > 0) {
                config.firewallRules.push({
                    device: device.name,
                    rules: device.rules
                });
            }

            if (device instanceof Switch) {
                if (device.portSecurity.enabled) {
                    config.portSecurity.push({
                        device: device.name,
                        config: device.portSecurity
                    });
                }

                if (device.dhcpSnooping.enabled) {
                    config.dhcpSnooping.push({
                        device: device.name,
                        trustedPorts: device.dhcpSnooping.trustedPorts
                    });
                }
            }
        });

        return JSON.stringify(config, null, 2);
    }
}

// Initialize global security manager
const securityManager = new SecurityManager(networkSimulator);