import { FC, useEffect, useMemo, useState } from 'react';
import { AccList } from '../../components';
import { Layout } from '../../components/layouts';
import { useAppDispatch, useAppSelector } from '../../hooks/reduxToolkitHooks';
import type { DropDownItem } from '../../components/dropDown/DropDownProps';
import { getAccTypes, getUserInfo } from '../../store/slices/accSlice';
import './profilePageStyles.scss';

export const ProfilePage: FC = () => {
    const dispatch = useAppDispatch();
    const accTypes = useAppSelector((s) => s.acc.acc_types);
    const userdata = useAppSelector((s) => s.user);
    const loading = useAppSelector((s) => s.acc.loading);
    const error = useAppSelector((s) => s.acc.error);
    const [selectedAccType, setSelectedAccType] = useState<string | undefined>();

    useEffect(() => {
        dispatch(getAccTypes());
        dispatch(getUserInfo());
    }, [dispatch]);

    const items: DropDownItem[] = useMemo(
        () => (accTypes ?? []).map((item) => ({
            text: item.name,
            value: item.code || item.name
        })),
        [accTypes]
    );

    const selectedAccreditation = accTypes.find(
        (item) => (item.code || item.name) === selectedAccType
    );

    const fullName = [userdata.lastName, userdata.firstName, userdata.midName]
        .filter(Boolean).join(' ') || 'Пользователь';

    const profileRows = [
        ['Фамилия', userdata.lastName],
        ['Имя', userdata.firstName],
        ['Отчество', userdata.midName],
        ['Подразделение', userdata.department],
        ['Должность', userdata.position],
        ['Направление', userdata.area],
        ['Целевая роль', userdata.target_role]
    ];

    return (
        <Layout>
            <div className="profile-page page">
                <section className="profile-page__welcome">
                    <div>
                        <span className="profile-page__eyebrow">ЛИЧНЫЙ КАБИНЕТ</span>
                        <h1>Здравствуйте, {userdata.firstName || 'добро пожаловать'}!</h1>
                        <p>Здесь собрана информация о вашем профиле и направлениях аккредитации.</p>
                    </div>
                    <div className="profile-page__welcome-icon" aria-hidden="true">✦</div>
                </section>

                <div className="profile-page__grid">
                    <aside className="profile-page__sidebar">
                        <div className="profile-page__section-heading">
                            <div>
                                <h2>Направления</h2>
                                <p>Выберите направление аккредитации</p>
                            </div>
                            <span className="profile-page__count">{items.length}</span>
                        </div>

                        {loading && <div className="profile-page__notice">Загрузка направлений...</div>}
                        {error && <div className="profile-page__error">Ошибка: {error}</div>}

                        <AccList
                            className=""
                            items={items}
                            label="Доступные направления"
                            selectedChanged={(value) => setSelectedAccType(value || undefined)}
                        />
                    </aside>

                    <section className="profile-page__content">
                        <div className="profile-page__section-heading">
                            <div>
                                <h2>Мой профиль</h2>
                                <p>Персональные данные и сведения о работе</p>
                            </div>
                            <div className="profile-page__avatar">
                                {(userdata.firstName?.[0] || 'П').toUpperCase()}
                            </div>
                        </div>

                        <div className="profile-page__identity">
                            <div className="profile-page__identity-avatar">
                                {(userdata.firstName?.[0] || 'П').toUpperCase()}
                            </div>
                            <div>
                                <strong>{fullName}</strong>
                                <span>{userdata.position || 'Должность не указана'}</span>
                            </div>
                        </div>

                        <div className="profile-page__details">
                            {profileRows.map(([label, value]) => (
                                <div className="profile-page__detail" key={label}>
                                    <span>{label}</span>
                                    <strong>{value || 'Не указано'}</strong>
                                </div>
                            ))}
                        </div>

                        <div className="profile-page__selected">
                            <div className="profile-page__selected-heading">
                                <div>
                                    <h3>{selectedAccreditation?.name || 'Компетенции направления'}</h3>
                                    <p>{selectedAccreditation
                                        ? 'Сведения по выбранному направлению'
                                        : 'Выберите направление слева, чтобы посмотреть сведения'}</p>
                                </div>
                            </div>
                            {selectedAccreditation ? (
                                <div className="profile-page__skills">
                                    {(selectedAccreditation.skills || []).map((skill) => (
                                        <div className="profile-page__skill" key={skill.code}>
                                            <span>{skill.name}</span>
                                            <small>{skill.code}</small>
                                        </div>
                                    ))}
                                    {selectedAccreditation.skills?.length === 0 && (
                                        <div className="profile-page__notice">Для этого направления компетенции пока не указаны.</div>
                                    )}
                                </div>
                            ) : (
                                <div className="profile-page__empty">
                                    <span>▤</span>
                                    <p>Здесь появится информация о выбранном направлении</p>
                                </div>
                            )}
                        </div>
                    </section>
                </div>
            </div>
        </Layout>
    );
};
