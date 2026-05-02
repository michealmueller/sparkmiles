import { StatusBar } from 'expo-status-bar';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import {
  BarChart3,
  Car,
  Download,
  Fuel,
  List,
  MapPin,
  Pencil,
  Plus,
  Trash2,
  WalletCards,
  X
} from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View
} from 'react-native';
import { SafeAreaProvider, SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Expense,
  ExpenseCategory,
  MileageState,
  Trip,
  TripCategory
} from './src/types';
import { loadMileageState, saveMileageState } from './src/storage';
import {
  createId,
  expenseTotal,
  expensesToCsv,
  formatDateTime,
  formatMoney,
  formatShortDate,
  IRS_MILEAGE_RATE_2026,
  monthlyTrips,
  tripTotals,
  tripsToCsv,
  yearlyTrips
} from './src/utils';

type Tab = 'track' | 'trips' | 'expenses' | 'reports';

const tripCategories: { label: string; value: TripCategory }[] = [
  { label: 'Spark', value: 'spark' },
  { label: 'Other gig', value: 'other_gig' },
  { label: 'Personal', value: 'personal' },
  { label: 'Commute', value: 'commute' },
  { label: 'Other', value: 'other' }
];

const expenseCategories: { label: string; value: ExpenseCategory }[] = [
  { label: 'Fuel', value: 'fuel' },
  { label: 'Maintenance', value: 'maintenance' },
  { label: 'Tolls', value: 'tolls' },
  { label: 'Parking', value: 'parking' },
  { label: 'Car wash', value: 'car_wash' },
  { label: 'Other', value: 'other' }
];

const tabItems: { label: string; value: Tab; Icon: typeof MapPin }[] = [
  { label: 'Log', value: 'track', Icon: MapPin },
  { label: 'Trips', value: 'trips', Icon: List },
  { label: 'Expenses', value: 'expenses', Icon: WalletCards },
  { label: 'Reports', value: 'reports', Icon: BarChart3 }
];

const defaultTripDraft = {
  category: 'spark' as TripCategory,
  startLabel: 'Walmart pickup',
  endLabel: 'Delivery route',
  miles: '',
  earnings: '',
  notes: ''
};

const defaultExpenseDraft = {
  category: 'fuel' as ExpenseCategory,
  amount: '',
  vendor: '',
  notes: ''
};

export default function App() {
  return (
    <SafeAreaProvider>
      <AppShell />
    </SafeAreaProvider>
  );
}

function AppShell() {
  const [state, setState] = useState<MileageState>({ trips: [], expenses: [] });
  const [activeTab, setActiveTab] = useState<Tab>('track');
  const [loading, setLoading] = useState(true);
  const [tripModalOpen, setTripModalOpen] = useState(false);
  const [expenseModalOpen, setExpenseModalOpen] = useState(false);
  const [editingTrip, setEditingTrip] = useState<Trip | null>(null);
  const [tripDraft, setTripDraft] = useState(defaultTripDraft);
  const [expenseDraft, setExpenseDraft] = useState(defaultExpenseDraft);
  const [statusMessage, setStatusMessage] = useState(
    'Add trips manually and keep a clean mileage record for tax time.'
  );
  const insets = useSafeAreaInsets();

  const sortedTrips = useMemo(
    () => [...state.trips].sort((a, b) => b.startTime.localeCompare(a.startTime)),
    [state.trips]
  );
  const sortedExpenses = useMemo(
    () => [...state.expenses].sort((a, b) => b.date.localeCompare(a.date)),
    [state.expenses]
  );

  const monthTrips = useMemo(() => monthlyTrips(state.trips, new Date()), [state.trips]);
  const yearTrips = useMemo(() => yearlyTrips(state.trips, new Date().getFullYear()), [state.trips]);
  const monthTotals = useMemo(() => tripTotals(monthTrips), [monthTrips]);
  const yearTotals = useMemo(() => tripTotals(yearTrips), [yearTrips]);
  const latestTrip = sortedTrips[0];

  useEffect(() => {
    let mounted = true;
    loadMileageState()
      .then((loadedState) => {
        if (mounted) setState(loadedState);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!loading) {
      saveMileageState(state).catch(() => {
        setStatusMessage('Could not save locally. Try again before closing the app.');
      });
    }
  }, [loading, state]);

  function openManualTrip() {
    setEditingTrip(null);
    setTripDraft(defaultTripDraft);
    setTripModalOpen(true);
  }

  function openEditTrip(trip: Trip) {
    setEditingTrip(trip);
    setTripDraft({
      category: trip.category,
      startLabel: trip.startLabel,
      endLabel: trip.endLabel,
      miles: String(trip.miles),
      earnings: String(trip.earnings),
      notes: trip.notes
    });
    setTripModalOpen(true);
  }

  function saveTripDraft() {
    const miles = Number(tripDraft.miles);
    const earnings = Number(tripDraft.earnings || 0);
    if (!Number.isFinite(miles) || miles <= 0) {
      Alert.alert('Mileage needed', 'Enter the miles for this trip.');
      return;
    }

    const nextTrip: Trip = {
      id: editingTrip?.id ?? createId('trip'),
      category: tripDraft.category,
      startTime: editingTrip?.startTime ?? new Date().toISOString(),
      endTime: editingTrip?.endTime ?? new Date().toISOString(),
      startLabel: tripDraft.startLabel.trim() || 'Pickup',
      endLabel: tripDraft.endLabel.trim() || 'Dropoff',
      miles: Number(miles.toFixed(2)),
      earnings: Number.isFinite(earnings) ? Number(earnings.toFixed(2)) : 0,
      notes: tripDraft.notes.trim(),
      route: editingTrip?.route ?? []
    };

    setState((current) => ({
      ...current,
      trips: editingTrip
        ? current.trips.map((trip) => (trip.id === editingTrip.id ? nextTrip : trip))
        : [nextTrip, ...current.trips]
    }));
    setTripModalOpen(false);
    setStatusMessage(editingTrip ? 'Trip updated.' : 'Manual trip added.');
  }

  function deleteTrip(id: string) {
    setState((current) => ({ ...current, trips: current.trips.filter((trip) => trip.id !== id) }));
    setStatusMessage('Trip deleted.');
  }

  function saveExpenseDraft() {
    const amount = Number(expenseDraft.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      Alert.alert('Amount needed', 'Enter the expense amount.');
      return;
    }

    const nextExpense: Expense = {
      id: createId('expense'),
      date: new Date().toISOString(),
      category: expenseDraft.category,
      amount: Number(amount.toFixed(2)),
      vendor: expenseDraft.vendor.trim(),
      notes: expenseDraft.notes.trim()
    };

    setState((current) => ({ ...current, expenses: [nextExpense, ...current.expenses] }));
    setExpenseDraft(defaultExpenseDraft);
    setExpenseModalOpen(false);
    setStatusMessage('Expense saved.');
  }

  function deleteExpense(id: string) {
    setState((current) => ({
      ...current,
      expenses: current.expenses.filter((expense) => expense.id !== id)
    }));
    setStatusMessage('Expense deleted.');
  }

  async function exportCsv(kind: 'trips' | 'expenses') {
    const csv = kind === 'trips' ? tripsToCsv(sortedTrips) : expensesToCsv(sortedExpenses);
    const filename = `spark-miles-${kind}-${new Date().toISOString().slice(0, 10)}.csv`;

    if (Platform.OS === 'web') {
      setStatusMessage('CSV export is available on iOS and Android in this MVP.');
      return;
    }

    try {
      const uri = `${FileSystem.cacheDirectory}${filename}`;
      await FileSystem.writeAsStringAsync(uri, csv, { encoding: FileSystem.EncodingType.UTF8 });
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, { mimeType: 'text/csv', dialogTitle: filename });
      }
      setStatusMessage(`${kind === 'trips' ? 'Trip' : 'Expense'} CSV ready to share.`);
    } catch {
      setStatusMessage('Could not export the CSV file from this device.');
    }
  }

  if (loading) {
    return (
      <SafeAreaView style={styles.loadingScreen} edges={['top', 'left', 'right', 'bottom']}>
        <ActivityIndicator color="#0f766e" />
        <Text style={styles.loadingText}>Loading Spark Miles</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.screen} edges={['left', 'right', 'bottom']}>
      <StatusBar style="dark" />
      <View style={[styles.appBar, { paddingTop: Math.max(insets.top, 12) + 6 }]}>
        <View style={styles.brandBlock}>
          <Image
            source={require('./assets/spark-miles-logo.png')}
            style={styles.brandLogo}
            resizeMode="contain"
          />
          <Text style={styles.brandTagline}>Mileage Log</Text>
        </View>
      </View>

      <View style={styles.tabs}>
        {tabItems.map(({ label, value, Icon }) => (
          <Pressable
            key={value}
            accessibilityRole="button"
            accessibilityLabel={label}
            style={[styles.tabButton, activeTab === value && styles.tabButtonActive]}
            onPress={() => setActiveTab(value)}
          >
            <Icon size={19} color={activeTab === value ? '#f7fbf9' : '#475569'} />
            <Text style={[styles.tabText, activeTab === value && styles.tabTextActive]}>{label}</Text>
          </Pressable>
        ))}
      </View>

      <ScrollView style={styles.content} contentContainerStyle={styles.contentInner}>
        {activeTab === 'track' && (
          <TrackView
            latestTrip={latestTrip}
            monthTotals={monthTotals}
            statusMessage={statusMessage}
            onManualTrip={openManualTrip}
            onAddExpense={() => setExpenseModalOpen(true)}
          />
        )}

        {activeTab === 'trips' && (
          <TripsView
            trips={sortedTrips}
            onAdd={openManualTrip}
            onEdit={openEditTrip}
            onDelete={deleteTrip}
            onExport={() => exportCsv('trips')}
          />
        )}

        {activeTab === 'expenses' && (
          <ExpensesView
            expenses={sortedExpenses}
            onAdd={() => setExpenseModalOpen(true)}
            onDelete={deleteExpense}
            onExport={() => exportCsv('expenses')}
          />
        )}

        {activeTab === 'reports' && (
          <ReportsView
            monthTotals={monthTotals}
            yearTotals={yearTotals}
            expenseTotal={expenseTotal(state.expenses)}
            tripCount={state.trips.length}
            expenseCount={state.expenses.length}
          />
        )}
      </ScrollView>

      <TripModal
        visible={tripModalOpen}
        editing={Boolean(editingTrip)}
        draft={tripDraft}
        setDraft={setTripDraft}
        onClose={() => setTripModalOpen(false)}
        onSave={saveTripDraft}
      />

      <ExpenseModal
        visible={expenseModalOpen}
        draft={expenseDraft}
        setDraft={setExpenseDraft}
        onClose={() => setExpenseModalOpen(false)}
        onSave={saveExpenseDraft}
      />
    </SafeAreaView>
  );
}

function TrackView({
  latestTrip,
  monthTotals,
  statusMessage,
  onManualTrip,
  onAddExpense
}: {
  latestTrip?: Trip;
  monthTotals: ReturnType<typeof tripTotals>;
  statusMessage: string;
  onManualTrip: () => void;
  onAddExpense: () => void;
}) {
  return (
    <View style={styles.stack}>
      <View style={styles.heroPanel}>
        <View style={styles.heroTop}>
          <Text style={styles.heroLabel}>Manual Spark Log</Text>
          <Text style={styles.heroStatus}>{statusMessage}</Text>
        </View>
        <Text style={styles.milesValue}>{monthTotals.businessMiles.toFixed(1)}</Text>
        <Text style={styles.milesLabel}>business miles this month</Text>
        <View style={styles.heroActions}>
          <SecondaryIconButton label="Manual" Icon={Pencil} onPress={onManualTrip} />
          <SecondaryIconButton label="Expense" Icon={Fuel} onPress={onAddExpense} />
        </View>
      </View>

      <View style={styles.metricGrid}>
        <Metric label="This month" value={`${monthTotals.businessMiles.toFixed(1)} mi`} />
        <Metric
          label="Deduction est."
          value={formatMoney(monthTotals.deduction)}
          helper={`IRS rate: $${IRS_MILEAGE_RATE_2026.toFixed(2)}/mi`}
        />
        <Metric label="Earnings" value={formatMoney(monthTotals.earnings)} />
        <Metric label="All miles" value={`${monthTotals.miles.toFixed(1)} mi`} />
      </View>

      {latestTrip ? (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Last Trip</Text>
          <TripCard trip={latestTrip} compact />
        </View>
      ) : (
        <EmptyState title="No trips yet" body="Add a manual Spark trip to build your log." />
      )}
    </View>
  );
}

function TripsView({
  trips,
  onAdd,
  onEdit,
  onDelete,
  onExport
}: {
  trips: Trip[];
  onAdd: () => void;
  onEdit: (trip: Trip) => void;
  onDelete: (id: string) => void;
  onExport: () => void;
}) {
  return (
    <View style={styles.stack}>
      <View style={styles.rowBetween}>
        <Text style={styles.sectionTitle}>Trips</Text>
        <View style={styles.inlineActions}>
          <SecondaryIconButton label="Export" Icon={Download} onPress={onExport} />
          <SecondaryIconButton label="Add" Icon={Plus} onPress={onAdd} />
        </View>
      </View>
      {trips.length === 0 ? (
        <EmptyState
          title="No mileage logged"
          body="Add your Spark miles manually to build a clean record for taxes."
        />
      ) : (
        trips.map((trip) => (
          <TripCard
            key={trip.id}
            trip={trip}
            onEdit={() => onEdit(trip)}
            onDelete={() => onDelete(trip.id)}
          />
        ))
      )}
    </View>
  );
}

function ExpensesView({
  expenses,
  onAdd,
  onDelete,
  onExport
}: {
  expenses: Expense[];
  onAdd: () => void;
  onDelete: (id: string) => void;
  onExport: () => void;
}) {
  return (
    <View style={styles.stack}>
      <View style={styles.rowBetween}>
        <Text style={styles.sectionTitle}>Expenses</Text>
        <View style={styles.inlineActions}>
          <SecondaryIconButton label="Export" Icon={Download} onPress={onExport} />
          <SecondaryIconButton label="Add" Icon={Plus} onPress={onAdd} />
        </View>
      </View>
      <Text style={styles.totalLine}>{formatMoney(expenseTotal(expenses))} logged</Text>
      {expenses.length === 0 ? (
        <EmptyState title="No expenses yet" body="Fuel, tolls, parking, and maintenance can be captured here." />
      ) : (
        expenses.map((expense) => (
          <View key={expense.id} style={styles.card}>
            <View style={styles.rowBetween}>
              <View style={styles.flexOne}>
                <Text style={styles.cardTitle}>{prettyExpenseCategory(expense.category)}</Text>
                <Text style={styles.cardSub}>
                  {formatShortDate(expense.date)}
                  {expense.vendor ? ` • ${expense.vendor}` : ''}
                </Text>
              </View>
              <Text style={styles.cardAmount}>{formatMoney(expense.amount)}</Text>
            </View>
            {expense.notes ? <Text style={styles.note}>{expense.notes}</Text> : null}
            <View style={styles.cardActions}>
              <IconButton label="Delete" Icon={Trash2} onPress={() => onDelete(expense.id)} />
            </View>
          </View>
        ))
      )}
    </View>
  );
}

function ReportsView({
  monthTotals,
  yearTotals,
  expenseTotal: expenses,
  tripCount,
  expenseCount
}: {
  monthTotals: ReturnType<typeof tripTotals>;
  yearTotals: ReturnType<typeof tripTotals>;
  expenseTotal: number;
  tripCount: number;
  expenseCount: number;
}) {
  const estimatedNet = yearTotals.earnings - expenses;

  return (
    <View style={styles.stack}>
      <Text style={styles.sectionTitle}>Reports</Text>
      <View style={styles.metricGrid}>
        <Metric label="Year business miles" value={`${yearTotals.businessMiles.toFixed(1)} mi`} />
        <Metric label="Year deduction" value={formatMoney(yearTotals.deduction)} />
        <Metric label="Year earnings" value={formatMoney(yearTotals.earnings)} />
        <Metric label="Logged expenses" value={formatMoney(expenses)} />
      </View>
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Current Month Snapshot</Text>
        <ReportLine label="Business miles" value={`${monthTotals.businessMiles.toFixed(2)} mi`} />
        <ReportLine label="All miles" value={`${monthTotals.miles.toFixed(2)} mi`} />
        <ReportLine label="Estimated mileage deduction" value={formatMoney(monthTotals.deduction)} />
        <ReportLine label="Spark/gig earnings" value={formatMoney(monthTotals.earnings)} />
      </View>
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Year To Date</Text>
        <ReportLine label="Trips" value={String(tripCount)} />
        <ReportLine label="Expenses" value={String(expenseCount)} />
        <ReportLine label="Estimated net before taxes" value={formatMoney(estimatedNet)} />
        <Text style={styles.disclaimer}>
          Estimates are for recordkeeping only. Confirm deductible miles and rates with a tax professional.
        </Text>
      </View>
    </View>
  );
}

function TripCard({
  trip,
  compact,
  onEdit,
  onDelete
}: {
  trip: Trip;
  compact?: boolean;
  onEdit?: () => void;
  onDelete?: () => void;
}) {
  return (
    <View style={styles.card}>
      <View style={styles.rowBetween}>
        <View style={styles.flexOne}>
          <Text style={styles.cardTitle}>{prettyTripCategory(trip.category)}</Text>
          <Text style={styles.cardSub}>
            {formatDateTime(trip.startTime)} • {trip.startLabel} to {trip.endLabel}
          </Text>
        </View>
        <Text style={styles.cardMiles}>{trip.miles.toFixed(2)} mi</Text>
      </View>
      {!compact && (
        <>
          <View style={styles.tripFacts}>
            <ReportLine label="Earnings" value={formatMoney(trip.earnings)} />
            <ReportLine label="Deduction est." value={formatMoney(isBusinessTrip(trip) ? trip.miles * IRS_MILEAGE_RATE_2026 : 0)} />
          </View>
          {trip.notes ? <Text style={styles.note}>{trip.notes}</Text> : null}
          <View style={styles.cardActions}>
            {onEdit ? <IconButton label="Edit" Icon={Pencil} onPress={onEdit} /> : null}
            {onDelete ? <IconButton label="Delete" Icon={Trash2} onPress={onDelete} /> : null}
          </View>
        </>
      )}
    </View>
  );
}

function TripModal({
  visible,
  editing,
  draft,
  setDraft,
  onClose,
  onSave
}: {
  visible: boolean;
  editing: boolean;
  draft: typeof defaultTripDraft;
  setDraft: React.Dispatch<React.SetStateAction<typeof defaultTripDraft>>;
  onClose: () => void;
  onSave: () => void;
}) {
  return (
    <Modal animationType="slide" visible={visible} presentationStyle="pageSheet">
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.modalScreen}>
        <ModalHeader title={editing ? 'Edit Trip' : 'Add Trip'} onClose={onClose} />
        <ScrollView contentContainerStyle={styles.modalContent}>
          <Text style={styles.inputLabel}>Category</Text>
          <SegmentedControl
            options={tripCategories}
            value={draft.category}
            onChange={(category) => setDraft((current) => ({ ...current, category }))}
          />
          <Input label="Start" value={draft.startLabel} onChangeText={(startLabel) => setDraft((current) => ({ ...current, startLabel }))} />
          <Input label="End" value={draft.endLabel} onChangeText={(endLabel) => setDraft((current) => ({ ...current, endLabel }))} />
          <Input label="Miles" value={draft.miles} keyboardType="decimal-pad" onChangeText={(miles) => setDraft((current) => ({ ...current, miles }))} />
          <Input label="Earnings" value={draft.earnings} keyboardType="decimal-pad" onChangeText={(earnings) => setDraft((current) => ({ ...current, earnings }))} />
          <Input label="Notes" value={draft.notes} multiline onChangeText={(notes) => setDraft((current) => ({ ...current, notes }))} />
          <PrimaryButton label="Save Trip" Icon={Plus} onPress={onSave} />
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function ExpenseModal({
  visible,
  draft,
  setDraft,
  onClose,
  onSave
}: {
  visible: boolean;
  draft: typeof defaultExpenseDraft;
  setDraft: React.Dispatch<React.SetStateAction<typeof defaultExpenseDraft>>;
  onClose: () => void;
  onSave: () => void;
}) {
  return (
    <Modal animationType="slide" visible={visible} presentationStyle="pageSheet">
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.modalScreen}>
        <ModalHeader title="Add Expense" onClose={onClose} />
        <ScrollView contentContainerStyle={styles.modalContent}>
          <Text style={styles.inputLabel}>Category</Text>
          <SegmentedControl
            options={expenseCategories}
            value={draft.category}
            onChange={(category) => setDraft((current) => ({ ...current, category }))}
          />
          <Input label="Amount" value={draft.amount} keyboardType="decimal-pad" onChangeText={(amount) => setDraft((current) => ({ ...current, amount }))} />
          <Input label="Vendor" value={draft.vendor} onChangeText={(vendor) => setDraft((current) => ({ ...current, vendor }))} />
          <Input label="Notes" value={draft.notes} multiline onChangeText={(notes) => setDraft((current) => ({ ...current, notes }))} />
          <PrimaryButton label="Save Expense" Icon={Plus} onPress={onSave} />
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function ModalHeader({ title, onClose }: { title: string; onClose: () => void }) {
  return (
    <View style={styles.modalHeader}>
      <Text style={styles.modalTitle}>{title}</Text>
      <IconButton label="Close" Icon={X} onPress={onClose} />
    </View>
  );
}

function SegmentedControl<T extends string>({
  options,
  value,
  onChange
}: {
  options: { label: string; value: T }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <View style={styles.segmentWrap}>
      {options.map((option) => (
        <Pressable
          key={option.value}
          style={[styles.segment, value === option.value && styles.segmentActive]}
          onPress={() => onChange(option.value)}
        >
          <Text style={[styles.segmentText, value === option.value && styles.segmentTextActive]}>
            {option.label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

function Input({
  label,
  value,
  onChangeText,
  keyboardType,
  multiline
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  keyboardType?: 'default' | 'decimal-pad';
  multiline?: boolean;
}) {
  return (
    <View style={styles.inputGroup}>
      <Text style={styles.inputLabel}>{label}</Text>
      <TextInput
        style={[styles.input, multiline && styles.textArea]}
        value={value}
        onChangeText={onChangeText}
        keyboardType={keyboardType}
        multiline={multiline}
        placeholderTextColor="#94a3b8"
      />
    </View>
  );
}

function Metric({
  label,
  value,
  helper
}: {
  label: string;
  value: string;
  helper?: string;
}) {
  return (
    <View style={styles.metric}>
      <Text style={styles.metricLabel}>{label}</Text>
      <Text style={styles.metricValue}>{value}</Text>
      {helper ? <Text style={styles.metricHelper}>{helper}</Text> : null}
    </View>
  );
}

function ReportLine({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.reportLine}>
      <Text style={styles.reportLabel}>{label}</Text>
      <Text style={styles.reportValue}>{value}</Text>
    </View>
  );
}

function EmptyState({ title, body }: { title: string; body: string }) {
  return (
    <View style={styles.emptyState}>
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptyBody}>{body}</Text>
    </View>
  );
}

function PrimaryButton({
  label,
  Icon,
  onPress,
  tone
}: {
  label: string;
  Icon: typeof MapPin;
  onPress: () => void;
  tone?: 'danger';
}) {
  return (
    <Pressable style={[styles.primaryButton, tone === 'danger' && styles.dangerButton]} onPress={onPress}>
      <Icon size={18} color="#f8fafc" />
      <Text style={styles.primaryButtonText}>{label}</Text>
    </Pressable>
  );
}

function SecondaryIconButton({ label, Icon, onPress }: { label: string; Icon: typeof MapPin; onPress: () => void }) {
  return (
    <Pressable style={styles.secondaryButton} onPress={onPress}>
      <Icon size={17} color="#0f766e" />
      <Text style={styles.secondaryButtonText}>{label}</Text>
    </Pressable>
  );
}

function IconButton({ label, Icon, onPress }: { label: string; Icon: typeof MapPin; onPress: () => void }) {
  return (
    <Pressable accessibilityLabel={label} style={styles.iconButton} onPress={onPress}>
      <Icon size={17} color="#334155" />
      <Text style={styles.iconButtonText}>{label}</Text>
    </Pressable>
  );
}

function prettyTripCategory(category: TripCategory) {
  return tripCategories.find((item) => item.value === category)?.label ?? 'Trip';
}

function prettyExpenseCategory(category: ExpenseCategory) {
  return expenseCategories.find((item) => item.value === category)?.label ?? 'Expense';
}

function isBusinessTrip(trip: Trip) {
  return trip.category === 'spark' || trip.category === 'other_gig';
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#ffffff'
  },
  loadingScreen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    backgroundColor: '#ffffff'
  },
  loadingText: {
    color: '#0f172a',
    fontWeight: '700'
  },
  appBar: {
    paddingHorizontal: 18,
    paddingBottom: 14,
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between'
  },
  brandBlock: {
    flex: 1,
    paddingRight: 12
  },
  brandLogo: {
    width: 218,
    height: 96,
    marginLeft: -16
  },
  brandTagline: {
    color: '#475569',
    fontSize: 15,
    fontWeight: '800',
    marginTop: -8,
    marginLeft: 6
  },
  tabs: {
    flexDirection: 'row',
    paddingHorizontal: 12,
    gap: 6
  },
  tabButton: {
    flex: 1,
    minHeight: 56,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#dbe7e2'
  },
  tabButtonActive: {
    backgroundColor: '#0f766e',
    borderColor: '#0f766e'
  },
  tabText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#475569'
  },
  tabTextActive: {
    color: '#f7fbf9'
  },
  content: {
    flex: 1
  },
  contentInner: {
    padding: 14,
    paddingBottom: 34,
    backgroundColor: '#ffffff'
  },
  stack: {
    gap: 14
  },
  heroPanel: {
    backgroundColor: '#12312c',
    borderRadius: 8,
    padding: 18,
    gap: 12
  },
  heroTop: {
    gap: 4
  },
  heroLabel: {
    color: '#99f6e4',
    fontWeight: '800',
    textTransform: 'uppercase',
    fontSize: 12
  },
  heroStatus: {
    color: '#d9f7f0',
    lineHeight: 20
  },
  milesValue: {
    color: '#ffffff',
    fontSize: 56,
    fontWeight: '900'
  },
  milesLabel: {
    color: '#b6eee2',
    marginTop: -12,
    fontWeight: '700'
  },
  heroActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10
  },
  metricGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10
  },
  metric: {
    flexGrow: 1,
    flexBasis: '47%',
    minHeight: 86,
    backgroundColor: '#ffffff',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#dbe7e2',
    padding: 14,
    justifyContent: 'space-between'
  },
  metricLabel: {
    color: '#64748b',
    fontWeight: '700',
    fontSize: 12
  },
  metricValue: {
    color: '#0f172a',
    fontWeight: '900',
    fontSize: 22
  },
  metricHelper: {
    color: '#64748b',
    fontSize: 12,
    fontWeight: '700',
    marginTop: 4
  },
  section: {
    gap: 10
  },
  sectionTitle: {
    color: '#0f172a',
    fontSize: 22,
    fontWeight: '900'
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10
  },
  inlineActions: {
    flexDirection: 'row',
    gap: 8
  },
  flexOne: {
    flex: 1
  },
  card: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#dbe7e2',
    borderRadius: 8,
    padding: 14,
    gap: 10
  },
  cardTitle: {
    color: '#0f172a',
    fontWeight: '900',
    fontSize: 16
  },
  cardSub: {
    color: '#64748b',
    lineHeight: 19,
    marginTop: 3
  },
  cardMiles: {
    color: '#0f766e',
    fontWeight: '900',
    fontSize: 19
  },
  cardAmount: {
    color: '#0f172a',
    fontWeight: '900',
    fontSize: 19
  },
  cardActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8
  },
  tripFacts: {
    gap: 4,
    borderTopWidth: 1,
    borderColor: '#e2e8f0',
    paddingTop: 8
  },
  note: {
    color: '#475569',
    lineHeight: 20
  },
  totalLine: {
    color: '#475569',
    fontWeight: '800'
  },
  reportLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 16,
    paddingVertical: 5
  },
  reportLabel: {
    color: '#64748b',
    flex: 1
  },
  reportValue: {
    color: '#0f172a',
    fontWeight: '900'
  },
  disclaimer: {
    color: '#64748b',
    fontSize: 12,
    lineHeight: 18,
    borderTopWidth: 1,
    borderColor: '#e2e8f0',
    paddingTop: 10
  },
  emptyState: {
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderStyle: 'dashed',
    borderRadius: 8,
    padding: 18,
    backgroundColor: '#f8fafc',
    gap: 6
  },
  emptyTitle: {
    color: '#0f172a',
    fontWeight: '900',
    fontSize: 17
  },
  emptyBody: {
    color: '#64748b',
    lineHeight: 20
  },
  primaryButton: {
    minHeight: 46,
    borderRadius: 8,
    paddingHorizontal: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#0f766e'
  },
  dangerButton: {
    backgroundColor: '#b91c1c'
  },
  primaryButtonText: {
    color: '#f8fafc',
    fontWeight: '900'
  },
  secondaryButton: {
    minHeight: 42,
    borderRadius: 8,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: '#ecfeff',
    borderWidth: 1,
    borderColor: '#99f6e4'
  },
  secondaryButtonText: {
    color: '#0f766e',
    fontWeight: '900'
  },
  iconButton: {
    minHeight: 38,
    borderRadius: 8,
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0'
  },
  iconButtonText: {
    color: '#334155',
    fontWeight: '800'
  },
  modalScreen: {
    flex: 1,
    backgroundColor: '#eef7f4'
  },
  modalHeader: {
    paddingHorizontal: 18,
    paddingVertical: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderColor: '#dbe7e2'
  },
  modalTitle: {
    color: '#0f172a',
    fontWeight: '900',
    fontSize: 22
  },
  modalContent: {
    padding: 16,
    gap: 14
  },
  inputGroup: {
    gap: 6
  },
  inputLabel: {
    color: '#334155',
    fontWeight: '800',
    fontSize: 13
  },
  input: {
    minHeight: 48,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    paddingHorizontal: 12,
    backgroundColor: '#ffffff',
    color: '#0f172a',
    fontWeight: '700'
  },
  textArea: {
    minHeight: 96,
    paddingTop: 12,
    textAlignVertical: 'top'
  },
  segmentWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8
  },
  segment: {
    minHeight: 38,
    borderRadius: 8,
    paddingHorizontal: 11,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#cbd5e1'
  },
  segmentActive: {
    backgroundColor: '#0f766e',
    borderColor: '#0f766e'
  },
  segmentText: {
    color: '#475569',
    fontWeight: '800'
  },
  segmentTextActive: {
    color: '#ffffff'
  }
});
