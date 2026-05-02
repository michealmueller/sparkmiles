import { Expense, LatLng, Trip } from './types';

export const IRS_MILEAGE_RATE_2026 = 0.7;

export function createId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function formatDateTime(value: string) {
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit'
  }).format(new Date(value));
}

export function formatShortDate(value: string) {
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  }).format(new Date(value));
}

export function formatMoney(value: number) {
  return new Intl.NumberFormat(undefined, {
    style: 'currency',
    currency: 'USD'
  }).format(Number.isFinite(value) ? value : 0);
}

export function haversineMiles(a: LatLng, b: LatLng) {
  const earthRadiusMiles = 3958.8;
  const toRad = (degree: number) => (degree * Math.PI) / 180;
  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const lat1 = toRad(a.latitude);
  const lat2 = toRad(b.latitude);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;

  return earthRadiusMiles * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

export function routeMiles(points: LatLng[]) {
  return points.reduce((total, point, index) => {
    if (index === 0) return total;
    return total + haversineMiles(points[index - 1], point);
  }, 0);
}

export function businessTrips(trips: Trip[]) {
  return trips.filter((trip) => trip.category === 'spark' || trip.category === 'other_gig');
}

export function monthlyTrips(trips: Trip[], selectedMonth: Date) {
  return trips.filter((trip) => {
    const date = new Date(trip.startTime);
    return (
      date.getFullYear() === selectedMonth.getFullYear() &&
      date.getMonth() === selectedMonth.getMonth()
    );
  });
}

export function yearlyTrips(trips: Trip[], selectedYear: number) {
  return trips.filter((trip) => new Date(trip.startTime).getFullYear() === selectedYear);
}

export function expenseTotal(expenses: Expense[]) {
  return expenses.reduce((total, expense) => total + expense.amount, 0);
}

export function tripTotals(trips: Trip[]) {
  const miles = trips.reduce((total, trip) => total + trip.miles, 0);
  const businessMiles = businessTrips(trips).reduce((total, trip) => total + trip.miles, 0);
  const earnings = trips.reduce((total, trip) => total + trip.earnings, 0);
  const deduction = businessMiles * IRS_MILEAGE_RATE_2026;

  return { miles, businessMiles, earnings, deduction };
}

function escapeCsv(value: string | number) {
  const raw = String(value ?? '');
  return `"${raw.replace(/"/g, '""')}"`;
}

export function tripsToCsv(trips: Trip[]) {
  const rows = [
    ['Date', 'Category', 'Start', 'End', 'Miles', 'Earnings', 'Notes'],
    ...trips.map((trip) => [
      trip.startTime,
      trip.category,
      trip.startLabel,
      trip.endLabel,
      trip.miles.toFixed(2),
      trip.earnings.toFixed(2),
      trip.notes
    ])
  ];

  return rows.map((row) => row.map(escapeCsv).join(',')).join('\n');
}

export function expensesToCsv(expenses: Expense[]) {
  const rows = [
    ['Date', 'Category', 'Vendor', 'Amount', 'Notes'],
    ...expenses.map((expense) => [
      expense.date,
      expense.category,
      expense.vendor,
      expense.amount.toFixed(2),
      expense.notes
    ])
  ];

  return rows.map((row) => row.map(escapeCsv).join(',')).join('\n');
}
