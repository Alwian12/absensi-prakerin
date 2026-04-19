import { useState, useEffect } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Calendar as CalendarIcon,
  Plus,
  Edit2,
  Trash2,
  Clock,
  MapPin,
  X,
  CheckCircle,
  AlertCircle
} from 'lucide-react';
import api from '../../utils/api';
import { format, startOfMonth, endOfMonth, startOfWeek, endOfWeek, addDays, isSameMonth, isSameDay, addMonths, subMonths } from 'date-fns';
import { id } from 'date-fns/locale';

function Kalender({ readOnly = false }) {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [events, setEvents] = useState([]);
  const [holidays, setHolidays] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [selectedDate, setSelectedDate] = useState(null);
  const [message, setMessage] = useState({ type: '', text: '' });

  const [formData, setFormData] = useState({
    judul: '',
    deskripsi: '',
    tanggal_mulai: '',
    tanggal_selesai: '',
    tipe: 'kegiatan',
    warna: 'blue'
  });

  const colorClasses = {
    blue: 'bg-blue-100 text-blue-800 border-blue-200',
    green: 'bg-green-100 text-green-800 border-green-200',
    red: 'bg-red-100 text-red-800 border-red-200',
    yellow: 'bg-yellow-100 text-yellow-800 border-yellow-200',
    purple: 'bg-purple-100 text-purple-800 border-purple-200',
    orange: 'bg-orange-100 text-orange-800 border-orange-200',
    pink: 'bg-pink-100 text-pink-800 border-pink-200'
  };

  const typeLabels = {
    kegiatan: 'Kegiatan',
    rapat: 'Rapat',
    libur: 'Libur',
    deadline: 'Deadline',
    lainnya: 'Lainnya'
  };

  useEffect(() => {
    fetchEvents();
    fetchHolidays();
  }, [currentDate]);

  const fetchEvents = async () => {
    try {
      const bulan = currentDate.getMonth() + 1;
      const tahun = currentDate.getFullYear();
      const response = await api.get(`/events?bulan=${bulan}&tahun=${tahun}`);
      // Filter out holidays - they will be shown separately via holidays state
      const nonHolidayEvents = (response.data || []).filter(e => e.tipe !== 'libur');
      setEvents(nonHolidayEvents);
    } catch (error) {
      console.error('Fetch events error:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchHolidays = async () => {
    try {
      const tahun = currentDate.getFullYear();
      const response = await api.get(`/events/holidays?tahun=${tahun}`);
      setHolidays(response.data || []);
    } catch (error) {
      console.error('Fetch holidays error:', error);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (editingEvent) {
        await api.put(`/events/${editingEvent.id}`, formData);
        setMessage({ type: 'success', text: 'Event berhasil diperbarui' });
      } else {
        await api.post('/events', formData);
        setMessage({ type: 'success', text: 'Event berhasil ditambahkan' });
      }
      setShowModal(false);
      resetForm();
      fetchEvents();
    } catch (error) {
      setMessage({
        type: 'error',
        text: error.response?.data?.message || 'Gagal menyimpan event'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (eventId) => {
    if (!confirm('Yakin ingin menghapus event ini?')) return;

    try {
      await api.delete(`/events/${eventId}`);
      setMessage({ type: 'success', text: 'Event berhasil dihapus' });
      fetchEvents();
    } catch (error) {
      setMessage({
        type: 'error',
        text: error.response?.data?.message || 'Gagal menghapus event'
      });
    }
  };

  const openAddModal = (date = null) => {
    setEditingEvent(null);
    setFormData({
      judul: '',
      deskripsi: '',
      tanggal_mulai: date ? format(date, 'yyyy-MM-dd') : format(new Date(), 'yyyy-MM-dd'),
      tanggal_selesai: date ? format(date, 'yyyy-MM-dd') : format(new Date(), 'yyyy-MM-dd'),
      tipe: 'kegiatan',
      warna: 'blue'
    });
    setShowModal(true);
  };

  const openEditModal = (event) => {
    setEditingEvent(event);
    setFormData({
      judul: event.judul,
      deskripsi: event.deskripsi || '',
      tanggal_mulai: format(new Date(event.tanggal_mulai), 'yyyy-MM-dd'),
      tanggal_selesai: format(new Date(event.tanggal_selesai), 'yyyy-MM-dd'),
      tipe: event.tipe,
      warna: event.warna
    });
    setShowModal(true);
  };

  const resetForm = () => {
    setFormData({
      judul: '',
      deskripsi: '',
      tanggal_mulai: '',
      tanggal_selesai: '',
      tipe: 'kegiatan',
      warna: 'blue'
    });
    setEditingEvent(null);
  };

  const getEventsForDate = (date) => {
    return events.filter(event => {
      const start = new Date(event.tanggal_mulai);
      const end = new Date(event.tanggal_selesai);
      return date >= start && date <= end;
    });
  };

  const getHolidayForDate = (date) => {
    return holidays.find(holiday => {
      const holidayDate = new Date(holiday.tanggal_mulai);
      return isSameDay(date, holidayDate);
    });
  };

  const prevMonth = () => setCurrentDate(subMonths(currentDate, 1));
  const nextMonth = () => setCurrentDate(addMonths(currentDate, 1));

  // Generate calendar days
  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(currentDate);
  const calendarStart = startOfWeek(monthStart);
  const calendarEnd = endOfWeek(monthEnd);

  const days = [];
  let day = calendarStart;
  while (day <= calendarEnd) {
    days.push(day);
    day = addDays(day, 1);
  }

  const weekDays = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

  return (
    <div className="min-h-screen bg-gray-50 py-6">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              {readOnly ? 'Kalender Libur' : 'Kalender Kegiatan'}
            </h1>
            <p className="text-gray-600">
              {readOnly ? 'Hari libur nasional dan kegiatan' : 'Jadwal kegiatan dan hari libur'}
            </p>
          </div>
          {!readOnly && (
            <button
              onClick={() => openAddModal()}
              className="btn-primary flex items-center"
            >
              <Plus className="w-4 h-4 mr-2" />
              Tambah Event
            </button>
          )}
        </div>

        {/* Message */}
        {message.text && (
          <div className={`mb-6 p-4 rounded-lg ${
            message.type === 'success'
              ? 'bg-green-50 border border-green-200'
              : 'bg-red-50 border border-red-200'
          }`}>
            <div className="flex items-center">
              {message.type === 'success' ? (
                <CheckCircle className="w-5 h-5 text-green-500 mr-2" />
              ) : (
                <AlertCircle className="w-5 h-5 text-red-500 mr-2" />
              )}
              <p className={message.type === 'success' ? 'text-green-800' : 'text-red-800'}>
                {message.text}
              </p>
            </div>
          </div>
        )}

        {/* Calendar Navigation */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 mb-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <button
                onClick={prevMonth}
                className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <h2 className="text-xl font-semibold text-gray-900">
                {format(currentDate, 'MMMM yyyy', { locale: id })}
              </h2>
              <button
                onClick={nextMonth}
                className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
            <button
              onClick={() => setCurrentDate(new Date())}
              className="text-sm text-blue-600 hover:text-blue-800"
            >
              Hari Ini
            </button>
          </div>
        </div>

        {/* Calendar Grid */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
          {/* Week Days Header */}
          <div className="grid grid-cols-7 border-b border-gray-200">
            {weekDays.map((day, index) => (
              <div
                key={day}
                className={`py-3 text-center text-sm font-semibold ${
                  index === 0 ? 'text-red-600' : index === 6 ? 'text-blue-600' : 'text-gray-700'
                }`}
              >
                {day}
              </div>
            ))}
          </div>

          {/* Calendar Days */}
          <div className="grid grid-cols-7">
            {days.map((date, index) => {
              const isCurrentMonth = isSameMonth(date, currentDate);
              const isToday = isSameDay(date, new Date());
              const dayEvents = getEventsForDate(date);
              const holiday = getHolidayForDate(date);
              const isWeekend = date.getDay() === 0 || date.getDay() === 6;

              return (
                <div
                  key={index}
                  className={`min-h-[120px] p-2 border-r border-b border-gray-200 ${
                    !isCurrentMonth ? 'bg-gray-50' : ''
                  } ${isToday ? 'bg-blue-50' : ''} ${
                    isWeekend ? 'bg-red-50/50' : ''
                  } hover:bg-gray-50 transition-colors cursor-pointer`}
                  onClick={() => openAddModal(date)}
                >
                  <div className={`text-sm font-medium mb-1 ${
                    isToday
                      ? 'w-7 h-7 bg-blue-600 text-white rounded-full flex items-center justify-center'
                      : isWeekend
                      ? 'text-red-600'
                      : 'text-gray-900'
                  }`}>
                    {format(date, 'd')}
                  </div>

                  {/* Holiday Badge */}
                  {holiday && (
                    <div className="mb-1 px-2 py-1 bg-red-100 text-red-800 text-xs rounded border border-red-200">
                      {holiday.judul}
                    </div>
                  )}

                  {/* Weekend Badge */}
                  {isWeekend && !holiday && (
                    <div className="mb-1 px-2 py-1 bg-gray-100 text-gray-600 text-xs rounded">
                      Libur
                    </div>
                  )}

                  {/* Events */}
                  <div className="space-y-1">
                    {dayEvents.slice(0, 3).map((event, idx) => (
                      <div
                        key={idx}
                        className={`px-2 py-1 text-xs rounded border ${colorClasses[event.warna]} truncate cursor-pointer hover:opacity-80`}
                        onClick={(e) => {
                          e.stopPropagation();
                          openEditModal(event);
                        }}
                      >
                        {event.judul}
                      </div>
                    ))}
                    {dayEvents.length > 3 && (
                      <div className="text-xs text-gray-500">
                        +{dayEvents.length - 3} lagi
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Legend */}
        <div className="mt-6 flex flex-wrap gap-4">
          <div className="flex items-center space-x-2">
            <div className="w-4 h-4 bg-red-100 border border-red-200 rounded"></div>
            <span className="text-sm text-gray-600">Hari Libur Nasional</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-4 h-4 bg-red-50 border border-red-100 rounded"></div>
            <span className="text-sm text-gray-600">Akhir Pekan (Sabtu-Minggu)</span>
          </div>
          {Object.entries(colorClasses).map(([color, classes]) => (
            <div key={color} className="flex items-center space-x-2">
              <div className={`w-4 h-4 rounded border ${classes}`}></div>
              <span className="text-sm text-gray-600 capitalize">{color}</span>
            </div>
          ))}
        </div>

        {/* Modal */}
        {showModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg shadow-xl max-w-md w-full max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between p-6 border-b">
                <h3 className="text-lg font-semibold text-gray-900">
                  {editingEvent ? 'Edit Event' : 'Tambah Event'}
                </h3>
                <button
                  onClick={() => setShowModal(false)}
                  className="p-2 rounded-lg hover:bg-gray-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="p-6 space-y-4">
                <div>
                  <label className="label">Judul Event</label>
                  <input
                    type="text"
                    value={formData.judul}
                    onChange={(e) => setFormData({ ...formData, judul: e.target.value })}
                    className="input"
                    required
                  />
                </div>

                <div>
                  <label className="label">Deskripsi</label>
                  <textarea
                    value={formData.deskripsi}
                    onChange={(e) => setFormData({ ...formData, deskripsi: e.target.value })}
                    className="input"
                    rows="3"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="label">Tanggal Mulai</label>
                    <input
                      type="date"
                      value={formData.tanggal_mulai}
                      onChange={(e) => setFormData({ ...formData, tanggal_mulai: e.target.value })}
                      className="input"
                      required
                    />
                  </div>
                  <div>
                    <label className="label">Tanggal Selesai</label>
                    <input
                      type="date"
                      value={formData.tanggal_selesai}
                      onChange={(e) => setFormData({ ...formData, tanggal_selesai: e.target.value })}
                      className="input"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="label">Tipe</label>
                    <select
                      value={formData.tipe}
                      onChange={(e) => setFormData({ ...formData, tipe: e.target.value })}
                      className="input"
                    >
                      {Object.entries(typeLabels).map(([key, label]) => (
                        <option key={key} value={key}>{label}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="label">Warna</label>
                    <select
                      value={formData.warna}
                      onChange={(e) => setFormData({ ...formData, warna: e.target.value })}
                      className="input"
                    >
                      {Object.keys(colorClasses).map((color) => (
                        <option key={color} value={color} className="capitalize">{color}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex justify-between pt-4">
                  {editingEvent && (
                    <button
                      type="button"
                      onClick={() => handleDelete(editingEvent.id)}
                      className="btn-danger flex items-center"
                    >
                      <Trash2 className="w-4 h-4 mr-2" />
                      Hapus
                    </button>
                  )}
                  <div className={`flex space-x-3 ${!editingEvent ? 'ml-auto' : ''}`}>
                    <button
                      type="button"
                      onClick={() => setShowModal(false)}
                      className="btn-secondary"
                    >
                      Batal
                    </button>
                    <button
                      type="submit"
                      disabled={loading}
                      className="btn-primary"
                    >
                      {loading ? 'Menyimpan...' : 'Simpan'}
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default Kalender;
