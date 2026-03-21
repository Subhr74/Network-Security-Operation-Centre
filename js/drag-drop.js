// ============================================
// Drag and Drop Manager - FIXED VERSION
// ============================================

class DragDropManager {
    constructor(canvas, networkSimulator) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.network = networkSimulator;
        this.draggingDevice = null;
        this.dragOffset = { x: 0, y: 0 };
        this.selectedDevices = new Set();
        this.selectionBox = null;
        this.isDrawingSelection = false;
        this.connectionMode = false;
        this.connectionSource = null;
        this.mousePos = { x: 0, y: 0 };
        this.gridSize = 20;
        this.snapToGrid = true;
        this.deviceIdCounter = 0;
        
        this.initializeEventListeners();
    }

    initializeEventListeners() {
        // Canvas mouse events
        this.canvas.addEventListener('mousedown', this.handleMouseDown.bind(this));
        this.canvas.addEventListener('mousemove', this.handleMouseMove.bind(this));
        this.canvas.addEventListener('mouseup', this.handleMouseUp.bind(this));
        this.canvas.addEventListener('contextmenu', this.handleContextMenu.bind(this));
        this.canvas.addEventListener('dblclick', this.handleDoubleClick.bind(this));

        // Device palette - make items draggable
        this.setupDevicePalette();

        // Canvas drop zone
        this.canvas.addEventListener('dragover', this.handleDragOver.bind(this));
        this.canvas.addEventListener('drop', this.handleDrop.bind(this));

        // Keyboard shortcuts
        document.addEventListener('keydown', this.handleKeyDown.bind(this));
    }

    // Setup device palette with proper drag functionality
    setupDevicePalette() {
        const deviceItems = document.querySelectorAll('.device-item');
        
        deviceItems.forEach(item => {
            // Make draggable
            item.setAttribute('draggable', 'true');
            
            // Drag start
            item.addEventListener('dragstart', (e) => {
                const deviceType = item.getAttribute('data-type');
                e.dataTransfer.setData('deviceType', deviceType);
                e.dataTransfer.effectAllowed = 'copy';
                
                // Visual feedback
                item.style.opacity = '0.5';
                
                console.log('Drag start:', deviceType);
            });
            
            // Drag end
            item.addEventListener('dragend', (e) => {
                item.style.opacity = '1';
                console.log('Drag end');
            });

            // Click to add (alternative method)
            item.addEventListener('click', (e) => {
                const deviceType = item.getAttribute('data-type');
                const rect = this.canvas.getBoundingClientRect();
                
                // Place in center of canvas
                const x = rect.width / 2;
                const y = rect.height / 2;
                
                this.createDevice(deviceType, x, y);
            });
        });
    }

    handleDragOver(e) {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'copy';
        
        // Visual feedback on canvas
        this.canvas.style.backgroundColor = 'rgba(13, 110, 253, 0.05)';
    }

    handleDrop(e) {
        e.preventDefault();
        
        // Reset canvas background
        this.canvas.style.backgroundColor = '';
        
        const deviceType = e.dataTransfer.getData('deviceType');
        
        if (!deviceType) {
            console.log('No device type in drop');
            return;
        }

        const rect = this.canvas.getBoundingClientRect();
        let x = e.clientX - rect.left;
        let y = e.clientY - rect.top;

        console.log('Drop at:', x, y, 'Type:', deviceType);

        // Snap to grid
        if (this.snapToGrid) {
            x = Math.round(x / this.gridSize) * this.gridSize;
            y = Math.round(y / this.gridSize) * this.gridSize;
        }

        // Create new device
        this.createDevice(deviceType, x, y);
    }

    // Create new device
    createDevice(type, x, y) {
        this.deviceIdCounter++;
        const id = `${type}-${this.deviceIdCounter}`;
        const name = `${type.charAt(0).toUpperCase() + type.slice(1)}${this.deviceIdCounter}`;

        console.log('Creating device:', type, 'at', x, y);

        const device = DeviceFactory.createDevice(type, id, name, x, y);
        
        // Auto-configure based on type
        this.autoConfigureDevice(device);
        
        this.network.addDevice(device);
        
        // Redraw canvas
        if (window.drawNetwork) {
            window.drawNetwork();
        }

        // Update device dropdowns
        if (window.uiController) {
            window.uiController.updateDeviceDropdowns();
        }

        // Show toast notification
        this.showToast(`${name} added to network`, 'success');

        return device;
    }

    // Auto-configure device
    autoConfigureDevice(device) {
        if (device instanceof Router) {
            device.addInterface('Gi0/0', '');
            device.addInterface('Gi0/1', '');
            device.addInterface('Gi0/2', '');
        } else if (device instanceof Switch) {
            device.addVLAN(1, 'default');
        } else if (device instanceof Server) {
            device.addService('HTTP', 80, 'tcp');
            device.addService('HTTPS', 443, 'tcp');
        }
    }

    // Mouse down handler
    handleMouseDown(e) {
        const rect = this.canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        // Check if clicking on a device
        const clickedDevice = this.findDeviceAtPosition(x, y);

        if (clickedDevice) {
            if (this.connectionMode) {
                // Connection mode - select source or create connection
                if (!this.connectionSource) {
                    this.connectionSource = clickedDevice;
                    this.showToast(`Connection source: ${clickedDevice.name}`, 'info');
                } else if (this.connectionSource.id !== clickedDevice.id) {
                    // Create connection
                    this.network.connectDevices(this.connectionSource.id, clickedDevice.id);
                    this.showToast(`Connected ${this.connectionSource.name} to ${clickedDevice.name}`, 'success');
                    this.connectionSource = null;
                    this.connectionMode = false;
                    if (window.drawNetwork) window.drawNetwork();
                }
            } else {
                // Drag mode
                this.draggingDevice = clickedDevice;
                this.dragOffset = {
                    x: x - clickedDevice.x,
                    y: y - clickedDevice.y
                };

                // Select device
                if (!e.ctrlKey && !e.metaKey) {
                    this.clearSelection();
                }
                this.selectDevice(clickedDevice);

                // Show device info
                if (window.uiController) {
                    window.uiController.showDeviceInfo(clickedDevice);
                }
            }
        } else {
            // Start selection box
            if (!this.connectionMode) {
                this.clearSelection();
                this.isDrawingSelection = true;
                this.selectionBox = { startX: x, startY: y, endX: x, endY: y };
            }
        }
    }

    // Mouse move handler
    handleMouseMove(e) {
        const rect = this.canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        this.mousePos = { x, y };

        if (this.draggingDevice) {
            // Move device
            let newX = x - this.dragOffset.x;
            let newY = y - this.dragOffset.y;

            // Snap to grid
            if (this.snapToGrid) {
                newX = Math.round(newX / this.gridSize) * this.gridSize;
                newY = Math.round(newY / this.gridSize) * this.gridSize;
            }

            // Keep within bounds
            newX = Math.max(30, Math.min(this.canvas.width - 30, newX));
            newY = Math.max(30, Math.min(this.canvas.height - 30, newY));

            this.draggingDevice.x = newX;
            this.draggingDevice.y = newY;

            // Redraw
            if (window.drawNetwork) {
                window.drawNetwork();
            }
        } else if (this.isDrawingSelection) {
            // Update selection box
            this.selectionBox.endX = x;
            this.selectionBox.endY = y;

            // Redraw
            if (window.drawNetwork) {
                window.drawNetwork();
            }
        } else if (this.connectionMode && this.connectionSource) {
            // Draw temporary connection line
            if (window.drawNetwork) {
                window.drawNetwork();
            }
        }

        // Update cursor
        this.updateCursor(x, y);
    }

    // Mouse up handler
    handleMouseUp(e) {
        if (this.draggingDevice) {
            this.draggingDevice = null;
        }

        if (this.isDrawingSelection) {
            this.isDrawingSelection = false;
            
            // Select devices within box
            const box = this.normalizeSelectionBox(this.selectionBox);
            this.network.devices.forEach(device => {
                if (this.isDeviceInBox(device, box)) {
                    this.selectDevice(device);
                }
            });

            this.selectionBox = null;
            
            if (window.drawNetwork) {
                window.drawNetwork();
            }
        }
    }

    // Context menu handler
    handleContextMenu(e) {
        e.preventDefault();
        
        const rect = this.canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        const device = this.findDeviceAtPosition(x, y);

        if (device) {
            this.showContextMenu(e.clientX, e.clientY, device);
        } else {
            this.showCanvasContextMenu(e.clientX, e.clientY, x, y);
        }
    }

    // Double click handler
    handleDoubleClick(e) {
        const rect = this.canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        const device = this.findDeviceAtPosition(x, y);

        if (device && window.uiController) {
            window.uiController.selectedDevice = device;
            window.uiController.openConfigModal();
        }
    }

    // Keyboard handler
    handleKeyDown(e) {
        // Delete selected devices
        if (e.key === 'Delete' && this.selectedDevices.size > 0) {
            if (confirm(`Delete ${this.selectedDevices.size} device(s)?`)) {
                this.selectedDevices.forEach(device => {
                    this.network.removeDevice(device.id);
                });
                this.clearSelection();
                if (window.drawNetwork) window.drawNetwork();
            }
        }

        // Ctrl+A - Select all
        if ((e.ctrlKey || e.metaKey) && e.key === 'a') {
            e.preventDefault();
            this.selectAll();
        }

        // Escape - Clear selection
        if (e.key === 'Escape') {
            this.clearSelection();
            this.connectionMode = false;
            this.connectionSource = null;
            if (window.drawNetwork) window.drawNetwork();
        }

        // Ctrl+C - Copy
        if ((e.ctrlKey || e.metaKey) && e.key === 'c' && this.selectedDevices.size > 0) {
            e.preventDefault();
            this.copySelection();
        }

        // Ctrl+V - Paste
        if ((e.ctrlKey || e.metaKey) && e.key === 'v') {
            e.preventDefault();
            this.pasteSelection();
        }
    }

    // Find device at position
    findDeviceAtPosition(x, y) {
        let found = null;
        const clickRadius = 30;

        this.network.devices.forEach(device => {
            const distance = Math.sqrt(
                Math.pow(x - device.x, 2) + Math.pow(y - device.y, 2)
            );

            if (distance < clickRadius) {
                found = device;
            }
        });

        return found;
    }

    // Selection management
    selectDevice(device) {
        this.selectedDevices.add(device);
        device.selected = true;
    }

    deselectDevice(device) {
        this.selectedDevices.delete(device);
        device.selected = false;
    }

    clearSelection() {
        this.selectedDevices.forEach(device => {
            device.selected = false;
        });
        this.selectedDevices.clear();
    }

    selectAll() {
        this.network.devices.forEach(device => {
            this.selectDevice(device);
        });
        if (window.drawNetwork) window.drawNetwork();
    }

    // Selection box helpers
    normalizeSelectionBox(box) {
        return {
            x: Math.min(box.startX, box.endX),
            y: Math.min(box.startY, box.endY),
            width: Math.abs(box.endX - box.startX),
            height: Math.abs(box.endY - box.startY)
        };
    }

    isDeviceInBox(device, box) {
        return device.x >= box.x && 
               device.x <= box.x + box.width &&
               device.y >= box.y && 
               device.y <= box.y + box.height;
    }

    // Copy/Paste
    copySelection() {
        const copied = [];
        this.selectedDevices.forEach(device => {
            copied.push(device.toJSON());
        });
        
        localStorage.setItem('copiedDevices', JSON.stringify(copied));
        this.showToast(`${copied.length} device(s) copied`, 'info');
    }

    pasteSelection() {
        const copiedData = localStorage.getItem('copiedDevices');
        if (!copiedData) return;

        const devices = JSON.parse(copiedData);
        this.clearSelection();

        devices.forEach(deviceData => {
            const device = DeviceFactory.createDevice(
                deviceData.type,
                `${deviceData.type}-${++this.deviceIdCounter}`,
                deviceData.name + '-copy',
                deviceData.x + 50,
                deviceData.y + 50
            );

            device.config = deviceData.config;
            this.network.addDevice(device);
            this.selectDevice(device);
        });

        if (window.drawNetwork) window.drawNetwork();
        this.showToast(`${devices.length} device(s) pasted`, 'success');
    }

    // Context menus
    showContextMenu(x, y, device) {
        const menu = document.createElement('div');
        menu.className = 'context-menu';
        menu.style.left = x + 'px';
        menu.style.top = y + 'px';

        const menuItems = [
            { icon: 'fa-cog', text: 'Configure', action: () => {
                if (window.uiController) {
                    window.uiController.selectedDevice = device;
                    window.uiController.openConfigModal();
                }
            }},
            { icon: 'fa-link', text: 'Create Connection', action: () => {
                this.connectionMode = true;
                this.connectionSource = device;
                this.showToast('Click another device to connect', 'info');
            }},
            { icon: 'fa-copy', text: 'Duplicate', action: () => {
                this.clearSelection();
                this.selectDevice(device);
                this.copySelection();
                this.pasteSelection();
            }},
            { divider: true },
            { icon: 'fa-trash', text: 'Delete', action: () => {
                if (confirm(`Delete ${device.name}?`)) {
                    this.network.removeDevice(device.id);
                    if (window.drawNetwork) window.drawNetwork();
                }
            }}
        ];

        menuItems.forEach(item => {
            if (item.divider) {
                const divider = document.createElement('div');
                divider.className = 'context-menu-divider';
                menu.appendChild(divider);
            } else {
                const menuItem = document.createElement('div');
                menuItem.className = 'context-menu-item';
                menuItem.innerHTML = `<i class="fas ${item.icon}"></i> ${item.text}`;
                menuItem.addEventListener('click', () => {
                    item.action();
                    menu.remove();
                });
                menu.appendChild(menuItem);
            }
        });

        document.body.appendChild(menu);

        // Remove on click outside
        setTimeout(() => {
            document.addEventListener('click', function removeMenu() {
                menu.remove();
                document.removeEventListener('click', removeMenu);
            });
        }, 10);
    }

    showCanvasContextMenu(x, y, canvasX, canvasY) {
        const menu = document.createElement('div');
        menu.className = 'context-menu';
        menu.style.left = x + 'px';
        menu.style.top = y + 'px';

        const menuItems = [
            { icon: 'fa-plus', text: 'Add Device', submenu: true },
            { icon: 'fa-mouse-pointer', text: 'Select All', action: () => {
                this.selectAll();
            }},
            { divider: true },
            { icon: 'fa-expand', text: 'Auto Arrange', action: () => {
                this.autoArrangeDevices();
            }},
            { icon: 'fa-eraser', text: 'Clear Canvas', action: () => {
                if (confirm('Clear all devices?')) {
                    this.network.devices.clear();
                    this.network.connections = [];
                    if (window.drawNetwork) window.drawNetwork();
                }
            }}
        ];

        menuItems.forEach(item => {
            if (item.divider) {
                const divider = document.createElement('div');
                divider.className = 'context-menu-divider';
                menu.appendChild(divider);
            } else if (item.submenu) {
                const menuItem = document.createElement('div');
                menuItem.className = 'context-menu-item';
                menuItem.innerHTML = `<i class="fas ${item.icon}"></i> ${item.text} <i class="fas fa-chevron-right float-end"></i>`;
                menuItem.addEventListener('click', () => {
                    menu.remove();
                    this.showDeviceSubmenu(x + 180, y, canvasX, canvasY);
                });
                menu.appendChild(menuItem);
            } else {
                const menuItem = document.createElement('div');
                menuItem.className = 'context-menu-item';
                menuItem.innerHTML = `<i class="fas ${item.icon}"></i> ${item.text}`;
                menuItem.addEventListener('click', () => {
                    item.action();
                    menu.remove();
                });
                menu.appendChild(menuItem);
            }
        });

        document.body.appendChild(menu);

        setTimeout(() => {
            document.addEventListener('click', function removeMenu() {
                menu.remove();
                document.removeEventListener('click', removeMenu);
            });
        }, 10);
    }

    showDeviceSubmenu(x, y, canvasX, canvasY) {
        const menu = document.createElement('div');
        menu.className = 'context-menu';
        menu.style.left = x + 'px';
        menu.style.top = y + 'px';

        const devices = [
            { type: 'router', icon: 'fa-server', text: 'Router', color: '#0d6efd' },
            { type: 'switch', icon: 'fa-network-wired', text: 'Switch', color: '#198754' },
            { type: 'server', icon: 'fa-database', text: 'Server', color: '#6f42c1' },
            { type: 'pc', icon: 'fa-desktop', text: 'PC', color: '#0dcaf0' },
            { type: 'firewall', icon: 'fa-fire', text: 'Firewall', color: '#dc3545' },
            { type: 'cloud', icon: 'fa-cloud', text: 'Cloud', color: '#6c757d' }
        ];

        devices.forEach(device => {
            const menuItem = document.createElement('div');
            menuItem.className = 'context-menu-item';
            menuItem.innerHTML = `<i class="fas ${device.icon}" style="color: ${device.color}"></i> ${device.text}`;
            menuItem.addEventListener('click', () => {
                this.createDevice(device.type, canvasX, canvasY);
                menu.remove();
            });
            menu.appendChild(menuItem);
        });

        document.body.appendChild(menu);

        setTimeout(() => {
            document.addEventListener('click', function removeMenu() {
                menu.remove();
                document.removeEventListener('click', removeMenu);
            });
        }, 10);
    }

    // Auto arrange devices
    autoArrangeDevices() {
        const devices = Array.from(this.network.devices.values());
        if (devices.length === 0) return;

        const cols = Math.ceil(Math.sqrt(devices.length));
        const spacing = 150;
        const startX = 100;
        const startY = 100;

        devices.forEach((device, index) => {
            const col = index % cols;
            const row = Math.floor(index / cols);
            
            device.x = startX + (col * spacing);
            device.y = startY + (row * spacing);
        });

        if (window.drawNetwork) window.drawNetwork();
        this.showToast('Devices arranged automatically', 'success');
    }

    // Update cursor based on position
    updateCursor(x, y) {
        const device = this.findDeviceAtPosition(x, y);
        
        if (this.connectionMode) {
            this.canvas.style.cursor = 'crosshair';
        } else if (device) {
            this.canvas.style.cursor = 'move';
        } else {
            this.canvas.style.cursor = 'default';
        }
    }

    // Show toast notification
    showToast(message, type = 'info') {
        const toast = document.createElement('div');
        toast.className = `toast align-items-center text-white bg-${type === 'success' ? 'success' : type === 'error' ? 'danger' : 'info'} border-0`;
        toast.setAttribute('role', 'alert');
        toast.innerHTML = `
            <div class="d-flex">
                <div class="toast-body">${message}</div>
                <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast"></button>
            </div>
        `;

        const container = document.getElementById('toastContainer');
        if (container) {
            container.appendChild(toast);

            const bsToast = new bootstrap.Toast(toast, { delay: 3000 });
            bsToast.show();

            toast.addEventListener('hidden.bs.toast', () => {
                toast.remove();
            });
        }
    }

    // Draw selection box
    drawSelectionBox() {
        if (!this.selectionBox) return;

        const box = this.normalizeSelectionBox(this.selectionBox);
        
        this.ctx.save();
        this.ctx.strokeStyle = '#0d6efd';
        this.ctx.lineWidth = 2;
        this.ctx.setLineDash([5, 5]);
        this.ctx.strokeRect(box.x, box.y, box.width, box.height);
        
        this.ctx.fillStyle = 'rgba(13, 110, 253, 0.1)';
        this.ctx.fillRect(box.x, box.y, box.width, box.height);
        this.ctx.restore();
    }

    // Draw temporary connection line
    drawTempConnection() {
        if (!this.connectionMode || !this.connectionSource) return;

        this.ctx.save();
        this.ctx.beginPath();
        this.ctx.moveTo(this.connectionSource.x, this.connectionSource.y);
        this.ctx.lineTo(this.mousePos.x, this.mousePos.y);
        this.ctx.strokeStyle = '#0d6efd';
        this.ctx.lineWidth = 2;
        this.ctx.setLineDash([5, 5]);
        this.ctx.stroke();
        this.ctx.restore();
    }

    // Toggle grid snap
    toggleGridSnap() {
        this.snapToGrid = !this.snapToGrid;
        this.showToast(`Grid snap ${this.snapToGrid ? 'enabled' : 'disabled'}`, 'info');
    }

    // Set grid size
    setGridSize(size) {
        this.gridSize = size;
    }
}

// Will be initialized in main.js
let dragDropManager;