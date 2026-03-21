// ============================================
// Storage Manager - Save/Load Functionality
// ============================================

class StorageManager {
    constructor(networkSimulator) {
        this.network = networkSimulator;
        this.storageKey = 'socNetworkTopologies';
        this.autoSaveInterval = null;
        this.autoSaveEnabled = true;
        this.autoSaveDelay = 30000; // 30 seconds
    }

    // Save current topology
    saveTopology(name = null) {
        if (!name) {
            name = prompt('Enter topology name:', 'My Network');
            if (!name) return false;
        }

        const topology = {
            name: name,
            timestamp: new Date().toISOString(),
            version: '2.0',
            config: this.network.exportConfig()
        };

        // Get existing topologies
        const topologies = this.getAllTopologies();
        
        // Check if name exists
        const existingIndex = topologies.findIndex(t => t.name === name);
        if (existingIndex !== -1) {
            if (!confirm(`Topology "${name}" already exists. Overwrite?`)) {
                return false;
            }
            topologies[existingIndex] = topology;
        } else {
            topologies.push(topology);
        }

        // Save to localStorage
        try {
            localStorage.setItem(this.storageKey, JSON.stringify(topologies));
            this.showToast(`Topology "${name}" saved successfully`, 'success');
            return true;
        } catch (error) {
            this.showToast('Failed to save topology: ' + error.message, 'error');
            return false;
        }
    }

    // Load topology
    loadTopology(name) {
        const topologies = this.getAllTopologies();
        const topology = topologies.find(t => t.name === name);

        if (!topology) {
            this.showToast('Topology not found', 'error');
            return false;
        }

        try {
            const success = this.network.importConfig(topology.config);
            if (success) {
                this.showToast(`Topology "${name}" loaded successfully`, 'success');
                
                // Redraw network
                if (window.drawNetwork) {
                    window.drawNetwork();
                }
                
                // Update UI
                if (window.uiController) {
                    window.uiController.updateDeviceDropdowns();
                    window.uiController.updateStatistics();
                }
                
                return true;
            }
            return false;
        } catch (error) {
            this.showToast('Failed to load topology: ' + error.message, 'error');
            return false;
        }
    }

    // Get all saved topologies
    getAllTopologies() {
        try {
            const data = localStorage.getItem(this.storageKey);
            return data ? JSON.parse(data) : [];
        } catch (error) {
            console.error('Error loading topologies:', error);
            return [];
        }
    }

    // Delete topology
    deleteTopology(name) {
        const topologies = this.getAllTopologies();
        const filtered = topologies.filter(t => t.name !== name);

        if (filtered.length === topologies.length) {
            this.showToast('Topology not found', 'error');
            return false;
        }

        if (!confirm(`Delete topology "${name}"?`)) {
            return false;
        }

        try {
            localStorage.setItem(this.storageKey, JSON.stringify(filtered));
            this.showToast(`Topology "${name}" deleted`, 'success');
            return true;
        } catch (error) {
            this.showToast('Failed to delete topology: ' + error.message, 'error');
            return false;
        }
    }

    // Export to file
    exportToFile(name = null) {
        if (!name) {
            name = prompt('Enter filename:', 'network-config');
            if (!name) return;
        }

        const config = this.network.exportConfig();
        const blob = new Blob([config], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = `${name}.json`;
        a.click();
        
        URL.revokeObjectURL(url);
        this.showToast('Configuration exported', 'success');
    }

    // Import from file
    importFromFile(file) {
        const reader = new FileReader();
        
        reader.onload = (e) => {
            try {
                const success = this.network.importConfig(e.target.result);
                if (success) {
                    this.showToast('Configuration imported successfully', 'success');
                    
                    if (window.drawNetwork) {
                        window.drawNetwork();
                    }
                    
                    if (window.uiController) {
                        window.uiController.updateDeviceDropdowns();
                        window.uiController.updateStatistics();
                    }
                }
            } catch (error) {
                this.showToast('Failed to import: ' + error.message, 'error');
            }
        };
        
        reader.onerror = () => {
            this.showToast('Failed to read file', 'error');
        };
        
        reader.readAsText(file);
    }

    // Auto-save functionality
    enableAutoSave() {
        this.autoSaveEnabled = true;
        
        if (this.autoSaveInterval) {
            clearInterval(this.autoSaveInterval);
        }
        
        this.autoSaveInterval = setInterval(() => {
            if (this.network.devices.size > 0) {
                this.autoSave();
            }
        }, this.autoSaveDelay);
        
        this.showToast('Auto-save enabled', 'info');
    }

    disableAutoSave() {
        this.autoSaveEnabled = false;
        
        if (this.autoSaveInterval) {
            clearInterval(this.autoSaveInterval);
            this.autoSaveInterval = null;
        }
        
        this.showToast('Auto-save disabled', 'info');
    }

    autoSave() {
        if (!this.autoSaveEnabled) return;
        
        const topology = {
            name: '__autosave__',
            timestamp: new Date().toISOString(),
            version: '2.0',
            config: this.network.exportConfig()
        };

        try {
            localStorage.setItem('socNetworkAutoSave', JSON.stringify(topology));
            console.log('Auto-saved at', new Date().toLocaleTimeString());
        } catch (error) {
            console.error('Auto-save failed:', error);
        }
    }

    loadAutoSave() {
        try {
            const data = localStorage.getItem('socNetworkAutoSave');
            if (!data) return false;

            const topology = JSON.parse(data);
            const timestamp = new Date(topology.timestamp);
            
            const message = `Auto-saved topology found from ${timestamp.toLocaleString()}. Load it?`;
            if (confirm(message)) {
                const success = this.network.importConfig(topology.config);
                if (success) {
                    this.showToast('Auto-save loaded', 'success');
                    
                    if (window.drawNetwork) {
                        window.drawNetwork();
                    }
                    
                    return true;
                }
            }
            return false;
        } catch (error) {
            console.error('Failed to load auto-save:', error);
            return false;
        }
    }

    // Generate shareable URL
    generateShareURL() {
        const config = this.network.exportConfig();
        const compressed = this.compressData(config);
        
        const baseUrl = window.location.origin + window.location.pathname;
        const shareUrl = `${baseUrl}?config=${compressed}`;
        
        return shareUrl;
    }

    // Load from URL parameter
    loadFromURL() {
        const urlParams = new URLSearchParams(window.location.search);
        const configParam = urlParams.get('config');
        
        if (configParam) {
            try {
                const config = this.decompressData(configParam);
                const success = this.network.importConfig(config);
                
                if (success) {
                    this.showToast('Network loaded from shared URL', 'success');
                    
                    if (window.drawNetwork) {
                        window.drawNetwork();
                    }
                    
                    // Clean URL
                    window.history.replaceState({}, document.title, window.location.pathname);
                    
                    return true;
                }
            } catch (error) {
                console.error('Failed to load from URL:', error);
                this.showToast('Invalid shared URL', 'error');
            }
        }
        
        return false;
    }

    // Compress data for URL
    compressData(data) {
        try {
            // Simple base64 encoding (in production, use LZString or similar)
            return btoa(encodeURIComponent(data));
        } catch (error) {
            console.error('Compression failed:', error);
            return null;
        }
    }

    // Decompress data from URL
    decompressData(compressed) {
        try {
            return decodeURIComponent(atob(compressed));
        } catch (error) {
            console.error('Decompression failed:', error);
            return null;
        }
    }

    // Export security logs
    exportLogs() {
        const logs = this.network.getEventLog();
        const logText = logs.map(log => 
            `[${log.timestamp.toLocaleString()}] [${log.type.toUpperCase()}] ${log.message}`
        ).join('\n');

        const blob = new Blob([logText], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = `security-logs-${Date.now()}.txt`;
        a.click();
        
        URL.revokeObjectURL(url);
        this.showToast('Logs exported', 'success');
    }

    // Show topology manager
    showTopologyManager() {
        const topologies = this.getAllTopologies();
        
        const modal = document.createElement('div');
        modal.className = 'modal fade';
        modal.innerHTML = `
            <div class="modal-dialog modal-lg">
                <div class="modal-content">
                    <div class="modal-header">
                        <h5 class="modal-title">
                            <i class="fas fa-folder-open"></i> Saved Topologies
                        </h5>
                        <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                    </div>
                    <div class="modal-body">
                        ${topologies.length === 0 ? 
                            '<p class="text-muted text-center">No saved topologies</p>' :
                            `<div class="list-group" id="topologyList">
                                ${topologies.map(t => `
                                    <div class="list-group-item">
                                        <div class="d-flex justify-content-between align-items-center">
                                            <div>
                                                <h6 class="mb-1">${t.name}</h6>
                                                <small class="text-muted">
                                                    Saved: ${new Date(t.timestamp).toLocaleString()}
                                                </small>
                                            </div>
                                            <div>
                                                <button class="btn btn-sm btn-primary load-topology" data-name="${t.name}">
                                                    <i class="fas fa-folder-open"></i> Load
                                                </button>
                                                <button class="btn btn-sm btn-danger delete-topology" data-name="${t.name}">
                                                    <i class="fas fa-trash"></i>
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                `).join('')}
                            </div>`
                        }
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
        
        // Event listeners
        modal.querySelectorAll('.load-topology').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const name = e.currentTarget.getAttribute('data-name');
                this.loadTopology(name);
                bsModal.hide();
            });
        });
        
        modal.querySelectorAll('.delete-topology').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const name = e.currentTarget.getAttribute('data-name');
                if (this.deleteTopology(name)) {
                    bsModal.hide();
                    setTimeout(() => this.showTopologyManager(), 300);
                }
            });
        });
        
        modal.addEventListener('hidden.bs.modal', () => {
            modal.remove();
        });
    }

    // Clear all data
    clearAllData() {
        if (!confirm('This will delete all saved topologies. Continue?')) {
            return false;
        }
        
        if (!confirm('Are you absolutely sure? This cannot be undone!')) {
            return false;
        }
        
        try {
            localStorage.removeItem(this.storageKey);
            localStorage.removeItem('socNetworkAutoSave');
            this.showToast('All data cleared', 'success');
            return true;
        } catch (error) {
            this.showToast('Failed to clear data: ' + error.message, 'error');
            return false;
        }
    }

    // Show toast notification
    showToast(message, type = 'info') {
        const toast = document.createElement('div');
        toast.className = `toast align-items-center text-white bg-${type === 'success' ? 'success' : type === 'error' ? 'danger' : 'info'} border-0`;
        toast.innerHTML = `
            <div class="d-flex">
                <div class="toast-body">${message}</div>
                <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast"></button>
            </div>
        `;

        const container = document.getElementById('toastContainer');
        container.appendChild(toast);

        const bsToast = new bootstrap.Toast(toast);
        bsToast.show();

        toast.addEventListener('hidden.bs.toast', () => {
            toast.remove();
        });
    }
}

// Initialize storage manager
const storageManager = new StorageManager(networkSimulator);