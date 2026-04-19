import { useState, useEffect } from 'react';
import { History, Calendar, Clock, MapPin, BookOpen, FileText, ChevronLeft, ChevronRight } from 'lucide-react';
import api from '../utils/api';
import { format, parseISO } from 'date-fns';
import { id } from 'date-fns/locale';

function HistoryPage() {
  const [absensiList, setAbsensiList] = useState([]);
  const [jurnalList, setJurnalList] = useState([]);
  const [izinList, setIzinList] = useState([]);
  const [activeTab, setActiveTab] = useState('absensi');
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [absenRes, jurnalRes, izinRes] = await Promise.all([
        api.get('/absensi/history?limit=100'),
        api.get('/jurnal?limit=100'),
        api.get('/izin')
      ]);
      setAbsensiList(absenRes.data);
      setJurnalList(jurnalRes.data);
      setIzinList(izinRes.data);
    } catch (error) {
      console.error('Fetch history error:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (type, status) => {
    if (type === 'absensi') {
      if (status === 'tepat_waktu') return <span className="badge-success">Tepat Waktu</span>;
      if (status === 'terlambat') return <span className="badge-warning">Terlambat</span>;
      if (status === 'pulang_cepat') return <span className="badge-warning">Pulang Cepat</span>;
      return <span className="badge">{status}</span>;
    }
    if (type === 'izin') {
      if (status === 'pending') return <span className="badge-warning">Pending</span>;
      if (status === 'disetujui') return <span className="badge-success">Disetujui</span>;
      if (status === 'ditolak') return <span className="badge-danger">Ditolak</span>;
      return <span className="badge">{status}</span>;
    }
  };

  const paginate = (items) => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return items.slice(startIndex, startIndex + itemsPerPage);
  };

  const getTotalPages = (items) => Math.ceil(items.length / itemsPerPage);

  const renderAbsensiTable = () => {
    const paginated = paginate(absensiList);
    const totalPages = getTotalPages(absensiList);

    return (
      <>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Tanggal</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Check In</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Check Out</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {paginated.map((item) => (
                <tr key={item.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3">
                    {format(parseISO(item.tanggal), 'dd MMM yyyy', { locale: id })}
                  </td>
                  <td className="px-4 py-3">
                    {item.check_in || '-'}
                  </td>
                  <td className="px-4 py-3">
                    {item.check_out || '-'}
                  </td>
                  <td className="px-4 py-3">
                    {item.check_in && getStatusBadge('absensi', item.status_check_in)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {totalPages > 1 && renderPagination(totalPages, absensiList.length)}
      </>
    );
  };

  const renderJurnalList = () => {
    const paginated = paginate(jurnalList);
    const totalPages = getTotalPages(jurnalList);

    return (
      <>
        <div className="space-y-4">
          {paginated.map((jurnal) => (
            <div key={jurnal.id} className="border border-gray-200 rounded-lg p-4">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <p className="text-sm text-gray-500 mb-1">
                    {format(parseISO(jurnal.tanggal), 'EEEE, dd MMMM yyyy', { locale: id })}
                  </p>
                  <p className="font-medium text-gray-900">{jurnal.kegiatan}</p>
                  {jurnal.deskripsi && (
                    <p className="text-sm text-gray-600 mt-2">{jurnal.deskripsi}</p>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
        {totalPages > 1 && renderPagination(totalPages, jurnalList.length)}
      </>
    );
  };

  const renderIzinList = () => {
    const paginated = paginate(izinList);
    const totalPages = getTotalPages(izinList);

    return (
      <>
        <div className="space-y-4">
          {paginated.map((izin) => (
            <div key={izin.id} className="border border-gray-200 rounded-lg p-4">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center space-x-3 mb-2">
                    <span className="badge-info">
                      {izin.jenis === 'sakit' ? 'Sakit' : izin.jenis === 'cuti' ? 'Cuti' : 'Izin'}
                    </span>
                    {getStatusBadge('izin', izin.status)}
                  </div>
                  <p className="text-sm text-gray-500 mb-1">
                    {format(parseISO(izin.tanggal_mulai), 'dd MMM yyyy', { locale: id })} - 
                    {format(parseISO(izin.tanggal_selesai), 'dd MMM yyyy', { locale: id })}
                  </p>
                  <p className="text-gray-900">{izin.alasan}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
        {totalPages > 1 && renderPagination(totalPages, izinList.length)}
      </>
    );
  };

  const renderPagination = (totalPages, totalItems) => (
    <div className="mt-4 flex items-center justify-between">
      <p className="text-sm text-gray-500">
        Menampilkan {((currentPage - 1) * itemsPerPage) + 1} - {Math.min(currentPage * itemsPerPage, totalItems)} dari {totalItems}
      </p>
      <div className="flex items-center space-x-2">
        <button
          onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
          disabled={currentPage === 1}
          className="p-2 rounded-lg hover:bg-gray-100 disabled:opacity-50"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <span className="text-sm text-gray-600">
          Halaman {currentPage} dari {totalPages}
        </span>
        <button
          onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
          disabled={currentPage === totalPages}
          className="p-2 rounded-lg hover:bg-gray-100 disabled:opacity-50"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>
    </div>
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-6">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900">Riwayat Aktivitas</h1>
          <p className="text-gray-600">
            Lihat riwayat absensi, jurnal, dan pengajuan izin Anda
          </p>
        </div>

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
              <Clock className="w-4 h-4 mr-2" />
              Absensi ({absensiList.length})
            </button>
            <button
              onClick={() => { setActiveTab('jurnal'); setCurrentPage(1); }}
              className={`flex items-center px-6 py-4 text-sm font-medium border-b-2 transition-colors ${
                activeTab === 'jurnal'
                  ? 'border-primary-500 text-primary-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              <BookOpen className="w-4 h-4 mr-2" />
              Jurnal ({jurnalList.length})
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
              Izin ({izinList.length})
            </button>
          </div>

          <div className="p-6">
            {activeTab === 'absensi' && (absensiList.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <Clock className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                <p>Belum ada riwayat absensi</p>
              </div>
            ) : renderAbsensiTable())}

            {activeTab === 'jurnal' && (jurnalList.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <BookOpen className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                <p>Belum ada riwayat jurnal</p>
              </div>
            ) : renderJurnalList())}

            {activeTab === 'izin' && (izinList.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <FileText className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                <p>Belum ada pengajuan izin</p>
              </div>
            ) : renderIzinList())}
          </div>
        </div>
      </div>
    </div>
  );
}

export default HistoryPage;
