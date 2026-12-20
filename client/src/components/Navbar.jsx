import { NavLink } from 'react-router-dom';

function Navbar() {
  return (
    <nav className="navbar">
      <span className="brand">PayTrack</span>
      <NavLink to="/" end>Dashboard</NavLink>
      <NavLink to="/invoices">Invoices</NavLink>
      <NavLink to="/clients">Clients</NavLink>
    </nav>
  );
}

export default Navbar;