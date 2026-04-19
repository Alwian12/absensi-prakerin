import { useState, useEffect } from 'react';
import { 
  FileText, 
  Download, 
  Calendar, 
  Users,
  ChevronLeft,
  ChevronRight,
  CheckCircle,
  XCircle,
  Clock,
  FileSpreadsheet,
  AlertCircle,
  Edit
} from 'lucide-react';
import api from '../../utils/api';
import { format, parseISO } from 'date-fns';
import { id } from 'date-fns/locale';

function Laporan() {
  const [bulan, setBulan] = useState(new Date().getMonth() + 1);
  const [tahun, setTahun] = useState(2026);
  const [absensiData, setAbsensiData] = useState([]);
  const [izinData, setIzinData] = useState([]);
  const [rekapData, setRekapData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('absensi');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 20;
  
  // Edit Absensi Modal
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editingAbsen, setEditingAbsen] = useState(null);
  const [editForm, setEditForm] = useState({
    check_in: '',
    check_out: '',
    status_check_in: ''
  });

  const bulanOptions = [
    { value: 1, label: 'Januari' },
    { value: 2, label: 'Februari' },
    { value: 3, label: 'Maret' },
    { value: 4, label: 'April' },
    { value: 5, label: 'Mei' },
    { value: 6, label: 'Juni' },
    { value: 7, label: 'Juli' },
    { value: 8, label: 'Agustus' },
    { value: 9, label: 'September' },
    { value: 10, label: 'Oktober' },
    { value: 11, label: 'November' },
    { value: 12, label: 'Desember' }
  ];

  const tahunOptions = [2023, 2024, 2025, 2026];

  useEffect(() => {
    fetchData();
  }, [bulan, tahun]);

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [absenRes, izinRes, rekapRes] = await Promise.all([
        api.get(`/admin/absensi?bulan=${bulan}&tahun=${tahun}`),
        api.get('/admin/izin'),
        api.get(`/export/rekap?bulan=${bulan}&tahun=${tahun}`)
      ]);
      setAbsensiData(absenRes.data || []);
      setIzinData(izinRes.data || []);
      setRekapData(rekapRes.data || []);
    } catch (err) {
      console.error('Fetch data error:', err);
      setError(err.response?.data?.message || err.message || 'Gagal memuat data');
    } finally {
      setLoading(false);
    }
  };

  const downloadExcel = async () => {
    try {
      const response = await api.get(`/export/excel?bulan=${bulan}&tahun=${tahun}`, {
        responseType: 'blob'
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `laporan-absensi-${bulan}-${tahun}.xlsx`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      console.error('Download Excel error:', err);
      alert('Gagal download Excel: ' + (err.response?.data?.message || err.message));
    }
  };

  const downloadPDF = async () => {
    try {
      const response = await api.get(`/export/pdf?bulan=${bulan}&tahun=${tahun}`, {
        responseType: 'blob'
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `laporan-absensi-${bulan}-${tahun}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      console.error('Download PDF error:', err);
      alert('Gagal download PDF: ' + (err.response?.data?.message || err.message));
    }
  };

  // Daily export functions
  const [tanggalHarian, setTanggalHarian] = useState(new Date().toISOString().split('T')[0]);

  const downloadDailyExcel = async () => {
    try {
      const response = await api.get(`/export/daily?tanggal=${tanggalHarian}`, {
        responseType: 'blob'
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `absensi-harian-${tanggalHarian}.xlsx`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      console.error('Download daily Excel error:', err);
      alert('Gagal download Excel: ' + (err.response?.data?.message || err.message));
    }
  };

  const downloadDailyPDF = async () => {
    try {
      const response = await api.get(`/export/daily/pdf?tanggal=${tanggalHarian}`, {
        responseType: 'blob'
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `absensi-harian-${tanggalHarian}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      console.error('Download daily PDF error:', err);
      alert('Gagal download PDF: ' + (err.response?.data?.message || err.message));
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'tepat_waktu': return <span className="badge-success">Tepat Waktu</span>;
      case 'terlambat': return <span className="badge-warning">Terlambat</span>;
      case 'pulang_cepat': return <span className="badge-warning">Pulang Cepat</span>;
      case 'pulang_cepat_izin': return <span className="badge-info flex items-center"><CheckCircle className="w-3 h-3 mr-1" /> Pulang Cepat (Izin)</span>;
      case 'pending': return <span className="badge-warning flex items-center"><Clock className="w-3 h-3 mr-1" /> Pending</span>;
      case 'disetujui': return <span className="badge-success flex items-center"><CheckCircle className="w-3 h-3 mr-1" /> Disetujui</span>;
      case 'ditolak': return <span className="badge-danger flex items-center"><XCircle className="w-3 h-3 mr-1" /> Ditolak</span>;
      case 'izin': return <span className="badge-info flex items-center"><CheckCircle className="w-3 h-3 mr-1" /> Izin</span>;
      default: return <span className="badge">{status}</span>;
    }
  };

  const paginate = (items) => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return items.slice(startIndex, startIndex + itemsPerPage);
  };

  const getTotalPages = (items) => Math.ceil(items.length / itemsPerPage);

  // Edit functions
  const openEditModal = (item) => {
    setEditingAbsen(item);
    setEditForm({
      check_in: item.check_in || '',
      check_out: item.check_out || '',
      status_check_in: item.status_check_in || ''
    });
    setEditModalOpen(true);
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.put(`/admin/absensi/${editingAbsen.id}`, editForm);
      setEditModalOpen(false);
      setEditingAbsen(null);
      fetchData();
      alert('Data absensi berhasil diupdate!');
    } catch (err) {
      console.error('Edit error:', err);
      alert('Gagal update: ' + (err.response?.data?.message || err.message));
    }
  };

  const handleEditChange = (field, value) => {
    setEditForm(prev => ({ ...prev, [field]: value }));
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-100 py-6">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-slate-800 to-slate-600 bg-clip-text text-transparent">
            Laporan & Export
          </h1>
          <p className="text-slate-500 mt-1">Lihat dan export laporan absensi dan izin</p>
        </div>

        {/* Filter & Export */}
        <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-lg border border-slate-200/50 p-4 sm:p-6 mb-6">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div className="flex items-center space-x-4">
              <div>
                <label className="label">Bulan</label>
                <select
                  value={bulan}
                  onChange={(e) => { setBulan(parseInt(e.target.value)); setCurrentPage(1); }}
                  className="input"
                >
                  {bulanOptions.map(b => (
                    <option key={b.value} value={b.value}>{b.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">Tahun</label>
                <select
                  value={tahun}
                  onChange={(e) => { setTahun(parseInt(e.target.value)); setCurrentPage(1); }}
                  className="input"
                >
                  {tahunOptions.map(t => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <button
                onClick={downloadExcel}
                className="btn-success"
              >
                <FileSpreadsheet className="w-4 h-4 mr-2" />
                Export Excel
              </button>
              <button
                onClick={downloadPDF}
                className="btn-danger"
              >
                <FileText className="w-4 h-4 mr-2" />
                Export PDF
              </button>
            </div>
          </div>

          {/* Daily Export Section */}
          <div className="border-t pt-4 mt-4">
            <h4 className="text-sm font-medium text-gray-700 mb-3">Export Harian</h4>
            <div className="flex items-center space-x-3">
              <input
                type="date"
                value={tanggalHarian}
                onChange={(e) => setTanggalHarian(e.target.value)}
                className="input w-auto"
              />
              <button
                onClick={downloadDailyExcel}
                className="btn-success text-sm"
              >
                <FileSpreadsheet className="w-4 h-4 mr-2" />
                Excel Harian
              </button>
              <button
                onClick={downloadDailyPDF}
                className="btn-danger text-sm"
              >
                <FileText className="w-4 h-4 mr-2" />
                PDF Harian
              </button>
            </div>
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
            <div className="flex items-center">
              <AlertCircle className="w-5 h-5 text-red-500 mr-2" />
              <p className="text-red-800">{error}</p>
            </div>
            <button 
              onClick={fetchData}
              className="mt-2 text-sm text-red-600 hover:text-red-800 underline"
            >
              Coba lagi
            </button>
          </div>
        )}

        {/* Tabs */}
        <div className="card mb-6">
          <div className="flex border-b border-gray-200">
            <button
              onClick={() => { setActiveTab('absensi'); setCurrentPage(1); }}
              className={`flex items-center px-6 py-4 text-sm font-medium border-b-2 transition-colors ${
                activeTab === 'absensi'
                  ? 'border-primary-500 text-primary-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              <Calendar className="w-4 h-4 mr-2" />
              Absensi ({absensiData.length})
            </button>
            <button
              onClick={() => { setActiveTab('izin'); setCurrentPage(1); }}
              className={`flex items-center px-6 py-4 text-sm font-medium border-b-2 transition-colors ${
                activeTab === 'izin'
                  ? 'border-primary-500 text-primary-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              <FileText className="w-4 h-4 mr-2" />
              Izin ({izinData.length})
            </button>
            <button
              onClick={() => { setActiveTab('rekap'); setCurrentPage(1); }}
              className={`flex items-center px-6 py-4 text-sm font-medium border-b-2 transition-colors ${
                activeTab === 'rekap'
                  ? 'border-primary-500 text-primary-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              <Users className="w-4 h-4 mr-2" />
              Rekap per Peserta
            </button>
          </div>

          <div className="p-6">
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
              </div>
            ) : (
              <>
                {/* Absensi Tab */}
                {activeTab === 'absensi' && (
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Nama</th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Tanggal</th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Check In</th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Check Out</th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Aksi</th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {paginate(absensiData).map((item) => (
                          <tr key={item.id} className="hover:bg-gray-50">
                            <td className="px-4 py-3 font-medium">{item.nama_peserta}</td>
                            <td className="px-4 py-3">
                              {item.tanggal ? format(parseISO(item.tanggal), 'dd MMM yyyy', { locale: id }) : '-'}
                            </td>
                            <td className="px-4 py-3">{item.check_in || '-'}</td>
                            <td className="px-4 py-3">{item.check_out || '-'}</td>
                            <td className="px-4 py-3">
                              {item.check_in && getStatusBadge(item.status_check_in)}
                            </td>
                            <td className="px-4 py-3">
                              <button
                                onClick={() => openEditModal(item)}
                                className="text-blue-600 hover:text-blue-800"
                                title="Edit Absensi"
                              >
                                <Edit className="w-4 h-4" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {absensiData.length === 0 && (
                      <div className="text-center py-8 text-gray-500">
                        Tidak ada data absensi
                      </div>
                    )}
                    {getTotalPages(absensiData) > 1 && (
                      <div className="mt-4 flex items-center justify-between">
                        <p className="text-sm text-gray-500">
                          Halaman {currentPage} dari {getTotalPages(absensiData)}
                        </p>
                        <div className="flex items-center space-x-2">
                          <button
                            onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                            disabled={currentPage === 1}
                            className="p-2 rounded-lg hover:bg-gray-100 disabled:opacity-50"
                          >
                            <ChevronLeft className="w-5 h-5" />
                          </button>
                          <button
                            onClick={() => setCurrentPage(p => Math.min(getTotalPages(absensiData), p + 1))}
                            disabled={currentPage === getTotalPages(absensiData)}
                            className="p-2 rounded-lg hover:bg-gray-100 disabled:opacity-50"
                          >
                            <ChevronRight className="w-5 h-5" />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Izin Tab */}
                {activeTab === 'izin' && (
                  <div className="space-y-4">
                    {paginate(izinData).map((izin) => (
                      <div key={izin.id} className="border border-gray-200 rounded-lg p-4">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center space-x-3 mb-2">
                              <span className="font-medium text-gray-900">{izin.nama_peserta}</span>
                              <span className="badge-info">
                                {izin.jenis === 'sakit' ? 'Sakit' : izin.jenis === 'cuti' ? 'Cuti' : 'Izin'}
                              </span>
                              {getStatusBadge(izin.status)}
                            </div>
                            <p className="text-sm text-gray-500 mb-1">
                              {izin.tanggal_mulai ? format(parseISO(izin.tanggal_mulai), 'dd MMM yyyy', { locale: id }) : '-'} - 
                              {izin.tanggal_selesai ? format(parseISO(izin.tanggal_selesai), 'dd MMM yyyy', { locale: id }) : '-'}
                            </p>
                            <p className="text-gray-900">{izin.alasan}</p>
                          </div>
                          {izin.status === 'pending' && (
                            <div className="flex items-center space-x-2 ml-4">
                              <button
                                onClick={async () => {
                                  await api.put(`/admin/izin/${izin.id}`, { status: 'disetujui' });
                                  fetchData();
                                }}
                                className="p-2 text-green-600 hover:bg-green-50 rounded-lg"
                                title="Setujui"
                              >
                                <CheckCircle className="w-5 h-5" />
                              </button>
                              <button
                                onClick={async () => {
                                  await api.put(`/admin/izin/${izin.id}`, { status: 'ditolak' });
                                  fetchData();
                                }}
                                className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                                title="Tolak"
                              >
                                <XCircle className="w-5 h-5" />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                    {izinData.length === 0 && (
                      <div className="text-center py-8 text-gray-500">
                        Tidak ada data izin
                      </div>
                    )}
                    {getTotalPages(izinData) > 1 && (
                      <div className="mt-4 flex items-center justify-between">
                        <p className="text-sm text-gray-500">
                          Halaman {currentPage} dari {getTotalPages(izinData)}
                        </p>
                        <div className="flex items-center space-x-2">
                          <button
                            onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                            disabled={currentPage === 1}
                            className="p-2 rounded-lg hover:bg-gray-100 disabled:opacity-50"
                          >
                            <ChevronLeft className="w-5 h-5" />
                          </button>
                          <button
                            onClick={() => setCurrentPage(p => Math.min(getTotalPages(izinData), p + 1))}
                            disabled={currentPage === getTotalPages(izinData)}
                            className="p-2 rounded-lg hover:bg-gray-100 disabled:opacity-50"
                          >
                            <ChevronRight className="w-5 h-5" />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Rekap Tab */}
                {activeTab === 'rekap' && (
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Nama</th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Sekolah</th>
                          <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">Hadir</th>
                          <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">Terlambat</th>
                          <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">Izin</th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {paginate(rekapData).map((item) => (
                          <tr key={item.id} className="hover:bg-gray-50">
                            <td className="px-4 py-3 font-medium">{item.nama}</td>
                            <td className="px-4 py-3">{item.asal_sekolah}</td>
                            <td className="px-4 py-3 text-center">{item.total_hadir || 0}</td>
                            <td className="px-4 py-3 text-center">
                              <span className={item.total_terlambat > 0 ? 'text-yellow-600 font-medium' : ''}>
                                {item.total_terlambat || 0}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-center">{item.total_izin || 0}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {rekapData.length === 0 && (
                      <div className="text-center py-8 text-gray-500">
                        Tidak ada data rekap
                      </div>
                    )}
                    {getTotalPages(rekapData) > 1 && (
                      <div className="mt-4 flex items-center justify-between">
                        <p className="text-sm text-gray-500">
                          Halaman {currentPage} dari {getTotalPages(rekapData)}
                        </p>
                        <div className="flex items-center space-x-2">
                          <button
                            onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                            disabled={currentPage === 1}
                            className="p-2 rounded-lg hover:bg-gray-100 disabled:opacity-50"
                          >
                            <ChevronLeft className="w-5 h-5" />
                          </button>
                          <button
                            onClick={() => setCurrentPage(p => Math.min(getTotalPages(rekapData), p + 1))}
                            disabled={currentPage === getTotalPages(rekapData)}
                            className="p-2 rounded-lg hover:bg-gray-100 disabled:opacity-50"
                          >
                            <ChevronRight className="w-5 h-5" />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Edit Modal */}
      {editModalOpen && editingAbsen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-96 max-w-full mx-4">
            <h3 className="text-lg font-bold mb-4">Edit Absensi</h3>
            <p className="text-sm text-gray-600 mb-4">
              {editingAbsen.nama_peserta} - {editingAbsen.tanggal}
            </p>
            
            <form onSubmit={handleEditSubmit}>
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Jam Check In
                </label>
                <input
                  type="time"
                  value={editForm.check_in}
                  onChange={(e) => handleEditChange('check_in', e.target.value)}
                  className="w-full border rounded-lg px-3 py-2"
                />
              </div>
              
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Jam Check Out
                </label>
                <input
                  type="time"
                  value={editForm.check_out}
                  onChange={(e) => handleEditChange('check_out', e.target.value)}
                  className="w-full border rounded-lg px-3 py-2"
                />
              </div>
              
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Status Check In
                </label>
                <select
                  value={editForm.status_check_in}
                  onChange={(e) => handleEditChange('status_check_in', e.target.value)}
                  className="w-full border rounded-lg px-3 py-2"
                >
                  <option value="">Pilih Status</option>
                  <option value="tepat_waktu">Tepat Waktu</option>
                  <option value="terlambat">Terlambat</option>
                </select>
              </div>
              
              <div className="flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setEditModalOpen(false)}
                  className="px-4 py-2 text-gray-600 hover:text-gray-800"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  Simpan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Laporan;
