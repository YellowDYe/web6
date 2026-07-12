import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../../componets/ui/button';
import { NavigationItem } from '../../types';
import { Menu, X, User, LogOut, Package } from 'lucide-react';
import { useSiteBranding } from '../../hooks/useSiteBranding';
import { useCustomerAuth } from '../../contexts/CustomerAuthContext';

interface MainMenuProps {
  navigationItems?: NavigationItem[];
  logo?: string;
  logoAlt?: string;
  backgroundColor?: string;
}

export const MainMenu: React.FC<MainMenuProps> = ({
  navigationItems = [
    { label: "Inicio", href: "/", active: true },
    { label: "Proteinas", href: "/proteinas", active: false },
    { label: "Nosotros", href: "/about", active: false },
    { label: "FAQ", href: "/faq", active: false },
    { label: "Contact", href: "/contact", active: false },
  ],
  logo = "/logo-h-rojo.png",
  logoAlt = "Hola Dieta Logo",
  backgroundColor = "bg-[#e9ff93]"
}) => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [showUserDropdown, setShowUserDropdown] = useState(false);
  const { logoUrl, logoAlt: brandingLogoAlt, siteName } = useSiteBranding();
  const { currentUser, customer, signOut } = useCustomerAuth();

  const toggleMobileMenu = () => {
    setIsMobileMenuOpen(!isMobileMenuOpen);
  };

  const closeMobileMenu = () => {
    setIsMobileMenuOpen(false);
  };

  return (
    <div className="relative">
      <header className={`flex flex-wrap w-full h-[90px] md:h-[104px] items-center gap-[0px_24px] py-4 md:py-8 px-4 md:px-8 ${backgroundColor} rounded-[0px_0px_45px_45px] border-b border-[#d9d9d9]`}>
        {/* Logo */}
        <div className="inline-flex items-center gap-6 relative flex-[0_0_auto]">
          <Link to="/" onClick={closeMobileMenu}>
            <div className="flex items-center justify-center h-12 md:h-16 px-3 md:px-4">
              <img
                className="h-10 md:h-12 w-auto object-contain"
                alt={brandingLogoAlt || siteName || logoAlt}
                src={logoUrl || logo}
                onError={(e) => {
                  // Fallback to default logo if custom logo fails to load
                  if (logoUrl && e.currentTarget.src !== logo) {
                    e.currentTarget.src = logo;
                  }
                }}
              />
            </div>
          </Link>
        </div>

        {/* Desktop Navigation */}
        <nav className="hidden md:flex flex-wrap items-start justify-end gap-[8px_8px] relative flex-1 grow">
          {navigationItems.map((item, index) => (
            <Button
              key={index}
              variant="ghost"
              asChild
              className={`h-auto inline-flex items-center justify-center gap-2 px-4 py-2 relative flex-[0_0_auto] rounded-[100px] transition-all duration-200 [font-family:'Chivo',Helvetica] font-normal text-black text-base tracking-[0] leading-4 ${
                item.active
                  ? "bg-[#ffb3e3]"
                  : (item.label === "Planes" || item.label === "Proteinas")
                    ? "bg-transparent hover:bg-[#ffb3e3]/30"
                    : "bg-transparent hover:bg-[#ffb3e3]/30"
              }`}
            >
              <Link to={item.href}>
                {item.label}
              </Link>
            </Button>
          ))}
        </nav>

        {/* Desktop Auth Button / User Menu */}
        <div className="hidden md:flex items-center relative">
          {currentUser && customer ? (
            <div className="relative">
              <Button
                onClick={() => setShowUserDropdown(!showUserDropdown)}
                className="h-auto flex items-center justify-center gap-2 px-4 py-2 relative bg-[#bfd730] rounded-[1000px] overflow-hidden border border-solid border-[#767676] [font-family:'Chivo',Helvetica] font-normal text-[#1e1e1e] text-base hover:bg-[#bfd730]/80 transition-all duration-200"
              >
                <User className="w-4 h-4" />
                {customer.customer_name}
              </Button>

              {showUserDropdown && (
                <div className="absolute right-0 mt-2 w-56 bg-white rounded-md shadow-lg border border-gray-200 z-50">
                  <div className="py-2">
                    <Link
                      to="/account"
                      onClick={() => setShowUserDropdown(false)}
                      className="flex items-center px-4 py-2 text-gray-700 hover:bg-gray-100 transition-colors"
                    >
                      <User className="w-4 h-4 mr-2" />
                      Mi Cuenta
                    </Link>
                    <Link
                      to="/account"
                      onClick={() => {
                        setShowUserDropdown(false);
                      }}
                      className="flex items-center px-4 py-2 text-gray-700 hover:bg-gray-100 transition-colors"
                    >
                      <Package className="w-4 h-4 mr-2" />
                      Mis Pedidos
                    </Link>
                    <button
                      onClick={async () => {
                        await signOut();
                        setShowUserDropdown(false);
                      }}
                      className="flex items-center w-full px-4 py-2 text-gray-700 hover:bg-gray-100 transition-colors"
                    >
                      <LogOut className="w-4 h-4 mr-2" />
                      Cerrar Sesión
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <Button asChild className="h-auto flex items-center justify-center gap-2 p-2 relative bg-[#bfd730] rounded-[1000px] overflow-hidden border border-solid border-[#767676] [font-family:'Chivo',Helvetica] font-normal text-[#1e1e1e] text-base tracking- leading-4 hover:bg-[#bfd730]/80 transition-all duration-200">
              <Link to="/login">
                Iniciar sesión
              </Link>
            </Button>
          )}
        </div>

        {/* Mobile Hamburger Button */}
        <div className="md:hidden ml-auto">
          <Button
            variant="ghost"
            onClick={toggleMobileMenu} 
            className="h-auto p-2 rounded-[100px] bg-transparent hover:bg-[#ffb3e3]/80 transition-all duration-200"
            aria-label={isMobileMenuOpen ? "Cerrar menú" : "Abrir menú"}
            aria-expanded={isMobileMenuOpen}
            aria-controls="mobile-navigation"
          >
            {isMobileMenuOpen ? (
              <X className="w-6 h-6 text-[#1e1e1e]" />
            ) : (
              <Menu className="w-6 h-6 text-[#1e1e1e]" />
            )}
          </Button>
        </div>
      </header>

      {/* Mobile Navigation Menu - Outside header */}
      {isMobileMenuOpen && (
        <div className="md:hidden absolute top-full left-0 right-0 z-50">
          <div className="bg-[#e9ff93] mx-4 mt-2 rounded-3xl shadow-lg border border-gray-100">
            <nav className="py-2">
              {navigationItems.map((item, index) => (
                <Link key={index} to={item.href} onClick={closeMobileMenu}>
                  <div className={`block px-4 py-3 text-black border-b border-gray-100 last:border-b-0 transition-colors rounded-[100px] ${
                    item.active 
                      ? "bg-[#ffb3e3]" 
                      : "bg-transparent hover:bg-[#ffb3e3]/30"
                  }`}>
                    {item.label}
                  </div>
                </Link>
              ))}
              <div className="px-4 py-3 border-t border-gray-100">
                {currentUser && customer ? (
                  <div className="space-y-2">
                    <Button asChild className="w-full py-2 px-4 bg-[#bfd730] text-black rounded hover:bg-[#bfd730]/80 font-medium text-center flex items-center justify-center gap-2">
                      <Link to="/account" onClick={closeMobileMenu}>
                        <User className="w-4 h-4" />
                        {customer.customer_name}
                      </Link>
                    </Button>
                    <button
                      onClick={async () => {
                        await signOut();
                        closeMobileMenu();
                      }}
                      className="w-full py-2 px-4 bg-gray-200 text-gray-700 rounded hover:bg-gray-300 font-medium text-center flex items-center justify-center gap-2"
                    >
                      <LogOut className="w-4 h-4" />
                      Cerrar Sesión
                    </button>
                  </div>
                ) : (
                  <Button asChild className="w-full py-2 px-4 bg-[#bfd730] text-black rounded hover:bg-[#bfd730]/80 font-medium text-center">
                    <Link to="/login" onClick={closeMobileMenu}>
                      Iniciar sesión
                    </Link>
                  </Button>
                )}
              </div>
            </nav>
          </div>
        </div>
      )}
    </div>
  );
};