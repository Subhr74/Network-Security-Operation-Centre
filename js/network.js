// Network Simulation Engine

class NetworkSimulator {
    constructor() {
        this.devices = new Map();
        this.connections = [];
        this.packets = [];
        this.running = false;
        this.statistics = {
            packetsSent: 0,
            packetsBlocked: 0,
            aclHits: 0,
            portViolations: 0
        };
    }

    // Add device to network
    addDevice(device) {
        this.devices.set(device.id, device);
        console.log(`Added device: ${device.name} (${device.type})`);
    }

    // Remove device from network
    removeDevice(deviceId) {
        this.devices.delete(deviceId);
        // Remove connections involving this device
        this.connections = this.connections.filter(
            conn => conn.source !== deviceId && conn.target !== deviceId
        );
    }

    // Connect two devices
    connectDevices(sourceId, targetId) {
        const connection = {
            id: `${sourceId}-${targetId}`,
            source: sourceId,
            target: targetId,
            bandwidth: 1000, // Mbps
            latency: 1, // ms
            status: 'up'
        };
        this.connections.push(connection);
        console.log(`Connected ${sourceId} to ${targetId}`);
    }

    // Get device by ID
    getDevice(deviceId) {
        return this.devices.get(deviceId);
    }

    // Get all devices of a specific type
    getDevicesByType(type) {
        return Array.from(this.devices.values()).filter(d => d.type === type);
    }

    // Find path between two devices
    findPath(sourceId, targetId) {
        const visited = new Set();
        const path = [];
        
        const dfs = (currentId) => {
            if (currentId === targetId) {
                return true;
            }
            
            visited.add(currentId);
            path.push(currentId);
            
            // Find connected devices
            const connectedDevices = this.connections
                .filter(conn => conn.source === currentId || conn.target === currentId)
                .map(conn => conn.source === currentId ? conn.target : conn.source)
                .filter(id => !visited.has(id));
            
            for (let nextId of connectedDevices) {
                if (dfs(nextId)) {
                    return true;
                }
            }
            
            path.pop();
            return false;
        };
        
        if (dfs(sourceId)) {
            path.push(targetId);
            return path;
        }
        
        return null; // No path found
    }

    // Send packet through network
    sendPacket(sourceId, destId, protocol, port) {
        const packet = {
            id: `pkt-${Date.now()}-${Math.random()}`,
            sourceId: sourceId,
            destId: destId,
            sourceIP: this.getDevice(sourceId).config.ipAddress,
            destIP: this.getDevice(destId).config.ipAddress,
            protocol: protocol,
            port: port,
            ttl: 64,
            status: 'in-transit',
            path: [],
            blocked: false,
            blockReason: ''
        };

        // Find path
        const path = this.findPath(sourceId, destId);
        
        if (!path) {
            packet.status = 'failed';
            packet.blockReason = 'No route to destination';
            this.logEvent('error', `Packet failed: No route from ${sourceId} to ${destId}`);
            return packet;
        }

        packet.path = path;
        this.packets.push(packet);
        this.statistics.packetsSent++;

        // Process packet through each hop
        this.processPacket(packet);

        return packet;
    }

    // Process packet through network devices
    processPacket(packet) {
        let currentHop = 0;
        
        const processNextHop = () => {
            if (currentHop >= packet.path.length) {
                packet.status = 'delivered';
                this.logEvent('success', `Packet delivered to ${packet.destId}`);
                return;
            }

            const deviceId = packet.path[currentHop];
            const device = this.getDevice(deviceId);

            // Check security at each hop
            if (device instanceof Router) {
                const aclResult = device.checkACL(packet);
                if (aclResult === 'deny') {
                    packet.blocked = true;
                    packet.blockReason = `Blocked by ACL on ${device.name}`;
                    packet.status = 'blocked';
                    this.statistics.packetsBlocked++;
                    this.statistics.aclHits++;
                    this.logEvent('blocked', `Packet blocked by ACL on ${device.name}`);
                    return;
                }
            }

            if (device instanceof Firewall) {
                const fwResult = device.filterPacket(packet);
                if (fwResult === 'drop') {
                    packet.blocked = true;
                    packet.blockReason = `Blocked by firewall ${device.name}`;
                    packet.status = 'blocked';
                    this.statistics.packetsBlocked++;
                    this.logEvent('blocked', `Packet blocked by firewall ${device.name}`);
                    return;
                }
            }

            // Packet passes through
            this.logEvent('info', `Packet passed through ${device.name}`);
            
            currentHop++;
            setTimeout(processNextHop, 500); // Simulate propagation delay
        };

        processNextHop();
    }

    // Log event
    logEvent(type, message) {
        const event = {
            timestamp: new Date(),
            type: type,
            message: message
        };
        
        // Dispatch custom event for UI to handle
        window.dispatchEvent(new CustomEvent('networkEvent', { detail: event }));
    }

    // Start simulation
    start() {
        this.running = true;
        this.logEvent('info', 'Simulation started');
    }

    // Stop simulation
    stop() {
        this.running = false;
        this.logEvent('info', 'Simulation paused');
    }

    // Reset simulation
    reset() {
        this.packets = [];
        this.statistics = {
            packetsSent: 0,
            packetsBlocked: 0,
            aclHits: 0,
            portViolations: 0
        };
        this.logEvent('info', 'Simulation reset');
    }

    // Get statistics
    getStatistics() {
        return this.statistics;
    }

    // Export network configuration
    exportConfig() {
        const config = {
            devices: Array.from(this.devices.values()).map(d => ({
                id: d.id,
                name: d.name,
                type: d.type,
                x: d.x,
                y: d.y,
                config: d.config,
                interfaces: d.interfaces
            })),
            connections: this.connections
        };
        return JSON.stringify(config, null, 2);
    }

    // Import network configuration
    importConfig(configJson) {
        try {
            const config = JSON.parse(configJson);
            
            // Clear existing network
            this.devices.clear();
            this.connections = [];

            // Import devices
            config.devices.forEach(deviceData => {
                let device;
                switch(deviceData.type) {
                    case 'router':
                        device = new Router(deviceData.id, deviceData.name, deviceData.x, deviceData.y);
                        break;
                    case 'switch':
                        device = new Switch(deviceData.id, deviceData.name, deviceData.x, deviceData.y);
                        break;
                    case 'server':
                        device = new Server(deviceData.id, deviceData.name, deviceData.x, deviceData.y);
                        break;
                    case 'pc':
                        device = new PC(deviceData.id, deviceData.name, deviceData.x, deviceData.y);
                        break;
                    case 'firewall':
                        device = new Firewall(deviceData.id, deviceData.name, deviceData.x, deviceData.y);
                        break;
                }
                
                if (device) {
                    device.config = deviceData.config;
                    device.interfaces = deviceData.interfaces;
                    this.addDevice(device);
                }
            });

            // Import connections
            config.connections.forEach(conn => {
                this.connectDevices(conn.source, conn.target);
            });

            this.logEvent('success', 'Configuration imported successfully');
            return true;
        } catch (error) {
            this.logEvent('error', `Failed to import configuration: ${error.message}`);
            return false;
        }
    }
}

// Initialize global network simulator
const networkSimulator = new NetworkSimulator();