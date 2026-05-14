import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { ConfigProvider } from 'antd';
import theme from './theme';
import AppRouter from './router';
import { AuthProvider } from './auth/AuthContext';

const App: React.FC = () => (
  <ConfigProvider theme={theme}>
    <AuthProvider>
      <BrowserRouter>
        <AppRouter />
      </BrowserRouter>
    </AuthProvider>
  </ConfigProvider>
);

export default App;
