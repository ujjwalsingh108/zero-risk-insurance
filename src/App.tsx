import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { ConfigProvider } from 'antd';
import theme from './theme';
import AppRouter from './router';

const App: React.FC = () => (
  <ConfigProvider theme={theme}>
    <BrowserRouter>
      <AppRouter />
    </BrowserRouter>
  </ConfigProvider>
);

export default App;
