// src/components/common/ListTable.tsx
import type { ReactNode } from "react";
import clsx from "clsx";

export type ListTableColumn<T> = {
  id: string;
  header: ReactNode;
  className?: string;
  render: (row: T, index: number) => ReactNode;
};

export type ListTableProps<T> = {
  data: T[];
  columns: Array<ListTableColumn<T>>;
  rowKey: (row: T, index: number) => string | number;
  className?: string;
};

/** 공용 리스트 테이블 */
export default function ListTable<T>({
  data,
  columns,
  rowKey,
  className,
}: ListTableProps<T>) {
  return (
    <section className={clsx("overflow-hidden rounded-[5px] border border-gray-300", className)}>
      <table className="w-full border-collapse">
        <thead className="bg-gray-200">
          <tr className="text-body text-gray-700">
            {columns.map((col) => (
              <th
                key={col.id}
                className={clsx("px-[16px] py-[12px] text-left text-body text-gray-700", col.className)}
              >
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row, i) => (
            <tr
              key={rowKey(row, i)}
              className={clsx("bg-white", i !== data.length - 1 && "border-b border-gray-300")}
            >
              {columns.map((col) => (
                <td key={col.id} className={clsx("px-[16px] py-[12px] text-body text-gray-900", col.className)}>
                  {col.render(row, i)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
