import { useState, useEffect, useMemo } from 'react';
import {
  fetchOrders,
  createOrder,
  updateOrder,
  updateOrderStatus,
  deleteOrder,
  type MaterialOrder,
  type MaterialOrderCreate,
  type MaterialOrderUpdate,
} from './api';

const TABLE_PER_PAGE = 30;

// ── Pagination ──────────────────────────────────────────────────────────────
function getPageNumbers(page: number, total: number): (number | '...')[] {
  if (total <= 8) return Array.from({ length: total }, (_, i) => i + 1);
  if (page <= 5)         return [1, 2, 3, 4, 5, 6, '...', total];
  if (page >= total - 4) return [1, '...', total-5, total-4, total-3, total-2, total-1, total];
  return [1, '...', page-1, page, page+1, '...', total];
}
function Pagination({ page, total, onChange }: { page: number; total: number; onChange: (p: number) => void }) {
  const cls = (off: boolean) =>
    `px-1.5 py-0.5 ${off ? 'text-gray-600 cursor-default' : 'text-gray-200 hover:text-white'}`;
  return (
    <div className="flex items-center gap-0.5 text-sm select-none">
      <button className={cls(page===1)} onClick={() => onChange(1)} disabled={page===1}>|&lt;</button>
      <button className={cls(page===1)} onClick={() => onChange(page-1)} disabled={page===1}>&lt;</button>
      {getPageNumbers(page, total).map((p, i) =>
        p === '...'
          ? <span key={`e${i}`} className="px-1.5 py-0.5 text-gray-600">...</span>
          : <button key={p} onClick={() => onChange(p)}
              className={`px-1.5 py-0.5 ${p===page ? 'text-white font-bold' : 'text-gray-400 hover:text-white'}`}>{p}</button>
      )}
      <button className={cls(page===total)} onClick={() => onChange(page+1)} disabled={page===total}>&gt;</button>
      <button className={cls(page===total)} onClick={() => onChange(total)} disabled={page===total}>&gt;|</button>
    </div>
  );
}

// ── Status helpers ──────────────────────────────────────────────────────────
function statusLabel(s: string) {
  return s === 'reported' ? '生管已確認' : '待生管確認';
}
function statusColor(s: string) {
  return s === 'reported' ? 'text-emerald-400' : 'text-amber-400';
}
function statusBg(s: string) {
  return s === 'reported' ? 'bg-emerald-400/10 border-emerald-700' : 'bg-amber-400/10 border-amber-700';
}

// ── Input field ─────────────────────────────────────────────────────────────
function Field({ label, value, onChange, type = 'text', required = false }: {
  label: string; value: string; onChange: (v: string) => void;
  type?: string; required?: boolean;
}) {
  return (
    <div className="flex flex-col gap-0.5">
      <label className="text-gray-400 text-xs select-none">
        {label}{required && <span className="text-red-400 ml-0.5">*</span>}
      </label>
      <input
        type={type}
        value={value}
        onChange={e => onChange(e.target.value)}
        className="border border-gray-600 bg-transparent text-white px-2 py-1 text-sm placeholder-gray-600 focus:outline-none focus:border-gray-300 w-full"
      />
    </div>
  );
}

// ── App ─────────────────────────────────────────────────────────────────────
function App() {
  const [orders, setOrders] = useState<MaterialOrder[]>([]);
  const [activeTab, setActiveTab] = useState<'all' | 'pending' | 'reported'>('all');
  const [tablePage, setTablePage] = useState(1);

  const [toast, setToast] = useState<{ msg: string; error: boolean } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<MaterialOrder | null>(null);
  const [reportTarget, setReportTarget] = useState<MaterialOrder | null>(null);
  const [editTarget, setEditTarget] = useState<MaterialOrder | null>(null);
  const [editForm, setEditForm] = useState<MaterialOrderUpdate>({});
  const [editSubmitting, setEditSubmitting] = useState(false);
  const [lastAddedId, setLastAddedId] = useState<number | null>(null);

  // Form state
  const [form, setForm] = useState<MaterialOrderCreate>({
    material_no: '', description: '', quantity: 0,
    unit: '', requester: '', department: '', warehouse_staff: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const showToast = (msg: string, error = false) => {
    setToast({ msg, error });
    setTimeout(() => setToast(null), 2800);
  };

  // Init
  useEffect(() => {
    fetchOrders()
      .then(data => setOrders(data))
      .catch(() => showToast('載入資料失敗', true));
  }, []);

  // Derived
  const tabCounts = useMemo(() => ({
    all: orders.length,
    pending: orders.filter(o => o.status === 'pending').length,
    reported: orders.filter(o => o.status === 'reported').length,
  }), [orders]);

  const filteredOrders = useMemo(() =>
    activeTab === 'all' ? orders : orders.filter(o => o.status === activeTab),
    [orders, activeTab]
  );

  const totalPages = Math.max(1, Math.ceil(filteredOrders.length / TABLE_PER_PAGE));
  const displayedOrders = filteredOrders.slice(
    (tablePage - 1) * TABLE_PER_PAGE,
    tablePage * TABLE_PER_PAGE,
  );

  // Form field setter
  const setField = <K extends keyof MaterialOrderCreate>(key: K, val: MaterialOrderCreate[K]) => {
    setForm(prev => ({ ...prev, [key]: val }));
  };

  // Submit new order
  const handleSubmit = async () => {
    if (!form.material_no.trim()) {
      showToast('料號為必填', true);
      return;
    }
    if (!form.requester?.trim()) {
      showToast('領料人為必填', true);
      return;
    }
    setSubmitting(true);
    try {
      const order = await createOrder(form);
      setOrders(prev => [order, ...prev]);
      setLastAddedId(order.id);
      setTimeout(() => setLastAddedId(null), 4000);
      setForm({
        material_no: '', description: '', quantity: 0,
        unit: '', requester: '', department: '', warehouse_staff: '',
      });
      setActiveTab('all');
      setTablePage(1);
      showToast('領料單新增成功');
    } catch (err) {
      showToast(String(err).replace('Error: ', ''), true);
    } finally {
      setSubmitting(false);
    }
  };

  // Report order
  const confirmReport = async () => {
    if (!reportTarget) return;
    try {
      const updated = await updateOrderStatus(reportTarget.id, 'reported');
      setOrders(prev => prev.map(o => o.id === updated.id ? updated : o));
      showToast('已標記為生管已確認');
    } catch (err) {
      showToast(String(err).replace('Error: ', ''), true);
    }
    setReportTarget(null);
  };

  // Edit order
  const openEdit = (order: MaterialOrder) => {
    setEditTarget(order);
    setEditForm({
      material_no: order.material_no,
      description: order.description,
      quantity: order.quantity,
      unit: order.unit,
      requester: order.requester,
      department: order.department,
      warehouse_staff: order.warehouse_staff,
      note: order.note,
    });
  };

  const confirmEdit = async () => {
    if (!editTarget) return;
    if (!editForm.material_no?.trim()) { showToast('料號為必填', true); return; }
    if (!editForm.requester?.trim()) { showToast('領料人為必填', true); return; }
    setEditSubmitting(true);
    try {
      const updated = await updateOrder(editTarget.id, editForm);
      setOrders(prev => prev.map(o => o.id === updated.id ? updated : o));
      showToast('已更新');
      setEditTarget(null);
    } catch (err) {
      showToast(String(err).replace('Error: ', ''), true);
    } finally {
      setEditSubmitting(false);
    }
  };

  // Delete order
  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteOrder(deleteTarget.id);
      setOrders(prev => prev.filter(o => o.id !== deleteTarget.id));
      showToast('已刪除');
    } catch (err) {
      showToast(String(err).replace('Error: ', ''), true);
    }
    setDeleteTarget(null);
  };

  return (
    <div className="h-screen bg-[#0a0a0a] flex flex-col overflow-hidden">

      {/* Header */}
      <header className="bg-[#111827] px-4 md:px-6 py-2 md:py-3 flex items-center gap-3 shrink-0 select-none">
        <h1 className="text-base md:text-xl font-bold tracking-tight text-[#00C864]">
          AGEM - 緊急領料回報系統
        </h1>
        <div className="ml-auto flex items-center gap-3 text-sm">
          <span className="text-amber-400 font-mono">{tabCounts.pending} 筆未回報</span>
        </div>
      </header>

      {/* Body */}
      <div className="flex-1 flex flex-col lg:flex-row min-h-0 p-2 md:p-4 gap-3">

        {/* Left panel: form */}
        <div className="flex flex-col gap-2 lg:w-72 lg:shrink-0 min-w-0">
          <div className="text-gray-300 text-sm font-semibold px-1 select-none">新增領料記錄</div>

          <div className="border border-gray-700 p-3 flex flex-col gap-2">
            <Field label="料號" value={form.material_no}
              onChange={v => setField('material_no', v)} required />
            <Field label="品名" value={form.description ?? ''}
              onChange={v => setField('description', v)} />
            <div className="flex gap-2">
              <div className="flex-1">
                <Field label="數量" value={String(form.quantity ?? '')}
                  onChange={v => setField('quantity', parseFloat(v) || 0)} type="number" />
              </div>
              <div className="w-20">
                <Field label="單位" value={form.unit ?? ''}
                  onChange={v => setField('unit', v)} />
              </div>
            </div>
            <Field label="領料部門" value={form.department ?? ''}
              onChange={v => setField('department', v)} />
            <Field label="領料人" value={form.requester ?? ''}
              onChange={v => setField('requester', v)} required />
            <Field label="倉庫人員" value={form.warehouse_staff ?? ''}
              onChange={v => setField('warehouse_staff', v)} />

            <button
              onClick={handleSubmit}
              disabled={submitting}
              className="mt-1 border border-[#00C864] text-[#00C864] py-1.5 text-sm hover:bg-[#00C864] hover:text-black transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {submitting ? '新增中...' : '新增領料單'}
            </button>
          </div>

          {/* Summary */}
          <div className="border border-gray-700 p-3 grid grid-cols-2 gap-2 text-sm">
            <div className="flex flex-col items-center border border-gray-700 py-2">
              <span className="text-gray-400 text-xs">全部</span>
              <span className="text-white text-xl font-bold">{tabCounts.all}</span>
            </div>
            <div className="flex flex-col items-center border border-amber-900/50 py-2">
              <span className="text-amber-400 text-xs">待生管確認</span>
              <span className="text-amber-400 text-xl font-bold">{tabCounts.pending}</span>
            </div>
            <div className="flex flex-col items-center border border-emerald-900/50 py-2 col-span-2">
              <span className="text-emerald-400 text-xs">生管已確認</span>
              <span className="text-emerald-400 text-xl font-bold">{tabCounts.reported}</span>
            </div>
          </div>
        </div>

        {/* Right panel: table */}
        <div className="flex-1 flex flex-col min-h-0 min-w-0 gap-1">

          {/* Tab bar */}
          <div className="flex shrink-0 gap-1 pb-1">
            {([
              ['all', '全部'],
              ['pending', '待生管確認'],
              ['reported', '生管已確認'],
            ] as const).map(([tab, label]) => (
              <button key={tab} onClick={() => { setActiveTab(tab); setTablePage(1); }}
                className={`px-3 py-2 text-sm whitespace-nowrap border transition-colors ${
                  activeTab === tab
                    ? 'border-[#00C864] text-[#00C864] bg-[#00C864]/5'
                    : 'border-gray-600 text-gray-400 hover:text-white hover:border-gray-400'
                }`}>
                {label} : {tabCounts[tab]}
              </button>
            ))}
          </div>

          {/* Table */}
          <div className="flex-1 border border-gray-700 overflow-auto min-h-0">
            <table className="text-sm min-w-max w-full">
              <thead className="sticky top-0 bg-[#111827] z-10">
                <tr className="border-b border-gray-600">
                  <th className="py-2 px-3 text-gray-300 font-semibold text-left border-r border-gray-700 whitespace-nowrap w-34">建立時間</th>
                  <th className="py-2 px-3 text-gray-300 font-semibold text-left border-r border-gray-700 whitespace-nowrap w-60">料號</th>
                  <th className="py-2 px-3 text-gray-300 font-semibold text-left border-r border-gray-700 whitespace-nowrap w-60">品名</th>
                  <th className="py-2 px-3 text-gray-300 font-semibold text-right border-r border-gray-700 whitespace-nowrap w-12">數量</th>
                  <th className="py-2 px-3 text-gray-300 font-semibold text-left border-r border-gray-700 whitespace-nowrap w-20">單位</th>
                  <th className="py-2 px-3 text-gray-300 font-semibold text-left border-r border-gray-700 whitespace-nowrap w-20">領料部門</th>
                  <th className="py-2 px-3 text-gray-300 font-semibold text-left border-r border-gray-700 whitespace-nowrap w-20">領料人</th>
                  <th className="py-2 px-3 text-gray-300 font-semibold text-left border-r border-gray-700 whitespace-nowrap w-20">倉庫人員</th>
                  <th className="py-2 px-3 text-gray-300 font-semibold text-center border-r border-gray-700 whitespace-nowrap w-16">狀態</th>
                  <th className="py-2 px-3 text-gray-300 font-semibold text-left border-r border-gray-700 whitespace-nowrap w-34">回報時間</th>
                  <th className="py-2 px-3 text-gray-300 font-semibold text-center whitespace-nowrap w-40">操作</th>
                </tr>
              </thead>
              <tbody>
                {displayedOrders.length === 0 ? (
                  <tr>
                    <td colSpan={11} className="py-8 text-center text-gray-600">無資料</td>
                  </tr>
                ) : displayedOrders.map(order => (
                  <tr key={order.id}
                    className={`border-b border-gray-800 transition-colors duration-1000 ${
                      order.id === lastAddedId ? 'bg-emerald-900/30' : 'hover:bg-white/4'
                    }`}>
                    <td className="py-1.5 px-3 text-gray-300 border-r border-gray-800 whitespace-nowrap font-mono text-xs">{order.created_at}</td>
                    <td className="py-1.5 px-3 text-white border-r border-gray-800 whitespace-nowrap font-mono">{order.material_no}</td>
                    <td className="py-1.5 px-3 text-gray-200 border-r border-gray-800 max-w-40 truncate">{order.description}</td>
                    <td className="py-1.5 px-3 text-white border-r border-gray-800 text-right font-mono whitespace-nowrap">{order.quantity}</td>
                    <td className="py-1.5 px-3 text-gray-300 border-r border-gray-800 whitespace-nowrap">{order.unit}</td>
                    <td className="py-1.5 px-3 text-gray-200 border-r border-gray-800 whitespace-nowrap">{order.department}</td>
                    <td className="py-1.5 px-3 text-gray-200 border-r border-gray-800 whitespace-nowrap">{order.requester}</td>
                    <td className="py-1.5 px-3 text-gray-200 border-r border-gray-800 whitespace-nowrap">{order.warehouse_staff}</td>
                    <td className="py-1.5 px-3 border-r border-gray-800 text-center whitespace-nowrap">
                      <span className={`text-xs px-1.5 py-0.5 border ${statusBg(order.status)} ${statusColor(order.status)}`}>
                        {statusLabel(order.status)}
                      </span>
                    </td>
                    <td className="py-1.5 px-3 text-gray-400 border-r border-gray-800 whitespace-nowrap font-mono text-xs">
                      {order.reported_at ?? '—'}
                    </td>
                    <td className="py-1.5 px-3 text-center whitespace-nowrap">
                      <div className="flex items-center justify-center gap-2">
                        {order.status === 'pending' && (
                          <button onClick={() => setReportTarget(order)}
                            className="text-emerald-400 hover:text-emerald-200 text-xs px-2 py-0.5 border border-emerald-700 hover:bg-emerald-700/30 transition-colors">
                            確認
                          </button>
                        )}
                        <button onClick={() => openEdit(order)}
                          className="text-blue-400 hover:text-blue-200 text-xs px-2 py-0.5 border border-blue-800 hover:bg-blue-700/30 transition-colors">
                          編輯
                        </button>
                        <button onClick={() => setDeleteTarget(order)}
                          className="text-red-400 hover:text-red-200 text-xs px-2 py-0.5 border border-red-800 hover:bg-red-700/30 transition-colors">
                          刪除
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Table footer */}
          <div className="flex items-center justify-between shrink-0 gap-1 pt-1">
            <Pagination page={tablePage} total={totalPages} onChange={p => { setTablePage(p); }} />
            <span className="text-gray-600 text-xs">共 {filteredOrders.length} 筆</span>
          </div>
        </div>
      </div>

      {/* Toast */}
      {toast && (
        <div className={`fixed bottom-6 left-1/2 -translate-x-1/2 text-white text-sm px-6 py-2 rounded shadow-lg z-50 pointer-events-none ${toast.error ? 'bg-red-600' : 'bg-emerald-700'}`}>
          {toast.msg}
        </div>
      )}

      {/* Report confirm modal */}
      {reportTarget && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50"
          onClick={() => setReportTarget(null)}>
          <div className="bg-[#1a2235] border border-emerald-700 p-6 w-[calc(100vw-2rem)] md:w-80"
            onClick={e => e.stopPropagation()}>
            <p className="text-emerald-300 text-base mb-2 font-semibold">確認回報？</p>
            <p className="text-gray-300 text-sm mb-1">料號：<span className="text-white font-mono">{reportTarget.material_no}</span></p>
            {reportTarget.requester && (
              <p className="text-gray-300 text-sm mb-1">領料人：{reportTarget.requester}</p>
            )}
            <p className="text-gray-500 text-xs mb-6">確認後將標記此筆領料單為「生管已確認」</p>
            <div className="flex gap-3 justify-end">
              <button onClick={() => setReportTarget(null)}
                className="border border-gray-400 text-gray-100 px-4 py-1 text-sm hover:border-white hover:text-white transition-colors">
                取消
              </button>
              <button onClick={confirmReport}
                className="border border-emerald-500 text-emerald-300 px-4 py-1 text-sm hover:bg-emerald-600 hover:text-white transition-colors">
                確認回報
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit modal */}
      {editTarget && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50"
          onClick={() => setEditTarget(null)}>
          <div className="bg-[#1a2235] border border-blue-700 p-6 w-[calc(100vw-2rem)] md:w-96"
            onClick={e => e.stopPropagation()}>
            <p className="text-blue-300 text-base mb-4 font-semibold">編輯領料記錄</p>
            <div className="flex flex-col gap-2 mb-6">
              <Field label="料號" value={editForm.material_no ?? ''} onChange={v => setEditForm(f => ({ ...f, material_no: v }))} required />
              <Field label="品名" value={editForm.description ?? ''} onChange={v => setEditForm(f => ({ ...f, description: v }))} />
              <div className="flex gap-2">
                <div className="flex-1">
                  <Field label="數量" value={String(editForm.quantity ?? '')} type="number"
                    onChange={v => setEditForm(f => ({ ...f, quantity: parseFloat(v) || 0 }))} />
                </div>
                <div className="w-20">
                  <Field label="單位" value={editForm.unit ?? ''} onChange={v => setEditForm(f => ({ ...f, unit: v }))} />
                </div>
              </div>
              <Field label="領料部門" value={editForm.department ?? ''} onChange={v => setEditForm(f => ({ ...f, department: v }))} />
              <Field label="領料人" value={editForm.requester ?? ''} onChange={v => setEditForm(f => ({ ...f, requester: v }))} required />
              <Field label="倉庫人員" value={editForm.warehouse_staff ?? ''} onChange={v => setEditForm(f => ({ ...f, warehouse_staff: v }))} />
            </div>
            <div className="flex gap-3 justify-end">
              <button onClick={() => setEditTarget(null)}
                className="border border-gray-400 text-gray-100 px-4 py-1 text-sm hover:border-white hover:text-white transition-colors">
                取消
              </button>
              <button onClick={confirmEdit} disabled={editSubmitting}
                className="border border-blue-500 text-blue-300 px-4 py-1 text-sm hover:bg-blue-600 hover:text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
                {editSubmitting ? '儲存中...' : '儲存'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete confirm modal */}
      {deleteTarget && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50"
          onClick={() => setDeleteTarget(null)}>
          <div className="bg-[#1a2235] border border-gray-500 p-6 w-[calc(100vw-2rem)] md:w-80"
            onClick={e => e.stopPropagation()}>
            <p className="text-white text-base mb-2">刪除此筆領料記錄？</p>
            <p className="text-gray-300 text-sm mb-1">料號：<span className="font-mono">{deleteTarget.material_no}</span></p>
            <p className="text-gray-500 text-xs mb-6">此操作無法復原</p>
            <div className="flex gap-3 justify-end">
              <button onClick={() => setDeleteTarget(null)}
                className="border border-gray-400 text-gray-100 px-4 py-1 text-sm hover:border-white hover:text-white transition-colors">
                取消
              </button>
              <button onClick={confirmDelete}
                className="border border-red-600 text-red-300 px-4 py-1 text-sm hover:bg-red-600 hover:text-white transition-colors">
                刪除
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
