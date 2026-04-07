const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
    login: (data) => ipcRenderer.invoke('login', data),
    getEmployees: () => ipcRenderer.invoke('getEmployees'),
    addEmployee: (data) => ipcRenderer.invoke('addEmployee', data),
    deleteEmployee: (id) => ipcRenderer.invoke('deleteEmployee', id),
    getPositions: () => ipcRenderer.invoke('getPositions'),
    addPosition: (name) => ipcRenderer.invoke('addPosition', name),
    deletePosition: (id) => ipcRenderer.invoke('deletePosition', id),
    getUsers: () => ipcRenderer.invoke('getUsers'),
    createUser: (data) => ipcRenderer.invoke('createUser', data),
    deleteUser: (id) => ipcRenderer.invoke('deleteUser', id),
    updateUserRole: (userId, roleId) => ipcRenderer.invoke('updateUserRole', userId, roleId),
    calculateSalary: (data) => ipcRenderer.invoke('calculateSalary', data),
    getPayroll: (filters) => ipcRenderer.invoke('getPayroll', filters),
    getMyPayroll: (userId) => ipcRenderer.invoke('getMyPayroll', userId),
    getSettings: () => ipcRenderer.invoke('getSettings'),
    updateSetting: (key, value) => ipcRenderer.invoke('updateSetting', key, value),
    getEmployeesWithUsers: () => ipcRenderer.invoke('getEmployeesWithUsers'),
    updateEmployeeUser: (employeeId, userId) => ipcRenderer.invoke('updateEmployeeUser', employeeId, userId),
    getCurrentPayrollPeriod: () => ipcRenderer.invoke('getCurrentPayrollPeriod'),
    closePeriod: (periodId, userId) => ipcRenderer.invoke('closePeriod', periodId, userId),
    addAuditLog: (data) => ipcRenderer.invoke('addAuditLog', data)
});