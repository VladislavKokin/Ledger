import { Link } from 'react-router'
import { ROUTES } from '../../../../../../../../../shared/routes/routes'
import { RightIcon } from '../../../../../../../../../shared/ui/Icons/Icons'
import { OperationList } from '../../../operation-list/operation-list'
import w from '../widget.module.css'

export const RecentOperations = () => (
    <section className={`${w.card} ${w.wide}`} aria-labelledby="op-h">
        <div className={w.head}>
            <h3 id="op-h">Операции</h3>
            <div className={w.actions}>
                <Link className="more" to={ROUTES.HISTORY}>
                    Вся история<RightIcon className="icon icon-sm" aria-hidden="true" />
                </Link>
            </div>
        </div>
        <OperationList limit={8} />
    </section>
)
