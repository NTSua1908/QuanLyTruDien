import axios from 'axios';
import { toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

const api = axios.create({
  baseURL: 'http://localhost:8000/api',
});

api.interceptors.request.use(config => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers['Authorization'] = 'Bearer ' + token;
  }
  return config;
});

api.interceptors.response.use(
  response => response,
  error => {
    const status = error.response?.status;
    let msg = error.response?.data?.message || error.message || 'Lỗi không xác định';
    let title = 'Lỗi API';
    if (status === 401) {
      title = 'Xác thực tài khoản thất bại vui lòng đăng nhập lại';
      msg = 'Bạn cần đăng nhập lại.';
    } else if (status === 403) {
      title = 'Không có quyền truy cập';
      msg = 'Bạn không có quyền thực hiện thao tác này.';
    } else if (status === 404) {
      title = 'Không tìm thấy dữ liệu';
      msg = 'Tài nguyên không tồn tại hoặc đã bị xóa.';
    } else if (status >= 500) {
      title = 'Lỗi máy chủ';
      msg = 'Có lỗi phía server, vui lòng thử lại sau.';
    }
    toast.error(`${title}: ${msg}`, { autoClose: 3000 });
    return Promise.reject(error);
  }
);

export default api; 