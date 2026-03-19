// Device Classes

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
            hostname: name
        };
    }

    addInterface(interfaceName, ipAddress) {
        this.interfaces.push({
            name: interfaceName,
            ipAddress: ipAddress,
            status: 'up'
        });
    }

    configure(config) {
        this.config = { ...this.config, ...config };
    }

    getConfig() {
        return this.config;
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
            outside: []
        };
    }

    addRoute(network, mask, nextHop) {
        this.routingTable.push({
            network: network,
            mask: mask,
            nextHop: nextHop
        });
    }

    addACL(name, rules) {
        this.acls.push({
            name: name,
            rules: rules
        });
    }

    checkACL(packet) {
        for (let acl of this.acls) {
            for (let rule of acl.rules) {
                if (this.matchesRule(packet, rule)) {
                    return rule.action; // 'permit' or 'deny'
                }
            }
        }
        return 'permit'; // Default permit
    }

    matchesRule(packet, rule) {
        // Simplified ACL matching
        if (rule.sourceIP && packet.sourceIP !== rule.sourceIP) return false;
        if (rule.destIP && packet.destIP !== rule.destIP) return false;
        if (rule.protocol && packet.protocol !== rule.protocol) return false;
        if (rule.port && packet.port !== rule.port) return false;
        return true;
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
            violations: []
        };
    }

    addVLAN(vlanId, name) {
        this.vlans.push({
            id: vlanId,
            name: name,
            ports: []
        });
    }

    learnMAC(mac, port, vlan) {
        if (this.portSecurity.enabled) {
            const portMacs = Array.from(this.macTable.values())
                .filter(entry => entry.port === port);
            
            if (portMacs.length >= this.portSecurity.maxMac) {
                this.portSecurity.violations.push({
                    port: port,
                    mac: mac,
                    time: new Date()
                });
                return false; // Violation
            }
        }
        
        this.macTable.set(mac, { port: port, vlan: vlan });
        return true;
    }
}

class Server extends NetworkDevice {
    constructor(id, name, x, y) {
        super(id, name, 'server', x, y);
        this.services = [];
    }

    addService(name, port, protocol) {
        this.services.push({
            name: name,
            port: port,
            protocol: protocol,
            running: true
        });
    }

    isServiceRunning(port) {
        const service = this.services.find(s => s.port === port);
        return service && service.running;
    }
}

class PC extends NetworkDevice {
    constructor(id, name, x, y) {
        super(id, name, 'pc', x, y);
        this.dhcp = true;
    }
}

class Firewall extends NetworkDevice {
    constructor(id, name, x, y) {
        super(id, name, 'firewall', x, y);
        this.rules = [];
    }

    addRule(rule) {
        this.rules.push(rule);
    }

    filterPacket(packet) {
        for (let rule of this.rules) {
            if (this.matchesFirewallRule(packet, rule)) {
                return rule.action;
            }
        }
        return 'drop'; // Default drop
    }

    matchesFirewallRule(packet, rule) {
        // Firewall rule matching logic
        return true; // Simplified
    }
}