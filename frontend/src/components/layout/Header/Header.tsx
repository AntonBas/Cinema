import React, { useState, useEffect, useRef } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { Menu, X } from "lucide-react";
import { buildLoginPath } from "@/utils/authRedirect";
import styles from "./Header.module.css";

interface NavLink {
  name: string;
  path: string;
  section?: string;
}

const LINKS: NavLink[] = [
  { name: "Home", path: "/" },
  { name: "Movies", path: "/movies/current", section: "/movies" },
  { name: "Schedule", path: "/schedule" },
];

export const Header: React.FC = () => {
  const {
    user,
    isAuthenticated,
    isAdmin,
    isCashier,
    isContentManager,
    logout,
  } = useAuth();
  const location = useLocation();
  const loginPath = buildLoginPath(location.pathname + location.search);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const dropdownRef = useRef<HTMLLIElement>(null);
  const mobileMenuRef = useRef<HTMLDivElement>(null);

  const isActiveLink = (path: string) => location.pathname === path;
  const isActiveNavLink = (link: NavLink) =>
    link.section
      ? location.pathname.startsWith(link.section)
      : isActiveLink(link.path);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsDropdownOpen(false);
      }
      if (
        mobileMenuRef.current &&
        !mobileMenuRef.current.contains(event.target as Node) &&
        !(event.target as Element).closest(`.${styles.mobileMenuBtn}`)
      ) {
        setIsMobileMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLogout = () => {
    logout();
    setIsDropdownOpen(false);
    setIsMobileMenuOpen(false);
  };

  const closeMobileMenu = () => setIsMobileMenuOpen(false);

  const hasAdminAccess = isAdmin || isCashier || isContentManager;
  const adminPanelPath = isCashier ? "/admin/users" : "/admin/movies";

  return (
    <header className={styles.headerMain}>
      <nav className={styles.headerNavbar}>
        <div className={styles.logo}>
          <Link to="/" onClick={closeMobileMenu}>
            Bas Cinema
          </Link>
        </div>

        <ul className={styles.navLinks}>
          {LINKS.map((link) => (
            <li key={link.name}>
              <Link
                to={link.path}
                className={isActiveNavLink(link) ? styles.active : ""}
                onClick={() => setIsDropdownOpen(false)}
              >
                {link.name}
              </Link>
            </li>
          ))}

          {isAuthenticated && (
            <li>
              <Link
                to="/account/tickets"
                className={
                  isActiveLink("/account/tickets") ? styles.active : ""
                }
                onClick={() => setIsDropdownOpen(false)}
              >
                My Tickets
              </Link>
            </li>
          )}

          {isAuthenticated ? (
            <li className={styles.dropdown} ref={dropdownRef}>
              <button
                className={styles.dropdownBtn}
                onClick={() => setIsDropdownOpen(!isDropdownOpen)}
              >
                <span className={styles.userName}>
                  {user?.firstName || "User"}
                </span>
                <span
                  className={`${styles.dropdownArrow} ${isDropdownOpen ? styles.open : ""}`}
                >
                  ▼
                </span>
              </button>
              {isDropdownOpen && (
                <ul className={styles.dropdownMenu}>
                  <li className={styles.userInfoItem}>
                    <div className={styles.userInfo}>
                      <strong>
                        {user?.firstName} {user?.lastName}
                      </strong>
                      <span className={styles.userEmail}>{user?.email}</span>
                    </div>
                  </li>
                  <li className={styles.dropdownDivider} />
                  <li>
                    <Link
                      to="/account"
                      onClick={() => setIsDropdownOpen(false)}
                    >
                      Profile
                    </Link>
                  </li>
                  {hasAdminAccess && (
                    <li>
                      <Link
                        to={adminPanelPath}
                        onClick={() => setIsDropdownOpen(false)}
                      >
                        Admin Panel
                      </Link>
                    </li>
                  )}
                  <li className={styles.dropdownDivider} />
                  <li>
                    <button onClick={handleLogout} className={styles.logoutBtn}>
                      Logout
                    </button>
                  </li>
                </ul>
              )}
            </li>
          ) : (
            <li>
              <Link
                to={loginPath}
                className={isActiveLink("/login") ? styles.active : ""}
              >
                Login
              </Link>
            </li>
          )}
        </ul>

        <button
          className={styles.mobileMenuBtn}
          aria-label={isMobileMenuOpen ? "Close menu" : "Open menu"}
          aria-expanded={isMobileMenuOpen}
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
        >
          {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>

        <div
          ref={mobileMenuRef}
          className={`${styles.mobileMenu} ${isMobileMenuOpen ? styles.open : ""}`}
        >
          <div className={styles.mobileMenuContent}>
            {LINKS.map((link) => (
              <Link
                key={link.name}
                to={link.path}
                className={isActiveNavLink(link) ? styles.active : ""}
                onClick={closeMobileMenu}
              >
                {link.name}
              </Link>
            ))}

            {isAuthenticated ? (
              <div className={styles.mobileAccountSection}>
                <div className={styles.mobileUserInfo}>
                  <div>
                    <strong>
                      {user?.firstName} {user?.lastName}
                    </strong>
                    <span className={styles.userEmail}>{user?.email}</span>
                  </div>
                </div>
                <Link to="/account" onClick={closeMobileMenu}>
                  Profile
                </Link>
                <Link to="/account/tickets" onClick={closeMobileMenu}>
                  My Tickets
                </Link>
                {hasAdminAccess && (
                  <Link to={adminPanelPath} onClick={closeMobileMenu}>
                    Admin Panel
                  </Link>
                )}
                <button
                  onClick={handleLogout}
                  className={styles.mobileLogoutBtn}
                >
                  Logout
                </button>
              </div>
            ) : (
              <Link
                to={loginPath}
                className={isActiveLink("/login") ? styles.active : ""}
                onClick={closeMobileMenu}
              >
                Login
              </Link>
            )}
          </div>
        </div>
      </nav>
    </header>
  );
};
