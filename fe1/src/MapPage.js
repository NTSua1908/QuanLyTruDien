import React, { useEffect, useState } from 'react';
import { Layout, Card, Select, Button, Space, Spin, Modal, Input, InputNumber } from 'antd';
import { MapContainer, TileLayer, Marker, Popup, Polyline, LayersControl, useMap, useMapEvents, Circle } from 'react-leaflet';
import L from 'leaflet';
import api from './api';
import 'leaflet/dist/leaflet.css';
import { PlusOutlined, RadiusUprightOutlined } from '@ant-design/icons';
import { message } from 'antd';

const { Content } = Layout;
const { Option } = Select;
const { BaseLayer } = LayersControl;

// Fix default marker icon
L.Icon.Default.mergeOptions({
  iconRetinaUrl: require('leaflet/dist/images/marker-icon-2x.png'),
  iconUrl: require('leaflet/dist/images/marker-icon.png'),
  shadowUrl: require('leaflet/dist/images/marker-shadow.png'),
});

const MAP_CENTER = [16.0471, 108.2068]; // Trung tâm VN
const MAP_ZOOM = 6;

const poleHighvoltageIcon = new L.Icon({
  iconUrl: process.env.PUBLIC_URL + '/electric-pole.png',
  iconSize: [48, 48],
  iconAnchor: [24, 48],
  popupAnchor: [0, -48],
});

// Thêm icon marker màu khác cho marker được chọn
const poleSelectedIcon = new L.Icon({
  iconUrl: process.env.PUBLIC_URL + '/electric-pole2.png',
  iconSize: [48, 48],
  iconAnchor: [24, 48],
  popupAnchor: [0, -48],
});

// Component để xử lý sự kiện click trên map
function MapClickHandler({ adding, onMapClick }) {
  useMapEvents({
    click: (e) => {
      if (adding) {
        onMapClick(e);
      }
    },
  });
  return null;
}

function MapPage() {
  const [poles, setPoles] = useState([]);
  const [lines, setLines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [province, setProvince] = useState('');
  const [status, setStatus] = useState('');
  const [provinces, setProvinces] = useState([]);
  const [statuses] = useState([
    { value: '', label: 'Tất cả' },
    { value: 'hoạt động', label: 'Hoạt động' },
    { value: 'bảo trì', label: 'Bảo trì' },
    { value: 'hỏng', label: 'Hỏng' },
  ]);
  const [adding, setAdding] = useState(false);
  const [addPos, setAddPos] = useState(null);
  const [editPoleOnMap, setEditPoleOnMap] = useState(null);
  const [poleForm, setPoleForm] = useState({
    name: '',
    code: '',
    province: '',
    status: '',
    lat: undefined,
    lng: undefined
  });
  const [distanceMode, setDistanceMode] = useState(false);
  const [selectedPoles, setSelectedPoles] = useState([]); // lưu 2 trụ đã chọn
  const [distance, setDistance] = useState(null);
  
  // Thêm state cho chức năng vùng phủ
  const [coverageMode, setCoverageMode] = useState(false);
  const [coverageRadius, setCoverageRadius] = useState(5); // km
  const [selectedPoleForCoverage, setSelectedPoleForCoverage] = useState(null);
  const [coverageCircles, setCoverageCircles] = useState([]);

  function haversine(lat1, lon1, lat2, lon2) {
    const R = 6371; // bán kính Trái Đất (km)
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return (R * c).toFixed(3);
  }

  // Lấy danh sách tỉnh từ dữ liệu poles
  const extractProvinces = (features) => {
    const set = new Set();
    features.forEach(f => {
      if (f.properties && f.properties.province) set.add(f.properties.province);
    });
    return Array.from(set).sort();
  };

  const fetchData = async () => {
    setLoading(true);
    let poleUrl = '/poles';
    const params = [];
    if (province) params.push(`province=${encodeURIComponent(province)}`);
    if (status) params.push(`status=${encodeURIComponent(status)}`);
    if (params.length) poleUrl += '?' + params.join('&');
    const [poleRes, lineRes] = await Promise.all([
      api.get(poleUrl),
      api.get('/lines'),
    ]);
    setPoles(poleRes.data.features || []);
    setLines(lineRes.data.features || []);
    setProvinces(extractProvinces(poleRes.data.features || []));
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, [province, status]);

  // Xử lý click map để thêm trụ
  const handleMapClick = async (e) => {
    if (adding) {
      const lat = e.latlng.lat;
      const lng = e.latlng.lng;
      setAddPos([lat, lng]);
      // Set giá trị mặc định cho status
      setPoleForm(prev => ({ ...prev, status: 'hoạt động' }));
      // Reverse geocoding lấy tỉnh
      try {
        const res = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json&accept-language=vi`);
        const data = await res.json();
        const province = data.address?.state || data.address?.city || data.address?.county || '';
        setPoleForm(prev => ({ ...prev, province }));
      } catch (error) {
        console.log('Không thể lấy thông tin tỉnh:', error);
      }
    }
  };

  // Thêm trụ điện
  const handleAddPole = async () => {
    try {
      await api.post('/poles', {
        ...poleForm,
        lat: addPos[0],
        lng: addPos[1],
      });
      message.success('Thêm trụ điện thành công!');
      setAdding(false);
      setAddPos(null);
      fetchData();
    } catch (err) {
      console.error('Lỗi thêm trụ điện:', err);
      message.error('Thêm trụ điện thất bại!');
    }
  };

  // Hủy thêm trụ điện
  const handleCancelAdd = () => {
    setAdding(false);
    setAddPos(null);
  };

  const handleEditPoleOnMap = (f) => {
    setPoleForm({
      name: f.properties.name || '',
      code: f.properties.code || '',
      province: f.properties.province || '',
      status: f.properties.status || '',
      lat: f.geometry.coordinates[1],
      lng: f.geometry.coordinates[0]
    });
    setEditPoleOnMap({ id: f.properties.id });
  };

  const handlePoleInputChange = (field, value) => {
    setPoleForm(prev => ({ ...prev, [field]: value }));
  };

  const handleEditPoleSubmit = async () => {
    try {
      const submitValues = {
        ...poleForm,
        lat: poleForm.lat !== undefined && poleForm.lat !== '' ? Number(poleForm.lat) : undefined,
        lng: poleForm.lng !== undefined && poleForm.lng !== '' ? Number(poleForm.lng) : undefined
      };
      await api.put(`/poles/${editPoleOnMap.id}`, submitValues);
      message.success('Cập nhật thành công');
      setEditPoleOnMap(null);
      fetchData();
    } catch (err) {
      message.error('Lỗi khi lưu trụ');
    }
  };

  // Xử lý chức năng vùng phủ
  const handleCoverageModeToggle = () => {
    setCoverageMode(!coverageMode);
    if (coverageMode) {
      // Tắt chế độ vùng phủ
      setSelectedPoleForCoverage(null);
      setCoverageCircles([]);
    }
    // Tắt các chế độ khác
    setAdding(false);
    setAddPos(null);
    setDistanceMode(false);
    setSelectedPoles([]);
    setDistance(null);
  };

  const handlePoleClickForCoverage = (pole) => {
    if (!coverageMode) return;
    
    setSelectedPoleForCoverage(pole);
    
    // Tạo vòng tròn vùng phủ
    const center = [pole.geometry.coordinates[1], pole.geometry.coordinates[0]];
    const newCircle = {
      id: pole.properties.id,
      center: center,
      radius: coverageRadius * 1000, // Chuyển km sang mét
      pole: pole
    };
    
    setCoverageCircles([newCircle]);
    message.success(`Hiển thị vùng phủ ${coverageRadius}km cho trụ ${pole.properties.name}`);
  };

  const clearCoverage = () => {
    setSelectedPoleForCoverage(null);
    setCoverageCircles([]);
  };

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Content style={{ padding: 24 }}>
        <Card style={{ marginBottom: 16 }}>
          <Space>
            <Select
              style={{ width: 180 }}
              placeholder="Chọn tỉnh thành"
              value={province || undefined}
              onChange={setProvince}
              allowClear
            >
              <Option value="">Tất cả tỉnh</Option>
              {provinces.map(p => <Option key={p} value={p}>{p}</Option>)}
            </Select>
            <Select
              style={{ width: 150 }}
              placeholder="Trạng thái"
              value={status || undefined}
              onChange={setStatus}
              allowClear
            >
              {statuses.map(s => <Option key={s.value} value={s.value}>{s.label}</Option>)}
            </Select>
            <Button 
              icon={<PlusOutlined />} 
              type={adding ? 'primary' : 'default'} 
              onClick={() => adding ? handleCancelAdd() : setAdding(true)}
            >
              {adding ? 'Hủy thêm' : 'Thêm trụ điện'}
            </Button>
            <Button
              type={distanceMode ? 'primary' : 'default'}
              onClick={() => {
                setDistanceMode(!distanceMode);
                setSelectedPoles([]);
                setDistance(null);
                // Tắt các chế độ khác
                setAdding(false);
                setAddPos(null);
                setCoverageMode(false);
                setSelectedPoleForCoverage(null);
                setCoverageCircles([]);
              }}
            >
              {distanceMode ? 'Hủy đo khoảng cách' : 'Tính khoảng cách 2 trụ'}
            </Button>
            
            {/* Chức năng vùng phủ */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Button
                type={coverageMode ? 'primary' : 'default'}
                icon={<RadiusUprightOutlined />}
                onClick={handleCoverageModeToggle}
              >
                {coverageMode ? 'Hủy vùng phủ' : 'Hiện vùng phủ'}
              </Button>
              {coverageMode && (
                <>
                  <InputNumber
                    min={0.1}
                    max={50}
                    step={0.5}
                    value={coverageRadius}
                    onChange={setCoverageRadius}
                    addonAfter="km"
                    style={{ width: 120 }}
                    placeholder="Bán kính"
                  />
                  {selectedPoleForCoverage && (
                    <Button size="small" onClick={clearCoverage}>
                      Xóa vùng phủ
                    </Button>
                  )}
                </>
              )}
            </div>
            
            <Button onClick={fetchData}>Làm mới</Button>
          </Space>
          {adding && (
            <div style={{ marginTop: 8, padding: 8, backgroundColor: '#f0f8ff', borderRadius: 4 }}>
              <span style={{ color: '#1890ff' }}>💡 Đang chế độ thêm trụ điện. Click vào bản đồ để chọn vị trí!</span>
            </div>
          )}
          {distanceMode && (
            <div style={{ marginTop: 8, padding: 8, backgroundColor: '#fff7e6', borderRadius: 4 }}>
              <span style={{ color: '#fa8c16' }}>📏 Đang chế độ đo khoảng cách. Click vào 2 trụ điện để đo!</span>
            </div>
          )}
          {coverageMode && (
            <div style={{ marginTop: 8, padding: 8, backgroundColor: '#f6ffed', borderRadius: 4 }}>
              <span style={{ color: '#52c41a' }}>🌐 Đang chế độ vùng phủ. Click vào trụ điện để hiển thị vùng phủ {coverageRadius}km!</span>
            </div>
          )}
        </Card>
        <Card style={{ height: '75vh', padding: 0 }}>
          {loading ? <Spin style={{ margin: 100 }} size="large" /> : (
            <MapContainer center={MAP_CENTER} zoom={MAP_ZOOM} style={{ height: '100%', width: '100%' }}>
              <MapClickHandler adding={adding} onMapClick={handleMapClick} />
              <LayersControl position="topright">
                <BaseLayer checked name="OpenStreetMap">
                  <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                </BaseLayer>
                <BaseLayer name="Google Satellite">
                  <TileLayer url="https://mt1.google.com/vt/lyrs=s&x={x}&y={y}&z={z}" />
                </BaseLayer>
                <BaseLayer name="Google Terrain">
                  <TileLayer url="https://mt1.google.com/vt/lyrs=p&x={x}&y={y}&z={z}" />
                </BaseLayer>
              </LayersControl>
              
              {/* Vùng phủ trụ điện */}
              {coverageCircles.map((circle) => (
                <Circle
                  key={circle.id}
                  center={circle.center}
                  radius={circle.radius}
                  pathOptions={{
                    color: '#1890ff',
                    fillColor: '#1890ff',
                    fillOpacity: 0.2,
                    weight: 2
                  }}
                />
              ))}
              
              {/* Tuyến điện */}
              {lines.map((f, idx) => (
                <Polyline
                  key={idx}
                  positions={f.geometry.coordinates.map(([lng, lat]) => [lat, lng])}
                  color="#ff9800"
                  weight={3}
                  opacity={0.7}
                />
              ))}
              {/* Marker trụ điện */}
              {poles.map((f, idx) => {
                const isSelected = distanceMode && selectedPoles.some(p => p.properties.id === f.properties.id);
                const isCoverageSelected = coverageMode && selectedPoleForCoverage?.properties.id === f.properties.id;
                
                return (
                <Marker
                  key={idx}
                  position={[f.geometry.coordinates[1], f.geometry.coordinates[0]]}
                    icon={isSelected ? poleSelectedIcon : poleHighvoltageIcon}
                    eventHandlers={{
                      click: () => {
                        if (distanceMode) {
                          console.log('Marker clicked:', f.properties.code);
                          if (selectedPoles.length === 2) {
                            setSelectedPoles([f]);
                            setDistance(null);
                          } else if (selectedPoles.length === 1 && selectedPoles[0].properties.id === f.properties.id) {
                            // click lại chính nó thì bỏ chọn
                            setSelectedPoles([]);
                            setDistance(null);
                          } else {
                            const newSelected = [...selectedPoles, f];
                            setSelectedPoles(newSelected);
                            if (newSelected.length === 2) {
                              const lat1 = newSelected[0].geometry.coordinates[1];
                              const lon1 = newSelected[0].geometry.coordinates[0];
                              const lat2 = newSelected[1].geometry.coordinates[1];
                              const lon2 = newSelected[1].geometry.coordinates[0];
                              setDistance(haversine(lat1, lon1, lat2, lon2));
                            }
                          }
                        } else if (coverageMode) {
                          handlePoleClickForCoverage(f);
                        }
                      }
                    }}
                >
                  <Popup>
                    <b>{f.properties.name}</b><br />
                    Mã: {f.properties.code}<br />
                    Tỉnh: {f.properties.province}<br />
                    Trạng thái: {f.properties.status}<br />
                    Tọa độ: [{f.geometry.coordinates[1].toFixed(6)}, {f.geometry.coordinates[0].toFixed(6)}]<br />
                    <a href={`/poles/${f.properties.id}`}>Xem chi tiết</a>
                      <Button size="small" style={{ marginLeft: 8 }} onClick={() => handleEditPoleOnMap(f)}>Sửa</Button>
                      {coverageMode && (
                        <Button 
                          size="small" 
                          style={{ marginLeft: 8, marginTop: 4 }} 
                          type="primary"
                          onClick={() => handlePoleClickForCoverage(f)}
                        >
                          Hiện vùng phủ {coverageRadius}km
                        </Button>
                      )}
                  </Popup>
                </Marker>
                );
              })}
              {/* Vẽ đường nối và label khoảng cách nếu đã chọn đủ 2 trụ */}
              {selectedPoles.length === 2 && distanceMode && (
                <>
                  <Polyline
                    positions={[
                      [selectedPoles[0].geometry.coordinates[1], selectedPoles[0].geometry.coordinates[0]],
                      [selectedPoles[1].geometry.coordinates[1], selectedPoles[1].geometry.coordinates[0]]
                    ]}
                    color="blue"
                    weight={4}
                  />
                  <Marker
                    position={[
                      (selectedPoles[0].geometry.coordinates[1] + selectedPoles[1].geometry.coordinates[1]) / 2,
                      (selectedPoles[0].geometry.coordinates[0] + selectedPoles[1].geometry.coordinates[0]) / 2
                    ]}
                    icon={L.divIcon({
                      className: 'custom-label',
                      html: `<div style="color: blue; font-weight: bold; background: #fff; border-radius: 4px; padding: 2px 8px;">${distance} km</div>`,
                      iconSize: [80, 24],
                      iconAnchor: [40, 12],
                    })}
                    interactive={false}
                  />
                </>
              )}
              {/* Marker tạm khi thêm mới */}
              {adding && addPos && (
                <Marker position={addPos}>
                  <Popup minWidth={300}>
                    <div>
                      <div style={{ marginBottom: 12 }}>
                        <label>Tên trụ</label>
                        <Input value={poleForm.name} onChange={e => setPoleForm(prev => ({ ...prev, name: e.target.value }))} placeholder="Nhập tên trụ điện" />
                      </div>
                      <div style={{ marginBottom: 12 }}>
                        <label>Mã trụ</label>
                        <Input value={poleForm.code} onChange={e => setPoleForm(prev => ({ ...prev, code: e.target.value }))} placeholder="Nhập mã trụ điện" />
                      </div>
                      <div style={{ marginBottom: 12 }}>
                        <label>Tỉnh</label>
                        <Input value={poleForm.province} onChange={e => setPoleForm(prev => ({ ...prev, province: e.target.value }))} placeholder="Tỉnh sẽ được tự động điền" />
                      </div>
                      <div style={{ marginBottom: 12 }}>
                        <label>Trạng thái</label>
                        <Select value={poleForm.status} onChange={v => setPoleForm(prev => ({ ...prev, status: v }))} placeholder="Chọn trạng thái">
                          {statuses.slice(1).map(s => <Option key={s.value} value={s.value}>{s.label}</Option>)}
                        </Select>
                      </div>
                      <Space>
                        <Button type="primary" onClick={handleAddPole}>Lưu</Button>
                        <Button onClick={handleCancelAdd}>Hủy</Button>
                      </Space>
                    </div>
                  </Popup>
                </Marker>
              )}
              {/* Text Hoàng Sa và Trường Sa */}
              <Marker
                position={[16.5, 112.0]}
                icon={L.divIcon({
                  className: 'custom-label',
                  html: '<div style="color: red; font-weight: bold; font-size: 12px; background: rgba(255,255,255,0.7); padding: 2px 6px; border-radius: 4px;">Hoàng Sa (Việt Nam)</div>',
                  iconSize: [120, 18],
                  iconAnchor: [60, 9],
                })}
                interactive={false}
              />
              <Marker
                position={[8.6, 111.9]}
                icon={L.divIcon({
                  className: 'custom-label',
                  html: '<div style="color: red; font-weight: bold; font-size: 12px; background: rgba(255,255,255,0.7); padding: 2px 6px; border-radius: 4px;">Trường Sa (Việt Nam)</div>',
                  iconSize: [140, 18],
                  iconAnchor: [70, 9],
                })}
                interactive={false}
              />
            </MapContainer>
          )}
        </Card>
        <Modal open={!!editPoleOnMap} onCancel={() => setEditPoleOnMap(null)} title="Sửa trụ trên bản đồ" footer={null} destroyOnClose>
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
                {provinces.map(p => <Select.Option key={p} value={p}>{p}</Select.Option>)}
                {poleForm.province && !provinces.includes(poleForm.province) ? <Select.Option value={poleForm.province}>{poleForm.province}</Select.Option> : null}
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
                {statuses.map(s => <Select.Option key={s.value} value={s.value}>{s.label}</Select.Option>)}
                {poleForm.status && !statuses.some(s => s.value === poleForm.status) ? <Select.Option value={poleForm.status}>{poleForm.status}</Select.Option> : null}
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
            </div>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-start' }}>
              <Button type="primary" onClick={handleEditPoleSubmit}>Lưu</Button>
              <Button onClick={() => setEditPoleOnMap(null)}>Hủy</Button>
            </div>
          </div>
        </Modal>
      </Content>
    </Layout>
  );
}

export default MapPage; 