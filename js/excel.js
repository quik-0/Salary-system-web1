// Функция экспорта данных в CSV файл
function exportToCSVFile(data, filename = 'report.csv') {
    if (!data || data.length === 0) {
        alert('Нет данных для экспорта');
        return;
    }
    
    // Определение заголовков на основе ключей первого объекта
    const headers = Object.keys(data[0]);
    
    // Формирование CSV строки
    let csv = headers.join(',') + '\n';
    
    data.forEach(row => {
        const values = headers.map(header => {
            let value = row[header];
            if (value === null || value === undefined) {
                value = '';
            }
            // Экранирование кавычек и обёртывание в кавычки при необходимости
            if (typeof value === 'string' && (value.includes(',') || value.includes('"') || value.includes('\n'))) {
                value = '"' + value.replace(/"/g, '""') + '"';
            }
            return value;
        });
        csv += values.join(',') + '\n';
    });
    
    // Создание и скачивание файла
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