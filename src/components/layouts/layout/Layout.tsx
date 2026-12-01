import { FC } from 'react';
import { useAppDispatch, useAppSelector } from '../../../hooks/reduxToolkitHooks';
import { useNavigate } from 'react-router-dom';
import { RoutesPaths } from '../../../constants/commonConstants';
import { UserMenu } from '../../userMenu';
import type { MenuItem } from '../../userMenu/UserMenuProps';
import { LogoIcon } from '../../../assets/icons';
import { logOut } from '../../../store/slices/userSlice';
import { LayoutProps } from './LayoutProps';
import './layoutStyles.scss';

export const Layout: FC<LayoutProps> = ({ footer, headerChild, title, children }) => {
    const { role, firstName, lastName } = useAppSelector((state) => state.user);
    const dispatch = useAppDispatch();
    const navigate = useNavigate();

    const items: MenuItem[] = [
        ...(role === 'admin' ? [{
            id: 'administration',
            action: () => navigate(`/${RoutesPaths.Administration}`),
            label: 'Администрирование'
        }] : []),
        {
            id: 'profile',
            action: () => navigate(`/${RoutesPaths.Profile}`),
            label: 'Личный кабинет'
        },
        {
            id: 'exit',
            action: () => {
                dispatch(logOut());
                navigate('/');
            },
            label: 'Выйти'
        }
    ];

    return (
        <div className="layout">
            <header className="layout__header">
                <div className="layout__brand">
                    <LogoIcon />
                    <div>
                        <div className="layout__brand-title">{title ?? 'Accreditation Zone'}</div>
                        <div className="layout__brand-caption">{headerChild ?? 'Платформа профессионального развития'}</div>
                    </div>
                </div>
                <div className="layout__user-menu">
                    <UserMenu items={items} />
                </div>
            </header>
            <main className="layout__body">
                {children}
            </main>
            {footer}
        </div>
    );
};
