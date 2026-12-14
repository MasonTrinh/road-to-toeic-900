'use client';

import { Skeleton } from '@/shared/ui/atoms/Skeleton';
import { LoadingBlock } from '@/shared/ui/molecules/LoadingBlock';

// Bề rộng từng cột: sao, số, từ, UK, US, nghĩa, trạng thái, nút loa.
const CELLS = [[44, 44], [16, 14], [110, 34], [90, 14], [90, 14], [150, 16], [68, 24], [44, 44]];

/** Khung chờ của bảng từ: cùng thẻ bảng nên màn hẹp tự xếp như bảng thật. */
export function VocabTableSkeleton({ rows }) {
  return (
    <LoadingBlock label="Loading words">
      <div className="table-wrap vocab-table">
        <table>
          <tbody>
            {Array.from({ length: rows }, (_, row) => (
              <tr key={row}>
                {CELLS.map(([width, height], cell) => <td key={cell}><Skeleton width={width} height={height} radius={8} /></td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </LoadingBlock>
  );
}
