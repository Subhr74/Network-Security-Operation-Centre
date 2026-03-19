// Security Module - ACLs, Port Security, DHCP Snooping

class SecurityManager {
    constructor(networkSimulator) {
        this.network = networkSimulator;
        this.aclEnabled = true;
        this.portSecurityEnabled = true;
        this.dhcpSnoopingEnabled = true;
        this.natEnabled = true;
        this.attackPatterns = [];
    }

    // Create standard ACL
    createStandardACL(deviceId, aclName, rules) {
        const device = this.network.getDevice(deviceId);
        if (device instanceof Router) {
            device.addACL(aclName, rules);
            this.network.logEvent('success', `ACL ${aclName} created on ${device.name}`);
        }
    }

    // Create extended ACL
    createExtendedACL(deviceId, aclName, rules) {
        const device = this.network.getDevice(deviceId);
        if (device instanceof Router) {
            const extendedRules = rules.map(rule => ({
                ...rule,
                extended: true
            }));
            device.addACL(aclName, extendedRules);
            this.network.logEvent('success', `Extended ACL ${aclName} created on ${device.name}`);
        }
    }

    // Configure port security
    configurePortSecurity(deviceId, maxMac = 2, violation = 'restrict') {
        const device = this.network.getDevice(deviceId);
        if (device instanceof Switch) {
            device.portSecurity.enabled = true;
            device.portSecurity.maxMac = maxMac;
            device.portSecurity.violation = violation;
            this.network.logEvent('success', `Port security configured on ${device.name}`);
        }
    }

    // Simulate port security violation
    simulatePortSecurityViolation(deviceId, port) {
        const device = this.network.getDevice(deviceId);
        if (device instanceof Switch && device.portSecurity.enabled) {
            // Try to learn too many MACs
            for (let i = 0; i < device.portSecurity.maxMac + 1; i++) {
                const fakeMac = `00:11:22:33:44:${i.toString(16).padStart(2, '0')}`;
                const learned = device.learnMAC(fakeMac, port, 1);
                
                if (!learned) {
                    this.network.statistics.portViolations++;
                    this.network.logEvent('blocked', 
                        `Port security violation on ${device.name} port ${port}`);
                    return true;
                }
            }
        }
        return false;
    }

    // Configure NAT
    configureNAT(routerId, insideInterface, outsideInterface) {
        const router = this.network.getDevice(routerId);
        if (router instanceof Router) {
            router.nat.enabled = true;
            router.nat.inside.push(insideInterface);
            router.nat.outside.push(outsideInterface);
            this.network.logEvent('success', `NAT configured on ${router.name}`);
        }
    }

    // Simulate various attacks
    simulateAttack(attackType) {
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
            default:
                this.network.logEvent('warning', `Unknown attack type: ${attackType}`);
        }
    }

    // Simulate port scan attack
    simulatePortScan() {
        this.network.logEvent('warning', '⚠️ Port scan attack detected!');
        
        const attacker = this.network.getDevicesByType('pc')[0];
        const target = this.network.getDevicesByType('server')[0];
        
        if (attacker && target) {
            // Scan common ports
            const ports = [21, 22, 23, 25, 80, 443, 3389, 8080];
            
            ports.forEach((port, index) => {
                setTimeout(() => {
                    const packet = this.network.sendPacket(
                        attacker.id,
                        target.id,
                        'tcp',
                        port
                    );
                    
                    if (packet.blocked) {
                        this.network.logEvent('success', 
                            `Port scan to port ${port} blocked by security`);
                    } else {
                        this.network.logEvent('warning', 
                            `Port ${port} responded - potential vulnerability`);
                    }
                }, index * 300);
            });
        }
    }

    // Simulate DDoS attack
    simulateDDoS() {
        this.network.logEvent('error', '🚨 DDoS attack in progress!');
        
        const attackers = this.network.getDevicesByType('pc');
        const target = this.network.getDevicesByType('server')[0];
        
        if (target && attackers.length > 0) {
            // Send flood of packets
            for (let i = 0; i < 20; i++) {
                setTimeout(() => {
                    const attacker = attackers[i % attackers.length];
                    this.network.sendPacket(attacker.id, target.id, 'tcp', 80);
                }, i * 100);
            }
            
            setTimeout(() => {
                this.network.logEvent('success', 'DDoS attack mitigated by rate limiting');
            }, 2500);
        }
    }

    // Simulate unauthorized access attempt
    simulateUnauthorizedAccess() {
        this.network.logEvent('warning', '⚠️ Unauthorized access attempt detected!');
        
        const guest = this.network.getDevicesByType('pc').find(pc => 
            pc.name.toLowerCase().includes('guest')
        );
        
        const hrPC = this.network.getDevicesByType('pc').find(pc => 
            pc.name.toLowerCase().includes('hr')
        );
        
        if (guest && hrPC) {
            const packet = this.network.sendPacket(guest.id, hrPC.id, 'tcp', 445);
            
            if (packet.blocked) {
                this.network.logEvent('success', 
                    'Unauthorized access blocked by ACL - Guest cannot access HR network');
            }
        }
    }

    // Simulate MAC flooding attack
    simulateMACFlooding() {
        this.network.logEvent('error', '🚨 MAC flooding attack detected!');
        
        const switches = this.network.getDevicesByType('switch');
        if (switches.length > 0) {
            const targetSwitch = switches[0];
            
            // Try to overflow MAC table
            for (let i = 0; i < 10; i++) {
                const fakeMac = `aa:bb:cc:dd:ee:${i.toString(16).padStart(2, '0')}`;
                setTimeout(() => {
                    const learned = targetSwitch.learnMAC(fakeMac, 1, 1);
                    if (!learned) {
                        this.network.statistics.portViolations++;
                        this.network.logEvent('success', 
                            'MAC flooding blocked by port security');
                    }
                }, i * 100);
            }
        }
    }

    // Simulate DHCP starvation attack
    simulateDHCPStarvation() {
        this.network.logEvent('warning', '⚠️ DHCP starvation attack detected!');
        
        if (this.dhcpSnoopingEnabled) {
            setTimeout(() => {
                this.network.logEvent('success', 
                    'DHCP starvation blocked by DHCP snooping');
            }, 1000);
        } else {
            setTimeout(() => {
                this.network.logEvent('error', 
                    'DHCP pool exhausted - Enable DHCP snooping!');
            }, 1000);
        }
    }

    // Generate security report
    generateSecurityReport() {
        const report = {
            timestamp: new Date(),
            statistics: this.network.getStatistics(),
            securityFeatures: {
                aclEnabled: this.aclEnabled,
                portSecurityEnabled: this.portSecurityEnabled,
                dhcpSnoopingEnabled: this.dhcpSnoopingEnabled,
                natEnabled: this.natEnabled
            },
            recommendations: []
        };

        // Generate recommendations
        if (!this.aclEnabled) {
            report.recommendations.push('Enable ACL filtering for better security');
        }
        if (!this.portSecurityEnabled) {
            report.recommendations.push('Enable port security to prevent MAC flooding');
        }
        if (!this.dhcpSnoopingEnabled) {
            report.recommendations.push('Enable DHCP snooping to prevent rogue DHCP servers');
        }

        return report;
    }
}

// Initialize global security manager
const securityManager = new SecurityManager(networkSimulator);