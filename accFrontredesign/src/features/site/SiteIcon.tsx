const paths = {
  learning: 'M12 7c-3-2-6-2-9-1v13c3-1 6-1 9 1 3-2 6-2 9-1V6c-3-1-6-1-9 1v13',
  report: 'M4 4v16h16M8 15v-4m5 4V7m5 8v-6',
  catalog: 'M4 7h16v13H4zM3 4h18v3H3zM10 11h4',
  download: 'M12 3v12m-4-4 4 4 4-4M4 16v4h16v-4',
  profile: 'M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM5 21v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2',
  roles: 'M12 4 5 7v5c0 4 3 7 7 9 4-2 7-5 7-9V7l-7-3ZM9 12l2 2 4-4',
  logout: 'M10 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h5m5-13 5 5-5 5m-7-5h12',
  accreditation: 'M13 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V10Zm0 0v7h7M8 15l2 2 4-4',
}

export function SiteIcon({ name }: { name: keyof typeof paths }) {
  return (
    <svg className="site-icon" viewBox="0 0 24 24" width="18" height="18" fill="none"
      stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={paths[name]} />
    </svg>
  )
}
