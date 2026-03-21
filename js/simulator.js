// ============================================
// Packet Simulator and Animation - Enhanced
// ============================================

class PacketSimulator {
    constructor(canvas, networkSimulator) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.network = networkSimulator;
        this.animatingPackets = [];
        this.animationFrame = null;
        this.isAnimating = false;
        this.particleEffects = [];
        this.zoom = 1;
        this.offsetX = 0;
        this.offsetY = 0;
    }

    // Start animation loop
    startAnimation() {
        if (this.isAnimating) return;
        
        this.isAnimating = true;
        const animate = () => {
            if (!this.isAnimating) return;
            
            this.updatePackets();
            this.updateParticleEffects();
            this.animationFrame = requestAnimationFrame(animate);
        };
        animate();
    }

    // Stop animation
    stopAnimation() {
        this.isAnimating = false;
        if (this.animationFrame) {
            cancelAnimationFrame(this.animationFrame);
            this.animationFrame = null;
        }
    }

    // Send animated packet
    sendAnimatedPacket(sourceId, destId, protocol, port, count = 1) {
        for (let i = 0; i < count; i++) {
            setTimeout(() => {
                const packet = this.network.sendPacket(sourceId, destId, protocol, port);
                
                if (packet && packet.path && packet.path.length > 1) {
                    const animPacket = {
                        packet: packet,
                        currentHopIndex: 0,
                        progress: 0,
                        speed: 0.015 + (Math.random() * 0.01), // Varied speed
                        positions: this.calculatePathPositions(packet.path),
                        color: this.getPacketColor(protocol),
                        size: 10 + (Math.random() * 5),
                        trail: []
                    };
                    
                    this.animatingPackets.push(animPacket);
                }
            }, i * 100); // Stagger packet sending
        }
    }

    // Calculate positions along path
    calculatePathPositions(path) {
        const positions = [];
        
        for (let deviceId of path) {
            const device = this.network.getDevice(deviceId);
            if (device) {
                positions.push({ 
                    x: device.x, 
                    y: device.y,
                    deviceId: deviceId 
                });
            }
        }
        
        return positions;
    }

    // Get packet color based on protocol
    getPacketColor(protocol) {
        const colors = {
            'http': '#0d6efd',
            'https': '#198754',
            'ssh': '#6f42c1',
            'telnet': '#fd7e14',
            'ftp': '#20c997',
            'dns': '#0dcaf0',
            'icmp': '#ffc107',
            'smtp': '#d63384'
        };
        return colors[protocol] || '#6c757d';
    }

    // Update packet animations
    updatePackets() {
        for (let i = this.animatingPackets.length - 1; i >= 0; i--) {
            const animPacket = this.animatingPackets[i];
            
            // Update position
            animPacket.progress += animPacket.speed;
            
            if (animPacket.progress >= 1) {
                // Move to next hop
                animPacket.progress = 0;
                animPacket.currentHopIndex++;
                
                // Create particle effect at hop
                this.createHopEffect(
                    animPacket.positions[animPacket.currentHopIndex - 1].x,
                    animPacket.positions[animPacket.currentHopIndex - 1].y,
                    animPacket.color
                );
                
                // Check if packet reached destination or was blocked
                if (animPacket.currentHopIndex >= animPacket.positions.length - 1) {
                    // Destination reached
                    this.createDeliveryEffect(
                        animPacket.positions[animPacket.currentHopIndex].x,
                        animPacket.positions[animPacket.currentHopIndex].y,
                        animPacket.packet.blocked ? '#dc3545' : '#198754'
                    );
                    this.animatingPackets.splice(i, 1);
                    continue;
                }
                
                if (animPacket.packet.blocked) {
                    // Packet was blocked
                    this.createBlockedEffect(
                        animPacket.positions[animPacket.currentHopIndex].x,
                        animPacket.positions[animPacket.currentHopIndex].y
                    );
                    this.animatingPackets.splice(i, 1);
                    continue;
                }
            }
            
            // Calculate current position
            const currentPos = animPacket.positions[animPacket.currentHopIndex];
            const nextPos = animPacket.positions[animPacket.currentHopIndex + 1];
            
            const x = currentPos.x + (nextPos.x - currentPos.x) * animPacket.progress;
            const y = currentPos.y + (nextPos.y - currentPos.y) * animPacket.progress;
            
            // Add to trail
            animPacket.trail.push({ x, y });
            if (animPacket.trail.length > 10) {
                animPacket.trail.shift();
            }
            
            // Draw packet with trail
            this.drawPacketWithTrail(x, y, animPacket);
        }
    }

    // Draw packet with trail effect
    drawPacketWithTrail(x, y, animPacket) {
        const ctx = this.ctx;
        
        // Draw trail
        if (animPacket.trail.length > 1) {
            ctx.beginPath();
            ctx.moveTo(animPacket.trail[0].x, animPacket.trail[0].y);
            
            for (let i = 1; i < animPacket.trail.length; i++) {
                ctx.lineTo(animPacket.trail[i].x, animPacket.trail[i].y);
            }
            
            const gradient = ctx.createLinearGradient(
                animPacket.trail[0].x, animPacket.trail[0].y,
                x, y
            );
            gradient.addColorStop(0, 'transparent');
            gradient.addColorStop(1, animPacket.color + '40');
            
            ctx.strokeStyle = gradient;
            ctx.lineWidth = 3;
            ctx.stroke();
        }
        
        // Draw packet
        this.drawPacket(x, y, animPacket);
    }

    // Draw individual packet
    drawPacket(x, y, animPacket) {
        const ctx = this.ctx;
        const packet = animPacket.packet;
        const radius = animPacket.size;
        
        // Choose color based on status
        let color = animPacket.color;
        if (packet.blocked) {
            color = '#dc3545';
        } else if (packet.status === 'delivered') {
            color = '#198754';
        }
        
        // Draw outer glow
        ctx.save();
        ctx.shadowBlur = 20;
        ctx.shadowColor = color;
        
        // Draw main circle
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
        
        ctx.shadowBlur = 0;
        ctx.restore();
        
        // Draw inner circle
        ctx.beginPath();
        ctx.arc(x, y, radius * 0.6, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
        ctx.fill();
        
        // Draw protocol label
        ctx.fillStyle = '#000';
        ctx.font = 'bold 8px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(packet.protocol.toUpperCase(), x, y);
        
        // Draw pulse effect
        const pulseRadius = radius + Math.sin(Date.now() / 200) * 3;
        ctx.beginPath();
        ctx.arc(x, y, pulseRadius, 0, Math.PI * 2);
        ctx.strokeStyle = color + '40';
        ctx.lineWidth = 2;
        ctx.stroke();
    }

    // Particle effects
    createHopEffect(x, y, color) {
        for (let i = 0; i < 8; i++) {
            const angle = (Math.PI * 2 / 8) * i;
            const speed = 2 + Math.random() * 2;
            
            this.particleEffects.push({
                x: x,
                y: y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                life: 1.0,
                color: color,
                size: 3
            });
        }
    }

    createDeliveryEffect(x, y, color) {
        for (let i = 0; i < 20; i++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = 3 + Math.random() * 4;
            
            this.particleEffects.push({
                x: x,
                y: y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                life: 1.0,
                color: color,
                size: 4 + Math.random() * 3
            });
        }
    }

    createBlockedEffect(x, y) {
        // Create X mark effect
        for (let i = 0; i < 4; i++) {
            const angle = (Math.PI / 4) + (Math.PI / 2) * i;
            const speed = 4;
            
            this.particleEffects.push({
                x: x,
                y: y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                life: 1.0,
                color: '#dc3545',
                size: 5,
                shape: 'x'
            });
        }
    }

    updateParticleEffects() {
        const ctx = this.ctx;
        
        for (let i = this.particleEffects.length - 1; i >= 0; i--) {
            const particle = this.particleEffects[i];
            
            // Update position
            particle.x += particle.vx;
            particle.y += particle.vy;
            particle.life -= 0.02;
            
            // Remove dead particles
            if (particle.life <= 0) {
                this.particleEffects.splice(i, 1);
                continue;
            }
            
            // Draw particle
            ctx.save();
            ctx.globalAlpha = particle.life;
            
            if (particle.shape === 'x') {
                ctx.strokeStyle = particle.color;
                ctx.lineWidth = 3;
                ctx.beginPath();
                ctx.moveTo(particle.x - particle.size, particle.y - particle.size);
                ctx.lineTo(particle.x + particle.size, particle.y + particle.size);
                ctx.moveTo(particle.x + particle.size, particle.y - particle.size);
                ctx.lineTo(particle.x - particle.size, particle.y + particle.size);
                ctx.stroke();
            } else {
                ctx.beginPath();
                ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
                ctx.fillStyle = particle.color;
                ctx.fill();
            }
            
            ctx.restore();
        }
    }

    // Traceroute visualization
    async visualizeTraceroute(sourceId, destId) {
        const trace = await this.network.traceroute(sourceId, destId);
        
        if (!trace) return;
        
        for (let hop of trace) {
            const device = this.network.getDevice(hop.deviceId);
            if (device) {
                this.highlightDevice(device.x, device.y, 1000);
                await new Promise(resolve => setTimeout(resolve, 500));
            }
        }
    }

    highlightDevice(x, y, duration) {
        const startTime = Date.now();
        
        const animate = () => {
            const elapsed = Date.now() - startTime;
            if (elapsed > duration) return;
            
            const alpha = 1 - (elapsed / duration);
            const radius = 30 + (elapsed / duration) * 20;
            
            this.ctx.save();
            this.ctx.globalAlpha = alpha;
            this.ctx.beginPath();
            this.ctx.arc(x, y, radius, 0, Math.PI * 2);
            this.ctx.strokeStyle = '#ffc107';
            this.ctx.lineWidth = 3;
            this.ctx.stroke();
            this.ctx.restore();
            
            requestAnimationFrame(animate);
        };
        
        animate();
    }

    // Bandwidth visualization
    visualizeBandwidth(sourceId, destId, bandwidth) {
        const source = this.network.getDevice(sourceId);
        const dest = this.network.getDevice(destId);
        
        if (!source || !dest) return;
        
        const thickness = Math.min(bandwidth / 100, 10);
        
        this.ctx.save();
        this.ctx.beginPath();
        this.ctx.moveTo(source.x, source.y);
        this.ctx.lineTo(dest.x, dest.y);
        this.ctx.strokeStyle = '#ffc107';
        this.ctx.lineWidth = thickness;
        this.ctx.globalAlpha = 0.6;
        this.ctx.stroke();
        this.ctx.restore();
    }

    // Set zoom and offset for pan/zoom
    setTransform(zoom, offsetX, offsetY) {
        this.zoom = zoom;
        this.offsetX = offsetX;
        this.offsetY = offsetY;
    }

    // Clear canvas
    clear() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    }

    // Reset simulation
    reset() {
        this.animatingPackets = [];
        this.particleEffects = [];
        this.clear();
    }
}

// Will be initialized after canvas is ready
let packetSimulator;