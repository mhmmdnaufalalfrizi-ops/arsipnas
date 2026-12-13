/** Logo ARSIPNAS: lembar dokumen dengan lipatan emas dan garis administrasi di dalam bidang navy. */
export function LogoMark({ size = 36 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <rect width="48" height="48" rx="11" fill="#17283D" />
      <path d="M14 10h14l8 8v20a2 2 0 0 1-2 2H14a2 2 0 0 1-2-2V12a2 2 0 0 1 2-2z" fill="#233D59" stroke="#C5A46D" strokeWidth="1.6" />
      <path d="M28 10v8h8" fill="none" stroke="#C5A46D" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M17 25h14M17 30h14M17 35h8" stroke="#F3F5F7" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function Logo({ light = false }: { light?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <LogoMark />
      <div className="leading-tight">
        <div className={`text-lg font-extrabold tracking-wide ${light ? 'text-white' : 'text-navy'}`}>ARSIPNAS</div>
        <div className={`text-[10px] font-medium uppercase tracking-[0.18em] ${light ? 'text-gold' : 'text-sec-blue'}`}>
          PT. MNA Cipta Persada
        </div>
      </div>
    </div>
  );
}
