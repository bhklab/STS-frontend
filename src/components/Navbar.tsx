'use client';
import React, { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { Tooltip, type TooltipPassThroughOptions } from 'primereact/tooltip';
import { OverlayPanel } from 'primereact/overlaypanel';
import { ChevronDown, LogIn, LogOut, Mail } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';

const tooltipPt: TooltipPassThroughOptions = {
    arrow: {
        style: {
            borderBottomColor: 'rgba(31, 41, 55, 0.92)'
        }
    },
    text: {
        style: {
            background: 'rgba(31, 41, 55, 0.92)',
            color: '#fff',
            padding: '6px 10px',
            borderRadius: '6px',
            fontSize: '12px',
            lineHeight: '1.4',
            whiteSpace: 'nowrap',
            boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -2px rgba(0, 0, 0, 0.1)'
        }
    }
};

const Navbar: React.FC = () => {
    const location = useLocation();
    const navigate = useNavigate();

    const { user, logout } = useAuth();
    const accountPanelRef = useRef<OverlayPanel>(null);
    const [isAccountPanelOpen, setIsAccountPanelOpen] = useState(false);

    const [y, setY] = useState(0);

    useEffect(() => {
        const handleScroll = () => setY(window.scrollY);
        window.addEventListener('scroll', handleScroll);
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    // e.g. "Jane Smith" -> "JS", shown in the round avatar
    const userInitials = user ? `${user.firstName.charAt(0)}${user.lastName.charAt(0)}`.toUpperCase() : '';

    const handleLogout = () => {
        accountPanelRef.current?.hide();
        logout();
        navigate('/');
    };

    const navItems = [
        { label: 'Visualizations', path: '/visualizations', comingSoon: false, id: 'visualizations' },
        { label: 'Analyses', path: '/analyses', comingSoon: true, id: 'analyses' },
        { label: 'Datasets', path: '/datasets', comingSoon: false, id: 'datasets' },
        { label: 'AI Assistant', path: '/ai-assistant', comingSoon: false, id: 'ai-assistant' },
        { label: 'Docs', path: '/docs', comingSoon: false, id: 'docs' }
    ];

    return (
        <div
            className={`fixed top-0 w-full flex flex-row gap-4 items-center px-4 bg-white py-1 z-50 ${
                y > 10 ? 'shadow-xl' : 'shadow-sm'
            }`}
        >
            <Tooltip target=".analyses" position="right" content="Coming Soon!" pt={tooltipPt} mouseTrack={false} />
            {/* <Tooltip target=".ai-assistant" position="right" content="Coming Soon!" pt={tooltipPt} mouseTrack={false} /> */}
            <div className="flex flex-row gap-4 w-full items-center justify-between">
                <div className="flex flex-row gap-4">
                    <img
                        src="/logos/sts-logo3.png"
                        alt="logo"
                        className="w-14 hover:cursor-pointer transition-transform duration-300 ease-out hover:-rotate-30"
                        onClick={() => navigate('/')}
                    />
                    {navItems.map(item =>
                        item.comingSoon ? (
                            <button
                                key={item.path}
                                className={`items-center justify-center my-auto hover:cursor-not-allowed group inline-grid place-items-center ${item.id}`}
                            >
                                <span
                                    className="col-start-1 row-start-1 text-headingSm font-medium invisible select-none"
                                    aria-hidden="true"
                                >
                                    {item.label}
                                </span>
                                <span
                                    className={`col-start-1 row-start-1 text-headingSm text-text-secondary/50 group-hover:text-text-secondary/50 group-hover:font-medium font-light`}
                                >
                                    {item.label}
                                </span>
                            </button>
                        ) : (
                            <button
                                key={item.path}
                                className="items-center justify-center my-auto hover:cursor-pointer group inline-grid place-items-center"
                                onClick={() => navigate(item.path)}
                            >
                                {/* Grid wrapper stacks visible text over invisible bold width placeholder */}
                                <span
                                    className="col-start-1 row-start-1 text-headingSm font-medium invisible select-none"
                                    aria-hidden="true"
                                >
                                    {item.label}
                                </span>
                                <span
                                    className={`col-start-1 row-start-1 text-headingSm group-hover:text-primary group-hover:font-medium ${
                                        location.pathname === item.path
                                            ? 'text-primary font-medium'
                                            : 'text-text-secondary font-light'
                                    }`}
                                >
                                    {item.label}
                                </span>
                            </button>
                        )
                    )}
                </div>

                {user ? (
                    // Logged in: an avatar button that opens the account panel
                    <>
                        <button
                            className={`flex flex-row items-center gap-2 py-1 pl-1 pr-2 rounded-full border cursor-pointer transition-colors duration-200 hover:bg-subsection-1 hover:border-subsection-3 ${
                                isAccountPanelOpen ? 'bg-subsection-1 border-subsection-3' : 'bg-white border-border'
                            }`}
                            title="Account"
                            onClick={event => accountPanelRef.current?.toggle(event)}
                        >
                            <span className="flex items-center justify-center w-8 h-8 rounded-full bg-primary text-white text-bodySm font-semibold">
                                {userInitials}
                            </span>
                            <span className="text-bodyMd font-medium text-text-primary">{user.firstName}</span>
                            <ChevronDown
                                className={`w-4 h-4 text-text-secondary transition-transform duration-200 ${
                                    isAccountPanelOpen ? 'rotate-180' : ''
                                }`}
                            />
                        </button>

                        {/* PrimeReact handles positioning and closing on outside click / Escape.
                            The inline styles override the theme's default panel look; overflow hidden
                            also hides the theme's small pointer arrow. */}
                        <OverlayPanel
                            ref={accountPanelRef}
                            onShow={() => setIsAccountPanelOpen(true)}
                            onHide={() => setIsAccountPanelOpen(false)}
                            pt={{
                                root: {
                                    style: {
                                        marginTop: '0.5rem',
                                        borderRadius: '0.75rem',
                                        border: '1px solid var(--color-border)',
                                        boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.12)',
                                        overflow: 'hidden'
                                    }
                                },
                                content: { style: { padding: 0 } }
                            }}
                        >
                            <div className="flex flex-col w-72">
                                {/* Who is logged in */}
                                <div className="flex flex-row items-center gap-3 p-4 bg-background">
                                    <span className="flex items-center justify-center shrink-0 w-11 h-11 rounded-full bg-primary text-white text-bodyMd font-semibold">
                                        {userInitials}
                                    </span>
                                    <div className="flex flex-col min-w-0">
                                        <span className="text-bodyMd font-semibold text-text-primary truncate">
                                            {user.firstName} {user.lastName}
                                        </span>
                                        <span className="flex flex-row items-center gap-1 text-bodySm text-text-secondary">
                                            <Mail className="w-3.5 h-3.5 shrink-0" />
                                            <span className="truncate">{user.email}</span>
                                        </span>
                                    </div>
                                </div>

                                {/* Actions */}
                                <div className="flex flex-col p-1.5 border-t border-border">
                                    <button
                                        className="flex flex-row items-center gap-3 w-full px-3 py-2 rounded-lg text-bodyMd text-text-primary cursor-pointer transition-colors duration-150 hover:bg-red-50 hover:text-red-700"
                                        onClick={handleLogout}
                                    >
                                        <LogOut className="w-4 h-4" />
                                        Log out
                                    </button>
                                </div>
                            </div>
                        </OverlayPanel>
                    </>
                ) : (
                    // Logged out: a "Log in" button
                    <button
                        className="flex flex-row items-center gap-2 px-4 py-1.5 rounded-full border border-primary text-primary text-bodyMd font-medium cursor-pointer transition-colors duration-200 hover:bg-primary hover:text-white"
                        onClick={() => navigate('/login')}
                    >
                        <LogIn className="w-4 h-4" />
                        Log in
                    </button>
                )}
            </div>
        </div>
    );
};

export default Navbar;
