import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <div className="status">
      <div className="status__big">404</div>
      <div className="status__title">Page not found</div>
      <p>The page you're looking for doesn't exist.</p>
      <Link to="/rooms" className="btn">
        Go to Rooms
      </Link>
    </div>
  );
}
