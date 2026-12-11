// Where the login token (a JWT from the backend) is kept between page loads.
// Keeping all access to it in this one file means only this file needs to change
// if we later move to httpOnly cookies.

const TOKEN_STORAGE_KEY = 'sts_access_token';

export const getAccessToken = (): string | null => {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
};

export const saveAccessToken = (token: string) => {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
};

export const clearAccessToken = () => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
};
