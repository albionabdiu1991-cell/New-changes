import { Calendar, Car as CarIcon, Edit, Trash2, User, AlertTriangle } from 'lucide-react';
import { type Car } from '../lib/supabase';

type CarCardProps = {
  car: Car;
  onEdit: (car: Car) => void;
  onDelete: (car: Car) => void;
  alerts: { type: string; daysUntilExpiry: number }[];
};

export default function CarCard({ car, onEdit, onDelete, alerts }: CarCardProps) {
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-green-100 text-green-800';
      case 'pending_renewal':
        return 'bg-yellow-100 text-yellow-800';
      case 'expired':
        return 'bg-red-100 text-red-800';
      case 'decommissioned':
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const formatDate = (date: string | null) => {
    if (!date) return 'N/A';
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  return (
    <div className="bg-white rounded-lg shadow-md hover:shadow-lg transition-shadow p-6">
      <div className="flex justify-between items-start mb-4">
        <div className="flex items-start gap-3">
          <div className="p-2 bg-blue-100 rounded-lg">
            <CarIcon className="text-blue-600" size={24} />
          </div>
          <div>
            <h3 className="text-xl font-bold text-gray-900">
              {car.year} {car.make} {car.model}
            </h3>
            <p className="text-sm text-gray-600 font-mono">{car.license_plate}</p>
          </div>
        </div>
        <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusColor(car.status)}`}>
          {car.status.replace('_', ' ').toUpperCase()}
        </span>
      </div>

      {alerts.length > 0 && (
        <div className="mb-4 space-y-2">
          {alerts.map((alert, idx) => (
            <div key={idx} className="flex items-center gap-2 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
              <AlertTriangle className="text-amber-600" size={16} />
              <span className="text-sm text-amber-800">
                {alert.type.charAt(0).toUpperCase() + alert.type.slice(1)} expires in {alert.daysUntilExpiry} days
              </span>
            </div>
          ))}
        </div>
      )}

      <div className="space-y-2 mb-4">
        <div className="flex items-center gap-2 text-sm text-gray-600">
          <Calendar size={16} />
          <span>Registration Expiry: <strong>{formatDate(car.registration_expiry)}</strong></span>
        </div>
        {car.insurance_expiry && (
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <Calendar size={16} />
            <span>Insurance Expiry: <strong>{formatDate(car.insurance_expiry)}</strong></span>
          </div>
        )}
        {car.inspection_due && (
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <Calendar size={16} />
            <span>Inspection Due: <strong>{formatDate(car.inspection_due)}</strong></span>
          </div>
        )}
        {car.assigned_to && (
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <User size={16} />
            <span>Assigned to: <strong>{car.assigned_to}</strong></span>
          </div>
        )}
      </div>

      {car.notes && (
        <p className="text-sm text-gray-600 mb-4 italic">{car.notes}</p>
      )}

      <div className="flex gap-2 pt-4 border-t">
        <button
          onClick={() => onEdit(car)}
          className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition-colors"
        >
          <Edit size={16} />
          Edit
        </button>
        <button
          onClick={() => onDelete(car)}
          className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition-colors"
        >
          <Trash2 size={16} />
          Delete
        </button>
      </div>
    </div>
  );
}
