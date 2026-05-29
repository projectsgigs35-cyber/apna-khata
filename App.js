import 'react-native-gesture-handler';
// ANA KHATA — Optimized + Responsive
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { NavigationContainer, useFocusEffect } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { createContext, memo, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal, RefreshControl,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
  View
} from 'react-native';

const API = 'http://192.168.137.198:5000/api';

const getDevice = (w) => w >= 1024 ? 'desktop' : w >= 600 ? 'tablet' : 'mobile';

const useResponsive = () => {
  const { width, height } = useWindowDimensions();
  const device = getDevice(width);
  return useMemo(() => ({
    width, height, device,
    isMobile:  device === 'mobile',
    isTablet:  device === 'tablet',
    isDesktop: device === 'desktop',
    padding: device === 'mobile' ? 16 : 24,
    maxWidth: device === 'desktop' ? 900 : '100%',
    fs: {
      xs:  device === 'mobile' ? 11 : 12,
      sm:  device === 'mobile' ? 13 : 14,
      md:  device === 'mobile' ? 15 : 16,
      lg:  device === 'mobile' ? 18 : 20,
      xl:  device === 'mobile' ? 22 : 26,
      xxl: device === 'mobile' ? 28 : 34,
    },
  }), [width, height]);
};

const C = {
  primary: '#6C3FF5', accent: '#00C48C', danger: '#FF4B4B', warning: '#FFAB00',
  bg: '#0A0F1E', card: '#111827', card2: '#161D2F', text: '#F0F4FF',
  textMuted: '#8892A4', border: '#1E2A45', income: '#00C48C', expense: '#FF4B4B',
};

const ThemeContext = createContext();

const lightTheme = {
  primary: '#6C3FF5', accent: '#00C48C', danger: '#FF4B4B', warning: '#FFAB00',
  bg: '#FFFFFF', card: '#F5F5F5', card2: '#E0E0E0', text: '#000000',
  textMuted: '#666666', border: '#CCCCCC', income: '#00C48C', expense: '#FF4B4B',
};

const darkTheme = C;

const Container = memo(({ children, style }) => {
  const { maxWidth, padding } = useResponsive();
  return (
    <View style={[{ width: '100%', maxWidth, alignSelf: 'center', paddingHorizontal: padding }, style]}>
      {children}
    </View>
  );
});

const api = async (method, endpoint, data = null) => {
  try {
    const token = await AsyncStorage.getItem('token');
    if (!token) {
      console.warn('No auth token found');
      return { error: 'Not authenticated. Please log in.' };
    }
    const opts = { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` } };
    if (data) opts.body = JSON.stringify(data);
    const url = `${API}${endpoint}`;
    console.warn(`API ${method} ${endpoint}`, { url, data });
    const res = await fetch(url, opts);
    const text = await res.text();
    let json = {};
    try {
      json = text ? JSON.parse(text) : {};
    } catch {
      json = {};
    }
    console.warn(`API response ${endpoint}`, { status: res.status, ok: res.ok, json });
    if (!res.ok) return { error: json.error || json.message || `HTTP ${res.status}` };
    return json;
  } catch (e) {
    console.error('API error', { endpoint, error: e });
    return { error: e.message || 'Network error' };
  }
};

const StatCard = memo(({ label, value, color, icon, cardW, fs }) => (
  <View style={[S.statCard, { width: cardW, borderLeftColor: color }]}>
    <Text style={{ fontSize: 22 }}>{icon}</Text>
    <Text style={[S.statValue, { color, fontSize: fs.lg }]}>{value}</Text>
    <Text style={[S.statLabel, { fontSize: fs.xs }]}>{label}</Text>
  </View>
));

// LOGIN
function LoginScreen({ navigation }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const R = useResponsive();
  const { theme, isDarkMode } = useContext(ThemeContext);

  const handleLogin = async () => {
    if (!username.trim() || !password.trim()) return Alert.alert('Error', 'Fill all fields');
    setLoading(true);
    try {
      const res = await fetch(`${API}/auth/login`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: username.trim(), password }),
      });
      const data = await res.json();
      if (data.token) {
        await AsyncStorage.setItem('token', data.token);
        await AsyncStorage.setItem('shopName', data.shopName || 'My Shop');
        navigation.reset({ index: 0, routes: [{ name: 'Main' }] });
      } else Alert.alert('Failed', data.message || 'Invalid credentials');
    } catch (e) {
      Alert.alert('Connection Error', `Cannot connect.\nIP: ${API}\nStart backend first!`);
    }
    setLoading(false);
  };

  return (
    <SafeAreaView style={[S.flex, { backgroundColor: theme.bg }]}>
      <StatusBar barStyle={isDarkMode ? "light-content" : "dark-content"} backgroundColor={theme.bg} />
      <ScrollView contentContainerStyle={[S.flex, S.center]}>
        <View style={{ width: '100%', maxWidth: R.isDesktop ? 420 : R.isTablet ? 380 : '100%', padding: R.padding }}>
          <View style={S.logoBox}>
            <Text style={{ fontSize: 64 }}>🏪</Text>
            <Text style={[S.logoTitle, { fontSize: R.fs.xxl }]}>Apna Khata</Text>
            <Text style={[S.logoSub, { fontSize: R.fs.sm }]}>آپ کا ڈیجیٹل کھاتہ</Text>
          </View>
          <View style={S.loginCard}>
            <Text style={[S.loginHeading, { fontSize: R.fs.xl }]}>Sign In</Text>
            <TextInput style={[S.input, { fontSize: R.fs.md }]} placeholder="Username" placeholderTextColor={theme.textMuted} value={username} onChangeText={setUsername} autoCapitalize="none" autoCorrect={false} />
            <TextInput style={[S.input, { fontSize: R.fs.md }]} placeholder="Password" placeholderTextColor={theme.textMuted} value={password} onChangeText={setPassword} secureTextEntry />
            <TouchableOpacity style={S.btn} onPress={handleLogin} disabled={loading}>
              {loading ? <ActivityIndicator color="#fff" /> : <Text style={S.btnText}>Login</Text>}
            </TouchableOpacity>
            <TouchableOpacity onPress={() => navigation.navigate('Register')}>
              <Text style={[S.linkText, { fontSize: R.fs.sm }]}>No account? Register here</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

// REGISTER
function RegisterScreen({ navigation }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [shopName, setShopName] = useState('');
  const [loading, setLoading] = useState(false);
  const R = useResponsive();
  const { theme } = useContext(ThemeContext);

  const handleRegister = async () => {
    if (!username.trim() || !password.trim()) return Alert.alert('Error', 'Fill required fields');
    setLoading(true);
    try {
      const res = await fetch(`${API}/auth/register`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: username.trim(), password, shopName: shopName.trim() || 'My Shop' }),
      });
      const data = await res.json();
      if (data.token) {
        await AsyncStorage.setItem('token', data.token);
        await AsyncStorage.setItem('shopName', data.shopName || 'My Shop');
        navigation.reset({ index: 0, routes: [{ name: 'Main' }] });
      } else Alert.alert('Failed', data.message || 'Could not register');
    } catch (e) { Alert.alert('Error', `Cannot connect: ${API}`); }
    setLoading(false);
  };

  return (
    <SafeAreaView style={[S.flex, { backgroundColor: theme.bg }]}>
      <ScrollView contentContainerStyle={[S.flex, S.center]}>
        <View style={{ width: '100%', maxWidth: R.isDesktop ? 420 : '100%', padding: R.padding }}>
          <View style={S.logoBox}>
            <Text style={{ fontSize: 64 }}>🏪</Text>
            <Text style={[S.logoTitle, { fontSize: R.fs.xxl }]}>Apna Khata</Text>
            <Text style={[S.logoSub, { fontSize: R.fs.sm }]}>نیا اکاؤنٹ بنائیں</Text>
          </View>
          <View style={S.loginCard}>
            <Text style={[S.loginHeading, { fontSize: R.fs.xl }]}>Register</Text>
            <TextInput style={[S.input, { fontSize: R.fs.md }]} placeholder="Shop name" placeholderTextColor={theme.textMuted} value={shopName} onChangeText={setShopName} />
            <TextInput style={[S.input, { fontSize: R.fs.md }]} placeholder="Username *" placeholderTextColor={theme.textMuted} value={username} onChangeText={setUsername} autoCapitalize="none" autoCorrect={false} />
            <TextInput style={[S.input, { fontSize: R.fs.md }]} placeholder="Password *" placeholderTextColor={theme.textMuted} value={password} onChangeText={setPassword} secureTextEntry />
            <TouchableOpacity style={S.btn} onPress={handleRegister} disabled={loading}>
              {loading ? <ActivityIndicator color="#fff" /> : <Text style={S.btnText}>Create Account</Text>}
            </TouchableOpacity>
            <TouchableOpacity onPress={() => navigation.goBack()}>
              <Text style={[S.linkText, { fontSize: R.fs.sm }]}>Already have account? Login</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

// DASHBOARD
function DashboardScreen({ navigation }) {
  const [stats, setStats] = useState(null);
  const [shopName, setShopName] = useState('My Shop');
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const R = useResponsive();
  const { theme } = useContext(ThemeContext);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [name, data] = await Promise.all([
        AsyncStorage.getItem('shopName'),
        api('GET', '/dashboard'),
      ]);
      if (name) setShopName(name);
      if (data && !data.error) setStats(data);
      else setError(`Backend not reachable at:\n${API}\n\nMake sure server.js is running.`);
    } catch (e) { setError('Connection failed: ' + API); }
  }, []);

  useEffect(() => { load(); }, [load]);
  
  // Refresh when screen comes into focus (after adding sale, etc)
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );
  
  const onRefresh = useCallback(async () => { setRefreshing(true); await load(); setRefreshing(false); }, [load]);

  const cardW = useMemo(() =>
    R.isMobile ? (R.width - R.padding * 2 - 10) / 2
    : R.isTablet ? (R.width - R.padding * 2 - 20) / 3
    : (Math.min(R.width, 900) - R.padding * 2 - 30) / 4,
  [R]);

  const today = useMemo(() => new Date().toLocaleDateString('en-PK', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }), []);

  const quickActions = useMemo(() => [
    { icon: '➕', label: 'Add Sale',    screen: 'Sales' },
    { icon: '💸', label: 'Add Expense', screen: 'Expenses' },
    { icon: '📦', label: 'Inventory',   screen: 'Inventory' },
    { icon: '📊', label: 'Reports',     screen: 'Reports' },
  ], []);

  return (
    <SafeAreaView style={[S.flex, { backgroundColor: theme.bg }]}>
      <ScrollView style={S.flex} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.primary} />} removeClippedSubviews>
        <Container>
          <View style={[S.dashHeader, { paddingTop: R.isMobile ? 16 : 24 }]}>
            <View style={{ flex: 1 }}>
              <Text style={[S.dashGreeting, { fontSize: R.fs.sm }]}>Welcome back 👋</Text>
              <Text style={[S.dashShop, { fontSize: R.fs.xl }]}>{shopName}</Text>
              <Text style={[S.dashDate, { fontSize: R.fs.xs }]}>{today}</Text>
            </View>
            <TouchableOpacity style={S.avatarBtn} onPress={() => navigation.navigate('Settings')}>
              <Text style={{ fontSize: 22 }}>⚙️</Text>
            </TouchableOpacity>
          </View>

          {error && (
            <View style={[S.alertBanner, { backgroundColor: '#1a0a0a' }]}>
              <Text style={[S.alertText, { fontSize: R.fs.sm }]}>❌ {error}</Text>
              <TouchableOpacity onPress={load} style={[S.btn, { marginTop: 10 }]}>
                <Text style={S.btnText}>🔄 Retry</Text>
              </TouchableOpacity>
            </View>
          )}

          {!stats && !error && <ActivityIndicator color={theme.primary} style={{ marginTop: 60 }} size="large" />}

          {stats && (
            <>
              <Text style={[S.sectionTitle, { fontSize: R.fs.xs }]}>Today's Summary</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, paddingVertical: 4 }}>
                <StatCard label="Sales"        value={`Rs. ${stats.todaySales || 0}`}    color={theme.income}  icon="💰" cardW={cardW} fs={R.fs} />
                <StatCard label="Expenses"     value={`Rs. ${stats.todayExpenses || 0}`} color={theme.expense} icon="📤" cardW={cardW} fs={R.fs} />
                <StatCard label="Profit"       value={`Rs. ${stats.todayProfit || 0}`}   color={theme.accent}  icon="📈" cardW={cardW} fs={R.fs} />
                <StatCard label="Transactions" value={stats.todayTx || 0}                color={theme.warning} icon="🧾" cardW={cardW} fs={R.fs} />
              </View>

              <Text style={[S.sectionTitle, { fontSize: R.fs.xs }]}>Khata (کھاتہ)</Text>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <TouchableOpacity style={[S.khataCard, { backgroundColor: '#0d2b1f' }]} onPress={() => navigation.navigate('Receivables')}>
                  <Text style={{ fontSize: 26 }}>📥</Text>
                  <Text style={[S.khataAmt, { color: theme.income, fontSize: R.fs.lg }]}>Rs. {stats.totalReceivable || 0}</Text>
                  <Text style={[S.khataLbl, { fontSize: R.fs.sm }]}>To Receive</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[S.khataCard, { backgroundColor: '#2b1111' }]} onPress={() => navigation.navigate('Payables')}>
                  <Text style={{ fontSize: 26 }}>📤</Text>
                  <Text style={[S.khataAmt, { color: theme.expense, fontSize: R.fs.lg }]}>Rs. {stats.totalPayable || 0}</Text>
                  <Text style={[S.khataLbl, { fontSize: R.fs.sm }]}>To Pay</Text>
                </TouchableOpacity>
              </View>

              {stats.outOfStock > 0 && (
                <TouchableOpacity style={S.alertBanner} onPress={() => navigation.navigate('Inventory')}>
                  <Text style={[S.alertText, { fontSize: R.fs.sm }]}>⚠️ {stats.outOfStock} item(s) out of stock!</Text>
                </TouchableOpacity>
              )}
              {stats.lowStock > 0 && (
                <TouchableOpacity style={[S.alertBanner, { backgroundColor: '#2b2200', borderColor: theme.warning + '44' }]} onPress={() => navigation.navigate('Inventory')}>
                  <Text style={[S.alertText, { color: theme.warning, fontSize: R.fs.sm }]}>📦 {stats.lowStock} running low</Text>
                </TouchableOpacity>
              )}

              <Text style={[S.sectionTitle, { fontSize: R.fs.xs }]}>Quick Actions</Text>
              <View style={{ flexDirection: 'row', gap: R.isMobile ? 8 : 12 }}>
                {quickActions.map(a => (
                  <TouchableOpacity key={a.label} style={[S.quickBtn, { paddingVertical: R.isMobile ? 12 : 18 }]} onPress={() => navigation.navigate(a.screen)}>
                    <Text style={{ fontSize: R.isMobile ? 22 : 28 }}>{a.icon}</Text>
                    <Text style={[S.quickLabel, { fontSize: R.fs.xs }]}>{a.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={[S.sectionTitle, { fontSize: R.fs.xs }]}>Recent Sales</Text>
              {(stats.recentSales || []).map((s, i) => (
                <View key={i} style={S.txRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={[S.txName, { fontSize: R.fs.md }]}>{s.description}</Text>
                    <Text style={[S.txDate, { fontSize: R.fs.xs }]}>{new Date(s.created_at).toLocaleString()}</Text>
                  </View>
                  <Text style={[S.txAmt, { color: theme.income, fontSize: R.fs.md }]}>+Rs. {s.amount}</Text>
                </View>
              ))}
            </>
          )}
        </Container>
        <View style={{ height: 60 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

// SALES
function SalesScreen() {
  const [sales, setSales] = useState([]);
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState({ inventory_id: null, quantity: '1', customer: '', note: '' });
  const [selectedItem, setSelectedItem] = useState(null);
  const [inventory, setInventory] = useState([]);
  const [itemModal, setItemModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState('today');
  const R = useResponsive();
  const { theme } = useContext(ThemeContext);

  const load = useCallback(async () => {
    const data = await api('GET', `/sales?filter=${filter}`);
    if (data?.error) {
      console.warn('Sales load failed:', data.error);
      return false;
    }
    if (!Array.isArray(data)) {
      console.warn('Sales load returned invalid data:', data);
      return false;
    }
    setSales(data);
    return true;
  }, [filter]);

  // Load inventory only once on mount
  useEffect(() => {
    const loadInventory = async () => {
      try {
        console.warn('Loading inventory...');
        const data = await api('GET', '/inventory');
        console.warn('Inventory loaded:', { data, isArray: Array.isArray(data), length: Array.isArray(data) ? data.length : 'N/A' });
        if (data?.error) {
          console.warn('Inventory load error:', data.error);
          return;
        }
        setInventory(Array.isArray(data) ? data : []);
      } catch (error) {
        console.error('Inventory load exception:', error);
      }
    };
    loadInventory();
  }, []); // Empty array - runs only once

  // Load sales when filter changes
  useEffect(() => {
    load();
  }, [load]);

  // Refresh when navigating back to Sales screen
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const addSale = async () => {
    console.warn('===== ADDSALE CLICKED =====');
    console.warn('Form state:', { selectedItem: selectedItem?.name, inventory_id: form.inventory_id, quantity: form.quantity, loading });
    
    const qty = Number(form.quantity);
    console.warn('Validated qty:', qty);
    
    if (!selectedItem) {
      console.warn('ERROR: No selected item');
      Alert.alert('Error', 'Please select an item from inventory');
      return;
    }
    if (!form.quantity || qty <= 0) {
      console.warn('ERROR: Invalid quantity:', { form_qty: form.quantity, num_qty: qty });
      Alert.alert('Error', 'Please enter a valid quantity (must be greater than 0)');
      return;
    }

    setLoading(true);
    const itemId = form.inventory_id;
    const customer = form.customer.trim();
    const note = form.note.trim();

    try {
      console.warn('Saving sale', { itemId, qty, customer, note, selectedItem: selectedItem?.name });
      const res = await api('POST', '/sales', { inventory_id: itemId, quantity: qty, customer, note });
      
      console.warn('API response received:', res);
      if (!res) {
        throw new Error('No response from server');
      }
      if (res.error) {
        throw new Error(res.error);
      }
      if (!res.sale_id && !res.success) {
        throw new Error('Invalid response from server: ' + JSON.stringify(res));
      }

      const newSale = {
        id: res.sale_id || Date.now(),
        description: `${selectedItem.name} (x${qty})`,
        amount: Number(selectedItem.price) * qty,
        customer: customer || null,
        note: note || null,
        created_at: new Date().toISOString(),
      };

      setSales(prev => [newSale, ...prev]);
      setModal(false);
      setForm({ inventory_id: null, quantity: '1', customer: '', note: '' });
      setSelectedItem(null);
      setInventory(prev => prev.map(item =>
        item.id === itemId
          ? { ...item, quantity: item.quantity - qty }
          : item
      ));

      Alert.alert('Success', 'Sale added successfully!');
      
      const success = await load();
      if (!success) {
        console.warn('Warning: Sale saved locally but fresh sales load failed');
      }
    } catch (error) {
      console.error('addSale error:', error);
      Alert.alert('Error', error?.message || 'Unable to save sale');
    } finally {
      setLoading(false);
    }
  };


  const total = useMemo(() => sales.reduce((s, x) => s + Number(x.amount), 0), [sales]);

  const renderItem = useCallback(({ item }) => (
    <View style={S.txRow}>
      <View style={{ flex: 1 }}>
        <Text style={[S.txName, { fontSize: R.fs.md }]}>{item.description}</Text>
        {item.customer ? <Text style={[S.txDate, { fontSize: R.fs.xs }]}>Customer: {item.customer}</Text> : null}
        <Text style={[S.txDate, { fontSize: R.fs.xs }]}>{new Date(item.created_at).toLocaleString()}</Text>
      </View>
      <Text style={[S.txAmt, { color: theme.income, fontSize: R.fs.md }]}>Rs. {Number(item.amount).toLocaleString()}</Text>
    </View>
  ), [R.fs, theme]);

  const selectItem = (item) => {
    setSelectedItem(item);
    setForm(f => ({ ...f, inventory_id: item.id }));
    setItemModal(false);
  };

  const amount = selectedItem ? (Number(selectedItem.price) * Number(form.quantity || 0)).toFixed(2) : '0.00';

  return (
    <SafeAreaView style={[S.flex, { backgroundColor: theme.bg }]}>
      <Container style={{ flex: 1 }}>
        <View style={[S.filterRow, { flexWrap: 'wrap' }]}>
          {['today', 'week', 'month', 'all'].map(f => (
            <TouchableOpacity key={f} style={[S.filterTab, filter === f && S.filterActive]} onPress={() => setFilter(f)}>
              <Text style={[S.filterText, { fontSize: R.fs.sm }, filter === f && { color: theme.primary }]}>{f}</Text>
            </TouchableOpacity>
          ))}
        </View>
        <View style={S.totalBanner}>
          <Text style={[S.totalLabel, { fontSize: R.fs.sm }]}>Total Sales</Text>
          <Text style={[S.totalAmt, { color: theme.income, fontSize: R.fs.xl }]}>Rs. {total.toLocaleString()}</Text>
        </View>
        <FlatList data={sales} keyExtractor={(_, i) => i.toString()} renderItem={renderItem} removeClippedSubviews maxToRenderPerBatch={10} windowSize={5} ListEmptyComponent={<Text style={S.emptyText}>No sales found</Text>} />
      </Container>
      <TouchableOpacity style={S.fab} onPress={() => setModal(true)}>
        <Text style={[S.fabText, { fontSize: R.fs.md }]}>+ Add Sale</Text>
      </TouchableOpacity>
      <Modal visible={modal} transparent animationType="slide">
        <View style={S.modalOverlay}>
          <View style={[S.modalBox, { maxWidth: R.isDesktop ? 500 : '100%', alignSelf: 'center', width: '100%' }]}>
            <Text style={[S.modalTitle, { fontSize: R.fs.lg }]}>Add Sale</Text>
            <TouchableOpacity style={[S.input, { justifyContent: 'center' }]} onPress={() => setItemModal(true)}>
              <Text style={{ color: selectedItem ? theme.text : theme.textMuted, fontSize: R.fs.md }}>
                {selectedItem ? selectedItem.name : 'Select Item from Inventory'}
              </Text>
            </TouchableOpacity>
            {selectedItem && (
              <>
                <Text style={[S.inputLabel, { fontSize: R.fs.xs }]}>Price: Rs. {selectedItem.price}</Text>
                <TextInput style={S.input} placeholder="Quantity" placeholderTextColor={theme.textMuted} value={form.quantity} onChangeText={v => setForm(f => ({ ...f, quantity: v }))} keyboardType="numeric" />
                <Text style={[S.inputLabel, { fontSize: R.fs.xs }]}>Total Amount: Rs. {amount}</Text>
              </>
            )}
            <TextInput style={S.input} placeholder="Customer name (optional)" placeholderTextColor={theme.textMuted} value={form.customer} onChangeText={v => setForm(f => ({ ...f, customer: v }))} />
            <TextInput style={S.input} placeholder="Note (optional)" placeholderTextColor={theme.textMuted} value={form.note} onChangeText={v => setForm(f => ({ ...f, note: v }))} />
            <View style={S.modalBtns}>
              <TouchableOpacity style={[S.btn, { flex: 1, backgroundColor: theme.border }]} onPress={() => { setModal(false); setSelectedItem(null); setForm({ inventory_id: null, quantity: '1', customer: '', note: '' }); }}>
                <Text style={S.btnText}>Cancel</Text>
              </TouchableOpacity>
              <View style={{ width: 10 }} />
              <TouchableOpacity
                style={[S.btn, { flex: 1 }, loading && { opacity: 0.7 }]}
                onPress={() => {
                  console.warn('===== BUTTON PRESSED =====');
                  addSale();
                }}
                disabled={loading}
              >
                {loading ? <ActivityIndicator color="#fff" /> : <Text style={S.btnText}>Save</Text>}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
      <Modal visible={itemModal} transparent animationType="slide">
        <View style={S.modalOverlay}>
          <View style={[S.modalBox, { maxWidth: R.isDesktop ? 500 : '100%', alignSelf: 'center', width: '100%', maxHeight: '70%' }]}>
            <Text style={[S.modalTitle, { fontSize: R.fs.lg }]}>Select Item</Text>
            {inventory.length === 0 ? (
              <Text style={[S.emptyText, { color: theme.text, marginBottom: 16 }]}>No inventory items loaded. Go to Inventory tab to add items.</Text>
            ) : null}
            <FlatList
              data={inventory.filter(i => i.quantity > 0)}
              keyExtractor={item => item.id.toString()}
              renderItem={({ item }) => (
                <TouchableOpacity style={[S.input, { marginBottom: 5 }]} onPress={() => selectItem(item)}>
                  <Text style={{ color: theme.text, fontSize: R.fs.md }}>{item.name} - Rs. {item.price} ({item.quantity} {item.unit})</Text>
                </TouchableOpacity>
              )}
              ListEmptyComponent={
                <Text style={[S.emptyText, { color: theme.text }]}>
                  {inventory.length === 0 ? 'No items added to inventory' : 'All items are out of stock'}
                </Text>
              }
            />
            <TouchableOpacity style={[S.btn, { backgroundColor: theme.border }]} onPress={() => setItemModal(false)}>
              <Text style={S.btnText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

// EXPENSES
function ExpensesScreen() {
  const [expenses, setExpenses] = useState([]);
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState({ description: '', amount: '', category: 'General', note: '' });
  const categories = useMemo(() => ['General', 'Rent', 'Electricity', 'Purchase', 'Salary', 'Transport', 'Other'], []);
  const R = useResponsive();
  const { theme } = useContext(ThemeContext);

  const load = useCallback(async () => {
    const data = await api('GET', '/expenses');
    setExpenses(Array.isArray(data) ? data : []);
  }, []);

  useEffect(() => { load(); }, [load]);

  const addExpense = async () => {
    if (!form.description || !form.amount) return Alert.alert('Error', 'Fill required fields');
    await api('POST', '/expenses', form);
    setModal(false);
    setForm({ description: '', amount: '', category: 'General', note: '' });
    load();
  };

  const total = useMemo(() => expenses.reduce((s, x) => s + Number(x.amount), 0), [expenses]);

  const renderItem = useCallback(({ item }) => (
    <View style={S.txRow}>
      <View style={{ flex: 1 }}>
        <Text style={[S.txName, { fontSize: R.fs.md }]}>{item.description}</Text>
        <Text style={[S.categoryBadge, { fontSize: R.fs.xs }]}>{item.category}</Text>
        <Text style={[S.txDate, { fontSize: R.fs.xs }]}>{new Date(item.created_at).toLocaleString()}</Text>
      </View>
      <Text style={[S.txAmt, { color: theme.expense, fontSize: R.fs.md }]}>-Rs. {Number(item.amount).toLocaleString()}</Text>
    </View>
  ), [R.fs]);

  return (
    <SafeAreaView style={[S.flex, { backgroundColor: theme.bg }]}>
      <Container style={{ flex: 1 }}>
        <View style={S.totalBanner}>
          <Text style={[S.totalLabel, { fontSize: R.fs.sm }]}>Total Expenses</Text>
          <Text style={[S.totalAmt, { color: theme.expense, fontSize: R.fs.xl }]}>Rs. {total.toLocaleString()}</Text>
        </View>
        <FlatList data={expenses} keyExtractor={(_, i) => i.toString()} renderItem={renderItem} removeClippedSubviews maxToRenderPerBatch={10} windowSize={5} ListEmptyComponent={<Text style={S.emptyText}>No expenses found</Text>} />
      </Container>
      <TouchableOpacity style={[S.fab, { backgroundColor: theme.expense }]} onPress={() => setModal(true)}>
        <Text style={[S.fabText, { fontSize: R.fs.md }]}>+ Add Expense</Text>
      </TouchableOpacity>
      <Modal visible={modal} transparent animationType="slide">
        <View style={S.modalOverlay}>
          <View style={[S.modalBox, { maxWidth: R.isDesktop ? 500 : '100%', alignSelf: 'center', width: '100%' }]}>
            <Text style={[S.modalTitle, { fontSize: R.fs.lg }]}>Add Expense</Text>
            <TextInput style={S.input} placeholder="Description *" placeholderTextColor={theme.textMuted} value={form.description} onChangeText={v => setForm(f => ({ ...f, description: v }))} />
            <TextInput style={S.input} placeholder="Amount (Rs.) *" placeholderTextColor={theme.textMuted} value={form.amount} onChangeText={v => setForm(f => ({ ...f, amount: v }))} keyboardType="numeric" />
            <Text style={[S.inputLabel, { fontSize: R.fs.xs }]}>Category</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10 }}>
              {categories.map(cat => (
                <TouchableOpacity key={cat} style={[S.catChip, form.category === cat && S.catChipActive]} onPress={() => setForm(f => ({ ...f, category: cat }))}>
                  <Text style={[S.catText, { fontSize: R.fs.sm }, form.category === cat && { color: '#fff' }]}>{cat}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            <TextInput style={S.input} placeholder="Note (optional)" placeholderTextColor={theme.textMuted} value={form.note} onChangeText={v => setForm(f => ({ ...f, note: v }))} />
            <View style={S.modalBtns}>
              <TouchableOpacity style={[S.btn, { flex: 1, backgroundColor: theme.border }]} onPress={() => setModal(false)}><Text style={S.btnText}>Cancel</Text></TouchableOpacity>
              <View style={{ width: 10 }} />
              <TouchableOpacity style={[S.btn, { flex: 1, backgroundColor: theme.expense }]} onPress={addExpense}><Text style={S.btnText}>Save</Text></TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

// RECEIVABLES
function ReceivablesScreen() {
  const [entries, setEntries] = useState([]);
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState({ person: '', amount: '', note: '', due_date: '' });
  const R = useResponsive();
  const { theme } = useContext(ThemeContext);

  const load = useCallback(async () => {
    const data = await api('GET', '/ledger?type=receivable');
    setEntries(Array.isArray(data) ? data : []);
  }, []);

  useEffect(() => { load(); }, [load]);

  const add = async () => {
    if (!form.person || !form.amount) return Alert.alert('Error', 'Fill required fields');
    await api('POST', '/ledger', { ...form, type: 'receivable' });
    setModal(false);
    setForm({ person: '', amount: '', note: '', due_date: '' });
    load();
  };

  const markPaid = useCallback(async (id) => { await api('PUT', `/ledger/${id}`, { status: 'paid' }); load(); }, [load]);
  const total = useMemo(() => entries.filter(e => e.status === 'pending').reduce((s, x) => s + Number(x.amount), 0), [entries]);

  const renderItem = useCallback(({ item }) => (
    <View style={[S.txRow, item.status === 'paid' && { opacity: 0.5 }]}>
      <View style={{ flex: 1 }}>
        <Text style={[S.txName, { fontSize: R.fs.md }]}>{item.person}</Text>
        {item.note ? <Text style={[S.txDate, { fontSize: R.fs.xs }]}>{item.note}</Text> : null}
        {item.due_date ? <Text style={[S.txDate, { fontSize: R.fs.xs }]}>Due: {item.due_date}</Text> : null}
        <Text style={[S.badge, item.status === 'paid' ? S.badgePaid : S.badgePending, { fontSize: R.fs.xs }]}>
          {item.status === 'paid' ? '✓ Paid' : '⏳ Pending'}
        </Text>
      </View>
      <View style={{ alignItems: 'flex-end' }}>
        <Text style={[S.txAmt, { color: theme.income, fontSize: R.fs.md }]}>Rs. {Number(item.amount).toLocaleString()}</Text>
        {item.status === 'pending' && (
          <TouchableOpacity style={S.smallBtn} onPress={() => markPaid(item.id)}>
            <Text style={[S.smallBtnText, { fontSize: R.fs.xs }]}>Mark Paid</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  ), [R.fs, markPaid]);

  return (
    <SafeAreaView style={[S.flex, { backgroundColor: theme.bg }]}>
      <Container style={{ flex: 1 }}>
        <View style={[S.totalBanner, { borderLeftColor: theme.income }]}>
          <Text style={[S.totalLabel, { fontSize: R.fs.sm }]}>Total to Receive</Text>
          <Text style={[S.totalAmt, { color: theme.income, fontSize: R.fs.xl }]}>Rs. {total.toLocaleString()}</Text>
        </View>
        <FlatList data={entries} keyExtractor={(_, i) => i.toString()} renderItem={renderItem} removeClippedSubviews maxToRenderPerBatch={10} ListEmptyComponent={<Text style={S.emptyText}>No receivables</Text>} />
      </Container>
      <TouchableOpacity style={[S.fab, { backgroundColor: theme.income }]} onPress={() => setModal(true)}>
        <Text style={[S.fabText, { fontSize: R.fs.md }]}>+ Add Entry</Text>
      </TouchableOpacity>
      <Modal visible={modal} transparent animationType="slide">
        <View style={S.modalOverlay}>
          <View style={[S.modalBox, { maxWidth: R.isDesktop ? 500 : '100%', alignSelf: 'center', width: '100%' }]}>
            <Text style={[S.modalTitle, { fontSize: R.fs.lg }]}>Money to Receive (پیسہ آنا ہے)</Text>
            <TextInput style={S.input} placeholder="Person / Customer name *" placeholderTextColor={theme.textMuted} value={form.person} onChangeText={v => setForm(f => ({ ...f, person: v }))} />
            <TextInput style={S.input} placeholder="Amount (Rs.) *" placeholderTextColor={theme.textMuted} value={form.amount} onChangeText={v => setForm(f => ({ ...f, amount: v }))} keyboardType="numeric" />
            <TextInput style={S.input} placeholder="Note / Reason" placeholderTextColor={theme.textMuted} value={form.note} onChangeText={v => setForm(f => ({ ...f, note: v }))} />
            <TextInput style={S.input} placeholder="Due date" placeholderTextColor={theme.textMuted} value={form.due_date} onChangeText={v => setForm(f => ({ ...f, due_date: v }))} />
            <View style={S.modalBtns}>
              <TouchableOpacity style={[S.btn, { flex: 1, backgroundColor: theme.border }]} onPress={() => setModal(false)}><Text style={S.btnText}>Cancel</Text></TouchableOpacity>
              <View style={{ width: 10 }} />
              <TouchableOpacity style={[S.btn, { flex: 1, backgroundColor: theme.income }]} onPress={add}><Text style={S.btnText}>Save</Text></TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

// PAYABLES
function PayablesScreen() {
  const [entries, setEntries] = useState([]);
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState({ person: '', amount: '', note: '', due_date: '' });
  const R = useResponsive();
  const { theme } = useContext(ThemeContext);

  const load = useCallback(async () => {
    const data = await api('GET', '/ledger?type=payable');
    setEntries(Array.isArray(data) ? data : []);
  }, []);

  useEffect(() => { load(); }, [load]);

  const add = async () => {
    if (!form.person || !form.amount) return Alert.alert('Error', 'Fill required fields');
    await api('POST', '/ledger', { ...form, type: 'payable' });
    setModal(false);
    setForm({ person: '', amount: '', note: '', due_date: '' });
    load();
  };

  const markPaid = useCallback(async (id) => { await api('PUT', `/ledger/${id}`, { status: 'paid' }); load(); }, [load]);
  const total = useMemo(() => entries.filter(e => e.status === 'pending').reduce((s, x) => s + Number(x.amount), 0), [entries]);

  const renderItem = useCallback(({ item }) => (
    <View style={[S.txRow, item.status === 'paid' && { opacity: 0.5 }]}>
      <View style={{ flex: 1 }}>
        <Text style={[S.txName, { fontSize: R.fs.md }]}>{item.person}</Text>
        {item.note ? <Text style={[S.txDate, { fontSize: R.fs.xs }]}>{item.note}</Text> : null}
        {item.due_date ? <Text style={[S.txDate, { fontSize: R.fs.xs }]}>Due: {item.due_date}</Text> : null}
        <Text style={[S.badge, item.status === 'paid' ? S.badgePaid : S.badgePending, { fontSize: R.fs.xs }]}>
          {item.status === 'paid' ? '✓ Paid' : '⏳ Pending'}
        </Text>
      </View>
      <View style={{ alignItems: 'flex-end' }}>
        <Text style={[S.txAmt, { color: theme.expense, fontSize: R.fs.md }]}>Rs. {Number(item.amount).toLocaleString()}</Text>
        {item.status === 'pending' && (
          <TouchableOpacity style={[S.smallBtn, { backgroundColor: theme.expense + '33' }]} onPress={() => markPaid(item.id)}>
            <Text style={[S.smallBtnText, { color: theme.expense, fontSize: R.fs.xs }]}>Mark Paid</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  ), [R.fs, markPaid]);

  return (
    <SafeAreaView style={[S.flex, { backgroundColor: theme.bg }]}>
      <Container style={{ flex: 1 }}>
        <View style={[S.totalBanner, { borderLeftColor: theme.expense }]}>
          <Text style={[S.totalLabel, { fontSize: R.fs.sm }]}>Total to Pay</Text>
          <Text style={[S.totalAmt, { color: theme.expense, fontSize: R.fs.xl }]}>Rs. {total.toLocaleString()}</Text>
        </View>
        <FlatList data={entries} keyExtractor={(_, i) => i.toString()} renderItem={renderItem} removeClippedSubviews maxToRenderPerBatch={10} ListEmptyComponent={<Text style={S.emptyText}>No payables</Text>} />
      </Container>
      <TouchableOpacity style={[S.fab, { backgroundColor: theme.expense }]} onPress={() => setModal(true)}>
        <Text style={[S.fabText, { fontSize: R.fs.md }]}>+ Add Entry</Text>
      </TouchableOpacity>
      <Modal visible={modal} transparent animationType="slide">
        <View style={S.modalOverlay}>
          <View style={[S.modalBox, { maxWidth: R.isDesktop ? 500 : '100%', alignSelf: 'center', width: '100%' }]}>
            <Text style={[S.modalTitle, { fontSize: R.fs.lg }]}>Money to Pay (پیسہ دینا ہے)</Text>
            <TextInput style={S.input} placeholder="Person / Supplier name *" placeholderTextColor={theme.textMuted} value={form.person} onChangeText={v => setForm(f => ({ ...f, person: v }))} />
            <TextInput style={S.input} placeholder="Amount (Rs.) *" placeholderTextColor={theme.textMuted} value={form.amount} onChangeText={v => setForm(f => ({ ...f, amount: v }))} keyboardType="numeric" />
            <TextInput style={S.input} placeholder="Note / Reason" placeholderTextColor={theme.textMuted} value={form.note} onChangeText={v => setForm(f => ({ ...f, note: v }))} />
            <TextInput style={S.input} placeholder="Due date" placeholderTextColor={theme.textMuted} value={form.due_date} onChangeText={v => setForm(f => ({ ...f, due_date: v }))} />
            <View style={S.modalBtns}>
              <TouchableOpacity style={[S.btn, { flex: 1, backgroundColor: theme.border }]} onPress={() => setModal(false)}><Text style={S.btnText}>Cancel</Text></TouchableOpacity>
              <View style={{ width: 10 }} />
              <TouchableOpacity style={[S.btn, { flex: 1, backgroundColor: theme.expense }]} onPress={add}><Text style={S.btnText}>Save</Text></TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

// INVENTORY
function InventoryScreen() {
  const [items, setItems] = useState([]);
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState({ name: '', quantity: '', unit: 'pcs', low_alert: '5', price: '', category: '' });
  const [search, setSearch] = useState('');
  const [viewFilter, setViewFilter] = useState('all');
  const R = useResponsive();
  const { theme } = useContext(ThemeContext);

  const load = useCallback(async () => {
    const data = await api('GET', '/inventory');
    setItems(Array.isArray(data) ? data : []);
  }, []);

  useEffect(() => { load(); }, [load]);

  const add = async () => {
    if (!form.name || !form.quantity) return Alert.alert('Error', 'Fill required fields');
    await api('POST', '/inventory', form);
    setModal(false);
    setForm({ name: '', quantity: '', unit: 'pcs', low_alert: '5', price: '', category: '' });
    load();
  };

  const updateQty = useCallback(async (id, delta) => {
    const item = items.find(i => i.id === id);
    if (!item) return;
    await api('PUT', `/inventory/${id}`, { quantity: Math.max(0, Number(item.quantity) + delta) });
    load();
  }, [items, load]);

  const { outCount, lowCount, filtered } = useMemo(() => {
    const outCount = items.filter(i => Number(i.quantity) === 0).length;
    const lowCount = items.filter(i => Number(i.quantity) > 0 && Number(i.quantity) <= Number(i.low_alert)).length;
    const filtered = items.filter(i => {
      const ms = i.name.toLowerCase().includes(search.toLowerCase());
      const mf = viewFilter === 'all' ? true : viewFilter === 'out' ? Number(i.quantity) === 0 : Number(i.quantity) > 0 && Number(i.quantity) <= Number(i.low_alert);
      return ms && mf;
    });
    return { outCount, lowCount, filtered };
  }, [items, search, viewFilter]);

  const renderItem = useCallback(({ item }) => {
    const qty = Number(item.quantity);
    const status = qty === 0 ? 'out' : qty <= Number(item.low_alert) ? 'low' : 'ok';
    const sc = status === 'out' ? theme.expense : status === 'low' ? theme.warning : theme.income;
    return (
      <View style={[S.invRow, R.isDesktop && { flex: 1 }]}>
        <View style={{ flex: 1 }}>
          <Text style={[S.txName, { fontSize: R.fs.md }]}>{item.name}</Text>
          {item.category ? <Text style={[S.txDate, { fontSize: R.fs.xs }]}>{item.category}</Text> : null}
          {item.price ? <Text style={[S.txDate, { fontSize: R.fs.xs }]}>Rs. {item.price}</Text> : null}
          <Text style={[S.badge, { backgroundColor: sc + '22', color: sc, fontSize: R.fs.xs }]}>
            {status === 'out' ? '🚫 Out of Stock' : status === 'low' ? '⚠️ Low Stock' : '✓ In Stock'}
          </Text>
        </View>
        <View style={S.qtyControl}>
          <TouchableOpacity style={S.qtyBtn} onPress={() => updateQty(item.id, -1)}>
            <Text style={[S.qtyBtnText, { fontSize: R.fs.lg }]}>−</Text>
          </TouchableOpacity>
          <Text style={[S.qtyText, { color: sc, fontSize: R.fs.md }]}>{qty} {item.unit}</Text>
          <TouchableOpacity style={[S.qtyBtn, { backgroundColor: theme.primary + '33' }]} onPress={() => updateQty(item.id, 1)}>
            <Text style={[S.qtyBtnText, { color: theme.primary, fontSize: R.fs.lg }]}>+</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }, [R.fs, R.isDesktop, updateQty]);

  return (
    <SafeAreaView style={[S.flex, { backgroundColor: theme.bg }]}>
      <Container style={{ flex: 1 }}>
        <TextInput style={[S.input, { marginTop: 12, marginBottom: 0, fontSize: R.fs.md }]} placeholder="🔍 Search..." placeholderTextColor={theme.textMuted} value={search} onChangeText={setSearch} />
        <View style={[S.filterRow, { flexWrap: 'wrap' }]}>
          {[{ key: 'all', label: `All (${items.length})`, color: theme.primary }, { key: 'out', label: `Out (${outCount})`, color: theme.expense }, { key: 'low', label: `Low (${lowCount})`, color: theme.warning }].map(f => (
            <TouchableOpacity key={f.key} style={[S.filterTab, viewFilter === f.key && S.filterActive]} onPress={() => setViewFilter(f.key)}>
              <Text style={[S.filterText, { fontSize: R.fs.xs }, viewFilter === f.key && { color: f.color }]}>{f.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
        <FlatList data={filtered} keyExtractor={(_, i) => i.toString()} renderItem={renderItem} numColumns={R.isDesktop ? 2 : 1} key={R.isDesktop ? 'two' : 'one'} columnWrapperStyle={R.isDesktop ? { gap: 12 } : null} removeClippedSubviews maxToRenderPerBatch={10} windowSize={5} ListEmptyComponent={<Text style={S.emptyText}>No items found</Text>} />
      </Container>
      <TouchableOpacity style={S.fab} onPress={() => setModal(true)}>
        <Text style={[S.fabText, { fontSize: R.fs.md }]}>+ Add Item</Text>
      </TouchableOpacity>
      <Modal visible={modal} transparent animationType="slide">
        <View style={S.modalOverlay}>
          <ScrollView>
            <View style={[S.modalBox, { maxWidth: R.isDesktop ? 500 : '100%', alignSelf: 'center', width: '100%' }]}>
              <Text style={[S.modalTitle, { fontSize: R.fs.lg }]}>Add Inventory Item</Text>
              <TextInput style={S.input} placeholder="Item name *" placeholderTextColor={theme.textMuted} value={form.name} onChangeText={v => setForm(f => ({ ...f, name: v }))} />
              <TextInput style={S.input} placeholder="Quantity *" placeholderTextColor={theme.textMuted} value={form.quantity} onChangeText={v => setForm(f => ({ ...f, quantity: v }))} keyboardType="numeric" />
              <TextInput style={S.input} placeholder="Unit (pcs/kg/litre)" placeholderTextColor={theme.textMuted} value={form.unit} onChangeText={v => setForm(f => ({ ...f, unit: v }))} />
              <TextInput style={S.input} placeholder="Low stock alert (default 5)" placeholderTextColor={theme.textMuted} value={form.low_alert} onChangeText={v => setForm(f => ({ ...f, low_alert: v }))} keyboardType="numeric" />
              <TextInput style={S.input} placeholder="Selling price (Rs.)" placeholderTextColor={theme.textMuted} value={form.price} onChangeText={v => setForm(f => ({ ...f, price: v }))} keyboardType="numeric" />
              <TextInput style={S.input} placeholder="Category (optional)" placeholderTextColor={theme.textMuted} value={form.category} onChangeText={v => setForm(f => ({ ...f, category: v }))} />
              <View style={S.modalBtns}>
                <TouchableOpacity style={[S.btn, { flex: 1, backgroundColor: theme.border }]} onPress={() => setModal(false)}><Text style={S.btnText}>Cancel</Text></TouchableOpacity>
                <View style={{ width: 10 }} />
                <TouchableOpacity style={[S.btn, { flex: 1 }]} onPress={add}><Text style={S.btnText}>Save</Text></TouchableOpacity>
              </View>
            </View>
          </ScrollView>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

// REPORTS
function ReportsScreen() {
  const [report, setReport] = useState(null);
  const [period, setPeriod] = useState('week');
  const R = useResponsive();
  const { theme } = useContext(ThemeContext);

  const load = useCallback(async () => {
    const data = await api('GET', `/reports?period=${period}`);
    setReport(data && !data.error ? data : null);
  }, [period]);

  useEffect(() => { load(); }, [load]);

  const Row = memo(({ label, value, color }) => (
    <View style={S.reportRow}>
      <Text style={[S.reportLabel, { fontSize: R.fs.sm }]}>{label}</Text>
      <Text style={[S.reportValue, { fontSize: R.fs.sm }, color && { color }]}>{value}</Text>
    </View>
  ));

  return (
    <SafeAreaView style={[S.flex, { backgroundColor: theme.bg }]}>
      <ScrollView style={S.flex}>
        <Container>
          <View style={[S.filterRow, { flexWrap: 'wrap' }]}>
            {['today', 'week', 'month', 'year'].map(p => (
              <TouchableOpacity key={p} style={[S.filterTab, period === p && S.filterActive]} onPress={() => setPeriod(p)}>
                <Text style={[S.filterText, { fontSize: R.fs.sm }, period === p && { color: theme.primary }]}>{p}</Text>
              </TouchableOpacity>
            ))}
          </View>
          {!report ? <ActivityIndicator color={theme.primary} style={{ marginTop: 40 }} size="large" /> : (
            <View style={R.isDesktop ? { flexDirection: 'row', flexWrap: 'wrap', gap: 12 } : {}}>
              <View style={[S.reportCard, R.isDesktop && { flex: 1, minWidth: 300 }]}>
                <Text style={[S.reportCardTitle, { fontSize: R.fs.md }]}>Profit & Loss</Text>
                <Row label="Total Sales"    value={`Rs. ${(report.totalSales || 0).toLocaleString()}`}    color={theme.income} />
                <Row label="Total Expenses" value={`Rs. ${(report.totalExpenses || 0).toLocaleString()}`} color={theme.expense} />
                <View style={S.divider} />
                <Row label="Net Profit"     value={`Rs. ${(report.netProfit || 0).toLocaleString()}`}     color={report.netProfit >= 0 ? theme.income : theme.expense} />
              </View>
              <View style={[S.reportCard, R.isDesktop && { flex: 1, minWidth: 300 }]}>
                <Text style={[S.reportCardTitle, { fontSize: R.fs.md }]}>Khata</Text>
                <Row label="Receivable" value={`Rs. ${(report.totalReceivable || 0).toLocaleString()}`} color={theme.income} />
                <Row label="Payable"    value={`Rs. ${(report.totalPayable || 0).toLocaleString()}`}    color={theme.expense} />
              </View>
              <View style={[S.reportCard, R.isDesktop && { flex: 1, minWidth: 300 }]}>
                <Text style={[S.reportCardTitle, { fontSize: R.fs.md }]}>Inventory</Text>
                <Row label="Total Items"     value={report.totalItems || 0} />
                <Row label="Out of Stock"    value={report.outOfStock || 0}  color={theme.expense} />
                <Row label="Low Stock"       value={report.lowStock || 0}    color={theme.warning} />
                <Row label="Inventory Value" value={`Rs. ${(report.inventoryValue || 0).toLocaleString()}`} color={theme.primary} />
              </View>
              {report.topSales?.length > 0 && (
                <View style={[S.reportCard, R.isDesktop && { flex: 1, minWidth: 300 }]}>
                  <Text style={[S.reportCardTitle, { fontSize: R.fs.md }]}>Top Sales</Text>
                  {report.topSales.map((s, i) => <Row key={i} label={`${i + 1}. ${s.description}`} value={`Rs. ${Number(s.total).toLocaleString()}`} color={theme.income} />)}
                </View>
              )}
              {report.expenseByCategory && (
                <View style={[S.reportCard, R.isDesktop && { flex: 1, minWidth: 300 }]}>
                  <Text style={[S.reportCardTitle, { fontSize: R.fs.md }]}>Expenses by Category</Text>
                  {Object.entries(report.expenseByCategory).map(([cat, amt], i) => <Row key={i} label={cat} value={`Rs. ${Number(amt).toLocaleString()}`} color={theme.expense} />)}
                </View>
              )}
            </View>
          )}
        </Container>
        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

// SETTINGS
function SettingsScreen({ navigation }) {
  const R = useResponsive();
  const { theme, toggleTheme, isDarkMode } = useContext(ThemeContext);
  const logout = async () => {
    try {
      console.warn('Logging out...');
      await AsyncStorage.clear();
      console.warn('AsyncStorage cleared, navigating to Login');
      navigation.reset({ index: 0, routes: [{ name: 'Login' }] });
    } catch (error) {
      console.error('Logout error:', error);
      Alert.alert('Error', 'Failed to logout. Please try again.');
    }
  };
  return (
    <SafeAreaView style={[S.flex, { backgroundColor: theme.bg }]}>
      <Container>
        <View style={[S.reportCard, { marginTop: R.padding }]}>
          <Text style={[S.reportCardTitle, { fontSize: R.fs.md }]}>Account</Text>
          <TouchableOpacity style={[S.btn, { backgroundColor: theme.expense }]} onPress={logout}>
            <Text style={S.btnText}>Logout</Text>
          </TouchableOpacity>
        </View>
        <View style={[S.reportCard, { marginTop: R.padding }]}>
          <Text style={[S.reportCardTitle, { fontSize: R.fs.md }]}>Theme</Text>
          <TouchableOpacity style={[S.btn, { backgroundColor: theme.primary }]} onPress={toggleTheme}>
            <Text style={S.btnText}>{isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}</Text>
          </TouchableOpacity>
        </View>
      </Container>
    </SafeAreaView>
  );
}

// NAVIGATION
const RootStack = createStackNavigator();
const AppStack  = createStackNavigator();
const Tab       = createBottomTabNavigator();
const tabIcons  = { Dashboard: '🏠', Sales: '💰', Expenses: '📤', Inventory: '📦', Reports: '📊' };

function MainTabs() {
  const R = useResponsive();
  const { theme } = useContext(ThemeContext);
  return (
    <Tab.Navigator screenOptions={({ route }) => ({
      tabBarIcon: () => <Text style={{ fontSize: R.isMobile ? 20 : 24 }}>{tabIcons[route.name]}</Text>,
      tabBarStyle: { backgroundColor: theme.card, borderTopColor: theme.border, paddingBottom: R.isMobile ? 4 : 8, height: R.isMobile ? 62 : 72 },
      tabBarActiveTintColor: theme.primary, tabBarInactiveTintColor: theme.textMuted,
      tabBarLabelStyle: { fontSize: R.isMobile ? 11 : 13, fontWeight: '600' },
      headerStyle: { backgroundColor: theme.card, shadowColor: 'transparent', elevation: 0 },
      headerTintColor: theme.text, headerTitleStyle: { fontWeight: '700', fontSize: R.fs.lg },
    })}>
      <Tab.Screen name="Dashboard" component={DashboardScreen} />
      <Tab.Screen name="Sales"     component={SalesScreen} />
      <Tab.Screen name="Expenses"  component={ExpensesScreen} />
      <Tab.Screen name="Inventory" component={InventoryScreen} />
      <Tab.Screen name="Reports"   component={ReportsScreen} />
    </Tab.Navigator>
  );
}

function MainStack() {
  const { theme } = useContext(ThemeContext);
  return (
    <AppStack.Navigator screenOptions={{ headerStyle: { backgroundColor: theme.card }, headerTintColor: theme.text, headerShown: false }}>
      <AppStack.Screen name="Tabs"        component={MainTabs} />
      <AppStack.Screen name="Receivables" component={ReceivablesScreen} options={{ headerShown: true, title: 'Receivables (آنا ہے)' }} />
      <AppStack.Screen name="Payables"    component={PayablesScreen}    options={{ headerShown: true, title: 'Payables (دینا ہے)' }} />
      <AppStack.Screen name="Settings"    component={SettingsScreen}    options={{ headerShown: true, title: 'Settings' }} />
    </AppStack.Navigator>
  );
}

export default function App() {
  const [ready, setReady] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(true); // default dark

  useEffect(() => {
    AsyncStorage.getItem('token').then(t => { setIsLoggedIn(!!t); setReady(true); });
    AsyncStorage.getItem('isDarkMode').then(val => {
      if (val !== null) setIsDarkMode(val === 'true');
    });
  }, []);

  if (!ready) return (
    <View style={[S.flex, S.center, { backgroundColor: darkTheme.bg }]}>
      <ActivityIndicator color={darkTheme.primary} size="large" />
    </View>
  );

  const theme = isDarkMode ? darkTheme : lightTheme;
  const toggleTheme = async () => {
    const newMode = !isDarkMode;
    setIsDarkMode(newMode);
    await AsyncStorage.setItem('isDarkMode', newMode.toString());
  };

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, isDarkMode }}>
      <NavigationContainer>
        <RootStack.Navigator screenOptions={{ headerShown: false }}>
          {isLoggedIn ? (
            <RootStack.Screen name="Main" component={MainStack} />
          ) : (
            <>
              <RootStack.Screen name="Login"    component={LoginScreen} />
              <RootStack.Screen name="Register" component={RegisterScreen} />
              <RootStack.Screen name="Main"     component={MainStack} />
            </>
          )}
        </RootStack.Navigator>
      </NavigationContainer>
    </ThemeContext.Provider>
  );
}

const S = StyleSheet.create({
  flex:   { flex: 1 },
  center: { justifyContent: 'center', alignItems: 'center' },
  logoBox:      { alignItems: 'center', marginBottom: 32 },
  logoTitle:    { fontWeight: '800', color: C.primary, marginTop: 8 },
  logoSub:      { color: C.textMuted, marginTop: 4 },
  loginCard:    { backgroundColor: C.card, borderRadius: 20, padding: 24, borderWidth: 1, borderColor: C.border },
  loginHeading: { fontWeight: '700', color: C.text, marginBottom: 20 },
  input:        { backgroundColor: C.card2, color: C.text, borderRadius: 12, padding: 14, marginBottom: 12, borderWidth: 1, borderColor: C.border },
  inputLabel:   { color: C.textMuted, fontSize: 13, marginBottom: 6 },
  btn:          { backgroundColor: C.primary, borderRadius: 12, padding: 15, alignItems: 'center' },
  btnText:      { color: '#fff', fontWeight: '700', fontSize: 15 },
  linkText:     { color: C.primary, textAlign: 'center', marginTop: 16 },
  dashHeader:   { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', paddingBottom: 16 },
  dashGreeting: { color: C.textMuted },
  dashShop:     { color: C.text, fontWeight: '800', marginTop: 2 },
  dashDate:     { color: C.textMuted, marginTop: 2 },
  avatarBtn:    { backgroundColor: C.card, padding: 12, borderRadius: 14, borderWidth: 1, borderColor: C.border },
  sectionTitle: { color: C.textMuted, fontWeight: '700', letterSpacing: 1, marginTop: 20, marginBottom: 10, textTransform: 'uppercase' },
  statCard:     { backgroundColor: C.card, padding: 16, borderRadius: 16, borderLeftWidth: 4, borderWidth: 1, borderColor: C.border, marginBottom: 4 },
  statValue:    { fontWeight: '800', marginTop: 8 },
  statLabel:    { color: C.textMuted, marginTop: 2 },
  khataCard:    { flex: 1, borderRadius: 16, padding: 18, alignItems: 'center', borderWidth: 1, borderColor: C.border },
  khataAmt:     { fontWeight: '800', marginTop: 6 },
  khataLbl:     { color: C.textMuted, marginTop: 4 },
  alertBanner:  { marginTop: 12, backgroundColor: '#2b1111', borderRadius: 12, padding: 14, borderWidth: 1, borderColor: C.expense + '44' },
  alertText:    { color: C.expense, fontWeight: '600' },
  quickBtn:     { flex: 1, backgroundColor: C.card, borderRadius: 14, paddingHorizontal: 8, alignItems: 'center', borderWidth: 1, borderColor: C.border },
  quickLabel:   { color: C.textMuted, fontWeight: '600', marginTop: 4 },
  txRow:        { backgroundColor: C.card, marginBottom: 8, borderRadius: 14, padding: 14, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderWidth: 1, borderColor: C.border },
  txName:       { color: C.text, fontWeight: '600' },
  txDate:       { color: C.textMuted, marginTop: 2 },
  txAmt:        { fontWeight: '800' },
  totalBanner:  { backgroundColor: C.card, marginVertical: 12, borderRadius: 14, padding: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderLeftWidth: 4, borderLeftColor: C.primary, borderWidth: 1, borderColor: C.border },
  totalLabel:   { color: C.textMuted },
  totalAmt:     { fontWeight: '800' },
  filterRow:    { flexDirection: 'row', paddingVertical: 10, gap: 6 },
  filterTab:    { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, backgroundColor: C.card, borderWidth: 1, borderColor: C.border },
  filterActive: { borderColor: C.primary },
  filterText:   { color: C.textMuted, fontWeight: '600', textTransform: 'capitalize' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.75)', justifyContent: 'flex-end' },
  modalBox:     { backgroundColor: C.card, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, paddingBottom: 40 },
  modalTitle:   { color: C.text, fontWeight: '700', marginBottom: 16 },
  modalBtns:    { flexDirection: 'row', marginTop: 8 },
  fab:          { position: 'absolute', bottom: 20, right: 20, backgroundColor: C.primary, borderRadius: 28, paddingVertical: 14, paddingHorizontal: 24, elevation: 8, shadowColor: C.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.4, shadowRadius: 8 },
  fabText:      { color: '#fff', fontWeight: '700' },
  badge:        { marginTop: 4, alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8, fontWeight: '600', overflow: 'hidden' },
  badgePaid:    { backgroundColor: C.income + '22', color: C.income },
  badgePending: { backgroundColor: C.warning + '22', color: C.warning },
  catChip:      { marginRight: 8, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, backgroundColor: C.card2, borderWidth: 1, borderColor: C.border },
  catChipActive:{ backgroundColor: C.primary, borderColor: C.primary },
  catText:      { color: C.textMuted, fontWeight: '600' },
  invRow:       { backgroundColor: C.card, marginBottom: 8, borderRadius: 14, padding: 14, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderWidth: 1, borderColor: C.border },
  qtyControl:   { flexDirection: 'row', alignItems: 'center', gap: 8 },
  qtyBtn:       { backgroundColor: C.expense + '33', borderRadius: 8, width: 34, height: 34, justifyContent: 'center', alignItems: 'center' },
  qtyBtnText:   { color: C.expense, fontWeight: '800' },
  qtyText:      { fontWeight: '700', minWidth: 52, textAlign: 'center' },
  reportCard:      { backgroundColor: C.card, marginBottom: 12, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: C.border },
  reportCardTitle: { color: C.text, fontWeight: '700', marginBottom: 14 },
  reportRow:    { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: C.border },
  reportLabel:  { color: C.textMuted },
  reportValue:  { color: C.text, fontWeight: '700' },
  divider:      { height: 1, backgroundColor: C.border, marginVertical: 8 },
  smallBtn:     { marginTop: 6, backgroundColor: C.income + '33', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8 },
  smallBtnText: { color: C.income, fontWeight: '600' },
  emptyText:    { color: C.textMuted, textAlign: 'center', marginTop: 60, fontSize: 16 },
  categoryBadge:{ color: C.primary, marginTop: 2 },
});