import { useState, useEffect } from 'react';
import { 
  Users, 
  Plus, 
  Search, 
  Edit2, 
  Trash2, 
  CheckCircle,
  X,
  GraduationCap,
  Calendar,
  Mail,
  AlertCircle
} from 'lucide-react';
import api from '../../utils/api';
import { format, parseISO } from 'date-fns';
import { id } from 'date-fns/locale';

function PesertaList() {
  const [pesertaList, setPesertaList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingPeserta, setEditingPeserta] = useState(null);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [formData, setFormData] = useState({
    nama: '',
    email: '',
    password: '',
    asal_sekolah: '',
    jurusan: '',
    tanggal_mulai: '',
    tanggal_selesai: '',
    status: 'aktif'
  });

  useEffect(() => {
    fetchPeserta();
  }, []);

  const fetchPeserta = async () => {
    try {
      const response = await api.get('/admin/peserta');
      setPesertaList(response.data || []);
      if (!response.data || response.data.length === 0) {
        setMessage({ type: 'info', text: 'Tidak ada data peserta. Silakan tambah peserta baru.' });
      }
    } catch (error) {
      console.error('Fetch peserta error:', error);
      const errorMsg = error.response?.data?.message || error.message || 'Gagal memuat data peserta';
      setMessage({ type: 'error', text: errorMsg });
      setPesertaList([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingPeserta) {
        await api.put(`/admin/peserta/${editingPeserta.id}`, formData);
        setMessage({ type: 'success', text: 'Peserta berhasil diperbarui' });
      } else {
        await api.post('/admin/peserta', formData);
        setMessage({ type: 'success', text: 'Peserta berhasil ditambahkan' });
      }
      setShowModal(false);
      setEditingPeserta(null);
      setFormData({
        nama: '',
        email: '',
        password: '',
        asal_sekolah: '',
        jurusan: '',
        tanggal_mulai: '',
        tanggal_selesai: '',
        status: 'aktif'
      });
      fetchPeserta();
    } catch (error) {
      setMessage({ 
        type: 'error', 
        text: error.response?.data?.message || 'Terjadi kesalahan' 
      });
    }
  };

  const handleEdit = (peserta) => {
    setEditingPeserta(peserta);
    setFormData({
      nama: peserta.nama,
      email: peserta.email || '',
      password: '',
      asal_sekolah: peserta.asal_sekolah || '',
      jurusan: peserta.jurusan || '',
      tanggal_mulai: peserta.tanggal_mulai || '',
      tanggal_selesai: peserta.tanggal_selesai || '',
      status: peserta.status
    });
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (!confirm('Yakin ingin menghapus peserta ini?')) return;
    
    try {
      await api.delete(`/admin/peserta/${id}`);
      setMessage({ type: 'success', text: 'Peserta berhasil dihapus' });
      fetchPeserta();
    } catch (error) {
      console.error('Delete error:', error);
      const errorMsg = error.response?.data?.message || error.message || 'Gagal menghapus peserta';
      setMessage({ type: 'error', text: errorMsg });
    }
  };

  const filteredPeserta = pesertaList.filter(p => 
    p.nama.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.asal_sekolah?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getStatusBadge = (status) => {
    switch (status) {
      case 'aktif': return <span className="badge-success">Aktif</span>;
      case 'selesai': return <span className="badge-info">Selesai</span>;
      case 'nonaktif': return <span className="badge">Nonaktif</span>;
      default: return <span className="badge">{status}</span>;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-6">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Kelola Peserta PKL</h1>
            <p className="text-gray-600">Tambah, edit, dan hapus data peserta PKL</p>
          </div>
          <button
            onClick={() => {
              setEditingPeserta(null);
              setFormData({
                nama: '',
                email: '',
                password: '',
                asal_sekolah: '',
                jurusan: '',
                tanggal_mulai: '',
                tanggal_selesai: '',
                status: 'aktif'
              });
              setShowModal(true);
            }}
            className="btn-primary mt-4 md:mt-0"
          >
            <Plus className="w-5 h-5 mr-2" />
            Tambah Peserta
          </button>
        </div>

        {/* Message */}
        {message.text && (
          <div className={`mb-6 p-4 rounded-lg ${
            message.type === 'success' ? 'bg-green-50 border border-green-200' : 
            message.type === 'error' ? 'bg-red-50 border border-red-200' :
            'bg-blue-50 border border-blue-200'
          }`}>
            <div className="flex items-center">
              {message.type === 'success' ? (
                <CheckCircle className="w-5 h-5 text-green-500 mr-2" />
              ) : message.type === 'error' ? (
                <X className="w-5 h-5 text-red-500 mr-2" />
              ) : (
                <AlertCircle className="w-5 h-5 text-blue-500 mr-2" />
              )}
              <p className={message.type === 'success' ? 'text-green-800' : message.type === 'error' ? 'text-red-800' : 'text-blue-800'}>
                {message.text}
              </p>
            </div>
          </div>
        )}

        {/* Search */}
        <div className="card p-4 mb-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Cari nama atau sekolah..."
              className="input pl-10 w-full md:w-96"
            />
          </div>
        </div>

        {/* Table */}
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Nama</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Sekolah/Jurusan</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Periode</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Aksi</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredPeserta.map((peserta) => (
                  <tr key={peserta.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <div className="font-medium text-gray-900">{peserta.nama}</div>
                      <div className="text-sm text-gray-500">{peserta.email}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-sm text-gray-900">{peserta.asal_sekolah}</div>
                      <div className="text-xs text-gray-500">{peserta.jurusan}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-sm text-gray-900">
                        {peserta.tanggal_mulai ? format(parseISO(peserta.tanggal_mulai), 'dd MMM yyyy', { locale: id }) : '-'}
                      </div>
                      <div className="text-xs text-gray-500">
                        s/d {peserta.tanggal_selesai ? format(parseISO(peserta.tanggal_selesai), 'dd MMM yyyy', { locale: id }) : '-'}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      {getStatusBadge(peserta.status)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end space-x-2">
                        <button
                          onClick={() => handleEdit(peserta)}
                          className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                          title="Edit"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(peserta.id)}
                          className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          title="Hapus"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {filteredPeserta.length === 0 && (
            <div className="text-center py-8 text-gray-500">
              <Users className="w-12 h-12 mx-auto mb-3 text-gray-300" />
              <p>Tidak ada peserta ditemukan</p>
            </div>
          )}
        </div>

        {/* Modal */}
        {showModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-xl shadow-xl max-w-lg w-full max-h-[90vh] overflow-y-auto">
              <div className="p-6 border-b border-gray-200 flex items-center justify-between">
                <h2 className="text-xl font-semibold text-gray-900">
                  {editingPeserta ? 'Edit Peserta' : 'Tambah Peserta'}
                </h2>
                <button
                  onClick={() => setShowModal(false)}
                  className="p-2 hover:bg-gray-100 rounded-lg"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="p-6 space-y-4">
                <div>
                  <label className="label">Nama Lengkap *</label>
                  <input
                    type="text"
                    value={formData.nama}
                    onChange={(e) => setFormData({ ...formData, nama: e.target.value })}
                    className="input"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="label">Email</label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                      <input
                        type="email"
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        className="input pl-9"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="label">
                      Password {editingPeserta && '(Kosongkan jika tidak diubah)'}
                    </label>
                    <input
                      type="password"
                      value={formData.password}
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                      className="input"
                      required={!editingPeserta}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="label">Asal Sekolah</label>
                    <div className="relative">
                      <GraduationCap className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                      <input
                        type="text"
                        value={formData.asal_sekolah}
                        onChange={(e) => setFormData({ ...formData, asal_sekolah: e.target.value })}
                        className="input pl-9"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="label">Jurusan</label>
                    <input
                      type="text"
                      value={formData.jurusan}
                      onChange={(e) => setFormData({ ...formData, jurusan: e.target.value })}
                      className="input"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="label">Tanggal Mulai</label>
                    <div className="relative">
                      <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                      <input
                        type="date"
                        value={formData.tanggal_mulai}
                        onChange={(e) => setFormData({ ...formData, tanggal_mulai: e.target.value })}
                        className="input pl-9"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="label">Tanggal Selesai</label>
                    <input
                      type="date"
                      value={formData.tanggal_selesai}
                      onChange={(e) => setFormData({ ...formData, tanggal_selesai: e.target.value })}
                      className="input"
                    />
                  </div>
                </div>

                {editingPeserta && (
                  <div>
                    <label className="label">Status</label>
                    <select
                      value={formData.status}
                      onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                      className="input"
                    >
                      <option value="aktif">Aktif</option>
                      <option value="selesai">Selesai</option>
                      <option value="nonaktif">Nonaktif</option>
                    </select>
                  </div>
                )}

                <div className="flex items-center justify-end space-x-3 pt-4">
                  <button
                    type="button"
                    onClick={() => setShowModal(false)}
                    className="btn-secondary"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="btn-primary"
                  >
                    {editingPeserta ? 'Simpan Perubahan' : 'Tambah Peserta'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default PesertaList;
