// Хранилище данных в localStorage
const STORAGE_KEYS = {
    USERS: 'salary_users',
    ROLES: 'salary_roles',
    POSITIONS: 'salary_positions',
    EMPLOYEES: 'salary_employees',
    PAYROLL_PERIODS: 'salary_payroll_periods',
    PAYROLL: 'salary_payroll',
    SETTINGS: 'salary_settings',
    AUDIT_LOG: 'salary_audit_log'
};

// ========== ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ ==========
function getNextId(items) {
    if (!items || items.length === 0) return 1;
    return Math.max(...items.map(item => item.id)) + 1;
}

function formatDate(date) {
    return date.toISOString().split('T')[0];
}

// ========== ИНИЦИАЛИЗАЦИЯ ДАННЫХ ==========
function initData() {
    // Роли
    if (!localStorage.getItem(STORAGE_KEYS.ROLES)) {
        localStorage.setItem(STORAGE_KEYS.ROLES, JSON.stringify([
            { id: 1, name: 'admin' },
            { id: 2, name: 'accountant' },
            { id: 3, name: 'manager' },
            { id: 4, name: 'employee' }
        ]));
    }
    
    // Пользователи
    if (!localStorage.getItem(STORAGE_KEYS.USERS)) {
        localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify([
            { id: 1, login: 'admin', password: 'admin123', role_id: 1, created_at: new Date().toISOString() },
            { id: 2, login: 'accountant', password: 'acc123', role_id: 2, created_at: new Date().toISOString() },
            { id: 3, login: 'manager', password: 'mgr123', role_id: 3, created_at: new Date().toISOString() }
        ]));
    }
    
    // Должности
    if (!localStorage.getItem(STORAGE_KEYS.POSITIONS)) {
        localStorage.setItem(STORAGE_KEYS.POSITIONS, JSON.stringify([
            { id: 1, name: 'Программист' },
            { id: 2, name: 'Бухгалтер' },
            { id: 3, name: 'Менеджер' },
            { id: 4, name: 'Системный администратор' }
        ]));
    }
    
    // Сотрудники
    if (!localStorage.getItem(STORAGE_KEYS.EMPLOYEES)) {
        localStorage.setItem(STORAGE_KEYS.EMPLOYEES, JSON.stringify([
            { id: 1, full_name: 'Иванов Иван Иванович', position_id: 1, rate: 2000, is_active: 1, hire_date: '2024-01-15', user_id: null },
            { id: 2, full_name: 'Петрова Анна Сергеевна', position_id: 2, rate: 1800, is_active: 1, hire_date: '2024-02-01', user_id: null },
            { id: 3, full_name: 'Сидоров Петр Алексеевич', position_id: 3, rate: 2500, is_active: 1, hire_date: '2024-01-10', user_id: null }
        ]));
    }
    
    // Настройки
    if (!localStorage.getItem(STORAGE_KEYS.SETTINGS)) {
        localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify([
            { key: 'tax_rate', value: '0.13', description: 'Ставка налога на доходы физических лиц' },
            { key: 'work_days_per_month', value: '22', description: 'Количество рабочих дней в месяце по умолчанию' }
        ]));
    }
    
    // Периоды начисления
    if (!localStorage.getItem(STORAGE_KEYS.PAYROLL_PERIODS)) {
        localStorage.setItem(STORAGE_KEYS.PAYROLL_PERIODS, JSON.stringify([]));
    }
    
    // Начисления
    if (!localStorage.getItem(STORAGE_KEYS.PAYROLL)) {
        localStorage.setItem(STORAGE_KEYS.PAYROLL, JSON.stringify([]));
    }
    
    // Журнал аудита
    if (!localStorage.getItem(STORAGE_KEYS.AUDIT_LOG)) {
        localStorage.setItem(STORAGE_KEYS.AUDIT_LOG, JSON.stringify([]));
    }
}

// ========== АВТОРИЗАЦИЯ ==========
function login(login, password) {
    const users = JSON.parse(localStorage.getItem(STORAGE_KEYS.USERS) || '[]');
    const roles = JSON.parse(localStorage.getItem(STORAGE_KEYS.ROLES) || '[]');
    
    const user = users.find(u => u.login === login && u.password === password);
    if (user) {
        const role = roles.find(r => r.id === user.role_id);
        return { ...user, role_name: role ? role.name : null };
    }
    return null;
}

// ========== СОТРУДНИКИ ==========
function getEmployees() {
    const employees = JSON.parse(localStorage.getItem(STORAGE_KEYS.EMPLOYEES) || '[]');
    const positions = JSON.parse(localStorage.getItem(STORAGE_KEYS.POSITIONS) || '[]');
    
    return employees
        .filter(e => e.is_active === 1)
        .map(e => ({
            ...e,
            position_name: positions.find(p => p.id === e.position_id)?.name || ''
        }));
}

function addEmployee({ fullName, positionId, positionNew, rate }) {
    const employees = JSON.parse(localStorage.getItem(STORAGE_KEYS.EMPLOYEES) || '[]');
    let positions = JSON.parse(localStorage.getItem(STORAGE_KEYS.POSITIONS) || '[]');
    
    let finalPositionId = positionId;
    
    if (positionNew && !positionId) {
        const newId = getNextId(positions);
        positions.push({ id: newId, name: positionNew });
        finalPositionId = newId;
        localStorage.setItem(STORAGE_KEYS.POSITIONS, JSON.stringify(positions));
    }
    
    const newId = getNextId(employees);
    employees.push({
        id: newId,
        full_name: fullName,
        position_id: finalPositionId,
        rate: parseFloat(rate),
        is_active: 1,
        hire_date: formatDate(new Date()),
        user_id: null
    });
    
    localStorage.setItem(STORAGE_KEYS.EMPLOYEES, JSON.stringify(employees));
    return newId;
}

function deleteEmployeeRecord(id) {
    const employees = JSON.parse(localStorage.getItem(STORAGE_KEYS.EMPLOYEES) || '[]');
    const employee = employees.find(e => e.id === id);
    if (employee) {
        employee.is_active = 0;
        localStorage.setItem(STORAGE_KEYS.EMPLOYEES, JSON.stringify(employees));
        return true;
    }
    return false;
}

// ========== ДОЛЖНОСТИ ==========
function getPositions() {
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.POSITIONS) || '[]');
}

function addPosition(name) {
    const positions = JSON.parse(localStorage.getItem(STORAGE_KEYS.POSITIONS) || '[]');
    
    if (positions.some(p => p.name === name)) {
        throw new Error('Должность уже существует');
    }
    
    const newId = getNextId(positions);
    positions.push({ id: newId, name });
    localStorage.setItem(STORAGE_KEYS.POSITIONS, JSON.stringify(positions));
    return newId;
}

function deletePosition(id) {
    const positions = JSON.parse(localStorage.getItem(STORAGE_KEYS.POSITIONS) || '[]');
    const employees = JSON.parse(localStorage.getItem(STORAGE_KEYS.EMPLOYEES) || '[]');
    
    const isUsed = employees.some(e => e.position_id === id && e.is_active === 1);
    if (isUsed) {
        return false;
    }
    
    const filtered = positions.filter(p => p.id !== id);
    localStorage.setItem(STORAGE_KEYS.POSITIONS, JSON.stringify(filtered));
    return true;
}

// ========== ПОЛЬЗОВАТЕЛИ ==========
function getUsers() {
    const users = JSON.parse(localStorage.getItem(STORAGE_KEYS.USERS) || '[]');
    const roles = JSON.parse(localStorage.getItem(STORAGE_KEYS.ROLES) || '[]');
    
    return users.map(u => ({
        ...u,
        role_name: roles.find(r => r.id === u.role_id)?.name || ''
    }));
}

function createUser(login, password, roleId) {
    const users = JSON.parse(localStorage.getItem(STORAGE_KEYS.USERS) || '[]');
    
    if (users.some(u => u.login === login)) {
        throw new Error('Логин уже существует');
    }
    
    const newId = getNextId(users);
    users.push({
        id: newId,
        login,
        password,
        role_id: roleId,
        created_at: new Date().toISOString()
    });
    
    localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));
    return newId;
}

function deleteUser(id) {
    let users = JSON.parse(localStorage.getItem(STORAGE_KEYS.USERS) || '[]');
    const currentUser = JSON.parse(localStorage.getItem('user') || '{}');
    
    if (currentUser.id === id) {
        throw new Error('Нельзя удалить свою учётную запись');
    }
    
    users = users.filter(u => u.id !== id);
    localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));
    
    // Обнулить связь с сотрудником
    const employees = JSON.parse(localStorage.getItem(STORAGE_KEYS.EMPLOYEES) || '[]');
    employees.forEach(e => {
        if (e.user_id === id) {
            e.user_id = null;
        }
    });
    localStorage.setItem(STORAGE_KEYS.EMPLOYEES, JSON.stringify(employees));
}

function updateUserRole(userId, roleId) {
    const users = JSON.parse(localStorage.getItem(STORAGE_KEYS.USERS) || '[]');
    const user = users.find(u => u.id === userId);
    if (user) {
        user.role_id = roleId;
        localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));
    }
}

// ========== СВЯЗЬ СОТРУДНИКОВ С ПОЛЬЗОВАТЕЛЯМИ ==========
function getEmployeesWithUsers() {
    const employees = JSON.parse(localStorage.getItem(STORAGE_KEYS.EMPLOYEES) || '[]');
    const positions = JSON.parse(localStorage.getItem(STORAGE_KEYS.POSITIONS) || '[]');
    const users = JSON.parse(localStorage.getItem(STORAGE_KEYS.USERS) || '[]');
    
    return employees
        .filter(e => e.is_active === 1)
        .map(e => ({
            ...e,
            position_name: positions.find(p => p.id === e.position_id)?.name || '',
            user_login: users.find(u => u.id === e.user_id)?.login || null
        }));
}

function updateEmployeeUser(employeeId, userId) {
    const employees = JSON.parse(localStorage.getItem(STORAGE_KEYS.EMPLOYEES) || '[]');
    const employee = employees.find(e => e.id === employeeId);
    if (employee) {
        employee.user_id = userId;
        localStorage.setItem(STORAGE_KEYS.EMPLOYEES, JSON.stringify(employees));
    }
}

// ========== НАСТРОЙКИ ==========
function getSettings() {
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.SETTINGS) || '[]');
}

function getSettingValue(key) {
    const settings = getSettings();
    const setting = settings.find(s => s.key === key);
    return setting ? parseFloat(setting.value) : 0;
}

// ========== ПЕРИОДЫ НАЧИСЛЕНИЯ ==========
function getOrCreatePayrollPeriod(year, month) {
    let periods = JSON.parse(localStorage.getItem(STORAGE_KEYS.PAYROLL_PERIODS) || '[]');
    let period = periods.find(p => p.year === year && p.month === month);
    
    if (!period) {
        const newId = getNextId(periods);
        const startDate = new Date(year, month - 1, 1).toISOString().split('T')[0];
        const endDate = new Date(year, month, 0).toISOString().split('T')[0];
        period = { id: newId, year, month, start_date: startDate, end_date: endDate, is_closed: 0 };
        periods.push(period);
        localStorage.setItem(STORAGE_KEYS.PAYROLL_PERIODS, JSON.stringify(periods));
    }
    
    return period;
}

// ========== РАСЧЁТ ЗАРПЛАТЫ ==========
function calculateSalary(employeeId, days, bonus, userId) {
    const employees = JSON.parse(localStorage.getItem(STORAGE_KEYS.EMPLOYEES) || '[]');
    const settings = getSettings();
    let payroll = JSON.parse(localStorage.getItem(STORAGE_KEYS.PAYROLL) || '[]');
    
    const employee = employees.find(e => e.id === employeeId);
    if (!employee) throw new Error('Сотрудник не найден');
    
    const taxRate = parseFloat(settings.find(s => s.key === 'tax_rate')?.value || 0.13);
    const workDays = parseFloat(settings.find(s => s.key === 'work_days_per_month')?.value || 22);
    
    if (days < 0 || days > workDays) {
        throw new Error(`Количество дней должно быть от 0 до ${workDays}`);
    }
    if (bonus < 0) throw new Error('Премия не может быть отрицательной');
    
    const accrued = employee.rate * days + bonus;
    const tax = accrued * taxRate;
    const total = accrued - tax;
    
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth() + 1;
    const period = getOrCreatePayrollPeriod(year, month);
    
    const newId = getNextId(payroll);
    payroll.push({
        id: newId,
        employee_id: employeeId,
        period_id: period.id,
        days,
        bonus,
        tax,
        total,
        created_at: now.toISOString(),
        created_by: userId
    });
    
    localStorage.setItem(STORAGE_KEYS.PAYROLL, JSON.stringify(payroll));
    return { accrued, tax, total, id: newId };
}

// ========== ОТЧЁТЫ ==========
function getPayroll(filters = {}) {
    const payroll = JSON.parse(localStorage.getItem(STORAGE_KEYS.PAYROLL) || '[]');
    const employees = JSON.parse(localStorage.getItem(STORAGE_KEYS.EMPLOYEES) || '[]');
    const positions = JSON.parse(localStorage.getItem(STORAGE_KEYS.POSITIONS) || '[]');
    const periods = JSON.parse(localStorage.getItem(STORAGE_KEYS.PAYROLL_PERIODS) || '[]');
    const users = JSON.parse(localStorage.getItem(STORAGE_KEYS.USERS) || '[]');
    
    let result = payroll.map(p => {
        const employee = employees.find(e => e.id === p.employee_id);
        const period = periods.find(pr => pr.id === p.period_id);
        const user = users.find(u => u.id === p.created_by);
        
        return {
            ...p,
            full_name: employee?.full_name || '',
            position_name: positions.find(pos => pos.id === employee?.position_id)?.name || '',
            year: period?.year,
            month: period?.month,
            created_by_name: user?.login || ''
        };
    });
    
    if (filters.employeeId) {
        result = result.filter(r => r.employee_id === filters.employeeId);
    }
    
    result.sort((a, b) => {
        if (a.year !== b.year) return b.year - a.year;
        if (a.month !== b.month) return b.month - a.month;
        return new Date(b.created_at) - new Date(a.created_at);
    });
    
    return result;
}

function getMyPayroll(userId) {
    const employees = JSON.parse(localStorage.getItem(STORAGE_KEYS.EMPLOYEES) || '[]');
    const employee = employees.find(e => e.user_id === userId);
    if (!employee) return [];
    return getPayroll({ employeeId: employee.id });
}

// ========== АУДИТ ==========
function addAuditLog(userId, action, entity, entityId, oldData, newData) {
    const logs = JSON.parse(localStorage.getItem(STORAGE_KEYS.AUDIT_LOG) || '[]');
    logs.push({
        id: logs.length + 1,
        user_id: userId,
        action,
        entity,
        entity_id: entityId,
        old_data: oldData ? JSON.stringify(oldData) : null,
        new_data: newData ? JSON.stringify(newData) : null,
        created_at: new Date().toISOString()
    });
    localStorage.setItem(STORAGE_KEYS.AUDIT_LOG, JSON.stringify(logs));
}

// ========== ЭКСПОРТ В CSV ==========
function exportToCSVFile(data, filename = 'report.csv') {
    if (!data || data.length === 0) {
        alert('Нет данных для экспорта');
        return;
    }
    
    const headers = Object.keys(data[0]);
    
    let csv = headers.join(',') + '\n';
    
    data.forEach(row => {
        const values = headers.map(header => {
            let value = row[header];
            if (value === null || value === undefined) {
                value = '';
            }
            if (typeof value === 'string' && (value.includes(',') || value.includes('"') || value.includes('\n'))) {
                value = '"' + value.replace(/"/g, '""') + '"';
            }
            return value;
        });
        csv += values.join(',') + '\n';
    });
    
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.href = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}

// Функция для экспорта отчёта по зарплате
function exportPayrollToCSV(payrollData, filename = 'salary_report.csv') {
    if (!payrollData || payrollData.length === 0) {
        alert('Нет данных для экспорта');
        return;
    }
    
    const csvData = payrollData.map(row => ({
        'ID': row.id,
        'Сотрудник': row.full_name,
        'Должность': row.position_name,
        'Период': `${row.year}-${row.month}`,
        'Дни': row.days,
        'Премия': row.bonus.toFixed(2),
        'Налог': row.tax.toFixed(2),
        'Итого': row.total.toFixed(2),
        'Дата расчёта': new Date(row.created_at).toLocaleDateString()
    }));
    
    exportToCSVFile(csvData, filename);
}

// Обёртка для совместимости с HTML
function deleteEmployee(id) {
    return deleteEmployeeRecord(id);
}

// ========== ИНИЦИАЛИЗАЦИЯ ПРИ ЗАГРУЗКЕ ==========
initData();