import { Link, NavLink, Route, Routes } from "react-router-dom";
import ComplaintListPage from "./pages/ComplaintListPage.jsx";
import ComplaintDetailPage from "./pages/ComplaintDetailPage.jsx";
import ComplaintAddPage from "./pages/ComplaintAddPage.jsx";
import ComplaintEditPage from "./pages/ComplaintEditPage.jsx";
import NotFoundPage from "./pages/NotFoundPage.jsx";

export default function App() {
  return (
    <>
      <a className="skip-link" href="#main">Skip to main content</a>
      <header className="site-header">
        <div className="container bar">
          <Link to="/" className="brand">Barangay Helpdesk</Link>
          <nav aria-label="Main">
            <NavLink to="/" end>Complaints</NavLink>
            <NavLink to="/complaints/new">Add complaint</NavLink>
          </nav>
        </div>
      </header>

      <main id="main" className="container">
        <Routes>
          <Route path="/" element={<ComplaintListPage />} />
          <Route path="/complaints/new" element={<ComplaintAddPage />} />
          <Route path="/complaints/:id" element={<ComplaintDetailPage />} />
          <Route path="/complaints/:id/edit" element={<ComplaintEditPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>

      <footer className="site-footer">
        <div className="container">Barangay Helpdesk · Complaint management</div>
      </footer>
    </>
  );
}
