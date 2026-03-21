// ============================================
// Network Simulation Engine - Enhanced
// ============================================

class NetworkSimulator {
    constructor() {
        this.devices = new Map();
        this.connections = [];
        this.packets = [];
        this.running = false;
        this.statistics = {
            packetsSent: 0,
            packetsReceived: 0,
            packetsDropped: 0,
            packetsBlocked: 0,
            aclHits: 0,
            portViolations: 0,
            attacksDetected: 0,
            attacksBlocked: 0,
            totalBandwidth: 0
        };
        this.eventLog = [];
        this.maxLogEntries = 1000;
        this.performanceInterval = null;
    }

    // Device Management
    addDevice(device) {
        this.devices.set(device.id, device);
        this.logEvent('info', `Device added: ${device.name} (${device.type})`);
        this.updateStatistics();
    }

    removeDevice(deviceId) {
        const device = this.devices.get(deviceId);
        if (device) {
            this.devices.delete(deviceId);
            // Remove connections involving this device
            this.connections = this.connections.filter(
                conn => conn.source !== deviceId && conn.target !== deviceId
            );
            this.logEvent('warning', `Device removed: ${device.name}`);
            this.updateStatistics();
        }
    }

    getDevice(deviceId) {
        return this.devices.get(deviceId);
    }

    getDevicesByType(type) {
        return Array.from(this.devices.values()).filter(d => d.type === type);
    }

    getAllDevices() {
        return Array.from(this.devices.values());
    }

    // Connection Management
    connectDevices(sourceId, targetId, bandwidth = 1000) {
        // Check if connection already exists
        const exists = this.connections.some(
            conn => (conn.source === sourceId && conn.target === targetId) ||
                    (conn.source === targetId && conn.target === sourceId)
        );

        if (exists) {
            this.logEvent('warning', 'Connection already exists');
            return false;
        }

        const connection = {
            id: `${sourceId}-${targetId}`,
            source: sourceId,
            target: targetId,
            bandwidth: bandwidth,
            latency: 1,
            status: 'up',
            utilization: 0,
            packetsTransmitted: 0,
            errors: 0
        };

        this.connections.push(connection);
        this.logEvent('success', `Connected ${sourceId} to ${targetId}`);
        this.updateStatistics();
        return true;
    }

    disconnectDevices(sourceId, targetId) {
        const index = this.connections.findIndex(
            conn => (conn.source === sourceId && conn.target === targetId) ||
                    (conn.source === targetId && conn.target === sourceId)
        );

        if (index !== -1) {
            this.connections.splice(index, 1);
            this.logEvent('info', `Disconnected ${sourceId} from ${targetId}`);
            this.updateStatistics();
            return true;
        }
        return false;
    }

    getConnections(deviceId = null) {
        if (deviceId) {
            return this.connections.filter(
                conn => conn.source === deviceId || conn.target === deviceId
            );
        }
        return this.connections;
    }

    // Path Finding (Enhanced with Dijkstra's Algorithm)
    findPath(sourceId, targetId) {
        const visited = new Set();
        const distances = new Map();
        const previous = new Map();
        const queue = [];

        // Initialize distances
        this.devices.forEach((device, id) => {
            distances.set(id, id === sourceId ? 0 : Infinity);
            queue.push(id);
        });

        while (queue.length > 0) {
            // Get node with minimum distance
            queue.sort((a, b) => distances.get(a) - distances.get(b));
            const current = queue.shift();

            if (current === targetId) break;
            if (visited.has(current)) continue;

            visited.add(current);

            // Get neighbors
            const neighbors = this.connections
                .filter(conn => 
                    (conn.source === current || conn.target === current) &&
                    conn.status === 'up'
                )
                .map(conn => conn.source === current ? conn.target : conn.source);

            for (let neighbor of neighbors) {
                if (visited.has(neighbor)) continue;

                const alt = distances.get(current) + 1; // hop count
                if (alt < distances.get(neighbor)) {
                    distances.set(neighbor, alt);
                    previous.set(neighbor, current);
                }
            }
        }

        // Reconstruct path
        if (!previous.has(targetId)) {
            return null; // No path found
        }

        const path = [];
        let current = targetId;
        while (current !== undefined) {
            path.unshift(current);
            current = previous.get(current);
        }

        return path;
    }

    // Find all paths (for redundancy analysis)
    findAllPaths(sourceId, targetId, maxDepth = 10) {
        const allPaths = [];
        const visited = new Set();

        const dfs = (current, target, path, depth) => {
            if (depth > maxDepth) return;
            if (current === target) {
                allPaths.push([...path]);
                return;
            }

            visited.add(current);
            path.push(current);

            const neighbors = this.connections
                .filter(conn => 
                    (conn.source === current || conn.target === current) &&
                    conn.status === 'up'
                )
                .map(conn => conn.source === current ? conn.target : conn.source);

            for (let neighbor of neighbors) {
                if (!visited.has(neighbor)) {
                    dfs(neighbor, target, path, depth + 1);
                }
            }

            path.pop();
            visited.delete(current);
        };

        dfs(sourceId, targetId, [], 0);
        return allPaths;
    }

    // Packet Simulation (Enhanced)
    sendPacket(sourceId, destId, protocol, port, payload = null) {
        const sourceDevice = this.getDevice(sourceId);
        const destDevice = this.getDevice(destId);

        if (!sourceDevice || !destDevice) {
            this.logEvent('error', 'Source or destination device not found');
            return null;
        }

        const packet = {
            id: `pkt-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            sourceId: sourceId,
            destId: destId,
            sourceIP: sourceDevice.config.ipAddress,
            destIP: destDevice.config.ipAddress,
            protocol: protocol,
            port: port,
            payload: payload,
            ttl: 64,
            size: 1500, // bytes
            timestamp: Date.now(),
            status: 'created',
            path: [],
            hops: [],
            blocked: false,
            blockReason: '',
            latency: 0
        };

        // Find path
        const path = this.findPath(sourceId, destId);

        if (!path) {
            packet.status = 'failed';
            packet.blockReason = 'No route to destination';
            this.statistics.packetsDropped++;
            this.logEvent('error', `Packet failed: No route from ${sourceId} to ${destId}`);
            return packet;
        }

        packet.path = path;
        this.packets.push(packet);
        this.statistics.packetsSent++;

        // Process packet asynchronously
        this.processPacket(packet);

        return packet;
    }

    // Process packet through network (Enhanced)
    async processPacket(packet) {
        let currentHop = 0;
        const startTime = Date.now();

        const processNextHop = async () => {
            if (currentHop >= packet.path.length) {
                packet.status = 'delivered';
                packet.latency = Date.now() - startTime;
                this.statistics.packetsReceived++;
                this.logEvent('success', `Packet delivered to ${packet.destId} (${packet.latency}ms)`);
                
                // Accept connection on destination if it's a server
                const destDevice = this.getDevice(packet.destId);
                if (destDevice instanceof Server) {
                    destDevice.acceptConnection(packet.port);
                }
                return;
            }

            const deviceId = packet.path[currentHop];
            const device = this.getDevice(deviceId);
            packet.hops.push({
                deviceId: deviceId,
                timestamp: Date.now(),
                action: 'forwarded'
            });

            // Decrement TTL
            packet.ttl--;
            if (packet.ttl <= 0) {
                packet.status = 'expired';
                packet.blockReason = 'TTL exceeded';
                this.statistics.packetsDropped++;
                this.logEvent('error', `Packet TTL exceeded at ${device.name}`);
                return;
            }

            // Check security at each hop
            if (device instanceof Router) {
                // Apply NAT if enabled
                if (device.nat.enabled) {
                    packet.sourceIP = device.translateAddress(packet.sourceIP);
                }

                // Check ACLs
                const aclResult = device.checkACL(packet);
                if (aclResult.action === 'deny') {
                    packet.blocked = true;
                    packet.blockReason = `Blocked by ACL ${aclResult.aclName} on ${device.name}`;
                    packet.status = 'blocked';
                    this.statistics.packetsBlocked++;
                    this.statistics.aclHits++;
                    this.logEvent('blocked', packet.blockReason);
                    return;
                }

                // Route lookup
                const route = device.findRoute(packet.destIP);
                if (!route && currentHop < packet.path.length - 1) {
                    packet.status = 'failed';
                    packet.blockReason = `No route at ${device.name}`;
                    this.statistics.packetsDropped++;
                    this.logEvent('error', packet.blockReason);
                    return;
                }
            }

            if (device instanceof Firewall) {
                // Check firewall rules
                const fwResult = device.filterPacket(packet);
                if (fwResult.action === 'drop') {
                    packet.blocked = true;
                    packet.blockReason = `Blocked by firewall ${device.name}: ${fwResult.reason}`;
                    packet.status = 'blocked';
                    this.statistics.packetsBlocked++;
                    this.logEvent('blocked', packet.blockReason);
                    return;
                }

                // Check IPS
                const intrusion = device.detectIntrusion(packet);
                if (intrusion) {
                    this.statistics.attacksDetected++;
                    if (intrusion.severity === 'high') {
                        packet.blocked = true;
                        packet.blockReason = `IPS alert: ${intrusion.signature}`;
                        packet.status = 'blocked';
                        this.statistics.attacksBlocked++;
                        this.logEvent('blocked', packet.blockReason);
                        return;
                    } else {
                        this.logEvent('warning', `IPS alert: ${intrusion.signature} (allowed)`);
                    }
                }
            }

            if (device instanceof Switch) {
                // Learn MAC address
                const fakeMac = `00:${Math.random().toString(16).substr(2, 2)}:` +
                              `${Math.random().toString(16).substr(2, 2)}:` +
                              `${Math.random().toString(16).substr(2, 2)}:` +
                              `${Math.random().toString(16).substr(2, 2)}:` +
                              `${Math.random().toString(16).substr(2, 2)}`;
                
                const learned = device.learnMAC(fakeMac, 'fa0/1', 1);
                if (!learned) {
                    this.statistics.portViolations++;
                    // Don't block for demonstration, just log
                    this.logEvent('warning', `Port security violation on ${device.name}`);
                }

                // Age out old MAC entries periodically
                if (Math.random() < 0.1) {
                    device.ageOutMAC();
                }
            }

            // Check if destination is a server
            if (currentHop === packet.path.length - 1 && device instanceof Server) {
                if (!device.isServiceRunning(packet.port)) {
                    packet.status = 'rejected';
                    packet.blockReason = `Service not running on port ${packet.port}`;
                    this.statistics.packetsDropped++;
                    this.logEvent('warning', packet.blockReason);
                    return;
                }
            }

            // Update connection utilization
            if (currentHop < packet.path.length - 1) {
                const nextHop = packet.path[currentHop + 1];
                const conn = this.connections.find(c => 
                    (c.source === deviceId && c.target === nextHop) ||
                    (c.target === deviceId && c.source === nextHop)
                );
                if (conn) {
                    conn.packetsTransmitted++;
                    conn.utilization = Math.min(100, conn.utilization + 0.1);
                }
            }

            // Packet passes through this hop
            this.logEvent('info', `Packet passed through ${device.name}`);

            currentHop++;
            
            // Simulate propagation delay
            setTimeout(processNextHop, 100);
        };

        await processNextHop();
    }

    // Traceroute simulation
    async traceroute(sourceId, destId) {
        const path = this.findPath(sourceId, destId);
        
        if (!path) {
            this.logEvent('error', 'No route to destination');
            return null;
        }

        const trace = [];
        for (let i = 0; i < path.length; i++) {
            const device = this.getDevice(path[i]);
            const hop = {
                hop: i + 1,
                deviceId: device.id,
                deviceName: device.name,
                deviceType: device.type,
                ip: device.config.ipAddress,
                latency: (i + 1) * 10 // Simulated latency
            };
            trace.push(hop);
            
            // Log each hop
            this.logEvent('info', `Hop ${i + 1}: ${device.name} (${device.config.ipAddress})`);
            
            // Simulate delay
            await new Promise(resolve => setTimeout(resolve, 200));
        }

        return trace;
    }

    // Event Logging
    logEvent(type, message) {
        const event = {
            id: this.eventLog.length + 1,
            timestamp: new Date(),
            type: type,
            message: message
        };

        this.eventLog.push(event);

        // Limit log size
        if (this.eventLog.length > this.maxLogEntries) {
            this.eventLog.shift();
        }

        // Dispatch custom event for UI
        window.dispatchEvent(new CustomEvent('networkEvent', { detail: event }));
    }

    getEventLog(filter = null, limit = 100) {
        let logs = this.eventLog;

        if (filter) {
            logs = logs.filter(e => e.type === filter);
        }

        return logs.slice(-limit);
    }

    clearEventLog() {
        this.eventLog = [];
        this.logEvent('info', 'Event log cleared');
    }

    // Simulation Control
    start() {
        this.running = true;
        this.logEvent('success', 'Simulation started');
        
        // Start performance monitoring
        this.performanceInterval = setInterval(() => {
            this.updatePerformanceMetrics();
        }, 5000);
    }

    stop() {
        this.running = false;
        this.logEvent('warning', 'Simulation paused');
        
        if (this.performanceInterval) {
            clearInterval(this.performanceInterval);
        }
    }

    reset() {
        this.packets = [];
        this.statistics = {
            packetsSent: 0,
            packetsReceived: 0,
            packetsDropped: 0,
            packetsBlocked: 0,
            aclHits: 0,
            portViolations: 0,
            attacksDetected: 0,
            attacksBlocked: 0,
            totalBandwidth: 0
        };
        this.clearEventLog();
        this.logEvent('info', 'Simulation reset');
    }

    // Performance Metrics
    updatePerformanceMetrics() {
        this.devices.forEach(device => {
            device.updatePerformance();
        });

        // Update connection utilization decay
        this.connections.forEach(conn => {
            conn.utilization = Math.max(0, conn.utilization - 1);
        });

        // Calculate total bandwidth
        this.statistics.totalBandwidth = this.connections.reduce(
            (sum, conn) => sum + (conn.bandwidth * conn.utilization / 100), 
            0
        );
    }

    // Statistics
    getStatistics() {
        return {
            ...this.statistics,
            totalDevices: this.devices.size,
            activeDevices: Array.from(this.devices.values()).filter(d => d.status === 'online').length,
            totalConnections: this.connections.length,
            avgLatency: this.calculateAverageLatency()
        };
    }

    updateStatistics() {
        window.dispatchEvent(new CustomEvent('statisticsUpdate', { 
            detail: this.getStatistics() 
        }));
    }

    calculateAverageLatency() {
        const delivered = this.packets.filter(p => p.status === 'delivered');
        if (delivered.length === 0) return 0;
        
        const totalLatency = delivered.reduce((sum, p) => sum + p.latency, 0);
        return Math.round(totalLatency / delivered.length);
    }

    // Configuration Export/Import
    exportConfig() {
        const config = {
            version: '2.0',
            timestamp: new Date().toISOString(),
            devices: Array.from(this.devices.values()).map(d => d.toJSON()),
            connections: this.connections.map(c => ({
                source: c.source,
                target: c.target,
                bandwidth: c.bandwidth
            }))
        };

        return JSON.stringify(config, null, 2);
    }

    importConfig(configJson) {
        try {
            const config = JSON.parse(configJson);

            // Clear existing network
            this.devices.clear();
            this.connections = [];
            this.reset();

            // Import devices
            config.devices.forEach(deviceData => {
                const device = DeviceFactory.createDevice(
                    deviceData.type,
                    deviceData.id,
                    deviceData.name,
                    deviceData.x,
                    deviceData.y
                );

                // Restore configuration
                device.config = deviceData.config;
                device.interfaces = deviceData.interfaces || [];
                device.status = deviceData.status || 'online';

                // Restore type-specific data
                if (device instanceof Router && deviceData.routingTable) {
                    device.routingTable = deviceData.routingTable;
                    device.acls = deviceData.acls || [];
                    device.nat = deviceData.nat || device.nat;
                }

                if (device instanceof Switch && deviceData.vlans) {
                    device.vlans = deviceData.vlans;
                    device.portSecurity = deviceData.portSecurity || device.portSecurity;
                }

                if (device instanceof Server && deviceData.services) {
                    device.services = deviceData.services;
                }

                this.addDevice(device);
            });

            // Import connections
            config.connections.forEach(conn => {
                this.connectDevices(conn.source, conn.target, conn.bandwidth);
            });

            this.logEvent('success', 'Configuration imported successfully');
            return true;

        } catch (error) {
            this.logEvent('error', `Failed to import configuration: ${error.message}`);
            console.error('Import error:', error);
            return false;
        }
    }

    // Network Analysis
    analyzeTopology() {
        const analysis = {
            deviceCount: this.devices.size,
            connectionCount: this.connections.length,
            redundancy: this.checkRedundancy(),
            bottlenecks: this.findBottlenecks(),
            isolatedDevices: this.findIsolatedDevices(),
            securityScore: this.calculateSecurityScore()
        };

        return analysis;
    }

    checkRedundancy() {
        const redundantPaths = [];
        const devices = Array.from(this.devices.keys());

        for (let i = 0; i < devices.length; i++) {
            for (let j = i + 1; j < devices.length; j++) {
                const paths = this.findAllPaths(devices[i], devices[j]);
                if (paths.length > 1) {
                    redundantPaths.push({
                        source: devices[i],
                        target: devices[j],
                        pathCount: paths.length
                    });
                }
            }
        }

        return redundantPaths;
    }

    findBottlenecks() {
        return this.connections
            .filter(conn => conn.utilization > 80)
            .map(conn => ({
                connection: conn.id,
                utilization: conn.utilization,
                bandwidth: conn.bandwidth
            }));
    }

    findIsolatedDevices() {
        return Array.from(this.devices.values())
            .filter(device => {
                const conns = this.getConnections(device.id);
                return conns.length === 0;
            })
            .map(device => device.id);
    }

    calculateSecurityScore() {
        let score = 100;
        const devices = Array.from(this.devices.values());

        // Check for firewalls
        const firewalls = devices.filter(d => d instanceof Firewall);
        if (firewalls.length === 0) score -= 20;

        // Check for ACLs on routers
        const routers = devices.filter(d => d instanceof Router);
        const routersWithACLs = routers.filter(r => r.acls.length > 0);
        if (routersWithACLs.length < routers.length) {
            score -= 15;
        }

        // Check for port security on switches
        const switches = devices.filter(d => d instanceof Switch);
        const switchesWithPortSec = switches.filter(s => s.portSecurity.enabled);
        if (switchesWithPortSec.length < switches.length) {
            score -= 15;
        }

        // Check for NAT on edge routers
        const edgeRouters = routers.filter(r => 
            r.name.toLowerCase().includes('edge') || 
            r.name.toLowerCase().includes('border')
        );
        const natEnabled = edgeRouters.filter(r => r.nat.enabled);
        if (natEnabled.length < edgeRouters.length) {
            score -= 10;
        }

        return Math.max(0, score);
    }
}

// Initialize global network simulator
const networkSimulator = new NetworkSimulator();