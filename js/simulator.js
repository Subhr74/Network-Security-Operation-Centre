// Packet Simulation and Animation

class PacketSimulator {
    constructor(canvas, networkSimulator) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.network = networkSimulator;
        this.animatingPackets = [];
        this.animationFrame = null;
    }

    // Start animation loop
    startAnimation() {
        const animate = () => {
            this.updatePackets();
            this.animationFrame = requestAnimationFrame(animate);
        };
        animate();
    }

    // Stop animation
    stopAnimation() {
        if (this.animationFrame) {
            cancelAnimationFrame(this.animationFrame);
        }
    }

    // Send animated packet
    sendAnimatedPacket(sourceId, destId, protocol, port) {
        const packet = this.network.sendPacket(sourceId, destId, protocol, port);
        
        if (packet.path && packet.path.length > 1) {
            const animPacket = {
                packet: packet,
                currentHopIndex: 0,
                progress: 0,
                speed: 0.02, // Animation speed
                positions: this.calculatePathPositions(packet.path)
            };
            
            this.animatingPackets.push(animPacket);
        }
    }

    // Calculate positions along path
    calculatePathPositions(path) {
        const positions = [];
        
        for (let deviceId of path) {
            const device = this.network.getDevice(deviceId);
            if (device) {
                positions.push({ x: device.x, y: device.y });
            }
        }
        
        return positions;
    }

    // Update packet animations
    updatePackets() {
        // Clear previous drawings
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Update and draw each packet
        for (let i = this.animatingPackets.length - 1; i >= 0; i--) {
            const animPacket = this.animatingPackets[i];
            
            // Update position
            animPacket.progress += animPacket.speed;
            
            if (animPacket.progress >= 1) {
                // Move to next hop
                animPacket.progress = 0;
                animPacket.currentHopIndex++;
                
                // Check if packet reached destination or was blocked
                if (animPacket.currentHopIndex >= animPacket.positions.length - 1 || 
                    animPacket.packet.blocked) {
                    // Remove completed packet
                    this.animatingPackets.splice(i, 1);
                    continue;
                }
            }
            
            // Calculate current position
            const currentPos = animPacket.positions[animPacket.currentHopIndex];
            const nextPos = animPacket.positions[animPacket.currentHopIndex + 1];
            
            const x = currentPos.x + (nextPos.x - currentPos.x) * animPacket.progress;
            const y = currentPos.y + (nextPos.y - currentPos.y) * animPacket.progress;
            
            // Draw packet
            this.drawPacket(x, y, animPacket.packet);
        }
    }

    // Draw packet on canvas
    drawPacket(x, y, packet) {
        const radius = 8;
        
        // Choose color based on status
        let color = '#0d6efd'; // Blue - in transit
        if (packet.blocked) {
            color = '#dc3545'; // Red - blocked
        } else if (packet.status === 'delivered') {
            color = '#198754'; // Green - delivered
        }
        
        // Draw packet circle
        this.ctx.beginPath();
        this.ctx.arc(x, y, radius, 0, Math.PI * 2);
        this.ctx.fillStyle = color;
        this.ctx.fill();
        
        // Draw glow effect
        this.ctx.shadowBlur = 15;
        this.ctx.shadowColor = color;
        this.ctx.fill();
        this.ctx.shadowBlur = 0;
        
        // Draw protocol label
        this.ctx.fillStyle = '#fff';
        this.ctx.font = '8px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.fillText(packet.protocol.toUpperCase(), x, y + 3);
    }

    // Visual effect for blocked packet
    showBlockedEffect(x, y) {
        const maxRadius = 50;
        let radius = 10;
        
        const animate = () => {
            this.ctx.beginPath();
            this.ctx.arc(x, y, radius, 0, Math.PI * 2);
            this.ctx.strokeStyle = `rgba(220, 53, 69, ${1 - radius / maxRadius})`;
            this.ctx.lineWidth = 3;
            this.ctx.stroke();
            
            radius += 2;
            
            if (radius < maxRadius) {
                requestAnimationFrame(animate);
            }
        };
        
        animate();
    }
}

// Will be initialized after canvas is ready
let packetSimulator;