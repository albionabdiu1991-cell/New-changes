import { useEffect, useState } from 'react';
import { Bell, AlertCircle, CheckCircle } from 'lucide-react';
import { supabase, type CarAlert, type NotificationSetting } from '../lib/supabase';

type NotificationPanelProps = {
  alerts: CarAlert[];
};

export default function NotificationPanel({ alerts }: NotificationPanelProps) {
  const [settings, setSettings] = useState<NotificationSetting[]>([]);
  const [showSettings, setShowSettings] = useState(false);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    const { data } = await supabase
      .from('notification_settings')
      .select('*')
      .order('notification_type');

    if (data) setSettings(data);
  };

  const updateSetting = async (id: string, updates: Partial<NotificationSetting>) => {
    await supabase
      .from('notification_settings')
      .update(updates)
      .eq('id', id);

    loadSettings();
  };

  const criticalAlerts = alerts.filter(a => a.daysUntilExpiry <= 7);
  const warningAlerts = alerts.filter(a => a.daysUntilExpiry > 7 && a.daysUntilExpiry <= 30);

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <div className="flex justify-between items-center mb-4">
        <div className="flex items-center gap-2">
          <Bell className="text-blue-600" size={24} />
          <h2 className="text-xl font-bold text-gray-900">Notifications</h2>
        </div>
        <button
          onClick={() => setShowSettings(!showSettings)}
          className="text-sm text-blue-600 hover:text-blue-700"
        >
          {showSettings ? 'Hide' : 'Settings'}
        </button>
      </div>

      {showSettings && (
        <div className="mb-6 p-4 bg-gray-50 rounded-lg space-y-3">
          <h3 className="font-semibold text-gray-900 mb-2">Notification Settings</h3>
          {settings.map((setting) => (
            <div key={setting.id} className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={setting.enabled}
                  onChange={(e) => updateSetting(setting.id, { enabled: e.target.checked })}
                  className="w-4 h-4 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
                />
                <span className="text-sm text-gray-700 capitalize">{setting.notification_type}</span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min="1"
                  max="365"
                  value={setting.days_before}
                  onChange={(e) => updateSetting(setting.id, { days_before: parseInt(e.target.value) })}
                  className="w-16 px-2 py-1 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-blue-500"
                />
                <span className="text-sm text-gray-600">days before</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {alerts.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-8 text-center">
          <CheckCircle className="text-green-500 mb-2" size={48} />
          <p className="text-gray-600">All vehicles are up to date!</p>
        </div>
      ) : (
        <div className="space-y-4">
          {criticalAlerts.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold text-red-600 mb-2 flex items-center gap-2">
                <AlertCircle size={16} />
                URGENT (7 days or less)
              </h3>
              <div className="space-y-2">
                {criticalAlerts.map((alert, idx) => (
                  <div key={idx} className="p-3 bg-red-50 border border-red-200 rounded-lg">
                    <p className="font-semibold text-red-900">
                      {alert.car.year} {alert.car.make} {alert.car.model}
                    </p>
                    <p className="text-sm text-red-700">
                      {alert.type.charAt(0).toUpperCase() + alert.type.slice(1)} expires in{' '}
                      <strong>{alert.daysUntilExpiry} day{alert.daysUntilExpiry !== 1 ? 's' : ''}</strong>
                    </p>
                    <p className="text-xs text-red-600 mt-1">
                      Expiry: {new Date(alert.expiryDate).toLocaleDateString()}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {warningAlerts.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold text-amber-600 mb-2 flex items-center gap-2">
                <AlertCircle size={16} />
                UPCOMING (8-30 days)
              </h3>
              <div className="space-y-2">
                {warningAlerts.map((alert, idx) => (
                  <div key={idx} className="p-3 bg-amber-50 border border-amber-200 rounded-lg">
                    <p className="font-semibold text-amber-900">
                      {alert.car.year} {alert.car.make} {alert.car.model}
                    </p>
                    <p className="text-sm text-amber-700">
                      {alert.type.charAt(0).toUpperCase() + alert.type.slice(1)} expires in{' '}
                      <strong>{alert.daysUntilExpiry} days</strong>
                    </p>
                    <p className="text-xs text-amber-600 mt-1">
                      Expiry: {new Date(alert.expiryDate).toLocaleDateString()}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
