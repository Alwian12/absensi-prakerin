import { useState, useEffect } from 'react';
import {
  Star,
  Plus,
  Edit2,
  Trash2,
  Search,
  GraduationCap,
  CheckCircle,
  AlertCircle,
  Save,
  X,
  FileText,
  Award,
  User,
  Calendar,
  FileSpreadsheet
} from 'lucide-react';
import api from '../../utils/api';
import { format, parseISO } from 'date-fns';
import { id } from 'date-fns/locale';

function Penilaian() {
  const [penilaianList, setPenilaianList] = useState([]);
  const [pesertaList, setPesertaList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingPenilaian, setEditingPenilaian] = useState(null);
  const [message, setMessage] = useState({ type: '', text: '' });

  // Export period filter
  const [periodeMulai, setPeriodeMulai] = useState('');
  const [periodeSelesai, setPeriodeSelesai] = useState('');

  // Export functions
  const downloadExcel = () => {
    const params = new URLSearchParams();
    if (periodeMulai) params.append('periode_mulai', periodeMulai);
    if (periodeSelesai) params.append('periode_selesai', periodeSelesai);
    window.open(`http://localhost:3000/api/export/penilaian/excel?${params}`, '_blank');
  };

  const downloadPDF = () => {
    const params = new URLSearchParams();
    if (periodeMulai) params.append('periode_mulai', periodeMulai);
    if (periodeSelesai) params.append('periode_selesai', periodeSelesai);
    window.open(`http://localhost:3000/api/export/penilaian/pdf?${params}`, '_blank');
  };

  const [formData, setFormData] = useState({
    user_id: '',
    periode_mulai: '',
    periode_selesai: '',
    kehadiran_nilai: 0,
    kehadiran_keterangan: '',
    sikap_nilai: 0,
    sikap_keterangan: '',
    kinerja_nilai: 0,
    kinerja_keterangan: '',
    jurnal_nilai: 0,
    jurnal_keterangan: '',
    laporan_nilai: 0,
    laporan_keterangan: '',
    catatan_pembimbing: '',
    status: 'draft'
  });

  const kriteriaLabels = {
    kehadiran: { label: 'Kehadiran & Disiplin', max: 100, icon: User },
    sikap: { label: 'Sikap & Perilaku', max: 100, icon: Award },
    kinerja: { label: 'Kinerja & Tanggung Jawab', max: 100, icon: Star },
    jurnal: { label: 'Jurnal Harian', max: 100, icon: FileText },
    laporan: { label: 'Laporan Akhir', max: 100, icon: FileText }
  };

  const gradeColors = {
    A: 'bg-green-100 text-green-800 border-green-200',
    B: 'bg-blue-100 text-blue-800 border-blue-200',
    C: 'bg-yellow-100 text-yellow-800 border-yellow-200',
    D: 'bg-orange-100 text-orange-800 border-orange-200',
    E: 'bg-red-100 text-red-800 border-red-200'
  };

  useEffect(() => {
    fetchPenilaian();
    fetchPeserta();
  }, []);

  const fetchPenilaian = async () => {
    try {
      setError(null);
      const response = await api.get('/penilaian');
      setPenilaianList(response.data || []);
    } catch (err) {
      console.error('Fetch penilaian error:', err);
      setError(err.response?.data?.message || err.message || 'Gagal memuat data penilaian');
    } finally {
      setLoading(false);
    }
  };

  const fetchPeserta = async () => {
    try {
      const response = await api.get('/admin/peserta');
      console.log('[DEBUG] Peserta response:', response.data);
      setPesertaList(response.data || []);
      if (response.data.length === 0) {
        console.log('[DEBUG] Peserta list is empty');
      }
    } catch (err) {
      console.error('Fetch peserta error:', err);
      setError(err.response?.data?.message || 'Gagal memuat data peserta');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (editingPenilaian) {
        await api.put(`/penilaian/${editingPenilaian.id}`, formData);
        setMessage({ type: 'success', text: 'Penilaian berhasil diperbarui' });
      } else {
        await api.post('/penilaian', formData);
        setMessage({ type: 'success', text: 'Penilaian berhasil ditambahkan' });
      }
      setShowModal(false);
      resetForm();
      fetchPenilaian();
    } catch (error) {
      setMessage({
        type: 'error',
        text: error.response?.data?.message || 'Gagal menyimpan penilaian'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Yakin ingin menghapus penilaian ini?')) return;

    try {
      await api.delete(`/penilaian/${id}`);
      setMessage({ type: 'success', text: 'Penilaian berhasil dihapus' });
      fetchPenilaian();
    } catch (error) {
      setMessage({
        type: 'error',
        text: error.response?.data?.message || 'Gagal menghapus penilaian'
      });
    }
  };

  const openAddModal = () => {
    setEditingPenilaian(null);
    setFormData({
      user_id: '',
      periode_mulai: '',
      periode_selesai: '',
      kehadiran_nilai: 0,
      kehadiran_keterangan: '',
      sikap_nilai: 0,
      sikap_keterangan: '',
      kinerja_nilai: 0,
      kinerja_keterangan: '',
      jurnal_nilai: 0,
      jurnal_keterangan: '',
      laporan_nilai: 0,
      laporan_keterangan: '',
      catatan_pembimbing: '',
      status: 'draft'
    });
    setShowModal(true);
  };

  const openEditModal = (penilaian) => {
    setEditingPenilaian(penilaian);
    setFormData({
      user_id: penilaian.user_id,
      periode_mulai: format(new Date(penilaian.periode_mulai), 'yyyy-MM-dd'),
      periode_selesai: format(new Date(penilaian.periode_selesai), 'yyyy-MM-dd'),
      kehadiran_nilai: penilaian.kehadiran_nilai,
      kehadiran_keterangan: penilaian.kehadiran_keterangan || '',
      sikap_nilai: penilaian.sikap_nilai,
      sikap_keterangan: penilaian.sikap_keterangan || '',
      kinerja_nilai: penilaian.kinerja_nilai,
      kinerja_keterangan: penilaian.kinerja_keterangan || '',
      jurnal_nilai: penilaian.jurnal_nilai,
      jurnal_keterangan: penilaian.jurnal_keterangan || '',
      laporan_nilai: penilaian.laporan_nilai,
      laporan_keterangan: penilaian.laporan_keterangan || '',
      catatan_pembimbing: penilaian.catatan_pembimbing || '',
      status: penilaian.status
    });
    setShowModal(true);
  };

  const resetForm = () => {
    setFormData({
      user_id: '',
      periode_mulai: '',
      periode_selesai: '',
      kehadiran_nilai: 0,
      kehadiran_keterangan: '',
      sikap_nilai: 0,
      sikap_keterangan: '',
      kinerja_nilai: 0,
      kinerja_keterangan: '',
      jurnal_nilai: 0,
      jurnal_keterangan: '',
      laporan_nilai: 0,
      laporan_keterangan: '',
      catatan_pembimbing: '',
      status: 'draft'
    });
    setEditingPenilaian(null);
  };

  const calculateTotal = () => {
    return (
      parseInt(formData.kehadiran_nilai || 0) +
      parseInt(formData.sikap_nilai || 0) +
      parseInt(formData.kinerja_nilai || 0) +
      parseInt(formData.jurnal_nilai || 0) +
      parseInt(formData.laporan_nilai || 0)
    );
  };

  const getGrade = (total) => {
    if (total >= 450) return 'A';
    if (total >= 400) return 'B';
    if (total >= 350) return 'C';
    if (total >= 300) return 'D';
    return 'E';
  };

  const filteredPenilaian = penilaianList.filter(p =>
    p.nama_peserta?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.asal_sekolah?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-gray-50 py-6">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Penilaian & Evaluasi PKL</h1>
            <p className="text-gray-600">Kelola penilaian peserta PKL</p>
          </div>
          <div className="flex items-center space-x-3">
            <button
              onClick={downloadExcel}
              className="btn-success flex items-center text-sm"
            >
              <FileSpreadsheet className="w-4 h-4 mr-2" />
              Export Excel
            </button>
            <button
              onClick={downloadPDF}
              className="btn-danger flex items-center text-sm"
            >
              <FileText className="w-4 h-4 mr-2" />
              Export PDF
            </button>
            <button
              onClick={openAddModal}
              className="btn-primary flex items-center"
            >
              <Plus className="w-4 h-4 mr-2" />
              Tambah
            </button>
          </div>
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

        {/* Error Display */}
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
            <div className="flex items-center">
              <AlertCircle className="w-5 h-5 text-red-500 mr-2" />
              <p className="text-red-800">{error}</p>
            </div>
            <button 
              onClick={fetchPenilaian}
              className="mt-2 text-sm text-red-600 hover:text-red-800 underline"
            >
              Coba lagi
            </button>
          </div>
        )}

        {/* Search & Export Filter */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 mb-6">
          <div className="flex flex-wrap items-end gap-4">
            <div className="flex-1 min-w-[200px]">
              <label className="label text-sm">Cari Peserta</label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Cari peserta..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="input pl-10"
                />
              </div>
            </div>
            <div>
              <label className="label text-sm">Periode Mulai (Export)</label>
              <input
                type="date"
                value={periodeMulai}
                onChange={(e) => setPeriodeMulai(e.target.value)}
                className="input"
              />
            </div>
            <div>
              <label className="label text-sm">Periode Selesai (Export)</label>
              <input
                type="date"
                value={periodeSelesai}
                onChange={(e) => setPeriodeSelesai(e.target.value)}
                className="input"
              />
            </div>
          </div>
        </div>

        {/* Penilaian List */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Peserta</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Periode</th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase">Nilai</th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase">Grade</th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase">Status</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Aksi</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredPenilaian.map((p) => (
                  <tr key={p.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="flex-shrink-0 h-10 w-10 bg-blue-100 rounded-full flex items-center justify-center">
                          <GraduationCap className="h-5 w-5 text-blue-600" />
                        </div>
                        <div className="ml-4">
                          <div className="text-sm font-medium text-gray-900">{p.nama_peserta}</div>
                          <div className="text-sm text-gray-500">{p.asal_sekolah}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {format(new Date(p.periode_mulai), 'dd MMM yyyy', { locale: id })} - {format(new Date(p.periode_selesai), 'dd MMM yyyy', { locale: id })}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-center">
                      <div className="text-lg font-semibold text-gray-900">{p.total_nilai}</div>
                      <div className="text-xs text-gray-500">/500</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-center">
                      <span className={`px-3 py-1 rounded-full text-sm font-semibold border ${gradeColors[p.grade]}`}>
                        {p.grade}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-center">
                      <span className={`px-2 py-1 rounded-full text-xs ${
                        p.status === 'final'
                          ? 'bg-green-100 text-green-800'
                          : p.status === 'draft'
                          ? 'bg-yellow-100 text-yellow-800'
                          : 'bg-gray-100 text-gray-800'
                      }`}>
                        {p.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <button
                        onClick={() => openEditModal(p)}
                        className="text-blue-600 hover:text-blue-900 mr-3"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(p.id)}
                        className="text-red-600 hover:text-red-900"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
                {filteredPenilaian.length === 0 && (
                  <tr>
                    <td colSpan="6" className="px-6 py-8 text-center text-gray-500">
                      {searchTerm ? 'Tidak ada hasil pencarian' : 'Belum ada data penilaian'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Modal */}
        {showModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 overflow-y-auto">
            <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between p-6 border-b">
                <h3 className="text-lg font-semibold text-gray-900">
                  {editingPenilaian ? 'Edit Penilaian' : 'Tambah Penilaian'}
                </h3>
                <button
                  onClick={() => setShowModal(false)}
                  className="p-2 rounded-lg hover:bg-gray-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="p-6 space-y-6">
                {/* Peserta & Periode */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="label">Peserta</label>
                    <select
                      value={formData.user_id}
                      onChange={(e) => setFormData({ ...formData, user_id: e.target.value })}
                      className="input"
                      required
                      disabled={editingPenilaian}
                    >
                      <option value="">Pilih Peserta</option>
                      {pesertaList.map((p) => (
                        <option key={p.id} value={p.id}>{p.nama} - {p.asal_sekolah}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="label">Periode Mulai</label>
                    <input
                      type="date"
                      value={formData.periode_mulai}
                      onChange={(e) => setFormData({ ...formData, periode_mulai: e.target.value })}
                      className="input"
                      required
                    />
                  </div>
                  <div>
                    <label className="label">Periode Selesai</label>
                    <input
                      type="date"
                      value={formData.periode_selesai}
                      onChange={(e) => setFormData({ ...formData, periode_selesai: e.target.value })}
                      className="input"
                      required
                    />
                  </div>
                </div>

                {/* Kriteria Penilaian */}
                <div className="space-y-4">
                  <h4 className="font-medium text-gray-900">Kriteria Penilaian (0-100)</h4>
                  
                  {Object.entries(kriteriaLabels).map(([key, { label, max, icon: Icon }]) => (
                    <div key={key} className="bg-gray-50 rounded-lg p-4">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center">
                          <Icon className="w-5 h-5 text-gray-500 mr-2" />
                          <span className="font-medium text-gray-900">{label}</span>
                        </div>
                        <div className="flex items-center space-x-2">
                          <input
                            type="number"
                            min="0"
                            max={max}
                            value={formData[`${key}_nilai`]}
                            onChange={(e) => setFormData({ 
                              ...formData, 
                              [`${key}_nilai`]: parseInt(e.target.value) || 0 
                            })}
                            className="input w-20 text-center"
                          />
                          <span className="text-sm text-gray-500">/ {max}</span>
                        </div>
                      </div>
                      <textarea
                        placeholder={`Keterangan ${label.toLowerCase()}...`}
                        value={formData[`${key}_keterangan`]}
                        onChange={(e) => setFormData({ 
                          ...formData, 
                          [`${key}_keterangan`]: e.target.value 
                        })}
                        className="input text-sm"
                        rows="2"
                      />
                    </div>
                  ))}
                </div>

                {/* Total & Grade */}
                <div className="bg-blue-50 rounded-lg p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-sm text-gray-600">Total Nilai</span>
                      <div className="text-2xl font-bold text-blue-900">
                        {calculateTotal()} / 500
                      </div>
                    </div>
                    <div className="text-center">
                      <span className="text-sm text-gray-600">Grade</span>
                      <div className={`px-4 py-2 rounded-lg text-xl font-bold ${gradeColors[getGrade(calculateTotal())]}`}>
                        {getGrade(calculateTotal())}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Catatan Pembimbing */}
                <div>
                  <label className="label">Catatan Pembimbing</label>
                  <textarea
                    value={formData.catatan_pembimbing}
                    onChange={(e) => setFormData({ ...formData, catatan_pembimbing: e.target.value })}
                    className="input"
                    rows="3"
                    placeholder="Catatan untuk peserta..."
                  />
                </div>

                {/* Status */}
                <div>
                  <label className="label">Status Penilaian</label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    className="input"
                  >
                    <option value="draft">Draft</option>
                    <option value="final">Final</option>
                    <option value="pending">Pending Review</option>
                  </select>
                </div>

                {/* Actions */}
                <div className="flex justify-between pt-4 border-t">
                  {editingPenilaian && (
                    <button
                      type="button"
                      onClick={() => handleDelete(editingPenilaian.id)}
                      className="btn-danger flex items-center"
                    >
                      <Trash2 className="w-4 h-4 mr-2" />
                      Hapus
                    </button>
                  )}
                  <div className={`flex space-x-3 ${!editingPenilaian ? 'ml-auto' : ''}`}>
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
                      className="btn-primary flex items-center"
                    >
                      {loading ? (
                        'Menyimpan...'
                      ) : (
                        <>
                          <Save className="w-4 h-4 mr-2" />
                          Simpan
                        </>
                      )}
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

export default Penilaian;
