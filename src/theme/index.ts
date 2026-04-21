import type { ThemeConfig } from 'antd';

const theme: ThemeConfig = {
  token: {
    colorPrimary:        '#2563EB',
    colorSuccess:        '#059669',
    colorWarning:        '#D97706',
    colorError:          '#DC2626',
    colorInfo:           '#0EA5E9',
    colorBgLayout:       '#F1F5F9',
    colorBgContainer:    '#FFFFFF',
    colorBorder:         '#E2E8F0',
    colorTextBase:       '#0F172A',
    colorTextSecondary:  '#64748B',
    fontFamily:          "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
    fontSize:            14,
    borderRadius:        8,
    borderRadiusLG:      12,
    borderRadiusSM:      6,
    lineHeight:          1.6,
    controlHeight:       38,
    boxShadow:           '0 1px 3px rgba(0,0,0,0.10), 0 1px 2px rgba(0,0,0,0.06)',
    boxShadowSecondary:  '0 4px 6px -1px rgba(0,0,0,0.10), 0 2px 4px -1px rgba(0,0,0,0.06)',
  },
  components: {
    Button: {
      borderRadius:    8,
      controlHeight:   38,
      fontWeight:      600,
      primaryShadow:   '0 1px 2px rgba(37,99,235,0.3)',
    },
    Input: {
      borderRadius:    8,
      controlHeight:   38,
      paddingInline:   12,
    },
    Select: {
      borderRadius:    8,
      controlHeight:   38,
    },
    DatePicker: {
      borderRadius:    8,
      controlHeight:   38,
    },
    Card: {
      borderRadius:    14,
      boxShadow:       '0 1px 3px rgba(0,0,0,0.08)',
      paddingLG:       24,
    },
    Table: {
      borderRadius:    14,
      headerBg:        '#F8FAFC',
      headerColor:     '#64748B',
      rowHoverBg:      '#EFF6FF',
    },
    Modal: {
      borderRadius:    20,
    },
    Steps: {
      colorPrimary:    '#2563EB',
    },
    Tabs: {
      inkBarColor:     '#2563EB',
      itemSelectedColor: '#2563EB',
    },
    Tag: {
      borderRadius:    99,
    },
    Badge: {
      colorPrimary:    '#2563EB',
    },
    Progress: {
      colorInfo:       '#2563EB',
    },
  },
};

export default theme;
