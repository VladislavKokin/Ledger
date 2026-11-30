import { Header } from '../header/header'
import { Kpis, SpendingTrend, TopCategories, AccountsOverview, RecentOperations } from './components'
import styles from './home.module.css'

export const Home = () => {
    return (
        <>
        <Header />
        <div className={styles.home}>
            <Kpis />
            <div className={styles.grid}>
                <SpendingTrend />
                <div className={styles.details}>
                    <div className={`${styles.detail} ${styles.operations}`}><RecentOperations /></div>
                    <div className={styles.detail}><TopCategories /></div>
                    <div className={styles.detail}><AccountsOverview /></div>
                </div>
            </div>
        </div>
        </>
    )
}