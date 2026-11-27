import {
  CONDITIONS,
  GRAPHICS_TYPES,
  LAPTOP_BRANDS,
  LaptopSpecInput,
  PROCESSOR_BRANDS,
  PROCESSOR_SERIES,
  RAM_OPTIONS,
  STORAGE_CAPACITIES,
  STORAGE_TYPES,
  ValidationErrors,
} from '../../shared/types';

interface LaptopSpecFormFieldsProps {
  idPrefix: string;
  value: LaptopSpecInput;
  onChange: (next: LaptopSpecInput) => void;
  errors?: ValidationErrors;
  ageUnit?: 'years' | 'months';
  onAgeUnitChange?: (unit: 'years' | 'months') => void;
  showOptionalFields?: boolean;
  hideAgeField?: boolean;
}

const inputBaseClass =
  'w-full rounded-xl border border-[#24324B] bg-[#080D19] px-3.5 py-2.5 text-sm text-[#F8FAFC] focus:border-[#38BDF8] focus:outline-none focus:ring-2 focus:ring-[#38BDF8]/30 transition-colors';

export function LaptopSpecFormFields({
  idPrefix,
  value,
  onChange,
  errors = {},
  ageUnit = 'years',
  onAgeUnitChange,
  showOptionalFields = false,
  hideAgeField = false,
}: LaptopSpecFormFieldsProps) {
  const handleProcessorBrandChange = (newProcBrand: string) => {
    let nextSeries = value.processorSeries;
    if (newProcBrand === 'Apple') {
      nextSeries = 'Apple M-series';
    } else if (newProcBrand === 'Intel' && !nextSeries.startsWith('Core')) {
      nextSeries = 'Core i5';
    } else if (newProcBrand === 'AMD' && !nextSeries.startsWith('Ryzen')) {
      nextSeries = 'Ryzen 5';
    }
    onChange({
      ...value,
      processorBrand: newProcBrand,
      processorSeries: nextSeries,
    });
  };

  const ageDisplayValue =
    ageUnit === 'months' ? Math.round(value.ageYears * 12) : value.ageYears;

  const handleAgeInput = (raw: string) => {
    if (raw === '') {
      onChange({ ...value, ageYears: Number.NaN });
      return;
    }
    const parsed = Number(raw);
    if (Number.isNaN(parsed)) return;
    const years = ageUnit === 'months' ? Number((parsed / 12).toFixed(2)) : parsed;
    onChange({ ...value, ageYears: years });
  };

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      {/* 1. Laptop Brand */}
      <div>
        <label
          htmlFor={`${idPrefix}-brand`}
          className="mb-1.5 block text-xs font-medium text-[#94A3B8]"
        >
          Laptop Brand
        </label>
        <select
          id={`${idPrefix}-brand`}
          value={value.brand}
          onChange={(e) => onChange({ ...value, brand: e.target.value })}
          className={inputBaseClass}
        >
          {LAPTOP_BRANDS.map((brand) => (
            <option key={brand} value={brand}>
              {brand}
            </option>
          ))}
        </select>
        {errors.brand && <p className="mt-1 text-xs text-rose-400">{errors.brand}</p>}
      </div>

      {/* 2. Laptop Age */}
      {!hideAgeField && (
        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <label
              htmlFor={`${idPrefix}-age`}
              className="text-xs font-medium text-[#94A3B8]"
            >
              Laptop Age ({ageUnit === 'years' ? 'Years' : 'Months'})
            </label>
            {onAgeUnitChange && (
              <div className="inline-flex rounded-lg border border-[#24324B] bg-[#080D19] p-0.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => onAgeUnitChange('years')}
                  className={`rounded-md px-2 py-0.5 font-medium transition-colors ${
                    ageUnit === 'years'
                      ? 'bg-[#121B2D] text-[#38BDF8]'
                      : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                  }`}
                >
                  Years
                </button>
                <button
                  type="button"
                  onClick={() => onAgeUnitChange('months')}
                  className={`rounded-md px-2 py-0.5 font-medium transition-colors ${
                    ageUnit === 'months'
                      ? 'bg-[#121B2D] text-[#38BDF8]'
                      : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                  }`}
                >
                  Months
                </button>
              </div>
            )}
          </div>
          <input
            id={`${idPrefix}-age`}
            type="number"
            step={ageUnit === 'years' ? '0.5' : '1'}
            value={Number.isNaN(ageDisplayValue) ? '' : ageDisplayValue}
            onChange={(e) => handleAgeInput(e.target.value)}
            placeholder={ageUnit === 'years' ? 'e.g. 3' : 'e.g. 36'}
            className={`${inputBaseClass} font-mono-tabular`}
          />
          {errors.ageYears && <p className="mt-1 text-xs text-rose-400">{errors.ageYears}</p>}
        </div>
      )}

      {/* 3. Processor Brand */}
      <div>
        <label
          htmlFor={`${idPrefix}-proc-brand`}
          className="mb-1.5 block text-xs font-medium text-[#94A3B8]"
        >
          Processor Brand
        </label>
        <select
          id={`${idPrefix}-proc-brand`}
          value={value.processorBrand}
          onChange={(e) => handleProcessorBrandChange(e.target.value)}
          className={inputBaseClass}
        >
          {PROCESSOR_BRANDS.map((pb) => (
            <option key={pb} value={pb}>
              {pb}
            </option>
          ))}
        </select>
        {errors.processorBrand && (
          <p className="mt-1 text-xs text-rose-400">{errors.processorBrand}</p>
        )}
      </div>

      {/* 4. Processor Series */}
      <div>
        <label
          htmlFor={`${idPrefix}-proc-series`}
          className="mb-1.5 block text-xs font-medium text-[#94A3B8]"
        >
          Processor Series
        </label>
        <select
          id={`${idPrefix}-proc-series`}
          value={value.processorSeries}
          onChange={(e) => onChange({ ...value, processorSeries: e.target.value })}
          className={inputBaseClass}
        >
          {PROCESSOR_SERIES.map((ps) => (
            <option key={ps} value={ps}>
              {ps}
            </option>
          ))}
        </select>
        {errors.processorSeries && (
          <p className="mt-1 text-xs text-rose-400">{errors.processorSeries}</p>
        )}
      </div>

      {/* 5. RAM */}
      <div>
        <label
          htmlFor={`${idPrefix}-ram`}
          className="mb-1.5 block text-xs font-medium text-[#94A3B8]"
        >
          RAM Capacity
        </label>
        <select
          id={`${idPrefix}-ram`}
          value={value.ramGb}
          onChange={(e) => onChange({ ...value, ramGb: Number(e.target.value) })}
          className={inputBaseClass}
        >
          {RAM_OPTIONS.map((ram) => (
            <option key={ram} value={ram}>
              {ram}GB
            </option>
          ))}
        </select>
        {errors.ramGb && <p className="mt-1 text-xs text-rose-400">{errors.ramGb}</p>}
      </div>

      {/* 6. Storage Type */}
      <div>
        <label
          htmlFor={`${idPrefix}-storage-type`}
          className="mb-1.5 block text-xs font-medium text-[#94A3B8]"
        >
          Storage Type
        </label>
        <select
          id={`${idPrefix}-storage-type`}
          value={value.storageType}
          onChange={(e) => onChange({ ...value, storageType: e.target.value })}
          className={inputBaseClass}
        >
          {STORAGE_TYPES.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>
        {errors.storageType && (
          <p className="mt-1 text-xs text-rose-400">{errors.storageType}</p>
        )}
      </div>

      {/* 7. Storage Capacity */}
      <div>
        <label
          htmlFor={`${idPrefix}-storage-gb`}
          className="mb-1.5 block text-xs font-medium text-[#94A3B8]"
        >
          Storage Capacity
        </label>
        <select
          id={`${idPrefix}-storage-gb`}
          value={value.storageGb}
          onChange={(e) => onChange({ ...value, storageGb: Number(e.target.value) })}
          className={inputBaseClass}
        >
          {STORAGE_CAPACITIES.map((cap) => (
            <option key={cap.gb} value={cap.gb}>
              {cap.label}
            </option>
          ))}
        </select>
        {errors.storageGb && <p className="mt-1 text-xs text-rose-400">{errors.storageGb}</p>}
      </div>

      {/* 8. Graphics */}
      <div>
        <label
          htmlFor={`${idPrefix}-graphics`}
          className="mb-1.5 block text-xs font-medium text-[#94A3B8]"
        >
          Graphics
        </label>
        <select
          id={`${idPrefix}-graphics`}
          value={value.graphicsType}
          onChange={(e) => onChange({ ...value, graphicsType: e.target.value })}
          className={inputBaseClass}
        >
          {GRAPHICS_TYPES.map((gpu) => (
            <option key={gpu} value={gpu}>
              {gpu}
            </option>
          ))}
        </select>
        {errors.graphicsType && (
          <p className="mt-1 text-xs text-rose-400">{errors.graphicsType}</p>
        )}
      </div>

      {/* 9. Physical Condition */}
      <div className={hideAgeField ? '' : 'sm:col-span-2'}>
        <label
          htmlFor={`${idPrefix}-condition`}
          className="mb-1.5 block text-xs font-medium text-[#94A3B8]"
        >
          Physical Condition
        </label>
        <select
          id={`${idPrefix}-condition`}
          value={value.condition}
          onChange={(e) => onChange({ ...value, condition: e.target.value })}
          className={inputBaseClass}
        >
          {CONDITIONS.map((cond) => (
            <option key={cond} value={cond}>
              {cond}
            </option>
          ))}
        </select>
        {errors.condition && <p className="mt-1 text-xs text-rose-400">{errors.condition}</p>}
      </div>

      {/* Optional Contextual Fields (10 & 11) */}
      {showOptionalFields && (
        <>
          <div>
            <label
              htmlFor={`${idPrefix}-battery`}
              className="mb-1.5 block text-xs font-medium text-[#94A3B8]"
            >
              Battery Health % (Optional note)
            </label>
            <input
              id={`${idPrefix}-battery`}
              type="number"
              min={1}
              max={100}
              value={value.batteryHealthPct ?? ''}
              onChange={(e) =>
                onChange({
                  ...value,
                  batteryHealthPct: e.target.value === '' ? null : Number(e.target.value),
                })
              }
              placeholder="e.g. 85"
              className={`${inputBaseClass} font-mono-tabular`}
            />
            {errors.batteryHealthPct && (
              <p className="mt-1 text-xs text-rose-400">{errors.batteryHealthPct}</p>
            )}
          </div>

          <div>
            <label
              htmlFor={`${idPrefix}-warranty`}
              className="mb-1.5 block text-xs font-medium text-[#94A3B8]"
            >
              Remaining Warranty Months (Optional note)
            </label>
            <input
              id={`${idPrefix}-warranty`}
              type="number"
              min={0}
              max={60}
              value={value.warrantyMonths ?? ''}
              onChange={(e) =>
                onChange({
                  ...value,
                  warrantyMonths: e.target.value === '' ? null : Number(e.target.value),
                })
              }
              placeholder="e.g. 6"
              className={`${inputBaseClass} font-mono-tabular`}
            />
            {errors.warrantyMonths && (
              <p className="mt-1 text-xs text-rose-400">{errors.warrantyMonths}</p>
            )}
          </div>
        </>
      )}
    </div>
  );
}
