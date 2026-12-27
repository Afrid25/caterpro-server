import { sendSuccess } from '../../utils/sendSuccess.js'
import { notFound } from './controller.js'
import { Package } from './model.js'
import { buildListFilter, findPage, NEWEST_FIRST, publicPackageFilter, SORTS } from './queries.js'
import { toCards, toPackages } from './view.js'

const FEATURED_COUNT = 8

export async function listPackages(req, res) {
  const { sort, page, limit, ...filters } = req.valid.query
  const [visible, chosen] = await Promise.all([publicPackageFilter(), buildListFilter(filters)])

  const { packages, meta } = await findPage(
    { ...visible, isAvailable: true, ...chosen },
    { sort: SORTS[sort], page, limit },
  )
  sendSuccess(res, await toCards(packages), { meta })
}

// TODO S06.1: put the most booked packages first. Until then no package has a booking.
export async function listFeaturedPackages(req, res) {
  const filter = { ...await publicPackageFilter(), isAvailable: true }
  const packages = await Package.find(filter).sort(NEWEST_FIRST).limit(FEATURED_COUNT).lean()
  sendSuccess(res, await toCards(packages))
}

// A package that is not available still opens, so a shared link explains why it cannot be booked.
export async function getPackage(req, res) {
  const item = await Package.findOne({ ...await publicPackageFilter(), _id: req.valid.params.id }).lean()
  if (!item) throw notFound()

  const [view] = await toPackages([item])
  sendSuccess(res, view)
}
