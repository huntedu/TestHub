// src/components/common/Breadcrumbs.tsx
type Crumb = { label: string; to?: string };

export function Breadcrumbs({ items }: { items: Crumb[] }) {
  const lastIndex = items.length - 1;

  return (
    <nav 
      aria-label='breadcrumb' 
      className='text-[14px] text-gray-600'
      style={{ 
        all: 'unset',
        display: 'block',
        fontSize: '14px',
        color: '#727272'
      }}
    >
      <ol 
        style={{ 
          all: 'unset',
          display: 'flex',
          alignItems: 'center',
          margin: 0,
          padding: 0,
          listStyle: 'none'
        }}
      >
        {items.map((c, i) => (
          <li 
            key={c.label}
            style={{
              all: 'unset',
              display: 'flex',
              alignItems: 'center',
              margin: 0,
              padding: 0
            }}
          >
            {i === lastIndex ? (
              <span style={{ all: 'unset' }}>
                {c.label}
              </span>
            ) : c.to ? (
              <a 
                href={c.to} 
                className='hover:text-gray-900 hover:underline transition-colors'
                style={{ 
                  all: 'unset',
                  cursor: 'pointer',
                  color: '#727272'
                }}
              >
                {c.label}
              </a>
            ) : (
              <span style={{ all: 'unset' }}>
                {c.label}
              </span>
            )}

            {i < lastIndex && (
              <span style={{ 
                margin: '0 0.5rem',
                color: '#727272',
                userSelect: 'none'
              }}>
                /
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}