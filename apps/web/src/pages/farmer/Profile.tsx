import { useEffect, useState } from 'react';
import { farmProfile, plots } from '../../lib/api';
import {
  Loader2,
  Plus,
  Trash2,
  MapPin,
  Save,
  Navigation,
  Crosshair,
} from 'lucide-react';
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  useMapEvents,
} from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix for default marker icon
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl:
    'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl:
    'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl:
    'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

// Custom farm marker icon
const farmIcon = new L.Icon({
  iconUrl:
    'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png',
  shadowUrl:
    'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

const IRRIGATION_TYPES = ['RAINFED', 'DRIP', 'SPRINKLER', 'RIVER', 'OTHER'];
const REGIONS = ['Kigali', 'Northern', 'Southern', 'Eastern', 'Western'];

// Rwanda center coordinates
const RWANDA_CENTER: [number, number] = [-1.9403, 29.8739];

// Map click handler component
function MapClickHandler({
  onLocationSelect,
}: {
  onLocationSelect: (lat: number, lon: number) => void;
}) {
  useMapEvents({
    click(e) {
      onLocationSelect(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

export default function Profile() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [profile, setProfile] = useState<any>(null);
  const [plotList, setPlotList] = useState<any[]>([]);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [form, setForm] = useState({
    region: '',
    district: '',
    sector: '',
    gpsLat: '',
    gpsLon: '',
    farmSizeHa: '',
    irrigationType: 'RAINFED',
  });

  const [newPlot, setNewPlot] = useState({
    areaHa: '',
    soilType: '',
    lastCrop: '',
  });

  const [gettingLocation, setGettingLocation] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [profileRes, plotsRes] = await Promise.all([
        farmProfile.get().catch(() => null),
        plots.list().catch(() => null),
      ]);

      if (profileRes?.data?.data) {
        const p = profileRes.data.data;
        setProfile(p);
        setForm({
          region: p.region || '',
          district: p.district || '',
          sector: p.sector || '',
          gpsLat: p.gpsLat?.toString() || '',
          gpsLon: p.gpsLon?.toString() || '',
          farmSizeHa: p.farmSizeHa?.toString() || '',
          irrigationType: p.irrigationType || 'RAINFED',
        });
      }
      setPlotList(plotsRes?.data?.data || []);
    } catch (err) {
      console.error('Failed to load data', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSaving(true);

    try {
      const data = {
        region: form.region,
        district: form.district,
        sector: form.sector,
        gpsLat: form.gpsLat ? parseFloat(form.gpsLat) : undefined,
        gpsLon: form.gpsLon ? parseFloat(form.gpsLon) : undefined,
        farmSizeHa: parseFloat(form.farmSizeHa),
        irrigationType: form.irrigationType,
      };

      if (profile) {
        await farmProfile.update(data);
      } else {
        await farmProfile.create(data);
      }

      setSuccess('Profile saved successfully!');
      loadData();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to save profile');
    } finally {
      setSaving(false);
    }
  };

  const handleAddPlot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPlot.areaHa || !newPlot.soilType) return;

    try {
      await plots.create({
        areaHa: parseFloat(newPlot.areaHa),
        soilType: newPlot.soilType,
        lastCrop: newPlot.lastCrop || undefined,
      });
      setNewPlot({ areaHa: '', soilType: '', lastCrop: '' });
      loadData();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to add plot');
    }
  };

  const handleDeletePlot = async (id: string) => {
    if (!confirm('Delete this plot?')) return;
    try {
      await plots.delete(id);
      loadData();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to delete plot');
    }
  };

  const handleGetCurrentLocation = () => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by your browser');
      return;
    }

    setGettingLocation(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setForm({
          ...form,
          gpsLat: position.coords.latitude.toFixed(6),
          gpsLon: position.coords.longitude.toFixed(6),
        });
        setGettingLocation(false);
      },
      (error) => {
        setError('Unable to retrieve your location: ' + error.message);
        setGettingLocation(false);
      },
      { enableHighAccuracy: true }
    );
  };

  const handleMapClick = (lat: number, lon: number) => {
    setForm({
      ...form,
      gpsLat: lat.toFixed(6),
      gpsLon: lon.toFixed(6),
    });
  };

  const mapCenter: [number, number] =
    form.gpsLat && form.gpsLon
      ? [parseFloat(form.gpsLat), parseFloat(form.gpsLon)]
      : RWANDA_CENTER;

  if (loading) {
    return (
      <div className='flex items-center justify-center h-64'>
        <Loader2 className='w-8 h-8 animate-spin text-primary-600' />
      </div>
    );
  }

  return (
    <div className='max-w-3xl mx-auto space-y-6'>
      <div>
        <h1 className='text-2xl font-bold text-gray-900'>Farm Profile</h1>
        <p className='text-gray-600 mt-1'>Manage your farm information</p>
      </div>

      {error && (
        <div className='bg-red-50 text-red-700 p-3 rounded-lg text-sm'>
          {error}
        </div>
      )}
      {success && (
        <div className='bg-green-50 text-green-700 p-3 rounded-lg text-sm'>
          {success}
        </div>
      )}

      {/* Profile Form */}
      <form
        onSubmit={handleSubmit}
        className='bg-white rounded-lg shadow p-6 space-y-4'
      >
        <div className='flex items-center gap-3 mb-4'>
          <MapPin className='w-5 h-5 text-primary-600' />
          <h2 className='font-semibold text-gray-900'>
            Farm Location & Details
          </h2>
        </div>

        <div className='grid md:grid-cols-3 gap-4'>
          <div>
            <label className='block text-sm font-medium text-gray-700 mb-1'>
              Region *
            </label>
            <select
              value={form.region}
              onChange={(e) => setForm({ ...form, region: e.target.value })}
              className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500'
              required
            >
              <option value=''>Select Region</option>
              {REGIONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className='block text-sm font-medium text-gray-700 mb-1'>
              District *
            </label>
            <input
              type='text'
              value={form.district}
              onChange={(e) => setForm({ ...form, district: e.target.value })}
              className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500'
              required
            />
          </div>
          <div>
            <label className='block text-sm font-medium text-gray-700 mb-1'>
              Sector *
            </label>
            <input
              type='text'
              value={form.sector}
              onChange={(e) => setForm({ ...form, sector: e.target.value })}
              className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500'
              required
            />
          </div>
        </div>

        <div className='grid md:grid-cols-2 gap-4'>
          <div>
            <label className='block text-sm font-medium text-gray-700 mb-1'>
              GPS Latitude
            </label>
            <input
              type='number'
              step='any'
              value={form.gpsLat}
              onChange={(e) => setForm({ ...form, gpsLat: e.target.value })}
              className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500'
              placeholder='-1.9403'
            />
          </div>
          <div>
            <label className='block text-sm font-medium text-gray-700 mb-1'>
              GPS Longitude
            </label>
            <input
              type='number'
              step='any'
              value={form.gpsLon}
              onChange={(e) => setForm({ ...form, gpsLon: e.target.value })}
              className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500'
              placeholder='29.8739'
            />
          </div>
        </div>

        {/* Get Current Location Button */}
        <div className='flex items-center gap-3'>
          <button
            type='button'
            onClick={handleGetCurrentLocation}
            disabled={gettingLocation}
            className='flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg font-medium hover:bg-gray-200 disabled:opacity-50 transition-colors'
          >
            {gettingLocation ? (
              <Loader2 className='w-4 h-4 animate-spin' />
            ) : (
              <Navigation className='w-4 h-4' />
            )}
            {gettingLocation
              ? 'Getting location...'
              : 'Use My Current Location'}
          </button>
          <span className='text-sm text-gray-500'>
            or click on the map below
          </span>
        </div>

        {/* Interactive Map */}
        <div className='space-y-2'>
          <label className='block text-sm font-medium text-gray-700'>
            <div className='flex items-center gap-2'>
              <Crosshair className='w-4 h-4 text-gray-500' />
              Farm Location Map
            </div>
          </label>
          <div className='rounded-xl overflow-hidden border border-gray-200 shadow-sm'>
            <MapContainer
              center={mapCenter}
              zoom={form.gpsLat && form.gpsLon ? 14 : 8}
              style={{ height: '350px', width: '100%' }}
              className='z-0'
            >
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url='https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png'
              />
              <MapClickHandler onLocationSelect={handleMapClick} />
              {form.gpsLat && form.gpsLon && (
                <Marker
                  position={[parseFloat(form.gpsLat), parseFloat(form.gpsLon)]}
                  icon={farmIcon}
                >
                  <Popup>
                    <div className='text-center'>
                      <strong className='text-primary-600'>🌾 Your Farm</strong>
                      <br />
                      <span className='text-xs text-gray-600'>
                        {parseFloat(form.gpsLat).toFixed(4)},{' '}
                        {parseFloat(form.gpsLon).toFixed(4)}
                      </span>
                    </div>
                  </Popup>
                </Marker>
              )}
            </MapContainer>
          </div>
          <p className='text-xs text-gray-500'>
            Click anywhere on the map to set your farm location, or enter
            coordinates manually above.
          </p>
        </div>

        <div className='grid md:grid-cols-2 gap-4'>
          <div>
            <label className='block text-sm font-medium text-gray-700 mb-1'>
              Farm Size (hectares) *
            </label>
            <input
              type='number'
              step='0.01'
              min='0.01'
              value={form.farmSizeHa}
              onChange={(e) => setForm({ ...form, farmSizeHa: e.target.value })}
              className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500'
              required
            />
          </div>
          <div>
            <label className='block text-sm font-medium text-gray-700 mb-1'>
              Irrigation Type *
            </label>
            <select
              value={form.irrigationType}
              onChange={(e) =>
                setForm({ ...form, irrigationType: e.target.value })
              }
              className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500'
              required
            >
              {IRRIGATION_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
        </div>

        <button
          type='submit'
          disabled={saving}
          className='flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg font-medium hover:bg-primary-700 disabled:opacity-50'
        >
          {saving ? (
            <Loader2 className='w-4 h-4 animate-spin' />
          ) : (
            <Save className='w-4 h-4' />
          )}
          Save Profile
        </button>
      </form>

      {/* Plots Section */}
      {profile && (
        <div className='bg-white rounded-lg shadow p-6 space-y-4'>
          <h2 className='font-semibold text-gray-900'>Farm Plots</h2>

          {/* Plot List */}
          {plotList.length > 0 ? (
            <div className='space-y-2'>
              {plotList.map((plot: any) => (
                <div
                  key={plot.id}
                  className='flex items-center justify-between p-3 bg-gray-50 rounded-lg'
                >
                  <div>
                    <p className='font-medium'>
                      {plot.areaHa} ha - {plot.soilType}
                    </p>
                    {plot.lastCrop && (
                      <p className='text-sm text-gray-500'>
                        Last crop: {plot.lastCrop}
                      </p>
                    )}
                  </div>
                  <button
                    onClick={() => handleDeletePlot(plot.id)}
                    className='p-2 text-red-600 hover:bg-red-50 rounded'
                  >
                    <Trash2 className='w-4 h-4' />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <p className='text-gray-500 text-sm'>No plots added yet.</p>
          )}

          {/* Add Plot Form */}
          <form onSubmit={handleAddPlot} className='border-t pt-4 mt-4'>
            <p className='font-medium text-gray-700 mb-3'>Add New Plot</p>
            <div className='grid md:grid-cols-4 gap-3'>
              <input
                type='number'
                step='0.01'
                min='0.01'
                placeholder='Area (ha)'
                value={newPlot.areaHa}
                onChange={(e) =>
                  setNewPlot({ ...newPlot, areaHa: e.target.value })
                }
                className='px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500'
                required
              />
              <input
                type='text'
                placeholder='Soil Type'
                value={newPlot.soilType}
                onChange={(e) =>
                  setNewPlot({ ...newPlot, soilType: e.target.value })
                }
                className='px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500'
                required
              />
              <input
                type='text'
                placeholder='Last Crop (optional)'
                value={newPlot.lastCrop}
                onChange={(e) =>
                  setNewPlot({ ...newPlot, lastCrop: e.target.value })
                }
                className='px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500'
              />
              <button
                type='submit'
                className='flex items-center justify-center gap-2 px-4 py-2 bg-gray-800 text-white rounded-lg font-medium hover:bg-gray-900'
              >
                <Plus className='w-4 h-4' />
                Add
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
