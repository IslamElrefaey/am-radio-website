import { useMemo } from 'react';
import {
  getTableCompletionStats,
  type MeasurementCell,
  type MeasurementColumn,
  type MeasurementRowKind,
  type MeasurementTableSchema,
} from '../../data/measurements';

export interface MeasurementTableProps {
  table: MeasurementTableSchema;
  className?: string;
}

interface ColumnGroupRun {
  type: 'group' | 'single';
  groupLabel?: string;
  columns: MeasurementColumn[];
}

const ROW_KIND_BADGE: Partial<Record<MeasurementRowKind, string>> = {
  hand: 'HAND',
  simulation: 'QUCS-S',
  measured: 'BENCH',
  station: 'RX',
};

function groupHeaderRuns(columns: MeasurementColumn[]): ColumnGroupRun[] {
  const runs: ColumnGroupRun[] = [];

  for (const column of columns) {
    if (!column.group) {
      runs.push({ type: 'single', columns: [column] });
      continue;
    }

    const previous = runs[runs.length - 1];
    if (
      previous &&
      previous.type === 'group' &&
      previous.groupLabel === column.group
    ) {
      previous.columns.push(column);
    } else {
      runs.push({
        type: 'group',
        groupLabel: column.group,
        columns: [column],
      });
    }
  }

  return runs;
}

function renderCellValue(cell: MeasurementCell | undefined) {
  if (cell === null || cell === undefined || cell === '') {
    return (
      <span
        className="select-none font-mono text-sm text-zinc-600 tabular-nums"
        aria-label="Pending measurement"
      >
        —
      </span>
    );
  }

  return (
    <span className="font-mono text-sm font-medium text-[#FAFAFA] tabular-nums">
      {cell}
    </span>
  );
}

function formatUnit(unit?: string): string | null {
  if (!unit || unit === '—') return null;
  return unit;
}

export function MeasurementTable({
  table,
  className = '',
}: MeasurementTableProps) {
  const hasGroupedHeaders = useMemo(
    () => table.columns.some((col) => Boolean(col.group)),
    [table.columns],
  );

  const headerRuns = useMemo(
    () => (hasGroupedHeaders ? groupHeaderRuns(table.columns) : []),
    [hasGroupedHeaders, table.columns],
  );

  const groupedSubColumns = useMemo(
    () => table.columns.filter((col) => Boolean(col.group)),
    [table.columns],
  );

  const { filled, total } = useMemo(
    () => getTableCompletionStats(table),
    [table],
  );

  const statusBadge = useMemo(() => {
    if (filled === 0) {
      return {
        label: 'Awaiting final lab measurements',
        isActive: false,
      };
    }
    if (filled < total) {
      return {
        label: `${filled} / ${total} recorded`,
        isActive: true,
      };
    }
    return {
      label: `Verified · ${total}/${total}`,
      isActive: true,
    };
  }, [filled, total]);

  return (
    <section
      aria-labelledby={`${table.id}-heading`}
      className={`overflow-hidden rounded-2xl border border-white/[0.08] bg-[#09090B] ${className}`}
    >
      {/* Header metadata bar */}
      <div className="flex flex-col gap-3 border-b border-white/[0.08] px-5 py-4 sm:flex-row sm:items-start sm:justify-between sm:px-6">
        <div className="min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center rounded-lg border border-white/[0.12] bg-[#121215] px-2 py-0.5 font-mono text-xs font-semibold tracking-[0.04em] text-[#FAFAFA]">
              {table.tableNumber}
            </span>
            <span className="font-mono text-xs text-zinc-500">
              {table.sourceRef}
            </span>
          </div>

          <h3
            id={`${table.id}-heading`}
            className="font-display text-base font-semibold leading-snug text-[#FAFAFA] sm:text-lg"
          >
            {table.title}
          </h3>
        </div>

        <div className="shrink-0">
          <span
            className="inline-flex items-center gap-2 rounded-lg border border-white/[0.10] bg-[#121215] px-3 py-1 font-mono text-xs font-medium"
            style={{
              color: statusBadge.isActive ? '#FAFAFA' : '#71717A',
            }}
          >
            <span
              className="h-1.5 w-1.5 rounded-full"
              style={{
                backgroundColor: statusBadge.isActive
                  ? 'var(--accent-led)'
                  : '#52525B',
              }}
              aria-hidden="true"
            />
            <span className="tabular-nums">{statusBadge.label}</span>
          </span>
        </div>
      </div>

      {/* Horizontal-scroll safe responsive table container */}
      <div className="w-full overflow-x-auto">
        <table className="w-full min-w-[540px] border-collapse text-left">
          <thead>
            {hasGroupedHeaders ? (
              <>
                <tr className="border-b border-white/[0.08] bg-[#121215]">
                  <th
                    scope="col"
                    rowSpan={2}
                    className="border-r border-white/[0.08] px-5 py-3 align-bottom font-mono text-xs font-semibold uppercase tracking-[0.06em] text-[#A1A1AA] sm:px-6"
                  >
                    {table.rowHeaderLabel}
                  </th>

                  {headerRuns.map((run, runIndex) => {
                    if (run.type === 'single') {
                      const col = run.columns[0];
                      const unit = formatUnit(col.unit);
                      return (
                        <th
                          key={col.key}
                          scope="col"
                          rowSpan={2}
                          className="border-l border-white/[0.08] px-4 py-3 text-center align-bottom font-mono text-xs font-semibold tracking-[0.03em] text-[#E4E4E7]"
                        >
                          <span className="block">{col.label}</span>
                          {unit ? (
                            <span className="mt-0.5 block text-[11px] font-normal text-zinc-500">
                              ({unit})
                            </span>
                          ) : null}
                        </th>
                      );
                    }

                    const isFinalGroup = Boolean(
                      run.groupLabel?.toLowerCase().includes('final') ||
                        run.groupLabel?.includes('9 V'),
                    );

                    return (
                      <th
                        key={`${run.groupLabel}-${runIndex}`}
                        scope="colgroup"
                        colSpan={run.columns.length}
                        className="border-l border-white/[0.08] px-4 py-2.5 text-center font-mono text-xs font-semibold tracking-[0.04em]"
                        style={
                          isFinalGroup
                            ? {
                                backgroundColor: 'rgba(255, 255, 255, 0.03)',
                                color: '#FAFAFA',
                              }
                            : {
                                color: '#E4E4E7',
                              }
                        }
                      >
                        <span className="inline-flex items-center gap-1.5">
                          {isFinalGroup ? (
                            <span
                              className="h-1.5 w-1.5 rounded-full"
                              style={{ backgroundColor: 'var(--accent-led)' }}
                              aria-hidden="true"
                            />
                          ) : null}
                          <span>{run.groupLabel}</span>
                        </span>
                      </th>
                    );
                  })}
                </tr>

                <tr className="border-b border-white/[0.08] bg-[#0C0C0E]">
                  {groupedSubColumns.map((col) => {
                    const unit = formatUnit(col.unit);
                    const isFinalCol = Boolean(
                      col.group?.toLowerCase().includes('final') ||
                        col.group?.includes('9 V'),
                    );

                    return (
                      <th
                        key={col.key}
                        scope="col"
                        className="border-l border-white/[0.08] px-4 py-2.5 text-center font-mono text-xs font-medium text-[#A1A1AA]"
                        style={
                          isFinalCol
                            ? { backgroundColor: 'rgba(255, 255, 255, 0.02)' }
                            : undefined
                        }
                      >
                        <span className="block">{col.label}</span>
                        {unit ? (
                          <span className="mt-0.5 block text-[11px] text-zinc-500">
                            ({unit})
                          </span>
                        ) : null}
                      </th>
                    );
                  })}
                </tr>
              </>
            ) : (
              <tr className="border-b border-white/[0.08] bg-[#121215]">
                <th
                  scope="col"
                  className="border-r border-white/[0.08] px-5 py-3 font-mono text-xs font-semibold uppercase tracking-[0.06em] text-[#A1A1AA] sm:px-6"
                >
                  {table.rowHeaderLabel}
                </th>

                {table.columns.map((col) => {
                  const unit = formatUnit(col.unit);
                  return (
                    <th
                      key={col.key}
                      scope="col"
                      className="border-l border-white/[0.08] px-4 py-3 text-center font-mono text-xs font-semibold tracking-[0.03em] text-[#E4E4E7]"
                    >
                      <span className="block">{col.label}</span>
                      {unit ? (
                        <span className="mt-0.5 block text-[11px] font-normal text-zinc-500">
                          ({unit})
                        </span>
                      ) : null}
                    </th>
                  );
                })}
              </tr>
            )}
          </thead>

          <tbody className="divide-y divide-white/[0.06]">
            {table.rows.map((row) => {
              const kindBadge = ROW_KIND_BADGE[row.kind];
              const rowUnit = formatUnit(row.unit);

              return (
                <tr
                  key={row.id}
                  className="transition-colors duration-150 hover:bg-white/[0.02]"
                >
                  <th
                    scope="row"
                    className="border-r border-white/[0.08] px-5 py-3.5 align-middle font-normal sm:px-6"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-[#FAFAFA] sm:text-[13px]">
                        {row.label}
                      </span>

                      {rowUnit ? (
                        <span className="rounded-md border border-white/[0.08] bg-[#121215] px-1.5 py-0.5 font-mono text-[11px] text-zinc-400">
                          {rowUnit}
                        </span>
                      ) : null}

                      {kindBadge ? (
                        <span className="rounded-md border border-white/[0.08] bg-[#0C0C0E] px-1.5 py-0.5 font-mono text-[11px] tracking-[0.04em] text-zinc-500">
                          {kindBadge}
                        </span>
                      ) : null}
                    </div>

                    {row.condition ? (
                      <p className="mt-1 max-w-[34ch] text-xs leading-relaxed text-[#A1A1AA]">
                        {row.condition}
                      </p>
                    ) : null}
                  </th>

                  {table.columns.map((col) => {
                    const value = row.values[col.key];
                    const isFinalCol = Boolean(
                      col.group?.toLowerCase().includes('final') ||
                        col.group?.includes('9 V'),
                    );

                    return (
                      <td
                        key={col.key}
                        className="border-l border-white/[0.06] px-4 py-3.5 text-center align-middle"
                        style={
                          isFinalCol
                            ? { backgroundColor: 'rgba(255, 255, 255, 0.015)' }
                            : undefined
                        }
                      >
                        {renderCellValue(value)}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Optional trailing bench observations & static condition caption */}
      <div className="border-t border-white/[0.08] bg-black/50 px-5 py-3.5 sm:px-6">
        {table.extraFields && table.extraFields.length > 0 ? (
          <div className="mb-3 space-y-2 border-b border-white/[0.08] pb-3">
            {table.extraFields.map((field) => (
              <div
                key={field.id}
                className="flex flex-col gap-1.5 rounded-lg border border-white/[0.08] bg-[#121215] px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <span className="block text-sm font-medium text-[#FAFAFA]">
                    {field.label}
                  </span>
                  {field.unit ? (
                    <span className="font-mono text-xs text-zinc-500">
                      Unit: {field.unit}
                    </span>
                  ) : null}
                </div>
                <div className="shrink-0 sm:pl-4">
                  {renderCellValue(field.value)}
                </div>
              </div>
            ))}
          </div>
        ) : null}

        <p className="text-xs leading-relaxed text-[#A1A1AA]">
          <span className="font-mono text-xs font-semibold uppercase tracking-[0.05em] text-[#FAFAFA]">
            Bench Condition:{' '}
          </span>
          {table.testCondition}
        </p>
      </div>
    </section>
  );
}

export default MeasurementTable;
