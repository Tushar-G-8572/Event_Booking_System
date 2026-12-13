import { NavLink } from "react-router";

const navLinkClass = ({ isActive }) =>
  `text-sm font-medium rounded-md px-1 py-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
    isActive ? "text-primary font-semibold" : "text-muted hover:text-ink"
  }`;

export default function Navbar({ user, onLogout, isLoggingOut = false }) {
  return (
    <header className="border-b border-line bg-surface">
      <div className="mx-auto flex max-w-[1120px] flex-wrap items-center justify-between gap-4 px-4 py-3.5">
        <div className="flex items-center gap-6">
          <NavLink
            to="/"
            className="font-display text-lg font-bold tracking-tight text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            TicketBox
          </NavLink>
          {user ? (
            <nav aria-label="Main navigation" className="flex items-center gap-5">
              <NavLink to="/" end className={navLinkClass}>
                Events
              </NavLink>
              <NavLink to="/my-bookings" className={navLinkClass}>
                My bookings
              </NavLink>
            </nav>
          ) : null}
        </div>

        <div className="flex items-center gap-4">
          {user ? (
            <>
              <span className="text-sm font-medium text-ink">{user.name}</span>
              <button
                type="button"
                onClick={onLogout}
                disabled={isLoggingOut}
                className="rounded-lg px-2.5 py-1.5 text-sm font-medium text-muted hover:bg-page hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isLoggingOut ? "Logging out..." : "Log out"}
              </button>
            </>
          ) : (
            <NavLink
              to="/login"
              className="text-sm font-medium text-primary hover:text-primary-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              Log in
            </NavLink>
          )}
        </div>
      </div>
    </header>
  );
}
