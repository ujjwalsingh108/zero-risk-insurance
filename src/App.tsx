import React from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter } from 'react-router-dom';
import { ConfigProvider } from 'antd';
import theme from './theme';
import AppRouter from './router';
import { AuthProvider } from './auth/AuthContext';
import { queryClient } from './query/client';

const App: React.FC = () => (
  <QueryClientProvider client={queryClient}>
    <ConfigProvider theme={theme}>
      <AuthProvider>
        <BrowserRouter>
          <AppRouter />
        </BrowserRouter>
      </AuthProvider>
    </ConfigProvider>
  </QueryClientProvider>
);

export default App;
