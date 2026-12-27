import { sendSuccess } from '../../utils/sendSuccess.js'
import { buildListFilter, findPage, publicPackageFilter, SORTS } from './queries.js'
import { toCards } from './view.js'

export async function listPackages(req, res) {
  const { sort, page, limit, ...filters } = req.valid.query
  const [visible, chosen] = await Promise.all([publicPackageFilter(), buildListFilter(filters)])

  const { packages, meta } = await findPage(
    { ...visible, isAvailable: true, ...chosen },
    { sort: SORTS[sort], page, limit },
  )
  sendSuccess(res, await toCards(packages), { meta })
}
