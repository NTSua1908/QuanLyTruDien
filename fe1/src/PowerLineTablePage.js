import React, { useEffect, useState, useRef } from 'react';
import { Table, Input, Button, Space, Modal, Popconfirm, message, Pagination, Tooltip, Form, Select, Breadcrumb } from 'antd';
import { SearchOutlined, PlusOutlined, EditOutlined, DeleteOutlined, EnvironmentOutlined, FileExcelOutlined } from '@ant-design/icons';
import api from './api';
import * as XLSX from 'xlsx';

const PAGE_SIZE = 10;
const { Option } = Select;

function PowerLineTablePage() {
  const [data, setData] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [sorter, setSorter] = useState({});
  const [editingLine, setEditingLine] = useState(null);
  const [mapLine, setMapLine] = useState(null);
  const [lineForm, setLineForm] = useState({
    name: '',
    code: '',
    voltage_level: '',
    length_km: '',
    start_pole_id: '',
    end_pole_id: ''
  });
  const [lineFormError, setLineFormError] = useState({});
  const [voltageLevels, setVoltageLevels] = useState([]);
  const [voltageFilter, setVoltageFilter] = useState('');
  const searchRef = useRef();

  useEffect(() => {
    const timeout = setTimeout(() => {
      fetchData();
    }, 300);
    return () => clearTimeout(timeout);
    // eslint-disable-next-line
  }, [search, page, sorter, voltageFilter]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const params = [`page=${page}`, `limit=${PAGE_SIZE}`];
      if (search) params.push(`q=${encodeURIComponent(search)}`);
      if (voltageFilter) params.push(`voltage_level=${encodeURIComponent(voltageFilter)}`);
      if (sorter.field) params.push(`sort=${sorter.field}`, `order=${sorter.order === 'ascend' ? 'asc' : 'desc'}`);
      const res = await api.get(`/lines?${params.join('&')}`);
      let lines = res.data.data || res.data.features || [];
      if (res.data.features) {
        lines = res.data.features.map(f => ({
          ...f.properties,
          id: f.properties.id,
          geometry: f.geometry,
          created_at: f.properties.created_at || '',
        }));
      }
      setData(lines);
      setTotal(res.data.total || res.data.count || lines.length);
      const voltages = Array.from(new Set(lines.map(l => l.voltage_level))).filter(Boolean);
      setVoltageLevels(voltages);
    } catch (err) {
      message.error('Lỗi tải dữ liệu');
    }
    setLoading(false);
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/lines/${id}`);
      message.success('Đã xoá tuyến điện');
      fetchData();
    } catch {
      message.error('Xoá thất bại');
    }
  };

  const handleExportExcel = () => {
    const ws = XLSX.utils.json_to_sheet(data.map(row => ({
      'Mã tuyến': row.code,
      'Tên tuyến': row.name,
      'Mức điện áp': row.voltage_level,
      'Chiều dài (km)': row.length_km,
      'Trụ đầu': row.start_pole_id,
      'Trụ cuối': row.end_pole_id,
      'Ngày tạo': row.created_at,
    })));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'TuyenDien');
    XLSX.writeFile(wb, 'DanhSachTuyenDien.xlsx');
  };

  const handleLineInputChange = (field, value) => {
    setLineForm(prev => ({ ...prev, [field]: value }));
  };

  const validateLineForm = () => {
    const err = {};
    if (!lineForm.name) err.name = 'Nhập tên tuyến';
    if (!lineForm.code) err.code = 'Nhập mã tuyến';
    if (!lineForm.voltage_level) err.voltage_level = 'Nhập mức điện áp';
    if (!lineForm.length_km || isNaN(lineForm.length_km)) err.length_km = 'Nhập chiều dài (km)';
    setLineFormError(err);
    return Object.keys(err).length === 0;
  };

  const handleEditLine = (record) => {
    setLineForm({
      name: record.name || '',
      code: record.code || '',
      voltage_level: record.voltage_level || '',
      length_km: record.length_km || '',
      start_pole_id: record.start_pole_id || '',
      end_pole_id: record.end_pole_id || ''
    });
    setEditingLine(record);
  };

  const handleAddLine = () => {
    setLineForm({ name: '', code: '', voltage_level: '', length_km: '', start_pole_id: '', end_pole_id: '' });
    setEditingLine({});
  };

  const handleEditLineSubmit = async () => {
    if (!validateLineForm()) return;
    try {
      if (editingLine && editingLine.id) {
        await api.put(`/lines/${editingLine.id}`, lineForm);
        message.success('Cập nhật thành công');
      } else {
        await api.post('/lines', lineForm);
        message.success('Thêm mới thành công');
      }
      setEditingLine(null);
      fetchData();
    } catch {
      message.error('Lỗi khi lưu tuyến');
    }
  };

  const columns = [
    { title: 'Mã tuyến', dataIndex: 'code', sorter: true },
    { title: 'Tên tuyến', dataIndex: 'name', sorter: true },
    { title: 'Mức điện áp', dataIndex: 'voltage_level', sorter: true },
    { title: 'Chiều dài (km)', dataIndex: 'length_km', sorter: true },
    { title: 'Trụ đầu', dataIndex: 'start_pole_id' },
    { title: 'Trụ cuối', dataIndex: 'end_pole_id' },
    { title: 'Ngày tạo', dataIndex: 'created_at', sorter: true },
    {
      title: 'Hành động',
      render: (_, record) => (
        <Space>
          <Tooltip title="Sửa"><Button icon={<EditOutlined />} onClick={() => handleEditLine(record)} /></Tooltip>
          <Popconfirm title="Xác nhận xoá tuyến này?" onConfirm={() => handleDelete(record.id)}>
            <Button icon={<DeleteOutlined />} danger />
          </Popconfirm>
          <Tooltip title="Xem bản đồ"><Button icon={<EnvironmentOutlined />} onClick={() => setMapLine(record)} /></Tooltip>
        </Space>
      )
    }
  ];

  return (
    <div style={{ padding: 24 }}>
      <Breadcrumb style={{ marginBottom: 16 }}>
        <Breadcrumb.Item>Trang chủ</Breadcrumb.Item>
        <Breadcrumb.Item>Quản lý tuyến điện</Breadcrumb.Item>
      </Breadcrumb>
      <Space style={{ marginBottom: 16 }}>
        <Input
          ref={searchRef}
          placeholder="Tìm theo mã tuyến hoặc tên tuyến"
          prefix={<SearchOutlined />}
          value={search}
          onChange={e => { setSearch(e.target.value); setPage(1); }}
          allowClear
        />
        <Select
          style={{ width: 180 }}
          placeholder="Lọc theo mức điện áp"
          value={voltageFilter || undefined}
          onChange={v => { setVoltageFilter(v); setPage(1); }}
          allowClear
        >
          {voltageLevels.map(v => <Option key={v} value={v}>{v}</Option>)}
        </Select>
        <Button type="primary" icon={<PlusOutlined />} onClick={handleAddLine}>Thêm tuyến</Button>
        <Button icon={<FileExcelOutlined />} onClick={handleExportExcel}>Xuất Excel</Button>
      </Space>
      <Table
        columns={columns}
        dataSource={data}
        rowKey="id"
        loading={loading}
        pagination={false}
        onChange={(pagination, filters, sorter) => {
          setSorter({ field: sorter.field, order: sorter.order });
        }}
        onRow={record => ({
          onMouseEnter: () => setMapLine(record),
          onMouseLeave: () => setMapLine(null),
        })}
      />
      <Pagination
        style={{ marginTop: 16, float: 'right' }}
        current={page}
        pageSize={PAGE_SIZE}
        total={total}
        onChange={setPage}
        showSizeChanger={false}
      />
      {/* Modal sửa/thêm tuyến điện */}
      <Modal open={!!editingLine} onCancel={() => setEditingLine(null)} title={editingLine?.id ? 'Sửa tuyến điện' : 'Thêm tuyến điện'} footer={null} destroyOnClose>
        <div style={{ padding: 8 }}>
          <div style={{ marginBottom: 12 }}>
            <label>Tên tuyến</label>
            <Input value={lineForm.name} onChange={e => handleLineInputChange('name', e.target.value)} placeholder="Nhập tên tuyến" />
            {lineFormError.name && <div style={{ color: 'red', fontSize: 12 }}>{lineFormError.name}</div>}
          </div>
          <div style={{ marginBottom: 12 }}>
            <label>Mã tuyến</label>
            <Input value={lineForm.code} onChange={e => handleLineInputChange('code', e.target.value)} placeholder="Nhập mã tuyến" />
            {lineFormError.code && <div style={{ color: 'red', fontSize: 12 }}>{lineFormError.code}</div>}
          </div>
          <div style={{ marginBottom: 12 }}>
            <label>Mức điện áp</label>
            <Input value={lineForm.voltage_level} onChange={e => handleLineInputChange('voltage_level', e.target.value)} placeholder="Nhập mức điện áp" />
            {lineFormError.voltage_level && <div style={{ color: 'red', fontSize: 12 }}>{lineFormError.voltage_level}</div>}
          </div>
          <div style={{ marginBottom: 12 }}>
            <label>Chiều dài (km)</label>
            <Input value={lineForm.length_km} onChange={e => handleLineInputChange('length_km', e.target.value)} placeholder="Nhập chiều dài (km)" type="number" />
            {lineFormError.length_km && <div style={{ color: 'red', fontSize: 12 }}>{lineFormError.length_km}</div>}
          </div>
          <div style={{ marginBottom: 12 }}>
            <label>Trụ đầu</label>
            <Input value={lineForm.start_pole_id} onChange={e => handleLineInputChange('start_pole_id', e.target.value)} placeholder="ID trụ đầu" />
          </div>
          <div style={{ marginBottom: 12 }}>
            <label>Trụ cuối</label>
            <Input value={lineForm.end_pole_id} onChange={e => handleLineInputChange('end_pole_id', e.target.value)} placeholder="ID trụ cuối" />
          </div>
          <Space>
            <Button type="primary" onClick={handleEditLineSubmit}>Lưu</Button>
            <Button onClick={() => setEditingLine(null)}>Hủy</Button>
          </Space>
        </div>
      </Modal>
      {/* Mini-map nổi khi hover */}
      {mapLine && mapLine.geometry && mapLine.geometry.coordinates && (
        <div
          style={{
            position: 'fixed',
            top: 100,
            right: 40,
            width: 320,
            height: 220,
            zIndex: 1000,
            background: '#fff',
            border: '1px solid #eee',
            borderRadius: 8,
            boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
            padding: 4,
            pointerEvents: 'none'
          }}
        >
          <iframe
            title="mini-map-line"
            width="100%"
            height="100%"
            frameBorder="0"
            src={`https://www.openstreetmap.org/export/embed.html?bbox=${Math.min(...mapLine.geometry.coordinates.map(c=>c[0]))-0.01},${Math.min(...mapLine.geometry.coordinates.map(c=>c[1]))-0.01},${Math.max(...mapLine.geometry.coordinates.map(c=>c[0]))+0.01},${Math.max(...mapLine.geometry.coordinates.map(c=>c[1]))+0.01}&layer=mapnik`}
            style={{ borderRadius: 8 }}
          />
        </div>
      )}
    </div>
  );
}

export default PowerLineTablePage; 