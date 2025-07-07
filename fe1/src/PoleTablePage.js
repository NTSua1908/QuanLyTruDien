import React, { useEffect, useState, useRef } from 'react';
import { Table, Input, Button, Space, Modal, Popconfirm, message, Pagination, Tooltip, Form, Select, Breadcrumb, InputNumber } from 'antd';
import { SearchOutlined, PlusOutlined, EditOutlined, DeleteOutlined, EnvironmentOutlined, FileExcelOutlined, AimOutlined } from '@ant-design/icons';
import api from './api';
import * as XLSX from 'xlsx';
import { useNavigate } from 'react-router-dom';

const PAGE_SIZE = 10;
const { Option } = Select;

function PoleTablePage() {
  const [data, setData] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [sorter, setSorter] = useState({});
  const [editingPole, setEditingPole] = useState(null);
  const [mapPole, setMapPole] = useState(null);
  const [form] = Form.useForm();
  const [provinces, setProvinces] = useState([]);
  const [statuses] = useState([
    { value: 'hoạt động', label: 'Hoạt động' },
    { value: 'bảo trì', label: 'Bảo trì' },
    { value: 'hỏng', label: 'Hỏng' },
  ]);
  const [provinceFilter, setProvinceFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const searchRef = useRef();
  const navigate = useNavigate();
  const [editPoleDetail, setEditPoleDetail] = useState(null);
  const [poleForm, setPoleForm] = useState({
    name: '',
    code: '',
    province: '',
    status: '',
    lat: undefined,
    lng: undefined
  });

  // Debounce search + filter
  useEffect(() => {
    const timeout = setTimeout(() => {
      fetchData();
    }, 300);
    return () => clearTimeout(timeout);
    // eslint-disable-next-line
  }, [search, page, sorter, provinceFilter, statusFilter]);

  useEffect(() => {
    if (editingPole) form.setFieldsValue(editingPole);
  }, [editingPole, form]);

  useEffect(() => {
    if (editPoleDetail) {
      form.setFieldsValue(editPoleDetail);
    }
  }, [editPoleDetail, form]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const params = [`page=${page}`, `limit=${PAGE_SIZE}`];
      if (search) params.push(`q=${encodeURIComponent(search)}`);
      if (provinceFilter) params.push(`province=${encodeURIComponent(provinceFilter)}`);
      if (statusFilter) params.push(`status=${encodeURIComponent(statusFilter)}`);
      if (sorter.field) params.push(`sort=${sorter.field}`, `order=${sorter.order === 'ascend' ? 'asc' : 'desc'}`);
      const res = await api.get(`/poles?${params.join('&')}`);
      let poles = res.data.data || res.data.features || [];
      if (res.data.features) {
        poles = res.data.features.map(f => ({
          ...f.properties,
          id: f.properties.id,
          location: f.geometry,
          created_at: f.properties.created_at || '',
        }));
      }
      setData(poles);
      setTotal(res.data.total || res.data.count || poles.length);
      const provs = Array.from(new Set(poles.map(p => p.province))).filter(Boolean);
      setProvinces(provs);
    } catch (err) {
      message.error('Lỗi tải dữ liệu');
    }
    setLoading(false);
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/poles/${id}`);
      message.success('Đã xoá trụ');
      fetchData();
    } catch {
      message.error('Xoá thất bại');
    }
  };

  const handleExportExcel = () => {
    const ws = XLSX.utils.json_to_sheet(data.map(row => ({
      'Mã trụ': row.code,
      'Tên trụ': row.name,
      'Tỉnh': row.province,
      'Trạng thái': row.status,
      'Vị trí': row.location ? `${row.location.coordinates[0]},${row.location.coordinates[1]}` : '',
      'Ngày tạo': row.created_at,
    })));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'TruDien');
    XLSX.writeFile(wb, 'DanhSachTruDien.xlsx');
  };

  const handleEdit = async (id) => {
    try {
      const res = await api.get(`/poles/${id}`);
      const detail = res.data;
      let lat = '', lng = '';
      if (detail.geometry && detail.geometry.coordinates) {
        lng = detail.geometry.coordinates[0];
        lat = detail.geometry.coordinates[1];
      }
      setPoleForm({
        name: detail.name || '',
        code: detail.code || '',
        province: detail.province || '',
        status: detail.status || '',
        lat: lat !== undefined && lat !== '' ? Number(lat) : undefined,
        lng: lng !== undefined && lng !== '' ? Number(lng) : undefined
      });
      setEditPoleDetail({ id });
    } catch (err) {
      message.error('Không lấy được chi tiết trụ');
    }
  };

  const handleAdd = () => {
    setPoleForm({ name: '', code: '', province: '', status: '', lat: undefined, lng: undefined });
    setEditPoleDetail({});
  };

  const handlePoleInputChange = (field, value) => {
    setPoleForm(prev => ({ ...prev, [field]: value }));
  };

  const handleEditSubmit = async () => {
    try {
      const submitValues = {
        ...poleForm,
        lat: poleForm.lat !== undefined && poleForm.lat !== '' ? Number(poleForm.lat) : undefined,
        lng: poleForm.lng !== undefined && poleForm.lng !== '' ? Number(poleForm.lng) : undefined
      };
      if (editPoleDetail && editPoleDetail.id) {
        await api.put(`/poles/${editPoleDetail.id}`, submitValues);
        message.success('Cập nhật thành công');
      } else {
        await api.post('/poles', submitValues);
        message.success('Thêm mới thành công');
      }
      setEditPoleDetail(null);
      fetchData();
    } catch (err) {
      message.error('Lỗi khi lưu trụ');
    }
  };

  const columns = [
    { title: 'Mã trụ', dataIndex: 'code', sorter: true },
    { title: 'Tên trụ', dataIndex: 'name', sorter: true },
    { title: 'Vị trí', render: (_, r) => r.location ? `${r.location.coordinates[0]},${r.location.coordinates[1]}` : '' },
    { title: 'Tỉnh', dataIndex: 'province', sorter: true },
    {
      title: 'Trạng thái',
      dataIndex: 'status',
      sorter: true,
      render: (status, record) => (
        <Select
          value={status}
          style={{ width: 120 }}
          onChange={async (value) => {
            try {
              await api.put(`/poles/${record.id}`, { status: value });
              message.success('Cập nhật trạng thái thành công');
              fetchData();
            } catch {
              message.error('Cập nhật trạng thái thất bại');
            }
          }}
          size="small"
        >
          {statuses.map(s => <Option key={s.value} value={s.value}>{s.label}</Option>)}
        </Select>
      )
    },
    { title: 'Ngày tạo', dataIndex: 'created_at', sorter: true },
    {
      title: 'Hành động',
      render: (_, record) => (
        <Space>
          <Tooltip title="Sửa"><Button icon={<EditOutlined />} onClick={() => handleEdit(record.id)} /></Tooltip>
          <Popconfirm title="Xác nhận xoá trụ này?" onConfirm={() => handleDelete(record.id)}>
            <Button icon={<DeleteOutlined />} danger />
          </Popconfirm>
          <Tooltip title="Xem bản đồ"><Button icon={<EnvironmentOutlined />} onClick={() => setMapPole(record)} /></Tooltip>
        </Space>
      )
    }
  ];

  // Khi bấm chọn từ bản đồ, chuyển hướng sang trang /map
  const handleMapSelect = () => {
    navigate('/map');
  };

  return (
    <div style={{ padding: 24 }}>
      <Breadcrumb style={{ marginBottom: 16 }}>
        <Breadcrumb.Item>Trang chủ</Breadcrumb.Item>
        <Breadcrumb.Item>Quản lý trụ điện</Breadcrumb.Item>
      </Breadcrumb>
      <Space style={{ marginBottom: 16 }}>
        <Input
          ref={searchRef}
          placeholder="Tìm theo mã trụ hoặc tên trụ"
          prefix={<SearchOutlined />}
          value={search}
          onChange={e => { setSearch(e.target.value); setPage(1); }}
          allowClear
        />
        <Select
          style={{ width: 160 }}
          placeholder="Lọc theo tỉnh"
          value={provinceFilter || undefined}
          onChange={v => { setProvinceFilter(v); setPage(1); }}
          allowClear
        >
          {provinces.map(p => <Option key={p} value={p}>{p}</Option>)}
        </Select>
        <Select
          style={{ width: 140 }}
          placeholder="Lọc theo trạng thái"
          value={statusFilter || undefined}
          onChange={v => { setStatusFilter(v); setPage(1); }}
          allowClear
        >
          {statuses.map(s => <Option key={s.value} value={s.value}>{s.label}</Option>)}
        </Select>
        <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>Thêm trụ</Button>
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
          onMouseEnter: () => setMapPole(record),
          onMouseLeave: () => setMapPole(null),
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
      {/* Modal sửa/thêm trụ */}
      <Modal open={!!editPoleDetail} onCancel={() => { setEditPoleDetail(null); }} title={editPoleDetail && editPoleDetail.id ? 'Sửa trụ' : 'Thêm trụ'} footer={null} destroyOnClose>
        <div style={{ padding: 8 }}>
          <div style={{ marginBottom: 12 }}>
            <label>Tên trụ</label>
            <Input value={poleForm.name} onChange={e => handlePoleInputChange('name', e.target.value)} placeholder="Nhập tên trụ" />
          </div>
          <div style={{ marginBottom: 12 }}>
            <label>Mã trụ</label>
            <Input value={poleForm.code} onChange={e => handlePoleInputChange('code', e.target.value)} placeholder="Nhập mã trụ" />
          </div>
          <div style={{ marginBottom: 12 }}>
            <label>Tỉnh</label>
            <Select
              value={poleForm.province}
              onChange={v => handlePoleInputChange('province', v)}
              style={{ width: '100%' }}
              placeholder="Chọn tỉnh"
              allowClear
            >
              {provinces.map(p => <Option key={p} value={p}>{p}</Option>)}
              {poleForm.province && !provinces.includes(poleForm.province) ? <Option value={poleForm.province}>{poleForm.province}</Option> : null}
            </Select>
          </div>
          <div style={{ marginBottom: 12 }}>
            <label>Trạng thái</label>
            <Select
              value={poleForm.status}
              onChange={v => handlePoleInputChange('status', v)}
              style={{ width: '100%' }}
              placeholder="Chọn trạng thái"
              allowClear
            >
              {statuses.map(s => <Option key={s.value} value={s.value}>{s.label}</Option>)}
              {poleForm.status && !statuses.some(s => s.value === poleForm.status) ? <Option value={poleForm.status}>{poleForm.status}</Option> : null}
            </Select>
          </div>
          <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
            <InputNumber
              value={poleForm.lat}
              onChange={v => handlePoleInputChange('lat', v)}
              placeholder="Vĩ độ"
              style={{ width: 120 }}
              min={8}
              max={23}
            />
            <InputNumber
              value={poleForm.lng}
              onChange={v => handlePoleInputChange('lng', v)}
              placeholder="Kinh độ"
              style={{ width: 120 }}
              min={102}
              max={110}
            />
            <Button icon={<AimOutlined />} onClick={handleMapSelect} type="dashed">Chọn từ bản đồ</Button>
          </div>
          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-start' }}>
            <Button type="primary" onClick={handleEditSubmit}>Lưu</Button>
            <Button onClick={() => setEditPoleDetail(null)}>Hủy</Button>
          </div>
        </div>
      </Modal>
      {/* Mini-map nổi khi hover */}
      {mapPole && mapPole.location && mapPole.location.coordinates && (
        <div
          style={{
            position: 'fixed',
            bottom: 32,
            right: 32,
            width: 320,
            height: 220,
            zIndex: 1000,
            background: '#fff',
            border: '1px solid #eee',
            borderRadius: 8,
            boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
            padding: 4,
            pointerEvents: 'auto'
          }}
        >
          <iframe
            title="mini-map"
            width="100%"
            height="100%"
            frameBorder="0"
            src={`https://www.openstreetmap.org/export/embed.html?bbox=${mapPole.location.coordinates[0]-0.01},${mapPole.location.coordinates[1]-0.01},${mapPole.location.coordinates[0]+0.01},${mapPole.location.coordinates[1]+0.01}&layer=mapnik&marker=${mapPole.location.coordinates[1]},${mapPole.location.coordinates[0]}`}
            style={{ borderRadius: 8 }}
          />
        </div>
      )}
    </div>
  );
}

export default PoleTablePage; 