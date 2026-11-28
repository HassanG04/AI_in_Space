import { Link } from 'react-router-dom';
import Logo from '../branding/Logo.jsx';

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="frame footer-inner">
        <Link to="/"><Logo fullName size={32} /></Link>
        <p>Independent academic project</p>
        <Link to="/methodology">Behind the Science</Link>
      </div>
    </footer>
  );
}
