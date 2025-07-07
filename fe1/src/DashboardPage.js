import React, { useEffect, useState } from 'react';
import { Layout, Card, Row, Col, Statistic, Spin, Divider, Table, Tag, Typography } from 'antd';
import { EnvironmentOutlined, ThunderboltOutlined, ClusterOutlined, PieChartOutlined, BarChartOutlined, HistoryOutlined } from '@ant-design/icons';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import api from './api';
import 'leaflet/dist/leaflet.css';

const { Content } = Layout;
const { Title } = Typography;

const COLORS = ['#52c41a', '#faad14', '#ff4d4f'];

const MAP_CENTER = [16.0471, 108.2068];
const MAP_ZOOM = 6;

L.Icon.Default.mergeOptions({
  iconRetinaUrl: require('leaflet/dist/images/marker-icon-2x.png'),
  iconUrl: require('leaflet/dist/images/marker-icon.png'),
  shadowUrl: require('leaflet/dist/images/marker-shadow.png'),
});

function DashboardPage() {
  const [loading, setLoading] = useState(true);
  const [poles, setPoles] = useState([]);
  const [lines, setLines] = useState([]);
  const [stats, setStats] = useState({});
  const [provinceStats, setProvinceStats] = useState([]);
  const [statusStats, setStatusStats] = useState([]);
  const [recentLogs, setRecentLogs] = useState([]);

  useEffect(() => {
    fetchAll();
  }, []);

  const fetchAll = async () => {
    setLoading(true);
    try {
      // Lấy tất cả trụ và tuyến
      const [poleRes, lineRes, logRes] = await Promise.all([
        api.get('/poles'),
        api.get('/lines'),
        api.get('/audit-logs', { params: { per_page: 10 } })
      ]);
      const poleList = poleRes.data.features || [];
      const lineList = lineRes.data.features || [];
      setPoles(poleList);
      setLines(lineList);
      // Thống kê trạng thái
      const statusCount = { 'hoạt động': 0, 'bảo trì': 0, 'hỏng': 0 };
      poleList.forEach(f => {
        const st = (f.properties.status || '').toLowerCase();
        if (statusCount[st] !== undefined) statusCount[st]++;
      });
      setStatusStats([
        { name: 'Hoạt động', value: statusCount['hoạt động'] },
        { name: 'Bảo trì', value: statusCount['bảo trì'] },
        { name: 'Hỏng', value: statusCount['hỏng'] },
      ]);
      // Thống kê theo tỉnh
      const provinceMap = {};
      poleList.forEach(f => {
        const p = f.properties.province || 'Khác';
        provinceMap[p] = (provinceMap[p] || 0) + 1;
      });
      const provinceArr = Object.entries(provinceMap).map(([name, value]) => ({ name, value }));
      provinceArr.sort((a, b) => b.value - a.value);
      setProvinceStats(provinceArr.slice(0, 10));
      // Tổng hợp
      setStats({
        totalPoles: poleList.length,
        totalLines: lineList.length,
        active: statusCount['hoạt động'],
        maintain: statusCount['bảo trì'],
        broken: statusCount['hỏng'],
      });
      // Nhật ký thao tác
      setRecentLogs((logRes.data.data?.data || []).map((l, i) => ({ ...l, key: l.id || i })));
    } catch (err) {
      // eslint-disable-next-line
      console.error(err);
    }
    setLoading(false);
  };

  // Table columns cho nhật ký
  const logColumns = [
    { title: 'Thời gian', dataIndex: 'created_at', key: 'created_at', render: t => t ? new Date(t).toLocaleString() : '' },
    { title: 'Hành động', dataIndex: 'action', key: 'action', render: v => <Tag color={v==='create'?'green':v==='update'?'blue':'red'}>{v}</Tag> },
    { title: 'Bảng', dataIndex: 'table_name', key: 'table_name', render: v => <Tag color="purple">{v}</Tag> },
    { title: 'ID', dataIndex: 'record_id', key: 'record_id' },
    { title: 'Người thao tác', dataIndex: 'user_name', key: 'user_name' },
    { title: 'Mô tả', dataIndex: 'description', key: 'description', ellipsis: true },
  ];

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Content style={{ padding: 24 }}>
        <Title level={2} style={{ marginBottom: 24 }}>
          <ClusterOutlined style={{ marginRight: 8 }} /> Dashboard quản lý trụ điện
        </Title>
        {loading ? <Spin size="large" style={{ margin: 100 }} /> : (
          <>
            {/* Card thống kê nhanh */}
            <Row gutter={16} style={{ marginBottom: 24 }}>
              <Col span={4}><Card><Statistic title="Tổng số trụ" value={stats.totalPoles} prefix={<EnvironmentOutlined />} /></Card></Col>
              <Col span={4}><Card><Statistic title="Hoạt động" value={stats.active} valueStyle={{ color: '#52c41a' }} /></Card></Col>
              <Col span={4}><Card><Statistic title="Bảo trì" value={stats.maintain} valueStyle={{ color: '#faad14' }} /></Card></Col>
              <Col span={4}><Card><Statistic title="Hỏng" value={stats.broken} valueStyle={{ color: '#ff4d4f' }} /></Card></Col>
              <Col span={4}><Card><Statistic title="Tổng tuyến điện" value={stats.totalLines} prefix={<ThunderboltOutlined />} /></Card></Col>
            </Row>
            {/* Biểu đồ */}
            <Row gutter={16} style={{ marginBottom: 24 }}>
              <Col span={8}>
                <Card title={<><PieChartOutlined /> Tỷ lệ trạng thái trụ</>}>
                  <ResponsiveContainer width="100%" height={220}>
                    <PieChart>
                      <Pie data={statusStats} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={70} label>
                        {statusStats.map((entry, idx) => <Cell key={idx} fill={COLORS[idx % COLORS.length]} />)}
                      </Pie>
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </Card>
              </Col>
              <Col span={16}>
                <Card title={<><BarChartOutlined /> Top 10 tỉnh có nhiều trụ nhất</>}>
                  <ResponsiveContainer width="100%" height={220}>
                    <BarChart data={provinceStats} layout="vertical" margin={{ left: 20 }}>
                      <XAxis type="number" allowDecimals={false} />
                      <YAxis dataKey="name" type="category" width={120} />
                      <Bar dataKey="value" fill="#1890ff" />
                      <Tooltip />
                    </BarChart>
                  </ResponsiveContainer>
                </Card>
              </Col>
            </Row>
            {/* Bản đồ phân bố trụ điện */}
            <Card style={{ marginBottom: 24 }} title={<><EnvironmentOutlined /> Bản đồ phân bố trụ điện</>}>
              <MapContainer center={MAP_CENTER} zoom={MAP_ZOOM} style={{ height: 400, width: '100%' }}>
                <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                {poles.map((f, idx) => {
                  let color = '#52c41a';
                  if ((f.properties.status || '').toLowerCase() === 'bảo trì') color = '#faad14';
                  if ((f.properties.status || '').toLowerCase() === 'hỏng') color = '#ff4d4f';
                  return (
                    <Marker key={idx} position={[f.geometry.coordinates[1], f.geometry.coordinates[0]]} icon={L.divIcon({
                      className: 'custom-pole',
                      html: `<div style='background:${color};width:16px;height:16px;border-radius:50%;border:2px solid #fff;box-shadow:0 0 4px #888'></div>`
                    })}>
                      <Popup>
                        <b>{f.properties.name}</b><br />
                        Mã: {f.properties.code}<br />
                        Tỉnh: {f.properties.province}<br />
                        Trạng thái: <Tag color={color}>{f.properties.status}</Tag>
                      </Popup>
                    </Marker>
                  );
                })}
              </MapContainer>
            </Card>
            {/* Nhật ký thao tác gần đây */}
            <Card title={<><HistoryOutlined /> Nhật ký thao tác gần đây</>}>
              <Table columns={logColumns} dataSource={recentLogs} size="small" pagination={false} scroll={{ x: 800 }} />
            </Card>
          </>
        )}
      </Content>
    </Layout>
  );
}

export default DashboardPage; 