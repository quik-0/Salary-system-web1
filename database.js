const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, 'data.db');
let db;

function initDatabase() {
    db = new sqlite3.Database(dbPath);
    
    db.serialize(() => {
        // Таблица ролей
        db.run(`CREATE TABLE IF NOT EXISTS roles (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL UNIQUE
        )`);
        
        // Таблица пользователей
        db.run(`CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            login TEXT NOT NULL UNIQUE,
            password TEXT NOT NULL,
            role_id INTEGER NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (role_id) REFERENCES roles (id) ON DELETE RESTRICT
        )`);
        
        // Таблица должностей
        db.run(`CREATE TABLE IF NOT EXISTS positions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL UNIQUE
        )`);
        
        // Таблица сотрудников
        db.run(`CREATE TABLE IF NOT EXISTS employees (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            full_name TEXT NOT NULL,
            position_id INTEGER NOT NULL,
            rate REAL NOT NULL,
            is_active BOOLEAN DEFAULT 1,
            hire_date DATE DEFAULT CURRENT_DATE,
            user_id INTEGER,
            FOREIGN KEY (position_id) REFERENCES positions (id) ON DELETE RESTRICT,
            FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL
        )`);
        
        // Таблица периодов начисления
        db.run(`CREATE TABLE IF NOT EXISTS payroll_periods (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            year INTEGER NOT NULL,
            month INTEGER NOT NULL,
            start_date DATE NOT NULL,
            end_date DATE NOT NULL,
            is_closed BOOLEAN DEFAULT 0,
            closed_at DATETIME,
            closed_by INTEGER,
            UNIQUE(year, month),
            FOREIGN KEY (closed_by) REFERENCES users (id)
        )`);
        
        // Таблица начислений
        db.run(`CREATE TABLE IF NOT EXISTS payroll (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            employee_id INTEGER NOT NULL,
            period_id INTEGER NOT NULL,
            days INTEGER NOT NULL,
            bonus REAL DEFAULT 0,
            tax REAL NOT NULL,
            total REAL NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            created_by INTEGER,
            FOREIGN KEY (employee_id) REFERENCES employees (id) ON DELETE CASCADE,
            FOREIGN KEY (period_id) REFERENCES payroll_periods (id),
            FOREIGN KEY (created_by) REFERENCES users (id)
        )`);
        
        // Таблица настроек
        db.run(`CREATE TABLE IF NOT EXISTS settings (
            key TEXT PRIMARY KEY,
            value TEXT NOT NULL,
            description TEXT
        )`);
        
        // Таблица аудита
        db.run(`CREATE TABLE IF NOT EXISTS audit_log (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER,
            action TEXT NOT NULL,
            entity TEXT,
            entity_id INTEGER,
            old_data TEXT,
            new_data TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users (id)
        )`);
        
        // Индексы
        db.run(`CREATE INDEX IF NOT EXISTS idx_payroll_employee ON payroll(employee_id)`);
        db.run(`CREATE INDEX IF NOT EXISTS idx_payroll_period ON payroll(period_id)`);
        db.run(`CREATE INDEX IF NOT EXISTS idx_audit_user ON audit_log(user_id)`);
        db.run(`CREATE INDEX IF NOT EXISTS idx_audit_created ON audit_log(created_at)`);
        
        // Заполнение начальными данными
        fillInitialData();
    });
}

function fillInitialData() {
    // Роли
    db.get(`SELECT COUNT(*) as count FROM roles`, (err, row) => {
        if (err) return;
        if (row.count === 0) {
            db.run(`INSERT INTO roles (id, name) VALUES (1, 'admin')`);
            db.run(`INSERT INTO roles (id, name) VALUES (2, 'accountant')`);
            db.run(`INSERT INTO roles (id, name) VALUES (3, 'manager')`);
            db.run(`INSERT INTO roles (id, name) VALUES (4, 'employee')`);
        }
    });
    
    // Пользователи по умолчанию
    db.get(`SELECT COUNT(*) as count FROM users`, (err, row) => {
        if (err) return;
        if (row.count === 0) {
            db.run(`INSERT INTO users (login, password, role_id) VALUES ('admin', 'admin123', 1)`);
            db.run(`INSERT INTO users (login, password, role_id) VALUES ('accountant', 'acc123', 2)`);
            db.run(`INSERT INTO users (login, password, role_id) VALUES ('manager', 'mgr123', 3)`);
        }
    });
    
    // Настройки
    db.get(`SELECT COUNT(*) as count FROM settings`, (err, row) => {
        if (err) return;
        if (row.count === 0) {
            db.run(`INSERT INTO settings (key, value, description) VALUES ('tax_rate', '0.13', 'Ставка налога на доходы физических лиц')`);
            db.run(`INSERT INTO settings (key, value, description) VALUES ('work_days_per_month', '22', 'Количество рабочих дней в месяце по умолчанию')`);
        }
    });
}

// Функция для логина
function login(login, password) {
    return new Promise((resolve, reject) => {
        db.get(`SELECT u.*, r.name as role_name FROM users u 
                JOIN roles r ON u.role_id = r.id 
                WHERE u.login = ? AND u.password = ?`, 
                [login, password], (err, row) => {
            if (err) reject(err);
            else resolve(row);
        });
    });
}

// Функции для работы с сотрудниками
function getEmployees() {
    return new Promise((resolve, reject) => {
        db.all(`SELECT e.*, p.name as position_name FROM employees e
                JOIN positions p ON e.position_id = p.id
                WHERE e.is_active = 1
                ORDER BY e.id`, (err, rows) => {
            if (err) reject(err);
            else resolve(rows || []);
        });
    });
}

function addEmployee({ fullName, positionId, positionNew, rate }) {
    return new Promise((resolve, reject) => {
        const processPosition = (posId) => {
            db.run(`INSERT INTO employees (full_name, position_id, rate) VALUES (?, ?, ?)`,
                   [fullName, posId, rate], function(err) {
                if (err) reject(err);
                else resolve(this.lastID);
            });
        };
        
        if (positionNew && !positionId) {
            db.run(`INSERT INTO positions (name) VALUES (?)`, [positionNew], function(err) {
                if (err) reject(err);
                else processPosition(this.lastID);
            });
        } else if (positionId) {
            processPosition(positionId);
        } else {
            reject(new Error('Не указана должность'));
        }
    });
}

function deleteEmployee(id) {
    return new Promise((resolve, reject) => {
        db.run(`UPDATE employees SET is_active = 0 WHERE id = ?`, [id], function(err) {
            if (err) reject(err);
            else resolve(this.changes);
        });
    });
}

// Функции для работы с должностями
function getPositions() {
    return new Promise((resolve, reject) => {
        db.all(`SELECT * FROM positions ORDER BY name`, (err, rows) => {
            if (err) reject(err);
            else resolve(rows || []);
        });
    });
}

function addPosition(name) {
    return new Promise((resolve, reject) => {
        db.run(`INSERT INTO positions (name) VALUES (?)`, [name], function(err) {
            if (err) reject(err);
            else resolve(this.lastID);
        });
    });
}

function deletePosition(id) {
    return new Promise((resolve, reject) => {
        db.run(`DELETE FROM positions WHERE id = ?`, [id], function(err) {
            if (err) reject(err);
            else resolve(this.changes);
        });
    });
}

// Функции для работы с пользователями
function getUsers() {
    return new Promise((resolve, reject) => {
        db.all(`SELECT u.*, r.name as role_name FROM users u
                JOIN roles r ON u.role_id = r.id
                ORDER BY u.id`, (err, rows) => {
            if (err) reject(err);
            else resolve(rows || []);
        });
    });
}

function createUser(login, password, roleId) {
    return new Promise((resolve, reject) => {
        db.run(`INSERT INTO users (login, password, role_id) VALUES (?, ?, ?)`,
               [login, password, roleId], function(err) {
            if (err) reject(err);
            else resolve(this.lastID);
        });
    });
}

function deleteUser(id) {
    return new Promise((resolve, reject) => {
        db.run(`DELETE FROM users WHERE id = ?`, [id], function(err) {
            if (err) reject(err);
            else resolve(this.changes);
        });
    });
}

function updateUserRole(userId, roleId) {
    return new Promise((resolve, reject) => {
        db.run(`UPDATE users SET role_id = ? WHERE id = ?`, [roleId, userId], function(err) {
            if (err) reject(err);
            else resolve(this.changes);
        });
    });
}

// Функция для получения значения настройки
function getSettingValue(key) {
    return new Promise((resolve, reject) => {
        db.get(`SELECT value FROM settings WHERE key = ?`, [key], (err, row) => {
            if (err) reject(err);
            else resolve(row ? parseFloat(row.value) : 0);
        });
    });
}

// Функция для получения или создания периода
function getOrCreatePayrollPeriod(year, month) {
    return new Promise((resolve, reject) => {
        db.get(`SELECT * FROM payroll_periods WHERE year = ? AND month = ?`, [year, month], (err, row) => {
            if (err) reject(err);
            else if (row) resolve(row);
            else {
                const startDate = new Date(year, month - 1, 1).toISOString().split('T')[0];
                const endDate = new Date(year, month, 0).toISOString().split('T')[0];
                db.run(`INSERT INTO payroll_periods (year, month, start_date, end_date) VALUES (?, ?, ?, ?)`,
                      [year, month, startDate, endDate], function(err) {
                    if (err) reject(err);
                    else resolve({ id: this.lastID, year, month, start_date: startDate, end_date: endDate });
                });
            }
        });
    });
}

// Функция расчёта зарплаты
async function calculateSalary(employeeId, days, bonus, userId) {
    try {
        // Получение ставки сотрудника
        const employee = await new Promise((resolve, reject) => {
            db.get(`SELECT rate FROM employees WHERE id = ?`, [employeeId], (err, row) => {
                if (err) reject(err);
                else resolve(row);
            });
        });
        
        if (!employee) {
            throw new Error('Сотрудник не найден');
        }
        
        // Получение настроек
        const taxRate = await getSettingValue('tax_rate');
        const workDays = await getSettingValue('work_days_per_month');
        
        // Проверка ввода
        if (days < 0 || days > workDays) {
            throw new Error(`Количество дней должно быть от 0 до ${workDays}`);
        }
        if (bonus < 0) {
            throw new Error('Премия не может быть отрицательной');
        }
        
        // Расчёт
        const accrued = employee.rate * days + bonus;
        const tax = accrued * taxRate;
        const total = accrued - tax;
        
        // Получение текущего периода
        const now = new Date();
        const period = await getOrCreatePayrollPeriod(now.getFullYear(), now.getMonth() + 1);
        
        // Сохранение результата
        const result = await new Promise((resolve, reject) => {
            db.run(`INSERT INTO payroll (employee_id, period_id, days, bonus, tax, total, created_by)
                    VALUES (?, ?, ?, ?, ?, ?, ?)`,
                   [employeeId, period.id, days, bonus, tax, total, userId], function(err) {
                if (err) reject(err);
                else resolve({ id: this.lastID, accrued, tax, total });
            });
        });
        
        return { accrued, tax, total, id: result.id };
    } catch (err) {
        throw err;
    }
}

// Функция получения отчётов
function getPayroll(filters = {}) {
    return new Promise((resolve, reject) => {
        let query = `SELECT p.*, e.full_name, pos.name as position_name,
                    pr.year, pr.month,
                    u.login as created_by_name
                    FROM payroll p
                    JOIN employees e ON p.employee_id = e.id
                    JOIN positions pos ON e.position_id = pos.id
                    JOIN payroll_periods pr ON p.period_id = pr.id
                    LEFT JOIN users u ON p.created_by = u.id`;
        let params = [];
        
        if (filters.employeeId) {
            query += ` WHERE p.employee_id = ?`;
            params.push(filters.employeeId);
        }
        
        query += ` ORDER BY pr.year DESC, pr.month DESC, p.created_at DESC`;
        
        db.all(query, params, (err, rows) => {
            if (err) reject(err);
            else resolve(rows || []);
        });
    });
}

// Функция получения начислений сотрудника
function getMyPayroll(userId) {
    return new Promise((resolve, reject) => {
        db.get(`SELECT e.id FROM employees e WHERE e.user_id = ?`, [userId], (err, employee) => {
            if (err) reject(err);
            else if (!employee) resolve([]);
            else {
                getPayroll({ employeeId: employee.id }).then(resolve).catch(reject);
            }
        });
    });
}

// Функция получения настроек
function getSettings() {
    return new Promise((resolve, reject) => {
        db.all(`SELECT * FROM settings`, (err, rows) => {
            if (err) reject(err);
            else resolve(rows || []);
        });
    });
}

// Функция обновления настроек
function updateSetting(key, value) {
    return new Promise((resolve, reject) => {
        db.run(`UPDATE settings SET value = ? WHERE key = ?`, [value.toString(), key], function(err) {
            if (err) reject(err);
            else resolve(this.changes);
        });
    });
}

// Функция получения сотрудников с пользователями
function getEmployeesWithUsers() {
    return new Promise((resolve, reject) => {
        db.all(`SELECT e.*, p.name as position_name, u.login as user_login
                FROM employees e
                JOIN positions p ON e.position_id = p.id
                LEFT JOIN users u ON e.user_id = u.id
                WHERE e.is_active = 1
                ORDER BY e.id`, (err, rows) => {
            if (err) reject(err);
            else resolve(rows || []);
        });
    });
}

// Функция обновления связи сотрудника с пользователем
function updateEmployeeUser(employeeId, userId) {
    return new Promise((resolve, reject) => {
        db.run(`UPDATE employees SET user_id = ? WHERE id = ?`, [userId, employeeId], function(err) {
            if (err) reject(err);
            else resolve(this.changes);
        });
    });
}

// Функция получения текущего периода
function getCurrentPayrollPeriod() {
    const now = new Date();
    return getOrCreatePayrollPeriod(now.getFullYear(), now.getMonth() + 1);
}

// Функция закрытия периода
function closePeriod(periodId, userId) {
    return new Promise((resolve, reject) => {
        db.run(`UPDATE payroll_periods SET is_closed = 1, closed_at = CURRENT_TIMESTAMP, closed_by = ?
                WHERE id = ?`, [userId, periodId], function(err) {
            if (err) reject(err);
            else resolve(this.changes);
        });
    });
}

// Функция добавления записи аудита
function addAuditLog(userId, action, entity, entityId, oldData, newData) {
    return new Promise((resolve, reject) => {
        db.run(`INSERT INTO audit_log (user_id, action, entity, entity_id, old_data, new_data)
                VALUES (?, ?, ?, ?, ?, ?)`,
               [userId, action, entity, entityId, oldData, newData], function(err) {
            if (err) reject(err);
            else resolve(this.lastID);
        });
    });
}

// Экспорт всех функций
module.exports = {
    initDatabase,
    login,
    getEmployees,
    addEmployee,
    deleteEmployee,
    getPositions,
    addPosition,
    deletePosition,
    getUsers,
    createUser,
    deleteUser,
    updateUserRole,
    calculateSalary,
    getPayroll,
    getMyPayroll,
    getSettings,
    updateSetting,
    getEmployeesWithUsers,
    updateEmployeeUser,
    getCurrentPayrollPeriod,
    closePeriod,
    addAuditLog
};