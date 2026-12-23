import { DataList } from '@chakra-ui/react';
import type { ReactNode } from 'react';

/** One label and value in a DataList (order money, buyer details...). */
export function InfoRow({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <DataList.Item>
      <DataList.ItemLabel>{label}</DataList.ItemLabel>
      <DataList.ItemValue>{children}</DataList.ItemValue>
    </DataList.Item>
  );
}
