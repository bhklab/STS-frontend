'use client';
import React, { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { Tooltip, type TooltipPassThroughOptions } from 'primereact/tooltip';
import { Menu } from 'primereact/menu';
import type { MenuItem } from 'primereact/menuitem';
import { CircleUser } from 'lucide-react';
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
    const accountMenuRef = useRef<Menu>(null);

    const [y, setY] = useState(0);

    useEffect(() => {
        const handleScroll = () => setY(window.scrollY);
        window.addEventListener('scroll', handleScroll);
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    // Items in the account menu that opens from the user icon when logged in
    const accountMenuItems: MenuItem[] = user
        ? [
              {
                  label: `${user.firstName} ${user.lastName}`,
                  items: [
                      { label: user.email, icon: 'pi pi-envelope', disabled: true },
                      {
                          label: 'Log out',
                          icon: 'pi pi-sign-out',
                          command: () => {
                              logout();
                              navigate('/');
                          }
                      }
                  ]
              }
          ]
        : [];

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
                    // Logged in: the icon opens a small menu with the user's name and "Log out"
                    <>
                        <Menu model={accountMenuItems} popup ref={accountMenuRef} popupAlignment="right" />
                        <button
                            className="flex flex-row items-center gap-2 text-primary cursor-pointer group"
                            title="Account"
                            onClick={event => accountMenuRef.current?.toggle(event)}
                        >
                            <span className="text-bodyMd text-text-secondary group-hover:text-primary">
                                {user.email}
                            </span>
                            <CircleUser className="w-7 h-7 group-hover:stroke-[2.25]" />
                        </button>
                    </>
                ) : (
                    <button
                        className="text-primary cursor-pointer group"
                        title="Log in"
                        onClick={() => navigate('/login')}
                    >
                        <CircleUser className="w-7 h-7 group-hover:stroke-[2.25]" />
                    </button>
                )}
            </div>
        </div>
    );
};

export default Navbar;
