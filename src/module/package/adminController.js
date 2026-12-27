import { sendSuccess } from '../../utils/sendSuccess.js'
import { sendManaged } from './controller.js'
import { Package } from './model.js'
import { buildListFilter, findPage, publicPackageFilter, SORTS } from './queries.js'
import { toManagedPackages } from './view.js'

const VISIBILITY_FILTERS = {
  public: publicPackageFilter,
  hidden: () => ({ isHidden: true, isArchived: false }),
  archived: () => ({ isArchived: true }),
}

export async function listAllPackages(req, res) {
  const { sort, page, limit, visibility, managerId, ...filters } = req.valid.query
  const [visible, chosen] = await Promise.all([VISIBILITY_FILTERS[visibility]?.(), buildListFilter(filters)])
  // `$and`, because the public filter has a condition on `manager` too.
  const filter = { $and: [visible ?? {}, chosen, managerId ? { manager: managerId } : {}] }

  const { packages, meta } = await findPage(filter, { sort: SORTS[sort], page, limit })
  sendSuccess(res, await toManagedPackages(packages), { meta })
}

export async function setPackageVisibility(req, res) {
  const { isHidden } = req.valid.body
  const item = await Package.findByIdAndUpdate(
    req.valid.params.id,
    { $set: { isHidden } },
    { returnDocument: 'after' },
  ).lean()
  await sendManaged(res, item)
}
