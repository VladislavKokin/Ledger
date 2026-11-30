import { Header } from '../header/header'
import { OperationList } from '../operation-list/operation-list'

export const History = () => (
    <>
        <Header title="История операций" />
        <section className="card">
            <div className="card-head"><b>Все операции</b></div>
            <OperationList />
        </section>
    </>
)
