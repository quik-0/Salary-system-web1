const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');

// Импорт всех функций из database.js
const db = require('./database.js');

let mainWindow;

function createWindow() {
    mainWindow = new BrowserWindow({
        width: 1100,
        height: 750,
        webPreferences: {
            nodeIntegration: false,
            contextIsolation: true,
            preload: path.join(__dirname, 'preload.js')
        },
        title: 'Система расчёта заработной платы сотрудников'
    });

    mainWindow.loadFile('./pages/login.html');
    mainWindow.on('closed', () => { mainWindow = null; });
}

app.whenReady().then(() => {
    db.initDatabase();
    createWindow();
});

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
});

// API обработчики
ipcMain.handle('login', async (event, { login, password }) => {
    try {
        return await db.login(login, password);
    } catch (err) {
        console.error('Login error:', err);
        return null;
    }
});

ipcMain.handle('getEmployees', async () => {
    try {
        return await db.getEmployees();
    } catch (err) {
        console.error('getEmployees error:', err);
        return [];
    }
});

ipcMain.handle('addEmployee', async (event, employeeData) => {
    try {
        return await db.addEmployee(employeeData);
    } catch (err) {
        console.error('addEmployee error:', err);
        throw err;
    }
});

ipcMain.handle('deleteEmployee', async (event, id) => {
    try {
        return await db.deleteEmployee(id);
    } catch (err) {
        console.error('deleteEmployee error:', err);
        return 0;
    }
});

ipcMain.handle('getPositions', async () => {
    try {
        return await db.getPositions();
    } catch (err) {
        console.error('getPositions error:', err);
        return [];
    }
});

ipcMain.handle('addPosition', async (event, name) => {
    try {
        return await db.addPosition(name);
    } catch (err) {
        console.error('addPosition error:', err);
        throw err;
    }
});

ipcMain.handle('deletePosition', async (event, id) => {
    try {
        return await db.deletePosition(id);
    } catch (err) {
        console.error('deletePosition error:', err);
        return 0;
    }
});

ipcMain.handle('getUsers', async () => {
    try {
        return await db.getUsers();
    } catch (err) {
        console.error('getUsers error:', err);
        return [];
    }
});

ipcMain.handle('createUser', async (event, { login, password, roleId }) => {
    try {
        return await db.createUser(login, password, roleId);
    } catch (err) {
        console.error('createUser error:', err);
        throw err;
    }
});

ipcMain.handle('deleteUser', async (event, id) => {
    try {
        return await db.deleteUser(id);
    } catch (err) {
        console.error('deleteUser error:', err);
        return 0;
    }
});

ipcMain.handle('updateUserRole', async (event, userId, roleId) => {
    try {
        return await db.updateUserRole(userId, roleId);
    } catch (err) {
        console.error('updateUserRole error:', err);
        return 0;
    }
});

ipcMain.handle('calculateSalary', async (event, { employeeId, days, bonus, userId }) => {
    try {
        return await db.calculateSalary(employeeId, days, bonus, userId);
    } catch (err) {
        console.error('calculateSalary error:', err);
        throw err;
    }
});

ipcMain.handle('getPayroll', async (event, filters) => {
    try {
        return await db.getPayroll(filters);
    } catch (err) {
        console.error('getPayroll error:', err);
        return [];
    }
});

ipcMain.handle('getMyPayroll', async (event, userId) => {
    try {
        return await db.getMyPayroll(userId);
    } catch (err) {
        console.error('getMyPayroll error:', err);
        return [];
    }
});

ipcMain.handle('getSettings', async () => {
    try {
        return await db.getSettings();
    } catch (err) {
        console.error('getSettings error:', err);
        return [];
    }
});

ipcMain.handle('updateSetting', async (event, key, value) => {
    try {
        return await db.updateSetting(key, value);
    } catch (err) {
        console.error('updateSetting error:', err);
        return 0;
    }
});

ipcMain.handle('getEmployeesWithUsers', async () => {
    try {
        return await db.getEmployeesWithUsers();
    } catch (err) {
        console.error('getEmployeesWithUsers error:', err);
        return [];
    }
});

ipcMain.handle('updateEmployeeUser', async (event, employeeId, userId) => {
    try {
        return await db.updateEmployeeUser(employeeId, userId);
    } catch (err) {
        console.error('updateEmployeeUser error:', err);
        return 0;
    }
});

ipcMain.handle('getCurrentPayrollPeriod', async () => {
    try {
        return await db.getCurrentPayrollPeriod();
    } catch (err) {
        console.error('getCurrentPayrollPeriod error:', err);
        return null;
    }
});

ipcMain.handle('closePeriod', async (event, periodId, userId) => {
    try {
        return await db.closePeriod(periodId, userId);
    } catch (err) {
        console.error('closePeriod error:', err);
        return 0;
    }
});

ipcMain.handle('addAuditLog', async (event, { userId, action, entity, entityId, oldData, newData }) => {
    try {
        return await db.addAuditLog(userId, action, entity, entityId, oldData, newData);
    } catch (err) {
        console.error('addAuditLog error:', err);
        return 0;
    }
});