import React, { useState } from 'react';
import { Button, Drawer, Input, Select, Space } from 'antd';
import { FilterOutlined } from '@ant-design/icons';
import type { PolicyStatus, PolicyType } from '../../api/types';

interface PoliciesFiltersProps {
  mobile: boolean;
  search: string;
  status: 'ALL' | PolicyStatus;
  type: 'ALL' | PolicyType;
  startFrom: string;
  endTo: string;
  onSearchChange: (value: string) => void;
  onStatusChange: (value: 'ALL' | PolicyStatus) => void;
  onTypeChange: (value: 'ALL' | PolicyType) => void;
  onStartFromChange: (value: string) => void;
  onEndToChange: (value: string) => void;
  onReset: () => void;
}

const statusOptions: Array<{ label: string; value: 'ALL' | PolicyStatus }> = [
  { label: 'All statuses', value: 'ALL' },
  { label: 'Active', value: 'ACTIVE' },
  { label: 'Expired', value: 'EXPIRED' },
  { label: 'Cancelled', value: 'CANCELLED' },
  { label: 'Pending', value: 'PENDING' },
];

const typeOptions: Array<{ label: string; value: 'ALL' | PolicyType }> = [
  { label: 'All types', value: 'ALL' },
  { label: 'Auto', value: 'AUTO' },
  { label: 'Home', value: 'HOME' },
  { label: 'Life', value: 'LIFE' },
  { label: 'Health', value: 'HEALTH' },
  { label: 'Commercial', value: 'COMMERCIAL' },
];

const FiltersBody: React.FC<Omit<PoliciesFiltersProps, 'mobile'>> = ({
  search,
  status,
  type,
  startFrom,
  endTo,
  onSearchChange,
  onStatusChange,
  onTypeChange,
  onStartFromChange,
  onEndToChange,
  onReset,
}) => (
  <>
    <Input
      className="policies-filter-search"
      allowClear
      value={search}
      onChange={(event) => onSearchChange(event.target.value)}
      placeholder="Search policy number or holder"
    />

    <Select
      className="policies-filter-item"
      value={status}
      options={statusOptions}
      onChange={onStatusChange}
    />

    <Select
      className="policies-filter-item"
      value={type}
      options={typeOptions}
      onChange={onTypeChange}
    />

    <Input
      className="policies-filter-item"
      type="date"
      value={startFrom}
      onChange={(event) => onStartFromChange(event.target.value)}
      aria-label="Start date from"
    />

    <Input
      className="policies-filter-item"
      type="date"
      value={endTo}
      onChange={(event) => onEndToChange(event.target.value)}
      aria-label="End date to"
    />

    <Button className="policies-filter-item" onClick={onReset}>
      Reset
    </Button>
  </>
);

const PoliciesFilters: React.FC<PoliciesFiltersProps> = (props) => {
  const [open, setOpen] = useState(false);

  if (!props.mobile) {
    return (
      <div className="policies-filters-row">
        <FiltersBody {...props} />
      </div>
    );
  }

  return (
    <>
      <div className="policies-filters-mobile-head">
        <Input
          allowClear
          value={props.search}
          onChange={(event) => props.onSearchChange(event.target.value)}
          placeholder="Search policy number or holder"
          className="policies-filter-search"
        />
        <Button icon={<FilterOutlined />} onClick={() => setOpen(true)} style={{ minHeight: 44 }}>
          Filters
        </Button>
      </div>

      <Drawer
        title="Filters"
        placement="bottom"
        height="78vh"
        open={open}
        onClose={() => setOpen(false)}
        destroyOnHidden
      >
        <Space direction="vertical" size={10} style={{ width: '100%' }}>
          <FiltersBody {...props} />
          <Button type="primary" style={{ minHeight: 44 }} onClick={() => setOpen(false)}>
            Apply
          </Button>
        </Space>
      </Drawer>
    </>
  );
};

export default PoliciesFilters;
