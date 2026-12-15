import { Link } from 'react-router-dom';
import { Arrow, Roll } from '../components/ButtonParts.tsx';
import './NotFound.css';

// Branded 404: same display type as the WORK title and the shared boxed
// buttons, so a dead link still lands on-brand.
export default function NotFound() {
  return (
    <main className="page page-404">
      <title>Not found</title>
      <p className="nf-code" aria-hidden="true">
        404
      </p>
      <h1 className="nf-title">This page doesn’t exist.</h1>
      <ul className="nf-links">
        <li>
          <Link className="btn-box" to="/">
            <Roll text="Home" />
            <Arrow dir="right" />
          </Link>
        </li>
        <li>
          <Link className="btn-box" to="/projects">
            <Roll text="All work" />
            <Arrow dir="right" />
          </Link>
        </li>
      </ul>
    </main>
  );
}
