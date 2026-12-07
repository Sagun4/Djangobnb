'use client';

import { resetAuthCookies } from '../lib/actions';
import { clearCachedAccessToken } from '../services/apiService';
import MenuLink from "./Navbar/Menulink";

const LogoutButton: React.FC = () => {
    const submitLogout = async () => {
        clearCachedAccessToken();
        await resetAuthCookies();

        window.location.href = '/';
    };

    return (
        <MenuLink
            label="Log out"
            onClick={submitLogout}
        />
    );
};

export default LogoutButton;
