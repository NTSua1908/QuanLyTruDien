import React, { useState, useEffect } from 'react';
import { Layout, Card, Select, Button, Space, Spin, Alert, Descriptions, Divider, Tag, Modal } from 'antd';
import { MapContainer, TileLayer, Marker, Popup, Polyline, LayersControl } from 'react-leaflet';
import L from 'leaflet';
import api from './api';
import 'leaflet/dist/leaflet.css';
import { 
  EnvironmentOutlined, 
  CompassOutlined, 
  InfoCircleOutlined,
  SwapOutlined,
  ClearOutlined
} from '@ant-design/icons';

const { Content } = Layout;
const { Option } = Select;
const { BaseLayer } = LayersControl;

// Fix default marker icon
L.Icon.Default.mergeOptions({
  iconRetinaUrl: require('leaflet/dist/images/marker-icon-2x.png'),
  iconUrl: require('leaflet/dist/images/marker-icon.png'),
  shadowUrl: require('leaflet/dist/images/marker-shadow.png'),
});

const MAP_CENTER = [16.0471, 108.2068];
const MAP_ZOOM = 6;

// Icons cho các loại marker khác nhau
const startPoleIcon = new L.Icon({
  iconUrl: process.env.PUBLIC_URL + '/start-pole.png',
  iconSize: [32, 32],
  iconAnchor: [16, 32],
  popupAnchor: [0, -32],
});

const endPoleIcon = new L.Icon({
  iconUrl: process.env.PUBLIC_URL + '/end-pole.png', 
  iconSize: [32, 32],
  iconAnchor: [16, 32],
  popupAnchor: [0, -32],
});

const regularPoleIcon = new L.Icon({
  iconUrl: process.env.PUBLIC_URL + '/electric-pole.png',
  iconSize: [32, 32],
  iconAnchor: [16, 32],
  popupAnchor: [0, -32],
});

function PathFindingPage() {
  const [poles, setPoles] = useState([]);
  const [selectedStartPole, setSelectedStartPole] = useState(null);
  const [selectedEndPole, setSelectedEndPole] = useState(null);
  const [pathResult, setPathResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [algorithm, setAlgorithm] = useState('dijkstra');
  const [showPathDetails, setShowPathDetails] = useState(false);

  // Load danh sách trụ điện
  useEffect(() => {
    fetchPoles();
  }, []);

  const fetchPoles = async () => {
    try {
      const response = await api.get('/pathfinding/poles');
      setPoles(response.data.poles || []);
    } catch (err) {
      console.error('Lỗi tải danh sách trụ điện:', err);
    }
  };

  // Tìm đường đi
  const findPath = async () => {
    if (!selectedStartPole || !selectedEndPole) {
      setError('Vui lòng chọn trụ đầu và trụ cuối');
      return;
    }

    if (selectedStartPole === selectedEndPole) {
      setError('Trụ đầu và trụ cuối không được giống nhau');
      return;
    }

    setLoading(true);
    setError(null);
    setPathResult(null);

    try {
      const response = await api.post('/pathfinding/find-path', {
        start_pole_id: selectedStartPole,
        end_pole_id: selectedEndPole,
        algorithm: algorithm
      });

      setPathResult(response.data);
    } catch (err) {
      setError(err.response?.data?.error || 'Lỗi khi tìm đường đi');
    } finally {
      setLoading(false);
    }
  };

  // Đổi vị trí trụ đầu và trụ cuối
  const swapPoles = () => {
    const temp = selectedStartPole;
    setSelectedStartPole(selectedEndPole);
    setSelectedEndPole(temp);
    setPathResult(null);
    setError(null);
  };

  // Xóa kết quả
  const clearPath = () => {
    setPathResult(null);
    setError(null);
  };

  // Lấy thông tin trụ theo ID
  const getPoleInfo = (poleId) => {
    return poles.find(p => p.id === poleId);
  };

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Content style={{ padding: 24 }}>
        <Card style={{ marginBottom: 16 }}>
          <h2 style={{ marginBottom: 16 }}>
            <CompassOutlined style={{ marginRight: 8 }} />
            Tìm đường đi giữa hai trụ điện
          </h2>
          
          <Space direction="vertical" style={{ width: '100%' }}>
            <Space wrap>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontWeight: 'bold', color: '#52c41a' }}>Trụ đầu:</span>
                <Select
                  style={{ width: 300 }}
                  placeholder="Chọn trụ điện đầu"
                  value={selectedStartPole}
                  onChange={setSelectedStartPole}
                  showSearch
                  filterOption={(input, option) =>
                    option.children.toLowerCase().indexOf(input.toLowerCase()) >= 0
                  }
                >
                  {poles.map(pole => (
                    <Option key={pole.id} value={pole.id}>
                      {pole.name} ({pole.code}) - {pole.province}
                    </Option>
                  ))}
                </Select>
              </div>

              <Button 
                icon={<SwapOutlined />} 
                onClick={swapPoles}
                disabled={!selectedStartPole || !selectedEndPole}
              >
                Đổi vị trí
              </Button>

              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontWeight: 'bold', color: '#ff4d4f' }}>Trụ cuối:</span>
                <Select
                  style={{ width: 300 }}
                  placeholder="Chọn trụ điện cuối"
                  value={selectedEndPole}
                  onChange={setSelectedEndPole}
                  showSearch
                  filterOption={(input, option) =>
                    option.children.toLowerCase().indexOf(input.toLowerCase()) >= 0
                  }
                >
                  {poles.map(pole => (
                    <Option key={pole.id} value={pole.id}>
                      {pole.name} ({pole.code}) - {pole.province}
                    </Option>
                  ))}
                </Select>
              </div>
            </Space>

            <Space>
              <Select
                style={{ width: 150 }}
                value={algorithm}
                onChange={setAlgorithm}
              >
                <Option value="dijkstra">Thuật toán Dijkstra</Option>
                <Option value="simple">Đường thẳng</Option>
              </Select>

              <Button 
                type="primary" 
                icon={<CompassOutlined />}
                onClick={findPath}
                loading={loading}
                disabled={!selectedStartPole || !selectedEndPole}
              >
                Tìm đường đi
              </Button>

              <Button 
                icon={<ClearOutlined />}
                onClick={clearPath}
                disabled={!pathResult}
              >
                Xóa kết quả
              </Button>
            </Space>

            {error && (
              <Alert
                message="Lỗi"
                description={error}
                type="error"
                showIcon
                closable
                onClose={() => setError(null)}
              />
            )}
          </Space>
        </Card>

        <div style={{ display: 'flex', gap: 16 }}>
          {/* Bản đồ */}
          <Card style={{ flex: 2, height: '70vh', padding: 0 }}>
            <MapContainer center={MAP_CENTER} zoom={MAP_ZOOM} style={{ height: '100%', width: '100%' }}>
              <LayersControl position="topright">
                <BaseLayer checked name="OpenStreetMap">
                  <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                </BaseLayer>
                <BaseLayer name="Google Satellite">
                  <TileLayer url="https://mt1.google.com/vt/lyrs=s&x={x}&y={y}&z={z}" />
                </BaseLayer>
              </LayersControl>

              {/* Hiển thị tất cả trụ điện */}
              {poles.map((pole, idx) => {
                // Giả sử pole có tọa độ trong properties hoặc cần fetch từ API khác
                const position = [16.0471, 108.2068]; // Tọa độ mẫu
                const isStart = pole.id === selectedStartPole;
                const isEnd = pole.id === selectedEndPole;
                
                let icon = regularPoleIcon;
                if (isStart) icon = startPoleIcon;
                if (isEnd) icon = endPoleIcon;

                return (
                  <Marker
                    key={idx}
                    position={position}
                    icon={icon}
                  >
                    <Popup>
                      <b>{pole.name}</b><br />
                      Mã: {pole.code}<br />
                      Tỉnh: {pole.province}<br />
                      Trạng thái: {pole.status}
                    </Popup>
                  </Marker>
                );
              })}

              {/* Hiển thị đường đi */}
              {pathResult && pathResult.path && (
                <Polyline
                  positions={pathResult.path.geometry.coordinates.map(([lng, lat]) => [lat, lng])}
                  color="#1890ff"
                  weight={4}
                  opacity={0.8}
                />
              )}
            </MapContainer>
          </Card>

          {/* Panel thông tin */}
          <Card style={{ flex: 1, height: '70vh', overflow: 'auto' }}>
            <h3>
              <InfoCircleOutlined style={{ marginRight: 8 }} />
              Thông tin đường đi
            </h3>

            {loading && (
              <div style={{ textAlign: 'center', padding: 20 }}>
                <Spin size="large" />
                <p>Đang tìm đường đi...</p>
              </div>
            )}

            {pathResult && (
              <div>
                <Descriptions column={1} bordered size="small">
                  <Descriptions.Item label="Trụ đầu">
                    {getPoleInfo(pathResult.start_pole.id)?.name || 'N/A'}
                  </Descriptions.Item>
                  <Descriptions.Item label="Trụ cuối">
                    {getPoleInfo(pathResult.end_pole.id)?.name || 'N/A'}
                  </Descriptions.Item>
                  <Descriptions.Item label="Thuật toán">
                    <Tag color={algorithm === 'dijkstra' ? 'blue' : 'green'}>
                      {algorithm === 'dijkstra' ? 'Dijkstra' : 'Đường thẳng'}
                    </Tag>
                  </Descriptions.Item>
                  <Descriptions.Item label="Chiều dài">
                    <strong>{pathResult.path.properties.distance_km} km</strong>
                  </Descriptions.Item>
                  <Descriptions.Item label="Loại đường đi">
                    <Tag color={pathResult.path.properties.path_type === 'network' ? 'blue' : 'green'}>
                      {pathResult.path.properties.path_type === 'network' ? 'Qua mạng lưới' : 'Trực tiếp'}
                    </Tag>
                  </Descriptions.Item>
                </Descriptions>

                {pathResult.path.properties.path_type === 'network' && (
                  <>
                    <Divider />
                    <h4>Chi tiết đường đi:</h4>
                    <p>Số trụ đi qua: <strong>{pathResult.path.properties.pole_count}</strong></p>
                    <p>Số tuyến dây: <strong>{pathResult.path.properties.line_count}</strong></p>
                    
                    <Button 
                      type="link" 
                      icon={<InfoCircleOutlined />}
                      onClick={() => setShowPathDetails(true)}
                    >
                      Xem chi tiết từng đoạn
                    </Button>
                  </>
                )}

                <Divider />
                <p style={{ fontSize: 12, color: '#666' }}>
                  {pathResult.path.properties.description}
                </p>
              </div>
            )}

            {!pathResult && !loading && (
              <div style={{ textAlign: 'center', padding: 20, color: '#666' }}>
                <EnvironmentOutlined style={{ fontSize: 48, marginBottom: 16 }} />
                <p>Chọn trụ đầu và trụ cuối để tìm đường đi</p>
              </div>
            )}
          </Card>
        </div>

        {/* Modal chi tiết đường đi */}
        <Modal
          title="Chi tiết đường đi"
          open={showPathDetails}
          onCancel={() => setShowPathDetails(false)}
          footer={null}
          width={600}
        >
          {pathResult && pathResult.path.properties.path_poles && (
            <div>
              <h4>Danh sách trụ đi qua:</h4>
              <ol>
                {pathResult.path.properties.path_poles.map((poleId, index) => {
                  const pole = getPoleInfo(poleId);
                  return (
                    <li key={index}>
                      <strong>{pole?.name || `Trụ ${poleId}`}</strong>
                      {pole && ` (${pole.code}) - ${pole.province}`}
                    </li>
                  );
                })}
              </ol>
              
              <Divider />
              
              <h4>Danh sách tuyến dây:</h4>
              <p>Số tuyến: {pathResult.path.properties.path_lines?.length || 0}</p>
              <p>ID tuyến: {pathResult.path.properties.path_lines?.join(', ') || 'N/A'}</p>
            </div>
          )}
        </Modal>
      </Content>
    </Layout>
  );
}

export default PathFindingPage; 