import { useMeta } from '../../api/hooks';

export function Footer() {
  const { data } = useMeta();
  return (
    <footer className="page-footer">
      <p>© 2025 Lotto Bot</p>
      {data && (
        <p>
          버전{' '}
          <a href="#section-updates" title={`${data.date} - ${data.msg}`}>
            {data.version}
          </a>
        </p>
      )}
    </footer>
  );
}
