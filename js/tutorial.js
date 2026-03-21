// ============================================
// Tutorial System - Interactive Guide
// ============================================

class TutorialManager {
    constructor() {
        this.currentStep = 0;
        this.isActive = false;
        this.steps = this.initializeTutorialSteps();
        this.overlay = document.getElementById('tutorialOverlay');
        this.completed = this.loadCompletionStatus();
        
        this.initializeEventListeners();
    }

    initializeEventListeners() {
        const nextBtn = document.getElementById('nextTutorial');
        const skipBtn = document.getElementById('skipTutorial');
        const closeBtn = document.getElementById('closeTutorial');

        if (nextBtn) nextBtn.addEventListener('click', () => this.nextStep());
        if (skipBtn) skipBtn.addEventListener('click', () => this.skip());
        if (closeBtn) closeBtn.addEventListener('click', () => this.close());
    }

    initializeTutorialSteps() {
        return [
            {
                title: "Welcome to SOC Network Simulator! 🛡️",
                text: "This interactive tutorial will guide you through the features of this network security simulator. You'll learn how to build, configure, and secure your network.",
                highlight: null,
                action: null
            },
            {
                title: "Device Palette",
                text: "On the left panel, you'll find various network devices. Drag and drop routers, switches, servers, PCs, and firewalls onto the canvas to build your network.",
                highlight: '.device-palette',
                action: null
            },
            {
                title: "Creating Devices",
                text: "Try dragging a router from the palette onto the canvas now. You can also right-click on the canvas and select 'Add Device' from the context menu.",
                highlight: '.network-canvas-wrapper',
                action: 'waitForDevice'
            },
            {
                title: "Connecting Devices",
                text: "To connect devices, right-click on a device and select 'Create Connection', then click on another device. You can also use the connection mode from the toolbar.",
                highlight: '.context-menu',
                action: null
            },
            {
                title: "Device Configuration",
                text: "Double-click any device to open its configuration panel. Here you can set IP addresses, configure interfaces, add security rules, and more.",
                highlight: '#configModal',
                action: null
            },
            {
                title: "Security Features",
                text: "Toggle security features like ACL filtering, port security, and DHCP snooping from the left panel. These protect your network from various attacks.",
                highlight: '.security-controls',
                action: null
            },
            {
                title: "Testing Traffic",
                text: "Use the traffic controls at the bottom to send test packets through your network. Select source, destination, and protocol to simulate network traffic.",
                highlight: '.traffic-controls',
                action: null
            },
            {
                title: "Simulating Attacks",
                text: "Click 'Simulate Attack' to test your network's security. Try different attack types like port scans, DDoS, and unauthorized access attempts.",
                highlight: '#simulateAttack',
                action: null
            },
            {
                title: "Monitoring & Logs",
                text: "Check the right panel for security events, statistics, and device information. The security log shows all network activities in real-time.",
                highlight: '.right-panel',
                action: null
            },
            {
                title: "Saving Your Work",
                text: "Use File → Save Topology to save your network configuration. You can also export configurations, share via URL, or load pre-built topologies.",
                highlight: '.navbar',
                action: null
            },
            {
                title: "Dark Mode & Themes",
                text: "Toggle dark mode using the moon icon in the navigation bar for a comfortable viewing experience in any lighting condition.",
                highlight: '#darkModeToggle',
                action: null
            },
            {
                title: "Keyboard Shortcuts",
                text: "Speed up your workflow with keyboard shortcuts! Press '?' or go to Help → Keyboard Shortcuts to see all available shortcuts.",
                highlight: null,
                action: null
            },
            {
                title: "Ready to Build!",
                text: "You're all set! Start building your secure network or load the default SOC topology to see a pre-configured example. Have fun exploring!",
                highlight: null,
                action: null
            }
        ];
    }

    start() {
        if (this.completed) {
            const restart = confirm('You have already completed the tutorial. Would you like to start again?');
            if (!restart) return;
        }

        this.currentStep = 0;
        this.isActive = true;
        this.showStep(0);
        this.overlay.classList.remove('d-none');
    }

    showStep(stepIndex) {
        if (stepIndex >= this.steps.length) {
            this.complete();
            return;
        }

        const step = this.steps[stepIndex];
        
        // Update content
        document.getElementById('tutorialTitle').textContent = step.title;
        document.getElementById('tutorialText').textContent = step.text;
        document.getElementById('tutorialStep').textContent = `Step ${stepIndex + 1} of ${this.steps.length}`;

        // Update button text
        const nextBtn = document.getElementById('nextTutorial');
        if (stepIndex === this.steps.length - 1) {
            nextBtn.textContent = 'Finish';
            nextBtn.classList.remove('btn-primary');
            nextBtn.classList.add('btn-success');
        } else {
            nextBtn.textContent = 'Next';
            nextBtn.classList.remove('btn-success');
            nextBtn.classList.add('btn-primary');
        }

        // Highlight element
        this.clearHighlights();
        if (step.highlight) {
            this.highlightElement(step.highlight);
        }

        // Execute action
        if (step.action) {
            this.executeAction(step.action);
        }

        this.currentStep = stepIndex;
    }

    nextStep() {
        this.showStep(this.currentStep + 1);
    }

    previousStep() {
        if (this.currentStep > 0) {
            this.showStep(this.currentStep - 1);
        }
    }

    skip() {
        if (confirm('Are you sure you want to skip the tutorial?')) {
            this.close();
        }
    }

    close() {
        this.isActive = false;
        this.overlay.classList.add('d-none');
        this.clearHighlights();
    }

    complete() {
        this.isActive = false;
        this.completed = true;
        this.saveCompletionStatus();
        this.overlay.classList.add('d-none');
        this.clearHighlights();
        
        // Show completion message
        this.showCompletionModal();
    }

    highlightElement(selector) {
        const element = document.querySelector(selector);
        if (!element) return;

        element.classList.add('tutorial-highlight');
        element.scrollIntoView({ behavior: 'smooth', block: 'center' });

        // Create spotlight effect
        const spotlight = document.createElement('div');
        spotlight.className = 'tutorial-spotlight';
        spotlight.style.position = 'fixed';
        spotlight.style.pointerEvents = 'none';
        spotlight.style.zIndex = '9998';
        
        const rect = element.getBoundingClientRect();
        spotlight.style.top = (rect.top - 10) + 'px';
        spotlight.style.left = (rect.left - 10) + 'px';
        spotlight.style.width = (rect.width + 20) + 'px';
        spotlight.style.height = (rect.height + 20) + 'px';
        spotlight.style.border = '3px solid #0d6efd';
        spotlight.style.borderRadius = '8px';
        spotlight.style.boxShadow = '0 0 0 9999px rgba(0,0,0,0.5)';
        
        document.body.appendChild(spotlight);
    }

    clearHighlights() {
        document.querySelectorAll('.tutorial-highlight').forEach(el => {
            el.classList.remove('tutorial-highlight');
        });
        
        document.querySelectorAll('.tutorial-spotlight').forEach(el => {
            el.remove();
        });
    }

    executeAction(action) {
        switch(action) {
            case 'waitForDevice':
                // Wait for user to add a device
                const checkInterval = setInterval(() => {
                    if (networkSimulator.devices.size > 0) {
                        clearInterval(checkInterval);
                        setTimeout(() => {
                            this.showCelebration('Great job! Device added.');
                        }, 500);
                    }
                }, 500);
                break;
        }
    }

    showCelebration(message) {
        const celebration = document.createElement('div');
        celebration.className = 'tutorial-celebration';
        celebration.innerHTML = `
            <div class="celebration-content">
                <i class="fas fa-check-circle fa-3x text-success mb-3"></i>
                <h4>${message}</h4>
            </div>
        `;
        celebration.style.cssText = `
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            background: white;
            padding: 30px;
            border-radius: 12px;
            box-shadow: 0 10px 40px rgba(0,0,0,0.3);
            z-index: 10000;
            text-align: center;
            animation: celebrationPop 0.5s ease;
        `;
        
        document.body.appendChild(celebration);
        
        setTimeout(() => {
            celebration.style.animation = 'celebrationPop 0.3s ease reverse';
            setTimeout(() => celebration.remove(), 300);
        }, 2000);
    }

    showCompletionModal() {
        const modal = document.createElement('div');
        modal.className = 'modal fade';
        modal.innerHTML = `
            <div class="modal-dialog">
                <div class="modal-content">
                    <div class="modal-header bg-success text-white">
                        <h5 class="modal-title">
                            <i class="fas fa-trophy"></i> Tutorial Completed!
                        </h5>
                        <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>
                    </div>
                    <div class="modal-body text-center">
                        <i class="fas fa-graduation-cap fa-5x text-success mb-4"></i>
                        <h4>Congratulations!</h4>
                        <p>You've completed the SOC Network Simulator tutorial.</p>
                        <p>You're now ready to build and secure your own networks!</p>
                        <div class="mt-4">
                            <button class="btn btn-primary" id="loadDefaultTopologyBtn">
                                <i class="fas fa-project-diagram"></i> Load Default SOC Topology
                            </button>
                        </div>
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

        // Load default topology button
        const loadBtn = modal.querySelector('#loadDefaultTopologyBtn');
        if (loadBtn) {
            loadBtn.addEventListener('click', () => {
                if (window.loadDefaultTopology) {
                    window.loadDefaultTopology();
                    bsModal.hide();
                }
            });
        }
    }

    saveCompletionStatus() {
        localStorage.setItem('tutorialCompleted', 'true');
    }

    loadCompletionStatus() {
        return localStorage.getItem('tutorialCompleted') === 'true';
    }

    reset() {
        this.completed = false;
        localStorage.removeItem('tutorialCompleted');
    }
}

// Initialize tutorial manager
const tutorialManager = new TutorialManager();