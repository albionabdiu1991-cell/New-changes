import { useEffect, useState } from 'react';
import { Car as CarIcon, Plus, LogOut, LogIn, Search, Filter } from 'lucide-react';
import { supabase, type Car, type CarAlert, type NotificationSetting } from './lib/supabase';
import CarCard from './components/CarCard';
import CarForm from './components/CarForm';
import NotificationPanel from './components/NotificationPanel';
import AuthModal from './components/AuthModal';

function App() {
  const [user, setUser] = useState<any>(null);
  const [cars, setCars] = useState<Car[]>([]);
  const [filteredCars, setFilteredCars] = useState<Car[]>([]);
  const [alerts, setAlerts] = useState<CarAlert[]>([]);
  const [settings, setSettings] = useState<NotificationSetting[]>([]);
  const [showCarForm, setShowCarForm] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [editingCar, setEditingCar] = useState<Car | undefined>();
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  useEffect(() => {
    checkUser();
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      (async () => {
        setUser(session?.user ?? null);
        if (session?.user) {
          await loadData();
        } else {
          setCars([]);
          setAlerts([]);
        }
      })();
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    filterCars();
  }, [cars, searchTerm, statusFilter]);

  useEffect(() => {
    if (user) {
      calculateAlerts();
    }
  }, [cars, settings, user]);

  const checkUser = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    setUser(user);
    if (user) {
      await loadData();
    }
    setLoading(false);
  };

  const loadData = async () => {
    await Promise.all([loadCars(), loadSettings()]);
  };

  const loadCars = async () => {
    const { data } = await supabase
      .from('cars')
      .select('*')
      .order('registration_expiry', { ascending: true });

    if (data) setCars(data);
  };

  const loadSettings = async () => {
    const { data } = await supabase
      .from('notification_settings')
      .select('*');

    if (data) setSettings(data);
  };

  const calculateAlerts = () => {
    const today = new Date();
    const newAlerts: CarAlert[] = [];

    cars.forEach((car) => {
      settings.forEach((setting) => {
        if (!setting.enabled) return;

        let expiryDate: string | null = null;
        if (setting.notification_type === 'registration') {
          expiryDate = car.registration_expiry;
        } else if (setting.notification_type === 'insurance') {
          expiryDate = car.insurance_expiry;
        } else if (setting.notification_type === 'inspection') {
          expiryDate = car.inspection_due;
        }

        if (expiryDate) {
          const expiry = new Date(expiryDate);
          const diffTime = expiry.getTime() - today.getTime();
          const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

          if (diffDays >= 0 && diffDays <= setting.days_before) {
            newAlerts.push({
              car,
              type: setting.notification_type,
              daysUntilExpiry: diffDays,
              expiryDate,
            });
          }
        }
      });
    });

    setAlerts(newAlerts.sort((a, b) => a.daysUntilExpiry - b.daysUntilExpiry));
  };

  const filterCars = () => {
    let filtered = cars;

    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(
        (car) =>
          car.make.toLowerCase().includes(term) ||
          car.model.toLowerCase().includes(term) ||
          car.license_plate.toLowerCase().includes(term) ||
          car.vin.toLowerCase().includes(term) ||
          car.assigned_to.toLowerCase().includes(term)
      );
    }

    if (statusFilter !== 'all') {
      filtered = filtered.filter((car) => car.status === statusFilter);
    }

    setFilteredCars(filtered);
  };

  const handleDelete = async (car: Car) => {
    if (!confirm(`Are you sure you want to delete ${car.year} ${car.make} ${car.model}?`)) {
      return;
    }

    await supabase.from('cars').delete().eq('id', car.id);
    loadCars();
  };

  const handleEdit = (car: Car) => {
    setEditingCar(car);
    setShowCarForm(true);
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-gray-100 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-lg shadow-xl p-8 text-center">
          <div className="flex justify-center mb-6">
            <div className="p-4 bg-blue-100 rounded-full">
              <CarIcon className="text-blue-600" size={48} />
            </div>
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Car Registration Manager</h1>
          <p className="text-gray-600 mb-6">
            Track vehicle registrations, insurance, and inspections for your company fleet
          </p>
          <button
            onClick={() => setShowAuthModal(true)}
            className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            <LogIn size={20} />
            Login or Sign Up
          </button>
        </div>
        {showAuthModal && (
          <AuthModal
            onClose={() => setShowAuthModal(false)}
            onSuccess={() => setShowAuthModal(false)}
          />
        )}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-gray-100">
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                <CarIcon className="text-blue-600" size={28} />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Car Registration Manager</h1>
                <p className="text-sm text-gray-600">{user.email}</p>
              </div>
            </div>
            <button
              onClick={handleSignOut}
              className="flex items-center gap-2 px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <LogOut size={20} />
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          <div className="lg:col-span-2">
            <div className="bg-white rounded-lg shadow-md p-6 mb-6">
              <div className="flex flex-col sm:flex-row gap-4">
                <div className="flex-1 relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                  <input
                    type="text"
                    placeholder="Search by make, model, plate, VIN, or assignee..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
                <div className="flex gap-2">
                  <div className="relative">
                    <Filter className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                    <select
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value)}
                      className="pl-10 pr-8 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 appearance-none bg-white"
                    >
                      <option value="all">All Status</option>
                      <option value="active">Active</option>
                      <option value="pending_renewal">Pending Renewal</option>
                      <option value="expired">Expired</option>
                      <option value="decommissioned">Decommissioned</option>
                    </select>
                  </div>
                  <button
                    onClick={() => {
                      setEditingCar(undefined);
                      setShowCarForm(true);
                    }}
                    className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors whitespace-nowrap"
                  >
                    <Plus size={20} />
                    Add Car
                  </button>
                </div>
              </div>
            </div>

            {filteredCars.length === 0 ? (
              <div className="bg-white rounded-lg shadow-md p-12 text-center">
                <CarIcon className="mx-auto text-gray-400 mb-4" size={48} />
                <h3 className="text-xl font-semibold text-gray-900 mb-2">
                  {cars.length === 0 ? 'No cars registered yet' : 'No cars match your search'}
                </h3>
                <p className="text-gray-600 mb-6">
                  {cars.length === 0
                    ? 'Start by adding your first vehicle to the system'
                    : 'Try adjusting your search or filter criteria'}
                </p>
                {cars.length === 0 && (
                  <button
                    onClick={() => {
                      setEditingCar(undefined);
                      setShowCarForm(true);
                    }}
                    className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                  >
                    <Plus size={20} />
                    Add Your First Car
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {filteredCars.map((car) => {
                  const carAlerts = alerts
                    .filter((a) => a.car.id === car.id)
                    .map((a) => ({ type: a.type, daysUntilExpiry: a.daysUntilExpiry }));
                  return (
                    <CarCard
                      key={car.id}
                      car={car}
                      onEdit={handleEdit}
                      onDelete={handleDelete}
                      alerts={carAlerts}
                    />
                  );
                })}
              </div>
            )}
          </div>

          <div className="lg:col-span-1">
            <NotificationPanel alerts={alerts} />
          </div>
        </div>
      </main>

      {showCarForm && (
        <CarForm
          car={editingCar}
          onClose={() => {
            setShowCarForm(false);
            setEditingCar(undefined);
          }}
          onSuccess={loadCars}
        />
      )}
    </div>
  );
}

export default App;
