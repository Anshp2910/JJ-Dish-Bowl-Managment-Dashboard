import { formatPaise, parsePaise, rupeesToPaise, paiseToRupees, } from './currency';
export { formatPaise, parsePaise, rupeesToPaise, paiseToRupees };
export function formatCurrency(amount) {
    return formatPaise(amount);
}
export function formatCurrencyPlain(amount) {
    const indianFormat = new Intl.NumberFormat('en-IN', {
        style: 'decimal',
        maximumFractionDigits: 0,
    });
    return indianFormat.format(paiseToRupees(amount));
}
export function formatDate(date) {
    const d = typeof date === 'string' ? new Date(date) : date;
    return d.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    });
}
export function formatDateTime(date) {
    const d = typeof date === 'string' ? new Date(date) : date;
    return d.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
}
export { parsePaise as parseCurrency };
export function parseDateInput(value) {
    if (!value)
        return null;
    const d = new Date(value);
    return isNaN(d.getTime()) ? null : d;
}
export function getDaysBetween(start, end) {
    const msPerDay = 24 * 60 * 60 * 1000;
    const diff = end.getTime() - start.getTime();
    return Math.max(1, Math.ceil(diff / msPerDay));
}
export function generateOrderNo(existing) {
    let max = 0;
    for (const no of existing) {
        const match = no.match(/^ORD-(\d+)$/);
        if (match) {
            const num = parseInt(match[1], 10);
            if (num > max)
                max = num;
        }
    }
    return `ORD-${String(max + 1).padStart(3, '0')}`;
}
export function getInitials(name) {
    return name
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase() || '')
        .join('');
}
export function slugify(text) {
    return text
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, '')
        .replace(/\s+/g, '-')
        .replace(/-+/g, '-')
        .trim();
}
export function classNames(...classes) {
    return classes.filter(Boolean).join(' ');
}
export function formatPhone(phone) {
    const digits = phone.replace(/\D/g, '');
    if (digits.length === 10) {
        return `(${digits.slice(0, 5)}) ${digits.slice(5)}`;
    }
    return phone;
}
export function isValidPhone(phone) {
    return /^\d{10}$/.test(phone.replace(/\D/g, ''));
}
export function rentalDaysBetween(start, end) {
    const startDate = new Date(start);
    const endDate = new Date(end);
    return getDaysBetween(startDate, endDate);
}
export function todayDateInputValue() {
    return new Date().toISOString().split('T')[0];
}
export function isoDaysFromToday(days) {
    const d = new Date();
    d.setDate(d.getDate() + days);
    return d.toISOString();
}
export function debounce(fn, delay) {
    let timer;
    return (...args) => {
        clearTimeout(timer);
        timer = setTimeout(() => fn(...args), delay);
    };
}
