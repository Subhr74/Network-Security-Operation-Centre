// ============================================
// Device Classes - Enhanced Version
// ============================================

class NetworkDevice {
    constructor(id, name, type, x, y) {
        this.id = id;
        this.name = name;
        this.type = type;
        this.x = x;
        this.y = y;
        this.interfaces = [];
        this.config = {
            ipAddress: '',
            subnetMask: '',
            gateway: '',
            hostname: name,
            description: ''
        };
        this.status = 'online'; // online, offline, warning
        this.selected = false;
        this.cpu = 0;
        this.memory = 0;
        this.uptime = 0;
    }

    addInterface(interfaceName, ipAddress, subnetMask = '255.255.255.0') {
        this.interfaces.push({
            name: interfaceName,
            ipAddress: ipAddress,
            subnetMask: subnetMask,
            status: 'up',
            bandwidth: 1000, // Mbps
            mtu: 1500
        });
    }

    configure(config) {
        this.config = { ...this.config, ...config };
    }

    getConfig() {
        return this.config;
    }

    setStatus(status) {
        this.status = status;
    }

    getStatus() {
        return this.status;
    }

    updatePerformance() {
        // Simulate performance metrics
        this.cpu = Math.random() * 100;
        this.memory = Math.random() * 100;
        this.uptime++;
    }

    toJSON() {
        return {
            id: this.id,
            name: this.name,
            type: this.type,
            x: this.x,
            y: this.y,
            config: this.config,
            interfaces: this.interfaces,
            status: this.status
        };
    }
}

class Router extends NetworkDevice {
    constructor(id, name, x, y) {
        super(id, name, 'router', x, y);
        this.routingTable = [];
        this.acls = [];
        this.nat = {
            enabled: false,
            inside: [],
            outside: [],
            pool: []
        };
        this.ospf = {
            enabled: false,
            processId: 1,
            routerId: '',
            networks: []
        };
        this.bgp = {
            enabled: false,
            asn: 0,
            neighbors: []
        };
    }

    addRoute(network, mask, nextHop, metric = 1, type = 'static') {
        this.routingTable.push({
            network: network,
            mask: mask,
            nextHop: nextHop,
            metric: metric,
            type: type,
            adminDistance: type === 'static' ? 1 : 110
        });
    }

    removeRoute(network) {
        this.routingTable = this.routingTable.filter(r => r.network !== network);
    }

    addACL(name, rules, type = 'extended') {
        this.acls.push({
            name: name,
            type: type,
            rules: rules,
            appliedTo: []
        });
    }

    checkACL(packet) {
        for (let acl of this.acls) {
            for (let rule of acl.rules) {
                if (this.matchesRule(packet, rule)) {
                    return {
                        action: rule.action,
                        aclName: acl.name,
                        ruleNumber: acl.rules.indexOf(rule)
                    };
                }
            }
        }
        return { action: 'permit', aclName: 'implicit', ruleNumber: -1 };
    }

    matchesRule(packet, rule) {
        // Source IP check
        if (rule.sourceIP && rule.sourceIP !== 'any') {
            if (!this.ipMatches(packet.sourceIP, rule.sourceIP, rule.sourceWildcard)) {
                return false;
            }
        }

        // Destination IP check
        if (rule.destIP && rule.destIP !== 'any') {
            if (!this.ipMatches(packet.destIP, rule.destIP, rule.destWildcard)) {
                return false;
            }
        }

        // Protocol check
        if (rule.protocol && rule.protocol !== 'ip' && packet.protocol !== rule.protocol) {
            return false;
        }

        // Port check
        if (rule.port && packet.port !== rule.port) {
            return false;
        }

        return true;
    }

    ipMatches(ip, network, wildcard) {
        // Simplified IP matching - in real implementation would use proper CIDR matching
        if (network === 'any') return true;
        return ip.startsWith(network.split('.').slice(0, 3).join('.'));
    }

    enableNAT(insideInterfaces, outsideInterfaces) {
        this.nat.enabled = true;
        this.nat.inside = insideInterfaces;
        this.nat.outside = outsideInterfaces;
    }

    translateAddress(sourceIP) {
        if (!this.nat.enabled) return sourceIP;
        
        // Simple NAT translation (PAT)
        const publicIP = this.interfaces.find(i => this.nat.outside.includes(i.name))?.ipAddress;
        return publicIP || sourceIP;
    }

    findRoute(destIP) {
        // Find best matching route
        let bestRoute = null;
        let longestMatch = -1;

        for (let route of this.routingTable) {
            const matchLength = this.calculateMatchLength(destIP, route.network, route.mask);
            if (matchLength > longestMatch) {
                longestMatch = matchLength;
                bestRoute = route;
            }
        }

        return bestRoute;
    }

    calculateMatchLength(ip, network, mask) {
        // Simplified - returns match length
        const ipParts = ip.split('.');
        const netParts = network.split('.');
        
        for (let i = 0; i < 4; i++) {
            if (ipParts[i] !== netParts[i]) {
                return i;
            }
        }
        return 4;
    }

    toJSON() {
        return {
            ...super.toJSON(),
            routingTable: this.routingTable,
            acls: this.acls,
            nat: this.nat
        };
    }
}

class Switch extends NetworkDevice {
    constructor(id, name, x, y) {
        super(id, name, 'switch', x, y);
        this.vlans = [];
        this.macTable = new Map();
        this.portSecurity = {
            enabled: false,
            maxMac: 2,
            violation: 'restrict', // restrict, shutdown, protect
            violations: []
        };
        this.stpEnabled = true;
        this.stpPriority = 32768;
        this.dhcpSnooping = {
            enabled: false,
            trustedPorts: []
        };
        this.arpInspection = {
            enabled: false,
            trustedPorts: []
        };
    }

    addVLAN(vlanId, name, ports = []) {
        const vlan = {
            id: vlanId,
            name: name,
            ports: ports,
            state: 'active'
        };
        this.vlans.push(vlan);
        return vlan;
    }

    removeVLAN(vlanId) {
        this.vlans = this.vlans.filter(v => v.id !== vlanId);
    }

    assignPortToVLAN(port, vlanId) {
        const vlan = this.vlans.find(v => v.id === vlanId);
        if (vlan && !vlan.ports.includes(port)) {
            vlan.ports.push(port);
        }
    }

    learnMAC(mac, port, vlan) {
        // Check port security
        if (this.portSecurity.enabled) {
            const portMacs = Array.from(this.macTable.values())
                .filter(entry => entry.port === port);
            
            if (portMacs.length >= this.portSecurity.maxMac && 
                !portMacs.find(e => e.mac === mac)) {
                
                // Port security violation
                const violation = {
                    port: port,
                    mac: mac,
                    time: new Date(),
                    action: this.portSecurity.violation
                };
                
                this.portSecurity.violations.push(violation);
                
                if (this.portSecurity.violation === 'shutdown') {
                    this.shutdownPort(port);
                }
                
                return false; // Violation occurred
            }
        }
        
        // Learn MAC address
        this.macTable.set(mac, { 
            port: port, 
            vlan: vlan, 
            timestamp: Date.now(),
            type: 'dynamic'
        });
        
        return true; // Successfully learned
    }

    lookupMAC(mac) {
        return this.macTable.get(mac);
    }

    ageOutMAC() {
        const now = Date.now();
        const timeout = 300000; // 5 minutes
        
        for (let [mac, entry] of this.macTable.entries()) {
            if (entry.type === 'dynamic' && now - entry.timestamp > timeout) {
                this.macTable.delete(mac);
            }
        }
    }

    shutdownPort(port) {
        const iface = this.interfaces.find(i => i.name === port);
        if (iface) {
            iface.status = 'err-disabled';
        }
    }

    enablePortSecurity(maxMac = 2, violation = 'restrict') {
        this.portSecurity.enabled = true;
        this.portSecurity.maxMac = maxMac;
        this.portSecurity.violation = violation;
    }

    enableDHCPSnooping(trustedPorts = []) {
        this.dhcpSnooping.enabled = true;
        this.dhcpSnooping.trustedPorts = trustedPorts;
    }

    enableARPInspection(trustedPorts = []) {
        this.arpInspection.enabled = true;
        this.arpInspection.trustedPorts = trustedPorts;
    }

    toJSON() {
        return {
            ...super.toJSON(),
            vlans: this.vlans,
            portSecurity: this.portSecurity,
            dhcpSnooping: this.dhcpSnooping
        };
    }
}

class Server extends NetworkDevice {
    constructor(id, name, x, y) {
        super(id, name, 'server', x, y);
        this.services = [];
        this.storage = {
            total: 1000, // GB
            used: 0
        };
        this.os = 'Linux';
    }

    addService(name, port, protocol, autoStart = true) {
        const service = {
            name: name,
            port: port,
            protocol: protocol,
            running: autoStart,
            connections: 0,
            startTime: autoStart ? Date.now() : null
        };
        this.services.push(service);
        return service;
    }

    startService(serviceName) {
        const service = this.services.find(s => s.name === serviceName);
        if (service) {
            service.running = true;
            service.startTime = Date.now();
        }
    }

    stopService(serviceName) {
        const service = this.services.find(s => s.name === serviceName);
        if (service) {
            service.running = false;
            service.startTime = null;
        }
    }

    isServiceRunning(port) {
        const service = this.services.find(s => s.port === port);
        return service && service.running;
    }

    acceptConnection(port) {
        const service = this.services.find(s => s.port === port && s.running);
        if (service) {
            service.connections++;
            return true;
        }
        return false;
    }

    toJSON() {
        return {
            ...super.toJSON(),
            services: this.services,
            storage: this.storage,
            os: this.os
        };
    }
}

class PC extends NetworkDevice {
    constructor(id, name, x, y) {
        super(id, name, 'pc', x, y);
        this.dhcp = true;
        this.applications = [];
        this.os = 'Windows';
    }

    enableDHCP() {
        this.dhcp = true;
        this.config.ipAddress = '';
    }

    disableDHCP(staticIP, subnetMask, gateway) {
        this.dhcp = false;
        this.config.ipAddress = staticIP;
        this.config.subnetMask = subnetMask;
        this.config.gateway = gateway;
    }

    installApplication(appName) {
        this.applications.push({
            name: appName,
            installed: Date.now()
        });
    }

    toJSON() {
        return {
            ...super.toJSON(),
            dhcp: this.dhcp,
            applications: this.applications,
            os: this.os
        };
    }
}

class Firewall extends NetworkDevice {
    constructor(id, name, x, y) {
        super(id, name, 'firewall', x, y);
        this.rules = [];
        this.zones = [];
        this.ips = {
            enabled: false,
            signatures: [],
            alerts: []
        };
        this.vpn = {
            enabled: false,
            tunnels: []
        };
    }

    addRule(rule) {
        this.rules.push({
            id: this.rules.length + 1,
            ...rule,
            hitCount: 0,
            enabled: true
        });
    }

    addZone(name, securityLevel, interfaces = []) {
        this.zones.push({
            name: name,
            securityLevel: securityLevel,
            interfaces: interfaces
        });
    }

    filterPacket(packet) {
        for (let rule of this.rules) {
            if (!rule.enabled) continue;
            
            if (this.matchesFirewallRule(packet, rule)) {
                rule.hitCount++;
                return {
                    action: rule.action,
                    ruleId: rule.id,
                    reason: rule.description || 'Firewall rule match'
                };
            }
        }
        
        // Default deny
        return {
            action: 'drop',
            ruleId: -1,
            reason: 'Implicit deny'
        };
    }

    matchesFirewallRule(packet, rule) {
        // Source zone check
        if (rule.sourceZone && packet.sourceZone !== rule.sourceZone) {
            return false;
        }

        // Destination zone check
        if (rule.destZone && packet.destZone !== rule.destZone) {
            return false;
        }

        // IP and port checks (similar to router ACL)
        if (rule.sourceIP && rule.sourceIP !== 'any' && packet.sourceIP !== rule.sourceIP) {
            return false;
        }

        if (rule.destIP && rule.destIP !== 'any' && packet.destIP !== rule.destIP) {
            return false;
        }

        if (rule.protocol && packet.protocol !== rule.protocol) {
            return false;
        }

        if (rule.port && packet.port !== rule.port) {
            return false;
        }

        return true;
    }

    enableIPS(signatures = []) {
        this.ips.enabled = true;
        this.ips.signatures = signatures;
    }

    detectIntrusion(packet) {
        if (!this.ips.enabled) return null;

        for (let signature of this.ips.signatures) {
            if (this.matchesSignature(packet, signature)) {
                const alert = {
                    time: Date.now(),
                    signature: signature.name,
                    severity: signature.severity,
                    packet: packet
                };
                this.ips.alerts.push(alert);
                return alert;
            }
        }

        return null;
    }

    matchesSignature(packet, signature) {
        // Simplified signature matching
        return signature.pattern && packet.payload && 
               packet.payload.includes(signature.pattern);
    }

    toJSON() {
        return {
            ...super.toJSON(),
            rules: this.rules,
            zones: this.zones,
            ips: this.ips
        };
    }
}

class Cloud extends NetworkDevice {
    constructor(id, name, x, y) {
        super(id, name, 'cloud', x, y);
        this.internetAccess = true;
        this.bandwidth = 10000; // Mbps
    }

    toJSON() {
        return {
            ...super.toJSON(),
            internetAccess: this.internetAccess,
            bandwidth: this.bandwidth
        };
    }
}

// Device Factory
class DeviceFactory {
    static createDevice(type, id, name, x, y) {
        switch(type) {
            case 'router':
                return new Router(id, name, x, y);
            case 'switch':
                return new Switch(id, name, x, y);
            case 'server':
                return new Server(id, name, x, y);
            case 'pc':
                return new PC(id, name, x, y);
            case 'firewall':
                return new Firewall(id, name, x, y);
            case 'cloud':
                return new Cloud(id, name, x, y);
            default:
                return new NetworkDevice(id, name, type, x, y);
        }
    }
}