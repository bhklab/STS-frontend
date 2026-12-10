import React, { useState, useMemo } from 'react';
import axios from 'axios';

interface Login {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
    confirmedPassword?: string;
}

interface User {
    firstName: string;
    lastName: string;
    email: string;
    privateDataApproval: boolean;
}

const Login: React.FC = () => {
    const [login, setLogin] = useState(true);

    const [loginCredentials, setLoginCredentials] = useState<Login>({
        firstName: '',
        lastName: '',
        email: '',
        password: '',
        confirmedPassword: ''
    });

    const loginWorkflow = async () => {
        if (login) {
        } else {
            if (loginCredentials.password != loginCredentials.confirmedPassword) {
                alert("The passwords you set don't align");
            }
        }
    };

    return (
        <div className="flex flex-col bg-background min-h-screen items-center justify-center">
            <div className="flex flex-col gap-4 bg-white w-fit p-4 shadow-md rounded-lg">
                <div className="flex flex-row items-center gap-2">
                    <img src="/logos/sts-logo3.png" alt="Soft Tissue Logo" className="w-12 h-12" />
                    <span className="text-headingXl text-text-primary font-bold">Soft Tissue Sarcoma Platform</span>
                </div>
                <div className="flex flex-col gap-1">
                    <label className="text-bodySm font-semibold text-text-secondary">Email</label>
                    <div className="bg-white p-1 border border-gray-300 rounded-md focus-within:border-subsection-4">
                        <input
                            className="text-bodyMd focus:outline-none focus:border-none w-full"
                            value={loginCredentials.email}
                            onChange={event =>
                                setLoginCredentials(previous => ({ ...previous, email: event.target.value }))
                            }
                        />
                    </div>
                </div>
                {!login && (
                    <div className="flex flex-col gap-1">
                        <label className="text-bodySm font-semibold text-text-secondary">First Name</label>
                        <div className="bg-white p-1 border border-gray-300 rounded-md focus-within:border-subsection-4">
                            <input
                                className="text-bodyMd focus:outline-none focus:border-none w-full"
                                value={loginCredentials.firstName}
                                onChange={event =>
                                    setLoginCredentials(previous => ({ ...previous, firstName: event.target.value }))
                                }
                            />
                        </div>
                    </div>
                )}
                {!login && (
                    <div className="flex flex-col gap-1">
                        <label className="text-bodySm font-semibold text-text-secondary">Last Name</label>
                        <div className="bg-white p-1 border border-gray-300 rounded-md focus-within:border-subsection-4">
                            <input
                                className="text-bodyMd focus:outline-none focus:border-none w-full"
                                value={loginCredentials.lastName}
                                onChange={event =>
                                    setLoginCredentials(previous => ({ ...previous, lastName: event.target.value }))
                                }
                            />
                        </div>
                    </div>
                )}
                <div className="flex flex-col gap-1">
                    <label className="text-bodySm font-semibold text-text-secondary">
                        {login ? 'Password' : 'Set password'}
                    </label>
                    <div className="bg-white p-1 border border-gray-300 rounded-md focus-within:border-subsection-4">
                        <input
                            className="text-bodyMd focus:outline-none focus:border-none w-full"
                            value={loginCredentials.password}
                            onChange={event =>
                                setLoginCredentials(previous => ({ ...previous, password: event.target.value }))
                            }
                        />
                    </div>
                </div>
                {!login && (
                    <div className="flex flex-col gap-1">
                        <label className="text-bodySm font-semibold text-text-secondary">Confirm password</label>
                        <div className="bg-white p-1 border border-gray-300 rounded-md focus-within:border-subsection-4">
                            <input
                                className="text-bodyMd focus:outline-none focus:border-none w-full"
                                value={loginCredentials.confirmedPassword}
                                onChange={event =>
                                    setLoginCredentials(previous => ({
                                        ...previous,
                                        confirmedPassword: event.target.value
                                    }))
                                }
                            />
                        </div>
                    </div>
                )}

                <div className="flex flex-col gap-2 items-center">
                    <button
                        className="flex flex-row items-center justify-center w-full gap-2 text-white bg-primary py-2 px-4 rounded-md hover:cursor-pointer transition-all duration-300 ease-out hover:shadow-xl"
                        onClick={() => loginWorkflow()}
                    >
                        {login ? 'Login' : 'Sign up'}
                    </button>
                    <button
                        className="text-bodySm text-text-secondary cursor-pointer w-fit hover:text-primary"
                        onClick={() => setLogin(!login)}
                    >
                        {login ? 'Sign up' : 'Login'}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default Login;
