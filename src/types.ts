export type TripCategory = 'spark' | 'other_gig' | 'personal' | 'commute' | 'other';

export type ExpenseCategory = 'fuel' | 'maintenance' | 'tolls' | 'parking' | 'car_wash' | 'other';

export type LatLng = {
  latitude: number;
  longitude: number;
  timestamp: number;
};

export type Trip = {
  id: string;
  category: TripCategory;
  startTime: string;
  endTime: string;
  startLabel: string;
  endLabel: string;
  miles: number;
  earnings: number;
  notes: string;
  route: LatLng[];
};

export type ActiveTrip = {
  id: string;
  category: TripCategory;
  startTime: string;
  startLabel: string;
  route: LatLng[];
  miles: number;
};

export type Expense = {
  id: string;
  date: string;
  category: ExpenseCategory;
  amount: number;
  vendor: string;
  notes: string;
};

export type MileageState = {
  trips: Trip[];
  expenses: Expense[];
};
