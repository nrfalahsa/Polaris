"use client";

import { Link, useRouter } from "@/i18n/routing";
import Image from "next/image";
import {
  Search,
  Moon,
  Sun,
  CheckSquare,
  Calendar,
  PlusCircle,
  LogOut,
  Sparkles,
  Settings,
  Menu,
  X,
  Star,
  HelpCircle,
  Info,
  GitBranch,
  LogIn,
  Globe,
} from "lucide-react";
import { useTheme } from "next-themes";
import Pomodoro from "./Pomodoro";
import { useEffect, useState } from "react";
import styles from "./Navbar.module.css";
import { signOut } from "next-auth/react";
import type { MateriMeta } from "@/lib/content-types";
import SearchOverlay from "./SearchOverlay";
import { useTranslations } from "next-intl";
import LanguageSwitcher from "./LanguageSwitcher";

export default function Navbar({
  isLoggedIn = false,
  searchMateris = [],
}: {
  isLoggedIn?: boolean;
  searchMateris?: MateriMeta[];
}) {
  const t = useTranslations("nav");
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const router = useRouter();

  const toggleMobileMenu = () => setIsMobileMenuOpen(!isMobileMenuOpen);
  const closeMobileMenu = () => setIsMobileMenuOpen(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true);

    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        if (isLoggedIn) {
          setIsSearchOpen(true);
          setIsMobileMenuOpen(false);
        } else {
          router.push("/search");
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isLoggedIn, router]);

  const handleThemeToggle = () => {
    setIsAnimating(true);
    setTheme(theme === "dark" ? "light" : "dark");
    setTimeout(() => setIsAnimating(false), 400);
  };

  return (
    <nav className={styles.navbar} id="main-nav">
      <div className={styles.navInner}>
        <Link href={isLoggedIn ? "/dashboard" : "/"} className={styles.logoLink}>
          <span className={styles.logoIcon}>
            <Image
              src="/logo_polaris.png"
              alt="Polaris"
              width={32}
              height={32}
            />
          </span>
          <span className={styles.logoText}>
            Pola<span className={styles.logoAccent}>ris</span>
          </span>
        </Link>

        {/* Mobile Toggle Button */}
        <button 
          className={styles.mobileMenuBtn} 
          onClick={toggleMobileMenu}
          aria-label="Toggle mobile menu"
        >
          {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>

        <div className={`${styles.navActions} ${isMobileMenuOpen ? styles.mobileOpen : ""}`}>
          {isLoggedIn ? (
            <>
              <button
                type="button"
                className={styles.searchButton}
                id="nav-search"
                onClick={() => {
                  closeMobileMenu();
                  setIsSearchOpen(true);
                }}
              >
                <Search size={16} />
                <span className={styles.searchButtonLabel}>{t("search")}</span>
                <span className={styles.searchShortcut}>Ctrl K</span>
              </button>

              <Link href="/schedule" className={styles.docsLink} onClick={closeMobileMenu}>
                <Calendar size={16} />
                <span>{t("schedule")}</span>
              </Link>

              <Link href="/tasks" className={styles.docsLink} onClick={closeMobileMenu}>
                <CheckSquare size={16} />
                <span>{t("tasks")}</span>
              </Link>

              <Link href="/docs" className={styles.docsLink} onClick={closeMobileMenu}>
                <Sparkles size={16} />
                <span>{t("aiGuide")}</span>
              </Link>

              <Link href="/editor" className={styles.docsLink} onClick={closeMobileMenu}>
                <PlusCircle size={16} />
                <span>{t("createMaterial")}</span>
              </Link>
            </>
          ) : (
            <div className={styles.navLinksLoggedOut}>
              <Link href="/#fitur" className={styles.docsLink} onClick={closeMobileMenu}>
                <Star size={16} />
                <span>{t("features")}</span>
              </Link>
              <Link href="/#faq" className={styles.docsLink} onClick={closeMobileMenu}>
                <HelpCircle size={16} />
                <span>{t("faq")}</span>
              </Link>
              <Link href="/about" className={styles.docsLink} onClick={closeMobileMenu}>
                <Info size={16} />
                <span>{t("about")}</span>
              </Link>
              <a href="https://github.com/nrfalahsa/Polaris" target="_blank" rel="noopener noreferrer" className={styles.docsLink} onClick={closeMobileMenu}>
                <GitBranch size={16} />
                <span>{t("github")}</span>
              </a>
              <Link href="/login" className={styles.docsLink} style={{ fontWeight: 600 }} onClick={closeMobileMenu}>
                <LogIn size={16} />
                <span>{t("login")}</span>
              </Link>
            </div>
          )}

          <div className={styles.divider}></div>

          <div className={styles.navBottomActions}>
            {!isLoggedIn ? (
              <>
                <LanguageSwitcher />
                {mounted && (
                  <button
                    className={`${styles.themeToggle} ${styles.themeBtn} ${isAnimating ? styles.spinning : ""}`}
                    onClick={handleThemeToggle}
                    aria-label="Toggle dark mode"
                  >
                    {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
                  </button>
                )}
              </>
            ) : (
              <>
                <Pomodoro />
                <div className={styles.settingsDropdownContainer}>
                  <button 
                    onClick={() => setIsSettingsOpen(!isSettingsOpen)}
                    className={`${styles.themeToggle} ${isSettingsOpen ? styles.spinning : ""}`}
                    aria-label="Settings"
                  >
                    <Settings size={18} />
                  </button>

                  {isSettingsOpen && (
                    <>
                      <div className={styles.dropdownOverlay} onClick={() => setIsSettingsOpen(false)} />
                      <div className={styles.settingsDropdownMenu}>
                        <Link 
                          href="/settings"
                          className={styles.dropdownItem}
                          onClick={() => {
                            closeMobileMenu();
                            setIsSettingsOpen(false);
                          }}
                        >
                          <Settings size={16} />
                          <span>{t("settings")}</span>
                        </Link>
                        
                        {mounted && (
                          <button 
                            className={styles.dropdownItem}
                            onClick={() => {
                              handleThemeToggle();
                            }}
                          >
                            {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
                            <span>{theme === "dark" ? "Light Mode" : "Dark Mode"}</span>
                          </button>
                        )}
                        
                        <div 
                          className={styles.dropdownItem} 
                          style={{ cursor: "default", justifyContent: "space-between" }}
                        >
                          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                            <Globe size={16} />
                            <span>{t("language", { fallback: "Bahasa" })}</span>
                          </div>
                          <LanguageSwitcher />
                        </div>

                        <div className={styles.dropdownDivider} />

                        <button 
                          onClick={() => {
                            closeMobileMenu();
                            setIsSettingsOpen(false);
                            setShowLogoutModal(true);
                          }}
                          className={`${styles.dropdownItem} ${styles.dropdownLogout}`}
                        >
                          <LogOut size={16} />
                          <span>{t("logout")}</span>
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {showLogoutModal && (
        <div className={styles.modalOverlay} onClick={() => setShowLogoutModal(false)}>
          <div className={styles.modalContent} onClick={e => e.stopPropagation()}>
            <h3 className={styles.modalTitle}>{t("logoutTitle")}</h3>
            <p className={styles.modalDesc}>
              {t("logoutDesc")}
            </p>
            <div className={styles.modalActions}>
              <button 
                className={styles.btnCancel} 
                onClick={() => setShowLogoutModal(false)}
              >
                {t("cancel", { fallback: "Batal" })}
              </button>
              <button 
                className={styles.btnConfirm} 
                onClick={() => signOut()}
              >
                <LogOut size={16} />
                {t("logoutConfirm")}
              </button>
            </div>
          </div>
        </div>
      )}

      <SearchOverlay
        isOpen={isSearchOpen}
        materis={searchMateris}
        onClose={() => setIsSearchOpen(false)}
      />
    </nav>
  );
}
