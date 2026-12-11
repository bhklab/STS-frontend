import React, { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router';
import { getErrorMessage, useAuth } from '../auth/AuthContext';

// What the user types into the form
interface LoginForm {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
    confirmedPassword: string;
}

// Matches the backend's rule for new passwords
const MINIMUM_PASSWORD_LENGTH = 8;

const Login: React.FC = () => {
    const { user, login, signup } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();

    // true = "Login" form, false = "Sign up" form
    const [isLoginMode, setIsLoginMode] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [errorMessage, setErrorMessage] = useState('');

    const [loginCredentials, setLoginCredentials] = useState<LoginForm>({
        firstName: '',
        lastName: '',
        email: '',
        password: '',
        confirmedPassword: ''
    });

    // Where to go after logging in: the page that sent the user here, or the home page
    const redirectPath = (location.state as { from?: string } | null)?.from ?? '/';

    // Already logged in: nothing to do here
    if (user) {
        return <Navigate to={redirectPath} replace />;
    }

    const switchMode = () => {
        setIsLoginMode(!isLoginMode);
        setErrorMessage('');
    };

    const loginWorkflow = async (event: React.SyntheticEvent) => {
        event.preventDefault(); // stop the browser from reloading the page on form submit
        setErrorMessage('');

        // Check the sign up form before sending it
        if (!isLoginMode) {
            if (!loginCredentials.firstName.trim() || !loginCredentials.lastName.trim()) {
                setErrorMessage('Please enter your first and last name.');
                return;
            }
            if (loginCredentials.password.length < MINIMUM_PASSWORD_LENGTH) {
                setErrorMessage(`Your password must be at least ${MINIMUM_PASSWORD_LENGTH} characters.`);
                return;
            }
            if (loginCredentials.password !== loginCredentials.confirmedPassword) {
                setErrorMessage("The passwords you set don't match.");
                return;
            }
        }

        setIsSubmitting(true);
        try {
            if (isLoginMode) {
                await login(loginCredentials.email, loginCredentials.password);
            } else {
                await signup({
                    email: loginCredentials.email,
                    firstName: loginCredentials.firstName,
                    lastName: loginCredentials.lastName,
                    password: loginCredentials.password
                });
            }
            navigate(redirectPath, { replace: true });
        } catch (error) {
            setErrorMessage(getErrorMessage(error));
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="flex flex-col bg-background min-h-screen items-center justify-center">
            {/* A <form> lets the user press Enter in any field to submit */}
            <form
                className="flex flex-col gap-4 bg-white w-fit p-4 shadow-md rounded-lg"
                onSubmit={loginWorkflow}
            >
                <div className="flex flex-row items-center gap-2">
                    <img src="/logos/sts-logo3.png" alt="Soft Tissue Logo" className="w-12 h-12" />
                    <span className="text-headingXl text-text-primary font-bold">Soft Tissue Sarcoma Platform</span>
                </div>
                <div className="flex flex-col gap-1">
                    <label className="text-bodySm font-semibold text-text-secondary">Email</label>
                    <div className="bg-white p-1 border border-gray-300 rounded-md focus-within:border-subsection-4">
                        <input
                            type="email"
                            autoComplete="email"
                            required
                            className="text-bodyMd focus:outline-none focus:border-none w-full"
                            value={loginCredentials.email}
                            onChange={event =>
                                setLoginCredentials(previous => ({ ...previous, email: event.target.value }))
                            }
                        />
                    </div>
                </div>
                {!isLoginMode && (
                    <div className="flex flex-col gap-1">
                        <label className="text-bodySm font-semibold text-text-secondary">First Name</label>
                        <div className="bg-white p-1 border border-gray-300 rounded-md focus-within:border-subsection-4">
                            <input
                                autoComplete="given-name"
                                className="text-bodyMd focus:outline-none focus:border-none w-full"
                                value={loginCredentials.firstName}
                                onChange={event =>
                                    setLoginCredentials(previous => ({ ...previous, firstName: event.target.value }))
                                }
                            />
                        </div>
                    </div>
                )}
                {!isLoginMode && (
                    <div className="flex flex-col gap-1">
                        <label className="text-bodySm font-semibold text-text-secondary">Last Name</label>
                        <div className="bg-white p-1 border border-gray-300 rounded-md focus-within:border-subsection-4">
                            <input
                                autoComplete="family-name"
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
                        {isLoginMode ? 'Password' : 'Set password'}
                    </label>
                    <div className="bg-white p-1 border border-gray-300 rounded-md focus-within:border-subsection-4">
                        <input
                            type="password"
                            autoComplete={isLoginMode ? 'current-password' : 'new-password'}
                            required
                            className="text-bodyMd focus:outline-none focus:border-none w-full"
                            value={loginCredentials.password}
                            onChange={event =>
                                setLoginCredentials(previous => ({ ...previous, password: event.target.value }))
                            }
                        />
                    </div>
                </div>
                {!isLoginMode && (
                    <div className="flex flex-col gap-1">
                        <label className="text-bodySm font-semibold text-text-secondary">Confirm password</label>
                        <div className="bg-white p-1 border border-gray-300 rounded-md focus-within:border-subsection-4">
                            <input
                                type="password"
                                autoComplete="new-password"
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

                {errorMessage && <p className="text-bodySm text-red-600">{errorMessage}</p>}

                <div className="flex flex-col gap-2 items-center">
                    <button
                        type="submit"
                        disabled={isSubmitting}
                        className="flex flex-row items-center justify-center w-full gap-2 text-white bg-primary py-2 px-4 rounded-md hover:cursor-pointer transition-all duration-300 ease-out hover:shadow-xl disabled:opacity-60 disabled:cursor-not-allowed"
                    >
                        {isSubmitting ? 'Please wait…' : isLoginMode ? 'Login' : 'Sign up'}
                    </button>
                    {/* type="button" so this doesn't submit the form */}
                    <button
                        type="button"
                        className="text-bodySm text-text-secondary cursor-pointer w-fit hover:text-primary"
                        onClick={switchMode}
                    >
                        {isLoginMode ? 'Sign up' : 'Login'}
                    </button>
                </div>
            </form>
        </div>
    );
};

export default Login;
