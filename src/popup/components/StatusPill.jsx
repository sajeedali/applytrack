import { STATUSES, STATUS_LABEL, STATUS_COLOUR } from '../../lib/model.js';

/** Status as a coloured select — reading and changing it are the same control. */
export default function StatusPill({ value, onChange }) {
  return (
    <select
      className="field cursor-pointer appearance-none py-[3px] text-[11px] font-bold uppercase tracking-wide"
      style={{
        background: `${STATUS_COLOUR[value] || '#fff'} url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 10 6'><path d='M0 0h10L5 6z' fill='%23222'/></svg>") no-repeat right 5px center / 7px`,
        width: 'auto',
        paddingRight: '20px',
        paddingLeft: '7px',
      }}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      aria-label="Application status"
    >
      {STATUSES.map((s) => (
        <option key={s} value={s}>
          {STATUS_LABEL[s]}
        </option>
      ))}
    </select>
  );
}
